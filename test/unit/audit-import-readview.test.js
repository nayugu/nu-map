// UNIT · "Show the PDF as read" (report.lines → readViewRows).
//
// The view's promise is that EVERY line of the PDF is accounted for, and that a
// course line which did not make it into the plan is highlighted. These tests
// attack that promise from the data side: a course line with no decision, a
// placement the view mislabels, a line that leaks the student's identity, and
// a line kind the view has never heard of.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAuditText } from "../../src/core/auditImport/auditParse.js";
import { buildPlanFromAudit } from "../../src/core/auditImport/auditToPlan.js";
import { readViewRows, tidy } from "../../src/core/auditImport/readView.js";
import calendar from "../../src/adapters/northeastern/calendar.js";
import { SAMPLE_PLAN_LINES } from "../helpers/syntheticPdf.js";

const C = (id, sh = 4, extra = {}) => [id, { id, sh, ...extra }];
const courseMap = Object.fromEntries([
  C("ENGW1111"), C("CS1800"), C("CS1802", 1), C("CS2800"), C("CS3000"), C("CS3001", 0),
  C("CS3100"), C("CS5180"), C("MATH1341"), C("MATH2331"), C("CS1990", 1),
  C("COOP3945", 0, { coop: { kind: "coop" } }),
]);
const build = (lines) => buildPlanFromAudit(parseAuditText(lines), { courseMap, calendar });
const plan = (lines) => ["Printed: 03/02/2027 09:15", "Degree Audit Plan Name: P", ...lines];
const courseLines = (r) => r.report.lines.filter(l => l.kind === "course");
const semIdOf = (l) => ({ fall: "fall", spring: "spring", sumA: "sumA", sumB: "sumB" }[l.season] + l.year);

test("the sample: every line is accounted for, and every course line has a decision", () => {
  const r = build(SAMPLE_PLAN_LINES);
  const nonBlank = SAMPLE_PLAN_LINES.filter(l => l.trim() && !/^-?\s*-{10,}\s*$/.test(l.trim()));
  assert.equal(r.report.lines.length, nonBlank.length, "a line went unlabelled");
  assert.ok(courseLines(r).every(l => l.to && l.to !== "missing"), "a course line has no decision");
});

test("a course line that reached the plan says WHERE, and it is where the plan put it", () => {
  const r = build(SAMPLE_PLAN_LINES);
  const placed = new Set(Object.values(r.data.placements));
  const reached = courseLines(r).filter(l => l.to === "term" || l.to === "incoming");
  // One placement per reaching line, no more and no fewer.
  assert.equal(reached.length, Object.keys(r.data.placements).length);
  for (const l of reached.filter(l => l.to === "term")) assert.ok(placed.has(semIdOf(l)), `${l.text} → ${semIdOf(l)}`);
  const cs5180 = courseLines(r).find(l => l.text.includes("5180"));
  assert.deepEqual([cs5180.to, cs5180.season, cs5180.year], ["term", "sumB", 2027]);
});

test("the plan's window moving a course to Incoming Credit is what the line says", () => {
  const r = buildPlanFromAudit(parseAuditText(SAMPLE_PLAN_LINES), { courseMap, calendar, grad: { sem: "spring", year: 2027 } });
  const cs3000 = courseLines(r).find(l => l.text.includes("3000 "));
  assert.equal(r.data.placements.CS3000, "incoming");
  assert.equal(cs3000.to, "incoming", "the view would claim a term the plan does not have");
});

test("what did NOT reach the plan: unknown codes highlighted; co-ops and repeats dimmed", () => {
  const r = build(plan([
    "Fall  2027 (12.0 Hours)",
    "CS  3000 (4.0 Hours) Algorithms",
    "CS  3000 (4.0 Hours) Algorithms",
    "XYZ 9999 (4.0 Hours) Mystery",
    "COOP3945 (0.0 Hours) Co-op",
  ]));
  const to = courseLines(r).map(l => l.to);
  assert.deepEqual(to, ["term", "duplicate", "unknown", "coop"]);
  const { rows, left } = readViewRows(r.report.lines);
  assert.equal(left, 1);
  const tone = (s) => rows.find(x => x.text?.includes(s)).tone;
  assert.equal(tone("XYZ 9999"), "left");
  assert.equal(tone("COOP3945"), "dim");
});

test("a course-list entry with hours but no code is a PROBLEM: highlighted, and listed in the summary", () => {
  // Usually "NO AP CREDIT (0.0 Hours)", but the same shape could be real credit.
  const r = build(plan(["Completed Courses:", "NO AP CREDIT (0.0 Hours) No description",
    "TRANSFER ELECTIVE (4.0 Hours) Unmatched", "CS  1800 (4.0 Hours) Discrete"]));
  assert.deepEqual(r.report.noCode, ["NO AP CREDIT (0.0 Hours) No description", "TRANSFER ELECTIVE (4.0 Hours) Unmatched"]);
  const { rows, left } = readViewRows(r.report.lines);
  assert.equal(left, 2);
  for (const s of ["NO AP CREDIT", "TRANSFER ELECTIVE"]) {
    const row = rows.find(x => x.text?.includes(s));
    assert.deepEqual([row.tone, row.note], ["left", { key: "auditImport.to.skipped" }], s);
  }
});

test("a course planned again after it was completed is dimmed as Already completed, not highlighted", () => {
  const r = build(plan(["Completed Courses:", "MATH2331 (0.0 Hours) Linear Algebra",
    "-----------", "Fall  2027 (4.0 Hours)", "MATH2331 (4.0 Hours) Linear Algebra"]));
  assert.deepEqual(courseLines(r).map(l => l.to), ["incoming", "completed"]);
  const { rows, left } = readViewRows(r.report.lines);
  assert.equal(left, 0, "a decision we made is not something that went wrong");
  const later = rows.filter(x => x.code === "MATH 2331")[1];
  assert.deepEqual([later.tone, later.note], ["dim", { key: "auditImport.to.completed" }]);
});

test("an unreadable course line is highlighted, and counted in the view's own tally", () => {
  const r = build(plan(["Fall  2027 (4.0 Hours)", "CS  3000 (4.0 Hours) Algorithms", "CS 4100 Artificial Intelligence"]));
  const { rows, left } = readViewRows(r.report.lines);
  assert.equal(left, 1);
  assert.equal(rows.find(x => x.text?.includes("4100")).note.key, "auditImport.to.unread");
});

test("PRIVACY: the name and NUID never reach a row, and code-free unknown lines carry no text", () => {
  const r = build(SAMPLE_PLAN_LINES);
  const { rows } = readViewRows(r.report.lines);
  const dump = JSON.stringify(rows);
  assert.ok(!/JANE|EXAMPLE|001234567/.test(dump), "the student's identity reached the view");
  const masked = rows.filter(x => x.note?.key === "auditImport.withheld").map(x => x.text);
  // Seen and hidden, at a fixed width: the mask must not leak the value's length.
  assert.deepEqual(masked, ["Student: ••••••", "StudentID: ••••••"]);
  // A line nothing classifies and that names no course might BE the name.
  const h = build(plan(["Identifies School Logo JANE Q EXAMPLE", "Some other line", "Fall  2027 (4.0 Hours)", "CS  3000 (4.0 Hours) A"]));
  const hv = readViewRows(h.report.lines).rows;
  assert.ok(!/JANE/.test(JSON.stringify(hv)));
  // Checked on the RECORD too: the view drawing no text is not enough if the
  // text is still carried in memory beside it.
  assert.ok(!/JANE/.test(JSON.stringify(h.report.lines)), "a hidden line kept its text");
  const run = hv.find(x => x.note?.key === "auditImport.hidden");
  assert.deepEqual([run.text, run.note.vars.n], [null, 2], "consecutive hidden lines collapse into one count");
});

test("LOOK: the PDF's words without its print artifacts; courses as code + printed title, under their term", () => {
  const { rows } = readViewRows(build(SAMPLE_PLAN_LINES).report.lines);
  const heading = rows.filter(r => r.tone === "heading").map(r => r.text);
  assert.ok(heading.includes("Fall 2026"), `term heading not tidied: ${heading}`);
  assert.ok(heading.includes("Completed Courses"), "section heading keeps its words, loses the dash and colon");
  const cs5180 = rows.find(r => r.code === "CS 5180");
  // The title AS PRINTED, never the catalog's: a misreading must stay visible.
  assert.equal(cs5180.title, "Renfrcmnt Lrning/Seq Decsn Mk");
  assert.equal(cs5180.indent, true, "a course sits under its term");
  assert.equal(rows.find(r => r.tone === "meta" && /Plan Name/.test(r.text)).indent, false, "header lines are not indented");
  assert.equal(tidy("- CS  1800 (4.0 Hours)   Discrete"), "CS 1800 (4.0 Hours) Discrete");
  assert.equal(tidy("- Summer Session B 2027 (4.0 Hours) ", { heading: true }), "Summer Session B 2027");
  // A line we could not read keeps its RAW text: tidying it would be editing evidence.
  const raw = readViewRows([{ line: 1, kind: "unread", text: "-  CS 4100   weird" }]).rows[0];
  assert.deepEqual([raw.text, raw.raw], ["-  CS 4100   weird", true]);
});

test("HOSTILE: a line kind or a course fate the view does not know is shown as left out, never dropped", () => {
  const { rows, left } = readViewRows([
    { line: 1, kind: "mystery", text: "?" },
    { line: 2, kind: "course", text: "CS 1 (4.0 Hours)", to: "missing" },
    { line: 3, kind: "course", text: "CS 2 (4.0 Hours)", to: "something-new" },
    { line: 4, kind: "course", text: "CS 3 (4.0 Hours)" },
  ]);
  assert.equal(rows.length, 4);
  assert.equal(left, 4);
  assert.deepEqual(readViewRows(undefined), { rows: [], left: 0 });
});

test("PROPERTY: over random plans, every course line has a decision and the tallies agree", () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed % n; };
  const codes = ["CS  3000", "CS  2800", "MATH2331", "XYZ 9999", "COOP3945", "CS  5180", "QQ  1234"];
  const terms = ["Fall  2027", "Spring  2028", "Summer Session A 2028", "Summer Session B 2028", "Fall  2028"];
  for (let trial = 0; trial < 300; trial++) {
    const lines = [];
    if (rnd(2)) { lines.push("- Completed Courses:"); for (let i = rnd(4); i--;) lines.push(`${codes[rnd(codes.length)]} (4.0 Hours) X`); lines.push("-".repeat(40)); }
    for (let k = rnd(4) + 1; k--;) {
      lines.push(`${terms[rnd(terms.length)]} (8.0 Hours)`);
      for (let i = rnd(4); i--;) lines.push(rnd(8) ? `${codes[rnd(codes.length)]} (4.0 Hours) X` : `${codes[rnd(codes.length)]} junk`);
    }
    const r = build(plan(lines));
    const cl = courseLines(r);
    assert.ok(cl.every(l => l.to && l.to !== "missing"), `trial ${trial}: a course line has no decision`);
    assert.equal(cl.filter(l => l.to === "term" || l.to === "incoming").length, Object.keys(r.data.placements).length, `trial ${trial}`);
    const { left } = readViewRows(r.report.lines);
    assert.equal(left, cl.filter(l => l.to === "unknown").length + r.report.unread.length, `trial ${trial}: tallies disagree`);
  }
});
