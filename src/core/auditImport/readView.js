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
 * @param {object[]} lines  `buildPlanFromAudit(...).report.lines`
 * @returns {{rows: {tone: 'ok'|'left'|'dim'|'heading'|'meta', text: string|null,
 *                   note: null | {key: string, vars?: object} | {term: {season: string, year: number}}}[],
 *            left: number}}
 */
export function readViewRows(lines) {
  const rows = [];
  let hidden = 0;
  const flush = () => {
    if (hidden) rows.push({ tone: "dim", text: null, note: { key: "auditImport.hidden", vars: { n: hidden } } });
    hidden = 0;
  };
  const note = (key) => ({ key });

  for (const l of lines ?? []) {
    if (l.kind === "hidden") { hidden++; continue; }
    flush();
    switch (l.kind) {
      case "heading":  rows.push({ tone: "heading", text: l.text, note: null }); break;
      case "header":   rows.push({ tone: "meta", text: l.text, note: null }); break;
      case "withheld": rows.push({ tone: "meta", text: l.text, note: note("auditImport.withheld") }); break;
      case "title":    rows.push({ tone: "dim", text: l.text, note: null }); break;
      case "repeat":   rows.push({ tone: "dim", text: l.text, note: note("auditImport.to.duplicate") }); break;
      case "skipped":  rows.push({ tone: "dim", text: l.text, note: note("auditImport.to.skipped") }); break;
      case "unread":   rows.push({ tone: "left", text: l.text, note: note("auditImport.to.unread") }); break;
      case "course":   rows.push(courseRow(l)); break;
      // A kind this view has never heard of is shown, never dropped: the
      // whole point of the view is that every line is accounted for.
      default:         rows.push({ tone: "left", text: l.text ?? null, note: note("auditImport.to.unread") });
    }
  }
  flush();
  return { rows, left: rows.filter(r => r.tone === "left").length };
}

function courseRow(l) {
  switch (l.to) {
    case "term":      return { tone: "ok", text: l.text, note: { term: { season: l.season, year: l.year } } };
    case "incoming":  return { tone: "ok", text: l.text, note: { key: "claude.sem.incoming" } };
    case "coop":      return { tone: "dim", text: l.text, note: { key: "auditImport.to.coop" } };
    case "duplicate": return { tone: "dim", text: l.text, note: { key: "auditImport.to.duplicate" } };
    case "unknown":   return { tone: "left", text: l.text, note: { key: "auditImport.to.unknown" } };
    // "missing" (the mapper never decided) and anything unforeseen: left out.
    default:          return { tone: "left", text: l.text, note: { key: "auditImport.to.unread" } };
  }
}
