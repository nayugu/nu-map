// ═══════════════════════════════════════════════════════════════════
// uACHIEVE TEXT → AUDIT RECORD  (pure, no React, no I/O)
//
// Reads the text of NEU's degree audit tools into a record of what the
// document SAYS — no catalog, no plan, no app concepts. Two sources reach it:
//
//   PLAN EXPORT   the "Degree Audit Plan" PDF the uAchieve planner prints
//                 (header, a term-less "Completed Courses:" list, then one
//                 block per term). See pdfText.js for how the lines get here.
//   AUDIT PAGE    the audit itself, copied from the browser or saved as a PDF:
//                 one row per course take, `FL24  CS 1800  4.00  A-`, followed
//                 by its title. This is the only place a COMPLETED course's
//                 term, its grade and the catalog year appear at all.
//
// Both are read line by line by one classifier, so a student may hand us
// either or both (concatenated) and a variant we have never seen degrades line
// by line instead of all at once.
//
// ## The contract that makes it safe to be wrong
//
// Every line ends up in exactly one place: understood (`completed`, `terms`,
// `takes`, `header`, `requirements`), deliberately skipped (`ignored`, with a
// reason), or `unread`. An unread line that LOOKS like a course record — a
// course code beside a credit figure — is what the review screen shows as
// "we could not read this line". So a layout change we did not anticipate
// produces a visible list of lines, never a quietly shorter plan.
//
// ## Personal data
//
// The plan export prints the student's name and NUID. Both are recognised so
// they can be DROPPED here, at the first layer that sees them: no field of the
// record carries them, and a test holds that by serialising the record.
// ═══════════════════════════════════════════════════════════════════

/** A course code as uAchieve prints it: "CS  1990", "MATH1341", "CS 3000". */
const CODE = String.raw`([A-Z]{2,5})\s{0,3}(\d{4}[A-Z]?)`;
const CODE_RE = new RegExp(String.raw`\b${CODE}\b`);
const HOURS = String.raw`(\d+(?:\.\d+)?)(?:\s*-\s*\d+(?:\.\d+)?)?\s*(?:Hours?|Hrs?\.?|SH|Credits?|Cr\.?)`;

/** Plan export: `CS  1990 (4.0 Hours) Computer Science`. */
const PLAN_COURSE = new RegExp(String.raw`^${CODE}\s*\(\s*${HOURS}\s*\)\s*(.*)$`, "i");
/** Plan export, a record with no course code: `NO IB CREDIT (0.0 Hours) No description`. */
const PLAN_NONCOURSE = new RegExp(String.raw`^(.+?)\s*\(\s*${HOURS}\s*\)\s*(.*)$`, "i");

/**
 * A term heading. uAchieve pads "Fall  2026" with two spaces and the audit
 * page glues the hours on ("Spring 202617 Hours"), so both are read.
 */
// Every space inside a keyword is OPTIONAL. A PDF has no space characters to
// lose, only gaps between runs, and a reader that misjudges a gap joins words
// ("SummerSessionA2027"); a pattern that needs the space fails the whole line
// over typography. The year is four digits and the season list is closed, so
// nothing ambiguous is admitted by relaxing them.
const SEASON = String.raw`(Fall|Autumn|Spring|Winter|Summer(?:\s*Session)?(?:\s*(?:A|B|1|2|I|II|Full|One|Two))?|Full\s*Summer)`;
const TERM_HEAD = new RegExp(String.raw`^${SEASON}\s*(\d{4})\s*(?:\(\s*(\d+(?:\.\d+)?)\s*Hours?\s*\)|(\d+(?:\.\d+)?)\s*Hours?)?\s*$`, "i");

/**
 * Audit page take: `FL24 CS 1800 4.00 A-`, `SP25 CS 2500 0.00 B >X`,
 * `S124 MATH1341 4.00 T`. The grade column can be empty on a requirement
 * that only lists a course, and the flags are any of uAchieve's markers.
 */
const TAKE = new RegExp(String.raw`^(FL|FA|SP|S1|S2|SM|SU|WI)(\d{2})\s*${CODE}\s*(\d+\.\d+)\s*(.*)$`);

const SEPARATOR = /^[-_=*\s]{6,}$/;
// A list bullet, with or without the space after it ("-ENGW1111" when a PDF
// reader joined the runs). A dash before another dash is a separator rule,
// not a bullet, and is left for SEPARATOR.
const BULLET = /^(?:[-•·▪◦*](?=\s|[A-Za-z0-9(])\s*)+/;

/**
 * Header keys the plan export prints, and what each one is for. Matched
 * against the key with its spaces REMOVED, for the reason given at SEASON.
 */
const HEADER_KEYS = [
  [/^printed$/i, "printed"],
  [/^studentid$|^nuid$|^id$/i, "__personal"],
  [/^student(?:name)?$|^name$/i, "__personal"],
  [/^degreeauditplanname$|^planname$|^degreeauditplan$/i, "planName"],
  [/^program$|^major$|^degree$/i, "program"],
  [/^minor$/i, "minor"],
  [/^concentration$|^track$|^option$/i, "concentration"],
  [/^catalogyear$/i, "catalogYear"],
  [/^audit$/i, "auditCode"],
];

const HEADER_FIELD = /^([A-Za-z][A-Za-z ]{1,40}?)\s*:\s*(.*)$/;
/** A line shaped like one of HEADER_KEYS' fields, whatever its value. */
const isHeaderField = (text) => {
  const m = HEADER_FIELD.exec(text);
  return !!m && HEADER_KEYS.some(([re]) => re.test(squash(m[1])));
};
/**
 * Page chrome that carries the student's name in the same text run: the
 * audit page prints its logo's alt text glued to the name. Never kept.
 */
const IDENTITY_CHROME = /^Identifies\s*School\s*Logo/i;

/** "Completed Courses:" and the sections a variant might print beside it (spaces removed). */
const RECORD_SECTION = /^(completed|transfer|in-?progress|registered|current|taken|academichistory|prior)[a-z&/-]*courses?:?$|^courses?(completed|taken|inprogress):?$/i;
const ANY_COURSE_SECTION = /^[A-Za-z][A-Za-z /&-]{2,40}courses?\s*:\s*$/i;
const squash = (s) => s.replace(/\s+/g, "");

/**
 * Season words → semester type ids. Kept as the generic vocabulary (fall,
 * spring, sumA, sumB) rather than anything Northeastern-specific; the mapper
 * resolves them against the calendar port.
 */
export function seasonOf(word) {
  const w = String(word).toLowerCase().replace(/\s+/g, "");
  if (w === "fall" || w === "autumn") return "fall";
  if (w === "spring") return "spring";
  if (w === "winter") return "winter";
  if (/^summer(session)?(a|1|i|one)$/.test(w)) return "sumA";
  if (/^summer(session)?(b|2|ii|two)$/.test(w)) return "sumB";
  if (/^(summer(session)?full|fullsummer|summer(session)?)$/.test(w)) return "sumFull";
  return null;
}

/** Audit-page term codes. FL25 = Fall 2025, S225 = Summer 2 (B) 2025. */
const TERM_CODE_SEASON = { FL: "fall", FA: "fall", SP: "spring", S1: "sumA", S2: "sumB", SM: "sumFull", SU: "sumFull", WI: "winter" };

/** Grades as uAchieve prints them, sorted into what each one means. */
export function gradeKind(g) {
  const s = String(g ?? "").toUpperCase();
  if (!s) return "none";
  if (/^[A-D][+-]?$|^F$/.test(s)) return "letter";
  if (s === "S" || s === "U") return "letter";
  if (s === "T" || s === "TR") return "transfer";
  if (s === "W" || s === "I" || s === "NG") return "letter";
  if (s === "PL") return "planned";
  if (s === "RG" || s === "IP" || s === "RT") return "registered";
  if (s === "NR" || s === "NRS" || s === "NRT" || s === "NT") return "unknown";
  return "other";
}

const FLAG = /^(>[A-Z]|\(R\)|R|RP|IP|WA|\+\+?|PL|RG|NR)$/;

function clean(line) {
  return String(line ?? "")
    .replace(/[   ]/g, " ")
    .replace(/\t/g, "  ")
    .replace(/&amp;/g, "&")
    .replace(/[ ]{3,}/g, "  ")
    .trim()
    .replace(BULLET, "")
    .trim();
}

const codeOf = (subject, number) => ({ subject: subject.toUpperCase(), number: number.toUpperCase() });
const toNum = (s) => (s == null || s === "" ? null : parseFloat(s));

/**
 * Does an unread line look like a course record we failed to understand?
 * ANY line naming a course code. Codes are exact, so a code we did not read is
 * a course the student would lose without being told. The rule used to also
 * demand a credit figure, to keep prose ("students who place out of CS 2000…")
 * out of the list; that made a course line in an unfamiliar shape with no hours
 * vanish silently, which is the expensive failure. A stray sentence in the list
 * costs a glance. Measured on the one real plan export: 0 lines either way.
 */
function looksLikeRecord(text) {
  return CODE_RE.test(text);
}

/**
 * @param {string[]|string} input  lines (or one blob, split on newlines)
 * @returns {AuditRecord}
 *
 * @typedef {{subject:string, number:string}} CourseCode
 * @typedef {{
 *   sources: {planExport: boolean, auditPage: boolean},
 *   header: {printed: string|null, planName: string|null, programs: string[],
 *            minors: string[], concentrations: string[],
 *            catalogYear: {season: string, year: number}|null, auditCode: string|null},
 *   completed: {code: CourseCode, hours: number, title: string, line: number}[],
 *   terms: {season: string|null, label: string, year: number, hours: number|null,
 *           courses: {code: CourseCode, hours: number, title: string, line: number}[], line: number}[],
 *   takes: {season: string|null, year: number, termCode: string, code: CourseCode, hours: number,
 *           grade: string|null, flags: string[], title: string, line: number}[],
 *   requirements: {kind: 'minor'|'concentration', title: string, code: string|null, line: number}[],
 *   ignored: {line: number, text: string, reason: string}[],
 *   unread: {line: number, text: string}[],   // course-shaped lines we could not read
 *   unreadCount: number,                       // every unclassified line, shown or not
 *   lines: {line: number, text: string|null,   // every non-blank line, in order
 *           kind: 'course'|'repeat'|'title'|'heading'|'header'|'withheld'|'skipped'|'unread'|'hidden',
 *           code?: string, title?: string|null}[],   // code/title: course lines only
 * }} AuditRecord
 */
export function parseAuditText(input) {
  const raw = Array.isArray(input) ? input : String(input ?? "").split(/\r?\n/);
  const rec = {
    sources: { planExport: false, auditPage: false },
    header: { printed: null, planName: null, programs: [], minors: [], concentrations: [], catalogYear: null, auditCode: null },
    completed: [], terms: [], takes: [], requirements: [], ignored: [], unread: [], unreadCount: 0,
    lines: [],
  };

  /** 'header' | 'record' | 'term' | 'unknown-section' | 'audit' */
  let mode = "header";
  let term = null;
  let lastTake = null;       // an audit row whose title may be on the next line
  let skipTitle = false;     // a repeated row's title line, to be consumed
  let unknownSection = null;
  // Unread lines are COUNTED; only course-shaped ones keep their text. The
  // audit page prints the student's name in lines nothing here classifies
  // ("Identifies School Logo<name>"), so keeping every unread line verbatim
  // would carry it straight past the header rule that withholds it.
  const unread = (lineNo, text, suspicious) => {
    rec.unreadCount++;
    if (suspicious) rec.unread.push({ line: lineNo, text });
    mark(lineNo, suspicious ? "unread" : "hidden", suspicious ? text : null);
  };
  // Every line, in document order, as the importer read it — what "Show the
  // PDF as read" draws. The same privacy rule as `unread`: a line nothing
  // classifies and that names no course keeps NO text (`hidden`), because it
  // can never be a course this importer could take and it may be the name.
  // A course line also carries its parsed code and printed title (`ref`, read
  // once parsing ends: an audit-page title arrives on the NEXT line).
  const mark = (line, kind, text, ref = null) => { rec.lines.push({ line, kind, text, ref }); };

  const takeKeys = new Set();

  for (let i = 0; i < raw.length; i++) {
    const text = clean(raw[i]);
    const lineNo = i + 1;
    if (!text) continue;

    // A title line follows an audit row; anything that parses as something
    // else is not a title, and the row simply keeps an empty one. The title of
    // a repeated row is the same title again, so it is consumed and dropped.
    // Identity is withheld WHEREVER it appears, before any rule that keeps
    // text. A header field or the logo line that a reordered PDF puts after
    // an audit row would otherwise be read as that row's title and kept.
    if (IDENTITY_CHROME.test(text)) { lastTake = null; skipTitle = false; unread(lineNo, text, false); continue; }

    if (lastTake || skipTitle) {
      const t = lastTake; lastTake = null;
      const wasSkip = skipTitle; skipTitle = false;
      const isTitle = !TAKE.test(text) && !/^Requirement:/i.test(text) && !TERM_HEAD.test(text)
        && !isHeaderField(text)
        && !/Sub-Requirement|^Course List:|^ADVISOR USE:/i.test(text);
      if (isTitle) {
        if (t) t.title = text;
        if (t || wasSkip) { mark(lineNo, "title", text); continue; }
      }
    }

    if (SEPARATOR.test(text)) { if (mode === "record") mode = "between"; continue; }

    // ── Audit-page course take ────────────────────────────────────────
    let m = TAKE.exec(text);
    if (m) {
      rec.sources.auditPage = true;
      const [, tc, yy, subj, num, hours, rest] = m;
      const toks = rest.trim().split(/\s+/).filter(Boolean);
      let grade = null;
      const flags = [];
      let k = 0;
      // The grade column comes first when present; a flag-shaped first token
      // ("IP" can be either) is read as the grade only if no grade exists.
      if (toks[k] && !toks[k].startsWith(">") && gradeKind(toks[k]) !== "other") { grade = toks[k].toUpperCase(); k++; }
      while (k < toks.length && FLAG.test(toks[k])) flags.push(toks[k++]);
      const title = toks.slice(k).join(" ");
      const take = {
        season: TERM_CODE_SEASON[tc] ?? null,
        year: 2000 + parseInt(yy, 10),
        termCode: `${tc}${yy}`,
        code: codeOf(subj, num),
        hours: parseFloat(hours),
        grade, flags, title, line: lineNo,
      };
      // The audit repeats a take under every requirement it counts toward;
      // the take is one fact however many times it is printed.
      const key = `${take.termCode}|${subj}${num}|${hours}|${grade}|${flags.join(",")}`;
      if (takeKeys.has(key)) { lastTake = null; skipTitle = true; mark(lineNo, "repeat", text); continue; }
      takeKeys.add(key);
      rec.takes.push(take);
      mark(lineNo, "course", text, take);
      lastTake = take.title ? null : take;
      if (mode === "header") mode = "audit";
      continue;
    }

    // ── Term heading ──────────────────────────────────────────────────
    m = TERM_HEAD.exec(text);
    if (m) {
      const season = seasonOf(m[1]);
      term = {
        season, label: m[1].replace(/\s+/g, " "), year: parseInt(m[2], 10),
        hours: toNum(m[3] ?? m[4]), courses: [], line: lineNo,
      };
      rec.terms.push(term);
      mode = "term";
      mark(lineNo, "heading", text);
      continue;
    }

    // ── Header fields ─────────────────────────────────────────────────
    m = /^([A-Za-z][A-Za-z ]{1,40}?)\s*:\s*(.*)$/.exec(text);
    if (m && !PLAN_COURSE.test(text)) {
      const key = HEADER_KEYS.find(([re]) => re.test(squash(m[1])))?.[1];
      const value = m[2].trim();
      if (key) {
        if (key === "__personal") {
          rec.ignored.push({ line: lineNo, text: `${m[1].trim()}: (withheld)`, reason: "personal" });
          mark(lineNo, "withheld", `${m[1].trim()}:`);
          continue;
        }
        mark(lineNo, "header", text);
        if (key === "printed") rec.header.printed = parsePrinted(value);
        else if (key === "planName") rec.header.planName = value || null;
        else if (key === "program") { if (value) rec.header.programs.push(value); }
        else if (key === "minor") { if (value) rec.header.minors.push(value); }
        else if (key === "concentration") { if (value) rec.header.concentrations.push(value); }
        else if (key === "catalogYear") {
          const cy = new RegExp(String.raw`^${SEASON}\s*(\d{4})`, "i").exec(value);
          if (cy && seasonOf(cy[1])) rec.header.catalogYear = { season: seasonOf(cy[1]), year: parseInt(cy[2], 10) };
        } else if (key === "auditCode") rec.header.auditCode = value || null;
        continue;
      }
    }

    if (RECORD_SECTION.test(squash(text))) { mode = "record"; rec.sources.planExport = true; mark(lineNo, "heading", text); continue; }
    if (ANY_COURSE_SECTION.test(text)) { mode = "unknown-section"; unknownSection = text; mark(lineNo, "heading", text); continue; }

    // ── Requirement headings (audit page): minors and concentrations ─────
    m = /^Requirement:\s*(.*?)(?:\s+Requirement\b.*)?$/i.exec(text);
    if (m) {
      const title = m[1].trim();
      const mm = /^(MINOR|CONCENTRATION)\s+IN\s+(.+?)\s*(?:\(([A-Z0-9&-]+)\))?$/i.exec(title);
      if (mm) {
        const kind = mm[1].toLowerCase() === "minor" ? "minor" : "concentration";
        if (!rec.requirements.some(r => r.kind === kind && r.title === mm[2])) {
          rec.requirements.push({ kind, title: titleCase(mm[2]), code: mm[3] ?? null, line: lineNo });
        }
      }
      mark(lineNo, "heading", text);
      continue;
    }

    // ── A course line inside a section ────────────────────────────────
    m = PLAN_COURSE.exec(text);
    if (m) {
      const [, subj, num, hours, title] = m;
      const course = { code: codeOf(subj, num), hours: parseFloat(hours), title: title.trim(), line: lineNo };
      if (mode === "record") { rec.completed.push(course); mark(lineNo, "course", text, course); continue; }
      if (mode === "term" && term) { term.courses.push(course); rec.sources.planExport = true; mark(lineNo, "course", text, course); continue; }
      // A course under a heading we do not recognise, or outside any section,
      // is exactly the variant this importer has never seen: shown, not guessed.
      unread(lineNo, mode === "unknown-section" ? `${unknownSection} ${text}` : text, true);
      continue;
    }
    m = PLAN_NONCOURSE.exec(text);
    if (m && (mode === "record" || mode === "term")) {
      rec.ignored.push({ line: lineNo, text, reason: "no-course-code" });
      mark(lineNo, "skipped", text);
      continue;
    }

    unread(lineNo, text, looksLikeRecord(text));
  }

  // Two sources can name the same program; it is still one program.
  rec.header.programs = [...new Set(rec.header.programs)];

  rec.lines = rec.lines.map(({ ref, ...l }) => ref
    ? { ...l, code: `${ref.code.subject} ${ref.code.number}`, title: ref.title || null }
    : l);

  return rec;
}

function parsePrinted(value) {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/.exec(value);
  if (!m) return null;
  const [, mo, d, y] = m;
  const pad = (n) => String(n).padStart(2, "0");
  return `${y}-${pad(mo)}-${pad(d)}`;
}

function titleCase(s) {
  return String(s).toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/\b(And|Of|In|The|For|To|A)\b/g, (w) => w.toLowerCase())
    .replace(/^./, (c) => c.toUpperCase());
}

/** "CS3000" — the planner's course id for a code. */
export function courseIdOf(code) {
  return `${code.subject}${parseInt(code.number, 10)}`;
}
