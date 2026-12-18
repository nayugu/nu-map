// Synthetic PDFs for the degree-audit importer's tests.
//
// Real degree audit plans carry a student's name and NUID, so none is ever
// committed (see .gitignore). These builders reproduce the two STRUCTURES the
// reader has to handle, with invented content:
//
//   itextPdf   what NEU's uAchieve planner prints (measured: iText 2.1.7) —
//              PDF 1.4, classic xref, Flate content, Helvetica in WinAnsi,
//              one Tj per line, bullets drawn as their own runs.
//   chromePdf  what "Save as PDF" in a browser produces — PDF 1.5 object
//              streams, a Type0 font whose two-byte codes only a ToUnicode
//              CMap can decode, words as separate runs and TJ kerning gaps.
//
// Both take plain lines and lay them out top to bottom, page by page.

import zlib from "node:zlib";

const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");

function assemble(objects, { header = "%PDF-1.4", trailerExtra = "", rootNum }) {
  // objects: [{num, body: Buffer|string}] written in the order given.
  const parts = [Buffer.from(`${header}\n%\xe2\xe3\xcf\xd3\n`, "latin1")];
  const offsets = {};
  let pos = parts[0].length;
  for (const o of objects) {
    const head = Buffer.from(`${o.num} 0 obj\n`, "latin1");
    const body = Buffer.isBuffer(o.body) ? o.body : Buffer.from(o.body, "latin1");
    const tail = Buffer.from("\nendobj\n", "latin1");
    offsets[o.num] = pos;
    parts.push(head, body, tail);
    pos += head.length + body.length + tail.length;
  }
  const max = Math.max(...objects.map(o => o.num));
  let xref = `xref\n0 ${max + 1}\n0000000000 65535 f \n`;
  for (let n = 1; n <= max; n++) {
    xref += offsets[n] != null ? `${String(offsets[n]).padStart(10, "0")} 00000 n \n` : "0000000000 65535 f \n";
  }
  parts.push(Buffer.from(`${xref}trailer\n<</Size ${max + 1}/Root ${rootNum} 0 R${trailerExtra}>>\nstartxref\n${pos}\n%%EOF\n`, "latin1"));
  return new Uint8Array(Buffer.concat(parts));
}

const stream = (dict, data, { compress = true, filter = null } = {}) => {
  const raw = Buffer.isBuffer(data) ? data : Buffer.from(data, "latin1");
  const body = compress ? zlib.deflateSync(raw) : raw;
  const f = filter ?? (compress ? "/Filter/FlateDecode" : "");
  return Buffer.concat([
    Buffer.from(`<<${dict}${f}/Length ${body.length}>>stream\n`, "latin1"),
    body,
    Buffer.from("\nendstream", "latin1"),
  ]);
};

const paginate = (lines, perPage) => {
  const pages = [];
  for (let i = 0; i < lines.length; i += perPage) pages.push(lines.slice(i, i + perPage));
  return pages.length ? pages : [[]];
};

/**
 * iText-shaped plan export. A line starting "- " is drawn as a bullet run plus
 * a text run, the way uAchieve's list items are.
 *
 * @param {string[]} lines
 * @param {{perPage?: number, reversePages?: boolean, encrypt?: boolean, filter?: string}} [opts]
 */
export function itextPdf(lines, { perPage = 40, reversePages = false, encrypt = false, filter = null } = {}) {
  const pages = paginate(lines, perPage);
  const objects = [
    { num: 1, body: "<</Subtype/Type1/Type/Font/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>" },
    { num: 2, body: "<</Subtype/Type1/Type/Font/BaseFont/Helvetica-BoldOblique/Encoding/WinAnsiEncoding>>" },
  ];
  const pageNums = [];
  let num = 3;
  const pageObjs = [];
  for (const pageLines of pages) {
    let content = "";
    let y = 788;
    for (const line of pageLines) {
      const bullet = line.startsWith("- ");
      const text = bullet ? line.slice(2) : line;
      if (bullet) content += `q\nBT\n1 0 0 1 96 ${y} Tm\n/F1 12 Tf\n(-)Tj\nET\nQ\n`;
      content += `BT\n/F1 12 Tf\n1 0 0 1 ${bullet ? 126 : 36} ${y} Tm\n(${esc(text)})Tj\nET\n`;
      y -= 18;
    }
    const cNum = num++, pNum = num++;
    pageObjs.push({ num: cNum, body: stream("", content, { compress: !filter, filter: filter ? `/Filter/${filter}` : null }) });
    pageObjs.push({ num: pNum, body: `<</Contents ${cNum} 0 R/Type/Page/Resources<</Font<</F1 1 0 R/F2 2 0 R>>>>/Parent PAGES 0 R/MediaBox[0 0 595 842]>>` });
    pageNums.push(pNum);
  }
  const pagesNum = num++, catalogNum = num++, infoNum = num++;
  for (const o of pageObjs) o.body = Buffer.isBuffer(o.body) ? o.body : o.body.replace("PAGES", String(pagesNum));
  // Objects are written in REVERSE when asked, so the page tree — not file
  // order — is the only thing that can put page 1 first.
  objects.push(...(reversePages ? [...pageObjs].reverse() : pageObjs));
  objects.push({ num: pagesNum, body: `<</Type/Pages/Count ${pageNums.length}/Kids[${pageNums.map(n => `${n} 0 R`).join(" ")}]>>` });
  objects.push({ num: catalogNum, body: `<</Type/Catalog/Pages ${pagesNum} 0 R>>` });
  objects.push({ num: infoNum, body: "<</Producer(iText 2.1.7 by 1T3XT)>>" });
  let trailerExtra = "";
  if (encrypt) {
    const encNum = num++;
    objects.push({ num: encNum, body: "<</Filter/Standard/V 1/R 2/O(x)/U(y)/P -4>>" });
    trailerExtra = `/Encrypt ${encNum} 0 R`;
  }
  return assemble(objects, { rootNum: catalogNum, trailerExtra });
}

/**
 * Browser-shaped PDF: every glyph is a two-byte code from a private table, so
 * only the ToUnicode CMap can turn it back into text; pages and fonts live in
 * a compressed object stream; words are separate runs.
 *
 * @param {string[]} lines
 * @param {{perPage?: number, withToUnicode?: boolean}} [opts]
 */
export function chromePdf(lines, { perPage = 40, withToUnicode = true, withWidths = true } = {}) {
  // A private glyph numbering, so a reader that ignored the CMap would read garbage.
  const chars = [...new Set(lines.join(""))];
  const gid = new Map(chars.map((c, i) => [c, 0x0100 + i * 3]));
  const enc = (s) => [...s].map(c => gid.get(c).toString(16).padStart(4, "0")).join("");
  const cmap = [
    "/CIDInit /ProcSet findresource begin", "12 dict begin", "begincmap",
    "1 begincodespacerange <0000> <FFFF> endcodespacerange",
    `${chars.length} beginbfchar`,
    ...chars.map(c => `<${gid.get(c).toString(16).padStart(4, "0")}> <${c.charCodeAt(0).toString(16).padStart(4, "0")}>`),
    "endbfchar", "endcmap", "end end",
  ].join("\n");

  const pages = paginate(lines, perPage);
  const direct = [];
  const inStream = []; // {num, body}
  let num = 1;
  const fontNum = num++, cmapNum = num++, descNum = num++;
  // Proportional widths: narrow glyphs at 0.28 em through /W, the rest at the
  // /DW of 0.62 em. Deliberately NOT the reader's half-em fallback, so a reader
  // that ignored the stated widths would misjudge every gap and be caught.
  const NARROW = new Set("ilI.:,()-/1 ");
  const glyphW = (c) => (NARROW.has(c) ? 280 : 620);
  const advance = (word) => [...(word ?? "")].reduce((n, c) => n + glyphW(c), 0) / 1000 * 16;
  const W = chars.filter(c => NARROW.has(c)).map(c => `${gid.get(c)} [280]`).join(" ");
  inStream.push({ num: fontNum, body: `<</Type/Font/Subtype/Type0/BaseFont/AAAAAA+Arial/Encoding/Identity-H/DescendantFonts[${descNum} 0 R]${withToUnicode ? `/ToUnicode ${cmapNum} 0 R` : ""}>>` });
  inStream.push({ num: descNum, body: `<</Type/Font/Subtype/CIDFontType2/BaseFont/AAAAAA+Arial${withWidths ? `/DW 620/W[${W}]` : ""}>>` });
  direct.push({ num: cmapNum, body: stream("", cmap) });

  const pagesNum = 900, catalogNum = 901;
  const pageNums = [];
  for (const pageLines of pages) {
    let content = "q 0.75 0 0 0.75 0 0 cm\n";
    let y = 1050;
    for (const line of pageLines) {
      // Words as runs, positioned with Td from the previous word; a TJ with a
      // kerning gap inside one run for the second word of each line.
      // Td moves from the start of the previous word, so each step is that
      // word's width (from the widths table, at 16pt) plus a quarter-em gap —
      // what a browser writes between words.
      const words = line.split(" ");
      content += `BT\n/F1 16 Tf\n1 0 0 -1 48 ${y} Tm\n`;
      let inTJ = false;
      words.forEach((w, k) => {
        if (k === 1 && words.length > 2) {
          content += `[<${enc(w)}> -250 <${enc(words[k + 1])}>]TJ\n`;
          inTJ = true;
        } else if (!(inTJ && k === 2)) {
          if (w) content += `<${enc(w)}>Tj\n`;
        }
        if (k < words.length - 1) content += `${(advance(w) + 4).toFixed(2)} 0 Td\n`;
      });
      content += "ET\n";
      y -= 22;
    }
    content += "Q\n";
    const cNum = num++, pNum = num++;
    direct.push({ num: cNum, body: stream("", content) });
    inStream.push({ num: pNum, body: `<</Type/Page/Parent ${pagesNum} 0 R/Contents ${cNum} 0 R/Resources<</Font<</F1 ${fontNum} 0 R>>>>/MediaBox[0 0 612 792]>>` });
    pageNums.push(pNum);
  }
  inStream.push({ num: pagesNum, body: `<</Type/Pages/Count ${pageNums.length}/Kids[${pageNums.map(n => `${n} 0 R`).join(" ")}]>>` });
  inStream.push({ num: catalogNum, body: `<</Type/Catalog/Pages ${pagesNum} 0 R>>` });

  let header = "", body = "";
  for (const o of inStream) { header += `${o.num} ${body.length} `; body += `${o.body}\n`; }
  const objStmNum = 950;
  direct.push({ num: objStmNum, body: stream(`/Type/ObjStm/N ${inStream.length}/First ${header.length}`, header + body) });
  return assemble(direct, { header: "%PDF-1.5", rootNum: catalogNum });
}

/** An invented plan export, shaped exactly like the real one we measured. */
export const SAMPLE_PLAN_LINES = [
  " ",
  "Printed:  12/01/2026 09:15",
  "Student:  JANE Q EXAMPLE",
  "StudentID:  001234567",
  "Degree Audit Plan Name:\tMy Plan",
  "Program:\t\tBS Computer Science and Mathematics (Boston)",
  "- Completed Courses:  ",
  "- ENGW1111 (4.0 Hours) First-Year Writing",
  "- CS  1800 (4.0 Hours) Discrete Structures",
  "- CS  1802 (1.0 Hour) Seminar for CS 1800",
  "- MATH1341 (4.0 Hours) Calculus 1 for Sci/Engr",
  "- NO AP CREDIT (0.0 Hours) No description",
  "- CS  3100 (0.0 Hours) Program Design & Implemen. 2",
  "- -------------------------------------------------------------------",
  "- Fall  2026 (8.0 Hours) ",
  "- CS  2800 (4.0 Hours) Logic and Computation",
  "- CS  3100 (4.0 Hours) Program Design & Implemen. 2",
  "- -------------------------------------------------------------------",
  "- Spring  2027 (0.0 Hours) ",
  "- COOP3945 (0.0 Hours) Co-op Work Experience",
  "- -------------------------------------------------------------------",
  "- Summer Session A 2027 (0.0 Hours) ",
  "- -------------------------------------------------------------------",
  "- Summer Session B 2027 (4.0 Hours) ",
  "- CS  5180 (4.0 Hours) Renfrcmnt Lrning/Seq Decsn Mk",
  "- -------------------------------------------------------------------",
  "- Fall  2027 (8.0 Hours) ",
  "- CS  3000 (4.0 Hours) Algorithms & Data",
  "- CS  3001 (0.0 Hours) Recitation for CS 3000",
  "- MATH2331 (4.0 Hours) Linear Algebra",
];

/**
 * An invented audit page, as a browser copies it: tab-separated take rows,
 * each with its title on the next line, under requirement headings. Every
 * value is made up. The name hides in a line nothing classifies
 * ("Identifies School Logo…"), which is the case the privacy rule exists for.
 */
export const SAMPLE_AUDIT_PAGE = `Skip navigation links.
Identifies School LogoJane Example
Audit: CS-B-CSMA-BS

Program: BS Computer Science and Mathematics (Boston)
Catalog Year: Fall 2025
Requirement: COMPUTER SCIENCE COURSES (CS-MCORE)\tRequirement Unfulfilled\tCOMPUTER SCIENCE COURSES (CS-MCORE)
PL  Sub-Requirement Complete with Planned Courses\tCOMPUTER SCIENCE OVERVIEW
FL24\tCS 1200\t1.00\tS\t\t
First Year Seminar
FL25\tCS 1800\t4.00\tA-\t\t
Discrete Structures
Complete the following (3) courses with corresponding
labs. Students who place out of CS 2000 and CS 2001
will instead substitute 4-5 semester hours.
Course List:
CS 2000 & 2001,2800
SP26\tCS 3100\t0.00\tB\t>X\t
Program Design & Implemen. 2
FL28\tCS 3100\t4.00\tPL\tRP\t
Program Design & Implemen. 2
FL26\tCS 2800\t4.00\tRG\tIP\t
Logic and Computation
S224\tMATH1341\t4.00\tT\t\t
IB : MATH: ANALYSIS
Requirement: NUpath\tRequirement\tNUpath
FL25\tCS 1800\t4.00\tA-\t\t
Discrete Structures
S228\tPHIL1101\t4.00\tPL\t>W\t
Introduction to Philosophy
Requirement: MINOR IN MUSIC (MUSC-MIN)\tRequirement Unfulfilled\tMINOR IN MUSIC (MUSC-MIN)
Requirement: CONCENTRATION IN ARTIFICIAL INTELLIGENCE (AI-CONC)\tRequirement Unfulfilled\tx
Degree Audit Plan: My Plan
  Spring 202616 Hours
 Summer Session A 20260 Hours
RT = In Progress Transfer
>X = Duplicate Course - credit & GPA removed
`;

/** The invented student in both samples: none of these may ever be kept. */
export const SAMPLE_IDENTITY = ["JANE Q EXAMPLE", "Jane Example", "001234567"];
