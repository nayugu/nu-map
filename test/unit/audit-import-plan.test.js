// UNIT · audit record → plan (src/core/auditImport/auditToPlan.js).
//
// The importer brings in COURSES, by code, where the audit puts them, and
// does not second-guess the plan. What it must never do is lose a course
// without saying so, swap a code for a look-alike, invent a co-op, or
// overwrite one take of a course with another.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAuditText } from "../../src/core/auditImport/auditParse.js";
import { buildPlanFromAudit, matchProgram, splitProgramTitle, isGraduateDegree, isUndergradDegree } from "../../src/core/auditImport/auditToPlan.js";
import calendar from "../../src/adapters/northeastern/calendar.js";
import { buildCohortSemesters, cohortOrd } from "../../src/core/semGrid.js";
import { SAMPLE_PLAN_LINES } from "../helpers/syntheticPdf.js";

const C = (id, title, sh = 4, extra = {}) => {
  const [, subject, number] = /^([A-Z]+)(\d+)$/.exec(id);
  return [id, { id, subject, number, title, sh, repeatable: false, ...extra }];
};
const courseMap = Object.fromEntries([
  C("ENGW1111", "First-Year Writing"),
  C("CS1800", "Discrete Structures"),
  C("CS1802", "Seminar for CS 1800", 1),
  C("CS2800", "Logic and Computation"),
  C("CS3000", "Algorithms and Data"),
  C("CS3001", "Recitation for CS 3000", 0),
  C("CS3100", "Program Design and Implementation 2"),
  C("CS5180", "Reinforcement Learning and Sequential Decision Making"),
  C("MATH1341", "Calculus 1 for Science and Engineering"),
  C("MATH2331", "Linear Algebra"),
  C("CS1990", "Elective", 1),
  C("COOP3945", "Co-op Work Experience", 0, { coop: { kind: "coop" } }),
  C("COOP3949", "Internship Exchange", 0, { coop: { kind: "intern" } }),
]);

const PROGRAMS = [
  { name: "Computer Science and Mathematics, BS (Boston)", path: "u/2026/csm", kind: "major", studentType: "undergrad" },
  { name: "Computer Science, BSCS (Boston)", path: "u/2026/cs-bos", kind: "major", studentType: "undergrad" },
  { name: "Computer Science, BSCS (Oakland)", path: "u/2026/cs-oak", kind: "major", studentType: "undergrad" },
  { name: "Computer Science, BACS (Boston)", path: "u/2026/bacs", kind: "major", studentType: "undergrad" },
  { name: "Music, Minor", path: "u/2026/music", kind: "minor" },
];

const build = (lines) => buildPlanFromAudit(parseAuditText(lines), { courseMap, calendar, programs: PROGRAMS });
const plan = (lines) => ["Printed: 03/02/2027 09:15", "Degree Audit Plan Name: P", ...lines];

test("the sample: every course where the audit puts it; the undated record in Incoming Credit", () => {
  // Printed 1 December 2026, so Fall 2026 has begun and Spring 2027 has not.
  const r = build(SAMPLE_PLAN_LINES);
  assert.deepEqual(r.data.placements, {
    ENGW1111: "incoming", CS1800: "incoming", CS1802: "incoming", MATH1341: "incoming",
    // On the record AND in begun Fall 2026: the plan supplies the term, once.
    CS3100: "fall2026",
    // Planned in a term that has begun: placed. The student knows their plan.
    CS2800: "fall2026",
    CS5180: "sumB2027", CS3000: "fall2027", CS3001: "fall2027", MATH2331: "fall2027",
  });
  assert.equal(r.report.courses, 10);
  assert.deepEqual(r.report.unknownCodes, []);
  assert.equal(r.name, "My Plan");
});

test("CODES: a code the catalog lacks is listed and left out, never swapped for a look-alike", () => {
  const r = build(plan(["Fall 2027 (4.0 Hours)", "CS 5181 (4.0 Hours) Renfrcmnt Lrning/Seq Decsn Mk",
    "CS 5181 (4.0 Hours) Renfrcmnt Lrning/Seq Decsn Mk", "ZZZ 1234 (4.0 Hours) Nothing"]));
  assert.deepEqual(r.data.placements, {});
  assert.deepEqual(r.report.unknownCodes, ["CS 5181", "ZZZ 1234"], "listed once each, in order");
});

test("CODES: the title is ignored — a known code is placed whatever it is called", () => {
  const r = build(plan(["Fall 2027 (4.0 Hours)", "CS 3000 (4.0 Hours) Something Else Entirely"]));
  assert.equal(r.data.placements.CS3000, "fall2027");
});

test("CO-OPS are not placed: no block, no card, nothing invented", () => {
  const r = build(plan([
    "Spring 2028 (0.0 Hours)", "COOP3945 (0.0 Hours) Co-op",
    "Summer Session A 2028 (0.0 Hours)", "COOP3949 (0.0 Hours) Internship",
    "Fall 2028 (4.0 Hours)", "CS 3000 (4.0 Hours) A",
  ]));
  assert.deepEqual(r.data.specialTermPl, {});
  assert.equal(r.data.placements.COOP3945, undefined);
  assert.equal(r.data.placements.COOP3949, undefined);
  assert.deepEqual(r.report.unknownCodes, [], "a co-op is known, just not placed");
  assert.equal(r.data.placements.CS3000, "fall2028");
});

test("REPEATS: a real retake (after a fail) is a second take, never an overwrite of the first", () => {
  // Only a record that did not earn the course makes a planned copy a retake;
  // a passed one is a leftover plan entry (see "planned again after it is completed").
  const r = build(["Printed: 03/02/2027", "Catalog Year: Fall 2025",
    "FL25\tCS 3000\t4.00\tF", "Algorithms",
    "FL27\tCS 3000\t4.00\tPL", "Algorithms",
    "SP28\tCS 3000\t4.00\tPL", "Algorithms"]);
  assert.deepEqual([r.data.placements.CS3000, r.data.grades.CS3000], ["fall2025", "F"]);
  assert.equal(r.data.placements["CS3000#2"], "fall2027");
  assert.equal(r.data.placements["CS3000#3"], "spr2028");
});

test("REPEATS: the same course printed twice in ONE term is one course", () => {
  const r = build(plan(["Fall 2027 (8.0 Hours)", "CS 3000 (4.0 Hours) A", "CS 3000 (4.0 Hours) A"]));
  assert.deepEqual(Object.keys(r.data.placements), ["CS3000"]);
});

test("AUDIT PAGE: terms and grades from the page; transfer → Incoming with T; a passed course is not planned again", () => {
  const r = build([
    "Printed: 12/18/2026 10:00",
    "Catalog Year: Fall 2025",
    "FL25\tCS 1800\t4.00\tA-", "Discrete Structures",
    "S125\tMATH1341\t4.00\tT", "IB : MATH: ANALYSIS",
    "FL26\tCS 2800\t4.00\tRG\tIP", "Logic and Computation",
    "SP26\tCS 3100\t0.00\tB\t>X", "Program Design",
    "FL28\tCS 3100\t4.00\tPL\tRP", "Program Design",
    "S228\tCS 5180\t4.00\tPL\t>W", "RL",
  ]);
  const { placements: p, grades: g } = r.data;
  assert.deepEqual([p.CS1800, g.CS1800], ["fall2025", "A-"]);
  assert.deepEqual([p.MATH1341, g.MATH1341], ["incoming", "T"]);
  assert.deepEqual([p.CS2800, g.CS2800], ["fall2026", undefined], "registered: placed, no grade");
  assert.deepEqual([p.CS3100, g.CS3100], ["spr2026", "B"]);
  // Passed, then planned again (the audit's own RP): a leftover plan entry.
  assert.equal(p["CS3100#2"], undefined);
  assert.deepEqual(r.report.alreadyCompleted, ["CS 3100"]);
  assert.equal(p.CS5180, "sumB2028");
  assert.deepEqual(r.report.entry, { sem: "fall", year: 2025 });
});

test("TRANSFER: credit posted AFTER entry still goes to Incoming, not to the term it was posted in", () => {
  const r = build(["Printed: 12/18/2026", "Catalog Year: Fall 2025", "S226\tMATH2331\t4.00\tT", "Linear Algebra"]);
  assert.deepEqual([r.data.placements.MATH2331, r.data.grades.MATH2331], ["incoming", "T"]);
});

test("CREDIT: the record's hours override a variable-credit course; a 0.0 never does", () => {
  const r = build(plan(["Completed Courses:", "CS 1990 (4.0 Hours) Computer Science", "CS 3100 (0.0 Hours) PDI2"]));
  assert.equal(r.data.shOverrides.CS1990, 4);
  assert.equal(r.data.shOverrides.CS3100, undefined);
});

test("ENTRY: the catalog year, else a fully dated record, else the fall before the first planned term", () => {
  assert.deepEqual(build(SAMPLE_PLAN_LINES).report.entry, { sem: "fall", year: 2026 });
  assert.deepEqual(build(SAMPLE_PLAN_LINES.map(l => l.replace("Fall  2026", "Spring  2026"))).report.entry,
    { sem: "fall", year: 2025 });
  assert.deepEqual(build([...SAMPLE_PLAN_LINES, "Catalog Year: Spring 2026"]).report.entry, { sem: "spring", year: 2026 });
  const dated = build(["Printed: 03/02/2027", "SP26\tCS 1800\t4.00\tA", "x", "FL26\tCS 2800\t4.00\tA", "y"]);
  assert.deepEqual(dated.report.entry, { sem: "spring", year: 2026 });
});

test("ENTRY: a record course earlier than the entry term goes to Incoming, not away", () => {
  const r = build(["Printed: 03/02/2027", "Catalog Year: Fall 2025", "FL24\tCS 1800\t4.00\tA", "x"]);
  assert.equal(r.data.placements.CS1800, "incoming");
});

test("OVERRIDES: the entry and graduation the student picks in New Plan win, and the window follows them", () => {
  const opts = { courseMap, calendar, programs: PROGRAMS };
  const rec = parseAuditText(SAMPLE_PLAN_LINES);
  const late = buildPlanFromAudit(rec, { ...opts, entry: { sem: "fall", year: 2027 } });
  assert.deepEqual(late.report.entry, { sem: "fall", year: 2027 });
  assert.equal(late.data.placements.CS5180, "incoming", "a course before the chosen entry must fall to Incoming");
  assert.equal(late.data.placements.CS3000, "fall2027");
  const early = buildPlanFromAudit(rec, { ...opts, grad: { sem: "spring", year: 2027 } });
  assert.deepEqual(early.report.grad, { sem: "spring", year: 2027 });
  assert.deepEqual([early.data.gradSem, early.data.gradYear], ["spring", 2027]);
  assert.equal(early.data.placements.CS3000, "incoming", "a course past the chosen graduation must not sit outside the plan");
  // Half an override is no override.
  assert.deepEqual(buildPlanFromAudit(rec, { ...opts, entry: { sem: "fall" } }).report.entry, { sem: "fall", year: 2026 });
});

test("GRADUATION: the last occupied term; a Summer A finish ends the plan in the whole summer", () => {
  assert.deepEqual([build(plan(["Summer Session A 2029 (4.0 Hours)", "CS 3000 (4.0 Hours) A"])).data.gradSem,
    build(plan(["Summer Session A 2029 (4.0 Hours)", "CS 3000 (4.0 Hours) A"])).data.gradYear], ["sumB", 2029]);
  const r = build(SAMPLE_PLAN_LINES);
  assert.deepEqual([r.data.gradSem, r.data.gradYear], ["fall", 2027]);
});

test("REPEATS: a course planned again after it is completed comes in ONCE, and the planned copy is named", () => {
  // The plan export's shape: the record lists it at 0.0 hours (the audit zeroes
  // the earlier credit for a planned repeat) and a later term plans it again.
  const r = build(plan(["Completed Courses:", "MATH2331 (0.0 Hours) Linear Algebra", "CS  1800 (4.0 Hours) Discrete",
    "-----------", "Fall 2027 (8.0 Hours)", "MATH2331 (4.0 Hours) Linear Algebra", "CS  3000 (4.0 Hours) Algorithms"]));
  assert.equal(r.data.placements.MATH2331, "incoming", "the completed copy stays");
  assert.equal(r.data.placements["MATH2331#2"], undefined, "the planned copy is not a second take");
  assert.equal(r.data.shOverrides.MATH2331, undefined, "0.0 is the audit's repeat accounting, not the course's credit");
  assert.equal(r.data.placements.CS3000, "fall2027");
  assert.deepEqual(r.report.alreadyCompleted, ["MATH 2331"]);
  const fates = r.report.lines.filter(l => l.kind === "course").map(l => l.to);
  assert.deepEqual(fates.filter(f => f === "completed").length, 1);

  // Where grades ARE known, a course the record did not earn is a real retake.
  for (const g of ["F", "W", "U"]) {
    const failed = build(["Printed: 03/02/2027", "Catalog Year: Fall 2025",
      `FL25\tCS 1800\t4.00\t${g}`, "x", "FL27\tCS 1800\t4.00\tPL", "y"]);
    assert.equal(failed.data.placements["CS1800#2"], "fall2027", `after ${g}, the retake is placed`);
    assert.deepEqual(failed.report.alreadyCompleted, []);
  }
  const passed = build(["Printed: 03/02/2027", "Catalog Year: Fall 2025",
    "FL25\tCS 1800\t4.00\tA-", "x", "FL27\tCS 1800\t4.00\tPL", "y"]);
  assert.deepEqual(Object.keys(passed.data.placements).filter(k => k.startsWith("CS1800")), ["CS1800"]);
  assert.deepEqual(passed.report.alreadyCompleted, ["CS 1800"]);

  // Unchanged: the record and the plan naming the SAME begun term is one take,
  // printed twice, not a repeat (the sample's CS 3100).
  const sample = build(SAMPLE_PLAN_LINES);
  assert.equal(sample.data.placements.CS3100, "fall2026");
  assert.deepEqual(sample.report.alreadyCompleted, []);
});

test("GRADUATION: everything in the entry term is no graduation at all, so the plan takes the default length", () => {
  // Every course lands in Fall 2026, which is also the entry. "Graduate in the
  // term you enter" is a cohort the New Plan form refuses, greying out every
  // graduation button with nothing selectable: the bug this pins.
  const one = build(plan(["Program: BS Computer Science and Mathematics (Boston)",
    "Fall 2026 (4.0 Hours)", "CS 2800 (4.0 Hours) Logic"]));
  assert.deepEqual([one.data.entSem, one.data.entYear], ["fall", 2026]);
  assert.deepEqual([one.data.gradSem, one.data.gradYear], ["spring", 2031], "undergraduate: the New Plan default, 5 years");
  assert.equal(one.data.placements.CS2800, "fall2026");
  const grad = buildPlanFromAudit(parseAuditText(plan(["Program: MS Computer Science (Boston)",
    "Fall 2026 (4.0 Hours)", "CS 5180 (4.0 Hours) RL"])), { courseMap, calendar, programs: [...PROGRAMS,
    { name: "Computer Science, MS (Boston)", path: "g/2026/cs-ms", kind: "major", studentType: "graduate" }] });
  assert.equal(grad.studentType, "graduate");
  assert.deepEqual([grad.data.gradSem, grad.data.gradYear], ["spring", 2028], "graduate: 2 years");
});

test("PROGRAMS: uAchieve's degree-first title finds ours; the degree only narrows", () => {
  assert.deepEqual(matchProgram("BS Computer Science and Mathematics (Boston)", PROGRAMS).map(p => p.path), ["u/2026/csm"]);
  assert.deepEqual(matchProgram("BS Computer Science (Boston)", PROGRAMS).map(p => p.path), ["u/2026/cs-bos"]);
  assert.deepEqual(matchProgram("BA Computer Science (Boston)", PROGRAMS).map(p => p.path), ["u/2026/bacs"]);
  assert.equal(matchProgram("Computer Science", PROGRAMS).length, 3);
  assert.deepEqual(matchProgram("Music", PROGRAMS).map(p => p.path), ["u/2026/music"]);
  assert.deepEqual(matchProgram("BSComputerScienceandMathematics(Boston)", PROGRAMS).map(p => p.path), ["u/2026/csm"]);
  assert.deepEqual(matchProgram("Underwater Basketweaving, BS (Boston)", PROGRAMS), []);
});

test("PROGRAMS: the plan takes the program the audit names, and its minors", () => {
  const r = build([...SAMPLE_PLAN_LINES, "Requirement: MINOR IN MUSIC (MUSC-MIN)\tRequirement Unfulfilled"]);
  assert.equal(r.data.major, "u/2026/csm");
  assert.equal(r.data.minor1, "u/2026/music");
  const unknown = build(["Program: Underwater Basketweaving, BS (Boston)", ...SAMPLE_PLAN_LINES.slice(6)]);
  assert.equal(unknown.data.major, "", "a program we do not hold is left unset, not guessed");
});

test("LEVEL: graduate vs undergraduate comes from the matched program, else from the title's degree", () => {
  const withMs = [...PROGRAMS, { name: "Computer Science, MSCS (Boston)", path: "g/2026/mscs", kind: "major", studentType: "graduate" }];
  const opts = { courseMap, calendar, programs: withMs };
  const as = (title) => buildPlanFromAudit(parseAuditText([`Program: ${title}`, ...SAMPLE_PLAN_LINES.slice(6)]), opts);
  // Matched: the list the program came from decides.
  const ms = as("MS Computer Science (Boston)");
  assert.equal(ms.data.major, "g/2026/mscs");
  assert.equal(ms.studentType, "graduate");
  assert.equal(ms.data.studentType, "graduate");
  // Unmatched: the degree printed in the title decides, and nothing is guessed for the program.
  assert.equal(as("Underwater Basketweaving, MS (Boston)").studentType, "graduate");
  assert.equal(as("Underwater Basketweaving, PhD (Boston)").studentType, "graduate");
  assert.equal(as("Underwater Basketweaving, BS (Boston)").studentType, "undergrad");
  assert.equal(as("Underwater Basketweaving").studentType, "undergrad");
  assert.equal(as("Underwater Basketweaving, MS (Boston)").data.major, "");
  for (const d of ["ms", "mba", "med", "mscs", "phd", "edd", "dnp", "jd", "llm", "masterofscience"]) assert.ok(isGraduateDegree(d), d);
  for (const d of ["bs", "ba", "bscs", "barch", "bachelorofscience", "pharmd"]) assert.ok(isUndergradDegree(d), d);
  for (const d of ["ms", "minor", "cert", "", null, "b"]) assert.ok(!isUndergradDegree(d), String(d));
  // "minor" starts with m; PharmD is NEU's six-year undergraduate entry.
  for (const d of ["bs", "bscs", "ba", "minor", "pharmd", "", null, "m"]) assert.ok(!isGraduateDegree(d), String(d));
});

// The bug: the degree only NARROWED a choice, so a title whose name matched
// exactly one program took it whatever its level — an MS audit imported as
// the BS, an undergraduate plan with an undergraduate graduation date.
test("LEVEL: an MS never matches a BS, nor a BS an MS, even as the only name that matches", () => {
  const bsOnly = [{ name: "Computer Science, BSCS (Boston)", path: "u/2026/cs", kind: "major", studentType: "undergrad" }];
  const msOnly = [{ name: "Computer Science, MS (Boston)", path: "g/2026/cs-ms", kind: "major", studentType: "graduate" }];
  assert.deepEqual(matchProgram("MS Computer Science (Boston)", bsOnly), []);
  assert.deepEqual(matchProgram("Computer Science, PhD (Boston)", bsOnly), []);
  assert.deepEqual(matchProgram("BS Computer Science (Boston)", msOnly), []);
  // Same level still matches across spellings, and so does an untyped option.
  assert.equal(matchProgram("BS Computer Science (Boston)", bsOnly).length, 1);
  assert.equal(matchProgram("MS Computer Science (Boston)", msOnly).length, 1);
  assert.equal(matchProgram("MS Computer Science (Boston)", [{ name: "Computer Science, MS (Boston)", path: "x", kind: "major" }]).length, 1);
  // A degree we cannot place filters nothing, and no degree at all filters nothing.
  assert.equal(matchProgram("CERT Computer Science (Boston)", bsOnly).length, 1);
  assert.equal(matchProgram("Computer Science (Boston)", msOnly).length, 1);
  // End to end: the unmatched MS is still graduate, and no BS is chosen for it.
  const r = buildPlanFromAudit(parseAuditText([`Program: MS Computer Science (Boston)`, ...SAMPLE_PLAN_LINES.slice(6)]),
    { courseMap, calendar, programs: [...PROGRAMS, ...bsOnly] });
  assert.equal(r.data.major, "");
  assert.equal(r.studentType, "graduate");
});

test("UNREAD: a line that looks like a course but did not parse is reported, not dropped", () => {
  const r = build(plan(["Weird Courses:", "CS 3000 (4.0 Hours) Algorithms"]));
  assert.equal(r.report.unread.length, 1);
  assert.match(r.report.unread[0], /CS 3000/);
});

test("PRIVACY: the plan written carries no name and no NUID", () => {
  const json = JSON.stringify(build(SAMPLE_PLAN_LINES));
  assert.ok(!json.includes("001234567") && !/JANE/.test(json));
});

test("splitProgramTitle reads both orders", () => {
  assert.deepEqual(splitProgramTitle("BS Computer Science and Mathematics (Boston)"),
    { name: "computer science and mathematics", degree: "bs", campus: "boston" });
  assert.deepEqual(splitProgramTitle("Computer Science and Mathematics, BS (Boston)"),
    { name: "computer science and mathematics", degree: "bs", campus: "boston" });
  assert.deepEqual(splitProgramTitle("Biology"), { name: "biology", degree: null, campus: null });
});

// ── Order: the document's layout must not change the plan ────────────

test("ORDER: shuffled terms, header and sections import the SAME plan", () => {
  const SEP = SAMPLE_PLAN_LINES.find(l => /^-\s*-{10,}/.test(l));
  const header = SAMPLE_PLAN_LINES.slice(0, 6);
  const blocks = [[]];
  for (const l of SAMPLE_PLAN_LINES.slice(6)) { if (l === SEP) blocks.push([]); else blocks.at(-1).push(l); }
  const canon = (lines) => {
    const r = build(lines);
    return JSON.stringify([Object.entries(r.data.placements).sort(), Object.entries(r.data.grades).sort(),
      [...r.report.unknownCodes].sort(), [...r.report.noCode].sort(), [...r.report.alreadyCompleted].sort(),
      r.data.entSem, r.data.entYear, r.data.gradSem, r.data.gradYear]);
  };
  const want = canon(SAMPLE_PLAN_LINES);
  let seed = 7;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  for (let trial = 0; trial < 200; trial++) {
    const keepSeparators = rand() < 0.5;
    const body = shuffle(blocks).flatMap((b, i) => (i && keepSeparators ? [SEP, ...b] : b));
    assert.equal(canon([...shuffle(header), ...body]), want, `trial ${trial}`);
  }
});

test("ORDER: retakes are numbered in calendar order, whatever order the PDF prints its terms in", () => {
  const head = ["Printed: 03/02/2027", "Catalog Year: Fall 2025", "FL25\tCS 3000\t4.00\tF", "x"];
  const fall = ["FL27\tCS 3000\t4.00\tPL", "y"], spring = ["SP28\tCS 3000\t4.00\tPL", "z"];
  for (const lines of [[...head, ...fall, ...spring], [...head, ...spring, ...fall], [...spring, ...fall, ...head]]) {
    const p = build(lines).data.placements;
    assert.deepEqual([p.CS3000, p["CS3000#2"], p["CS3000#3"]], ["fall2025", "fall2027", "spr2028"]);
  }
  const exportOrder = (first, second) => build(plan([second[0], second[1], first[0], first[1]])).data.placements;
  const p = exportOrder(["Fall 2027 (4.0 Hours)", "CS  2800 (4.0 Hours) Logic"], ["Spring 2028 (4.0 Hours)", "CS  2800 (4.0 Hours) Logic"]);
  assert.deepEqual([p.CS2800, p["CS2800#2"]], ["fall2027", "spr2028"], "the plan export, Spring printed first");
});

// ── The property the module exists to hold ───────────────────────────

test("PROPERTY: over random plans, every printed code is placed or listed — none vanish", () => {
  let seed = 11;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const pool = [...Object.keys(courseMap), "CS9999", "ZZZ1234", "MATH2331", "CS3000"];
  const seasons = ["Fall", "Spring", "Summer Session A", "Summer Session B"];
  const code = (id) => { const [, s, n] = /^([A-Z]+)(\d+)$/.exec(id); return `${s.padEnd(4)}${n}`; };

  for (let trial = 0; trial < 300; trial++) {
    const lines = [`Printed: ${1 + Math.floor(rand() * 12)}/15/${2025 + Math.floor(rand() * 3)} 10:00`,
      "Degree Audit Plan Name: R", "Completed Courses:"];
    const printed = [];
    for (let k = Math.floor(rand() * 6); k > 0; k--) {
      const id = pick(pool);
      lines.push(`${code(id)} (${rand() < 0.2 ? "0.0" : "4.0"} Hours) T${k}`);
      printed.push(id);
    }
    lines.push("-----------");
    for (let y = 2024 + Math.floor(rand() * 3), n = 0; n < 6; n++) {
      lines.push(`${pick(seasons)} ${y + Math.floor(n / 2)} (0.0 Hours)`);
      for (let k = Math.floor(rand() * 4); k > 0; k--) {
        const id = pick(pool);
        lines.push(`${code(id)} (4.0 Hours) X`);
        printed.push(id);
      }
    }
    const r = build(lines);
    const placed = new Set(Object.keys(r.data.placements).map(k => k.split("#")[0]));
    const listed = new Set(r.report.unknownCodes.map(c => c.replace(/\s+/g, "")));
    for (const id of printed) {
      const isCoop = !!courseMap[id]?.coop;
      assert.ok(placed.has(id) || listed.has(id) || isCoop,
        `trial ${trial}: ${id} vanished\n${lines.join("\n")}`);
      assert.ok(!(isCoop && placed.has(id)), `trial ${trial}: co-op ${id} was placed`);
    }
    assert.deepEqual(r.data.specialTermPl, {});
    // The cohort must be one New Plan accepts, or the form opens with nothing selectable.
    assert.ok(cohortOrd(r.data.gradSem, r.data.gradYear, calendar) > cohortOrd(r.data.entSem, r.data.entYear, calendar),
      `trial ${trial}: graduation ${r.data.gradSem} ${r.data.gradYear} is not after entry ${r.data.entSem} ${r.data.entYear}`);
    const window = new Set(buildCohortSemesters(r.data.entSem, r.data.entYear, r.data.gradSem, r.data.gradYear, calendar).map(s => s.id));
    for (const [pid, semId] of Object.entries(r.data.placements)) {
      assert.ok(window.has(semId), `trial ${trial}: ${pid} at ${semId} outside the plan`);
    }
  }
});
