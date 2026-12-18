// ═══════════════════════════════════════════════════════════════════
// AUDIT FORMATS — every kind of document the importer can read.
//
// A format is a parser and nothing else: `parse(lines) → AuditRecord`. Text
// extraction (pdfText.js) comes before it and knows no format; mapping a
// record to a plan (auditToPlan.js) comes after it and knows no format. So a
// new source, another export of the same audit or another school's audit, is
// one new parser added to FORMATS, and nothing on either side of it changes.
//
// There is no `detect()`. Every format reads the document and the reading that
// finds the most courses wins: a heuristic guessing which format a document
// is would be a second parser written worse, and it fails silently, where a
// format that cannot read a document simply finds nothing in it.
//
// Every entry here must pass test/contract/audit-format.test.js, and
// that test fails for a format registered without fixtures, because the
// guarantees it holds (the student's name and ID never kept, no course line
// ever lost) are exactly the ones a new parser is likely to break.
// ═══════════════════════════════════════════════════════════════════

import { parseAuditText } from "./auditParse.js";

/**
 * What a line of the document became, for "Show the PDF as read". A format may
 * use any subset; the read view shows a kind it does not know as a problem.
 *   course    a course read and handed on (the mapper decides where it goes)
 *   repeat    the same take printed again (one take, counted once)
 *   title     the title line belonging to the course above it
 *   heading   a section or term heading
 *   header    a document header line (plan name, program, print date)
 *   withheld  a header naming the student; ONLY its label is kept
 *   skipped   an entry with hours but no course code ("NO AP CREDIT")
 *   unread    a line naming a course that could not be read
 *   hidden    anything else; it keeps NO text, since it may be the name
 */
export const LINE_KINDS = Object.freeze([
  "course", "repeat", "title", "heading", "header", "withheld", "skipped", "unread", "hidden",
]);

/**
 * @typedef {{id: string, parse: (lines: string[]) => import('./auditParse.js').AuditRecord}} AuditFormat
 * @type {readonly AuditFormat[]}
 */
export const FORMATS = Object.freeze([
  // Northeastern's degree audit: the plan export PDF and the audit page.
  Object.freeze({ id: "degree-audit", parse: parseAuditText }),
]);

/** How many courses a record found, on any of its three lists. */
export function coursesIn(record) {
  return (record?.completed?.length ?? 0) + (record?.takes?.length ?? 0)
    + (record?.terms ?? []).reduce((n, t) => n + (t?.courses?.length ?? 0), 0);
}

/**
 * Read lines with every format and keep the reading that found the most
 * courses; on a tie, the format listed first. A format that throws is passed
 * over rather than allowed to break the import (the contract test forbids
 * throwing, so this is a seatbelt, not a feature).
 *
 * @param {string[]} lines
 * @param {readonly AuditFormat[]} [formats]
 * @returns {{format: string, record: object, courses: number} | null}
 *   null when no format found a single course.
 */
export function readLines(lines, formats = FORMATS) {
  let best = null;
  for (const format of formats) {
    let record;
    try { record = format.parse(lines); } catch { continue; }
    const courses = coursesIn(record);
    if (courses > 0 && (!best || courses > best.courses)) best = { format: format.id, record, courses };
  }
  return best;
}
