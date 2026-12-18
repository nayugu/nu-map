// CONTRACT · every audit format (src/core/auditImport/formats.js).
//
// A format is a parser that turns the lines of some document into an
// AuditRecord. These are the guarantees EVERY format owes, checked against
// every registered one, so a parser added for a new source is held to them
// without anyone remembering to:
//
//   1. It never throws, on its own documents or on mangled ones.
//   2. It never keeps the student's name or ID: not in the record, not in the
//      plan, not in "Show the PDF as read".
//   3. Nothing vanishes: every line naming a course code is accounted for,
//      either read as a course or shown as a line we could not read, and every
//      course it reads gets a decision from the mapper.
//   4. Its record has the shape the mapper and the read view rely on.
//
// A format registered without fixtures here FAILS, on purpose: the guarantees
// above are exactly the ones a new parser is most likely to break.
//
// The code pattern below is this test's own, not the parser's: a format must
// not be able to weaken the contract by narrowing its pattern.

import { test } from "node:test";
import assert from "node:assert/strict";
import { FORMATS, LINE_KINDS, readLines, coursesIn } from "../../src/core/auditImport/formats.js";
import { buildPlanFromAudit } from "../../src/core/auditImport/auditToPlan.js";
import { readViewRows } from "../../src/core/auditImport/readView.js";
import calendar from "../../src/adapters/northeastern/calendar.js";
import { SAMPLE_PLAN_LINES, SAMPLE_AUDIT_PAGE, SAMPLE_IDENTITY } from "../helpers/syntheticPdf.js";

const CODE = /\b[A-Z]{2,5}\s{0,3}\d{4}[A-Z]?\b/g;

/** Per format: documents in its own shape, and the identity planted in them. */
const FIXTURES = {
  "degree-audit": {
    identity: SAMPLE_IDENTITY,
    documents: {
      "plan export": SAMPLE_PLAN_LINES,
      "audit page": SAMPLE_AUDIT_PAGE.split("\n"),
      "both, concatenated": [...SAMPLE_PLAN_LINES, ...SAMPLE_AUDIT_PAGE.split("\n")],
    },
  },
};

/** A catalog holding every code the document names, so each one resolves. */
const catalogFor = (lines) => {
  const map = {};
  for (const l of lines) for (const m of String(l).matchAll(CODE)) {
    const [, s, n] = /^([A-Z]+)\s*(\d{4}[A-Z]?)$/.exec(m[0].replace(/\s+/g, " ").replace(" ", " ")) ?? [];
    if (s) map[`${s}${n}`] = { id: `${s}${n}`, sh: 4, ...(s === "COOP" ? { coop: {} } : {}) };
  }
  return map;
};

const mustNotLeak = (what, value, identity) => {
  const json = JSON.stringify(value).toLowerCase();
  for (const token of identity) {
    assert.ok(!json.includes(token.toLowerCase()), `${what} keeps "${token}"`);
  }
};

/** All four guarantees, for one format on one document. */
function holds(format, lines, identity, label) {
  let record;
  assert.doesNotThrow(() => { record = format.parse(lines); }, `${label}: parse threw`);

  // 4. Shape.
  for (const key of ["completed", "terms", "takes", "lines", "unread", "ignored"]) {
    assert.ok(Array.isArray(record[key]), `${label}: record.${key} is not an array`);
  }
  assert.ok(record.header && Array.isArray(record.header.programs), `${label}: record.header.programs`);
  const codes = [...record.completed, ...record.takes, ...record.terms.flatMap(t => t.courses)].map(c => c.code);
  for (const c of codes) {
    assert.match(c.subject, /^[A-Z]{2,5}$/, `${label}: a code's subject`);
    assert.match(c.number, /^\d{4}[A-Z]?$/, `${label}: a code's number`);
  }
  let prev = 0;
  for (const l of record.lines) {
    assert.ok(LINE_KINDS.includes(l.kind), `${label}: unknown line kind "${l.kind}"`);
    assert.ok(Number.isInteger(l.line) && l.line > prev && l.line <= lines.length, `${label}: line numbers must rise within the document`);
    prev = l.line;
    if (l.kind === "hidden") assert.equal(l.text, null, `${label}: a hidden line kept its text`);
  }

  // 2. Privacy, in all three places the student's data travels.
  const courseMap = catalogFor(lines);
  const built = buildPlanFromAudit(record, { courseMap, calendar });
  mustNotLeak(`${label}: the record`, record, identity);
  mustNotLeak(`${label}: the plan and its report`, built, identity);
  mustNotLeak(`${label}: the read view`, readViewRows(built.report.lines), identity);

  // 3. Nothing vanishes.
  const byLine = new Map(record.lines.map(l => [l.line, l]));
  lines.forEach((text, i) => {
    if (!CODE.test(String(text))) return;
    CODE.lastIndex = 0;
    const l = byLine.get(i + 1);
    assert.ok(l, `${label}: line ${i + 1} names a course and is not accounted for: ${text}`);
    assert.notEqual(l.kind, "hidden", `${label}: line ${i + 1} names a course and was hidden: ${text}`);
  });
  CODE.lastIndex = 0;
  for (const l of built.report.lines.filter(x => x.kind === "course")) {
    assert.notEqual(l.to, "missing", `${label}: line ${l.line} was read as a course and never decided`);
  }
  return record;
}

test("every registered format has fixtures, and every fixture names a registered format", () => {
  const ids = FORMATS.map(f => f.id);
  assert.equal(new Set(ids).size, ids.length, "two formats share an id");
  for (const id of ids) assert.ok(FIXTURES[id], `format "${id}" has no fixtures in this contract test`);
  for (const id of Object.keys(FIXTURES)) assert.ok(ids.includes(id), `fixtures for unregistered format "${id}"`);
});

for (const format of FORMATS) {
  const { identity, documents } = FIXTURES[format.id] ?? { identity: [], documents: {} };

  test(`${format.id}: its own documents meet the contract`, () => {
    for (const [name, lines] of Object.entries(documents)) {
      const record = holds(format, lines, identity, `${format.id} / ${name}`);
      assert.ok(coursesIn(record) > 0, `${format.id} / ${name}: found no course in its own fixture`);
    }
  });

  test(`${format.id}: 400 mangled documents still meet the contract`, () => {
    let seed = 20261218;
    const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    const pick = (a) => a[Math.floor(rand() * a.length)];
    const noise = ["", " ", "Page 2 of 3", "-----", "Continued on next page", "\t\t", "(4.0 Hours)",
      "CS 9999 something odd", "ZZZZ 0000", "Fall 2031 (4.0 Hours)", "Completed Courses:", "Program:", "Student:"];
    const sources = Object.values(documents);
    for (let trial = 0; trial < 400; trial++) {
      let lines = [...pick(sources)];
      for (let k = 1 + Math.floor(rand() * 6); k > 0; k--) {
        const i = Math.floor(rand() * (lines.length + 1));
        const op = rand();
        if (op < 0.25 && lines.length) lines.splice(Math.min(i, lines.length - 1), 1);              // drop a line
        else if (op < 0.45 && lines.length) lines.splice(i, 0, lines[Math.min(i, lines.length - 1)]); // repeat one
        else if (op < 0.65 && lines.length > 1) {                                                     // swap two
          const j = Math.floor(rand() * lines.length), m = Math.min(i, lines.length - 1);
          [lines[m], lines[j]] = [lines[j], lines[m]];
        } else if (op < 0.85) lines.splice(i, 0, pick(noise));                                         // noise
        else if (lines.length) {                                                                       // cut a line short
          const m = Math.min(i, lines.length - 1);
          lines[m] = String(lines[m]).slice(0, Math.floor(rand() * String(lines[m]).length));
        }
      }
      // A line cut short can split a name into a fragment no rule can know is
      // a name; what must never survive is the WHOLE name or ID.
      holds(format, lines, identity, `${format.id} / trial ${trial}`);
    }
  });
}

test("readLines keeps the reading that finds the most courses, skips a format that throws, and finds nothing in nothing", () => {
  const [real] = FORMATS;
  const greedy = { id: "greedy", parse: (lines) => ({ ...real.parse(lines), takes: Array.from({ length: 500 }, () => ({})) }) };
  const broken = { id: "broken", parse: () => { throw new Error("boom"); } };
  const blind = { id: "blind", parse: () => ({ completed: [], terms: [], takes: [] }) };
  assert.equal(readLines(SAMPLE_PLAN_LINES, [blind, real]).format, real.id);
  assert.equal(readLines(SAMPLE_PLAN_LINES, [real, greedy]).format, "greedy", "more courses wins");
  assert.equal(readLines(SAMPLE_PLAN_LINES, [broken, real]).format, real.id, "a throwing format is passed over");
  assert.equal(readLines(SAMPLE_PLAN_LINES, [real, { ...real, id: "twin" }]).format, real.id, "a tie keeps the first");
  assert.equal(readLines(["Quarterly report", "Page 1 of 1"]), null);
  assert.equal(readLines(SAMPLE_PLAN_LINES, [broken, blind]), null);
});
