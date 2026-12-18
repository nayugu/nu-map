# Degree audit import — design of record

NEU's official planning tool is uAchieve (neu.uachieve.com): a **degree audit**
checks a student's record against their requirements, and a **degree audit
plan** lays out future terms. Students download the plan as a PDF. This feature
reads that PDF, and optionally the audit page pasted as text, into a new NU Map
plan.

Code: `src/core/auditImport/` (pure, tested in Node) and
`src/ui/AuditImportSheet.jsx` (the review sheet, reached from Plan Library →
Import, which now accepts `.pdf`).

## Privacy is a property of the code, not a promise

An audit carries the student's **name and NUID**. Three rules:

1. **Nothing leaves the browser.** The PDF is decoded in the page with the
   platform's own `DecompressionStream`; no server, no worker, no library.
2. **The parser withholds identity.** Header keys `Student`, `StudentID`,
   `NUID` and `Name` are recorded as ignored lines with the text replaced by
   `(withheld)`, so the record that the mapper, the sheet and the saved plan
   ever see does not contain them. Unit tests and the browser test both check
   that the fixture's name and ID appear nowhere in what was stored.
3. **No real audit enters the repo.** Every fixture is synthetic
   (`test/helpers/syntheticPdf.js`, student "JANE Q EXAMPLE"). The one real
   sample we hold is gitignored (`/view-plan*.pdf`, `/.private/`) and must stay
   that way.

## Why a hand-rolled PDF reader, not pdf.js

The one real sample is a plain iText 2.1.7 export: PDF 1.4, FlateDecode
content streams, Helvetica in WinAnsiEncoding, one `Tj` per line. Reading that
needs a lexer, an inflater and a text-operator interpreter: `pdfText.js`,
dependency-free, about the size of one UI component. pdf.js is ~1 MB of worker
for a feature most visitors never touch.

But "it's only iText" is exactly the assumption that would break silently, so
the reader is built for the second producer we can foresee: a student who
opens the audit page and uses the browser's **Save as PDF**. That shape
(object streams, Type0 fonts with a ToUnicode CMap, word-per-run positioning,
`TJ` kerning) is synthesised in the tests, and positions come from real glyph
widths so word gaps survive.

What it refuses, each with a named reason the sheet turns into a sentence:
`not-pdf`, `encrypted`, `unsupported-filter` (LZW and the image filters),
`undecodable` (a Type0 font with no ToUnicode — scanned or outlined text),
`no-text`. A fuzz test asserts that random corruption only ever throws one of
these and never anything else. **If a real producer appears that this cannot
read, pdf.js is the escalation path.** The parser and mapper take lines of
text, so only `pdfText.js` would change.

When the PDF cannot be read at all, the sheet falls back to the paste box. The
paste box is also the second source, described below.

## Two sources, because each one lacks what the other has

| | Plan PDF | Audit page (pasted) |
| --- | --- | --- |
| Future terms | **yes**, by term | no |
| When past courses were taken | **no** — "Completed Courses" is an undated list | **yes** (`FL25`, `SP26`, `S1`, `S2`) |
| Grades | no | **yes**, with `T` for transfer |
| Catalog year | no | **yes** ("Catalog Year: Fall 2025") |
| Programs | major line only | major + minors as requirement headings |
| Coverage | complete | only the requirements that are EXPANDED |

So the PDF is the spine and the page is a supplement. It is partial by
construction: on the real sample, 34 takes against 49 courses. The help text
says to click **Expand All** before copying. Measured on the real pair: PDF
alone places 16 courses in terms and 33 in Incoming Credit. With the page, 30
are placed in their real terms, 19 go to Incoming Credit, and 14 carry grades.

Term codes were confirmed by cross-checking the two sources: `S1` = Summer A,
`S2` = Summer B. `SM`/`SU` are read as a full summer and placed in Summer A,
and the sheet says so.

## Courses: the code is authoritative, the title is a witness

Titles are Banner's 30-character short titles ("Renfrcmnt Lrning/Seq Decsn
Mk"). All 61 course lines in the real PDF carry a code that resolves in the
catalog, so **the code decides**. The title is used for two things only:

- **flagging** a code whose catalog title does not abbreviate to the printed
  one (`title-differs`; skipped for transfer credit and for catalog titles that
  are just "Elective");
- **suggesting** a course for a code the catalog lacks. The student must
  accept a suggestion; it is never applied automatically.

The abbreviation matcher (`abbrevMatch.js`) needs the same first letter, then
the remaining letters as a subsequence, plus acronyms. Numbers must match
exactly, so "Special Topics 1" never matches "10". Measured: the true course
ranks first in its subject for 50 of 54 titles. The 4 misses are real
collisions ("Elective", ACCT 1201/1209, "Artificial Intelligence", "Graph
Theory": each title is shared by more than one course in its subject),
which is why it suggests and never decides.

## Questions the importer asks instead of guessing

- **Entry term.** The PDF does not print it, and it decides the catalog
  edition every requirement is read from. Precedence: the student's answer,
  then the page's catalog year, then the record (only when every take is
  dated), then a guess. A guess is highlighted in amber in the sheet.
- **An ambiguous program.** "Computer Science" matches three programs; any
  count other than one is a question. Program lists come from the **cohort's**
  edition, never the newest, because a saved program id carries its year.
- **Planned retakes of courses already taken.** The real plan has six (CS 3100,
  CS 3101, MATH 2341, …). They are almost always leftovers, so the default is
  to leave them out, with a "Keep them as retakes" box.
- **Stale planned courses.** These are courses planned in a term that has
  already begun and are not on the record: six on the real plan (Spring 2026).
  They are left out and listed. A placement in a begun term would read as
  TAKEN, which is the one thing that must not be invented.

## Assumptions it makes, and says it made

- **Co-op length.** The plan prints `COOP3945` in a term and nothing else.
  Spring and Summer B starts become 6-month co-ops unless the term they would
  swallow carries more than 4 SH. A fall co-op reaches back to Summer B only
  when that is not before entry. Each one is reported (`coop-assumed`).
- **Graduation** is the last occupied term, and a plan ending in Summer A
  graduates at the end of the summer.
- **Credit overrides** are written only when the audit's hours are positive and
  differ from the catalog. A 0.0-hour line is uAchieve's duplicate accounting
  (`>X`), not a 0-credit course.

## Nothing vanishes

Every course line ends up either placed or listed in the report with its
reason. A property test (300 random records) holds three invariants: nothing
vanishes, nothing lands in a begun term without a record id, and everything
stays inside the cohort window. Lines that look like a course but did not
parse (a code plus hours) are listed as `unread-line` rather than dropped.

## Open decisions

- The entry guess when there is no page and no catalog year.
- Dropping planned retakes by default.
- The co-op length rule.
- **Discoverability.** The importer lives behind Plan Library → Import.
  Students who do not know it is there will not find it.
