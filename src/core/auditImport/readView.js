// ═══════════════════════════════════════════════════════════════════
// "SHOW THE PDF AS READ" — the rows, as pure data (no React).
//
// The summary lists what was left out, but it can only list what the importer
// KNOWS it missed. This view is the evidence behind it: every line of the PDF,
// in order, with what became of it, so a student can check the import against
// the document itself. Three tones carry the whole meaning:
//
//   ok    went into the plan (the note says where)
//   left  a course line that did NOT make it in — highlighted
//   dim   deliberately not a course: a co-op, a repeat, a line with no code
//
// plus `heading` and `meta` for the document's own structure.
//
// Privacy holds by construction: the parser keeps no text for a line it could
// not classify and that names no course (`hidden`), so those appear only as a
// count — "3 lines with no course code" — and a withheld header keeps only its
// label. Nothing here can show a line the record does not already carry.
// ═══════════════════════════════════════════════════════════════════

/**
 * The PDF's own words, not its typography: list dashes, doubled spaces and a
 * heading's "(8.0 Hours)" are print artifacts and say nothing to check.
 */
export function tidy(text, { heading = false } = {}) {
  let s = String(text ?? "").replace(/^[\s\-–—•*]+/, "").replace(/\s+/g, " ").trim();
  if (heading) s = s.replace(/\s*\(\s*[\d.]+\s*Hours?\s*\)\s*$/i, "").replace(/\s*:\s*$/, "");
  return s;
}

/**
 * @param {object[]} lines  `buildPlanFromAudit(...).report.lines`
 * @returns {{rows: {tone: 'ok'|'left'|'dim'|'heading'|'meta', text: string|null,
 *                   code?: string, title?: string|null, raw?: boolean, indent: boolean,
 *                   note: null | {key: string, vars?: object} | {term: {season: string, year: number}}}[],
 *            left: number}}
 *
 * A course row carries the code and the title AS PRINTED (never the catalog's):
 * the view is evidence of what was read, so a misreading must stay visible
 * rather than be dressed up as our own course. A line we could NOT read keeps
 * its raw text (`raw`), because that is the only honest way to show it.
 */
export function readViewRows(lines) {
  const rows = [];
  let hidden = 0;
  let inSection = false;   // rows under a heading are indented beneath it
  const push = (row) => rows.push({ indent: inSection && row.tone !== "heading", ...row });
  const flush = () => {
    if (hidden) push({ tone: "dim", text: null, note: { key: hidden === 1 ? "auditImport.hidden.one" : "auditImport.hidden", vars: { n: hidden } } });
    hidden = 0;
  };
  const note = (key) => ({ key });

  for (const l of lines ?? []) {
    if (l.kind === "hidden") { hidden++; continue; }
    flush();
    switch (l.kind) {
      case "heading":  inSection = true; push({ tone: "heading", text: tidy(l.text, { heading: true }), note: null }); break;
      case "header":   push({ tone: "meta", text: tidy(l.text), note: null }); break;
      // Masked in place: "Student: ••••••" says the line was SEEN and hidden.
      // Always six dots, so not even the length of the name or ID shows.
      case "withheld": push({ tone: "meta", text: `${tidy(l.text)} ••••••`, note: note("auditImport.withheld") }); break;
      case "title":    push({ tone: "dim", text: tidy(l.text), note: null }); break;
      case "repeat":   push({ tone: "dim", text: tidy(l.text), note: note("auditImport.to.duplicate") }); break;
      // In a course list, with hours, but no code: usually "NO AP CREDIT (0.0
      // Hours)", but the same shape could carry real credit we cannot place,
      // so it is shown as a problem, never quietly dimmed.
      case "skipped":  push({ tone: "left", text: l.text, raw: true, note: note("auditImport.to.skipped") }); break;
      case "unread":   push({ tone: "left", text: l.text, raw: true, note: note("auditImport.to.unread") }); break;
      case "course":   push(courseRow(l)); break;
      // A kind this view has never heard of is shown, never dropped: the
      // whole point of the view is that every line is accounted for.
      default:         push({ tone: "left", text: l.text ?? null, raw: true, note: note("auditImport.to.unread") });
    }
  }
  flush();
  return { rows, left: rows.filter(r => r.tone === "left").length };
}

function courseRow(l) {
  const base = l.code ? { text: tidy(l.text), code: l.code, title: l.title ?? null } : { text: l.text, raw: true };
  switch (l.to) {
    case "term":      return { ...base, tone: "ok", note: { term: { season: l.season, year: l.year } } };
    case "incoming":  return { ...base, tone: "ok", note: { key: "claude.sem.incoming" } };
    case "coop":      return { ...base, tone: "dim", note: { key: "auditImport.to.coop" } };
    case "duplicate": return { ...base, tone: "dim", note: { key: "auditImport.to.duplicate" } };
    case "completed": return { ...base, tone: "dim", note: { key: "auditImport.to.completed" } };
    case "unknown":   return { ...base, tone: "left", note: { key: "auditImport.to.unknown" } };
    // "missing" (the mapper never decided) and anything unforeseen: left out.
    default:          return { ...base, tone: "left", note: { key: "auditImport.to.unread" } };
  }
}
