// ═══════════════════════════════════════════════════════════════════
// DEGREE AUDIT IMPORT — the UI half, shared by the two places that take one:
// the New Plan modal (from Input/Output or the Plan Library) and first-run
// setup. Neither asks anything of its own: the audit PREFILLS the cohort and
// programs those screens already ask for, and the courses ride along.
//
// The decisions live in src/core/auditImport (pure, tested). This file only
// reads files, picks the program list for the cohort's catalog edition, and
// draws the one summary both screens show.
// ═══════════════════════════════════════════════════════════════════

import { useMemo, useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { usePlanner } from "../context/PlannerContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { usePort } from "../context/InstitutionContext.jsx";
import { ICalendar } from "../ports/ICalendar.js";
import { IMajorRequirements } from "../ports/IMajorRequirements.js";
import { readAudit, buildPlanFromAudit, readViewRows } from "../core/auditImport/index.js";
import { cohortCatalogYear } from "../data/programPaths.js";
import { semName } from "../core/semGrid.js";
import { SEM_NAME_KEY } from "./SemLabel.jsx";

/** True for a file the importer should take rather than the library importer. */
export const isAuditPdf = (f) => /\.pdf$/i.test(f?.name ?? "") || f?.type === "application/pdf";

/**
 * Read PDFs into one audit record.
 * @returns {Promise<{ok: true, record: object} | {ok: false, errorKey: string}>}
 */
export async function readAuditFiles(files) {
  try {
    const pdfs = await Promise.all([...files].map(f => f.arrayBuffer().then(b => new Uint8Array(b))));
    const res = await readAudit({ pdfs });
    if (res.ok) return { ok: true, record: res.record };
    const reason = res.reason;
    return {
      ok: false,
      errorKey: reason === "encrypted" ? "auditImport.err.encrypted"
        : reason === "not-an-audit" ? "auditImport.err.notAudit"
        : "auditImport.err.pdf",
    };
  } catch {
    return { ok: false, errorKey: "auditImport.err.pdf" };
  }
}

/**
 * The plan an audit makes for a cohort. Program paths carry their catalog
 * edition, so the list is the COHORT's edition, never the newest — which is
 * why the entry term is settled first (the student's, else the audit's own).
 *
 * @param {object|null} record
 * @param {{entry?: {sem, year}|null, grad?: {sem, year}|null}} [cohort]
 */
export function useAuditPlan(record, { entry = null, grad = null } = {}) {
  const { courseMap } = usePlanner();
  const calendar = usePort(ICalendar);
  const majorRequirements = usePort(IMajorRequirements);
  return useMemo(() => {
    if (!record) return null;
    const first = buildPlanFromAudit(record, { courseMap, calendar, entry, grad });
    const e = first.report.entry;
    const cohortYear = cohortCatalogYear(e.sem, e.year);
    const asOption = (kind, studentType) => (o) => ({
      name: o.location ? `${o.label} (${o.location})` : o.label, path: o.path, kind, studentType,
    });
    const programs = [
      ...(majorRequirements.getMajorOptions?.(cohortYear) ?? []).map(asOption("major", "undergrad")),
      ...(majorRequirements.getGradMajorOptions?.(cohortYear) ?? []).map(asOption("major", "graduate")),
      ...(majorRequirements.getMinorOptions?.(cohortYear) ?? []).map(asOption("minor", "undergrad")),
    ];
    return buildPlanFromAudit(record, { courseMap, calendar, programs, entry, grad });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [record, entry?.sem, entry?.year, grad?.sem, grad?.year, courseMap, calendar, majorRequirements]);
}

// Course codes and raw PDF text. Loaded from Google Fonts beside Inter (index.html);
// the file is fetched only once something on the page draws in it.
const MONO = "'JetBrains Mono', ui-monospace, monospace";

const linkBtn = (size) => ({
  background: "none", border: "none", padding: 0, cursor: "pointer",
  color: "var(--text-4)", fontSize: size, textDecoration: "underline",
});

/**
 * What the import will bring in, in three layers: a course count; every line
 * left out, in full, with a count and a Copy button (the list has to outlive
 * this dialog, because adding those courses by hand happens after it closes);
 * and, on request, the whole PDF as read.
 */
export function AuditImportSummary({ result, showPrograms = false, onRemove = null, size = 11 }) {
  const { t } = useLanguage();
  const [viewing, setViewing] = useState(false);
  const [copied, setCopied] = useState(false);
  if (!result) return null;
  const { courses, unknownCodes, alreadyCompleted, unread, noCode, programs } = result.report;
  // Each with WHY, in the read view's own words, because the fix differs: a
  // code we do not know (a typo, or a course older than our catalog) versus a
  // line we could not read at all.
  const missing = [
    ...unknownCodes.map(text => ({ text, why: "auditImport.to.unknown" })),
    ...unread.map(text => ({ text, why: "auditImport.to.unread" })),
    ...(noCode ?? []).map(text => ({ text, why: "auditImport.to.skipped" })),
  ];
  const matched = programs.filter(p => p.match).map(p => p.match.name);
  const copy = () => {
    navigator.clipboard?.writeText(missing.map(m => m.text).join("\n"))
      .then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })
      .catch(() => {});
  };
  // Grouped by SPACE, not by boxes: tight inside a group, a clear gap between
  // groups, one hairline above the footer. Every block used to carry the same
  // weight and spacing, so five stacked lines read as one wall.
  const group = { marginTop: 12 };
  // No "add it by hand" hints: the headline says what happened and the
  // remedy is obvious, so the hints only repeated it.
  return (
    <div style={{
      fontSize: size, lineHeight: 1.45, padding: "9px 12px", borderRadius: 7,
      border: "1px solid var(--border-2)", background: "var(--bg-surface-2)", color: "var(--text-2)",
    }}>
      <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
        <span style={{ flex: 1, fontWeight: 600, color: "var(--text-1)" }}>
          {t(courses === 1 ? "auditImport.courses.one" : "auditImport.courses", { n: courses })}
        </span>
        {onRemove && (
          <button onClick={onRemove} style={{ ...linkBtn(size), whiteSpace: "nowrap" }}>{t("auditImport.remove")}</button>
        )}
      </div>
      {showPrograms && matched.length > 0 && (
        <div style={{ color: "var(--text-3)", marginTop: 3 }}>
          {t("auditImport.programs", { names: matched.join(", ") })}
        </div>
      )}
      {missing.length > 0 && (
        <div style={group}>
          {/* A short headline that fits on one line beside Copy list: as a
              sentence with its instruction it wrapped around the button. */}
          <div style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
            <span style={{ flex: 1, fontWeight: 600, color: "var(--warn-text, #b45309)" }}>
              {t(missing.length === 1 ? "auditImport.unknown.one" : "auditImport.unknown", { n: missing.length })}
            </span>
            <button onClick={copy} title={t("auditImport.copyTip")} style={{ ...linkBtn(size), whiteSpace: "nowrap" }}>{t(copied ? "auditImport.copied" : "auditImport.copy")}</button>
          </div>
          {/* One per line, and capped at about six lines: the panel this sits in
              is narrow, and a long list must scroll inside it rather than push
              the Create button off the screen. Drawn as the read view's
              problem band (amber, left stripe), so a problem looks the same
              wherever it appears. */}
          <div role="list" tabIndex={0} style={{
            fontFamily: MONO, color: "var(--text-1)", marginTop: 5,
            maxHeight: "9em", overflowY: "auto", overscrollBehavior: "contain",
            padding: "4px 8px 4px 11px", borderRadius: "0 5px 5px 0",
            background: TONE.left.background, boxShadow: TONE.left.boxShadow,
          }}>
            {missing.map((m, i) => (
              <div key={i} role="listitem" style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
                {/* One line per row, cut with "…" and whole on hover: wrapped,
                    a long line looked like two entries. Nothing is lost by it:
                    the code leads the line, Copy list copies it whole, and the
                    read view shows it whole. "…" rather than a fade, because a
                    fade can pass for the text really ending there. */}
                <span title={m.text} style={{ flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{m.text}</span>
                <span style={{ flexShrink: 0, fontFamily: "'Inter', system-ui, sans-serif", fontSize: "0.85em", color: "var(--text-3)" }}>{t(m.why)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* Planned again after they were completed. Not a problem, a decision we
          made for the student, so it is stated plainly rather than in amber;
          but stated, because a real retake looks the same in the PDF. */}
      {/* Same order as the problem group (headline, then list) so the two
          read as one design, but with no band and no amber: this is a decision
          we made for the student, not a problem. Codes are short, so they FLOW
          rather than stack one per row, and the list scrolls past about four
          lines, so thirty of them cannot push Create away. */}
      {alreadyCompleted?.length > 0 && (
        <div style={group}>
          <div style={{ fontWeight: 600, color: "var(--text-2)" }}>
            {t(alreadyCompleted.length === 1 ? "auditImport.alreadyDone.one" : "auditImport.alreadyDone", { n: alreadyCompleted.length })}
          </div>
          <div role="list" tabIndex={0} style={{
            display: "flex", flexWrap: "wrap", columnGap: "2ch", rowGap: 0,
            fontFamily: MONO, color: "var(--text-2)", marginTop: 4,
            maxHeight: "5.8em", overflowY: "auto", overscrollBehavior: "contain",
          }}>
            {alreadyCompleted.map(code => (
              <span key={code} role="listitem" style={{ whiteSpace: "nowrap" }}>{code}</span>
            ))}
          </div>
        </div>
      )}
      <div style={{ marginTop: 10, paddingTop: 7, borderTop: "1px solid var(--border-2)" }}>
        <button onClick={() => setViewing(true)} style={linkBtn(size)}>{t("auditImport.showRead")}</button>
      </div>
      {viewing && <AuditReadView result={result} onClose={() => setViewing(false)} />}
    </div>
  );
}

// A course line deliberately left out of the plan (not a failure to read it).
const skipped = (r) => r.tone === "dim" && !!r.code;

const TONE = {
  ok:      { color: "var(--text-1)" },
  left:    { color: "var(--text-1)", background: "var(--warn-bg, rgba(251,191,36,0.16))", boxShadow: "inset 3px 0 0 var(--warn-text, #b45309)" },
  dim:     { color: "var(--text-4)" },
  heading: { color: "var(--text-1)", fontWeight: 600, marginTop: 12, paddingBottom: 3, borderBottom: "1px solid var(--border-2)" },
  meta:    { color: "var(--text-3)" },
};

/**
 * Every line of the PDF and what became of it. Opened from the summary; never
 * a required step. Rows come from `readViewRows` (pure, tested); this only
 * draws them. Rendered into <body> so it sits above whichever modal opened it.
 */
export function AuditReadView({ result, onClose }) {
  const { t } = useLanguage();
  const closeRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const { rows, left } = useMemo(() => readViewRows(result.report.lines), [result]);
  // Escape closes THIS view only: caught first (capture, on window) and
  // stopped, so the modal underneath does not close with it.
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation(); e.preventDefault();
      onCloseRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);
  const noteText = (n) => {
    if (!n) return null;
    if (n.term) return semName(t, SEM_NAME_KEY[n.term.season], n.term.year, `${n.term.season} ${n.term.year}`);
    return t(n.key, n.vars);
  };
  return createPortal(
    <div onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }} style={{
      position: "fixed", inset: 0, zIndex: 10100, background: "rgba(0,0,0,0.45)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 16,
    }}>
      {/* Portalled into <body>, OUTSIDE the app root that sets Inter, so the
          font must be stated here or the browser default (Times) shows. */}
      <div role="dialog" aria-modal="true" aria-label={t("auditImport.readTitle")} style={{
        fontFamily: "'Inter', system-ui, sans-serif",
        width: "min(640px, 100%)", maxHeight: "min(86vh, 900px)", display: "flex", flexDirection: "column",
        background: "var(--bg-surface)", border: "1px solid var(--border-2)", borderRadius: 12,
        boxShadow: "0 18px 48px rgba(0,0,0,0.35)", overflow: "hidden",
      }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 10, padding: "14px 16px 10px" }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text-1)" }}>{t("auditImport.readTitle")}</div>
            <div style={{ fontSize: 12, color: "var(--text-3)", marginTop: 3 }}>
              {left ? t(left === 1 ? "auditImport.readHelpLeft.one" : "auditImport.readHelpLeft", { n: left }) : t("auditImport.readHelp")}
            </div>
          </div>
          <button ref={closeRef} onClick={onClose} style={{
            fontSize: 13, padding: "5px 12px", borderRadius: 7, cursor: "pointer",
            background: "transparent", border: "1px solid var(--border-2)", color: "var(--text-2)",
          }}>{t("folders.close")}</button>
        </div>
        <div role="list" tabIndex={0} style={{
          overflowY: "auto", overscrollBehavior: "contain", padding: "2px 14px 14px",
          borderTop: "1px solid var(--border-2)", fontFamily: MONO, fontSize: 12, lineHeight: 1.5,
        }}>
          {rows.map((r, i) => (
            <div key={i} role="listitem" data-tone={r.tone} style={{
              display: "flex", gap: 12, alignItems: "baseline", borderRadius: 4,
              padding: "3px 6px", paddingInlineStart: r.indent ? 18 : 6, ...TONE[r.tone],
            }}>
              {/* Every row is ONE line, cut with "…" and whole on hover.
                  Wrapped, a phone showed each course (and each unread line)
                  as two or three lines and the list stopped scanning as a
                  list. A course's code always shows whole, since it leads the
                  line; an unread line's full text is also what Copy list
                  copies, so nothing becomes unreachable. */}
              <span title={r.code ? `${r.code} ${r.title ?? ""}`.trim() : (r.text ?? undefined)} style={{
                flex: 1, minWidth: 0, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
                fontStyle: !r.code && r.text == null ? "italic" : undefined,
              }}>
                {r.code ? (
                  // The code and the title AS PRINTED: evidence of what was
                  // read, so an abbreviated or wrong title stays visible.
                  // A course deliberately NOT added (co-op, already completed,
                  // printed twice) is struck through and loses its weight: a
                  // difference of SHAPE, which reads without a legend and
                  // without colour, where grey-on-grey was too faint to see.
                  // Amber stays reserved for what went wrong.
                  <span style={skipped(r) ? { textDecoration: "line-through", opacity: 0.75 } : undefined}>
                    {/* Monospace, so codes line up in a column whatever their width. */}
                    <span style={{ fontWeight: skipped(r) ? 400 : 600, display: "inline-block", minWidth: "10ch", marginInlineEnd: 8, textIndent: 0 }}>{r.code}</span>
                    <span style={{ color: r.tone === "dim" ? undefined : "var(--text-2)" }}>{r.title}</span>
                  </span>
                ) : r.raw ? (
                  <span>{r.text}</span>
                ) : (r.text ?? noteText(r.note))}
              </span>
              {r.text != null && r.note && (
                <span style={{
                  // Sized to its own text, in the UI font (narrower than mono),
                  // so the title gets the room a fixed 18ch column used to take.
                  flexShrink: 0, fontSize: 11, textAlign: "end", whiteSpace: "nowrap",
                  fontFamily: "'Inter', system-ui, sans-serif",
                  // The reason a course was skipped stays legible beside its struck line.
                  color: r.tone === "left" ? "var(--warn-text, #b45309)" : skipped(r) ? "var(--text-3)" : "var(--text-4)",
                  fontWeight: r.tone === "left" ? 600 : 400,
                }}>{noteText(r.note)}</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
