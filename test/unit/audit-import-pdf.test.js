// UNIT · reading text out of a degree-audit PDF (src/core/auditImport/pdfText.js).
//
// The reader is small on purpose (no pdf.js), so the shapes it claims to read
// are each pinned here against a synthetic PDF of that shape — never against a
// real audit, which carries a student's name and NUID and is never committed.
//
//   iText      what NEU's uAchieve planner prints (the shape we measured)
//   browser    "Save as PDF" of the audit page: object streams, Type0 fonts
//              that only a ToUnicode CMap decodes, one word per run
//
// And every way it can fail must fail with a NAMED reason, because the UI's
// fallback (paste the text) is offered on that reason. An empty result would
// read as "this plan had no courses".

import { test } from "node:test";
import assert from "node:assert/strict";
import { pdfTextLines, PdfTextError } from "../../src/core/auditImport/pdfText.js";
import { itextPdf, chromePdf, SAMPLE_PLAN_LINES } from "../helpers/syntheticPdf.js";

const norm = (s) => s.replace(/\s+/g, " ").trim();
const expected = SAMPLE_PLAN_LINES.map(norm).filter(Boolean);
const read = async (pdf) => (await pdfTextLines(pdf)).lines.map(norm).filter(Boolean);

test("iText shape: every line, in order, bullets joined to their text", async () => {
  assert.deepEqual(await read(itextPdf(SAMPLE_PLAN_LINES)), expected);
});

test("iText shape across pages: the PAGE TREE orders pages, not file order", async () => {
  // Pages written into the file last-first: only the /Kids order can recover
  // the sequence, and a reader that walked objects would put page 3 first.
  const pdf = itextPdf(SAMPLE_PLAN_LINES, { perPage: 7, reversePages: true });
  const r = await pdfTextLines(pdf);
  assert.equal(r.pages.length, Math.ceil(SAMPLE_PLAN_LINES.length / 7));
  assert.deepEqual(r.lines.map(norm).filter(Boolean), expected);
});

test("iText shape: the producer is reported (it is how a new generator would be noticed)", async () => {
  const r = await pdfTextLines(itextPdf(SAMPLE_PLAN_LINES));
  assert.match(r.producer, /iText/);
});

test("browser shape: object streams + Type0/ToUnicode + word runs read back exactly", async () => {
  assert.deepEqual(await read(chromePdf(SAMPLE_PLAN_LINES, { perPage: 9 })), expected);
});

test("browser shape: glyph codes are NOT text — a reader that ignored the CMap would fail", async () => {
  // The synthetic glyph ids start at U+0100 and step by 3, so decoding them as
  // if they were characters cannot produce a single course code.
  const pdf = chromePdf(SAMPLE_PLAN_LINES);
  const raw = Buffer.from(pdf).toString("latin1");
  assert.ok(!raw.includes("Discrete Structures"));
  assert.ok((await read(pdf)).includes("- CS 1800 (4.0 Hours) Discrete Structures"));
});

test("a TJ kerning gap of a quarter em is a word break; text order survives", async () => {
  const lines = await read(chromePdf(["- CS 2800 (4.0 Hours) Logic and Computation"]));
  assert.deepEqual(lines, ["- CS 2800 (4.0 Hours) Logic and Computation"]);
});

test("a font that states NO widths: spacing degrades, but every code and term reaches the record", async () => {
  // The reader then has to guess where each word ends, and it guesses wrong
  // ("(4.0Hours)", "Calculus 1for"). That is the case the parser's tolerance
  // of lost spaces exists for — pinned end to end, not just in each half.
  const { parseAuditText } = await import("../../src/core/auditImport/auditParse.js");
  const lines = (await pdfTextLines(chromePdf(SAMPLE_PLAN_LINES, { withWidths: false }))).lines;
  assert.notDeepEqual(lines.map(norm).filter(Boolean), expected, "the degraded case must actually be degraded");
  const codes = (r) => [...r.completed, ...r.terms.flatMap(t => t.courses)].map(c => `${c.code.subject}${c.code.number}`);
  const terms = (r) => r.terms.map(t => `${t.season}${t.year}`);
  const good = parseAuditText(SAMPLE_PLAN_LINES), got = parseAuditText(lines);
  assert.deepEqual(codes(got), codes(good));
  assert.deepEqual(terms(got), terms(good));
});

test("failures are named: not a PDF", async () => {
  await assert.rejects(pdfTextLines(new TextEncoder().encode("hello")), (e) => e instanceof PdfTextError && e.reason === "not-pdf");
});

test("failures are named: encrypted", async () => {
  await assert.rejects(pdfTextLines(itextPdf(SAMPLE_PLAN_LINES, { encrypt: true })), (e) => e.reason === "encrypted");
});

test("failures are named: a stream filter we do not implement", async () => {
  await assert.rejects(pdfTextLines(itextPdf(SAMPLE_PLAN_LINES, { filter: "LZWDecode" })), (e) => e.reason === "unsupported-filter");
});

test("failures are named: a composite font with no ToUnicode is undecodable, not empty", async () => {
  await assert.rejects(pdfTextLines(chromePdf(SAMPLE_PLAN_LINES, { withToUnicode: false })), (e) => e.reason === "undecodable");
});

test("failures are named: a truncated file never yields a silent empty plan", async () => {
  const pdf = itextPdf(SAMPLE_PLAN_LINES);
  for (const cut of [20, 200, Math.floor(pdf.length / 2)]) {
    let lines = null;
    try { lines = (await pdfTextLines(pdf.subarray(0, cut))).lines; } catch (e) {
      assert.ok(e instanceof PdfTextError, `cut ${cut}: ${e}`);
      continue;
    }
    // Reading what survived is fine; claiming success with nothing is not.
    assert.ok(lines.some(l => l.trim()), `cut ${cut} returned no text without an error`);
  }
});

test("hostile: random byte corruption never throws anything but a PdfTextError", async () => {
  const pdf = itextPdf(SAMPLE_PLAN_LINES);
  let seed = 7;
  const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let trial = 0; trial < 60; trial++) {
    const bad = new Uint8Array(pdf);
    for (let k = 0; k < 1 + Math.floor(rand() * 20); k++) bad[Math.floor(rand() * bad.length)] = Math.floor(rand() * 256);
    try { await pdfTextLines(bad); } catch (e) { assert.ok(e instanceof PdfTextError, `trial ${trial}: ${e?.stack ?? e}`); }
  }
});
