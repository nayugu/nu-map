// ═══════════════════════════════════════════════════════════════════
// PDF → TEXT LINES  (pure, no React, no DOM; runs in the browser and in Node)
//
// A deliberately small PDF text reader. It exists so that importing a degree
// audit plan does not cost every visitor a PDF library: pdf.js is ~1 MB of
// worker for a feature most sessions never touch, and the one document it has
// to read is unusually tame.
//
// ## What it was measured against
//
// The Degree Audit Plan PDF that NEU's uAchieve planner prints is produced by
// iText 2.1.7: PDF 1.4, a classic xref table, FlateDecode content streams, and
// the two standard fonts Helvetica / Helvetica-BoldOblique in WinAnsiEncoding.
// Every visible line is ONE text-show operator, and the list bullets ("-") are
// separate runs drawn at their own x. Nothing about it needs a real renderer.
//
// ## What it also covers, because students will hand us other PDFs
//
// The same student can "Save as PDF" the audit PAGE from a browser instead,
// and that is a different animal: compressed object streams (PDF 1.5+), Type0
// fonts with two-byte codes that only a /ToUnicode CMap can decode, and a line
// split into many runs. Those three are handled here. Encryption, LZW/ASCII85
// streams and fonts with no usable encoding are NOT, and they fail LOUDLY with a
// reason, never with an empty result that reads as "this plan had no courses".
// The caller offers the paste-the-text path for exactly that case, so an
// unreadable PDF costs the student one copy-paste rather than the feature.
//
// ## Output
//
// Lines, not runs: runs are grouped by baseline and ordered left to right, so
// the parser above sees "- CS  1990 (4.0 Hours) Computer Science" whatever the
// producer's operator habits were. Text that relies on positions is the only
// assumption that survives a change of PDF producer.
// ═══════════════════════════════════════════════════════════════════

/** A failure the UI can name. `reason` is a stable key, not prose. */
export class PdfTextError extends Error {
  constructor(reason, detail = "") {
    super(`pdf: ${reason}${detail ? ` (${detail})` : ""}`);
    this.reason = reason;
  }
}

const latin1 = (bytes) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return s;
};

async function inflate(bytes) {
  // zlib-wrapped is what FlateDecode means; a raw deflate body is a producer
  // bug that real readers tolerate, so we do too.
  for (const format of ["deflate", "deflate-raw"]) {
    try {
      const ds = new DecompressionStream(format);
      const out = new Response(new Blob([bytes]).stream().pipeThrough(ds));
      return new Uint8Array(await out.arrayBuffer());
    } catch { /* try the next format */ }
  }
  throw new PdfTextError("bad-stream");
}

// ── Lexer over a PDF body (objects and content streams share it) ──────

const WS = new Set([0x00, 0x09, 0x0a, 0x0c, 0x0d, 0x20]);
const DELIM = new Set("()<>[]{}/%".split("").map(c => c.charCodeAt(0)));

/** Tokens: {t:'num'|'name'|'str'|'hex'|'op'|'['|']'|'<<'|'>>', v} */
function* lex(s, start = 0, end = s.length) {
  let i = start;
  while (i < end) {
    const c = s.charCodeAt(i);
    if (WS.has(c)) { i++; continue; }
    if (c === 0x25) { while (i < end && s[i] !== "\n" && s[i] !== "\r") i++; continue; } // %
    if (s[i] === "(") {
      let depth = 1, j = i + 1, out = "";
      while (j < end && depth) {
        const ch = s[j];
        if (ch === "\\") {
          const n = s[j + 1];
          const map = { n: "\n", r: "\r", t: "\t", b: "\b", f: "\f", "(": "(", ")": ")", "\\": "\\" };
          if (n in map) { out += map[n]; j += 2; continue; }
          if (n === "\r" || n === "\n") { j += (n === "\r" && s[j + 2] === "\n") ? 3 : 2; continue; }
          const oct = /^[0-7]{1,3}/.exec(s.slice(j + 1, j + 4));
          if (oct) { out += String.fromCharCode(parseInt(oct[0], 8) & 0xff); j += 1 + oct[0].length; continue; }
          j++; continue;
        }
        if (ch === "(") depth++;
        else if (ch === ")") { depth--; if (!depth) break; }
        out += ch; j++;
      }
      yield { t: "str", v: out };
      i = j + 1; continue;
    }
    if (s[i] === "<" && s[i + 1] === "<") { yield { t: "<<" }; i += 2; continue; }
    if (s[i] === ">" && s[i + 1] === ">") { yield { t: ">>" }; i += 2; continue; }
    if (s[i] === "<") {
      const j = s.indexOf(">", i);
      let hex = s.slice(i + 1, j < 0 ? end : j).replace(/[^0-9a-fA-F]/g, "");
      if (hex.length % 2) hex += "0";
      let out = "";
      for (let k = 0; k < hex.length; k += 2) out += String.fromCharCode(parseInt(hex.slice(k, k + 2), 16));
      yield { t: "str", v: out, hex: true };
      i = (j < 0 ? end : j) + 1; continue;
    }
    if (s[i] === "[" || s[i] === "]" || s[i] === "{" || s[i] === "}") { yield { t: s[i] }; i++; continue; }
    if (s[i] === "/") {
      let j = i + 1;
      while (j < end && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
      yield { t: "name", v: s.slice(i + 1, j).replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) };
      i = j; continue;
    }
    let j = i;
    while (j < end && !WS.has(s.charCodeAt(j)) && !DELIM.has(s.charCodeAt(j))) j++;
    if (j === i) { i++; continue; } // a stray delimiter (">" alone) — skip it
    const word = s.slice(i, j);
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(word)) yield { t: "num", v: parseFloat(word) };
    else yield { t: "op", v: word };
    i = j;
  }
}

/** Parse one PDF object value from a token iterator (dicts, arrays, refs). */
function parseValue(it, first) {
  const tok = first ?? it.next().value;
  if (!tok) return null;
  if (tok.t === "<<") {
    const d = {};
    for (;;) {
      const k = it.next().value;
      if (!k || k.t === ">>") return d;
      if (k.t !== "name") continue;
      d[k.v] = parseValue(it);
    }
  }
  if (tok.t === "[") {
    const a = [];
    for (;;) {
      const v = it.next().value;
      if (!v || v.t === "]") return collapseRefs(a);
      a.push(parseValue(it, v));
    }
  }
  if (tok.t === "num") {
    // `n g R` is a reference; peek two tokens without a pushback buffer by
    // returning a marker the array/dict collapser resolves. Dict values are
    // handled below in the object parser, which sees the raw text.
    return tok.v;
  }
  if (tok.t === "name") return { name: tok.v };
  if (tok.t === "str") return { str: tok.v };
  if (tok.t === "op") {
    if (tok.v === "R") return { R: true };
    if (tok.v === "true") return true;
    if (tok.v === "false") return false;
    if (tok.v === "null") return null;
    return { op: tok.v };
  }
  return null;
}

/** [1, 0, {R}] → [{ref: 1}] — refs are three tokens, resolved after the fact. */
function collapseRefs(a) {
  const out = [];
  for (let i = 0; i < a.length; i++) {
    if (typeof a[i] === "number" && typeof a[i + 1] === "number" && a[i + 2]?.R) {
      out.push({ ref: a[i] }); i += 2;
    } else out.push(a[i]);
  }
  return out;
}

/** Dict parse with refs collapsed: values written `5 0 R` become {ref: 5}. */
function parseDict(s, start, end) {
  // Rewriting refs textually first keeps parseValue free of lookahead.
  const body = s.slice(start, end).replace(/(\d+)\s+(\d+)\s+R\b/g, "/__REF$1");
  const it = lex(body);
  const fixed = (v) => {
    if (v && typeof v === "object") {
      if (v.name?.startsWith("__REF")) return { ref: parseInt(v.name.slice(5), 10) };
      if (Array.isArray(v)) return v.map(fixed);
      if (!("name" in v) && !("str" in v) && !("ref" in v) && !("op" in v)) {
        for (const k of Object.keys(v)) v[k] = fixed(v[k]);
      }
    }
    return v;
  };
  return fixed(parseValue(it));
}

// ── Object table ──────────────────────────────────────────────────────

class PdfDoc {
  constructor(bytes) {
    this.bytes = bytes;
    this.s = latin1(bytes);
    this.objs = new Map(); // num → {dict, streamStart, streamEnd} | {value}
    this.decoded = new Map();
    this.#scan();
  }

  // Scanning for `N G obj` rather than trusting the xref is what real readers
  // do when the xref is wrong, and it costs nothing at this size. A later
  // definition of the same number wins (incremental updates append).
  #scan() {
    const s = this.s;
    const re = /(\d+)\s+(\d+)\s+obj\b/g;
    let m;
    while ((m = re.exec(s))) {
      const num = parseInt(m[1], 10);
      const bodyStart = m.index + m[0].length;
      const endobj = s.indexOf("endobj", bodyStart);
      const streamKw = s.indexOf("stream", bodyStart);
      if (streamKw >= 0 && (endobj < 0 || streamKw < endobj) && s.slice(bodyStart, streamKw).includes("<<")) {
        const dict = parseDict(s, bodyStart, streamKw) ?? {};
        let dataStart = streamKw + 6;
        if (s[dataStart] === "\r") dataStart++;
        if (s[dataStart] === "\n") dataStart++;
        let dataEnd = typeof dict.Length === "number" ? dataStart + dict.Length : -1;
        if (dataEnd < 0 || s.slice(dataEnd, dataEnd + 30).indexOf("endstream") < 0) {
          dataEnd = s.indexOf("endstream", dataStart);
          if (dataEnd < 0) continue;
          while (dataEnd > dataStart && (s[dataEnd - 1] === "\n" || s[dataEnd - 1] === "\r")) dataEnd--;
        }
        this.objs.set(num, { dict, streamStart: dataStart, streamEnd: dataEnd });
        re.lastIndex = dataEnd;
      } else {
        const value = parseDict(s, bodyStart, endobj < 0 ? s.length : endobj);
        this.objs.set(num, { value });
        if (endobj > 0) re.lastIndex = endobj;
      }
    }
  }

  async expandObjectStreams() {
    for (const [, o] of [...this.objs]) {
      if (o.dict?.Type?.name !== "ObjStm") continue;
      const data = latin1(await this.streamData(o));
      const n = o.dict.N ?? 0, first = o.dict.First ?? 0;
      const head = data.slice(0, first).trim().split(/\s+/).map(Number);
      for (let k = 0; k < n; k++) {
        const num = head[2 * k], off = head[2 * k + 1];
        const nextOff = k + 1 < n ? head[2 * k + 3] : data.length - first;
        if (this.objs.has(num)) continue; // a direct definition is newer
        this.objs.set(num, { value: parseDict(data, first + off, first + nextOff) });
      }
    }
  }

  get(v) {
    let guard = 0;
    while (v && typeof v === "object" && "ref" in v && guard++ < 32) {
      const o = this.objs.get(v.ref);
      if (!o) return null;
      v = o.dict ? o : o.value;
    }
    return v;
  }

  dictOf(v) {
    const o = this.get(v);
    return o?.dict ?? o ?? null;
  }

  async streamData(o) {
    if (this.decoded.has(o)) return this.decoded.get(o);
    let data = this.bytes.subarray(o.streamStart, o.streamEnd);
    const f = this.get(o.dict.Filter);
    const filters = Array.isArray(f) ? f.map(x => this.get(x)?.name) : f ? [f.name] : [];
    for (const name of filters) {
      if (name === "FlateDecode" || name === "Fl") data = await inflate(data);
      else throw new PdfTextError("unsupported-filter", name);
    }
    this.decoded.set(o, data);
    return data;
  }
}

// ── Fonts ─────────────────────────────────────────────────────────────

// WinAnsi differs from Latin-1 only in 0x80–0x9F; the rest is identical.
const WIN_ANSI_HIGH = {
  0x80: "€", 0x82: "‚", 0x83: "ƒ", 0x84: "„", 0x85: "…", 0x86: "†", 0x87: "‡",
  0x88: "ˆ", 0x89: "‰", 0x8a: "Š", 0x8b: "‹", 0x8c: "Œ", 0x8e: "Ž", 0x91: "‘",
  0x92: "’", 0x93: "“", 0x94: "”", 0x95: "•", 0x96: "–", 0x97: "—", 0x98: "˜",
  0x99: "™", 0x9a: "š", 0x9b: "›", 0x9c: "œ", 0x9e: "ž", 0x9f: "Ÿ",
};

function parseToUnicode(cmap) {
  const map = new Map();
  let codeBytes = 1;
  const hex = (h) => parseInt(h, 16);
  const utf16 = (h) => {
    let out = "";
    for (let i = 0; i + 4 <= h.length; i += 4) out += String.fromCharCode(hex(h.slice(i, i + 4)));
    if (h.length === 2) out = String.fromCharCode(hex(h));
    return out;
  };
  const cs = /begincodespacerange\s*<([0-9a-fA-F]+)>/.exec(cmap);
  if (cs) codeBytes = cs[1].length / 2;
  for (const block of cmap.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]*)>/g)) {
      map.set(hex(m[1]), utf16(m[2]));
      codeBytes = Math.max(codeBytes, m[1].length / 2);
    }
  }
  for (const block of cmap.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)) {
    for (const m of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(<[0-9a-fA-F]*>|\[[^\]]*\])/g)) {
      const lo = hex(m[1]), hi = hex(m[2]);
      codeBytes = Math.max(codeBytes, m[1].length / 2);
      if (m[3].startsWith("[")) {
        const items = [...m[3].matchAll(/<([0-9a-fA-F]*)>/g)].map(x => x[1]);
        for (let c = lo; c <= hi && c - lo < items.length; c++) map.set(c, utf16(items[c - lo]));
      } else {
        const base = m[3].slice(1, -1);
        const last = hex(base.slice(-4) || base);
        const prefix = base.length > 4 ? utf16(base.slice(0, -4)) : "";
        for (let c = lo; c <= hi && c - lo < 0x10000; c++) map.set(c, prefix + String.fromCharCode(last + (c - lo)));
      }
    }
  }
  return { map, codeBytes };
}

/**
 * Glyph advance widths, in thousandths of an em, for the codes a font uses.
 * Where a space falls between two runs can only be told from where the first
 * run ENDS, and that needs the widths: a browser PDF writes one word per run
 * and relies on the gap between them. A standard-14 font (Helvetica in the
 * iText export) carries no widths in the file; an average stands in, which is
 * harmless there because that producer writes a whole line per run.
 */
function widthTable(doc, font) {
  const isType0 = font.Subtype?.name === "Type0";
  if (isType0) {
    const desc = doc.dictOf((doc.get(font.DescendantFonts) ?? [])[0]) ?? {};
    const w = doc.get(desc.W) ?? [];
    // The spec's default for DW is a full em. That is the right reading of a
    // font that states SOME widths; for one that states none, an em per glyph
    // pushes every run past the next and scrambles their order, where an
    // average glyph (half an em) at least keeps words in sequence.
    const dw = typeof desc.DW === "number" ? desc.DW : w.length ? 1000 : 500;
    const map = new Map();
    for (let i = 0; i < w.length;) {
      const first = w[i];
      const next = doc.get(w[i + 1]);
      if (Array.isArray(next)) { next.forEach((v, k) => map.set(first + k, doc.get(v))); i += 2; }
      else { for (let c = first; c <= next; c++) map.set(c, doc.get(w[i + 2])); i += 3; }
    }
    return { get: (code) => map.get(code) ?? dw, known: w.length > 0 || typeof desc.DW === "number" };
  }
  const widths = doc.get(font.Widths);
  const firstChar = typeof font.FirstChar === "number" ? font.FirstChar : 0;
  if (Array.isArray(widths)) return { get: (code) => doc.get(widths[code - firstChar]) ?? 500, known: true };
  return { get: () => 500, known: false };
}

async function fontDecoder(doc, fontRef) {
  const font = doc.dictOf(fontRef) ?? {};
  const widths = widthTable(doc, font);
  const isType0 = font.Subtype?.name === "Type0";
  const tu = doc.get(font.ToUnicode);
  if (tu?.dict) {
    const { map, codeBytes: cmapBytes } = parseToUnicode(latin1(await doc.streamData(tu)));
    const codeBytes = isType0 ? Math.max(2, cmapBytes) : cmapBytes;
    const codes = (raw) => {
      const out = [];
      for (let i = 0; i + codeBytes <= raw.length; i += codeBytes) {
        let code = 0;
        for (let k = 0; k < codeBytes; k++) code = code * 256 + raw.charCodeAt(i + k);
        out.push(code);
      }
      return out;
    };
    return {
      decode: (raw) => codes(raw).map(c => map.get(c) ?? "").join(""),
      width: (raw) => codes(raw).reduce((n, c) => n + widths.get(c), 0),
    };
  }
  // A composite font with no ToUnicode is glyph ids, not text. Saying so beats
  // emitting mojibake the parser would then fail to recognise one line at a time.
  if (isType0) return null;
  const diffs = new Map();
  const enc = doc.get(font.Encoding);
  if (enc && !enc.name && Array.isArray(enc.Differences)) {
    let code = 0;
    for (const d of enc.Differences) {
      if (typeof d === "number") code = d;
      else if (d?.name) diffs.set(code++, GLYPH_NAMES[d.name] ?? (d.name.length === 1 ? d.name : ""));
    }
  }
  return {
    decode: (raw) => {
      let out = "";
      for (let i = 0; i < raw.length; i++) {
        const c = raw.charCodeAt(i);
        out += diffs.get(c) ?? WIN_ANSI_HIGH[c] ?? String.fromCharCode(c);
      }
      return out;
    },
    width: (raw) => {
      let n = 0;
      for (let i = 0; i < raw.length; i++) n += widths.get(raw.charCodeAt(i));
      return n;
    },
  };
}

// Only the glyph names a Differences array plausibly uses for course text.
const GLYPH_NAMES = {
  space: " ", hyphen: "-", period: ".", comma: ",", colon: ":", slash: "/",
  parenleft: "(", parenright: ")", ampersand: "&", quoteright: "’", endash: "–",
  emdash: "—", bullet: "•", zero: "0", one: "1", two: "2", three: "3", four: "4",
  five: "5", six: "6", seven: "7", eight: "8", nine: "9",
};

// ── Content stream interpreter ────────────────────────────────────────

const mul = (a, b) => [
  a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5],
];
const I = [1, 0, 0, 1, 0, 0];

async function runsOfPage(doc, page, inheritedResources) {
  const resources = doc.dictOf(page.Resources) ?? inheritedResources ?? {};
  const fonts = doc.dictOf(resources.Font) ?? {};
  const decoders = new Map();
  const decoderFor = async (name) => {
    if (!decoders.has(name)) decoders.set(name, await fontDecoder(doc, fonts[name]));
    return decoders.get(name);
  };

  const contents = doc.get(page.Contents);
  const parts = Array.isArray(contents) ? contents.map(c => doc.get(c)) : [contents];
  let text = "";
  for (const p of parts) if (p?.dict) text += latin1(await doc.streamData(p)) + "\n";

  const runs = [];
  const stack = [];
  let ctm = I, tm = I, tlm = I, leading = 0, size = 12, decode = null, undecodable = false;
  const operands = [];
  let arr = null;

  const show = (str) => {
    if (!decode) { undecodable = true; return; }
    const t = decode.decode(str);
    const m = mul(mul([size, 0, 0, size, 0, 0], tm), ctm);
    // The text matrix advances by the glyphs' widths (thousandths of an em,
    // scaled by the font size); where the NEXT glyph would go is where this
    // run ends, which is what decides whether a later run is a new word.
    tm = mul([1, 0, 0, 1, (decode.width(str) / 1000) * size, 0], tm);
    const e = mul(mul([size, 0, 0, size, 0, 0], tm), ctm);
    if (t) runs.push({ x: m[4], y: m[5], xEnd: e[4], h: Math.hypot(m[2], m[3]) || size, text: t });
  };

  for (const tok of lex(text)) {
    if (tok.t === "[") { arr = []; continue; }
    if (tok.t === "]") { operands.push(arr ?? []); arr = null; continue; }
    if (arr) { arr.push(tok); continue; }
    if (tok.t !== "op") { operands.push(tok); continue; }
    const n = (k) => operands[operands.length - k]?.v ?? 0;
    switch (tok.v) {
      case "q": stack.push(ctm); break;
      case "Q": ctm = stack.pop() ?? I; break;
      case "cm": ctm = mul([n(6), n(5), n(4), n(3), n(2), n(1)], ctm); break;
      case "BT": tm = tlm = I; break;
      case "Tf": size = n(1); decode = await decoderFor(operands[operands.length - 2]?.v); break;
      case "TL": leading = n(1); break;
      case "Tm": tm = tlm = [n(6), n(5), n(4), n(3), n(2), n(1)]; break;
      case "Td": tm = tlm = mul([1, 0, 0, 1, n(2), n(1)], tlm); break;
      case "TD": leading = -n(1); tm = tlm = mul([1, 0, 0, 1, n(2), n(1)], tlm); break;
      case "T*": tm = tlm = mul([1, 0, 0, 1, 0, -leading], tlm); break;
      case "Tj": show(operands[operands.length - 1]?.v ?? ""); break;
      case "'": tm = tlm = mul([1, 0, 0, 1, 0, -leading], tlm); show(operands[operands.length - 1]?.v ?? ""); break;
      case "\"": tm = tlm = mul([1, 0, 0, 1, 0, -leading], tlm); show(operands[operands.length - 1]?.v ?? ""); break;
      case "TJ": {
        const items = operands[operands.length - 1];
        if (Array.isArray(items)) {
          // Each string is its own run and each number moves the pen (negative
          // = rightward, in thousandths of an em). A kerning nudge leaves the
          // runs abutting; a word-sized one leaves a gap the line builder
          // reads as a space — the same rule as between separate Tj runs.
          for (const it of items) {
            if (it.t === "str") show(it.v);
            else if (it.t === "num") tm = mul([1, 0, 0, 1, (-it.v / 1000) * size, 0], tm);
          }
        }
        break;
      }
      default: break;
    }
    operands.length = 0;
  }
  return { runs, undecodable };
}

/** Group runs into lines by baseline, left to right. */
function linesOfRuns(runs) {
  const sorted = [...runs].sort((a, b) => b.y - a.y || a.x - b.x);
  const lines = [];
  for (const r of sorted) {
    const tol = Math.max(1.5, r.h * 0.35);
    const line = lines.find(l => Math.abs(l.y - r.y) <= tol);
    if (line) line.runs.push(r); else lines.push({ y: r.y, runs: [r] });
  }
  lines.sort((a, b) => b.y - a.y);
  return lines.map(l => {
    l.runs.sort((a, b) => a.x - b.x);
    let out = "", endX = -Infinity;
    for (const r of l.runs) {
      // A gap wider than a fraction of the font size is a word break; runs that
      // abut (a word split across two strings) are joined as written. A space
      // glyph is about a quarter em and kerning well under a tenth, so a sixth
      // of an em separates the two.
      if (out && r.x - endX > r.h * 0.16 && !/\s$/.test(out) && !/^\s/.test(r.text)) out += " ";
      out += r.text;
      endX = r.xEnd ?? r.x + r.text.length * r.h * 0.5;
    }
    return { y: l.y, x: l.runs[0]?.x ?? 0, text: out };
  });
}

/**
 * Read the text of a PDF as lines, page by page.
 *
 * @param {Uint8Array|ArrayBuffer} input
 * @returns {Promise<{pages: {lines: {x:number,y:number,text:string}[]}[], lines: string[], producer: string|null}>}
 * @throws {PdfTextError} reason ∈ not-pdf | encrypted | no-pages | unsupported-filter | bad-stream | no-text | undecodable
 */
export async function pdfTextLines(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const head = latin1(bytes.subarray(0, 1024));
  if (!head.includes("%PDF-")) throw new PdfTextError("not-pdf");
  const doc = new PdfDoc(bytes);
  if (/\/Encrypt\s/.test(doc.s.slice(-4096)) || /\/Encrypt\s*\d+\s+\d+\s+R/.test(doc.s)) {
    throw new PdfTextError("encrypted");
  }
  await doc.expandObjectStreams();

  // Page order from the page tree; file order is only a fallback, because a
  // producer is free to write page 3 before page 1.
  const pages = [];
  const catalog = [...doc.objs.values()].map(o => o.value ?? o.dict).find(d => d?.Type?.name === "Catalog");
  const walk = (node, res, seen = new Set()) => {
    const d = doc.dictOf(node);
    if (!d || seen.has(d)) return;
    seen.add(d);
    const resources = d.Resources ? doc.dictOf(d.Resources) : res;
    if (d.Type?.name === "Pages" || Array.isArray(d.Kids)) {
      for (const k of doc.get(d.Kids) ?? []) walk(k, resources, seen);
    } else if (d.Type?.name === "Page" || d.Contents) pages.push({ page: d, resources });
  };
  if (catalog?.Pages) walk(catalog.Pages, null);
  if (!pages.length) {
    for (const o of doc.objs.values()) {
      const d = o.value ?? o.dict;
      if (d?.Type?.name === "Page") pages.push({ page: d, resources: null });
    }
  }
  if (!pages.length) throw new PdfTextError("no-pages");

  const out = [];
  let undecodable = false;
  for (const { page, resources } of pages) {
    const r = await runsOfPage(doc, page, resources);
    undecodable ||= r.undecodable;
    out.push({ lines: linesOfRuns(r.runs) });
  }
  const lines = out.flatMap(p => p.lines.map(l => l.text));
  if (!lines.some(l => l.trim())) throw new PdfTextError(undecodable ? "undecodable" : "no-text");
  const producer = /\/Producer\s*\(([^)]*)\)/.exec(doc.s)?.[1] ?? null;
  return { pages: out, lines, producer };
}
