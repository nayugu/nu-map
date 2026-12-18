// UNIT · reading uAchieve text into an audit record (src/core/auditImport/auditParse.js).
//
// Fixtures are synthetic copies of the two real shapes we hold — the planner's
// "Degree Audit Plan" PDF and the audit page as a browser copies it — with an
// invented student. The real ones are local-only (see .gitignore) and are
// checked by audit-import-real.test.js when present.

import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAuditText, seasonOf, gradeKind } from "../../src/core/auditImport/auditParse.js";
import { SAMPLE_PLAN_LINES } from "../helpers/syntheticPdf.js";

const STUDENT = "JANE Q EXAMPLE";
const NUID = "001234567";

const AUDIT_PAGE = `Skip navigation links.
Identifies School LogoJane Example
Audit: CS-B-CSMA-BS

Program: BS Computer Science and Mathematics (Boston)
Catalog Year: Fall 2025
Requirement: COMPUTER SCIENCE COURSES (CS-MCORE)\tRequirement Unfulfilled\tCOMPUTER SCIENCE COURSES (CS-MCORE)
PL  Sub-Requirement Complete with Planned Courses\tCOMPUTER SCIENCE OVERVIEW
FL24\tCS 1200\t1.00\tS\t\t
First Year Seminar
FL25\tCS 1800\t4.00\tA-\t\t
Discrete Structures
Complete the following (3) courses with corresponding
labs. Students who place out of CS 2000 and CS 2001
will instead substitute 4-5 semester hours.
Course List:
CS 2000 & 2001,2800
SP26\tCS 3100\t0.00\tB\t>X\t
Program Design & Implemen. 2
FL28\tCS 3100\t4.00\tPL\tRP\t
Program Design & Implemen. 2
FL26\tCS 2800\t4.00\tRG\tIP\t
Logic and Computation
S224\tMATH1341\t4.00\tT\t\t
IB : MATH: ANALYSIS
Requirement: NUpath\tRequirement\tNUpath
FL25\tCS 1800\t4.00\tA-\t\t
Discrete Structures
S228\tPHIL1101\t4.00\tPL\t>W\t
Introduction to Philosophy
Requirement: MINOR IN MUSIC (MUSC-MIN)\tRequirement Unfulfilled\tMINOR IN MUSIC (MUSC-MIN)
Requirement: CONCENTRATION IN ARTIFICIAL INTELLIGENCE (AI-CONC)\tRequirement Unfulfilled\tx
Degree Audit Plan: My Plan
  Spring 202616 Hours
 Summer Session A 20260 Hours
RT = In Progress Transfer
>X = Duplicate Course - credit & GPA removed
`;

test("plan export: header, the term-less record, and every term in order", () => {
  const r = parseAuditText(SAMPLE_PLAN_LINES);
  assert.equal(r.header.planName, "My Plan");
  assert.equal(r.header.printed, "2026-12-01");
  assert.deepEqual(r.header.programs, ["BS Computer Science and Mathematics (Boston)"]);
  assert.deepEqual(r.completed.map(c => `${c.code.subject} ${c.code.number}`),
    ["ENGW 1111", "CS 1800", "CS 1802", "MATH 1341", "CS 3100"]);
  assert.deepEqual(r.terms.map(t => `${t.season} ${t.year} ${t.courses.length}`),
    ["fall 2026 2", "spring 2027 1", "sumA 2027 0", "sumB 2027 1", "fall 2027 3"]);
  // uAchieve pads a short subject to four columns: "CS  1800".
  assert.equal(r.completed[1].hours, 4);
  assert.equal(r.completed[2].hours, 1, "singular 'Hour' reads too");
  assert.equal(r.terms[3].courses[0].title, "Renfrcmnt Lrning/Seq Decsn Mk");
  assert.ok(r.sources.planExport && !r.sources.auditPage);
});

test("a record line with no course code is SKIPPED BY NAME, not silently", () => {
  const r = parseAuditText(SAMPLE_PLAN_LINES);
  assert.deepEqual(r.ignored.filter(i => i.reason === "no-course-code").map(i => i.text),
    ["NO AP CREDIT (0.0 Hours) No description"]);
  assert.equal(r.unread.length, 0);
});

test("PRIVACY: the student's name and NUID appear in no field of the record", () => {
  for (const input of [SAMPLE_PLAN_LINES, AUDIT_PAGE.split("\n"), [...SAMPLE_PLAN_LINES, ...AUDIT_PAGE.split("\n")]]) {
    const json = JSON.stringify(parseAuditText(input));
    assert.ok(!json.includes(NUID), "NUID leaked");
    assert.ok(!json.includes(STUDENT) && !/jane/i.test(json), "name leaked");
  }
});

test("PRIVACY: an ID key in any spelling is withheld", () => {
  for (const line of ["StudentID: 009", "Student ID: 009", "NUID: 009", "Student Name: Q", "Name: Q", "Student:Q"]) {
    const json = JSON.stringify(parseAuditText([line]));
    assert.ok(!/009|"Q"|: Q/.test(json), `${line} → ${json}`);
  }
});

test("audit page: one take per row, its term, grade, flags and title", () => {
  const r = parseAuditText(AUDIT_PAGE);
  const by = (code, term) => r.takes.find(t => `${t.code.subject} ${t.code.number}` === code && t.termCode === term);
  assert.deepEqual(by("CS 1200", "FL24"), {
    season: "fall", year: 2024, termCode: "FL24", code: { subject: "CS", number: "1200" },
    hours: 1, grade: "S", flags: [], title: "First Year Seminar", line: 9,
  });
  assert.deepEqual([by("CS 3100", "SP26").grade, by("CS 3100", "SP26").flags], ["B", [">X"]]);
  assert.deepEqual([by("CS 3100", "FL28").grade, by("CS 3100", "FL28").flags], ["PL", ["RP"]]);
  assert.deepEqual([by("CS 2800", "FL26").grade, by("CS 2800", "FL26").flags], ["RG", ["IP"]]);
  assert.equal(by("MATH 1341", "S224").season, "sumB", "S2 is Summer B — cross-checked against the plan export");
  assert.equal(by("MATH 1341", "S224").title, "IB : MATH: ANALYSIS", "a title with colons is still a title");
  assert.equal(by("PHIL 1101", "S228").year, 2028);
});

test("audit page: a take printed under two requirements is ONE take", () => {
  const r = parseAuditText(AUDIT_PAGE);
  assert.equal(r.takes.filter(t => t.code.number === "1800").length, 1);
});

test("audit page: catalog year, audit code, minors and concentrations", () => {
  const r = parseAuditText(AUDIT_PAGE);
  assert.deepEqual(r.header.catalogYear, { season: "fall", year: 2025 });
  assert.equal(r.header.auditCode, "CS-B-CSMA-BS");
  assert.deepEqual(r.requirements.map(x => [x.kind, x.title, x.code]),
    [["minor", "Music", "MUSC-MIN"], ["concentration", "Artificial Intelligence", "AI-CONC"]]);
});

test("audit page: prose naming a course is LISTED, never read as a take", () => {
  // "Students who place out of CS 2000 and CS 2001" and "CS 2000 & 2001,2800"
  // name courses but are not takes. They used to be hidden so the list would
  // not fill with false alarms; that same rule let a real course line with no
  // hours vanish. A code we did not read is now always shown: a stray sentence
  // costs a glance, a silently lost course costs the student. (Measured on a
  // real audit page: 3 such lines against 34 takes.)
  const r = parseAuditText(AUDIT_PAGE);
  assert.ok(r.unread.length > 0 && r.unread.every(u => /[A-Z]{2,4} \d{4}/.test(u.text)));
  assert.ok(r.takes.every(t => t.code.number !== "2000" || t.grade), "prose must never become a take");
});

test("a course line in an unfamiliar shape, with no hours, is listed, not dropped", () => {
  const r = parseAuditText([...SAMPLE_PLAN_LINES, "CS 4100 Artificial Intelligence"]);
  assert.ok(r.unread.some(u => u.text.includes("CS 4100")));
});

test("both sources concatenated read as one record", () => {
  const r = parseAuditText([...SAMPLE_PLAN_LINES, ...AUDIT_PAGE.split("\n")]);
  assert.ok(r.sources.planExport && r.sources.auditPage);
  assert.equal(r.completed.length, 5);
  assert.ok(r.takes.length >= 7);
  assert.deepEqual(r.header.programs, ["BS Computer Science and Mathematics (Boston)"], "one program, named twice");
});

test("a course under a heading we have never seen is SHOWN, not guessed", () => {
  // After the completed list and before the first term: the record above it
  // stays the record, and only the heading's own course is in question.
  const at = SAMPLE_PLAN_LINES.findIndex(l => /^- -{5,}/.test(l));
  const lines = [...SAMPLE_PLAN_LINES.slice(0, at), "- Waived Courses:", "- CS  2500 (4.0 Hours) Fundamentals of CS 1", ...SAMPLE_PLAN_LINES.slice(at)];
  const r = parseAuditText(lines);
  assert.equal(r.unread.length, 1);
  assert.match(r.unread[0].text, /CS {1,2}2500/);
  assert.ok(!r.completed.some(c => c.code.number === "2500"));
});

test("variants we have not seen but can foresee: hours spellings and term names", () => {
  const r = parseAuditText([
    "Completed Courses:",
    "CS 1800 (4.00 Hours) A", "CS1802 (1 Hour) B", "MATH 1341 (3-4 Hours) C", "PHYS 1151 (4 SH) D",
    "----------",
    "Summer 1 2027 (4.0 Hours)", "CS 2500 (4.0 Hours) x",
    "Summer II 2027 (4.0 Hours)", "CS 2501 (1.0 Hours) x",
    "Full Summer 2028 (4.0 Hours)", "CS 3500 (4.0 Hours) x",
    "Winter 2029 (4.0 Hours)", "CS 3650 (4.0 Hours) x",
  ]);
  assert.deepEqual(r.completed.map(c => c.hours), [4, 1, 3, 4], "a range reads as its minimum");
  assert.deepEqual(r.terms.map(t => t.season), ["sumA", "sumB", "sumFull", "winter"]);
});

test("HOSTILE: every space deleted — codes, terms, sections and personal keys still read", () => {
  // A PDF reader that misjudges word gaps joins words. The codes, the hours,
  // the term headings and the withheld keys are what matter, and they survive.
  const squashed = SAMPLE_PLAN_LINES.map(l => l.replace(/ /g, ""));
  const a = parseAuditText(SAMPLE_PLAN_LINES), b = parseAuditText(squashed);
  const codes = (r) => [...r.completed, ...r.terms.flatMap(t => t.courses)].map(c => `${c.code.subject}${c.code.number}`);
  assert.deepEqual(codes(b), codes(a));
  assert.deepEqual(b.terms.map(t => `${t.season}${t.year}`), a.terms.map(t => `${t.season}${t.year}`));
  assert.equal(b.header.planName, "MyPlan");
  const json = JSON.stringify(b);
  assert.ok(!json.includes(NUID) && !/JANEQ/.test(json));
});

test("HOSTILE: tabs, NBSPs, bullets of other shapes, CRLF and blank lines", () => {
  const messy = SAMPLE_PLAN_LINES.map(l => l.replace(/^- /, "• ").replace(/ /g, (m, i) => (i % 3 ? m : " "))).join("\r\n\r\n");
  const r = parseAuditText(messy);
  assert.equal(r.completed.length, 5);
  assert.equal(r.terms.length, 5);
});

test("HOSTILE: random junk lines interleaved never create or lose a course", () => {
  let seed = 3;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const junk = ["Page 2 of 3", "Copyright © 2020 CollegeSource", "   ", "*****", "Projected GPA: 4.0", "Fall semester notes", ":::", "(4.0 Hours)"];
  const base = parseAuditText(SAMPLE_PLAN_LINES);
  for (let trial = 0; trial < 40; trial++) {
    const lines = [];
    for (const l of SAMPLE_PLAN_LINES) {
      lines.push(l);
      if (rand() < 0.3) lines.push(junk[Math.floor(rand() * junk.length)]);
    }
    const r = parseAuditText(lines);
    assert.equal(r.completed.length, base.completed.length, `trial ${trial}`);
    assert.deepEqual(r.terms.map(t => t.courses.length), base.terms.map(t => t.courses.length), `trial ${trial}`);
  }
});

test("seasonOf / gradeKind vocabularies", () => {
  assert.equal(seasonOf("Summer Session A"), "sumA");
  assert.equal(seasonOf("SummerSessionB"), "sumB");
  assert.equal(seasonOf("Summer"), "sumFull");
  assert.equal(seasonOf("Autumn"), "fall");
  assert.equal(seasonOf("Mud season"), null);
  assert.deepEqual(["A-", "F", "S", "T", "PL", "RG", "IP", "NR", ""].map(gradeKind),
    ["letter", "letter", "letter", "transfer", "planned", "registered", "registered", "unknown", "none"]);
});
