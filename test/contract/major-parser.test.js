// CONTRACT · the requirement parser against real catalog HTML.
//
// Fixtures are trimmed captures of live pages (scripts/capture-fixture.js),
// chosen because each one broke the parser in a distinct way. Named assertions
// rather than snapshots, so a failure reads as a diagnosis instead of a diff.
//
// This lives in test/contract/ because it needs node-html-parser; the unit and
// invariant jobs deliberately run with no npm install.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'node-html-parser';

import {
  parseRequirements, parseTotalCredits, findLeakedMarkers,
  extractPlanOfStudyCourses, normalizeConcentrationHref, listRequirementPanes,
  foldCoopAlternative, UNDERGRAD_PROFILE, GRAD_PROFILE,
} from '../../scripts/lib/catalog-program-parser.js';
import { planPanes, assertPaneCoverage } from '../../scripts/lib/program-variants.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '../fixtures/catalog');
const load = name => parse(readFileSync(join(DIR, `${name}.html`), 'utf8'));
const ug   = name => parseRequirements(load(name), UNDERGRAD_PROFILE);
const grad = name => parseRequirements(load(name), GRAD_PROFILE);

const titles     = r => r.requirementSections.map(s => s.title);
const concTitles = r => (r.concentrations?.concentrationOptions ?? []).map(c => c.title);

// ── The invariant that matters most ──────────────────────────────────────────

test('parser › every requirement table is parsed or explicitly excluded', () => {
  // Counting only inside the panes we chose is self-confirming: PhD pages
  // reported a tidy 3/3 while half the page went unread. Reconcile against the
  // whole document instead.
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    const r = /-ms$|-phd$/.test(name) ? grad(name) : ug(name);
    const unaccounted = r.tablesOnPage - r.tablesConsumed - r.tablesExcluded;
    assert.equal(unaccounted, 0,
      `${name}: ${unaccounted} of ${r.tablesOnPage} tables neither parsed nor excluded`);
    assert.deepEqual(r.warnings, [], `${name} warned: ${r.warnings.join('; ')}`);
  }
});

test('parser › titles are unique, so they can serve as keys', () => {
  // Section titles key the UI's progress pairing; concentration titles key
  // saved plans, share links and MCP SET_CONCENTRATION.
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    const r = /-ms$|-phd$/.test(name) ? grad(name) : ug(name);
    const s = titles(r), c = concTitles(r);
    assert.equal(new Set(s).size, s.length, `${name} has duplicate section titles`);
    assert.equal(new Set(c).size, c.length, `${name} has duplicate concentration titles`);
  }
});

// ── One page, one-or-more programs ───────────────────────────────────────────
//
// The test above is satisfied by a broken page, because uniquify renames the
// second "Concentration in Accounting" to "… (2)" before it looks. Public
// Policy PhD shipped `{"level":"verified","issues":0}` that way, carrying two
// same-named concentrations whose credit requirements differed by 8 SH. These
// parse each fixture the way the SCRAPERS do — one program at a time — and
// assert on evidence the rename cannot launder.

/** Every program on a fixture page, as scrape-majors would read them. */
function programsOf(name, profile) {
  const root = load(name);
  const panes = listRequirementPanes(root);
  const { primary, variants } = planPanes(panes, name);
  return [{ modality: null, panes: primary }, ...variants]
    .filter(g => g.panes.length)
    .map(g => ({
      modality: g.modality,
      panes: g.panes.map(p => p.id),
      r: parseRequirements(root, profile, { panes: g.panes.map(p => p.el) }),
      sh: parseTotalCredits(root, profile, { panes: g.panes.map(p => p.el) }).value,
    }));
}

const PROFILE_OF = name => (/-ms$|-phd$|-cags$|-llm$/.test(name) ? GRAD_PROFILE : UNDERGRAD_PROFILE);

test('parser › no program carries a disambiguated duplicate title', () => {
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    for (const p of programsOf(name, PROFILE_OF(name))) {
      const who = `${name}${p.modality ? ` [${p.modality}]` : ''}`;
      assert.deepEqual(p.r.titleCollisions.concentrations, [],
        `${who}: concentration titles collided and were silently renamed`);
      for (const t of (p.r.concentrations?.concentrationOptions ?? []).map(c => c.title)) {
        assert.doesNotMatch(t, / \(\d+\)$/, `${who}: "${t}" is a renamed duplicate`);
      }
    }
  }
});

test('parser › the per-program parses PARTITION the page', () => {
  // Counting consumption can only prove nothing was dropped. International
  // Business reported a spotless 8/8 while reading every pane twice.
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    const panes = listRequirementPanes(load(name));
    const covered = programsOf(name, PROFILE_OF(name)).map(p => p.r.panesParsed);
    assert.doesNotThrow(() => assertPaneCoverage(panes, covered, name));
  }
});

test('parser › Public Policy PhD is two programs with DIFFERENT credit totals', () => {
  // The concrete regression. Both curricula used to merge into one record
  // holding 14 sections, six concentrations (three of them "… (2)") and the
  // standard-entry total, with nothing to say the twins differed by 8 SH.
  const progs = programsOf('public-policy-phd', GRAD_PROFILE);
  assert.equal(progs.length, 2);

  const [std, adv] = progs;
  assert.equal(std.modality, null);
  assert.equal(adv.modality, 'advancedentry');
  assert.equal(std.sh, 55, 'standard entry should state its own total');
  assert.equal(adv.sh, 47, 'advanced entry states a different total');
  assert.notEqual(std.sh, adv.sh, 'the variant must not inherit the primary total');

  for (const p of progs) {
    assert.equal(p.r.concentrations.concentrationOptions.length, 3,
      `${p.modality ?? 'primary'} should offer 3 concentrations, not 6`);
    assert.equal(p.r.requirementSections.length, 7);
  }
});

test('parser › a scoped total never falls back to page-wide evidence', () => {
  // Scoping the regex search but not the fallbacks is a half-measure: the
  // fallback reads the sample-plan grid, which describes the PRIMARY
  // curriculum, so the variant gets handed the other program's number.
  // Interdisciplinary Design and Media, PhD—Advanced Entry shipped 48 SH for a
  // degree its own pane calls "a minimum of 28 semester hours".
  const root = load('public-policy-phd');
  const panes = listRequirementPanes(root);
  const scoped = parseTotalCredits(root, GRAD_PROFILE, { panes: [panes[0].el] });
  assert.notEqual(scoped.source, 'plan-grid');
  assert.notEqual(scoped.source, 'total-hours-row');

  // A pane that states nothing must report nothing, not the page's guess.
  const empty = parseTotalCredits(root, GRAD_PROFILE, { panes: [] });
  assert.deepEqual(empty, { value: 0, source: null });

  // …while an unscoped call keeps the fallbacks 3 programs still rely on.
  const whole = parseTotalCredits(root, GRAD_PROFILE);
  assert.ok(whole.value > 0);
});

test('parser › reads the doctoral "a minimum of N semester hours" form', () => {
  // The phrasing that carries the two different totals on a PhD page. Words
  // sit between the unit and "required", so `N UNIT required` cannot see it.
  const html = t => parse(`<div id="programrequirementstextcontainer">` +
    `<table class="sc_courselist"><tr><td>x</td></tr></table><p>${t}</p></div>`);
  const read = t => parseTotalCredits(html(t), GRAD_PROFILE).value;
  assert.equal(read('A minimum of 28 semester hours of coursework beyond the graduate degree is required.'), 28);
  assert.equal(read('A minimum of 48 semester hours of coursework beyond the undergraduate degree is required.'), 48);
  // Must not swallow a GPA sentence that also starts "a minimum of".
  assert.equal(read('A minimum 3.000 cumulative GPA is required.'), 0);
});

test('parser › "a minimum of N" must NOT capture a major-only subtotal', () => {
  // The regression guard for this pattern. Written loosely as
  // "a minimum of N semester hours", it matches "A minimum of 89 semester
  // hours is required in the major" on Computer Science and Theatre and
  // overwrites the real 133 SH degree total. Anchoring on "beyond the …
  // degree" is what keeps a subtotal out.
  const html = t => parse(`<div id="programrequirementstextcontainer">` +
    `<table class="sc_courselist"><tr><td>x</td></tr></table><p>${t}</p></div>`);
  const read = t => parseTotalCredits(html(t), UNDERGRAD_PROFILE);
  assert.equal(read('A minimum of 89 semester hours is required in the major.').value, 0,
    'a major subtotal must not be read as the degree total');
  assert.equal(read('Students are strongly encouraged to take AWD before they have accrued 96 semester hours.').value, 0,
    'incidental prose must not be read as a total');
  // The real total on that page still wins when both sentences are present.
  assert.equal(read('133 total semester hours required. A minimum of 89 semester hours is required in the major.').value, 133);
});

test('parser › a continuation pane still MERGES into one program', () => {
  // The other half of the decision. Nursing CAGS opens with a prerequisite
  // pane feeding a core pane: one degree, two panes, and splitting it would be
  // just as wrong as merging Public Policy's two curricula.
  const progs = programsOf('nursing-agnp-cags', GRAD_PROFILE);
  assert.equal(progs.length, 1, 'prerequisites are not a separate program');
  assert.deepEqual(progs[0].panes,
    ['textcontainer', 'programrequirementstextcontainer']);
  assert.equal(progs[0].sh, 24);
});

test('parser › International Business lists each concentration once per program', () => {
  // 15 concentrations were reaching the JSON 30 times, because the exchange
  // pane repeats the whole menu and externalLinks took both copies.
  const progs = programsOf('international-business-bsib', UNDERGRAD_PROFILE);
  assert.equal(progs.length, 2);
  assert.equal(progs[1].modality, 'exchange');
  for (const p of progs) {
    const hrefs = p.r.pendingExternal.map(l => normalizeConcentrationHref(l.href));
    assert.equal(hrefs.length, 15, 'the menu should resolve to 15 distinct pages');
    assert.equal(new Set(hrefs).size, hrefs.length, 'duplicate concentration targets');
  }
});

test('parser › no internal _CHOOSE marker escapes', () => {
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.html'))) {
    const name = f.replace(/\.html$/, '');
    const r = /-ms$|-phd$/.test(name) ? grad(name) : ug(name);
    assert.deepEqual(findLeakedMarkers({ requirementSections: r.requirementSections }), []);
  }
});

// ── Dropped tables (the 82-program bug) ──────────────────────────────────────

test('parser › philosophy-ba › all five program options survive', () => {
  // Philosophy's whole major is five mutually-exclusive options, each an <h3>
  // table. The old walk tracked only <h2> and nulled it after each table, so
  // four were dropped and the program shipped 16 SH against a stated 128.
  const r = ug('philosophy-ba');
  assert.equal(r.tablesConsumed, 5);
  assert.equal(concTitles(r).length, 5);
  assert.ok(concTitles(r).some(t => /No Concentration/i.test(t)));
  assert.ok(concTitles(r).some(t => /Law and Ethics/i.test(t)));
});

test('parser › political-science-ba › all eight concentrations, none mandatory', () => {
  const r = ug('political-science-ba');
  assert.equal(concTitles(r).length, 8);
  // Two of the eight hang off an EMPTY <h3> used purely as a bookmark; binding
  // the anchor there instead of to the real heading lost them.
  assert.ok(concTitles(r).some(t => /International Relations and Diplomacy/i.test(t)));
  assert.ok(concTitles(r).some(t => /Law and Legal Studies/i.test(t)));
  // "Political Science Concentrations (Optional)" — must not be forced.
  assert.equal(r.concentrations.minOptions, 0);
});

// ── A co-op as the alternative to a course list ──────────────────────────────

const COOP_KEYS = ['COOP3945', 'COOP3946', 'COOP3947', 'COOP3948'];
const keysOf = node => (node.courses ?? []).map(c => `${c.subject}${c.classId}`);

test('parser › political-science-ba › the experiential choice is ONE section, co-op included', () => {
  // The page prints "Complete one course or experience from the following
  // options" over two areaheader groups, "Courses" and "Co-op or Study Abroad".
  // Two sections meant a student on co-op saw the course row stay unmet.
  const r = ug('political-science-ba');
  assert.ok(!titles(r).includes('Co-op or Study Abroad'), titles(r).join(' | '));
  assert.ok(!titles(r).includes('Courses'), titles(r).join(' | '));
  const s = r.requirementSections.find(x => x.title === 'Political Science Experiential Learning Requirement');
  assert.ok(s, `no experiential section: ${titles(r).join(' | ')}`);
  assert.equal(s.minRequirementCount, 1);
  assert.equal(s.requirements.length, 1);
  assert.equal(s.requirements[0].type, 'OR');
  assert.deepEqual(keysOf(s.requirements[0]),
    ['POLS4910', 'POLS4915', 'POLS4918', 'POLS4942', ...COOP_KEYS]);
  // Study abroad has no registration to name, so its sentence must survive.
  assert.ok(s.notes.some(n => /study-abroad experience/.test(n)), JSON.stringify(s.notes));
  // The codeless half carried creditsRequired: 4, which the planner spent as a
  // prose label on top of the course — the fold must not carry it over.
  assert.equal(s.creditsRequired, undefined);
});

// The fold's refusals, each one hostile. Built from the parsed BA pair so the
// shapes are the real ones, then broken one property at a time.
const pair = () => {
  const course = {
    type: 'SECTION', title: 'Courses', minRequirementCount: 1,
    requirements: [{ type: 'OR', courses: [
      { type: 'COURSE', subject: 'POLS', classId: 4910 },
      { type: 'COURSE', subject: 'POLS', classId: 4942 },
    ] }],
    notes: ['Complete one of the following:'],
  };
  const alt = {
    type: 'SECTION', title: 'Co-op or Study Abroad', minRequirementCount: 1,
    requirements: [], creditsRequired: 4,
    notes: ['Complete one cooperative education experience or one study-abroad experience.'],
  };
  return [course, alt];
};
const STATED = ['Complete one course or experience from the following options.'];
const H = 'Experiential Learning Requirement';

test('foldCoopAlternative › folds the real shape, in either order', () => {
  for (const sections of [pair(), pair().reverse()]) {
    const out = foldCoopAlternative(sections, H, STATED, UNDERGRAD_PROFILE);
    assert.equal(out.length, 1);
    assert.deepEqual(keysOf(out[0].requirements[0]), ['POLS4910', 'POLS4942', ...COOP_KEYS]);
  }
});

test('foldCoopAlternative › the disjunction can be stated inside the table (the BS)', () => {
  const [course, alt] = pair();
  course.notes = ['Complete one course or experience from the following:'];
  course.requirements[0] = { type: 'XOM', numCreditsMin: 4, courses: course.requirements[0].courses };
  const out = foldCoopAlternative([course, alt], H, [], UNDERGRAD_PROFILE);
  assert.equal(out.length, 1);
  assert.equal(out[0].requirements[0].type, 'OR', 'a 4 SH pool would refuse a 0 SH co-op');
});

test('foldCoopAlternative › refuses when nothing says the two are alternatives', () => {
  // The same two groups also read as "take a course AND do a co-op". Folding
  // that would delete a requirement, so the statement is not optional.
  const s = pair();
  assert.equal(foldCoopAlternative(s, H, [], UNDERGRAD_PROFILE), s);
  assert.equal(foldCoopAlternative(s, H, ['Complete both of the following.'], UNDERGRAD_PROFILE), s);
});

test('foldCoopAlternative › refuses anything but the anchored co-op sentence', () => {
  for (const note of [
    'Complete one cooperative education experience or one study-abroad experience, approved by the department.',
    'Complete one international co-op experience.',
    'Complete at least one "international semester" via study abroad, international internship, international co-op, or two short-term programs.',
  ]) {
    const [course, alt] = pair();
    alt.notes = [note];
    const s = [course, alt];
    assert.equal(foldCoopAlternative(s, H, STATED, UNDERGRAD_PROFILE), s, note);
  }
  // Extra prose beside the sentence may carry a condition: refuse.
  const [course, alt] = pair();
  alt.notes = [...alt.notes, 'Must be completed after the second year.'];
  const s = [course, alt];
  assert.equal(foldCoopAlternative(s, H, STATED, UNDERGRAD_PROFILE), s);
});

test('foldCoopAlternative › refuses a course side that one OR cannot hold', () => {
  const variants = [
    c => { c.requirements.push({ type: 'COURSE', subject: 'POLS', classId: 4918 }); },  // two nodes
    c => { c.requirements[0].courses.push({ type: 'AND', courses: [] }); },            // a lab pair
    c => { c.requirements[0].courses.push({ type: 'RANGE', subject: 'POLS', idRangeStart: 4000, idRangeEnd: 4999 }); },
    c => { c.requirements = [{ type: 'AND', courses: c.requirements[0].courses }]; },  // all of them
  ];
  for (const breakIt of variants) {
    const [course, alt] = pair();
    breakIt(course);
    const s = [course, alt];
    assert.equal(foldCoopAlternative(s, H, STATED, UNDERGRAD_PROFILE), s);
  }
});

test('foldCoopAlternative › refuses on a graduate page and on a third group', () => {
  const s = pair();
  assert.equal(foldCoopAlternative(s, H, STATED, GRAD_PROFILE), s,
    'COOP 3945–3948 are undergraduate registrations');
  const three = [...pair(), { type: 'SECTION', title: 'Other', requirements: [], minRequirementCount: 1 }];
  assert.equal(foldCoopAlternative(three, H, STATED, UNDERGRAD_PROFILE), three);
});

// ── Concentrations misread as mandatory requirements ─────────────────────────

test('parser › cs-bscs › concentrations are options, not a "Program Requirement"', () => {
  const r = ug('cs-bscs');
  assert.equal(concTitles(r).length, 5);
  assert.equal(r.concentrations.minOptions, 1);
  // The AI concentration follows <h2>Program Requirement</h2><p>…</p><hr/>, so
  // attributing tables to the last h2 made it a required section by that name.
  assert.ok(!titles(r).includes('Program Requirement'),
    `leaked a mandatory section: ${titles(r).join(' | ')}`);
});

test('parser › physics-bs › an inline optional concentration is not required', () => {
  // No gateway <ul> points at "Astrophysics Concentration (Optional)", so the
  // structural rule finds nothing and the narrow title fallback must catch it.
  const r = ug('physics-bs');
  assert.deepEqual(concTitles(r), ['Astrophysics Concentration (Optional)']);
  assert.equal(r.concentrations.minOptions, 0);
});

test('parser › art-ba › mutually exclusive options both become concentrations', () => {
  const r = ug('art-ba');
  assert.equal(concTitles(r).length, 2);
  assert.ok(concTitles(r).some(t => /Art History and Visual Studies/i.test(t)));
  assert.ok(concTitles(r).includes('Electives Option'));
});

// ── Structural variants found by the corpus census ───────────────────────────

test('parser › bioengineering-phd › requirements spanning two panes are both read', () => {
  // #curriculumtextcontainer AND #advancedentryphdprogramrequirementstextcontainer.
  // Taking only the first match halved 52 programs.
  const r = grad('bioengineering-phd');
  assert.ok(r.tablesConsumed >= 6, `only ${r.tablesConsumed} tables consumed`);
});

test('parser › economics-ms › tables nested inside a <ul> are not lost', () => {
  // Two of its four tables sit inside <ul class="tightlist">; treating a list
  // as a leaf made them invisible.
  const r = grad('economics-ms');
  assert.equal(r.tablesConsumed, 4);
  assert.ok(concTitles(r).some(t => /Data Science for Economics/i.test(t)));
});

test('parser › bsba › off-page concentrations are reported for pre-fetching', () => {
  // Business lists its concentrations as links, not tables. Parsing is
  // synchronous and fetching is not, so the parser surfaces them instead.
  const r = ug('bsba');
  assert.ok(r.pendingExternal.length >= 15, `found ${r.pendingExternal.length}`);
  assert.ok(r.pendingExternal.every(l => /\/concentrations\//.test(l.href)));
});

test('parser › bsba + conc-finance › an injected resolver produces options', () => {
  const finance = load('conc-finance');
  const r = parseRequirements(load('bsba'), UNDERGRAD_PROFILE, {
    resolveExternal: href => (/finance/.test(href) ? finance : null),
  });
  assert.ok(concTitles(r).some(t => /Finance/i.test(t)),
    `expected a Finance concentration, got: ${concTitles(r).join(' | ')}`);
});

test('href normalization › the three shapes the catalog emits collapse to one', () => {
  const want = 'https://catalog.northeastern.edu/undergraduate/business/concentrations/finance/';
  for (const raw of [
    '/undergraduate/business/concentrations/finance',
    '/undergraduate/business/concentrations/finance/',
    '/undergraduate/business/concentrations/finance/index.html',
    '  /undergraduate/business/concentrations/finance/   ',   // real: whitespace inside the href
  ]) assert.equal(normalizeConcentrationHref(raw), want, raw);
});

// ── Credit totals ────────────────────────────────────────────────────────────

test('totalCredits › prefers the stated requirement over the sample plan', () => {
  // CS BSCS states 134; its plan grids total 135. The old code read the grid.
  const { value, source } = parseTotalCredits(load('cs-bscs'), UNDERGRAD_PROFILE);
  assert.equal(value, 134);
  assert.match(source, /^stated/);
});

test('totalCredits › ignores "N semester hours in the major"', () => {
  // POLS states 128 overall and 52 in the major; the subtotal must not win.
  const { value } = parseTotalCredits(load('political-science-ba'), UNDERGRAD_PROFILE);
  assert.equal(value, 128);
});

test('totalCredits › reads a graduate total stated only in prose', () => {
  const { value, source } = parseTotalCredits(load('economics-ms'), GRAD_PROFILE);
  assert.ok(value >= 8 && value < 150, `got ${value}`);
  assert.match(source, /^stated/);
});

// ── Sample plan of study ─────────────────────────────────────────────────────

test('planOfStudy › course codes come from anchors, not cell text', () => {
  // Compound cells read as "ME 2355and ME 2356" and "ME 3475 or  3480" — the
  // alternative drops its subject prefix — so a text regex loses most of them.
  const codes = extractPlanOfStudyCourses(load('cs-bscs'));
  assert.ok(codes.length > 20, `only ${codes.length} codes`);
  assert.ok(codes.every(c => /^[A-Z]{2,6}\d+$/.test(c)), 'malformed key present');
  // Placeholders ("Elective", "Co-op", "Vacation") have no anchor and are skipped.
  assert.ok(!codes.some(c => /ELECTIVE|COOP|VACATION/i.test(c)));
});

test('planOfStudy › never drawn from the requirement panes', () => {
  // The plan is a witness, not a requirement source; reading it as one is the
  // bug that gave Nursing BSN four phantom sections.
  const r = ug('cs-bscs');
  assert.ok(r.excludedPanes.every(p => /^planofstudy/.test(p.id)));
});

// ── Accumulated-credit repeatable course ──────────────────────────────────────
// Studio Art BFA's real page shape: a comment row carries the credit total in its
// OWN hourscol (last-resort credit source), followed by exactly one indented
// course row. commitChooseGroup ordinarily collapses "one course after a credit
// annotation" to a bare COURSE (credit given elsewhere) — except when the credit
// is implausible for a single instance, which instead signals SH accumulated
// across many repeat placements of one repeatable course.

const page = body => parse(`<html><body><div id="programrequirementstextcontainer">${body}</div></body></html>`);
const indentedCourseRow = (subj, num, title) => `
  <tr class="even"><td class="codecol"><div style="margin-left:20px;" class="blockindent">
    <a href="#" title="${subj} ${num}" class="bubblelink code">${subj}&#160;${num}</a></div></td>
    <td>${title}</td><td class="hourscol"></td></tr>`;
const commentRowWithHours = (text, hours) => `
  <tr class="odd"><td colspan="2"><span class="courselistcomment">${text}</span></td>
    <td class="hourscol">${hours}</td></tr>`;

test('parser › a comment-row credit implausible for one course becomes an accumulate XOM', () => {
  const r = parseRequirements(page(`
    <h2>Requirements</h2>
    <table class="sc_courselist"><tbody>
      ${commentRowWithHours('These courses generally have the following course number:', 68)}
      ${indentedCourseRow('SMFA', '3000', 'Museum of Fine Arts Studio (4 to 12 SH)')}
    </tbody></table>`), UNDERGRAD_PROFILE);
  assert.equal(r.requirementSections.length, 1);
  assert.deepEqual(r.requirementSections[0].requirements, [
    { type: 'XOM', accumulate: true, numCreditsMin: 68, courses: [{ type: 'COURSE', subject: 'SMFA', classId: 3000 }] },
  ]);
});

test('parser › an ordinary small comment-row credit still collapses to a bare COURSE', () => {
  // Regression guard for the pre-existing behavior this shares a code path with:
  // a plausible single-course credit annotation means "credit given elsewhere",
  // not "accumulate across repeats" — must not become an XOM at all. Same
  // non-matching comment text as the accumulate case above (so both hit the same
  // last-resort-hourscol branch), just a plausible credit value.
  const r = parseRequirements(page(`
    <h2>Requirements</h2>
    <table class="sc_courselist"><tbody>
      ${commentRowWithHours('These courses generally have the following course number:', 3)}
      ${indentedCourseRow('CS', '4995', 'Independent Study')}
    </tbody></table>`), UNDERGRAD_PROFILE);
  assert.equal(r.requirementSections.length, 1);
  assert.deepEqual(r.requirementSections[0].requirements, [
    { type: 'COURSE', subject: 'CS', classId: 4995 },
  ]);
});
