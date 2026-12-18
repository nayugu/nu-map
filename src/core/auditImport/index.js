// ═══════════════════════════════════════════════════════════════════
// DEGREE AUDIT IMPORT — the one door the UI uses.
//
//   bytes / pasted text ──pdfText──▶ lines ──auditParse──▶ record
//                                                     ──auditToPlan──▶ plan + report
//
// Each stage is pure and tested alone. Design of record:
// docs/degree-audit-import-design.md.
// ═══════════════════════════════════════════════════════════════════

import { pdfTextLines, PdfTextError } from "./pdfText.js";
import { parseAuditText } from "./auditParse.js";

export { pdfTextLines, PdfTextError } from "./pdfText.js";
export { parseAuditText, courseIdOf } from "./auditParse.js";
export { buildPlanFromAudit, matchProgram, splitProgramTitle, isGraduateDegree } from "./auditToPlan.js";
export { readViewRows } from "./readView.js";

/**
 * Read any mix of PDFs and pasted text into ONE record. Sources are
 * concatenated in the order given, so a plan export and the audit page
 * pasted beneath it read as one document — which is what lets the page fill
 * in the terms and grades the export leaves out.
 *
 * @param {{pdfs?: (Uint8Array|ArrayBuffer)[], texts?: string[]}} inputs
 * @returns {Promise<{ok: true, record: object, failures: {index: number, reason: string}[]}
 *                  | {ok: false, reason: string, failures: {index: number, reason: string}[]}>}
 */
export async function readAudit({ pdfs = [], texts = [] } = {}) {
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

  const record = parseAuditText(lines);
  const courses = record.completed.length + record.takes.length
    + record.terms.reduce((n, t) => n + t.courses.length, 0);
  // A document with not one course in it is not a degree audit we can read,
  // whatever else it contains. Saying so is better than an empty plan.
  if (!courses) return { ok: false, reason: "not-an-audit", failures };
  return { ok: true, record, failures };
}
