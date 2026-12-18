// ═══════════════════════════════════════════════════════════════════
// AUDIT IMPORT SHEET — review a degree audit plan before it becomes a plan.
//
// Every decision lives in src/core/auditImport (pure, tested); this sheet only
// draws the REPORT that core returns and feeds the student's answers back in.
// Nothing is written until Import: the PDF is read in this browser, the plan
// is created with `createPlan(…, seed)` like any other seeded plan, and the
// student's name and NUID never leave the parser.
//
// What the student is asked, and why each is a question rather than a default:
//   • entry term — the plan export does not print it, and it decides the
//     catalog edition every requirement is read from;
//   • an ambiguous program — two candidates is a question, never a pick;
//   • planned retakes of courses already taken — usually leftovers, sometimes
//     not, and only the student knows;
//   • a code the catalog lacks — its title may suggest a course, and only the
//     student can say it is that one.
// ═══════════════════════════════════════════════════════════════════

import { useEffect, useMemo, useState } from "react";
import { usePlanner } from "../context/PlannerContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { usePort } from "../context/InstitutionContext.jsx";
import { ICalendar } from "../ports/ICalendar.js";
import { IMajorRequirements } from "../ports/IMajorRequirements.js";
import { readAudit, buildPlanFromAudit } from "../core/auditImport/index.js";
import { cohortTermChoices, cohortTermKey } from "../core/semGrid.js";
import { cohortCatalogYear } from "../data/programPaths.js";
import YearStepper from "./YearStepper.jsx";

const ERR_KEY = {
  encrypted: "auditImport.err.encrypted",
  "not-an-audit": "auditImport.err.notAudit",
  empty: "auditImport.err.notAudit",
};

/** Report items grouped for display, in the order a student should read them. */
const GROUPS = [
  "unresolved", "unread-line", "past-planned", "already-taken", "no-term",
  "coop-assumed", "duplicate-planned", "before-entry", "outside-window",
  "title-differs", "summer-full", "unplaceable-term", "concentration-not-set",
  "extra-programs", "not-a-course",
];

const label9 = { fontSize: 9, fontWeight: 700, color: "var(--text-4)", letterSpacing: "0.05em", marginBottom: 5 };
const btn = (primary, disabled) => ({
  fontSize: 11, padding: "6px 12px", borderRadius: 6, fontWeight: primary ? 700 : 500,
  cursor: disabled ? "not-allowed" : "pointer", opacity: disabled ? 0.45 : 1,
  background: primary ? "var(--active-bg)" : "transparent",
  color: primary ? "var(--active)" : "var(--text-3)",
  border: `1px solid ${primary ? "var(--active)" : "var(--border-2)"}`,
});

/**
 * @param {{files: File[], onClose: () => void}} props  PDFs to read (may be
 *   empty: the sheet then starts on the paste box).
 */
export default function AuditImportSheet({ files, onClose }) {
  const { courseMap, createPlan } = usePlanner();
  const { t } = useLanguage();
  const calendar = usePort(ICalendar);
  const majorRequirements = usePort(IMajorRequirements);

  const [pdfs, setPdfs] = useState(null);            // Uint8Array[] once read
  const [pasted, setPasted] = useState("");
  const [pastedApplied, setPastedApplied] = useState("");
  const [read, setRead] = useState(null);            // readAudit() result
  const [name, setName] = useState(null);
  const [entry, setEntry] = useState(null);          // the student's own answer
  const [keepRepeats, setKeepRepeats] = useState(false);
  const [accept, setAccept] = useState({});
  const [programChoice, setProgramChoice] = useState({});

  useEffect(() => {
    let live = true;
    Promise.all((files ?? []).map(f => f.arrayBuffer().then(b => new Uint8Array(b))))
      .then(b => { if (live) setPdfs(b); })
      .catch(() => { if (live) setPdfs([]); });
    return () => { live = false; };
  }, [files]);

  useEffect(() => {
    if (!pdfs) return;
    let live = true;
    readAudit({ pdfs, texts: pastedApplied ? [pastedApplied] : [] }).then(r => { if (live) setRead(r); });
    return () => { live = false; };
  }, [pdfs, pastedApplied]);

  // The entry term decides the catalog edition, and the edition decides which
  // program paths exist — so the mapper runs once to learn the entry, then
  // again with that cohort's programs. Both runs are pure and cheap.
  const result = useMemo(() => {
    if (!read?.ok) return null;
    const options = { entry, keepPlannedRepeats: keepRepeats, accept, programChoice };
    const first = buildPlanFromAudit(read.record, { courseMap, calendar, options });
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
    return buildPlanFromAudit(read.record, { courseMap, calendar, programs, options });
  }, [read, entry, keepRepeats, accept, programChoice, courseMap, calendar, majorRequirements]);

  const report = result?.report;
  const groups = useMemo(() => {
    const by = new Map();
    for (const it of report?.items ?? []) {
      if (!by.has(it.kind)) by.set(it.kind, []);
      by.get(it.kind).push(it);
    }
    return GROUPS.filter(k => by.has(k)).map(k => [k, by.get(k)]);
  }, [report]);

  const choices = cohortTermChoices(calendar);
  const planName = name ?? result?.name ?? t("auditImport.defaultName");
  const incoming = t("claude.sem.incoming");
  const failed = read && !read.ok;
  const pdfFailed = read?.failures?.length > 0;

  const doImport = () => {
    if (!result) return;
    const { entSem, entYear, gradSem, gradYear, studentType, ...seed } = result.data;
    const id = createPlan(planName.trim() || t("auditImport.defaultName"),
      { entSem, entYear, gradSem, gradYear, studentType }, null, seed);
    if (id) onClose();
  };

  const codeList = (items) => (
    <div style={{ fontSize: 10, color: "var(--text-3)", marginTop: 3, lineHeight: 1.5 }}>
      {items.map((i, k) => (
        <div key={k}>
          <span style={{ fontWeight: 600 }}>{i.code ?? ""}</span>
          {i.title ? ` ${i.title}` : ""}{i.term ? ` · ${i.term}` : ""}
          {i.catalogTitle ? ` → ${i.catalogTitle}` : ""}{i.text ? ` ${i.text}` : ""}
        </div>
      ))}
    </div>
  );

  const renderGroup = ([kind, items]) => {
    const n = items.length;
    const box = (warn, body) => (
      <div key={kind} style={{
        fontSize: 11, padding: "7px 9px", borderRadius: 6, marginBottom: 6,
        background: warn ? "var(--warn-bg, rgba(251,191,36,0.10))" : "var(--bg-app)",
        border: `1px solid ${warn ? "var(--warn-border, rgba(251,191,36,0.45))" : "var(--border-2)"}`,
      }}>{body}</div>
    );
    switch (kind) {
      case "unresolved":
        return box(true, items.map((i, k) => (
          <div key={k} style={{ marginBottom: k < n - 1 ? 6 : 0 }}>
            {t("auditImport.issue.unresolved", { code: i.code, title: i.title ?? "" })}
            {i.suggestions?.length > 0 && (
              <select value={accept[i.code] ?? ""} onChange={e => setAccept(a => ({ ...a, [i.code]: e.target.value || undefined }))}
                style={{ display: "block", marginTop: 4, fontSize: 10, maxWidth: "100%" }}>
                <option value="">{t("auditImport.issue.leaveOut")}</option>
                {i.suggestions.map(s => <option key={s.id} value={s.id}>{s.id} {s.title}</option>)}
              </select>
            )}
          </div>
        )));
      case "unread-line":   return box(true, <>{t("auditImport.issue.unread", { n })}{codeList(items)}</>);
      case "past-planned":  return box(true, <>{t("auditImport.issue.pastPlanned", { n })}{codeList(items)}</>);
      case "already-taken": return box(true, <>
        {t("auditImport.issue.alreadyTaken", { n })}{codeList(items)}
        <label style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 5, fontSize: 10 }}>
          <input type="checkbox" checked={keepRepeats} onChange={e => setKeepRepeats(e.target.checked)} />
          {t("auditImport.issue.keepRepeats")}
        </label>
      </>);
      case "no-term":       return box(false, t("auditImport.issue.noTerm", { n, incoming }));
      case "coop-assumed":  return box(false, t("auditImport.issue.coop", { n }));
      case "duplicate-planned": return box(false, <>{t("auditImport.issue.duplicate")}{codeList(items)}</>);
      case "before-entry":
      case "outside-window": return box(true, <>{t("auditImport.issue.beforeEntry", { incoming })}{codeList(items)}</>);
      case "title-differs": return box(false, <>{t("auditImport.issue.titleDiffers")}{codeList(items)}</>);
      case "summer-full":   return box(false, t("auditImport.issue.summerFull"));
      case "unplaceable-term": return box(true, <>{t("auditImport.issue.unplaceable")}{codeList(items)}</>);
      case "concentration-not-set": return box(false, items.map((i, k) => <div key={k}>{t("auditImport.issue.concentration", { title: i.title })}</div>));
      case "extra-programs": return box(false, t("auditImport.issue.extraPrograms", { titles: items[0].titles.join(", ") }));
      case "not-a-course":  return box(false, <>{t("auditImport.issue.notCourse")}{codeList(items)}</>);
      default: return null;
    }
  };

  return (
    <div onClick={e => { e.stopPropagation(); onClose(); }} style={{
      position: "fixed", inset: 0, zIndex: 10100, background: "rgba(0,0,0,0.6)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 14,
    }}>
      <div onClick={e => e.stopPropagation()} role="dialog" aria-label={t("auditImport.title")} style={{
        background: "var(--bg-surface)", border: "1px solid var(--border-2)", borderRadius: 12,
        maxWidth: 460, width: "100%", maxHeight: "88vh", overflowY: "auto",
        padding: "16px 16px 14px", boxShadow: "var(--shadow-modal)",
        color: "var(--text-2)", fontFamily: "'Inter', system-ui, sans-serif",
      }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: "var(--text-1)", marginBottom: 4 }}>
          {t("auditImport.title")}
        </div>
        <div style={{ fontSize: 10, color: "var(--text-5)", marginBottom: 12 }}>{t("auditImport.privacy")}</div>

        {!read && <div style={{ fontSize: 11, color: "var(--text-4)" }}>{t("auditImport.reading")}</div>}

        {(failed || pdfFailed) && (
          <div style={{ fontSize: 11, marginBottom: 10, color: "var(--text-2)" }}>
            {t(ERR_KEY[read.reason] ?? ERR_KEY[read.failures?.[0]?.reason] ?? "auditImport.err.pdf")}
          </div>
        )}

        {report && (
          <>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-1)", marginBottom: 12 }}>
              {t("auditImport.summary", { placed: report.counts.placed, incoming: report.counts.incoming, incomingLabel: incoming, coops: report.counts.coops })}
              {report.counts.grades > 0 && ` · ${t("auditImport.summaryGrades", { n: report.counts.grades })}`}
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={label9}>{t("auditImport.name").toUpperCase()}</div>
              <input value={planName} onChange={e => setName(e.target.value)} style={{
                width: "100%", boxSizing: "border-box", fontSize: 12, padding: "6px 8px", borderRadius: 6,
                background: "var(--bg-app)", border: "1px solid var(--border-2)", color: "var(--text-1)",
                outline: "none", fontFamily: "inherit",
              }} />
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={label9}>{t("header.cohort.entry").toUpperCase()}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                {choices.entry.map(s => (
                  <button key={s} onClick={() => setEntry({ sem: s, year: report.entry.year })} style={{
                    flex: 1, fontSize: 9, padding: "4px 0", borderRadius: 4, cursor: "pointer",
                    background: report.entry.sem === s ? "var(--active-bg)" : "transparent",
                    border: `1px solid ${report.entry.sem === s ? "var(--active)" : "var(--border-2)"}`,
                    color: report.entry.sem === s ? "var(--active)" : "var(--text-4)",
                    fontWeight: report.entry.sem === s ? 700 : 400,
                  }}>{t(cohortTermKey(s, calendar))}</button>
                ))}
                <YearStepper year={report.entry.year}
                  canInc={report.entry.year < new Date().getFullYear() + 1}
                  onDec={() => setEntry({ sem: report.entry.sem, year: report.entry.year - 1 })}
                  onInc={() => setEntry({ sem: report.entry.sem, year: report.entry.year + 1 })} />
              </div>
              {report.entry.source === "guess" && (
                <div style={{ fontSize: 10, color: "var(--warn-text, #b45309)", marginTop: 5 }}>{t("auditImport.entryGuess")}</div>
              )}
            </div>

            {report.programs.length > 0 && (
              <div style={{ marginBottom: 12 }}>
                <div style={label9}>{t("auditImport.programs").toUpperCase()}</div>
                {report.programs.map(p => (
                  <div key={p.kind + p.raw} style={{ fontSize: 11, marginBottom: 6 }}>
                    <div style={{ color: "var(--text-4)", fontSize: 10 }}>{p.raw}</div>
                    {p.candidates.length > 1 || programChoice[p.raw] !== undefined ? (
                      <select value={p.match?.path ?? ""} onChange={e => setProgramChoice(c => ({ ...c, [p.raw]: e.target.value }))}
                        style={{ fontSize: 11, maxWidth: "100%" }}>
                        <option value="">{t("auditImport.programSkip")}</option>
                        {p.candidates.map(c => <option key={c.path} value={c.path}>{c.name}</option>)}
                      </select>
                    ) : p.match ? (
                      <div style={{ fontWeight: 600, color: "var(--text-1)" }}>→ {p.match.name}</div>
                    ) : (
                      <div style={{ color: "var(--warn-text, #b45309)" }}>{t("auditImport.programNone")}</div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {groups.map(renderGroup)}
          </>
        )}

        {read && (
          <div style={{ marginTop: 10 }}>
            <div style={label9}>{t(failed ? "auditImport.paste.titleFallback" : "auditImport.paste.title").toUpperCase()}</div>
            <div style={{ fontSize: 10, color: "var(--text-4)", marginBottom: 5 }}>
              {t(failed ? "auditImport.paste.fallback" : "auditImport.paste.help")}
            </div>
            <textarea value={pasted} onChange={e => setPasted(e.target.value)} rows={3} style={{
              width: "100%", boxSizing: "border-box", fontSize: 10, padding: 6, borderRadius: 6,
              background: "var(--bg-app)", border: "1px solid var(--border-2)", color: "var(--text-1)",
              fontFamily: "ui-monospace, monospace", resize: "vertical",
            }} />
            {pasted.trim() && pasted !== pastedApplied && (
              <button onClick={() => setPastedApplied(pasted)} style={{ ...btn(false, false), marginTop: 4 }}>
                {t("auditImport.paste.apply")}
              </button>
            )}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
          <button onClick={onClose} style={btn(false, false)}>{t("auditImport.cancel")}</button>
          <button onClick={doImport} disabled={!result} style={btn(true, !result)}>{t("auditImport.import")}</button>
        </div>
      </div>
    </div>
  );
}
