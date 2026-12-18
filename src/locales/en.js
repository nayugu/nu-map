// ═══════════════════════════════════════════════════════════════════
// LOCALE: en  (English — authoritative, all keys live here)
//
// This is the fallback locale.  Every key used anywhere in the app
// must appear here.  Other locales only need to list keys that
// differ from English.
// ═══════════════════════════════════════════════════════════════════

export const meta = {
  code:       "en",
  name:       "English",
  nativeName: "English",
  dir:        "ltr",
};

export const strings = {
  // ── Loading screen ─────────────────────────────────────────────
  "loading.progress":       "Loading course catalog from GitHub\u2026",
  "loading.note":           "First load ~2\u20134 s \xb7 then cached 24 h locally",
  "loading.error.title":    "Failed to load course catalog",
  "loading.error.hint":     "Check your internet connection and try again. If the problem persists, a hard refresh (Ctrl+Shift+R / Cmd+Shift+R) may help.",
  "loading.error.retry":    "\u21ba Retry",

  // ── Bank panel ─────────────────────────────────────────────────
  "bank.title":                   "COURSE BANK",
  "bank.tab.courses":             "Courses",
  "bank.tab.all":                 "All Courses",
  "bank.tab.saved":               "\u2605 Saved",
  "bank.tab.grad":                "Grad",
  "bank.mode.bank":               "Course Bank",
  "bank.mode.grad":               "Graduation",
  "bank.mode.wide":               "wide",
  "bank.search.placeholder":      "\u2315 search",
  "bank.section.placedout":       "\u21aa PLACED OUT",
  "bank.section.substitutions":   "\u21c4 SUBSTITUTIONS",
  "bank.section.work":            "WORK EXPERIENCE",
  "bank.coop.recorded":           "{code} is a 0 SH registration, not a class — record it by placing a co-op or internship from WORK EXPERIENCE above. Co-op classes and credit-bearing internships are ordinary courses and appear in the results.",
  "bank.sub.desc":                "Placing course A also satisfies course B\u2019s requirements. Credits count once (A only). Term timing applies.",
  "bank.sub.query.placeholder":     "e.g. PHYS 1163, or A B to swap",
  "bank.sub.manual":               "Enter manually",
  "bank.sub.add.button":          "Add substitution",
  "bank.sub.courseA.placeholder": "Course A (placed)",
  "bank.sub.courseB.placeholder": "Course B (satisfied)",
  "bank.sub.none":                   "No known alternatives",
  "bank.sub.yours":                "Your program allows",
  "bank.sub.ready":                "Courses already placed — apply to close the gap",
  "bank.sub.unknown":              "Unknown course: {codes}",
  "bank.sub.hint":                 "Type a full course code, e.g. PHYS 1163",
  "bank.sub.unavailable":          "Substitution data unavailable",
  "bank.sub.why.a":                  "Your program accepts either course.",
  "bank.sub.why.stated":             "The catalog states these are equivalent.",
  "bank.sub.why.b":                  "The same course under two subject codes.",
  "bank.sub.why.c":                  "Commonly interchangeable — confirm with your advisor.",
  "bank.sub.approval":               "Needs advisor approval",
  "bank.sub.setgap":               "Also needs {codes} placed — the catalog states this as one rule",
  "bank.sub.ev.programs":          "{n} programs publish this choice",
  "bank.sub.ev.crosslist":         "Identical description and title",
  "bank.sub.ev.prereq":            "{n} courses accept either as a prerequisite",
  "bank.sub.ev.overlap":           "Directly unlock {pct}% of the same courses",
  "bank.sub.ev.scope":             "Counts for {scope} only",
  "bank.sub.ev.excludes":          "Does not count for {scope}",
  "bank.empty.saved":             "No saved courses yet.",
  "bank.empty.search":            "No courses match.",
  "bank.empty.saved.hint":        "Click \u2606 on any course row to save it.",
  "bank.placedout.hint":          "Drag courses here to place them out (no credit, but satisfy prerequisites)",
  "bank.placedout.search.placeholder": "⌕ search to place out",
  "bank.search.empty.typing":     "Type to search\u2026",
  "bank.search.empty.none":       "No results",
  "bank.filter.title":            "🔍 FILTERS",
  "bank.filter.term":             "TYPICALLY OFFERED",
  "bank.filter.term.info":        "What does “typically offered” mean?",
  "bank.filter.term.explain":     "A season is marked typical when the course has been scheduled in it in at least two-thirds of that season's terms on record since it first appeared in the catalog. It's a proportion, not a raw count, and reflects past scheduling patterns: a guide, not a guarantee. Always confirm in the official class schedule.",
  "bank.filter.fall":             "Fall",
  "bank.filter.spring":           "Spring",
  "bank.filter.summer":           "Summer",
  "bank.filter.level":            "LEVEL",
  "bank.filter.undergrad":        "Undergrad",
  "bank.filter.grad":             "Graduate",
  "bank.filter.nupath":           "NUPATH",
  "bank.filter.prof":             "PROFESSOR",
  "bank.filter.prof.placeholder": "e.g. Dumbledore",
  "bank.filter.prof.remove":      "Remove",
  "bank.filter.prof.view":        "View {name} on RateMyHusky",
  "bank.filter.program":          "COUNTS TOWARD PROGRAM",
  "bank.filter.program.required": "Required course",
  "bank.filter.program.elective": "Elective",
  "bank.filter.program.info":     "How does a course count toward my program?",
  "bank.filter.program.explain":  "How a course can count toward your selected programs (major, second major, concentration, minors):\n• Required: a core course the program names directly as a must-take.\n• Elective: a course that fills a “choose from” pool or course-range slot and isn’t already one of your required courses (e.g. a technical elective).\nOpen-ended “any course” electives can’t be detected. A course not listed may still count as free-elective credit. Your academic advisor is the final authority.",
  "bank.filter.clear":            "clear",
  "bank.filter.empty":            "No courses match your filters.",

  // ── Semester row ───────────────────────────────────────────────
  "sem.other.label.open":   "\u25bc other credits",
  "sem.other.label.closed": "\u25ba other credits",
  "sem.other.title.hide":   "Hide other credits",
  "sem.other.title.show":   "Show other credits",
  "sem.other.drop":         "drop <4 {unit} here",
  "sem.incoming.title.show":"Show incoming credit details",
  "sem.incoming.title.hide":"Hide incoming credit details",
  "sem.cont.label":         "Continues",
  "sem.summer.abbr":        "Sm",
  "sem.cont.abbr":          "CONT.",
  "sem.term.remove":        "Remove {type}",
  "sem.work.company.placeholder": "Company",
  "sem.work.role.placeholder": "Role",
  "sem.work.course.placeholder": "Course",
  "sem.override.label":     "+ override limit",
  "sem.intern.petition":    "requires petition for non-attendance",

  // ── Grad panel ─────────────────────────────────────────────────
  "grad.major.label":       "MAJOR",
  "grad.major1.label":      "MAJOR 1",
  "grad.major2.label":      "MAJOR 2",
  "grad.major2.add":        "+ Add second major",
  "grad.major2.remove":    "Remove second major",
  "grad.major.search":      "\u2315 search majors",
  "grad.major.search.short":"\u2315 search",
  "grad.conc.label":        "CONCENTRATION",
  "grad.plan.label":          "SAMPLE PLAN OF STUDY",

  // ── PlusOne (accelerated bachelor's/master's) ───────────────────
  // "PlusOne" is Northeastern's own name for the programme and stays
  // untranslated in every locale, like "CLAUDE" and "NUPath".
  "plusone.label":              "PLUSONE",
  "plusone.add":                "+ Add PlusOne",
  "plusone.coverage.note":      "Not every pathway may be listed yet — check your college's PlusOne page or your advisor.",
  "plusone.search":             "⌕ search PlusOne pathways",
  "plusone.remove":             "Remove PlusOne",
  "plusone.campus":             "MASTER’S CAMPUS",
  "plusone.loading":            "Loading…",
  "plusone.gone":               "This PlusOne pathway is no longer published.",
  "plusone.ineligible":         "Your current major is not listed for this pathway. Remove it, or check with your advisor.",
  "plusone.meter":              "shared toward both degrees",
  "plusone.meter.line":         "{courses} of {maxCourses} courses · {sh} of {maxSH} SH shared",
  "plusone.sec.share":          "COURSES YOU CAN SHARE",
  "plusone.sec.after":          "AFTER YOUR BACHELOR\u2019S",
  "plusone.sec.before":         "BEFORE YOU APPLY",
  "plusone.sec.notes":          "WORTH KNOWING",
  "plusone.cand.blocked":       "you already took {course}",
  "plusone.cand.choose":        "{options}",
  "plusone.cand.more":          "show {n} more",
  "plusone.cand.less":          "show fewer",
  "plusone.cand.open":          "Other graduate courses that count toward the master\u2019s may also be shared \u2014 ask your advisor.",
  "plusone.cand.required":      "required",
  "plusone.cand.pickone":       "pick one",
  "plusone.shares.label":       "SHARING NOW",
  "plusone.shares.none":        "Place a graduate course to start sharing credit.",
  "plusone.shares.withdrawn":   "withdrawn",
  "plusone.shares.fills":       "fills {label}",
  "plusone.shares.choose":      "could replace {options} — pick one in Substitutions",
  "plusone.projection":         "You would start the master’s with {sh} of {total} SH done.",
  "plusone.projection.caveat":  "A projection, not a promise — admission is decided separately.",
  "plusone.source":             "checked {date}",
  "plusone.source.stale":       "last checked {date} — reverify with your advisor",
  "plusone.group.violated":     "Needs attention",
  "plusone.group.unknown":      "You must confirm",
  "plusone.group.info":         "Good to know",
  "plusone.group.satisfied":    "{n} checks passed",
  "plusone.group.eligible":     "Listed for your major",
  "plusone.group.other":        "Other pathways",

  "plusone.rule.unrecognised":       "A rule we cannot read yet ({kind}) — ask your advisor.",
  "plusone.rule.shareCap.ok":        "Sharing {courses} of {maxCourses} courses · {sh} of {maxSH} SH.",
  "plusone.rule.shareCap.over":      "{courses} courses and {sh} SH is past the limit of {maxCourses} courses or {maxSH} SH.",
  "plusone.rule.transferCap.ok":     "{sh} of {maxSH} SH of graduate coursework taken as an undergraduate can transfer to the master’s.",
  "plusone.rule.transferCap.over":   "{sh} SH of graduate coursework taken as an undergraduate is past the {maxSH} SH that can transfer to the master’s — the rest will not count toward it.",
  "plusone.rule.subBudget.ok":       "{usedSH} of {maxSH} SH from outside the department.",
  "plusone.rule.subBudget.over":     "{usedSH} SH from outside the department is past the {maxSH} SH limit.",
  "plusone.rule.subBudget.inapplicable": "{concentration} allows {maxSH} SH from outside the department.",
  "plusone.rule.subBudget.unknown":  "This pathway states a limit we could not read.",
  "plusone.rule.mandatory.none":     "No graduate course is required.",
  "plusone.rule.mandatory.ok":       "All {count} required graduate courses are placed.",
  "plusone.rule.mandatory.missing":  "Still to place: {courses}.",
  "plusone.rule.chooseK.ok":         "{chosen} of {k} optional courses chosen.",
  "plusone.rule.chooseK.over":       "{chosen} chosen, but only {k} may be.",
  "plusone.rule.chooseK.unknown":    "The source does not say how its “choose {k}” limit counts. Ask your advisor.",
  "plusone.rule.excluded.ok":        "No graduate-only course is placed as a share.",
  "plusone.rule.excluded.placed":    "{courses} cannot count toward your bachelor’s.",
  "plusone.rule.exclusive.ok":       "No course is placed at both levels.",
  "plusone.rule.exclusive.conflict": "You have both levels of {pairs} — the graduate one cannot be shared.",
  "plusone.rule.perTerm.ok":         "At most {max} graduate course per term.",
  "plusone.rule.perTerm.over":       "{terms} term(s) hold more than {max} graduate course.",
  "plusone.rule.perTerm.unknown":    "No per-term limit is published.",
  "plusone.rule.earliest.ok":        "No graduate course sits before term {afterTerms}.",
  "plusone.rule.earliest.tooEarly":  "{count} graduate course(s) sit before term {afterTerms}.",
  "plusone.rule.earliest.outsideTimeline": "{count} graduate course(s) sit outside your plan’s years.",
  "plusone.rule.earliest.unknown":   "We could not check how early your graduate courses sit.",
  "plusone.rule.earliest.stated":    "Your first graduate course may not come before the fall of your second year.",
  "plusone.rule.gpa.min":            "Requires a {min} GPA ({scopes}).",
  "plusone.rule.gpa.minAndPreferred":"Requires a {min} GPA ({scopes}); {preferred} preferred.",
  "plusone.rule.coop.required":      "Requires {count} completed co-op.",
  "plusone.rule.gradFirst.required": "Requires {count} graduate course finished before you apply.",
  "plusone.rule.admission.notGuaranteed": "Being accepted here does not guarantee admission to the master’s.",
  "plusone.rule.advisor.required":   "Needs your advisor’s sign-off.",
  "plusone.rule.override.required":  "Needs a registration override to enrol.",
  "plusone.rule.noDeferral":         "Enrol the term after your bachelor’s — no deferral.",
  "plusone.rule.fullTime":           "Full-time graduate study is {sh} SH.",
  "plusone.rule.noTransferCredit":   "Transfer credit cannot count toward this master’s.",
  "plusone.rule.scholarship.ineligible": "Not eligible for: {names}.",
  "plusone.rule.deadline":           "Apply by {date} for {term} entry.",
  "plusone.rule.tuitionRate":        "Shared courses are billed at the {rate} rate.",

  // ── CHART: the generated alternative to the catalog's plan ──────
  "chart.source.label":       "Plan by",
  "chart.source.catalog":     "Catalog",
  // ── Not "NU Map" ────────────────────────────────────────────────
  //
  // The toggle offers a plan from the catalog or a plan we build, and calling the second one after
  // the whole site made the choice unreadable: every plan in the app is an NU Map plan, including
  // the catalog one sitting next to it. What actually distinguishes them is that one is published
  // and one is generated on the spot, so that is what the labels say.
  "chart.source.chart":       "Generated",
  "chart.source.catalog.none":"NU Map does not have this year's sample plan on file.",
  "chart.source.catalog.tip": "The sample plan of study published on the catalog for this program.",
  // Short enough to read at a glance, because that is all a hover gets. What it aims for, and the
  // two things it checks — the detail lives in the explainer, which is one click away.
  "chart.source.chart.tip":   "Optimizes for co-op; verifies availability and prerequisite chains.",
  "chart.source.chart.none":  "There is not enough requirement data to generate a plan.",
  "chart.busy":               "Working out an order…",
  "chart.why":                "How this was built",
  // ── Storage: the one loss in this app that cannot be undone ──────
  // Shown only when a write has actually been rejected, or the browser reports the store
  // near its quota. Never merely because storage is evictable — that is true for most
  // browsers most of the time, and a warning everyone sees forever is one nobody reads.
  "storage.alarm.title":      "Your plans are running out of room",
  "storage.alarm.full":       "This browser has stopped saving changes. Your plans are stored here and nowhere else — delete a few plans to make room, and reload to check that recent edits were kept.",
  "storage.alarm.pressure":   "This browser is nearly out of storage, and your plans are saved here and nowhere else. Deleting a few plans now will keep new edits from being lost.",
  "storage.alarm.dismiss":    "Got it",

  // ── Scheduled maintenance ──────────────────────────────────────
  // The header strip, and the full-screen page for a window we chose to take.
  // Times and countdowns are NOT here: `Intl` already knows how to say "in 20
  // minutes" and "Sat, Aug 30, 2:00 AM EDT" in all eight locales, so writing
  // them as strings would mean hand-maintaining plural rules (Arabic has six).
  // See src/core/maintenanceFormat.js.
  "maint.label.scheduled":    "Maintenance {when}",
  "maint.label.imminent":     "Maintenance starts {when}",
  "maint.label.active":       "Maintenance in progress \xb7 back {when}",
  "maint.label.restored":     "Maintenance finished",
  "maint.details":            "Details",
  "maint.dismiss":            "Got it",
  "maint.reload":             "Reload",
  // Why, in a closed vocabulary — a free-text reason could not be translated,
  // so it would have shipped English into a zh/ja/ar panel.
  "maint.kind.deploy":        "We’re shipping an update.",
  "maint.kind.data":          "We’re refreshing course data.",
  "maint.kind.migration":     "We’re changing how plans are stored.",
  "maint.kind.infra":         "We’re doing work on our hosting.",
  "maint.kind.other":         "Planned maintenance.",
  "maint.effect.notice":      "The app should keep working — you may just see a brief interruption.",
  "maint.effect.degraded":    "These will be unavailable: {features}. Everything else keeps working.",
  "maint.effect.offline":     "NU Map will be unavailable during this window.",
  // Said on every window, not only the ones asking for a backup: it is the one
  // fact that turns this from alarming into merely informative.
  "maint.safe":               "Your plans are saved in this browser, not on our servers, so maintenance can’t change or lose them.",
  "maint.backup.optional":    "Want a copy on disk anyway? One click saves your whole library as a file.",
  "maint.backup.recommended": "This one changes how plans are stored, so save a copy of your library first — it takes a second.",
  "maint.backup.action":      "Save my plans",
  "maint.backup.done":        "Saved to your downloads",
  "maint.restored.body":      "We’re back. If anything looks off, reload the page.",
  // Shown once the FORECAST return time has passed but the deadline has not. A
  // countdown the reader can see has expired reads as abandoned; this doesn't.
  "maint.overrun":            "Taking longer than expected",
  "maint.feature.claude":     "Claude connection",
  "maint.feature.share":      "Share codes",
  "maint.feature.ratings":    "Course ratings",
  "maint.feature.translation": "Auto-translation",
  "maint.feature.catalog":    "Catalog updates",
  // The separator between feature names, because it is not a comma everywhere.
  "maint.feature.join":       ", ",
  "maint.page.title":         "NU Map is under maintenance",
  "maint.page.back":          "Back {when}",
  "maint.page.continue":      "Keep using my plan",
  "maint.page.hardblock":     "This page comes back on its own as soon as we’re done.",

  "chart.refused":            "No generated plan for this program.",
  // Not a failure, and worded so: the concentrations genuinely need different schedules, and
  // the plan can be built as soon as one is chosen. Shown only before a pick is made.
  "chart.refused.conc":       "No single plan fits every concentration here. Choose one and this will build around it.",
  // Keyed by the engine's refusal `reason`, rendered from its `data`. See
  // core/refusalMessage.js — the engine is pure and has no locale, so the numbers cross
  // the boundary and the sentence is built here. A reason with no key falls back to the
  // engine's English detail, so this list can grow one reason at a time.
  "chart.refused.mostly-unlabelled":      "We can only account for {pct}% of this degree's {total} credits; the rest would be unlabelled placeholders.",
  "chart.refused.no-requirements":        "This program has no parsed requirement sections, so there is nothing to build a plan from.",
  "chart.refused.no-total-credits":       "This program does not state a total credit requirement, so a plan cannot be sized against it.",
  "chart.refused.no-cells":               "The requirement sections yielded nothing to schedule.",
  "chart.refused.no-study-terms":         "The plan shape has no term that could hold a course.",
  "chart.refused.does-not-fit":           "This program's requirements come to {need} credits, and its {terms} study terms hold {room}.",
  "chart.refused.cell-has-no-legal-term": "“{title}” cannot be placed in any term of this plan.",
  "chart.badge":              "Generated",

  "chart.explain.title":      "How this plan was built",

  "chart.explain.complete.h": "Does it cover the degree?",
  "chart.explain.complete.p": "Every card comes from a requirement, so the plan is complete by construction rather than by checking afterwards.",
  "chart.explain.complete.cells": "cards, each one a requirement this degree states",
  "chart.explain.complete.credits": "credits scheduled, against the {required} this degree requires",
  "chart.explain.complete.excess": "This program’s own requirements total {over} credits more than the {total} it states as the degree. The plan schedules all of them — worth raising with an advisor.",
  "chart.explain.complete.unschedulable": "{n} requirement(s) name a course the catalog no longer offers ({courses}). The plan keeps the placeholder, but ask an advisor what satisfies it now.",
  "chart.explain.complete.standing": "{courses} requires {standing} standing ({need} earned credits) and no term in this plan reaches that beforehand. It is placed as late as the plan allows — ask an advisor about an override.",
  "chart.explain.complete.standing.season": "{courses} requires {standing} standing ({need} earned credits) and only runs in {seasons}. This plan has no {seasons} term late enough, so it is placed as late as possible — another co-op pattern may fit it, or ask an advisor about an override.",
  "chart.contract.hard.h": "Hard requirements, checked first",
  "chart.contract.hard.1": "Prerequisites before the courses that need them",
  "chart.contract.hard.2": "Co-requisites in the same term",
  "chart.contract.hard.3": "No course in a season it is not normally offered",
  "chart.contract.hard.4": "No course counted for two requirements, unless it may be repeated for credit",
  "chart.contract.hard.5": "No term over the credit cap",
  "chart.contract.hard.5.overload": "No term over the credit cap, except a first semester your department itself publishes over it — named below",
  "chart.contract.hard.6": "Every requirement covered, once each",
  "chart.contract.hard.6.gap": "Every requirement covered once each, except any the catalog has made impossible — named below",
  "chart.contract.hard.7": "No term that should be full left with unused room — in a fall or spring, {n} courses of 3+ credits",
  "chart.contract.hard.8": "Co-op length and start season within the university’s rules",
  "chart.contract.soft.h": "Optimization within those hard requirements",
  // The collapsed line carries the PRIORITY, which is the part a reader cannot recover from the
  // items themselves — the misreading to prevent is that these are weighed together.
  "chart.contract.soft.short": "{n} preferences, in priority order — nothing lower can overturn something higher.",
  "chart.contract.soft.1": "Places major electives as early as their prerequisites allow, so co-op recruiting sees advanced work in your major",
  // ── "Anywhere", and that word is the rule ────────────────────────
  //
  // This said "unlocks many later ones", which read as "later ones in your degree" — and that
  // was what the engine measured, which is why microeconomics landed in year four of a business
  // degree: nothing else the degree names is built on it. Foundations are counted across the
  // whole catalog now, so the sentence has to say so or it describes behaviour we no longer have.
  "chart.contract.soft.2": "Sends a foundation early — anything the rest of the university is built on, not just this degree — and sends a course nothing follows to where its level usually sits",
  "chart.contract.soft.3": "Never places a course earlier than a published plan has put one of that level",
  "chart.contract.soft.4": "Avoids more than two cards of the same requirement in one term",
  "chart.contract.soft.5": "Sticks to the terms your department’s plan uses, adding a summer only when the courses will not otherwise fit",
  "chart.contract.soft.6": "Spreads free electives two to a term at most — three only where nothing fewer will fit — filling in around the major’s own chains, or carrying your depth early where the major has none",
  "chart.contract.soft.split": "Sets aside {n} of your {total} free electives for NUPath competencies your major does not already guarantee, leaving {d} for anything — neither is tied to a particular course",
  "chart.contract.soft.split.all": "Sets aside every free elective for NUPath competencies your major does not already guarantee — the pool is too small to leave any spare",
  "chart.contract.soft.7": "Spends a free elective as a buffer — to shift a course into a season it runs in, or to carry a prerequisite your degree never lists",
  "chart.contract.soft.8": "Prefers the season where a course’s offering history is strongest",
  "chart.contract.soft.9": "Keeps every full term at a full-time load, and a couple of credits below the cap",
  "chart.how.h": "How it works",
  "chart.how.stat.tried": "placements tried before every card had a legal term",
  "chart.how.stat.moves": "improvements made to the order afterwards",
  "chart.how.b1": "Turns each requirement into a card for every course it asks for",
  "chart.how.b2": "Counts the prerequisites beneath each course, and the courses above it",
  "chart.how.b3": "Narrows each card to a window — no earlier than its prerequisites allow, no later than the courses that depend on it",
  "chart.how.b3b": "Keeps your department’s first {n} semesters where they publish them, moving a course only where a prerequisite, its schedule or the credit limit makes that semester impossible — and plans everything after itself",
  "chart.how.b4": "Places the tightest card first — one with two possible terms goes before a free elective that fits anywhere, so the flexible cards cannot take the terms it needs",
  "chart.how.b5": "Re-checks every hard requirement at each step, and backs out as soon as one breaks",
  "chart.how.b6": "Then improves the order one move at a time, stopping when no further move helps",
  "chart.limits.h": "What it takes as given, and what it cannot know",
  "chart.limits.shape.published": "It took the years, terms and co-op placement from your department’s published plan",
  "chart.limits.shape.derived": "It derived the year and term layout from the credit total, because your department publishes no plan",
  "chart.limits.extended": "It added {n} extra term(s), because a prerequisite chain would not fit otherwise",
  "chart.limits.substituted": "It added {courses}, which your degree never lists, to satisfy a prerequisite — a free elective was spent on it",
  "chart.limits.optional": "It used {terms}, which your department’s plan leaves empty, because a required course only runs then",
  "chart.limits.nodata": "It knows nothing about course difficulty, workload or instructors, so none of that was considered",

  // ── Who planned which semester ──────────────────────────────────
  //
  // The single most important thing this panel says, so it is stated plainly and first.
  // A plan modelled on OTHER programs must never read as this department's own, and a
  // plan built after the department's arrangement was dropped must not claim to follow
  // it — hence three separate sentences rather than one with a caveat.
  "chart.early.h":            "Who planned which semester",
  // Plan-RELATIVE, so it is "Year 2 Fall" and never a calendar date: this panel talks about
  // the shape of a degree, not about a student's dates. A format string because the word
  // order moves per locale, exactly as `sem.name.format` does for calendar terms.
  "chart.early.term":         "Year {y} {season}",
  // "Kept as published" was the whole sentence, and it left the obvious question unanswered —
  // then why does mine differ from the PDF? It is followed by its own plan of study, but
  // re-checked, and the checking is what `chart.early.checks.*` states.
  "chart.early.department":   "Your first {n} semesters follow your department’s published plan, re-checked against the current catalog rather than copied. Everything from semester {rest} on was arranged by this tool.",
  "chart.early.checks.h":     "What gets re-checked, and why yours may differ",
  "chart.early.checks.p":     "That each course still runs in the season the plan puts it in, and that its prerequisites still come first. Where they no longer do, the course moves — and every move is listed below, so nothing changes silently. The first semester may also carry more credits than the usual limit, but only where your department publishes it that way.",
  "chart.early.similar":      "Your department publishes no plan of study, so the first {n} semesters follow programs whose requirements are structured most like yours. Only courses your own degree requires were placed — a similar program can suggest when, never what. Everything from semester {rest} on was arranged by this tool.",
  "chart.early.own":          "This tool arranged every semester, because there is no published plan of study for your program to follow.",
  "chart.early.relaxed":      "Your department’s plan could not be scheduled alongside the rest of your degree, so this tool arranged every semester itself.",
  "chart.early.moved.h":      "Moved out of the semester your department names, because that semester would not work:",
  "chart.early.moved.not-offered-then":    "{course} — {from} to {to}, because it is not offered then",
  "chart.early.moved.after-its-prerequisite": "{course} — {from} to {to}, to keep it after a course it requires",
  "chart.early.moved.term-was-full":          "{course} — {from} to {to}, because {from} was already at the credit limit",
  "chart.early.unplaced":     "{course} could not be placed in {from} or any semester after it, so this tool chose where it goes.",
  "chart.early.overload":     "{term} carries {sh} credits, above the usual {cap}-credit limit. That is how your department publishes it, but registering for it may need your advisor’s approval.",

  // ── The process page ────────────────────────────────────────────
  // A record of one search rather than prose about every plan. See
  // src/ui/derivation/ and docs/chart-derivation-design.md.
  // Title case, because these are the names of the two pages and they now sit on the dialog's only
  // header line — where sentence case read as a caption to the strip rather than as its labels.
  "chart.explain.tab.text":   "The Rules",
  "chart.explain.tab.process": "The Process",
  "chart.deriv.why":          "See what it tried",
  "chart.deriv.none":         "Nothing was recorded for this plan. A recording is made while the plan is being built and is not kept, so re-generating will produce one.",
  "chart.deriv.truncated":    "Recording stopped after {n} placements. The counts are complete; the pictures below are not.",
  // ── The four figures, in the reader's words rather than the solver's ──
  //
  // Every one of these was named after the thing it counts INSIDE the engine — a node, a cut, a
  // backtrack — and each needed the engine's vocabulary to parse. "Times it took a course back"
  // was the worst: it is a perfectly accurate description of backtracking and it reads as though
  // the planner repossessed something. What a reader can hold is what the engine DID: it put a
  // course somewhere, it ruled a possibility out, it undid a decision, it tidied up at the end.
  "chart.deriv.stat.h":       "What it took",
  "chart.deriv.stat.nodes":   "times it placed a course",
  "chart.deriv.stat.cuts":    "possibilities ruled out",
  "chart.deriv.stat.undone":  "times it undid a placement",
  "chart.deriv.stat.layouts": "possible layouts",
  "chart.deriv.stat.layouts.note": "An upper bound: each course’s own window multiplied out, so it also counts layouts that a prerequisite between two courses rules out.",
  "chart.deriv.stat.moves":   "improvements at the end",

  // "What it did" named the whole page — the walkthrough above it is also what it did, and so are
  // the figures below. What is actually behind this disclosure is the PIPELINE: four numbered
  // steps, then the ladder of attempts with what each one had to give up.
  "chart.deriv.spine.h":      "Stage by stage",
  "chart.deriv.stage.demand": "Turn the requirements into a list of courses",
  "chart.deriv.stage.narrowing": "Work out which semesters each course could use",
  "chart.deriv.stage.place":  "Give all {n} courses a semester, breaking no rule",
  "chart.deriv.stage.packer": "Pack them in by size instead of searching",
  "chart.deriv.stage.improve": "Improve the order",
  "chart.deriv.rung.strict":  "following every rule",
  "chart.deriv.stage.demand.d": "{n} courses, {sh} credits",
  "chart.deriv.stage.narrowing.d2": "across {terms} semesters",
  "chart.deriv.stage.rung.d": "{nodes} tries",
  "chart.deriv.stage.restarts": "{n} fresh start(s)",
  "chart.deriv.stage.improve.d": "{n} change(s)",
  // The early-terms step. Named by SOURCE, because "kept your department's plan" and
  // "followed similar programs" are different claims and only one of them is authoritative.
  "chart.deriv.stage.early.department":      "Keep your department’s first {n} semesters",
  "chart.deriv.stage.early.similar-programs": "Model the first {n} semesters on similar programs",
  "chart.deriv.stage.early.chart":            "Plan the first {n} semesters",
  "chart.deriv.stage.early.d":          "{n} course(s) kept",
  "chart.deriv.stage.early.moved":      "{n} moved to make it work",
  "chart.deriv.stage.early.unplaced":   "{n} left to this tool",
  "chart.deriv.stage.early.overloaded": "first semester over the usual credit limit",
  "chart.deriv.gave":         "Gave up {what}",
  "chart.deriv.gave.sequencing-preferences": "the preferred order",
  "chart.deriv.gave.term-width": "the limit on same-requirement cards per term",
  "chart.deriv.gave.four-course-bar": "four courses in every full term",
  "chart.deriv.gave.packed-largest-first": "searching, and packed by size",
  "chart.deriv.retry.breadth-guidance": "electives were unbound and the search run again",
  "chart.deriv.retry.fails-hard-criteria": "the first plan broke a hard requirement",
  "chart.deriv.retry.department-term-load": "your department’s first semesters carry more credits than the plan could fit, so their credit limit was eased and their courses kept",
  "chart.deriv.retry.department-course-choice": "one of your department’s course choices could not be followed, so that choice was left open and their courses kept",
  "chart.deriv.retry.scheduling-conventions": "the usual timing for the first-year seminar and co-op preparation was set aside, so the rest of your department’s plan could be kept",
  "chart.deriv.retry.department-implied-courses": "courses your department’s plan implies without printing them — a lab beside its lecture — were left to the planner, and their printed courses kept in all four semesters",
  "chart.deriv.retry.department-first-three": "your department’s fourth semester could not be scheduled, so their first three were kept and the fourth arranged for you",
  "chart.deriv.retry.department-first-two": "your department’s last two early semesters could not be scheduled, so their first two were kept and the rest arranged for you",
  "chart.deriv.retry.department-first-only": "only your department’s first semester could be scheduled, so the rest of the first two years was arranged for you",
  "chart.deriv.retry.department-early-terms": "your department’s first semesters could not be scheduled, so they were dropped and the plan built from scratch",
  "chart.deriv.refused.space": "every arrangement was tried; none is legal",
  "chart.deriv.refused.budget": "the search ran out of time before proving anything",

  // ── The walkthrough: watch the plan get built ───────────────────
  "chart.deriv.build.h":      "Watch it get built",
  "chart.deriv.play.play":    "Play",
  "chart.deriv.play.pause":   "Pause",
  "chart.deriv.play.next":    "Next course",
  "chart.deriv.play.prev":    "Previous course",
  "chart.deriv.play.start":   "Back to the start",
  "chart.deriv.play.step":    "{n} of {total}",
  "chart.deriv.subject.other": "other",
  "chart.deriv.step.start":   "An empty plan, and {n} courses to place. Press play, or step through one course at a time.",
  // A sentence, not an arrow. This is the page's lead line now — centred, at reading size, over the
  // plan it describes — and "INTB 3000 → Fall 2027." is a log entry.
  "chart.deriv.step.place":   "{title} goes in {term}.",
  "chart.deriv.step.bounced": "It was pushed out of {n} earlier semester(s) first — the first because the {why}.",
  "chart.deriv.step.cost":    "Getting this far meant building and undoing {n} arrangements.",
  "chart.deriv.step.done":    "Every course has a semester and no rule is broken. This is the plan.",
  "chart.deriv.step.packed":  "This plan was not searched for course by course. Every attempt to place them one at a time failed, so the courses were packed in largest-first instead — which has no step-by-step order to show.",
  // The queue beside the grid: the engine's own variable ordering, with the numbers it sorted on.
  // "Why this course now" is the question the walkthrough could not answer, and the answer is not
  // a story — it is this sort, so the panel shows the sort.
  "chart.deriv.rank.h":       "Why this one",
  // Collapsed, this is the whole rule in one line: the numbers on the bullets are tests in order,
  // and the FIRST one that separates two courses ends the comparison. That last part is the only
  // thing a reader cannot work out from the bullets themselves, so it is the part that stays.
  "chart.deriv.rank.rule.short": "Five tests, in order — the first difference decides, and nothing below it can overturn that.",
  "chart.deriv.rank.rule":    "Everything still to place, in the order the engine takes them. Five tests, applied in this order — the first one that separates two courses decides them, and nothing below it can overturn that:",
  // The ladder itself. The numbers on the bullets below refer to these, so the wording has to be
  // short enough to sit in a 224px column and specific enough to be recognised from a bullet.
  "chart.deriv.rank.rung.filler":  "open electives last",
  // Named in the order the rank itself runs, because "what it claims" alone is not recognisable
  // from a bullet that says "other courses depend on it".
  "chart.deriv.rank.rung.claim":   "what it claims: unlocks, then major depth",
  "chart.deriv.rank.rung.terms":   "fewest semesters left",
  "chart.deriv.rank.rung.options": "fewest courses that fit",
  "chart.deriv.rank.rung.depth":   "longest chain after it",
  "chart.deriv.rank.none":    "Everything has a semester. What follows only moves courses that are already placed.",
  // The card at the front of the queue. One bullet per key that actually settled it against some
  // of the cards behind it: what the key measured, this card's value for it, and how many cards it
  // decided. The counts sum to the number still queued.
  // Each bullet is ONE reason, in plain words. The tally of how many cards that reason settled is
  // NOT in the sentence — it was, and it made every line read as arithmetic ("fewer than the 1 it
  // is tied with on everything above" is a true statement nobody can parse). It sits after the
  // sentence as a quiet count instead, where it can be read or ignored.
  "chart.deriv.rank.why2.filler":  "It is not an open elective, and open electives take whatever is left over.",
  // "in this degree" is load-bearing, not padding. This bullet is the ORDER the cards are taken
  // in, which counts what depends on a course inside this program; where a course is SENT counts
  // what depends on it across the catalog. Both are true and they disagree about the same course
  // — microeconomics ranks low here and is still placed first — so an unqualified "other courses
  // depend on it" reads as a contradiction the moment a student notices.
  "chart.deriv.rank.why2.claim.0": "Other courses in this degree depend on it, so it cannot wait without making them wait too.",
  "chart.deriv.rank.why2.claim.1": "It carries the major’s depth — the coursework a co-op employer reads.",
  "chart.deriv.rank.why2.claim.2": "It names a course, rather than being a choice still to make.",
  "chart.deriv.rank.why2.terms":   "Only {n} of the {total} semesters still fit it.",
  "chart.deriv.rank.why2.terms.one": "One single semester still fits it.",
  "chart.deriv.rank.why2.options": "Only {n} courses could fill it.",
  "chart.deriv.rank.why2.options.one": "Exactly one course can fill it — there is no choice to make.",
  "chart.deriv.rank.why2.depth":   "{n} courses have to come after it.",
  "chart.deriv.rank.why2.depth.one": "Another course has to come after it, so it cannot go last.",
  "chart.deriv.rank.why2.tie":     "Nothing tells it apart from {beat} of the others — those are ordered by name, so the plan comes out the same every time.",
  "chart.deriv.rank.why2.tie.one": "Nothing tells it apart from one other card — those two are ordered by name, so the plan comes out the same every time.",
  // The tally: how many of the cards still queued this one reason settled. Muted, after the line.
  "chart.deriv.rank.why2.ahead":   "ahead of {beat}",
  // Why a row sits above the one below it — the first key on which the two differ, which is the
  // only key that decided them. Written as the winner's advantage, not as a comparison.
  "chart.deriv.rank.why.filler":  "before the open electives",
  "chart.deriv.rank.why.claim.0": "other courses in this degree depend on it",
  "chart.deriv.rank.why.claim.1": "it carries the major’s depth",
  "chart.deriv.rank.why.claim.2": "it names a course",
  "chart.deriv.rank.why.terms":   "only {n} semesters fit it",
  "chart.deriv.rank.why.options": "only {n} courses can fill it",
  "chart.deriv.rank.why.depth":   "{n} courses must follow it",
  "chart.deriv.rank.why.tie":     "tied — ordered by name",
  "chart.deriv.rank.why.last":    "last in the queue",

  "chart.deriv.more.show":    "Show every possibility, and the search itself",
  "chart.deriv.more.hide":    "Hide the detail",

  // What each phase-2 pass was for. The engine names them; these say why they exist.
  "chart.deriv.pass.rank":    "{title} moved from {from} to {to}, to improve the order.",
  "chart.deriv.pass.depth-trade": "{title} moved from {from} to {to} — major coursework earlier, so a co-op employer sees it.",
  "chart.deriv.pass.fill-full-terms": "{title} moved from {from} to {to}, to bring a light semester up to a full load.",
  "chart.deriv.pass.reclaim-from-filler": "{title} moved from {from} to {to}, taking an early semester back from a free elective.",
  "chart.deriv.pass.availability-swap": "{title} moved from {from} to {to}, into a season it actually runs in.",
  "chart.deriv.pass.threshold-repair": "{title} moved from {from} to {to}, to clear a bar the plan was missing.",
  // A pass moves as many courses as it needs to and they all move at once — most often because
  // the move is an exchange, and half of one would put two courses in the same seat.
  "chart.deriv.pass.together": "{n} other course(s) moved in the same step, because the exchange only works whole: {list}.",

  "chart.deriv.tree.h":       "The search itself",
  "chart.deriv.tree.note":    "One level per card, one branch per term tried. A short stub is a term rejected on the spot; the line that carries on is the term it kept. Hover any point.",
  "chart.deriv.tree.big":     "{n} placements is far too many to draw one by one — it would be a texture, not a picture. The profile above is the same search at that scale.",
  "chart.deriv.tree.restart": "Attempt {n}",
  "chart.deriv.tree.goal":    "Every card has a term — check the whole arrangement against every rule.",
  "chart.deriv.tree.cut":     "“{title}” in {term}: rejected, {why}.",
  "chart.deriv.tree.kept":    "“{title}” in {term} — kept. This is part of the plan.",
  "chart.deriv.tree.back":    "“{title}” in {term}: nothing below it worked, so this was undone.",
  "chart.deriv.tree.tried":   "“{title}” in {term}: tried, then abandoned once the plan was found elsewhere.",

  "chart.deriv.narrow.h":     "Which terms each card could take",
  "chart.deriv.narrow.note":  "A row is a card, in the order the search decided them; a column is a term. Gaps in the middle of a row are real — a spring-only course is illegal in autumn however far through the degree it sits. Hover any square.",
  "chart.deriv.fate.chosen":  "taken",
  "chart.deriv.fate.legal":   "legal, not taken",
  "chart.deriv.fate.before-prereqs": "its prerequisites are not met by then",
  "chart.deriv.fate.before-class-standing": "the plan has not earned the credits for the required class standing by then",
  "chart.deriv.fate.not-offered-then": "not offered that season",
  "chart.deriv.fate.order":   "ruled out by what must come before or after",
  "chart.deriv.fate.outside-precedence-window": "outside the window the prerequisite chains leave",
  "chart.deriv.fate.coop-prep-bound": "co-op preparation has to come before the co-op",
  "chart.deriv.fate.first-year-seminar-term": "the first-year seminar belongs in your opening semester",
  "chart.deriv.fate.coop-prep-deadline": "co-op preparation should not be left later than sophomore fall",
  "chart.deriv.fate.department-plans-this-term": "your department’s plan puts this course in another term",
  "chart.deriv.fate.learned-nogood": "set aside after an attempt failed there",
  "chart.deriv.cell":         "“{title}” in {term}: {why}.",
  "chart.deriv.cell.tried":   "Tried {tried} time(s), kept {entered}.",

  "chart.deriv.cause.h":      "What the rejected branches ran into",
  "chart.deriv.cause.note":   "Counted per card. A card decided early is retried under every arrangement below it, so a large count reflects its position as much as its difficulty — the hover says where in the order it sat.",
  "chart.deriv.cause.total":  "rejected",
  "chart.deriv.cause.at":     "“{title}” (decided {depth}th): rejected {n} time(s) because the {why}.",
  "chart.deriv.cause.top":    "Most often the {why} — {pct}% of every rejection.",
  "chart.deriv.cause.more":   "Show {n} more",
  "chart.deriv.cause.less":   "Show fewer",
  "chart.deriv.cause.term-at-credit-cap": "term was already at its credit cap",
  "chart.deriv.cause.term-at-slot-cap": "term already held as many courses as any published plan does",
  "chart.deriv.cause.too-many-of-one-requirement": "term already held enough of that one requirement",
  "chart.deriv.cause.term-at-its-course-ceiling": "term had no room for another full course",
  "chart.deriv.cause.prereq-order-with-what-is-placed": "order clashed with a course already placed",
  "chart.deriv.cause.chain-has-no-room-left": "prerequisite chain would have had no room left",
  // ── Every one of these is interpolated after the word "the" ─────────
  //
  // `step.bounced` and `cause.at` both read "… because the {why}", so a cause has to be a noun
  // phrase with its article already stripped. Two of these were not, and produced "because the no
  // course could answer it there" and "because the a full term could no longer…" — printed, in the
  // one sentence on the page that explains why a course did not fit a semester.
  //
  // "Cards" is also gone from the two that used it. It is what the engine calls a cell and it is
  // not a word this dialog uses anywhere else the reader can see.
  "chart.deriv.cause.no-room-left-for-the-rest": "courses still to place would not have fitted",
  "chart.deriv.cause.full-term-cannot-reach-four": "plan could no longer give every full term four courses",
  "chart.deriv.cause.no-candidate": "requirement had no course that could answer it there",
  "chart.deriv.cause.over-subscribed": "term needed more distinct courses than exist",
  "chart.deriv.cause.named-prereq": "named course could not be taken by then",
  "chart.deriv.cause.concentration-unfillable": "concentration could not be filled from one option",
  "chart.deriv.cause.other": "check failed for another reason",

  "chart.explain.close":      "Close",
  "grad.plan.load":           "Lay out",
  "grad.plan.placed":         "Placed {n} courses and {c} co-ops.",
  "grad.plan.kept":           "{n} courses you had already placed were left where they are.",
  "grad.plan.overflow":       "{n} terms fall past the end of your plan.",
  "grad.plan.newplan":        "Open as new plan",
  "grad.plan.addhere":        "Add here",
  "grad.plan.placed.new":     "Opened a new plan with {n} courses and {c} co-ops.",
  "grad.plan.cycle.spring":  "Spring cycle",
  "grad.plan.cycle.fall":    "Fall cycle",
  "grad.plan.replace":         "Replace my plan",
  // The confirmation dialog. It says what is LOST before what arrives —
  // without that a destructive action reads as a small addition ("adds 2
  // courses" beside sixteen the student chose) — and then what survives it,
  // which is the question that actually stops people here.
  "grad.plan.replace.title":       "Replace this plan?",
  "grad.plan.replace.sub":         "“{label}” will be laid out on an empty canvas. Everything on this plan is cleared first.",
  "grad.plan.replace.sub.generic": "The sample plan will be laid out on an empty canvas. Everything on this plan is cleared first.",
  "grad.plan.replace.head.lose":   "CLEARED FROM THIS PLAN",
  "grad.plan.replace.head.gain":   "LAID OUT INSTEAD",
  "grad.plan.replace.lose.courses":"{n} courses you placed",
  "grad.plan.replace.lose.slots":  "{n} placeholders",
  "grad.plan.replace.lose.terms":  "{n} work terms, with the company and role you typed in",
  "grad.plan.replace.lose.none":   "Nothing — this plan is empty.",
  "grad.plan.replace.gain.courses":"{n} courses",
  "grad.plan.replace.gain.slots":  "{n} placeholders to choose later",
  "grad.plan.replace.gain.coops":  "{n} co-op blocks",
  // Scoped precisely. Incoming-credit courses ARE ordinary placements and do
  // get cleared, so this must not claim "transfer credit is safe"; what the
  // replace genuinely leaves alone is the other plans, the placed-out set and
  // the stored grades.
  "grad.plan.replace.keeps":       "Only this plan changes. Your other plans and your placed-out courses stay as they are, entered grades aren’t deleted, and Undo puts this back.",
  "grad.plan.replace.alt":         "Open as a new plan instead",
  "grad.plan.replace.cancel":      "Keep my plan",
  // The preview dialog.
  "grad.plan.preview":         "Preview",
  "grad.plan.preview.title":   "SAMPLE PLAN PREVIEW",
  "grad.plan.preview.year":    "YEAR {n}",
  // Whole phrase, not a "{n}" plus a "-month" fragment: a suffix cannot be
  // reordered, and Japanese and Chinese put the unit differently.
  "grad.plan.preview.duration": "{n}-month",
  "grad.plan.preview.close":   "Close",
  "grad.plan.preview.coops":   "{n} co-ops",
  "grad.plan.newplan.name":    "{name} (sample plan)",
  "grad.plan.did.loaded":      "Sample plan laid out.",
  "grad.plan.did.replaced":    "Plan replaced with the sample plan.",
  "grad.plan.did.opened":      "Opened as a new plan.",
  "grad.plan.undo":            "Undo",
  "grad.plan.state.loaded":     "applied",
  "grad.gpa.title":               "GPA requirements",
  "grad.gpa.met":                 "met with the grades entered",
  "grad.gpa.current":             "{gpa} so far ({n} graded)",
  "grad.gpa.needed":              "needs at least a {grade} average in the remaining courses",
  "grad.gpa.impossible":          "can't reach {gpa} with the grades entered — talk to your advisor",
  "grad.gpa.scope.cumulative":    "overall GPA",
  "grad.gpa.scope.major":         "entire major",
  "grad.gpa.scope.minor":         "entire minor",
  "grad.gpa.scope.subjects":      "all {subjects} courses",
  "grad.gpa.scope.courses":       "these {n} courses",
  "grad.gpa.sofar":               "GPA SO FAR",
  "grad.gpa.sofar.n":             "from {n} graded",
  "grad.gpa.coop":                "below the {gpa} GPA needed to search for a co-op",
  // ── The 50% cap on double counting a minor against a major ──────
  // Only ever rendered on a minor card, so "your major" needs no qualifier and
  // the word "minor" can be left implicit. `over` is deliberately actionable
  // rather than a verdict: the plan is not refused, and the way out is more
  // minor coursework the major does not claim.
  "grad.share.title":             "Double counting",
  // Two majors: a COUNT and the catalog's approval requirement, never a budget.
  // "Northeastern requires the colleges offering both programs to approve
  // shared credit" is the catalog quoted, not paraphrased into a permission —
  // undergraduate § Double Major and graduate § Course Credit Sharing both say
  // it. The second sentence is about this app, which is the only other thing
  // that can be said honestly, since no number is published for major-to-major
  // sharing.
  "grad.majorshare.count.one":    "1 course counts toward both majors",
  "grad.majorshare.count":        "{n} courses count toward both majors",
  "grad.majorshare.note":         "Northeastern requires the colleges offering both programs to approve shared credit. This planner applies no limit of its own here. The only limit it checks is a minor’s half.",
  // The caption over the bar, and the whole reason the bar is legible: the
  // green is everything counting toward the MINOR, not the double-counted
  // part, which is why it may pass half without any rule being broken. Under
  // a header reading "Double counting" that has to be said out loud.
  "grad.share.scope":             "Counts toward this minor",
  // The ONE band worth naming. The green is everything that counts toward the
  // minor, which the caption above the bar states; a second entry naming only
  // the shared part of that green would be a lie about the band.
  "grad.share.legend.over":       "past the limit, doesn’t count",
  // DIRECTION MATTERS, and this had it backwards. The rule limits how much of
  // the MINOR courses from the major may fulfil — not how much of the minor
  // may count toward the major. Stated the wrong way round, the clause about
  // the major is followed by a consequence about the minor and reads as a non
  // sequitur. One subject throughout: this minor, and what may fill it.
  //
  // A FACT, not an instruction. "{sh} SH have to come from courses that do not
  // overlap" is misleading for a student who has already satisfied every
  // requirement row — nothing has to come from anywhere, they have done the
  // work, and {sh} SH of it simply does not count.
  "grad.share.over":              "At most half of this minor can be filled by courses that also count toward your major, so {sh} SH does not count toward the minor.",
  // The two lists of course codes carry different meanings and used to render
  // identically, one after the other, unlabelled.
  "grad.share.list.shared":       "Counted toward both",
  "grad.share.list.outside":      "Transfer or advanced standing",
  "grad.share.policy":            "At most {pct}% of a minor can be filled by courses that also count toward your major: {cap} of the {required} SH this minor requires.",
  // The catalog's own closing clause, § Minors: "Individual programs may have
  // stricter requirements." It belongs here rather than on the hover card,
  // because the panel is where the rule is explained once instead of on every
  // course, and because a program that states a stricter rule states it in
  // prose that already reaches this panel verbatim as a catalog note.
  "grad.share.stricter":          "Individual programs may set stricter rules, printed in their own requirements.",
  // Shown when the courses listed above carry more credit than the figure. Both
  // ways that happens are the same fact for a student — some of this overlap is
  // avoidable with the courses already on the board, either because the minor
  // has another course for that slot or because the major does — so one
  // sentence covers both rather than explaining our allocator to them.
  "grad.share.replaceable":       "Your major and minor can be arranged so only {sh} SH is counted twice.",
  // The 50% ceiling covers three sources in one sentence — the major, transfer
  // credit and advanced standing — so this names the part that is not the
  // major. Shown only when there is some; silent in the ordinary case.
  "grad.share.outside":           "{sh} SH of that is transfer or advanced-standing credit, which shares the same limit.",
  // ── The N× badge on a course card, and its hover card ───────────
  // A GLANCE, not an explanation: the graduation panel explains the rule once,
  // where these strings would have to repeat it on every course. So the title
  // names the MINORS (the only programs here with a ceiling) and the closing
  // line is one clause of state, not a policy. The colour carries the rest:
  // grey = a possibility, green = a fact about the plan, amber = a limit
  // breached. The figures are the MINOR's, not the course's, because no single
  // course is the one over the limit.
  //
  // The title used to be "Counts toward {n} programs", which summed a major
  // (no budget here) with a minor (the one budget we hold), so two majors and
  // two minors read "4 programs" on every eligible course whether anything was
  // over or not.
  // The panel's own heading for this concept, deliberately word for word
  // (`grad.share.title`), so the hover card and the graduation panel name the
  // same thing the same way. It is a separate key rather than a reuse because
  // the unplaced form differs, and because a heading shared by two surfaces
  // that could diverge is worth being able to see in one place.
  "relevance.dc.head.would":      "Would double count",
  "relevance.dc.head.does":       "Double counting",
  // The majors, as a caption under the meters. They are named because the badge
  // counts them, and captioned because they carry nothing to measure.
  "relevance.dc.majors.label":    "Also counts toward",
  // THE ONE ACTIONABLE LINE, printed under the minor it is about and only when
  // that minor is over its cap. It replaces three attempts at a state clause,
  // all of which restated the policy: "past the limit, doesn't count" (a bar
  // legend), "Northeastern allows that for up to half a minor's credit" (the
  // rule) and "the credit past half a minor does not count toward it" (the
  // rule with a pronoun in it). Same number in every version; this one says
  // what to do with it. The rule itself lives in the panel.
  "relevance.dc.minorNeeds":      "Needs {sh} more SH from courses your major doesn’t count.",
  // TWO MAJORS SHARE ONE BUDGET, so the plural form cannot say "your major".
  // The minor's 50% is a ceiling on the minor's own credit and `majorClaim`
  // unions both majors into it, so credit found in the second major is charged
  // exactly as the first. NEU's only two sentences about a student holding
  // several credentials pool them the same way: "up to one course between this
  // minor and the student's declared major(s) and minor(s)".
  "relevance.dc.minorNeeds.two":  "Needs {sh} more SH from courses neither major counts.",
  // `relevance.dc.scope` lived here and is gone: it said what the mark covers,
  // in three sentences, on a card that is meant to be read at a glance. The
  // same fact is now structural (the majors sit under their own caption with no
  // meter) and, in words, in the panel: `grad.share.stricter` for the "stricter
  // requirements" clause and `grad.majorshare.note` for the majors. Never write
  // "no limit" in either place: Northeastern requires both colleges to approve
  // a double major precisely because of course overlap, and caps sharing
  // between two master's programs at 50%.
  // The budget line is drawn now, not written: the minor's name, its figure and
  // the same meter the graduation panel uses. `grad.share.cap` carries the
  // "of {cap} SH allowed" half — one phrase for one fact, on both surfaces.
  "grad.conc.search":       "\u2315 search concentrations",
  "grad.minor1.label":      "MINOR 1",
  "grad.minor2.label":      "MINOR 2",
  "grad.minor.search":      "\u2315 search minors",
  "grad.nupath.satisfiedBy":      "satisfied by {courses}",
  "grad.nupath.satisfiedByLabel": "Satisfied by",
  "grad.nupath.granted":          "satisfied by a placed term (e.g. co-op)",
  "grad.nupath.unsatisfied":      "not yet satisfied (no class placed)",
  "grad.stale.program":     "This program is no longer in the catalog. It may have been renamed or discontinued.",
  "grad.stale.minor":       "{label}: this program is no longer in the catalog. It may have been renamed or discontinued.",
  "grad.stale.remove":      "Remove",
  // The per-program catalog-edition selector. `cohort` and `use` show only when
  // the chosen edition is not the one the entry term implies — a student who
  // switched into a major follows the catalog in force when they declared it,
  // which is why the choice exists at all rather than being derived.
  "grad.edition.label":     "Catalog",
  "grad.edition.entry":    "you entered under {label}",
  "grad.edition.use":       "switch to {label}",
  "grad.credits.done":      "{unit} done",
  "grad.credits.planned":   " + planned",
  "grad.credits.required":  " / required",
  // Stands where the number would in "128 SH", when the catalog states the
  // total VARIES rather than omitting it — Biology, PhD—Advanced Entry
  // publishes "Variable total semester hours required". Saying nothing would
  // read as "we could not find a total", a different and wrong claim. The unit
  // is appended by the caller exactly as it is for a number, because "SH" is
  // the institution's unit name, not an English word.
  "grad.credits.variable":  "Variable",
  "grad.requirements.title":"REQUIREMENTS",
  "grad.verified":          "verified",
  "grad.verify.checked":      "checked",
  "grad.verify.partial":      "partly checked",
  "grad.verify.review":       "needs review",
  "verify.pop.title": "HOW WE CHECKED THIS",
  "verify.pop.more":          "…and {n} more",
  "verify.pop.headline.verified": "Everything we can check lines up.",
  "verify.pop.headline.partial": "Nothing looks wrong, but we couldn't fully confirm it.",
  "verify.pop.headline.review": "Something doesn't line up. Parts of this program may be missing.",
  "verify.pop.complete": "Every requirement on the catalog page was read",
  "verify.pop.plan": "Matches the catalog's sample four-year plan",
  "verify.pop.planNA":        "This kind of program doesn't publish a four-year plan",
  "verify.pop.planMissing":   "No four-year plan published, though most majors have one",
  "verify.pop.courses": "Every course listed here can be ticked off in the planner",
  "verify.pop.total": "The catalog states a total credit count",
  "verify.pop.totalFromPlan":  "The credit total came from the sample plan, not a stated requirement",
  "verify.pop.check.duplicate-section-titles": "Two sections share a name and get merged",
  "verify.pop.check.duplicate-concentration-titles": "Two concentrations share a name",
  "verify.pop.check.internal-satisfiability": "A section can never be completed as written",
  "verify.pop.check.choose-marker-leak": "Some requirements could not be interpreted",
  "verify.pop.check.empty-program": "No requirements could be read for this program",
  "verify.pop.totalNone": "The catalog states no total credit count",
  "verify.pop.totalVariable": "The catalog states the total credit count varies",
  "verify.pop.caveat": "This checks that we copied the catalog correctly — not that the catalog is correct. Always confirm with your advisor.",
  "verify.pop.openCatalog":  "Open the catalog page",
  "verify.detail.planMissingCourse": "{course} — the catalog's four-year plan includes it, but no requirement here asks for it",
  "verify.detail.planLikelyElective": "{course} — in the four-year plan, but outside this program's subjects, so likely an elective",
  "verify.detail.unknownCourse": "{course} — missing from our course list, so this requirement can't be ticked off here",
  "verify.detail.unreadSection": "\"{section}\" — this section is on the catalog page but not shown here",
  "verify.pop.check.unenumerated-sections": "Some requirements list no courses",
  "verify.detail.unenumeratedSection": "\"{title}\" ({sh} SH) — the catalog gives the credit but never lists which courses count, so this one can't be ticked off here",
  "verify.detail.duplicateSection": "\"{title}\" appears more than once",
  "verify.detail.duplicateConc": "\"{title}\" is listed twice — only the first can be chosen",
  "verify.detail.impossibleSection": "\"{title}\" — every course it accepts is already claimed by another requirement",
  "verify.detail.totalFromPlan": "{n} SH is what that one sample path adds up to; the real minimum may be lower",
  "verify.detail.noTotal": "Progress here counts requirements, not credits — check the total with your advisor",
  "verify.detail.variableTotal": "The catalog says this total varies by student rather than giving a number — your advisor sets yours",
  "verify.detail.noPlanUnusual": "Almost every major publishes one, so its absence here is unusual",
  "verify.detail.markerLeak": "A \"choose N of the following\" rule was left unresolved — treat that section as unreliable",
  "verify.detail.emptyProgram": "The catalog page may have changed shape — treat this program as unavailable",
  "grad.loading":           "Loading\u2026",
  // Says only what it can prove. Sections below read placements and cannot see
  // a reservation, so one the student has reserved two cards for still reads
  // "0/2" \u2014 this stops that being read as "not planned".
  "grad.reserved.note":     "Your plan holds {cards} placeholders ({sh} SH) you haven\u2019t chosen yet.",
  "grad.empty":             "Search for your major above\nto check graduation requirements\nagainst your current plan.",
  "grad.programSelection": "Program Selection",
  "grad.row.title":        "Graduation",
  "grad.row.button":       "Graduate!",
  "grad.row.done":         "Graduated",
  "grad.row.undo":         "click to undo",
  "grad.row.summer.ceremony": "Summer graduates usually walk in the Spring ceremony before.",

  // Grad requirement phrases
  "grad.allOf": "All of ({count}/{total})",
  "grad.oneOf": "One of ({count}/{total})",
  "grad.requiresOutOf": "Requires {count} out of {total}",
  // Attribution for prose quoted straight from the catalog. The label is
  // translated; the sentence under it never is — it is the registrar's wording
  // and paraphrasing it would make us the author of a rule we only copied.
  "grad.fromCatalog": "From the catalog",
  // Phone only. The panel is a ~66px rail there — narrow enough that the
  // section title is dropped entirely — and "From the catalog" needs ~67px.
  "grad.fromCatalogShort": "Catalog",
  // Hover text on the dashed box. It must say we cannot CHECK this — not that
  // it is done, and not that it is failed — and point at who actually knows.
  "grad.notCheckable": "The catalog never lists which courses count here, so this cannot be ticked off automatically. Your advisor is the authority.",
  "grad.fromPool": "{sat}/{req} SH from elective pool",

  // ── Course card / info panel ───────────────────────────────────
  "course.no.title":              "No title",
  "course.avail.badge":           "⚠ offered?",
  "course.badge.prereq":          "! prereq",
  "course.badge.prereq.order":    "! order",
  "course.badge.coreq.alone":     "! coreq",
  "course.badge.coreq.sep":       "⚡ coreq",
  "course.badge.retired":         "⚠ retired",
  "course.tooltip.prereq.order":  "Prerequisite is in the same or a later term",
  "course.tooltip.prereq.missing":"Prerequisite not yet placed in plan",
  "course.badge.prereq.grade":    "! grade",
  "course.badge.gpa.gate":        "! GPA",
  "course.badge.standing":        "{standing}?",
  "course.tooltip.standing":      "Banner restricts every section to {standing} standing, which needs {need} earned credits. This plan reaches {have} by this term's registration — credits from this term itself don't count. Standing is earned by credits, so a heavier load or summer courses can fix it; check with your advisor.",
  "course.tooltip.prereq.grade":  "An entered grade doesn't meet this course's prerequisite minimum",
  "course.tooltip.gpa.gate":      "This course requires a {gpa} GPA; the grades you entered are below it",
  "course.grade.tooltip":         "Enter your grade (optional)",
  "grade.pop.title":              "GRADE",
  "grade.pop.letters":            "Letter grade",
  "grade.pop.other":              "Other outcomes",
  "grade.desc.S":                 "Satisfactory — pass/fail pass: credit earned, no effect on GPA",
  "grade.desc.U":                 "Unsatisfactory — pass/fail fail: no credit",
  "grade.desc.T":                 "Transfer — counts for credit and requirements, but not toward GPA",
  "grade.desc.I":                 "Incomplete — unfinished work; becomes a real grade later",
  "grade.desc.W":                 "Withdrawn — left the course: no credit, no GPA effect",
  "grade.clear":                  "Clear grade",
  "review.title":                 "{term} — how did it go?",
  "review.optional":              "Every field is optional",
  "review.col.course":            "Course",
  "review.col.grade":             "Grade",
  "review.col.instructor":        "Your instructor",
  "review.col.difficulty":        "Difficulty",
  "review.col.hours":             "Hours/week",
  "review.instructor.none":       "Not sure",
  "review.difficulty.1":          "Very easy",
  "review.difficulty.2":          "Easy",
  "review.difficulty.3":          "Moderate",
  "review.difficulty.4":          "Hard",
  "review.difficulty.5":          "Very hard",
  "review.hours.help":            "Includes class, assignments, projects, exam prep.",
  "review.difficulty.help":       "How hard it felt — not how long it took.",
  "review.hours.clear":           "Clear hours",
  "review.hours.unit":            "h",
  "consent.title":                "Share what this course cost you?",
  "consent.intro":                "NU Map can pool your hours and difficulty answers with other students', so the next person can see what a course really takes before they register. It's off until you say yes.",
  "consent.point.grades":         "Your grades are never sent — they stay on this device.",
  "consent.point.anon":           "No name, no account, no device ID, and no record of when you answered.",
  "consent.point.unlinked":       "Your ratings for different courses can't be linked back together — not even by us.",
  "consent.point.aggregate":      "Only averages are published, and only once at least five people have answered.",
  "consent.point.stop":           "You can stop any time in Settings, and clear any rating you've given.",
  "consent.verify":               "NU Map is open source, so you can check all of this.",
  "consent.policy":               "Privacy policy",
  "consent.decline":              "No thanks",
  "consent.accept":               "Share",
  "header.settings.shareratings.name": "Contribute course ratings",
  "header.settings.shareratings.on":   "Contribute course ratings: on",
  "header.settings.shareratings.off":  "Contribute course ratings: off",
  "tip.shareratings":             "Pools your hours and difficulty answers anonymously so other students can see them. Your grades are never sent, and your ratings can't be linked to each other. Off stops sharing; your own entries stay.",
  "review.difficulty.clear":      "Clear",
  "review.privacy":               "Your grades stay on this device. Difficulty and hours are sent anonymously — never your name, and never linked between courses.",
  "review.later":                 "Later",
  "review.save":                  "Done",
  "review.save.n":                "Share {n}",
  "review.straightline":          "You gave several courses the same answer — worth a second look before sharing.",
  "review.page":                  "{page} / {pages}",
  "review.past.pick":             "Choose a term",
  "review.privacy.rateonly":      "Shared anonymously — never your name, and never linked between courses.",
  "review.btn.ask":               "Rate this course",
  "review.btn.finish":            "Finish rating",
  "review.btn.edit":              "Rated",
  "review.btn.tip":               "Add the hours per week and difficulty for the term you took this",
  "course.tooltip.coreq.alone":   "Corequisite partner is not placed; both must be in the plan",
  "course.tooltip.coreq.sep":     "Corequisite must be in the same term",
  "course.tooltip.retired":       "Northeastern's catalog no longer lists this course. Ask your advisor about a substitution.",
  // The other kind of retired course: one NO program requires, kept only so a
  // plan that already names it still resolves. The sentence above would be a
  // plain falsehood here, so this states the real reason and names the catalog
  // EDITION that last published it — the registrar's fact, not our scrape date.
  "course.tooltip.retiredUnion":  "Northeastern last published this course in the {edition} catalog. Ask your advisor about a substitution.",
  "course.star.save":             "Save course",
  "course.star.remove":           "Remove from saved",
  "course.tooltip.variable-sh":   "Variable credit: {min}–{max} {unit} (click to set)",
  "info.prereqs":                 "Prereqs:",
  "info.coreqs":                  "Coreqs:",
  "info.standing.title":          "Class standing:",
  "info.standing.min":            "{standing} standing or above",
  "info.standing.note":           "Every section of this course is restricted in Banner. Standing is earned by credits, not by terms elapsed, and Banner notes that not all restrictions apply to every student — check with your advisor.",
  "info.restrictions.title":      "Restrictions",
  "info.restrictions.head.only":     "Open only to",
  "info.restrictions.head.notOpen":  "Not open to",
  "info.restrictions.head.alsoReq":  "Also required",
  "info.restrictions.head.someOnly": "Some sections open only to",
  "info.restrictions.head.someNot":  "Some sections closed to",
  "info.restrictions.head.someReq":  "Some sections also require",
  "info.restrictions.someHint":   "You only need one section you fit, not all of these.",
  "info.restrictions.sectionsFrac": "{n} of {total}",
  "info.restrictions.more":      "show {n} more",
  "info.restrictions.less":      "show fewer",
  "info.restrictions.source":     "From Banner’s Restrictions tab for the term shown. Northeastern notes that not all restrictions apply to every student.",
  "info.restrictions.note":       "The registrar’s own enrolment restrictions, read from Banner for the term named. A later term may differ, and Northeastern states that not all restrictions apply to every student — check with your advisor before relying on this.",
  // Banner's own nouns, verbatim. These read oddly alone ("Attributes") and
  // were once softened to "Class standing" / "Student attributes" / "Signature
  // required" — but the softening is what made them unreadable, because the
  // heading is only half a sentence. Restored to the registrar's wording, which
  // works because the FULL sentence is now printed around them.
  "info.restrictions.name.Classes":        "Classes",
  "info.restrictions.name.Majors":         "Majors",
  "info.restrictions.name.Programs":       "Programs",
  "info.restrictions.name.Concentrations": "Concentrations",
  "info.restrictions.name.Degrees":        "Degrees",
  "info.restrictions.name.Colleges":       "Colleges",
  "info.restrictions.name.Departments":    "Departments",
  "info.restrictions.name.Campuses":       "Campuses",
  "info.restrictions.name.Attributes":     "Attributes",
  // Banner prints this one WITHOUT a sentence — just "Special Approvals:" —
  // so `kind.info` stays a bare label and this keeps the registrar's noun.
  "info.restrictions.name.Special Approvals": "Special Approvals",
  "info.coopPrep.title":          "Before co-op:",
  "info.coopPrep.body":           "Every one of the {count} published plans that includes this course places it before the first co-op.",
  "info.coopPrep.note":           "Northeastern does not state this as a prerequisite anywhere, so this is read from the departments' own published plans of study. Whether your program requires it before your co-op is a question for your advisor.",
  "standing.FR":                  "First-year",
  "standing.SH":                  "Sophomore",
  "standing.JR":                  "Junior",
  "standing.SR":                  "Senior",
  "info.prereq.condition.met":      "Met automatically — this plan is a graduate program",
  "info.relationships.title":     "UNLOCKS",
  "info.offered.title":           "AVAILABILITY",
  "info.offered.schedule":        "TYPICALLY MEETS",
  "info.prof.title":              "INSTRUCTORS",
  "info.prof.share":              "% = avg. share of students taught",
  "info.prof.ratemyhusky":        "View {name} on RateMyHusky",
  "info.repeat.unlimited":        "Can be repeated without limit",
  "info.repeat.limited":          "Can be taken up to {n} times",
  "info.repeat.planned":          "PLANNED IN",
  "info.repeat.cycle":            "Click to cycle through them",
  "bank.repeat.title":            "Planned {used} of {max} times",
  "info.offered.pending":         "Offered: seat data not yet available (final numbers arrive after the term ends)",
  "info.offered.async":           "Online / no set meeting time",
  "info.offered.weekdays":        "M,T,W,Th,F",
  "info.offered.weekend":        "Sa,Su",
  "info.offered.hint":            "Click a box to override: \u2713 always offered \xb7 \u2715 never.",
  "info.offered.nodata":          "No Banner data for this course. Click a box to override: \u2713 offered \xb7 \u2715 not.",
  "info.offered.pop.enrolled":    "enrolled",
  "info.offered.pop.seats":       "seats",
  "info.offered.pop.open":        "open",
  "info.offered.pop.section":     "section",
  "info.offered.pop.sections":    "sections",
  "info.offered.pop.packed":      "packed",
  "info.offered.pop.open2":       "wide open",
  "info.offered.pop.avgDesc":     "avg. open seats per section",
  "info.offered.pop.online":      "online",
  "info.offered.pop.other":       "other",
  "info.offered.pop.basis":       "Share of enrolment, all recorded terms.",
  "info.drag.title":              "drag to place",
  "info.back.title":              "Back to {code}",

  // ── Header ─────────────────────────────────────────────────────
  "header.courses.count":         "{n} courses",
  "header.donate":                "donate",
  "header.donate.title":          "Support NU Map's hosting and development",

  // ── Donate modal ───────────────────────────────────────────────
  "donate.title":                 "Support NU Map",
  "donate.subtitle":              "Built by two students.",
  "donate.qr.hint":               "Scan with your phone to pay in seconds — no account needed.",
  "donate.fast":                  "Donate",
  "donate.close":                 "Close",
  "header.credits.done":          "{n} {unit} \u2713",
  "header.credits.placed":        "{n} {unit} placed",
  "header.settings.theme.light":  "\u2600 Light",
  "header.settings.theme.dark":   "\ud83c\udf19 Dark",
  "header.plans.title":           "SAVED PLANS",
  "header.plan.new":              "+ New plan",
  "header.plan.default":          "Plan",
  "header.plan.group.undergrad":  "Undergraduate",
  "header.plan.group.graduate":   "Graduate",
  "header.plan.rename.title":     "Rename",
  "header.plan.rename.prompt":    "Rename plan:",
  "header.plan.new.prompt":       "New plan name:",
  "header.plan.new.title":        "New plan",
  "header.plan.new.name":         "NAME",
  "header.plan.new.create":       "Create plan",

  // ── Plan folders / library ──
  "folders.title":                "Plan Library",
  "folders.manage":               "Manage…",
  // Count phrases are composed, not interpolated into a sentence: "1 plans" is
  // wrong in several of our locales and the single-item case is the common one.
  "folders.n.plan":               "1 plan",
  "folders.n.plans":              "{n} plans",
  "folders.n.folder":             "1 folder",
  "folders.n.folders":            "{n} folders",
  "folders.and":                  "{a} and {b}",
  "folders.close":                "Close",
  "folders.newFolder":            "New folder",
  "folders.newName":              "untitled folder",
  "folders.root":                 "Top level",
  "folders.select":               "Select",
  "folders.selectDone":           "Done",
  "folders.selected":             "{n} selected",
  "folders.moveTo":               "Move to…",
  "folders.dropRoot":             "Drop here to move to the top level",
  "folders.newPlanIn":            "in {path}",
  "folders.hint":                 "Right-click for more",
  "folders.hint.touch":           "Touch and hold for more",
  "folders.empty":                "No plans yet.",
  "folders.expand":               "Expand",
  "folders.collapse":             "Collapse",
  "folders.search.placeholder":   "Search plans, or folder/name…",
  "folders.search.empty":         "No plans match “{q}” — searched {plans} plans in {folders} folders.",
  "folders.search.noMatch":       "No plans match",
  "folders.sort.label":           "Sort by",
  "folders.sort.name":            "Name",
  "folders.sort.recent":          "Recent",
  "folders.sort.manual":        "None",
  "folders.sort.student":         "Student",
  "folders.meta.matched":         "{n} of {total}",
  "folders.meta.studentAnd":      "{student} · {major}",
  "folders.io.export":            "Export",
  "folders.io.exportAll":         "Export the whole library",
  "folders.io.import":            "Import",
  "folders.io.importTitle":       "Add plans from files. Nothing you have is replaced.\n• Plan files (.json) from Save JSON or Export. Select several at once.\n• A library export, as a .zip or one .json bundle, folders included.\n• A degree audit plan PDF from uAchieve. You review what was read, then it becomes a new plan. Read only in your browser, never uploaded.",
  "folders.io.asFiles":           "One file per plan (.json)",
  "folders.io.asZip":             "Keep folders (.zip)",
  "folders.io.asJson":            "One bundle (.json)",
  "folders.io.someFailed":        "{n} file(s) couldn’t be read.",
  "folders.io.err.notzip":        "That .zip couldn’t be opened.",
  "folders.io.err.unsafe":        "That .zip contains unsafe file paths.",
  "folders.io.exported":          "Exported {n} plans.",
  "folders.io.exportedOne":       "Saved the plan to your downloads.",
  "folders.io.exportedFolder":    "Saved {n} plans into that folder, one file each.",
  "folders.io.exportedZip":       "Saved {n} plans as one .zip — unzip it for a file per plan.",
  "folders.io.imported":          "Imported {n} plans. ⌘Z to undo.",
  "auditImport.title":            "Import a degree audit plan",
  "auditImport.privacy":          "Read in this browser and never uploaded. Your name and NUID are not kept.",
  "auditImport.reading":          "Reading…",
  "auditImport.err.pdf":          "This PDF couldn’t be read. Paste the text of your audit below instead.",
  "auditImport.err.encrypted":    "This PDF is password-protected. Paste the text of your audit below instead.",
  "auditImport.err.notAudit":     "No courses were found. Is this a degree audit plan?",
  "auditImport.summary":          "{placed} courses go into terms, {incoming} into {incomingLabel}, {coops} co-op(s).",
  "auditImport.summaryGrades":    "{n} grade(s)",
  "auditImport.name":             "Plan name",
  "auditImport.defaultName":      "Degree audit plan",
  "auditImport.entryGuess":       "The audit doesn’t say when you started, so this is a guess. Please check it: it decides which catalog year your requirements come from.",
  "auditImport.programs":         "Programs",
  "auditImport.programSkip":      "Don’t set this program",
  "auditImport.programNone":      "Not found in this catalog year. You can choose it later.",
  "auditImport.issue.unresolved": "{code} {title} isn’t in the catalog.",
  "auditImport.issue.leaveOut":   "Leave it out",
  "auditImport.issue.unread":     "{n} line(s) looked like courses but couldn’t be read:",
  "auditImport.issue.pastPlanned": "{n} planned course(s) sit in terms that have already started and aren’t on your record, so they were left out:",
  "auditImport.issue.alreadyTaken": "{n} planned course(s) were already taken, so they were left out:",
  "auditImport.issue.keepRepeats": "Keep them as retakes",
  "auditImport.issue.noTerm":     "{n} course(s) on your record have no term, so they went into {incoming}.",
  "auditImport.issue.coop":       "The audit doesn’t say how long your co-ops last. {n} were sized from the terms around them; check their length.",
  "auditImport.issue.duplicate":  "Planned twice, kept once:",
  "auditImport.issue.beforeEntry": "Before your entry term, so placed in {incoming}:",
  "auditImport.issue.titleDiffers": "The audit’s title differs from the catalog’s. The course code was used:",
  "auditImport.issue.summerFull": "Full-summer courses were placed in Summer A.",
  "auditImport.issue.unplaceable": "These terms have no place in the calendar, so their courses weren’t placed:",
  "auditImport.issue.concentration": "The concentration “{title}” isn’t set automatically. Choose it in the major panel.",
  "auditImport.issue.extraPrograms": "A plan holds two majors. Not set: {titles}",
  "auditImport.issue.notCourse":  "Not courses, so skipped:",
  "auditImport.paste.title":      "Add your audit page (optional)",
  "auditImport.paste.titleFallback": "Paste your audit page",
  "auditImport.paste.help":       "The plan PDF doesn’t say when past courses were taken. Open your degree audit, click Expand All, select everything, copy, and paste it here.",
  "auditImport.paste.fallback":   "Open your degree audit or plan, click Expand All, select everything, copy, and paste it here.",
  "auditImport.paste.apply":      "Read pasted text",
  "auditImport.cancel":           "Cancel",
  "auditImport.import":           "Create plan",
  "folders.io.importedRoot":      "Imported {n} plans at the top level — too deeply nested to file in one folder.",
  "folders.io.importedFolder":    "Imported {date}",
  "folders.io.err.json":          "That file isn’t valid JSON.",
  "folders.io.err.kind":          "That isn’t a library file. To open a single plan, use Input/Output.",
  "folders.io.err.version":       "That library file came from a different version.",
  "folders.io.err.shape":         "That library file is missing the plans it should contain.",
  "folders.io.err.empty":         "That library file has no plans in it.",
  "folders.io.err.ids":           "That library file has repeated ids — it may be corrupt.",
  "folders.io.err.plandata":      "That library file has a plan with no data in it.",
  "folders.io.err.read":          "Couldn’t read that file.",
  "folders.io.err.write":         "Couldn’t save the imported plans.",
  "folders.io.err.noplans":       "Nothing to export — select at least one plan.",
  "folders.io.err.quota":         "Not enough browser storage left to import that library.",
  "folders.assign.title":         "Assign “{name}” to a student",
  "folders.assign.titleN":        "Assign {n} plans to a student",
  "folders.assign.existing":      "Assigned before",
  "folders.assign.noMatch":       "No match — this will be a new student.",
  "folders.assign.isNew":         "“{name}” is a new student.",
  "folders.assign.placeholder":   "Student name",
  "folders.assign.note":          "Stays on this device — a student’s name is never included in a shared plan.",
  "folders.assign.confirm":       "Assign",
  "folders.assign.clear":         "Clear",
  "folders.assign.short":         "Assign…",
  "folders.menu.open":            "Open",
  "folders.menu.rename":          "Rename",
  "folders.menu.duplicate":       "Duplicate",
  "folders.menu.assignStudent":   "Assign student…",
  "folders.menu.newFolder":       "New folder",
  "folders.menu.newFolderWithSel": "New folder with selection",
  "folders.menu.newPlanHere":     "New plan here",
  "folders.menu.moveTo":          "Move to",
  "folders.menu.noFolders":       "No folders yet",
  "folders.menu.delete":          "Delete",
  "folders.menu.deleteN":         "Delete {n} items",
  "folders.move.err.cycle":       "A folder can’t be moved inside itself.",
  "folders.move.err.depth":       "Folders can only nest {max} levels deep.",
  "folders.move.err.self":        "That’s already where it is.",
  "folders.delete.err.last":      "You must keep at least one plan.",
  "folders.delete.question":      "Delete “{name}”?",
  "folders.delete.questionN":     "Delete {n} items?",
  "folders.delete.alsoRemoves":   "This also removes {items}.",
  // The durable guarantee, not the transient one: ⌘Z works, but the undo stack
  // is in memory, so naming it as THE recovery was a promise that a reload broke.
  "folders.delete.undo":          "Deleted plans stay in the trash for {days} days.",
  "folders.delete.confirm":       "Delete",
  "folders.delete.cancel":        "Cancel",
  "folders.trash":                "Trash",
  "folders.trash.title":          "Plans you deleted recently",
  "folders.trash.heading":        "Recently deleted",
  "folders.trash.note":           "Deleted plans are kept for 30 days. Restoring puts one back at the top level; ⌘Z returns it to where it was.",
  "folders.trash.restore":        "Restore",
  "folders.trash.restored":       "Restored “{name}”.",
  "folders.trash.daysLeft":       "{n}d left",
  "folders.trash.err":            "That plan’s data is no longer available.",
  "folders.undo":                 "Undo",
  "folders.redo":                 "Redo",
  "folders.undo.none":            "Nothing to undo.",
  "folders.redo.none":            "Nothing to redo.",

  // ── Onboarding (first-run setup panel) ──
  "onboard.cohort.title":         "Welcome to {app}",
  "onboard.cohort.sub":           "Set your cohort dates so the planner can track your progress accurately.",
  "onboard.studentType":          "STUDENT TYPE",
  "onboard.program.title":        "Your program",
  "onboard.program.sub":          "Add your major and minors so the requirement audit knows what to track. You can change these anytime.",
  "onboard.program.sub.grad":     "Add your major so the requirement audit knows what to track. You can change it anytime.",
  "onboard.program.major":        "MAJOR",
  "onboard.program.major2":       "SECOND MAJOR",
  "onboard.program.major2.add":   "+ Add a second major",
  "onboard.program.minors":       "MINORS",
  "onboard.program.skip":         "No major yet? Skip this. You can set it anytime from the requirements panel.",
  // "Sample plan" is the catalog's own term for these ("Sample Plan of Study").
  // The counts matter: half of one names no course, so a label promising just
  // "a plan" leaves the student facing a wall of blanks they did not expect.
  "onboard.sampleplan.label":     "Start from your department's sample plan",
  "onboard.sampleplan.counts":    "adds {courses} courses and {placeholders} placeholders you'll choose later",
  "onboard.sampleplan.loading":   "checking what it includes…",
  "onboard.sampleplan.which":     "Which version?",
  "onboard.back":                 "Back",
  "onboard.next":                 "Next",
  "onboard.skip":                 "Skip",

  // ── Feature tour ──
  "tour.step.1.title":  "Track your degree",
  "tour.step.1.body":   "Pick your major(s) and minor(s), then track your degree requirements and NUPath.",
  "tour.step.2.title":  "Search & add courses",
  "tour.step.2.body":   "Search the full catalog, filter by term offered, level, or professor, and drag courses into your planner.",
  "tour.step.3.title":  "Add work experience",
  "tour.step.3.body":   "Drop co-ops and internships into your planner, and note the company and your role.",
  "tour.step.4.title":  "See prerequisites",
  "tour.step.4.body":   "Select a course to trace its prerequisites and everything it unlocks.",
  "tour.step.5.title":  "Explore a course",
  "tour.step.5.body":   "Open a course for its attributes, prerequisites, description, past instructors, and recent availability.",
  "tour.step.6.title":  "Plans, export & share",
  "tour.step.6.body":   "Build multiple plans, then share or download them from Input/Output, including a PDF export.",
  "tour.step.7.title":  "Your language",
  "tour.step.7.body":   "Switch NU Map to any of {n} languages from Settings.",
  "tour.done":          "Done",
  "tour.wrap.title":    "You’re all set",
  "tour.wrap.body":     "Your planner is ready. Start building your schedule.",
  "tour.wrap.start":    "Start planning",
  "tour.wrap.about":    "About & data sources",
  "tour.replay":        "Take the tour",
  "tour.step.aria":     "Step {n}",
  "header.plan.delete.confirm":   "Delete \u201c{name}\u201d?",
  "header.io.share.title":        "Copy a link to a snapshot of this plan",
  "header.io.share.locale.title": "Language for recipient",
  "header.io.share":              "Snapshot link",
  "header.io.share.done":         "Link copied!",
  "header.io.share.error":        "Could not copy link.",
  //   "header.io.share.confirm":      "Load the shared plan? It will open as a new plan alongside your existing ones.",
  "header.io.group.share":        "Send a copy",
  "header.io.group.export":       "Export",
  "header.io.group.file":         "File",
  "header.io.code.share":         "Share",
  "header.io.code.send.title":    "Send a copy of this plan with a short code. The recipient types it into their own NU Map. One use, valid 10 minutes",
  "header.io.code.copy.title":    "Click to copy the code",
  "header.io.code.cancel.title":  "Cancel this code",
  "header.io.code.error":         "Something went wrong. Try again.",
  "header.io.code.load":          "Load",
  "header.io.code.load.title":    "Load a plan shared with a code",
  "header.io.code.pickedup":      "Picked up!",
  "header.io.code.notfound":      "Code not found or expired.",
  "header.io.code.ratelimited":   "Slow down a little. You can make another code in {time}.",
  "header.io.code.toomanylive":   "Too many of your codes are still unclaimed. The oldest expires in {time}.",
  "header.io.code.busy":          "Sharing is at full capacity right now. Try again later.",
  "header.io.code.confirm":       "Load shared plan “{name}”? It will open as a new plan alongside your existing ones.",
  "header.io.code.confirm.note":  "The code has already been used up, so declining discards this plan. Ask for a new code to try again.",
  "header.io.code.confirm.no":    "Discard",
  "header.io.code.loading":       "Opening the shared plan…",
  "header.io.code.scanfailed":    "Ask the sender to share again. A code lasts 10 minutes and works once.",
  "header.io.qr":                 "Scan to open",
  "header.io.qr.enlarge":         "tap to enlarge",
  "header.io.qr.scan":            "Scan to open this plan",
  "header.io.qr.close":           "Close",
  "header.io.copy.title":         "Copy the plan, any conflicts, and what is still outstanding, for an advisor or an AI assistant",
  "header.io.copy":               "Copy plan",
  "header.io.copy.desc.title":    "Copy every placed course's catalog description. Only needed if the reader cannot open links",
  "header.io.copy.desc":          "Copy descriptions",
  "header.io.export.pdf.title":   "Export PDF",
  "header.io.export.pdf":         "Export PDF",
  "header.io.export.json.title":  "Save plan",
  "header.io.export.json":        "Save JSON",
  "header.io.import.json.title":  "Load plan",
  "header.io.import.json":        "Load JSON",
  "header.io.import.audit":       "Load degree audit PDF",
  "info.catalog.link":            "Catalog ↗",
  "info.ratemyhusky.link":        "RateMyHusky ↗",
  "info.ratemyhusky.title":       "Course ratings & reviews on RateMyHusky",
  "header.io.copy.done":          "Plan copied to clipboard!",
  "header.io.copy.desc.done":     "Course descriptions copied to clipboard!",
  "header.reset.title":           "Reset all placements",
  "header.reset.confirm":         "Reset all placements?",
  "header.about.title":           "About & disclaimer",
  "header.settings.save.on":      "Saving on",
  "header.settings.save.off":     "Saving off",
  "header.settings.violations.on":  "Error lines: on",
  "header.settings.violations.off": "Error lines: off",
  "header.settings.depth":          "Prereq tree",
  "header.settings.depth.prereq":   "Prerequisites",
  "header.settings.depth.unlock":   "Unlocks",
  "header.settings.depth.max":      "Max",
  "header.settings.depth.hint":     "How many hops the highlight follows from a selected course: upstream (prerequisites) and downstream (unlocks).",
  "header.settings.collapse.on":  "Collapse other credits: on",
  "header.settings.collapse.off": "Collapse other credits: off",
 "header.settings.privategrades.on":  "Grades hidden: on",
 "header.settings.privategrades.off": "Keep grades private: off",
  "header.settings.privatecoop.on": "Co-op details hidden: on",
  "header.settings.privatecoop.off": "Hide co-op details: off",
  "header.settings.contlogo.on":  "Co-op continuation logo: on",
  "header.settings.contlogo.off": "Co-op continuation logo: off",
  "header.settings.unlocks.on":   "Show children: on",
  "header.settings.unlocks.off":           "Show children: off",
  "header.settings.claude.section":  "CLAUDE",
  "header.settings.claude.on":       "On",
  "header.settings.claude.off":      "Off",
  "header.settings.claude.title":    "While on, Claude can read this plan and propose changes for your review. Turning it off blocks all plan access instantly; public course data stays available.",
  "header.settings.claude.auto.on":  "Auto-apply: on",
  "header.settings.claude.auto.off": "Auto-apply: off",
  "header.settings.claude.auto.hint": "review required",
  "header.settings.claude.auto.title": "Off (default): Claude can only propose changes for your review. On: Claude may apply changes directly (single undo entry).",

  // ── Info-tip popovers (the "?" explanations on non-obvious controls) ──
  "tip.translate": "Turn on to machine-translate course titles and descriptions into your language across the catalog and course panels. Some languages run instantly in the browser; others need a one-time ~890 MB download or an online service, then cache results.",
  "tip.clearcache": "Click to delete cached translation data (the downloaded model or already-translated text) and free space. The next translation is fetched fresh, so it also fixes a result that looked wrong.",
  "tip.save": "When on, your plan is saved in this browser and reopens automatically next visit. When off, nothing is saved, so closing the tab discards it.",
  "tip.violations": "When on, red lines appear on the planner board (where you slot your courses) wherever a course sits before a prerequisite or corequisite it needs. Turn off to hide them.",
  "tip.collapse": "When on, courses worth 2 credits or fewer (labs and other small courses) start collapsed into the \"other credits\" strip in each term on the board. Click that strip to expand them.",
  "tip.privategrades": "When on, all grades and your GPA are hidden on course cards and the stats panel, and left out of the plan file you download with Save, so you can show your plan to someone without revealing them. Share links, PDFs, and Claude never include grades either way. Grades aren't deleted and reappear when you turn this off.",
  "tip.privatecoop": "When on, your co-op's company, logo, and role are hidden on the board and left out of share links, files, PDFs, and Claude, so you can show your plan without revealing where you worked. The co-op block itself (type, dates, length) stays, and the details reappear when you turn this off.",
  "tip.unlocks": "When on, selecting a course lists its children (the courses that require it) in that course's details panel, on the right on desktop.",
  "tip.sticky.slots": "Courses keep their slot within the term (1st, 2nd…), so they shift to line up with your new cohort start.",
  "tip.sticky.dates": "Courses stay pinned to their term, so a class in Fall 2026 stays in Fall 2026 even if your cohort moves.",
  "tip.export.json": "Click to download your whole plan as a .json file, to back up or move to another device. Grades are included unless “Keep grades private” is on. Reopen it later with Load JSON.",
  "tip.import.json": "Click to open a .json file saved with Save JSON. It always loads as a new plan alongside your current ones, even one with the same name, so nothing you have is replaced.",
  "tip.import.audit": "Open a plan PDF downloaded from your degree audit (uAchieve). You review what was read, then it becomes a new plan, so nothing you have is replaced. Read only in your browser, never uploaded.",

  // ── Claude integration (settings, dot, pairing modal, proposal card) ──
  "claude.oauth.title": "Claude is requesting access",
  "claude.oauth.body": "A Claude conversation wants to connect to NU Map. Choose what it can access. You can pause or disconnect at any time in settings.",
  "claude.oauth.approve": "Approve",
  "claude.oauth.deny": "Deny",
  "claude.oauth.full.title": "Share my plan",
  "claude.oauth.full.desc": "Claude sees this plan and can propose changes. You review each one here first.",
  "claude.oauth.catalog.title": "Catalog only",
  "claude.oauth.catalog.desc": "Claude can search courses and programs. Your plan stays private.",
  "claude.oauth.error": "Could not complete the connection; the request may have expired. Go back to Claude and try connecting again.",
  "claude.connected":       "Connected",
  "claude.reconnecting":    "Reconnecting…",
  "claude.connect":         "Connect Claude…",
  "claude.connect.title":   "Optional: link Claude AI to help with planning. Off by default.",
  "claude.disconnect":      "Disconnect",
  "claude.disconnect.title":"Disconnects Claude, deletes all server-side data, and resets this plan's identity. Anything previously connected loses access; reconnect from scratch.",
  "claude.dot.active":      "Claude is connected to this plan",
  "claude.dot.paused":      "Claude is connected but paused (Off)",
  "claude.dot.down":        "Claude is linked but the connection is down",
  "claude.copy":            "Copy",
  "claude.copied":          "Copied!",
  "claude.modal.title":     "Connect Claude",
  "claude.modal.intro":     "Optional. Claude is the AI assistant Northeastern gives every student. Connect it and Claude can look up courses and requirements, see this plan once you approve, and suggest changes that you accept or reject here.",
  "claude.modal.head.web": "Connect Claude.ai",
  "claude.modal.tab.code": "Connect Claude Code",
  "claude.modal.web.1": "Open Claude (claude.ai or the Claude app).",
  "claude.modal.web.2": "In Claude, open Settings, then Connectors (or browse the Directory). Find NU Map and press Connect.",
  "claude.modal.web.3": "Claude will bring you back here. Press Approve and you are done.",
  "claude.modal.web.notlisted": "NU Map not listed? Northeastern has not turned it on yet.",
  "claude.modal.code.1": "Run this in your terminal:",
  "claude.modal.code.2": "In a Claude Code terminal session, type /mcp, select nu-map, then Authenticate.",
  "claude.modal.code.3": "Your browser opens back here. Press Approve, and you are done.",
  "claude.modal.adv.title": "Developer options",
  "claude.modal.dev.2": "Ask Claude to connect to your NU Map. It will show a 6-character code.",
  "claude.modal.dev.3": "Enter the code here:",
  "claude.modal.adv.pairing": "Manual pairing",
  "claude.modal.adv.hint": "For MCP clients without OAuth: add your personal URL below, then ask Claude to connect to your NU Map and enter the 6-character code it shows.",
  "claude.modal.reauth.note": "After a Disconnect, every Claude app reconnects separately. Relinking this website does not restore claude.ai or Claude Code. In Claude Code: type /mcp, pick nu-map, then Authenticate.",
  "claude.modal.code.placeholder": "ABC123",
  "claude.modal.step1.dev": "STEP 1: ADD THE NU MAP CONNECTOR (DEV)",
  "claude.modal.step1.dev.hint": "Local dev server. Add it in Claude Code: claude mcp add --transport http nu-map <URL>. This step grants access to public course data only.",
  "claude.modal.connect":    "Connect",
  "claude.modal.linked":     "Linked ✓",
  "claude.modal.error":      "Code not recognized (or expired; codes last 10 minutes). Ask Claude for a new one.",
  "claude.modal.reset": "Reset connection",
  "claude.modal.reset.hint": "Something stuck or out of sync? Reset gives this plan a fresh identity: every previously connected Claude loses access, the server deletes its data, and you reconnect from step 1.",
  "claude.modal.code.reset": "Reconnecting, or stuck on an old registration? Remove it first, then start from step 1:",
  "claude.modal.reset.code": "To fully reset on the Claude Code / VS Code side too, remove the server entry in a terminal, then re-add it from step 1:",
  "claude.modal.close":      "Close",
  "claude.card.title":       "Claude suggests a change",
  "claude.card.queue":       "{k} of {n}",
  "claude.card.inorder.title": "Proposals are decided in order. Go back to the first one to approve or reject.",
  "claude.card.noconflicts": "No new conflicts ({n} existing)",
  "claude.card.conflicts":   "Conflicts: {before} → {after}",
  "claude.card.stale":       "⚠ Your plan has changed since Claude proposed this. Review carefully.",
  "claude.card.preview":     "Preview",
  "claude.card.previewing":  "Previewing…",
  "claude.card.preview.title": "Show this change on the grid as translucent ghosts; nothing is applied",
  "claude.card.reject":      "Reject",
  "claude.card.approve":     "Approve",
  "claude.card.approveAll": "Approve all ({n})",
  "claude.card.approveAll.title": "Applies every queued proposal at once. One undo step reverses them all.",
  "claude.card.approve.title": "Applies as a single undo entry (Cmd+Z reverses all of it)",
  "claude.sem.fall":     "Fall",
  "claude.sem.spring":   "Spring",
  "claude.sem.sum1":     "Summer A",
  "claude.sem.sum2":     "Summer B",
  "claude.sem.summer":   "Summer",
  // Word order for "<season> <year>", per locale — see SemLabel.jsx.
  "sem.name.format":     "{season} {year}",
  "claude.sem.incoming": "Incoming Credit",
  "claude.act.add":            "Add {code} to {sem}",
  "claude.act.remove":         "Remove {code}",
  "claude.act.move":           "Move {code} to {sem}",
  "claude.act.placeout":       "Mark {code} as placed out",
  "claude.act.unplaceout":     "Remove placed-out status from {code}",
  "claude.act.sub":            "Substitute {from} for {to}",
  "claude.act.unsub":          "Remove substitution {from} → {to}",
  "claude.act.workterm.add":   "Add {type} ({n} mo) starting {sem}",
  "claude.act.workterm.remove":"Remove a work term",
  "claude.act.workterm.move":  "Move a work term to {sem}",
  "claude.act.workterm.update":"Update work-term details",
  "claude.act.major.set":      "Change major",
  "claude.act.major.clear":    "Clear major",
  "claude.act.major2.set":     "Change second major",
  "claude.act.major2.clear":   "Clear second major",
  "claude.act.conc.set":       "Set concentration: {label}",
  "claude.act.conc.clear":     "Clear concentration",
  "claude.act.minor.set":      "Change a minor",
  "claude.act.minor.clear":    "Clear a minor",
  "claude.act.studenttype":    "Switch plan type to {type}",
  "claude.act.bonus":          "Set incoming general credits to {n} SH",
  "claude.act.sh.set":         "Set {code} to {n} SH",
  "claude.act.sh.clear":       "Reset credits for {code}",
  "claude.act.offered":        "Override {code} offering in {sem}: {status}",
  "claude.act.offered.on":     "offered",
  "claude.act.offered.off":    "not offered",
  "claude.act.offered.auto":   "auto",
  "claude.act.entry":          "Set entry to {sem} {year}",
  "claude.act.grad":           "Set graduation to {sem} {year}",
  "claude.act.cursem":         "Set current term to {sem}",
  "claude.act.star":           "Star {code}",
  "claude.act.unstar":         "Unstar {code}",
  "claude.act.palette.add":    "Add {code} to the scratch pad",
  "claude.act.palette.remove": "Remove {code} from the scratch pad",
  "claude.act.plan.create":    "Create plan “{name}”",
  "claude.act.plan.rename":    "Rename a plan to “{name}”",
  "claude.act.plan.switch":    "Switch active plan",
  "claude.act.plan.delete":    "⚠ Delete a plan",
  "header.settings.tracking":             "NOW TRACKING",
  "header.settings.tracking.live":        "Live",
  "header.settings.tracking.manual":      "Manual",
  "header.settings.tracking.desc":        "Live follows today's date; Manual lets you click a term to set NOW.",
  "header.settings.tracking.toast":       "Now in:",
  "header.settings.zoom":                 "ZOOM",
  "header.settings.zoom.auto":    "auto",
  "header.settings.language":     "LANGUAGE",
  "header.settings.section.display": "DISPLAY",
  "header.settings.section.privacy": "PRIVACY",
  "header.settings.section.saving":  "SAVING",
  "header.settings.theme.name":         "Theme",
  "header.settings.save.name":          "Saving",
  "header.settings.violations.name":    "Error lines",
  "header.settings.collapse.name":      "Collapse other credits",
  "header.settings.privategrades.name": "Keep grades private",
  "header.settings.privatecoop.name":   "Hide co-op details",
  "header.settings.unlocks.name":       "Show children",
  "header.cohort.button.title":   "Set entry & graduation term",
  "header.cohort.title":          "COHORT DATES",
  "header.cohort.entry":          "ENTRY",
  "header.cohort.graduation":     "GRADUATION",
  "header.cohort.fall":           "Fall",
  "header.cohort.spring":         "Spring",
  "header.cohort.summer":         "Summer",
  "header.cohort.error":          "\u26a0 grad before entry",
  "header.links.title":           "LINKS",
  "header.io.button":             "Input/Output",
  "header.settings.button":       "Settings",
  "header.cohort.button":         "Cohort",
  "header.about.button":          "About",
  "header.cohort.sticky.label":   "\ud83d\udccc courses follow",
  "header.cohort.sticky.on":      "slots",
  "header.cohort.sticky.off":     "dates",
  "header.cohort.duration":       "~{yrs} yrs",
  "header.cohort.duration.summer": "~{yrs} yrs + summer",
  "header.coop.conflict.title":   "No course after your last work term",
  "header.coop.conflict.single":  "Nothing is planned after {label} before you graduate ({sem} {year}). At least one course has to follow your final co-op. Add a course after it, move the block, or adjust your graduation date.",

  // ── Relationship legend ────────────────────────────────────────
  "legend.prerequisite":              "Prereq",
  "legend.prerequisite-order":        "Prereq (wrong order)",
  "legend.prerequisite-grade":       "Prereq (grade)",
  "legend.corequisite":               "Coreq",
  "legend.substitution-prereq":       "Substituted prereq",
  "legend.substitution-prereq-order": "Substituted prereq (wrong order)",
  "legend.corequisite-viol":          "Misplaced",

  // ── Translation ────────────────────────────────────────────────
  "translation.toggle":             "Translate course content",
  "translation.toggle.hint.native": "Powered by Chrome AI (instant)",
  "translation.toggle.hint.wasm":   "~890 MB one-time download, then offline",
  "translation.toggle.hint.cached": "Model cached (works offline)",
  "translation.english.note":       "Course content in English",
  "translation.enable":             "Translate →",
  "translation.downloading":        "Downloading translation model…",
  "translation.progress.of":        "of",
  "translation.cancel":             "Cancel",
  "translation.cancel.title":       "Cancel model download",
  "translation.clear.cache":        "Clear cache",

  // ── Scratch pad ────────────────────────────────────────────────
  "palette.title":  "Scratch",
  "palette.empty":  "drag courses here",

  // ── Disclaimer modal ───────────────────────────────────────────
  "modal.subtitle":   "Student-built planning tool",
  "modal.dismiss":    "I understand, let me plan!",
  "modal.hint":       "Click outside or dismiss to continue.",

  // \u2500\u2500 Stats panel \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  "stats.button":                 "Stats",
  "stats.button.title":           "Plan insights: credits, composition, load, experience",
  "stats.title":                  "Plan Insights",
  "stats.close":                  "Close",
  "stats.empty":                  "Add courses to your plan to see stats.",
  "stats.footer":                 "Based on everything in your plan. Your academic advisor is the authority.",
  "stats.showAll":                "Show all {n} more",

  "stats.section.overview":       "Overview",
  "stats.section.composition":    "Composition",
  "stats.section.load":           "Credit Load",
  "stats.section.experience":     "Experience & Depth",

  "stats.overview.hint":          "Everything below reflects the courses in your plan, including incoming credit.",
  "stats.tile.planned":           "Total credits",
  "stats.tile.inclIncoming":      "{unit} \xb7 incl. {n} incoming",
  "stats.tile.courses":           "Total courses",
  "stats.tile.coursesSub":        "planned + taken",
  // Placed courses claimed by more than one program (two majors, a major and a
  // minor, two minors). Shown only with a program selected: with none there is
  // nothing to count against, and "0" would read as a finding about the plan.
  "stats.tile.multiProgram":      "Count twice",
  "stats.tile.multiProgramSub":   "courses in 2+ programs",
  "stats.tile.remaining":         "Credits left",
  "stats.nupath":                 "NUPath planned",
  "stats.comp.sky":               "Skyline Chart",
  "stats.comp.total":             "By level",
  "stats.comp.dept":              "By department",
  "stats.sky.exit":               "Exit skyline",
  "stats.sky.exit.title":         "Leave skyline view (Esc)",
  "stats.sky.fit":                "Fit every course on screen",

  "stats.dept.title":             "Credits by department",
  "stats.dept.value":             "{sh} {unit} \xb7 {n} classes",
  "stats.dept.gpa":        "{gpa} GPA, from {n} of {total} classes graded",
  "stats.dept.gpa.scale":  "scale {min}–{max}",
  "stats.level.title":            "Level distribution",
  "stats.level.tier":             "{tier}-level",
  "stats.level.gradline":         "Graduate",
  "stats.level.undergrad":        "Undergraduate",
  "stats.level.grad":             "Graduate",

  "stats.load.hint":              "Planned credits for every term from entry to graduation (Summer A + B merged). Co-op and empty terms carry no dot and aren’t counted in the average; co-op columns show the company logo.",
  "stats.load.legend.line":       "Planned credits",
  "stats.load.legend.coop":       "Co-op / work term",
  "stats.load.avg":               "Avg load",
  "stats.load.term":              "term",
  "stats.sem.short.fall":         "Fa",
  "stats.sem.short.spring":       "Sp",
  "stats.sem.short.summer":       "Su",

  "stats.work.title":             "Work experience",
  "stats.work.none":              "No co-ops or work terms placed yet.",
  "stats.work.terms":             "Work terms",
  "stats.work.months":            "Months",
  "stats.work.monthsSub":         "total",
  "stats.work.companies":         "Companies",
  "stats.chains.title":           "Longest prerequisite chains",
  "stats.chains.none":            "No prerequisite chains among placed courses.",
  "stats.chains.note":            "Depth counts only courses taken in-program. Transfer / incoming-credit courses are faded and don’t count.",
  "stats.chains.depth":           "{n} deep",
  "stats.chains.trace":           "Trace on grid",
};

export default { meta, strings };
