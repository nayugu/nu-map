# Degree audit import — design of record

NEU's official planning tool is a **degree audit** (it runs on uAchieve, at
neu.uachieve.com, but students know it as "the degree audit", so no string in
the app names the vendor). A **degree audit plan** lays out future terms, and
students download it as a PDF. This feature reads that PDF into a NEW NU Map
plan.

Code: `src/core/auditImport/` (pure, tested in Node) and `src/ui/AuditImport.jsx`
(reading the file, building the plan, and the short summary). There are three
ways in, and all of them reuse a screen that already exists rather than having a
screen of their own:

| Route | What opens |
| --- | --- |
| Input/Output → *Load degree audit PDF* | New Plan, filled in from the audit |
| Plan Library → *Import* (accepts `.pdf` beside `.json`/`.zip`) | New Plan, filled in from the audit |
| First-run setup → *Import PDF* | Setup's own cohort and program steps, filled in from the audit |

## It only imports COURSES

This is the governing decision, and it replaced an earlier design with a review
sheet of checks and questions (stale planned courses, retakes, title
mismatches, co-op lengths). That design asked the student to adjudicate things
the student already knows, so all of it was removed. What is left:

- **Codes, exactly.** Titles vary (Banner's 30-character short titles such as
  "Renfrcmnt Lrning/Seq Decsn Mk") but codes do not, so a code resolves or it
  does not. One the catalog lacks is **listed** under "These course codes
  couldn't be read" and left out. Titles are ignored entirely; there is no
  fuzzy matching and no suggestion.
- **No co-ops.** A work course (`COOP3945`) is skipped: no block, no card. The
  plan prints the term and nothing about its length, and inventing one is worse
  than leaving it to the student.
- **Every planned course is placed**, including a planned retake of a course
  already taken (as a second instance, `CS3100#2`, never an overwrite) and a
  planned course in a term that has already begun. The student is trusted to
  know what they planned.
- **Programs are matched to what the audit names**: its program line for the
  majors, its header and requirement headings for minors. A program not found in
  the cohort's edition is left unset. Program lists come from the **cohort's**
  edition, never the newest, because a saved program id carries its year.
- **A PDF always makes a NEW plan.** It never writes into the plan that is open:
  New Plan and first-run setup both end in `createPlan`, which writes the whole
  slot (cohort, programs, courses) before switching to it.

## The form wins over the audit

New Plan and setup are filled in from the audit, and the student can change
the entry and graduation terms before creating. The plan is rebuilt against
what they choose (`buildPlanFromAudit`'s `entry` and `grad`), so a course before
the chosen entry or after the chosen graduation goes to Incoming Credit rather
than outside the plan. Without a choice, entry is the audit's catalog year, then
a fully dated record, then the fall at or before the first planned term.
Graduation is the last occupied term, and a plan ending in Summer A graduates at
the end of the summer.

## Completed courses go to Incoming Credit

The plan PDF's "Completed Courses" is one undated list. A completed course that
a begun plan term also names is put in that term; every other one goes to
Incoming Credit. That was weighed against a holding area like the scratch pad
and kept, deliberately: Incoming Credit **counts**, so requirements and
prerequisites read correctly the moment the plan opens, where a holding area
would show every passed course as missing until it was dragged out. A student
who wants them in their real terms can drag them.

If dated history ever matters, the audit page (not the plan) carries each
course's term (`FL25`, `SP26`, `S1` = Summer A, `S2` = Summer B), grades with `T`
for transfer, and the catalog year. The parser and mapper already read it
(`parseAuditText`) and the unit tests exercise it; only the paste box that fed
it was removed with the review sheet.

Credit overrides are written only when the audit's hours are positive and differ
from the catalog. A 0.0-hour line is the audit's duplicate accounting (`>X`),
not a 0-credit course.

## Privacy is a property of the code, not a promise

An audit carries the student's **name and NUID**. Three rules:

1. **Nothing leaves the browser.** The PDF is decoded in the page with the
   platform's own `DecompressionStream`; no server, no worker, no library.
2. **The parser withholds identity.** Header keys `Student`, `StudentID`,
   `NUID` and `Name` are recorded with their LABEL only (`Student:`); the value
   is never stored, so nothing downstream can see it. The read view prints the
   label with a fixed mask (`Student: ••••••`), so the student can see the field
   was read and deliberately left out. Unit tests and the
   browser test both check that the fixture's name and ID appear nowhere in what
   was stored.
3. **No real audit enters the repo.** Every fixture is synthetic
   (`test/helpers/syntheticPdf.js`, student "JANE Q EXAMPLE"). The one real
   sample we hold is gitignored (`/view-plan*.pdf`, `/.private/`) and must stay
   that way.

## Why a hand-rolled PDF reader, not pdf.js

The one real sample is a plain iText 2.1.7 export: PDF 1.4, FlateDecode content
streams, Helvetica in WinAnsiEncoding, one `Tj` per line. Reading that needs a
lexer, an inflater and a text-operator interpreter: `pdfText.js`,
dependency-free, about the size of one UI component. pdf.js is ~1 MB of worker
for a feature most visitors never touch.

But "it's only iText" is exactly the assumption that would break silently, so
the reader is built for the second producer we can foresee: a student who opens
the audit page and uses the browser's **Save as PDF**. That shape (object
streams, Type0 fonts with a ToUnicode CMap, word-per-run positioning, `TJ`
kerning) is synthesised in the tests, and positions come from real glyph widths
so word gaps survive.

What it refuses, each with a named reason: `not-pdf`, `encrypted`,
`unsupported-filter` (LZW and the image filters), `undecodable` (a Type0 font
with no ToUnicode — scanned or outlined text), `no-text`. The UI shows three
sentences for these (password-protected, not an audit, unreadable). A fuzz test
asserts that random corruption only ever throws one of these. **If a real
producer appears that this cannot read, pdf.js is the escalation path.** The
parser and mapper take lines of text, so only `pdfText.js` would change.

## Nothing vanishes

Every printed code ends up either placed or listed as unreadable. A property
test (300 random records) holds it, together with: co-ops are never placed, and
every placement stays inside the plan's window. Any line that names a course
code but did not parse is listed beside the unknown codes rather than dropped.
That rule used to require a code plus hours. It was widened because missing one
line costs more than listing a few extra prose lines (measured on the real
sample: 3 extra lines against 34 courses).

The summary keeps the missing codes in a capped, scrollable list with a Copy
button, so even a long list cannot push the panel off screen. **Show the PDF as
read** opens a full account: every line of the audit in order, each marked
with what happened to it (a term, Incoming Credit, not in the catalog, co-op,
duplicate), and anything not read highlighted. It is deliberately not a copy of
the PDF and not NU Map course cards. Codes in bold, the printed title beside
them, layout noise tidied (`readView.js`, `tidy`), in JetBrains Mono so codes
line up. Courses are not clickable yet. The dialog is portalled out of the app
root, so it sets its own font; without that it rendered in Times.

## Open decisions

- Whether to bring back the optional audit-page paste, for dated history.
- The entry guess when the audit names no catalog year.
