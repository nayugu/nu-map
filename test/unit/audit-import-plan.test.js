// UNIT · audit record → plan (src/core/auditImport/auditToPlan.js).
//
// The rule under test is the one in the module header: a course placed in a
// term that has begun reads as TAKEN, so nothing may land in the past unless
// the student's record puts it there. Every case below is a way to break that,
// or a way to lose a course without saying so.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAuditText } from "../../src/core/auditImport/auditParse.js";
import { buildPlanFromAudit, matchProgram, splitProgramTitle } from "../../src/core/auditImport/auditToPlan.js";
import { abbrevScore, rankByTitle } from "../../src/core/auditImport/abbrevMatch.js";
import calendar from "../../src/adapters/northeastern/calendar.js";
import { buildCohortSemesters } from "../../src/core/semGrid.js";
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
  C("MUSC1906", "Ensemble", 1, { repeatable: true }),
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

const build = (lines, options = {}) =>
  buildPlanFromAudit(parseAuditText(lines), { courseMap, calendar, programs: PROGRAMS, options });
const kinds = (r, kind) => r.report.items.filter(i => i.kind === kind);
const plan = (lines) => ["Printed: 03/02/2027 09:15", "Degree Audit Plan Name: P", ...lines];

test("the sample: future terms placed, the term-less record in Incoming Credit, said so", () => {
  // Printed 1 December 2026, so Fall 2026 has begun and Spring 2027 has not.
  const r = build(SAMPLE_PLAN_LINES);
  const p = r.data.placements;
  assert.equal(p.ENGW1111, "incoming");
  assert.equal(p.CS1800, "incoming");
  assert.equal(p.CS5180, "sumB2027");
  assert.equal(p.CS3000, "fall2027");
  assert.equal(p.CS3001, "fall2027");
  // CS 3100 is on the record AND in begun Fall 2026: the plan supplies its term.
  assert.equal(p.CS3100, "fall2026");
  assert.deepEqual(kinds(r, "no-term").map(i => i.code).sort(),
    ["CS 1800", "CS 1802", "ENGW 1111", "MATH 1341"]);
});

test("PAST: a planned course in a term that had begun, absent from the record, is LEFT OUT", () => {
  // Fall 2026 has begun by the print date. CS 2800 was planned there and the
  // record does not show it, so placing it would claim it was taken.
  const r = build(SAMPLE_PLAN_LINES);
  assert.equal(r.data.placements.CS2800, undefined);
  assert.deepEqual(kinds(r, "past-planned").map(i => i.code), ["CS 2800"]);
});

test("PAST: a planned course that IS on the record in that term is the record, placed once", () => {
  const r = build(plan([
    "Completed Courses:", "CS 2800 (4.0 Hours) Logic and Computation",
    "------", "Fall 2026 (4.0 Hours)", "CS 2800 (4.0 Hours) Logic and Computation",
  ]));
  assert.equal(r.data.placements.CS2800, "fall2026", "the plan supplies the term the record lacks");
  assert.equal(Object.keys(r.data.placements).filter(k => k.startsWith("CS2800")).length, 1);
  assert.equal(kinds(r, "past-planned").length, 0);
  assert.equal(kinds(r, "no-term").length, 0);
});

test("REPEAT: a planned retake of a course already on the record is not planned again, by default", () => {
  const r = build(SAMPLE_PLAN_LINES);
  // CS 3100 is on the record (0.0 Hours — uAchieve's duplicate accounting)
  // and planned again for Fall 2026; Fall 2026 is past here, so use a later one.
  const r2 = build(plan([
    "Completed Courses:", "CS 3100 (0.0 Hours) Program Design",
    "------", "Fall 2027 (4.0 Hours)", "CS 3100 (4.0 Hours) Program Design",
  ]));
  assert.deepEqual(Object.keys(r2.data.placements), ["CS3100"]);
  assert.equal(r2.data.placements.CS3100, "incoming");
  assert.equal(kinds(r2, "already-taken").length, 1);
  assert.ok(r.report.items.length > 0);
});

test("REPEAT: the student can keep the planned retake; it becomes a second take, not an overwrite", () => {
  const r = build(plan([
    "Completed Courses:", "CS 3100 (0.0 Hours) Program Design",
    "------", "Fall 2027 (4.0 Hours)", "CS 3100 (4.0 Hours) Program Design",
  ]), { keepPlannedRepeats: true });
  assert.equal(r.data.placements.CS3100, "incoming");
  assert.equal(r.data.placements["CS3100#2"], "fall2027");
});

test("REPEAT: a REPEATABLE course planned in two terms is two takes", () => {
  const r = build(plan([
    "Completed Courses:", "------",
    "Fall 2027 (1.0 Hours)", "MUSC1906 (1.0 Hours) Ensemble",
    "Spring 2028 (1.0 Hours)", "MUSC1906 (1.0 Hours) Ensemble",
  ]));
  assert.equal(r.data.placements.MUSC1906, "fall2027");
  assert.equal(r.data.placements["MUSC1906#2"], "spr2028");
});

test("REPEAT: a non-repeatable course planned twice keeps the first and says so", () => {
  const r = build(plan([
    "Fall 2027 (4.0 Hours)", "CS 3000 (4.0 Hours) Algorithms",
    "Spring 2028 (4.0 Hours)", "CS 3000 (4.0 Hours) Algorithms",
  ]));
  assert.equal(r.data.placements.CS3000, "fall2027");
  assert.equal(r.data.placements["CS3000#2"], undefined);
  assert.equal(kinds(r, "duplicate-planned").length, 1);
});

test("CO-OP: a work-experience course becomes a block with its course, not a card", () => {
  const r = build(SAMPLE_PLAN_LINES);
  assert.equal(r.data.placements.COOP3945, undefined);
  assert.deepEqual(Object.values(r.data.specialTermPl),
    [{ typeId: "coop", semId: "spr2027", duration: 6, courseId: "COOP3945" }]);
  assert.equal(kinds(r, "coop-assumed")[0].duration, 6, "the length is assumed, and the review says so");
});

test("CO-OP: a spring co-op shortens to four months when Summer A carries a real load", () => {
  const r = build(plan([
    "Spring 2028 (0.0 Hours)", "COOP3945 (0.0 Hours) Co-op",
    "Summer Session A 2028 (8.0 Hours)", "CS 3000 (4.0 Hours) A", "CS 2800 (4.0 Hours) L",
  ]));
  assert.equal(Object.values(r.data.specialTermPl)[0].duration, 4);
});

test("CO-OP: a fall co-op starts in Summer B when that term is free (NU's fall cycle)", () => {
  const lines = plan(["Fall 2027 (0.0 Hours)", "COOP3945 (0.0 Hours) Co-op"]);
  const r = build(lines, { entry: { sem: "fall", year: 2025 } });
  assert.deepEqual(Object.values(r.data.specialTermPl)[0], { typeId: "coop", semId: "sumB2027", duration: 6, courseId: "COOP3945" });
  // …but never before the student starts: entering that same fall, the block
  // stays a four-month fall co-op. Reaching back used to drop it entirely.
  const atEntry = build(lines, { entry: { sem: "fall", year: 2027 } });
  assert.deepEqual(Object.values(atEntry.data.specialTermPl)[0], { typeId: "coop", semId: "fall2027", duration: 4, courseId: "COOP3945" });
});

test("CO-OP: an internship registration becomes an internship block", () => {
  const r = build(plan(["Summer Session A 2027 (0.0 Hours)", "COOP3949 (0.0 Hours) Internship"]));
  assert.deepEqual(Object.values(r.data.specialTermPl)[0], { typeId: "intern", semId: "sumA2027", duration: 2, courseId: "COOP3949" });
});

test("UNRESOLVED: a code the catalog lacks is never placed; its title SUGGESTS, the student decides", () => {
  const lines = plan(["Fall 2027 (4.0 Hours)", "CS 5181 (4.0 Hours) Renfrcmnt Lrning/Seq Decsn Mk"]);
  const r = build(lines);
  assert.deepEqual(Object.keys(r.data.placements), []);
  const u = kinds(r, "unresolved")[0];
  assert.equal(u.code, "CS 5181");
  assert.equal(u.suggestions[0].id, "CS5180");
  const accepted = build(lines, { accept: { "CS 5181": "CS5180" } });
  assert.equal(accepted.data.placements.CS5180, "fall2027");
  assert.equal(kinds(accepted, "unresolved").length, 0);
});

test("AUDIT PAGE: terms and grades from the page; transfer → Incoming with T; in-progress keeps its term", () => {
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
  assert.deepEqual([p.CS3100, g.CS3100], ["spr2026", "B"], "a >X take is a real completion");
  assert.equal(p["CS3100#2"], undefined, "its planned retake is a leftover by default");
  assert.equal(p.CS5180, "sumB2028");
  assert.deepEqual(r.report.entry, { sem: "fall", year: 2025, source: "catalog-year" });
});

test("TRANSFER: credit posted AFTER entry still goes to Incoming, not to the term it was posted in", () => {
  // The S225 IB row above lands in Incoming either way, because it predates
  // entry; this one is posted mid-degree (summer credit from elsewhere), and
  // only the transfer rule keeps it out of a term the student never sat in.
  const r = build(["Printed: 12/18/2026", "Catalog Year: Fall 2025", "S226\tMATH2331\t4.00\tT", "Linear Algebra"]);
  assert.deepEqual([r.data.placements.MATH2331, r.data.grades.MATH2331], ["incoming", "T"]);
});

test("CREDIT: the record's hours override a variable-credit course; a 0.0 never does", () => {
  const r = build(plan(["Completed Courses:", "CS 1990 (4.0 Hours) Computer Science", "CS 3100 (0.0 Hours) PDI2"]));
  assert.equal(r.data.shOverrides.CS1990, 4);
  assert.equal(r.data.shOverrides.CS3100, undefined);
});

test("ENTRY: chosen > catalog year > a fully dated record > a labelled guess", () => {
  const base = SAMPLE_PLAN_LINES;
  // The sample's first planned term is Fall 2026; with prior coursework the
  // guess is the fall at or before it. A guess, and labelled one.
  assert.deepEqual(build(base).report.entry, { sem: "fall", year: 2026, source: "guess" });
  const springFirst = build(base.map(l => l.replace("Fall  2026", "Spring  2026")));
  assert.deepEqual(springFirst.report.entry, { sem: "fall", year: 2025, source: "guess" });
  assert.deepEqual(build([...base, "Catalog Year: Spring 2026"]).report.entry, { sem: "spring", year: 2026, source: "catalog-year" });
  assert.deepEqual(build([...base, "Catalog Year: Spring 2026"], { entry: { sem: "fall", year: 2024 } }).report.entry,
    { sem: "fall", year: 2024, source: "chosen" });
  const dated = build(["Printed: 03/02/2027", "SP26\tCS 1800\t4.00\tA", "x", "FL26\tCS 2800\t4.00\tA", "y"]);
  assert.deepEqual(dated.report.entry, { sem: "spring", year: 2026, source: "record" });
});

test("ENTRY: a record course earlier than the chosen entry is not silently dropped", () => {
  const r = build(["Printed: 03/02/2027", "FL24\tCS 1800\t4.00\tA", "x"], { entry: { sem: "fall", year: 2025 } });
  assert.equal(r.data.placements.CS1800, "incoming");
  assert.equal(kinds(r, "before-entry").length, 1);
});

test("GRADUATION: the last occupied term; a Summer A finish ends the plan in the whole summer", () => {
  const r = build(plan(["Summer Session A 2029 (4.0 Hours)", "CS 3000 (4.0 Hours) A"]));
  assert.deepEqual(r.report.grad, { sem: "sumB", year: 2029 });
  const r2 = build(SAMPLE_PLAN_LINES);
  assert.deepEqual(r2.report.grad, { sem: "fall", year: 2027 });
});

test("PROGRAMS: uAchieve's degree-first title finds ours; the degree only narrows", () => {
  assert.deepEqual(matchProgram("BS Computer Science and Mathematics (Boston)", PROGRAMS).map(p => p.path), ["u/2026/csm"]);
  // uAchieve says BS where the catalog says BSCS: still found, campus decides.
  assert.deepEqual(matchProgram("BS Computer Science (Boston)", PROGRAMS).map(p => p.path), ["u/2026/cs-bos"]);
  assert.deepEqual(matchProgram("BA Computer Science (Boston)", PROGRAMS).map(p => p.path), ["u/2026/bacs"]);
  // No campus and no degree: three candidates, which is a question, not a pick.
  assert.equal(matchProgram("Computer Science", PROGRAMS).length, 3);
  assert.deepEqual(matchProgram("Music", PROGRAMS).map(p => p.path), ["u/2026/music"]);
  assert.deepEqual(matchProgram("BSComputerScienceandMathematics(Boston)", PROGRAMS).map(p => p.path), ["u/2026/csm"]);
  assert.deepEqual(matchProgram("Underwater Basketweaving, BS (Boston)", PROGRAMS), []);
});

test("PROGRAMS: an ambiguous program is left unset, with its candidates, never guessed", () => {
  const r = build(["Program: Computer Science", ...SAMPLE_PLAN_LINES.slice(6)]);
  assert.equal(r.data.major, "");
  assert.equal(r.report.programs[0].candidates.length, 3);
  const chosen = build(["Program: Computer Science", ...SAMPLE_PLAN_LINES.slice(6)],
    { programChoice: { "Computer Science": "u/2026/bacs" } });
  assert.equal(chosen.data.major, "u/2026/bacs");
});

test("PROGRAMS: minors come from the audit page's requirement headings", () => {
  const r = build([...SAMPLE_PLAN_LINES, "Requirement: MINOR IN MUSIC (MUSC-MIN)\tRequirement Unfulfilled"]);
  assert.equal(r.data.minor1, "u/2026/music");
});

test("PRIVACY: the plan written carries no name and no NUID", () => {
  const json = JSON.stringify(build(SAMPLE_PLAN_LINES));
  assert.ok(!json.includes("001234567") && !/JANE/.test(json));
});

test("abbreviations: registrar short titles score as their catalog titles", () => {
  const pairs = [
    ["Renfrcmnt Lrning/Seq Decsn Mk", "Reinforcement Learning and Sequential Decision Making"],
    ["Diff Eq and Lin Alg for Engr", "Differential Equations and Linear Algebra for Engineering"],
    ["Financl Accounting & Reportin", "Financial Accounting and Reporting"],
    ["Pattern Recogn & Comput Visio", "Pattern Recognition and Computer Vision"],
    ["Machine Learn/Pattern Recognt", "Introduction to Machine Learning and Pattern Recognition"],
    ["Professional Development Co-o", "Professional Development for Khoury Co-op"],
    ["Statistics & Stochastic Procss", "Statistics and Stochastic Processes"],
    ["Advanced Writing in Tech Prof", "Advanced Writing in the Technical Professions"],
  ];
  for (const [a, f] of pairs) assert.equal(abbrevScore(a, f), 1, `${a} ↛ ${f}`);
  // …and the NUMBER is not abbreviable: Calculus 1 is not Calculus 2.
  assert.ok(abbrevScore("Calculus 1 for Sci/Engr", "Calculus 2 for Science and Engineering") < 1);
  // A number is not a prefix either: "1" read as an abbreviation of "10"
  // would make Special Topics 1 match Special Topics 10.
  assert.ok(abbrevScore("Special Topics 1", "Special Topics 10") < 1);
  assert.ok(abbrevScore("Algorithms & Data", "Logic and Computation") === 0);
});

test("abbreviations: the tighter title wins a tie; a genuine tie stays visible", () => {
  const ranked = rankByTitle("Physics 1", [
    { id: "PHYS1151", title: "Physics for Engineering 1" },
    { id: "PHYS1161", title: "Physics 1" },
  ], { min: 0 });
  assert.equal(ranked[0].id, "PHYS1161");
});

test("splitProgramTitle reads both orders", () => {
  assert.deepEqual(splitProgramTitle("BS Computer Science and Mathematics (Boston)"),
    { name: "computer science and mathematics", degree: "bs", campus: "boston" });
  assert.deepEqual(splitProgramTitle("Computer Science and Mathematics, BS (Boston)"),
    { name: "computer science and mathematics", degree: "bs", campus: "boston" });
  assert.deepEqual(splitProgramTitle("Biology"), { name: "biology", degree: null, campus: null });
});

// ── The property the whole module exists to hold ─────────────────────

test("PROPERTY: over random plans, every printed course is placed or reported — none vanish", () => {
  let seed = 11;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const pool = [...Object.keys(courseMap), "CS9999", "ZZZ1234", "MATH2331", "CS3000"];
  const seasons = [["Fall", "fall"], ["Spring", "spring"], ["Summer Session A", "sumA"], ["Summer Session B", "sumB"]];
  const code = (id) => { const [, s, n] = /^([A-Z]+)(\d+)$/.exec(id); return `${s.padEnd(4)}${n}`; };

  for (let trial = 0; trial < 300; trial++) {
    const printedYear = 2025 + Math.floor(rand() * 3);
    const lines = [`Printed: ${1 + Math.floor(rand() * 12)}/15/${printedYear} 10:00`, "Degree Audit Plan Name: R", "Completed Courses:"];
    const printed = [];
    const onRecord = new Set();
    for (let k = Math.floor(rand() * 6); k > 0; k--) {
      const id = pick(pool);
      lines.push(`${code(id)} (${rand() < 0.2 ? "0.0" : "4.0"} Hours) T${k}`);
      printed.push(id);
      onRecord.add(id);
    }
    lines.push("-----------");
    for (let y = 2024 + Math.floor(rand() * 3), n = 0; n < 6; n++) {
      const [label] = pick(seasons);
      const year = y + Math.floor(n / 2);
      lines.push(`${label} ${year} (0.0 Hours)`);
      for (let k = Math.floor(rand() * 4); k > 0; k--) {
        const id = pick(pool);
        lines.push(`${code(id)} (4.0 Hours) X`);
        printed.push(id);
      }
    }
    const r = build(lines, { keepPlannedRepeats: rand() < 0.5 });
    const placedBases = new Set(Object.keys(r.data.placements).map(k => k.split("#")[0]));
    const coopCourses = new Set(Object.values(r.data.specialTermPl).map(d => d.courseId));
    const reported = new Set(r.report.items.map(i => (i.code ?? "").replace(/\s+/g, "")));
    for (const id of printed) {
      assert.ok(placedBases.has(id) || coopCourses.has(id) || reported.has(id),
        `trial ${trial}: ${id} vanished\n${lines.join("\n")}\n${JSON.stringify(r.report.items)}`);
    }

    // And nothing lands in a begun term unless the record names it: a
    // placement there reads as TAKEN. (The plan may supply the term of a
    // record course; it may never supply the course.)
    const [, mo, yr] = lines[0].match(/(\d+)\/15\/(\d{4})/);
    const asOf = new Date(`${yr}-${mo.padStart(2, "0")}-15T12:00:00`);
    for (const [pid, semId] of Object.entries(r.data.placements)) {
      if (semId === "incoming") continue;
      const m = /^(fall|spr|sumA|sumB)(\d{4})$/.exec(semId);
      const season = m[1] === "spr" ? "spring" : m[1];
      if (calendar.getTermStart(season, +m[2]) <= asOf) {
        assert.ok(onRecord.has(pid.split("#")[0]) && !pid.includes("#"),
          `trial ${trial}: ${pid} placed in begun ${semId} without a record\n${lines.join("\n")}`);
      }
    }

    // Every placement is inside the window the plan will draw.
    const window = new Set(buildCohortSemesters(r.data.entSem, r.data.entYear, r.data.gradSem, r.data.gradYear, calendar).map(s => s.id));
    for (const [pid, semId] of Object.entries(r.data.placements)) {
      assert.ok(window.has(semId), `trial ${trial}: ${pid} at ${semId} outside ${[...window].join(",")}`);
    }
  }
});
