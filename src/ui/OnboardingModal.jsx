// ═══════════════════════════════════════════════════════════════════
// ONBOARDING MODAL  (first-run setup — flows straight into the tour)
//
// Two short steps, then it hands off to the feature tour:
//   1) cohort   — student type + entry/graduation terms
//   2) program  — major(s) + minor(s)
//
// Finishing OR skipping commits the setup via finishOnboarding() (which then
// auto-opens the tour), so there's no separate "start / example plan" choice —
// the user always lands in the video walkthrough next. Typography matches the
// tour (InterTight, larger sizes) so the whole flow reads as one piece.
// ═══════════════════════════════════════════════════════════════════
import { useState, useEffect, useMemo, useRef } from "react";
import { usePlanner }         from "../context/PlannerContext.jsx";
import { usePort }            from "../context/InstitutionContext.jsx";
import { IInstitution }       from "../ports/IInstitution.js";
import { IMajorRequirements } from "../ports/IMajorRequirements.js";
import { useLanguage }        from "../context/LanguageContext.jsx";
import { SearchCombo }        from "./GradPanel.jsx";
import YearStepper            from "./YearStepper.jsx";
import { NUM_YEARS }          from "../core/constants.js";
import { cohortCatalogYear } from "../data/programPaths.js";
import { sampleplanOffer, variantsFor, describeTemplate } from "../core/planTemplate.js";
import { readAuditFiles, useAuditPlan, AuditImportSummary } from "./AuditImport.jsx";

const MAX_GRAD_YEAR = 2040;
const GRAD_YEARS    = 2;
const STEPS = 2;

export default function OnboardingModal() {
  const {
    planEntSem, planEntYear, planGradSem, planGradYear, semOrd,
    cohortChoices, cohortTermKey, cohortDuration,
    studentType: savedStudentType,
    major: savedMajor, major2: savedMajor2, minor1: savedMinor1, minor2: savedMinor2,
    showCohortSetup, finishOnboarding,
    SEMESTERS, courseMap, isPhone,
  } = usePlanner();
  const institution       = usePort(IInstitution);
  const majorRequirements = usePort(IMajorRequirements);
  const { t } = useLanguage();

  const [step, setStep] = useState(0);

  // Local working copy — nothing is committed until finish/skip.
  const [studentType, setStudentType] = useState(savedStudentType || "undergrad");
  const [entSem,   setEntSem]   = useState(planEntSem);
  const [entYear,  setEntYear]  = useState(planEntYear);
  const [gradSem,  setGradSem]  = useState(planGradSem);
  const [gradYear, setGradYear] = useState(planGradYear);
  const [major,    setMajor]    = useState(savedMajor  || "");
  const [major2,   setMajor2]   = useState(savedMajor2 || "");
  const [minor1,   setMinor1]   = useState(savedMinor1 || "");
  const [minor2,   setMinor2]   = useState(savedMinor2 || "");
  const [showMajor2, setShowMajor2] = useState(!!savedMajor2);

  const isGrad     = studentType === "graduate";
  const maxEntYear = new Date().getFullYear() + 1;

  // ── A degree audit PDF, if the student brings one ───────────────
  // It PREFILLS the questions this setup already asks (student type, cohort,
  // programs) and its courses fill the plan on Finish. Nothing new is asked.
  const [auditRecord, setAuditRecord] = useState(null);
  const [auditError,  setAuditError]  = useState(null);
  const auditFileRef = useRef(null);
  const auditAsRead = useAuditPlan(auditRecord);
  const auditPlan   = useAuditPlan(auditRecord, {
    entry: { sem: entSem, year: entYear }, grad: { sem: gradSem, year: gradYear },
  });
  useEffect(() => {
    if (!auditAsRead) return;
    const d = auditAsRead.data;
    setStudentType(auditAsRead.studentType);
    setEntSem(d.entSem); setEntYear(d.entYear);
    setGradSem(d.gradSem); setGradYear(d.gradYear);
    setMajor(d.major); setMajor2(d.major2); setShowMajor2(!!d.major2);
    setMinor1(d.minor1); setMinor2(d.minor2);
  }, [auditAsRead]);
  const pickAudit = async (e) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = "";
    if (!files.length) return;
    const res = await readAuditFiles(files);
    if (res.ok) { setAuditError(null); setAuditRecord(res.record); }
    else setAuditError(res.errorKey);
  };

  const majorGroups = useMemo(
    () => isGrad ? majorRequirements.getGradMajorOptionGroups(cohortCatalogYear(entSem, entYear))
                 : majorRequirements.getMajorOptionGroups(cohortCatalogYear(entSem, entYear)),
    [majorRequirements, isGrad, entSem, entYear]
  );
  const minorGroups = useMemo(() => majorRequirements.getMinorOptionGroups(cohortCatalogYear(entSem, entYear)), [majorRequirements, entSem, entYear]);

  // Cohort arithmetic. Computed ABOVE the hooks that read it and above the
  // early return: a hook referencing a `const` declared further down throws
  // "Cannot access before initialization" on every render, which took the whole
  // modal out. Pure derivations of state, so there is nothing to gain by
  // deferring them.
  const entOrd  = semOrd(entSem,  entYear);
  const gradOrd = semOrd(gradSem, gradYear);
  const cohortValid = gradOrd > entOrd;
  // A summer finish leaves the year count alone, so sample-plan variants
  // below still match on it.
  const duration    = cohortDuration(entSem, entYear, gradSem, gradYear);
  const durationYrs = duration.years;

  // ── The department's sample plan ────────────────────────────────
  const [samplePlans,   setSamplePlans]   = useState(null);   // variants, or null
  const [useSamplePlan, setUseSamplePlan] = useState(true);   // default on: see below
  const [variantIdx,    setVariantIdx]    = useState(0);

  // Question 1 of the rule — is there anything to offer? Synchronous, so the
  // box never flickers in for a program that publishes nothing.
  const hasSamplePlan = !!major && !!majorRequirements.hasSamplePlan?.(major, isGrad);

  useEffect(() => {
    setSamplePlans(null); setVariantIdx(0);
    if (!hasSamplePlan) return;
    let live = true;
    majorRequirements.loadSamplePlans(major, isGrad)
      .then(g => { if (live) setSamplePlans(g?.plans ?? null); })
      .catch(() => { if (live) setSamplePlans(null); });
    return () => { live = false; };
  }, [major, isGrad, hasSamplePlan, majorRequirements]);

  // The offer rule, shared with every other surface that asks. The canvas is
  // empty by definition during first-run setup, so the verb is always "load".
  const samplePlanOffer = useMemo(() => sampleplanOffer({
    major, major2, hasSamplePlan, appliedTemplate: null, canvasEmpty: true,
  }), [major, major2, hasSamplePlan]);

  // Year count comes from the cohort the student just set, and a variant's
  // length is COUNTED from its own shape — never parsed out of "Four Years",
  // which would tie this to English.
  const offeredVariants = useMemo(
    () => variantsFor(samplePlans ?? [], { years: Math.round(durationYrs) }),
    [samplePlans, durationYrs]);

  // Clamped: changing the cohort can shrink the list under a selection made
  // against the old one, and an out-of-range index would leave every radio
  // unchecked while silently loading the first variant.
  const safeIdx = Math.min(Math.max(variantIdx, 0), Math.max(offeredVariants.length - 1, 0));
  const chosenVariant = offeredVariants[safeIdx] ?? null;

  // What loading it would actually do, counted by doing it against this
  // student's own timeline — so the numbers on the box are the ones they get.
  const samplePlanCounts = useMemo(() => {
    if (!chosenVariant) return null;
    return describeTemplate(chosenVariant, { semesters: SEMESTERS, courseMap });
  }, [chosenVariant, SEMESTERS, courseMap]);

  const dialogRef = useRef(null);
  const skipRef   = useRef(() => {});
  // Subscribe once per open (not per keystroke); the listener calls the latest
  // skip via a ref, and focus moves into the dialog when it opens.
  useEffect(() => {
    if (!showCohortSetup) return;
    dialogRef.current?.focus();
    const onKey = (e) => { if (e.key === "Escape") skipRef.current(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCohortSetup]);

  if (!showCohortSetup) return null;

  const switchStudentType = (type) => {
    setStudentType(type);
    // Grad programs live in a different data tree — a major picked as undergrad
    // won't resolve, so clear the program picks on a type switch.
    setMajor(""); setMajor2(""); setMinor1(""); setMinor2(""); setShowMajor2(false);
    const yrs = type === "graduate" ? GRAD_YEARS : NUM_YEARS;
    setGradYear(entYear + yrs);
    setGradSem("spring");
  };

  /**
   * @param {boolean} withSamplePlan  false for SKIP. Skipping means "do not set
   *   this up", so it must not also drop 40 cards onto the canvas — and Escape
   *   routes here too, which would make a stray keypress load a plan.
   */
  const setup  = (withSamplePlan = true) => ({
    studentType, entSem, entYear, gradSem, gradYear, major, major2, minor1, minor2, conc: "",
    // The audit's courses, placed against the cohort chosen here. They go into
    // a NEW plan (finishOnboarding), never into the one already open.
    ...(withSamplePlan && auditPlan
      ? { auditName: auditPlan.name || t("auditImport.defaultName"),
          auditSeed: {
          placements: auditPlan.data.placements,
          grades: auditPlan.data.grades,
          shOverrides: auditPlan.data.shOverrides,
        } }
      : {}),
    // Handed to finishOnboarding rather than applied here: the cohort this plan
    // has to be laid out against is set by that same call, so applying from the
    // modal would use the PREVIOUS timeline.
    ...(withSamplePlan && !auditPlan && samplePlanOffer.offer && useSamplePlan && chosenVariant
      ? { samplePlan: chosenVariant, samplePlanKey: major }
      : {}),
  });
  // Skip or finish both commit the setup; finishOnboarding then opens the tour.
  const skip   = () => finishOnboarding(setup(false));
  skipRef.current = skip;
  const finish = () => finishOnboarding(setup(true));
  const advance = () => { if (!cohortValid) return; if (step < STEPS - 1) setStep(step + 1); else finish(); };

  // ── shared styling (matches the feature tour) ─────────────────
  const titleText = { fontSize: "clamp(22px, 6.4vw, 25px)", fontWeight: 800, color: "var(--text-1)", marginBottom: 8 };
  const subText   = {
    fontSize: "clamp(15px, 4.4vw, 17px)", color: "var(--text-3)", lineHeight: "calc(1.55 * var(--lh-scale, 1))",
    fontFamily: "'InterTight', 'Inter', system-ui, sans-serif", letterSpacing: "0.01em",
  };
  const sectionLabel = { fontSize: 13, fontWeight: 700, color: "var(--text-4)", letterSpacing: "0.04em", marginBottom: 8 };
  // One line always: the season buttons and the year stepper never wrap. On
  // a phone both step down a size, which is what makes three seasons fit
  // beside the stepper: at 360px "Summer" was cut off at 14px beside a 15px
  // stepper, and has ~10px to spare at 13px beside a 13px one.
  const termFont     = isPhone ? 13 : 14;
  const stepperSize  = isPhone ? 13 : 15;
  const btnBase      = { flex: 1, minWidth: 0, fontSize: termFont, padding: "9px 2px", borderRadius: 6, cursor: "pointer", whiteSpace: "nowrap" };
  const termRow   = { display: "flex", alignItems: "center", gap: 6 };
  const termGroup = () => ({ display: "flex", gap: 6, flex: 1, minWidth: 0 });
  const semBtn = (s, sel, blocked) => ({
    ...btnBase,
    cursor: blocked ? "not-allowed" : "pointer",
    background: sel ? (s === "spring" ? "var(--sel-spr-bg)" : "var(--sel-fall-bg)") : "transparent",
    border: `1px solid ${sel ? (s === "spring" ? "var(--sel-spr-border)" : "var(--sel-fall-border)") : blocked ? "var(--blocked-border)" : "var(--border-2)"}`,
    color: sel ? (s === "spring" ? "var(--sel-spr-text)" : "var(--sel-fall-text)") : blocked ? "var(--blocked-text)" : "var(--text-4)",
    fontWeight: sel ? 700 : 400, opacity: blocked ? 0.4 : 1,
  });

  return (
    <div
      onClick={skip}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(0,0,0,0.65)",
        // SCROLLS, and centres with the dialog's own `margin: auto` rather
        // than `alignItems: center`. Centring a box taller than the screen
        // pushes its top above the viewport where no scroll can reach it:
        // measured on a 360x560 phone after an import, the step dots and
        // title sat 90px off-screen. The padding is a real margin on every
        // edge, and clears the notch and home bar where the browser reports
        // them.
        display: "flex", overflowY: "auto", overscrollBehavior: "contain",
        padding: "max(16px, env(safe-area-inset-top)) 12px max(16px, env(safe-area-inset-bottom))",
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="onboarding-title"
        onClick={e => e.stopPropagation()}
        style={{
          background: "var(--bg-surface)", border: "1px solid var(--border-2)",
          borderRadius: 16, maxWidth: 520, width: "100%", margin: "auto",
          // 28px on a desktop, ~20px on a phone, where every pixel of width
          // goes to the term buttons.
          padding: "clamp(20px, 5.5vw, 28px) clamp(18px, 5.5vw, 28px) clamp(18px, 4.5vw, 22px)",
          boxShadow: "var(--shadow-modal)",
          color: "var(--text-2)", fontFamily: "'Inter', system-ui, sans-serif",
          outline: "none",
        }}
      >
        {/* Step dots */}
        <div style={{ display: "flex", gap: 6, marginBottom: 16 }}>
          {Array.from({ length: STEPS }).map((_, i) => (
            <div key={i} style={{
              flex: 1, height: 4, borderRadius: 2,
              background: i <= step ? "var(--link-1)" : "var(--border-2)",
            }} />
          ))}
        </div>

        {/* ── Step 1: cohort ── */}
        {step === 0 && (
          <>
            <div style={{ marginBottom: 18 }}>
              <div id="onboarding-title" style={titleText}>{t("onboard.cohort.title", { app: institution.appName })}</div>
              <div style={subText}>{t("onboard.cohort.sub")}</div>
            </div>

            {/* ── Start from a degree audit PDF ── */}
            <div style={{ marginBottom: 16 }}>
              <input ref={auditFileRef} type="file" accept="application/pdf,.pdf" multiple
                style={{ display: "none" }} onChange={pickAudit} />
              {auditPlan ? (
                <AuditImportSummary result={auditPlan} size={14} onRemove={() => setAuditRecord(null)} />
              ) : (
                // A plain line, not a box: an optional shortcut for the
                // students who have the PDF, which must not compete with the
                // dates every student sets. (It stays: it is the one thing
                // here that saves entering thirty courses by hand.)
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: "var(--text-4)", lineHeight: 1.4 }}>
                    {t("auditImport.pickHelp")}
                  </span>
                  <button onClick={() => auditFileRef.current?.click()} style={{
                    flexShrink: 0, fontSize: 14, fontWeight: 600, padding: "6px 11px", borderRadius: 7, cursor: "pointer",
                    background: "var(--link-bg)", border: "1px solid var(--link-1)", color: "var(--link-1)", whiteSpace: "nowrap",
                  }}>{t("auditImport.pick")}</button>
                </div>
              )}
              {auditError && (
                <div style={{ fontSize: 14, color: "var(--error)", marginTop: 6 }}>{t(auditError)}</div>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={sectionLabel}>{t("onboard.studentType")}</div>
              <div style={{ display: "flex", borderRadius: 5, overflow: "hidden", border: "1px solid var(--border-2)" }}>
                {[["undergrad", t("header.plan.group.undergrad")], ["graduate", t("header.plan.group.graduate")]].map(([val, label]) => (
                  <button key={val} onClick={() => switchStudentType(val)} style={{
                    flex: 1, fontSize: 14, padding: "9px 0", cursor: "pointer",
                    background: studentType === val ? "var(--active-bg)" : "transparent", border: "none",
                    borderRight: val === "undergrad" ? "1px solid var(--border-2)" : "none",
                    color: studentType === val ? "var(--active)" : "var(--text-4)",
                    fontWeight: studentType === val ? 700 : 400,
                  }}>{label}</button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={sectionLabel}>{t("header.cohort.entry").toUpperCase()}</div>
              <div style={termRow}>
                <div style={termGroup()}>
                  {cohortChoices.entry.map(s => {
                    const blocked = semOrd(s, entYear) >= gradOrd;
                    return (
                      <button key={s} onClick={() => { if (!blocked) setEntSem(s); }} style={semBtn(s, entSem === s, blocked)}>
                        {t(cohortTermKey(s))}
                      </button>
                    );
                  })}
                </div>
                <YearStepper
                  year={entYear} min={2010} max={maxEntYear} size={stepperSize}
                  canInc={semOrd(entSem, entYear + 1) < gradOrd && entYear < maxEntYear}
                  onDec={() => { if (entYear > 2010) setEntYear(entYear - 1); }}
                  onInc={() => { if (semOrd(entSem, entYear + 1) < gradOrd && entYear < maxEntYear) setEntYear(entYear + 1); }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={sectionLabel}>{t("header.cohort.graduation").toUpperCase()}</div>
              <div style={termRow}>
                <div style={termGroup()}>
                  {cohortChoices.graduation.map(s => {
                    const blocked = semOrd(s, gradYear) <= entOrd;
                    return (
                      <button key={s} onClick={() => { if (!blocked) setGradSem(s); }} style={semBtn(s, gradSem === s, blocked)}>
                        {t(cohortTermKey(s))}
                      </button>
                    );
                  })}
                </div>
                <YearStepper
                  year={gradYear} min={2010} max={MAX_GRAD_YEAR} size={stepperSize}
                  canDec={semOrd(gradSem, gradYear - 1) > entOrd}
                  onDec={() => { if (semOrd(gradSem, gradYear - 1) > entOrd && gradYear > 2010) setGradYear(gradYear - 1); }}
                  onInc={() => { if (gradYear < MAX_GRAD_YEAR) setGradYear(gradYear + 1); }}
                />
              </div>
            </div>

            <div style={{
              fontSize: 15, color: "var(--text-5)", lineHeight: "calc(1.6 * var(--lh-scale, 1))",
              borderTop: "1px solid var(--border-1)", paddingTop: 12,
              display: "flex", alignItems: "center", gap: 8,
            }}>
              <span>
                {t(cohortTermKey(entSem))} {entYear}
                {" → "}
                {t(cohortTermKey(gradSem))} {gradYear}
              </span>
              {cohortValid
                ? <span style={{ color: "var(--success)" }}>{t(duration.summer ? "header.cohort.duration.summer" : "header.cohort.duration", { yrs: durationYrs })}</span>
                : <span style={{ color: "var(--error)" }}>{t("header.cohort.error")}</span>}
            </div>
          </>
        )}

        {/* ── Step 2: program ── */}
        {step === 1 && (
          <>
            <div style={{ marginBottom: 18 }}>
              <div id="onboarding-title" style={titleText}>{t("onboard.program.title")}</div>
              <div style={subText}>{t(isGrad ? "onboard.program.sub.grad" : "onboard.program.sub")}</div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <div style={sectionLabel}>{t("onboard.program.major")}</div>
              <SearchCombo value={major} onChange={setMajor} groups={majorGroups} placeholder={t("grad.major.search")} size={16} />
            </div>

            {showMajor2 || major2 ? (
              <div style={{ marginBottom: 16 }}>
                <div style={sectionLabel}>{t("onboard.program.major2")}</div>
                <SearchCombo value={major2} onChange={setMajor2} groups={majorGroups} placeholder={t("grad.major.search")} size={16} />
              </div>
            ) : (
              <button onClick={() => setShowMajor2(true)} style={{
                background: "transparent", border: "none", color: "var(--link-1)",
                fontSize: 15, cursor: "pointer", padding: 0, marginBottom: 16,
              }}>{t("onboard.program.major2.add")}</button>
            )}

            {/* Minors are an undergraduate credential — grad programs use
                concentrations/certificates, so hide this for graduate students. */}
            {!isGrad && (
              <div style={{ marginBottom: 8 }}>
                <div style={sectionLabel}>{t("onboard.program.minors")}</div>
                <div style={{ marginBottom: 8 }}>
                  <SearchCombo value={minor1} onChange={setMinor1} groups={minorGroups} placeholder={t("grad.minor.search")} size={16} />
                </div>
                <SearchCombo value={minor2} onChange={setMinor2} groups={minorGroups} placeholder={t("grad.minor.search")} size={16} />
              </div>
            )}

            {/* ── Start from the department's sample plan ──────────
                Shown only when the chosen program publishes one — 632 of
                1,017 do not, and a box that promises nothing for six users
                in ten is worse than no box.

                Hidden entirely for a true DOUBLE major: a sample plan
                schedules the whole degree (median 131 SH of 128), leaving
                ~28 SH of free electives where a second major needs 40-60.
                Loading one would hand the student four full years to
                dismantle. Combined majors ("X and Y") are a single program
                and are unaffected. ── */}
            {/* Not offered over an imported audit: the student already has a
                plan, and the two would land on the same terms. */}
            {samplePlanOffer.offer && !auditPlan && (
              <div style={{
                marginTop: 14, padding: "12px 14px", borderRadius: 9,
                border: "1px solid var(--border-2)", background: "var(--bg-surface-2)",
              }}>
                <label style={{ display: "flex", gap: 10, cursor: "pointer", alignItems: "flex-start" }}>
                  <input
                    type="checkbox"
                    checked={useSamplePlan}
                    onChange={e => setUseSamplePlan(e.target.checked)}
                    style={{ marginTop: 3, width: 17, height: 17, cursor: "pointer", accentColor: "var(--link-1)" }}
                  />
                  <span>
                    <span style={{ fontSize: 16, fontWeight: 600, color: "var(--text-1)" }}>
                      {t("onboard.sampleplan.label")}
                    </span>
                    {/* Says what actually arrives. Half of a sample plan names
                        no course, so "load the plan" sets the wrong
                        expectation and the student meets a wall of blanks. */}
                    <span style={{ display: "block", fontSize: 14, color: "var(--text-4)", marginTop: 3 }}>
                      {samplePlanCounts
                        ? t("onboard.sampleplan.counts", {
                            courses: samplePlanCounts.courses,
                            placeholders: samplePlanCounts.placeholders,
                          })
                        : t("onboard.sampleplan.loading")}
                    </span>
                  </span>
                </label>

                {/* The ONE question the data leaves open. Year count is
                    resolved from the cohort, so what survives is almost always
                    the co-op cycle — but not always: ~17 programs publish
                    variants that differ by a last-name division or by nothing
                    at all. The heading therefore names no axis; the option
                    labels already say what they are. */}
                {useSamplePlan && offeredVariants.length > 1 && (
                  <div style={{ marginTop: 10, paddingLeft: 27 }}>
                    <div style={{ fontSize: 13, color: "var(--text-4)", marginBottom: 5 }}>
                      {t("onboard.sampleplan.which")}
                    </div>
                    {offeredVariants.map((p, i) => (
                      <label key={i} style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer", marginBottom: 3 }}>
                        <input
                          type="radio"
                          name="sampleplan-variant"
                          checked={safeIdx === i}
                          onChange={() => setVariantIdx(i)}
                          style={{ cursor: "pointer", accentColor: "var(--link-1)" }}
                        />
                        <span style={{ fontSize: 14, color: "var(--text-2)" }}>{p.label}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div style={{ ...subText, fontSize: 15, color: "var(--text-5)", marginTop: 8 }}>
              {t("onboard.program.skip")}
            </div>
          </>
        )}

        {/* ── Footer nav ── */}
        {/* Side padding shrinks with the screen: at 26px a 360px phone could
            not fit Skip, Back and Next, and Next hung past the dialog's edge. */}
        <div style={{ display: "flex", alignItems: "center", gap: "clamp(6px, 2.4vw, 10px)", marginTop: 22 }}>
          <button onClick={skip} style={{
            background: "transparent", border: "1px solid var(--border-2)",
            color: "var(--text-3)", fontSize: 16, fontWeight: 500, whiteSpace: "nowrap",
            padding: "11px clamp(14px, 5vw, 26px)", borderRadius: 9, cursor: "pointer",
          }}>{t("onboard.skip")}</button>
          <div style={{ flex: 1 }} />
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} style={{
              fontSize: 16, fontWeight: 600, padding: "11px clamp(14px, 5vw, 24px)", borderRadius: 9, cursor: "pointer",
              background: "transparent", border: "1px solid var(--border-2)", color: "var(--text-3)", whiteSpace: "nowrap",
            }}>{t("onboard.back")}</button>
          )}
          <button onClick={advance} disabled={!cohortValid} style={{
            whiteSpace: "nowrap",
            fontSize: 16, fontWeight: 700, padding: "11px clamp(16px, 5vw, 26px)", borderRadius: 9,
            cursor: cohortValid ? "pointer" : "not-allowed",
            background: cohortValid ? "var(--link-bg)" : "var(--bg-surface-2)",
            border: `1px solid ${cohortValid ? "var(--link-1)" : "var(--border-2)"}`,
            color: cohortValid ? "var(--link-1)" : "var(--text-5)",
          }}>{t("onboard.next")}</button>
        </div>
      </div>
    </div>
  );
}
