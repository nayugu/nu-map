// ═══════════════════════════════════════════════════════════════════
// ABBREVIATED TITLE ↔ CATALOG TITLE  (pure)
//
// Banner stores a 30-character short title, and that is what every uAchieve
// document prints: "Renfrcmnt Lrning/Seq Decsn Mk" for "Reinforcement Learning
// and Sequential Decision Making". This scores how well such a title can be
// an abbreviation of a full one.
//
// ## Where it is used, and where it is NOT
//
// The course CODE is what identifies a course; on the one real plan export we
// hold, all 61 printed codes resolve in the catalog. So the title never chooses
// a course on its own. It is used for two things only:
//
//   1. a SUGGESTION when a code does not resolve (renumbered, or retired past
//      what we keep) — offered to the student, never applied for them;
//   2. a note when a resolved code's title does not look like it at all, which
//      is the shape a reused number would take.
//
// A section title is not the catalog title either: ENGW 3315 printed
// "InterdiscAWD MultilingualWrit", which is its SECTION's topic. So a low score
// is information, never an error.
//
// ## The rule
//
// An abbreviated word matches a full word when it starts with the same letter
// and its remaining letters appear in the full word IN ORDER — the way a
// registrar abbreviates (drop vowels, cut the tail). "Engr" ⊂ "Engineering",
// "Decsn" ⊂ "Decision", "Reportin" ⊂ "Reporting". An all-caps word may also be
// an acronym of consecutive full words ("AWD"). Numbers must match exactly,
// because "Calculus 1" and "Calculus 2" differ only there.
// ═══════════════════════════════════════════════════════════════════

const STOP = new Set(["and", "of", "the", "for", "in", "to", "a", "an", "with", "on", "at"]);

/** Split into words, also at camelCase joins ("InterdiscAWD" → Interdisc, AWD). */
export function words(s) {
  return String(s ?? "")
    .replace(/&/g, " and ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean);
}

const isSubseq = (abbr, full) => {
  let j = 0;
  for (let i = 0; i < full.length && j < abbr.length; i++) if (full[i] === abbr[j]) j++;
  return j === abbr.length;
};

/** Does one abbreviated word stand for one full word? */
function wordMatches(a, f) {
  if (/^\d+$/.test(a) || /^\d+$/.test(f)) return a === f;
  a = a.toLowerCase(); f = f.toLowerCase();
  if (a[0] !== f[0]) return false;
  return isSubseq(a.slice(1), f.slice(1));
}

/**
 * Score in [0, 1]: the share of the abbreviation's meaningful words that can be
 * matched, in order, against the full title's words.
 *
 * @param {string} abbr  the printed (abbreviated) title
 * @param {string} full  a catalog title
 */
export function abbrevScore(abbr, full) {
  return abbrevMatch(abbr, full).recall;
}

/**
 * Both directions of the match. `recall` is the score (how much of the
 * abbreviation is explained); `precision` is how much of the full title was
 * used, which only BREAKS TIES — "Physics 1" explains "Physics 1" and
 * "Physics 1 for Engineering" equally well, and the tighter one is likelier.
 * It is never a score of its own: Banner truncates at 30 characters, so a
 * long title is legitimately only half-covered by its own abbreviation.
 */
export function abbrevMatch(abbr, full) {
  const A = words(abbr).filter(w => !STOP.has(w.toLowerCase()));
  const F = words(full);
  const meaningfulF = F.filter(w => !STOP.has(w.toLowerCase())).length;
  if (!A.length || !F.length) return { recall: 0, precision: 0 };
  let j = 0, matched = 0, used = 0;
  for (const a of A) {
    let hit = false;
    for (let k = j; k < F.length; k++) {
      if (STOP.has(F[k].toLowerCase()) && !/^\d+$/.test(a)) continue;
      if (wordMatches(a, F[k])) { j = k + 1; hit = true; used++; break; }
      // An acronym: AWD → Advanced Writing (in the) Disciplines.
      if (a.length >= 2 && a === a.toUpperCase() && /^[A-Z]+$/.test(a)) {
        const initials = [];
        let m = k;
        while (m < F.length && initials.length < a.length) {
          if (!STOP.has(F[m].toLowerCase())) initials.push(F[m][0].toUpperCase());
          m++;
        }
        if (initials.join("") === a) { j = m; hit = true; used += a.length; break; }
      }
    }
    if (hit) matched++;
  }
  return { recall: matched / A.length, precision: meaningfulF ? Math.min(1, used / meaningfulF) : 0 };
}

/**
 * Rank candidate courses for an abbreviated title.
 *
 * @param {string} abbr
 * @param {{id: string, title: string}[]} candidates
 * @param {{min?: number, limit?: number}} [opts]
 * @returns {{id: string, title: string, score: number}[]} best first
 */
export function rankByTitle(abbr, candidates, { min = 0.75, limit = 3 } = {}) {
  return candidates
    .map(c => { const m = abbrevMatch(abbr, c.title); return { id: c.id, title: c.title, score: m.recall, tight: m.precision }; })
    .filter(c => c.score >= min)
    .sort((a, b) => b.score - a.score || b.tight - a.tight || a.id.localeCompare(b.id))
    .slice(0, limit)
    .map(({ tight, ...c }) => c);
}
