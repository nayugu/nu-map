// ═══════════════════════════════════════════════════════════════════
// AUDIT RECORD → PLAN  (pure — no React, no I/O)
//
// Turns what a degree audit document SAYS (auditParse.js) into a plan slot.
// This imports COURSES, and only courses: it does not second-guess the
// student's plan. A course the audit lists is placed where the audit puts it,
// and the student knows what they are doing with it.
//
// Four rules, all of them about reading rather than judging:
//
//   • A course is identified by its CODE, never its title. Titles are
//     Banner's 30-character short forms and vary; codes are exact. A code the
//     catalog does not hold is listed in `report.unknownCodes` and left out —
//     never swapped for a look-alike.
//   • A course whose term the document states is placed in that term. One it
//     does not (the plan export's undated "Completed Courses", transfer
//     credit) goes to Incoming Credit.
//   • Co-ops are not placed. The document marks the term a co-op starts and
//     not how long it runs, so placing one would mean inventing its length.
//   • Programs are matched to whatever the audit names.
// ═══════════════════════════════════════════════════════════════════

import { courseIdOf, gradeKind } from "./auditParse.js";
import { GRADE_SYMBOLS } from "../gradeSystem.js";
import { buildCohortSemesters, cohortTermChoices } from "../semGrid.js";
import { NUM_YEARS } from "../constants.js";

const INCOMING = "incoming";
// A graduate plan's default length, as in New Plan and first-run setup.
const GRAD_YEARS = 2;

/**
 * @param {import('./auditParse.js').AuditRecord} record
 * @param {object} ctx
 * @param {Record<string, object>} ctx.courseMap   id → normalized course
 * @param {import('../../ports/ICalendar.js').ICalendar} ctx.calendar
 * @param {{name: string, path: string, kind: 'major'|'minor', studentType?: string}[]} [ctx.programs]
 * @param {Date|string} [ctx.asOf]  overrides the print date (tests)
 * @param {{sem: string, year: number}} [ctx.entry]  the student's cohort, when they have set it
 * @param {{sem: string, year: number}} [ctx.grad]
 * @returns {{data: object, name: string|null, studentType: string,
 *            report: {courses: number, unknownCodes: string[], alreadyCompleted: string[], unread: string[],
 *                     entry: {sem: string, year: number}, grad: {sem: string, year: number},
 *                     programs: object[]}}}
 */
export function buildPlanFromAudit(record, {
  courseMap = {}, calendar, programs = [], asOf: asOfOpt, entry: entryOpt = null, grad: gradOpt = null,
} = {}) {
  const types = calendar.getSemesterTypes();
  const typeById = new Map(types.map(t => [t.id, t]));
  const semIdOf = (season, year) => {
    const t = typeById.get(season);
    return t ? `${t.idPrefix ?? t.id}${year}` : null;
  };
  const ord = (season, year) => year * 100 + parseInt(typeById.get(season)?.months?.[0] ?? "0", 10);
  // Full summer has no row of its own, so it reads as Summer A; a season the
  // calendar lacks entirely (winter) has no term to go in.
  const placeable = (season) => season === "sumFull" && typeById.has("sumA") ? "sumA"
    : season && typeById.has(season) ? season : null;

  const asOf = asOfOpt ? new Date(asOfOpt)
    : record.header.printed ? new Date(`${record.header.printed}T12:00:00`)
    : new Date();
  const begun = (season, year) => {
    const start = calendar.getTermStart?.(season, year);
    return start ? start <= asOf : false;
  };

  // ── Codes, exactly ────────────────────────────────────────────────────
  const codeKey = (code) => `${code.subject} ${code.number}`;
  const unknownCodes = [];
  const resolve = (code) => {
    const id = courseIdOf(code);
    if (courseMap[id]) return id;
    const key = codeKey(code);
    if (!unknownCodes.includes(key)) unknownCodes.push(key);
    return null;
  };
  const isWork = (id) => !!courseMap[id]?.coop;
  // What became of each course LINE, for "Show the PDF as read": a pid (its
  // placement is looked up at the end, after the window moves any), or one of
  // "unknown" | "coop" | "duplicate".
  const outcome = new Map();
  const skip = (line, why) => { if (line != null && !outcome.has(line)) outcome.set(line, why); };

  // ── 1. The record: what the student has taken or is taking ──────────
  const recordTakes = [];
  const recordIds = new Set();
  for (const t of record.takes ?? []) {
    const kind = gradeKind(t.grade);
    if (kind === "planned") continue;
    const id = resolve(t.code);
    if (!id) { skip(t.line, "unknown"); continue; }
    if (isWork(id)) { skip(t.line, "coop"); continue; }
    recordTakes.push({ id, season: t.season, year: t.year, hours: t.hours, grade: t.grade, transfer: kind === "transfer", line: t.line });
    recordIds.add(id);
  }

  // The plan export's "Completed Courses" carry no term. The audit page's
  // own row wins; failing that, a begun term of the plan that names the same
  // course is where the student put it; failing that, Incoming Credit.
  const planTermOf = new Map();
  for (const term of record.terms ?? []) {
    const season = placeable(term.season);
    if (!season || !begun(season, term.year)) continue;
    for (const c of term.courses) {
      const id = courseIdOf(c.code);
      if (!planTermOf.has(id)) planTermOf.set(id, { season, year: term.year });
    }
  }
  for (const c of record.completed ?? []) {
    const id = resolve(c.code);
    if (!id) { skip(c.line, "unknown"); continue; }
    if (isWork(id)) { skip(c.line, "coop"); continue; }
    if (recordIds.has(id)) { skip(c.line, "duplicate"); continue; }
    const at = planTermOf.get(id) ?? null;
    recordTakes.push({ id, season: at?.season ?? null, year: at?.year ?? null, hours: c.hours, grade: null, transfer: false, line: c.line });
    recordIds.add(id);
  }

  // ── 2. The entry term: the audit's catalog year, else the record ──────
  const choices = cohortTermChoices(calendar);
  const fallAtOrBefore = (s) => ({ sem: "fall", year: s.season === "fall" ? s.year : s.year - 1 });
  let entry;
  const cy = record.header.catalogYear;
  if (entryOpt?.sem && entryOpt?.year) entry = { sem: entryOpt.sem, year: entryOpt.year };
  else if (cy && choices.entry.includes(cy.season)) entry = { sem: cy.season, year: cy.year };
  else {
    const own = recordTakes.filter(t => !t.transfer);
    const dated = own.filter(t => placeable(t.season))
      .sort((a, b) => ord(placeable(a.season), a.year) - ord(placeable(b.season), b.year));
    const firstPlanned = (record.terms ?? [])
      .filter(t => placeable(t.season))
      .map(t => ({ season: placeable(t.season), year: t.year }))
      .sort((a, b) => ord(a.season, a.year) - ord(b.season, b.year))[0];
    if (dated.length && dated.length === own.length) {
      const first = { season: placeable(dated[0].season), year: dated[0].year };
      entry = choices.entry.includes(first.season) ? { sem: first.season, year: first.year } : fallAtOrBefore(first);
    } else if (firstPlanned) {
      // With undated prior coursework the student began before the first
      // planned term: the fall at or before it.
      entry = own.length || !choices.entry.includes(firstPlanned.season)
        ? fallAtOrBefore(firstPlanned) : { sem: firstPlanned.season, year: firstPlanned.year };
    } else entry = { sem: "fall", year: asOf.getFullYear() };
  }
  const entryOrd = ord(entry.sem, entry.year);

  // ── 3. Place every course ─────────────────────────────────────────────
  const placements = {};
  const grades = {};
  const shOverrides = {};
  const takesOf = new Map();
  const placedIn = new Set(); // `${id}|${semId}`
  const used = [];
  const targetOf = (season, year) => season && ord(season, year) >= entryOrd ? semIdOf(season, year) : INCOMING;
  const place = (id, season, year) => {
    const semId = targetOf(season, year);
    if (placedIn.has(`${id}|${semId}`) && semId !== INCOMING) return null; // the same course, printed twice
    const n = (takesOf.get(id) ?? 0) + 1;
    takesOf.set(id, n);
    // A second take is its own instance, never an overwrite of the first.
    const pid = n === 1 ? id : `${id}#${n}`;
    placements[pid] = semId;
    placedIn.add(`${id}|${semId}`);
    if (semId !== INCOMING) used.push(semId);
    return pid;
  };

  // Takes are numbered (#2, #3) in CALENDAR order, never the order the PDF
  // happens to print its terms in: the app reads #2 as the attempt after the
  // first, so a document listing Spring before Fall would otherwise hang a fail
  // or a retake on the wrong attempt. Undated takes (Incoming Credit) come
  // first. Array sort is stable, so equal terms keep the document's order.
  const when = (season, year) => {
    const s = placeable(season);
    return s ? ord(s, year) : -Infinity;
  };
  recordTakes.sort((a, b) => when(a.transfer ? null : a.season, a.year) - when(b.transfer ? null : b.season, b.year));
  for (const t of recordTakes) {
    const pid = place(t.id, t.transfer ? null : placeable(t.season), t.year);
    if (!pid) { skip(t.line, "duplicate"); continue; }
    skip(t.line, pid);
    if (t.transfer) grades[pid] = "T";
    else if (t.grade && GRADE_SYMBOLS.includes(t.grade)) grades[pid] = t.grade;
    // The record's credit is a fact about THIS take. A 0.0 is uAchieve's
    // duplicate accounting (">X — credit removed"), never the course's size.
    const catSH = courseMap[t.id]?.sh;
    if (t.hours > 0 && catSH != null && Math.abs(t.hours - catSH) > 1e-9) shOverrides[pid] = t.hours;
  }

  const planned = [];
  for (const term of record.terms ?? []) {
    for (const c of term.courses) planned.push({ code: c.code, season: term.season, year: term.year, line: c.line });
  }
  for (const t of record.takes ?? []) {
    if (gradeKind(t.grade) !== "planned") continue;
    if (planned.some(p => courseIdOf(p.code) === courseIdOf(t.code) && p.season === t.season && p.year === t.year)) {
      skip(t.line, "duplicate"); continue;
    }
    planned.push({ code: t.code, season: t.season, year: t.year, line: t.line });
  }
  // A course planned AGAIN after it is on the record is, almost always, a plan
  // entry the student never cleaned up: a passed course still sitting in a
  // later term, which the audit itself marks as a repeat (RP) and zeroes the
  // earlier credit for (>X). So the record wins,
  // and the planned copy is left out and NAMED (`alreadyCompleted`), because
  // the plan export prints no grades and a fail looks identical: a student
  // genuinely retaking one adds it back. Where grades ARE known, a record that
  // did not earn the course (F, U, W) leaves the retake in.
  const NOT_EARNED = new Set(["F", "U", "W"]);
  const earned = new Set(recordTakes
    .filter(t => !NOT_EARNED.has(String(t.grade ?? "").toUpperCase()))
    .map(t => t.id));
  const alreadyCompleted = [];
  planned.sort((a, b) => when(a.season, a.year) - when(b.season, b.year));
  for (const p of planned) {
    const id = resolve(p.code);
    if (!id) { skip(p.line, "unknown"); continue; }
    if (isWork(id)) { skip(p.line, "coop"); continue; }
    const season = placeable(p.season);
    if (earned.has(id) && !placedIn.has(`${id}|${targetOf(season, p.year)}`)) {
      skip(p.line, "completed");
      const key = codeKey(p.code);
      if (!alreadyCompleted.includes(key)) alreadyCompleted.push(key);
      continue;
    }
    skip(p.line, place(id, season, p.year) ?? "duplicate");
  }

  // ── 4. Programs: whatever the audit names ─────────────────────────────
  // Before graduation, which needs to know graduate from undergraduate.
  const minorsRaw = [
    ...(record.header.minors ?? []),
    ...(record.requirements ?? []).filter(r => r.kind === "minor").map(r => r.title),
  ];
  const matchOne = (raw, kind) => ({ raw, kind, match: matchProgram(raw, programs.filter(p => p.kind === kind))[0] ?? null });
  const majors = (record.header.programs ?? []).slice(0, 2).map(r => matchOne(r, "major"));
  const minors = [...new Set(minorsRaw.map(r => r.toLowerCase()))].slice(0, 2)
    .map(lower => matchOne(minorsRaw.find(r => r.toLowerCase() === lower), "minor"));

  // A matched program knows which list it came from. Without a match, the
  // degree printed in the title still says graduate or not.
  const studentType = majors[0]?.match?.studentType
    ?? (majors.some(m => isGraduateDegree(splitProgramTitle(m.raw).degree)) ? "graduate" : "undergrad");

  // ── 5. Graduation: the last term anything occupies ───────────────────
  const semOrd = (semId) => {
    for (const t of types) {
      const p = t.idPrefix ?? t.id;
      if (semId.startsWith(p) && /^\d{4}$/.test(semId.slice(p.length))) return { season: t.id, year: +semId.slice(p.length) };
    }
    return null;
  };
  let last = null;
  for (const s of used) {
    const so = semOrd(s);
    if (so && (!last || ord(so.season, so.year) > ord(last.season, last.year))) last = so;
  }
  let grad;
  if (gradOpt?.sem && gradOpt?.year) grad = { sem: gradOpt.sem, year: gradOpt.year };
  // Nothing planned past the entry term says nothing about when the student
  // finishes, and graduating in the term you enter is a cohort the New Plan
  // form refuses: every graduation button greys out, the selected one too. So
  // take the same default a plan made by hand gets.
  else if (!last || ord(last.season, last.year) <= entryOrd) {
    grad = { sem: "spring", year: entry.year + (studentType === "graduate" ? GRAD_YEARS : NUM_YEARS) };
  } else if (choices.graduation.includes(last.season)) grad = { sem: last.season, year: last.year };
  else {
    // A plan ends with a WHOLE summer: a last course in Summer A still ends
    // the plan in the summer's last session.
    const sameTheme = choices.graduation.find(g => typeById.get(g)?.theme === typeById.get(last.season)?.theme);
    grad = { sem: sameTheme ?? "fall", year: last.year };
  }
  const window = new Set(buildCohortSemesters(entry.sem, entry.year, grad.sem, grad.year, calendar).map(s => s.id));
  for (const [pid, semId] of Object.entries(placements)) if (!window.has(semId)) placements[pid] = INCOMING;

  const data = {
    version: 1,
    entSem: entry.sem, entYear: entry.year, gradSem: grad.sem, gradYear: grad.year,
    placements, reservations: {}, specialTermPl: {}, shOverrides, grades,
    placedOut: [], substitutions: [],
    major: majors[0]?.match?.path ?? "", major2: majors[1]?.match?.path ?? "",
    conc: "", conc2: "",
    minor1: minors[0]?.match?.path ?? "", minor2: minors[1]?.match?.path ?? "",
    studentType,
  };
  // Every line of the document with its fate, for "Show the PDF as read". A
  // course line says where it went; read AFTER the window above, so a course
  // it moved to Incoming Credit says so. "missing" would be a course line the
  // mapper never decided on — a bug, and a test holds it at zero.
  const REASONS = new Set(["unknown", "coop", "duplicate", "completed"]);
  const lines = (record.lines ?? []).map(l => {
    if (l.kind !== "course") return l;
    const o = outcome.get(l.line);
    if (o == null) return { ...l, to: "missing" };
    if (REASONS.has(o)) return { ...l, to: o };
    const semId = placements[o];
    if (semId === INCOMING) return { ...l, to: "incoming" };
    const so = semOrd(semId);
    return { ...l, to: "term", season: so?.season ?? null, year: so?.year ?? null };
  });

  return {
    data,
    name: record.header.planName || null,
    studentType,
    report: {
      courses: Object.keys(placements).length,
      lines,
      unknownCodes,
      // Planned again after it was completed, so not added twice (see step 3).
      alreadyCompleted,
      // Lines that look like a course (a code and its hours) but did not parse:
      // a code that could not be read is still a code the student should see.
      unread: (record.unread ?? []).map(u => u.text),
      // Course-list entries with hours but no code ("NO AP CREDIT (0.0 Hours)").
      // Usually nothing, but the same shape could be real credit, so they are
      // listed with the rest, never dropped quietly.
      noCode: (record.ignored ?? []).filter(i => i.reason === "no-course-code").map(i => i.text),
      entry,
      grad,
      programs: [...majors, ...minors],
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
 * Whether a degree token (as `splitProgramTitle` normalises it) is a graduate
 * degree: a master's (MS, MBA, MEd, MSCS…), a doctorate (PhD, EdD, DNP, DPT,
 * DBA, DrPH) or a law degree (JD, LLM). "minor" also starts with an m and is
 * not one. Unknown → false, so an unreadable title stays undergraduate, the
 * app's default, rather than being guessed into the graduate catalog.
 */
export function isGraduateDegree(degree) {
  const d = String(degree ?? "");
  if (!d || d === "minor") return false;
  return /^m[a-z]{1,5}$/.test(d) || /^(phd|edd|dnp|dpt|dba|drph|jd|llm)$/.test(d)
    || /^(master|doctor)/.test(d);   // spelled out: "Master of Science"
}

/**
 * Whether a degree token is positively an undergraduate degree: a bachelor's
 * (BS, BA, BSCS, BArch…, or spelled out) or PharmD, which NEU enters from
 * high school. Unknown → false, the counterpart of `isGraduateDegree`, so a
 * token that is neither filters nothing.
 */
export function isUndergradDegree(degree) {
  const d = String(degree ?? "");
  return /^b[a-z]{1,6}$/.test(d) || d === "pharmd" || /^bachelor/.test(d);
}

/**
 * Programs a printed title can mean, best first. Name, campus and LEVEL
 * (graduate or not) must agree; the exact degree only narrows, because the
 * two systems spell it differently (uAchieve "BS", catalog "BSCS").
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
  // The LEVEL is a hard filter, not a preference: "MS Computer Science" must
  // never land on the BS just because the BS is the only name that matched.
  // Applied only when the audit's degree is positively one or the other; an
  // unfamiliar token ("CERT") filters nothing rather than guessing.
  const wantLevel = isGraduateDegree(want.degree) ? "graduate" : isUndergradDegree(want.degree) ? "undergrad" : null;
  if (wantLevel) {
    same = same.filter(p => {
      const hd = splitProgramTitle(p.name).degree;
      const have = p.studentType
        ?? (isGraduateDegree(hd) ? "graduate" : isUndergradDegree(hd) ? "undergrad" : null);
      return !have || have === wantLevel;
    });
  }
  if (same.length <= 1 || !want.degree) return same;
  const exact = same.filter(p => splitProgramTitle(p.name).degree === want.degree);
  if (exact.length) return exact;
  const prefix = same.filter(p => (splitProgramTitle(p.name).degree ?? "").startsWith(want.degree));
  return prefix.length ? prefix : same;
}
