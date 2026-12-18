// ═══════════════════════════════════════════════════════════════════
// AUDIT RECORD → PLAN  (pure — no React, no I/O)
//
// Turns what a degree audit document SAYS (auditParse.js) into a plan slot the
// app can open, plus a REPORT of every decision taken on the way. The review
// screen draws the report; nothing is written until the student confirms it.
//
// ## The rule that governs every decision here
//
// A plan placement is not neutral. A course placed in a term that has already
// begun is read by the planner as TAKEN — it counts toward requirements,
// unlocks prerequisites, earns credit. So importing the wrong thing into the
// past is not "a slightly untidy plan", it is the app telling a student they
// have completed a course they never sat. Every rule below picks the side
// where the worst outcome is a course the student has to add back by hand:
//
//   • A PLANNED course in a term that had begun by the document's print date,
//     and that the student's record does not show, is LEFT OUT. The real plan
//     we hold has six of these (Spring 2026: CS 2800, ARTD 2360, …) — the
//     planner keeps stale plans, so this is the common case, not an edge.
//   • A planned course the record already shows taken is NOT planned again
//     unless the catalog says it repeats. The same real plan carries four such
//     leftovers (CS 3100, CS 3101, MATH 2331/2341 completed in 2026 and still
//     planned for Fall 2027). The student can keep them with one switch.
//   • A completed course whose term the document does not state goes to
//     Incoming Credit — counted, ahead of every term, but visibly NOT placed
//     in a term we made up. The plan export prints its "Completed Courses"
//     with no terms at all; the audit page has them, and is used when given.
//   • A code the catalog does not hold is never swapped for a look-alike: its
//     title may SUGGEST candidates, and only the student can accept one.
//
// Nothing is dropped silently: every course of the document is either placed
// or appears in `report.items` with the reason.
// ═══════════════════════════════════════════════════════════════════

import { courseIdOf, gradeKind } from "./auditParse.js";
import { abbrevMatch, rankByTitle } from "./abbrevMatch.js";
import { GRADE_SYMBOLS } from "../gradeSystem.js";
import { buildCohortSemesters, cohortTermChoices } from "../semGrid.js";

const INCOMING = "incoming";

/** Months → the term a co-op of that length must start in (NU rules live in specialTerms). */
const FULL = new Set(["fall", "spring"]);

/**
 * @param {import('./auditParse.js').AuditRecord} record
 * @param {object} ctx
 * @param {Record<string, object>} ctx.courseMap   id → normalized course
 * @param {import('../../ports/ICalendar.js').ICalendar} ctx.calendar
 * @param {{name: string, path: string, kind: 'major'|'minor', studentType?: string}[]} [ctx.programs]
 * @param {object} [ctx.options]
 * @param {{sem: string, year: number}|null} [ctx.options.entry]  the student's own answer
 * @param {boolean} [ctx.options.keepPlannedRepeats]
 * @param {Record<string, string>} [ctx.options.accept]  printed code key → course id the student accepted
 * @param {Record<string, string|null>} [ctx.options.programChoice]  raw program text → chosen path ('' = none)
 * @param {Date|string} [ctx.options.asOf]  overrides the print date (tests)
 */
export function buildPlanFromAudit(record, { courseMap = {}, calendar, programs = [], options = {} } = {}) {
  const items = [];
  const note = (kind, fields = {}) => items.push({ kind, ...fields });
  const types = calendar.getSemesterTypes();
  const typeById = new Map(types.map(t => [t.id, t]));
  const semIdOf = (season, year) => {
    const t = typeById.get(season);
    return t ? `${t.idPrefix ?? t.id}${year}` : null;
  };

  const asOf = options.asOf ? new Date(options.asOf)
    : record.header.printed ? new Date(`${record.header.printed}T12:00:00`)
    : new Date();
  const begun = (season, year) => {
    const start = calendar.getTermStart?.(season, year);
    return start ? start <= asOf : false;
  };

  // ── Resolve a printed code to a catalog id ─────────────────────────
  const codeKey = (code) => `${code.subject} ${code.number}`;
  const unresolvedSeen = new Map();
  const resolve = (code, title) => {
    const accepted = options.accept?.[codeKey(code)];
    if (accepted && courseMap[accepted]) return accepted;
    const id = courseIdOf(code);
    if (courseMap[id]) return id;
    if (!unresolvedSeen.has(codeKey(code))) {
      // The app's courseMap also holds repeat-instance clones ("CS3100#2");
      // a suggestion is a catalog course, never a second take of one.
      const candidates = Object.values(courseMap)
        .filter(c => c.subject === code.subject && !String(c.id).includes("#"))
        .map(c => ({ id: c.id, title: c.title }));
      unresolvedSeen.set(codeKey(code), true);
      note("unresolved", { code: codeKey(code), title, suggestions: rankByTitle(title, candidates) });
    }
    return null;
  };
  const isWork = (id) => courseMap[id]?.coop?.kind ?? null;

  // ── Normalise a season a calendar may not have ──────────────────────
  // Full summer has no row of its own; it is placed in the first half and
  // said so. Winter has no NU equivalent at all, so it is reported, unplaced.
  const placeableSeason = (season, ctxText) => {
    if (season === "sumFull" && typeById.has("sumA")) {
      note("summer-full", { term: ctxText });
      return "sumA";
    }
    if (!season || !typeById.has(season)) {
      note("unplaceable-term", { term: ctxText });
      return null;
    }
    return season;
  };

  // ── 1. The record: what the student has taken or is taking ──────────
  /** @type {{id, season, year, hours, grade, transfer, registered, title, line}[]} */
  const recordTakes = [];
  const recordIds = new Set();
  for (const t of record.takes ?? []) {
    const kind = gradeKind(t.grade);
    if (kind === "planned") continue;
    const id = resolve(t.code, t.title);
    if (!id) continue;
    recordTakes.push({
      id, season: t.season, year: t.year, hours: t.hours, grade: t.grade,
      transfer: kind === "transfer", registered: kind === "registered",
      title: t.title, code: codeKey(t.code), termText: t.termCode,
    });
    recordIds.add(id);
  }

  // The plan export's "Completed Courses": no terms. Each is looked up in the
  // audit page first (exact term), then in a begun term of the plan grid
  // (the same student put it there), and otherwise goes to Incoming Credit.
  const planTermOf = new Map(); // id → [{season, year}] of begun plan terms naming it
  for (const term of record.terms ?? []) {
    if (!term.season || !begun(term.season === "sumFull" ? "sumA" : term.season, term.year)) continue;
    for (const c of term.courses) {
      const id = courseIdOf(c.code);
      if (!planTermOf.has(id)) planTermOf.set(id, []);
      planTermOf.get(id).push({ season: term.season, year: term.year });
    }
  }
  const usedPlanEntries = new Set(); // `${id}|${season}${year}` consumed by a completed course
  for (const c of record.completed ?? []) {
    const id = resolve(c.code, c.title);
    if (!id) continue;
    if (recordIds.has(id)) continue; // the audit page already placed it, with its term
    const fromPlan = planTermOf.get(id)?.[0] ?? null;
    if (fromPlan) usedPlanEntries.add(`${id}|${fromPlan.season}${fromPlan.year}`);
    recordTakes.push({
      id, season: fromPlan?.season ?? null, year: fromPlan?.year ?? null,
      hours: c.hours, grade: null, transfer: false, registered: false,
      title: c.title, code: codeKey(c.code), termText: null, termFrom: fromPlan ? "plan" : null,
    });
    recordIds.add(id);
  }

  // ── 2. The entry term ─────────────────────────────────────────────────
  const choices = cohortTermChoices(calendar);
  const ord = (season, year) => year * 100 + parseInt(typeById.get(season)?.months?.[0] ?? "0", 10);
  let entry = null, entrySource = null;
  if (options.entry?.sem && options.entry?.year) {
    entry = { sem: options.entry.sem, year: options.entry.year }; entrySource = "chosen";
  } else if (record.header.catalogYear && choices.entry.includes(record.header.catalogYear.season)) {
    entry = { sem: record.header.catalogYear.season, year: record.header.catalogYear.year }; entrySource = "catalog-year";
  } else {
    // The earliest term of the student's own record, when EVERY non-transfer
    // take has one; a single term-less take could be the earliest of all.
    const own = recordTakes.filter(t => !t.transfer);
    const dated = own.filter(t => t.season).sort((a, b) => ord(a.season, a.year) - ord(b.season, b.year));
    // The fall at or before a term: NU entry is fall or spring, and a summer
    // first term belongs to the academic year that began the fall before.
    const fallAtOrBefore = (s) => ({ sem: "fall", year: s.season === "fall" ? s.year : s.year - 1 });
    if (dated.length && dated.length === own.length) {
      const first = dated[0];
      entry = choices.entry.includes(first.season) ? { sem: first.season, year: first.year } : fallAtOrBefore(first);
      entrySource = "record";
    } else {
      // A GUESS, and labelled one: the plan export states no entry term and no
      // completed course's term. With prior coursework, the fall at or before
      // the first planned term; with none, the first planned term itself. The
      // review screen asks the student to confirm it before anything is written.
      const firstPlanned = (record.terms ?? [])
        .filter(t => t.season && typeById.has(t.season === "sumFull" ? "sumA" : t.season))
        .map(t => ({ season: t.season === "sumFull" ? "sumA" : t.season, year: t.year }))
        .sort((a, b) => ord(a.season, a.year) - ord(b.season, b.year))[0];
      if (!firstPlanned) entry = { sem: "fall", year: asOf.getFullYear() };
      else if (own.length || !choices.entry.includes(firstPlanned.season)) entry = fallAtOrBefore(firstPlanned);
      else entry = { sem: firstPlanned.season, year: firstPlanned.year };
      entrySource = "guess";
    }
  }
  const entryOrd = ord(entry.sem, entry.year);

  // ── 3. Place the record ───────────────────────────────────────────────
  const placements = {};
  const grades = {};
  const shOverrides = {};
  const specialTermPl = {};
  const placedAt = new Map(); // id → semId (first take)
  const takesOf = new Map();  // base id → count
  const lastOrdUsed = [];

  const nextInstanceId = (id) => {
    const n = (takesOf.get(id) ?? 0) + 1;
    takesOf.set(id, n);
    return n === 1 ? id : `${id}#${n}`;
  };

  const coopTerms = []; // {id, season, year, from}

  for (const t of recordTakes) {
    const work = isWork(t.id);
    if (work && t.season) { coopTerms.push({ id: t.id, season: t.season, year: t.year, from: "record", work }); continue; }
    let semId = INCOMING;
    if (t.transfer) {
      semId = INCOMING;
    } else if (t.season) {
      const season = placeableSeason(t.season, `${t.termText ?? t.season} ${t.year}`);
      if (season && ord(season, t.year) >= entryOrd) semId = semIdOf(season, t.year);
      else if (season) note("before-entry", { code: t.code, title: t.title, term: `${season} ${t.year}` });
    } else {
      note("no-term", { code: t.code, title: t.title });
    }
    const pid = nextInstanceId(t.id);
    placements[pid] = semId;
    if (!placedAt.has(t.id)) placedAt.set(t.id, semId);
    if (semId !== INCOMING) lastOrdUsed.push(semId);
    if (t.transfer) grades[pid] = "T";
    else if (t.grade && GRADE_SYMBOLS.includes(t.grade)) grades[pid] = t.grade;
    // The record's credit is a fact about THIS take (a variable-credit course,
    // a transfer that came in at a different value). A 0.0 is uAchieve's
    // duplicate accounting (">X — credit removed"), never the course's size.
    const catSH = courseMap[t.id]?.sh;
    if (t.hours > 0 && catSH != null && Math.abs(t.hours - catSH) > 1e-9) shOverrides[pid] = t.hours;
    // A title that does not look like its code's is how a REUSED number would
    // show. Transfer rows print the source credential ("IB : MATH: ANALYSIS")
    // and generic-credit numbers are titled "Elective" in the catalog, so both
    // differ by design and saying so would only be noise.
    const printed = t.title;
    const full = courseMap[t.id]?.title;
    if (printed && full && !t.transfer && !/^elective$/i.test(full)
        && abbrevMatch(printed, full).recall < 0.5) {
      note("title-differs", { code: t.code, title: printed, catalogTitle: full });
    }
  }

  // ── 4. The plan: what the student intends to take ──────────────────
  const planned = [];
  for (const term of record.terms ?? []) {
    for (const c of term.courses) planned.push({ ...c, season: term.season, year: term.year, termLabel: `${term.label} ${term.year}` });
  }
  // Planned takes the audit page lists but the plan export did not.
  for (const t of record.takes ?? []) {
    if (gradeKind(t.grade) !== "planned") continue;
    if (planned.some(p => courseIdOf(p.code) === courseIdOf(t.code) && p.season === t.season && p.year === t.year)) continue;
    planned.push({ code: t.code, hours: t.hours, title: t.title, season: t.season, year: t.year, termLabel: `${t.termCode}` });
  }
  planned.sort((a, b) => ord(a.season ?? "fall", a.year) - ord(b.season ?? "fall", b.year));

  const plannedIds = new Set();
  for (const p of planned) {
    const id = resolve(p.code, p.title);
    if (!id) continue;
    const key = `${id}|${p.season}${p.year}`;
    if (usedPlanEntries.has(key)) continue; // it IS the completed course, placed above
    const season = placeableSeason(p.season, p.termLabel);
    if (!season) continue;
    const ctx = { code: codeKey(p.code), title: p.title, term: p.termLabel };

    if (begun(season, p.year)) {
      // On the record in this very term? Then it is already placed as taken.
      if (placedAt.get(id) === semIdOf(season, p.year)) continue;
      note("past-planned", ctx);
      continue;
    }
    if (ord(season, p.year) < entryOrd) { note("before-entry", ctx); continue; }

    const work = isWork(id);
    if (work) { coopTerms.push({ id, season, year: p.year, from: "plan", work }); continue; }

    const repeatable = !!courseMap[id]?.repeatable;
    if (recordIds.has(id) && !repeatable && !options.keepPlannedRepeats) {
      note("already-taken", { ...ctx, takenIn: placedAt.get(id) ?? null });
      continue;
    }
    if (plannedIds.has(id) && !repeatable) { note("duplicate-planned", ctx); continue; }
    plannedIds.add(id);
    const pid = nextInstanceId(id);
    const semId = semIdOf(season, p.year);
    placements[pid] = semId;
    if (!placedAt.has(id)) placedAt.set(id, semId);
    lastOrdUsed.push(semId);
  }

  // ── 5. Co-ops: a work-experience course marks a block, not a card ────
  //
  // uAchieve registers COOP 3945 in the term a co-op starts and leaves the
  // rest of the run blank, so the LENGTH is not in the document. NU sells
  // co-ops in two shapes (see specialTerms): 6 months starting in spring or
  // Summer B, and 4 months in a full term or starting Summer A. Six is the
  // default because it is ~two thirds of the corpus; it drops to four when the
  // term a six-month run would swallow is carrying a real course load. Either
  // way the review says the length was assumed.
  const shIn = (semId) => Object.entries(placements)
    .filter(([, s]) => s === semId)
    .reduce((n, [pid]) => n + (shOverrides[pid] ?? courseMap[pid.split("#")[0]]?.sh ?? 0), 0);
  const nextOf = (season, year) => {
    const order = ["spring", "sumA", "sumB", "fall"];
    const i = order.indexOf(season);
    return i < 0 ? null : i === 3 ? { season: "spring", year: year + 1 } : { season: order[i + 1], year };
  };
  const prevOf = (season, year) => {
    const order = ["spring", "sumA", "sumB", "fall"];
    const i = order.indexOf(season);
    return i < 0 ? null : i === 0 ? { season: "fall", year: year - 1 } : { season: order[i - 1], year };
  };
  const coopSeen = new Set();
  for (const c of coopTerms) {
    const key = `${c.season}${c.year}`;
    if (coopSeen.has(key)) continue;
    coopSeen.add(key);
    let start = { season: c.season, year: c.year }, duration = 4;
    if (c.work === "coop") {
      if (c.season === "spring" || c.season === "sumB") {
        const swallowed = nextOf(c.season, c.year);
        duration = swallowed && shIn(semIdOf(swallowed.season, swallowed.year)) > 4 ? 4 : 6;
      } else if (c.season === "fall") {
        // Only reach back into Summer B when that term is inside the plan: a
        // co-op cannot start before the student does, and reaching back past
        // the entry term used to drop the whole block as "before entry".
        const before = prevOf("fall", c.year);
        if (ord(before.season, before.year) >= entryOrd
            && shIn(semIdOf(before.season, before.year)) <= 4 && !coopSeen.has(`${before.season}${before.year}`)) {
          start = before; duration = 6;
        }
      }
    } else {
      duration = FULL.has(c.season) ? 4 : 2;
    }
    if (c.work === "coop" && start.season === "sumB" && duration === 4) start = { season: c.season, year: c.year };
    const semId = semIdOf(start.season, start.year);
    if (ord(start.season, start.year) < entryOrd) { note("before-entry", { code: c.id, term: `${start.season} ${start.year}` }); continue; }
    const typeId = c.work === "intern" ? "intern" : "coop";
    specialTermPl[`${typeId}-audit-${semId}`] = { typeId, semId, duration, courseId: c.id };
    lastOrdUsed.push(semId);
    if (duration === 6) {
      const n = nextOf(start.season, start.year);
      if (n) lastOrdUsed.push(semIdOf(n.season, n.year));
    }
    note("coop-assumed", { code: c.id, term: semId, duration });
  }

  // ── 6. Graduation: the last term anything occupies ───────────────────
  const semOrd = (semId) => {
    for (const t of types) {
      const p = t.idPrefix ?? t.id;
      if (semId.startsWith(p) && /^\d{4}$/.test(semId.slice(p.length))) return { season: t.id, year: +semId.slice(p.length) };
    }
    return null;
  };
  let last = null;
  for (const s of lastOrdUsed) {
    const so = semOrd(s);
    if (so && (!last || ord(so.season, so.year) > ord(last.season, last.year))) last = so;
  }
  let grad;
  if (!last || ord(last.season, last.year) < entryOrd) grad = { sem: entry.sem, year: entry.year + 4 };
  else if (choices.graduation.includes(last.season)) grad = { sem: last.season, year: last.year };
  else {
    // A plan ends with a WHOLE summer (semGrid.cohortTermChoices): a last
    // course in Summer A still ends the plan in the summer's last session.
    const sameTheme = choices.graduation.find(g => typeById.get(g)?.theme === typeById.get(last.season)?.theme);
    grad = { sem: sameTheme ?? "fall", year: last.year };
  }

  // Every placement must land inside the window the plan will draw.
  const window = new Set(buildCohortSemesters(entry.sem, entry.year, grad.sem, grad.year, calendar).map(s => s.id));
  for (const [pid, semId] of Object.entries(placements)) {
    if (!window.has(semId)) { note("outside-window", { code: pid, term: semId }); placements[pid] = INCOMING; }
  }

  // ── 7. Programs ──────────────────────────────────────────────────────
  const majorsRaw = record.header.programs ?? [];
  const minorsRaw = [
    ...(record.header.minors ?? []),
    ...(record.requirements ?? []).filter(r => r.kind === "minor").map(r => r.title),
  ];
  const resolveProgram = (raw, kind) => {
    const chosen = options.programChoice?.[raw];
    const candidates = matchProgram(raw, programs.filter(p => p.kind === kind));
    const match = chosen !== undefined
      ? (chosen ? programs.find(p => p.path === chosen) ?? null : null)
      : candidates.length === 1 ? candidates[0] : null;
    return { raw, kind, match, candidates };
  };
  const majors = majorsRaw.slice(0, 2).map(r => resolveProgram(r, "major"));
  const minors = [...new Set(minorsRaw.map(r => r.toLowerCase()))].slice(0, 2)
    .map(lower => resolveProgram(minorsRaw.find(r => r.toLowerCase() === lower), "minor"));
  for (const r of record.requirements ?? []) {
    if (r.kind === "concentration") note("concentration-not-set", { title: r.title });
  }
  for (const c of record.header.concentrations ?? []) note("concentration-not-set", { title: c });
  if (majorsRaw.length > 2) note("extra-programs", { titles: majorsRaw.slice(2) });

  // ── 8. What the document said and we did not read ─────────────────────
  for (const u of record.unread ?? []) note("unread-line", { text: u.text, line: u.line });
  for (const g of record.ignored ?? []) {
    if (g.reason === "personal") continue;
    note("not-a-course", { text: g.text });
  }

  const studentType = majors[0]?.match?.studentType ?? "undergrad";
  const data = {
    version: 1,
    entSem: entry.sem, entYear: entry.year, gradSem: grad.sem, gradYear: grad.year,
    placements, reservations: {}, specialTermPl, shOverrides, grades,
    placedOut: [], substitutions: [],
    major: majors[0]?.match?.path ?? "", major2: majors[1]?.match?.path ?? "",
    conc: "", conc2: "",
    minor1: minors[0]?.match?.path ?? "", minor2: minors[1]?.match?.path ?? "",
    studentType,
  };

  const placedCount = Object.values(placements).filter(s => s !== INCOMING).length;
  const incomingCount = Object.values(placements).filter(s => s === INCOMING).length;
  return {
    data,
    name: record.header.planName || null,
    studentType,
    report: {
      entry: { ...entry, source: entrySource },
      grad,
      counts: {
        placed: placedCount, incoming: incomingCount, coops: Object.keys(specialTermPl).length,
        grades: Object.keys(grades).length,
      },
      programs: [...majors, ...minors],
      sources: record.sources,
      items,
    },
  };
}

// ── Program names ─────────────────────────────────────────────────────

const norm = (s) => String(s ?? "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();

/**
 * Split a program title into {name, degree, campus}, in either order:
 *   ours      "Computer Science and Mathematics, BS (Boston)"
 *   uAchieve  "BS Computer Science and Mathematics (Boston)"
 *   minors    "Robotics, Minor" / "Robotics"
 */
export function splitProgramTitle(title) {
  let s = String(title ?? "").trim();
  let campus = null;
  const c = /\(([^)]+)\)\s*$/.exec(s);
  if (c) { campus = norm(c[1]); s = s.slice(0, c.index).trim(); }
  let degree = null;
  const comma = /,\s*([^,]+)$/.exec(s);
  if (comma) { degree = comma[1].trim(); s = s.slice(0, comma.index).trim(); }
  else {
    // A leading degree token is a short word carrying at least two capitals
    // (BS, BSCS, PharmD, MS) — "Biology" is a name, "BS" is a degree.
    const lead = /^([A-Z][A-Za-z]{0,7})\s+(.+)$/.exec(s);
    if (lead && (lead[1].match(/[A-Z]/g) ?? []).length >= 2) { degree = lead[1]; s = lead[2]; }
  }
  return { name: norm(s), degree: degree ? degree.toLowerCase().replace(/[^a-z]/g, "") : null, campus };
}

/**
 * Programs a printed title can mean. Name and campus must agree; the degree
 * only narrows, because the two systems spell it differently (uAchieve "BS",
 * catalog "BSCS"). One candidate is a match; several are a question for the
 * student, never a pick.
 */
export function matchProgram(raw, programs) {
  const want = splitProgramTitle(raw);
  if (!want.name) return [];
  const compact = (s) => String(s ?? "").replace(/\s+/g, "");
  const campusOk = (have) => !(want.campus && have.campus && compact(want.campus) !== compact(have.campus));
  let same = programs.filter(p => {
    const have = splitProgramTitle(p.name);
    return have.name === want.name && campusOk(have);
  });
  // A title whose spaces were lost in extraction ("BSComputerScience…") cannot
  // be split into degree and name, so it is compared whole against both
  // orders of ours. Still an exact comparison, just of the letters.
  if (!same.length) {
    const w = compact(want.degree ?? "") + compact(want.name);
    same = programs.filter(p => {
      const have = splitProgramTitle(p.name);
      if (!campusOk(have)) return false;
      const n = compact(have.name), d = compact(have.degree ?? "");
      return w === d + n || w === n + d || w === n;
    });
  }
  if (same.length <= 1 || !want.degree) return same;
  const exact = same.filter(p => splitProgramTitle(p.name).degree === want.degree);
  if (exact.length) return exact;
  const prefix = same.filter(p => (splitProgramTitle(p.name).degree ?? "").startsWith(want.degree));
  return prefix.length ? prefix : same;
}
