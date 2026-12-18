// ═══════════════════════════════════════════════════════════════════
// DEGREE AUDIT IMPORT — the one door the UI uses.
//
//   bytes / pasted text ──pdfText──▶ lines ──a FORMAT──▶ record
//                                                  ──auditToPlan──▶ plan + report
//
// Each stage is pure and tested alone. A new kind of document is a new entry
// in formats.js; nothing either side of it changes. Design of record:
// docs/degree-audit-import-design.md.
// ═══════════════════════════════════════════════════════════════════

import { pdfTextLines, PdfTextError } from "./pdfText.js";
import { readLines } from "./formats.js";

export { pdfTextLines, PdfTextError } from "./pdfText.js";
export { parseAuditText, courseIdOf } from "./auditParse.js";
export { FORMATS, LINE_KINDS, coursesIn, readLines } from "./formats.js";
export { buildPlanFromAudit, matchProgram, splitProgramTitle, isGraduateDegree } from "./auditToPlan.js";
export { readViewRows } from "./readView.js";

/**
 * Read any mix of PDFs and pasted text into ONE record. Sources are
 * concatenated in the order given, so a plan export and the audit page
 * pasted beneath it read as one document — which is what lets the page fill
 * in the terms and grades the export leaves out.
 *
 * @param {{pdfs?: (Uint8Array|ArrayBuffer)[], texts?: string[], formats?: readonly object[]}} inputs
 *   `formats` defaults to every registered format (tests pass their own).
 * @returns {Promise<{ok: true, record: object, format: string, failures: {index: number, reason: string}[]}
 *                  | {ok: false, reason: string, failures: {index: number, reason: string}[]}>}
 */
export async function readAudit({ pdfs = [], texts = [], formats } = {}) {
  const lines = [];
  const failures = [];
  for (let i = 0; i < pdfs.length; i++) {
    try {
      lines.push(...(await pdfTextLines(pdfs[i])).lines);
    } catch (e) {
      failures.push({ index: i, reason: e instanceof PdfTextError ? e.reason : "unreadable" });
    }
  }
  for (const t of texts) if (t && t.trim()) lines.push(...t.split(/\r?\n/));
  if (!lines.length) return { ok: false, reason: failures[0]?.reason ?? "empty", failures };

  // A document no format finds one course in is not an audit we can read,
  // whatever else it contains. Saying so is better than an empty plan.
  const read = readLines(lines, formats);
  if (!read) return { ok: false, reason: "not-an-audit", failures };
  return { ok: true, record: read.record, format: read.format, failures };
}
