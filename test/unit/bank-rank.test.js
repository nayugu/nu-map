// UNIT · the ORDER of the bank's ranking rungs.
//
// ── Why this file exists, and why the browser test was not enough ───
//
// The retired tie-break shipped with two browser tests and they were not
// worthless — they killed "drop the rung entirely" and "turn it into a filter".
// But `mutation-probe.js --only retired:` produced a SURVIVOR: moving
// retirement ABOVE relevance changed nothing any browser test could see.
//
// The reason is worth keeping, because it is a trap that will recur. The
// natural test for "score still wins" is *type a retired course's own code and
// check it comes first* — and that query matches exactly ONE course. There is
// nothing for it to outrank, so the assertion holds under every possible
// comparator. It looked like a rank test and was a presence test.
//
// Rank order between two hits of DIFFERENT score needs two hits with different
// scores AND different retirement, and hunting a real (query, live, retired)
// triple out of the catalog that produces that is far harder than stating the
// case directly. So the comparator moved to `src/core/bankRank.js` and the
// rungs are exercised against each other here.
//
// A SKIP or a vacuous pass is the dangerous outcome, not a failure — every
// assertion below is written so that the wrong comparator makes it fail, and
// `mutation-probe.js --only retired:` is what checks that claim.
import { test, describe } from "node:test";
import assert from "node:assert/strict";

import { compareBankHits, retiredRank, bankHitScore } from "../../src/core/bankRank.js";

/** The bank's real tie-break: A-Z by course code. */
const byCode = (a, b) => a.code.localeCompare(b.code);

const hit = (code, score, retired = false) => ({ c: { code, retired }, score });

/** Sort with the real comparator and return the codes in order. */
const order = (...hits) =>
  hits.slice().sort((a, b) => compareBankHits(a, b, byCode)).map(h => h.c.code);

describe("bankRank › the rungs, in order", () => {
  test("rung 1: relevance beats everything", () => {
    // THE SURVIVOR. Putting retirement above score reverses this, and no
    // browser test could see it. A retired course that matches the query
    // better must still win — typing a retired course's own code is asking
    // for that course, and burying it under every loosely-matching live
    // course is the filter behaviour by another route.
    assert.deepEqual(
      order(hit("ZZ 1000", 1, false), hit("AA 1000", 8, true)),
      ["AA 1000", "ZZ 1000"],
      "a better-scoring RETIRED course was outranked by a weaker LIVE one — " +
      "the retirement rung has been moved above relevance");

    // …and symmetrically, so the assertion is not passing on the tie-break.
    assert.deepEqual(
      order(hit("AA 1000", 1, true), hit("ZZ 1000", 8, false)),
      ["ZZ 1000", "AA 1000"]);
  });

  test("rung 2: at equal relevance, live sorts above retired", () => {
    // The measured defect: 389 retired courses share a subject and title with
    // a live one (NEU renumbers rather than retires), a title query scores
    // both identically, and the old — lower — code won the alphabetical
    // tie-break in 292 of them.
    assert.deepEqual(
      order(hit("ALY 6015", 4, true), hit("ALY 6125", 4, false)),
      ["ALY 6125", "ALY 6015"],
      "the retired twin outranked the live course it was renumbered to");

    // Order of ARGUMENTS must not decide it. A comparator that is right only
    // for one input order is not a comparator.
    assert.deepEqual(
      order(hit("ALY 6125", 4, false), hit("ALY 6015", 4, true)),
      ["ALY 6125", "ALY 6015"]);
  });

  test("rung 3: equal relevance and equal retirement fall to the caller's sort", () => {
    assert.deepEqual(
      order(hit("CS 3000", 4, false), hit("CS 1800", 4, false)),
      ["CS 1800", "CS 3000"]);
    // Two RETIRED courses still order among themselves — the rung sinks them
    // as a group, it does not collapse them into an arbitrary order.
    assert.deepEqual(
      order(hit("CS 3000", 4, true), hit("CS 1800", 4, true)),
      ["CS 1800", "CS 3000"]);
  });

  test("the retired rung never removes a result", () => {
    // A tie-break, not a filter. Three years of archive editions are courses
    // students actually TOOK; one recording CS 2500 from 2023 has to be able
    // to find it. Whatever goes in comes out.
    const hits = [hit("A 1", 4, true), hit("B 2", 9, false), hit("C 3", 4, true), hit("D 4", 1, false)];
    assert.equal(order(...hits).length, 4);
    assert.deepEqual(new Set(order(...hits)), new Set(["A 1", "B 2", "C 3", "D 4"]));
  });
});

describe("bankRank › retiredRank", () => {
  test("live is 0 and retired is 1, so ascending order sinks the retired one", () => {
    // The sign is the whole rung. Flipping it promotes every retired course.
    assert.equal(retiredRank({ retired: false }), 0);
    assert.equal(retiredRank({ retired: true }), 1);
    assert.ok(retiredRank({ retired: false }) < retiredRank({ retired: true }));
  });

  test("a course with no `retired` field is treated as live", () => {
    // Most of the catalog carries no such field at all — absent must mean
    // live, not throw and not sink. `undefined - 0` is NaN, and a NaN
    // comparator silently produces an arbitrary order rather than an error.
    assert.equal(retiredRank({}), 0);
    assert.equal(retiredRank(undefined), 0);
    assert.equal(retiredRank(null), 0);
    assert.ok(Number.isFinite(compareBankHits(
      { c: {}, score: 1 }, { c: {}, score: 1 }, () => 0)));
  });
});

// ── A course code typed without its space ────────────────────────────
// Reported from the roadmap: "CS 3000" found the course and "CS3000" found
// nothing, because the bank matched the query exactly as typed against
// "cs 3000 <title>". Measured on the catalog when this landed: over 1,444
// ordinary (non-code) queries no course's score moved, and every prefix of
// every code keeps its course.
describe("bankHitScore: a code typed without the space", () => {
  const C = (subject, number, title, extra = {}) => ({ subject, number, title, ...extra });
  const catalog = [
    C("CS", "3000", "Algorithms and Data"),
    C("ECS", "3000", "Some Other Course"),
    C("CS", "3001", "Recitation for CS 3000"),
    C("CS", "2500", "Fundamentals of Computer Science 1"),
    C("GE", "4900", "Special Topics in Gender"),
    C("ARTD", "2380", "3D Modeling"),
    C("EDU", "6000", "Teaching K12 Science"),
    // Hypothetical: no catalog title holds a joined code today (0 of 8,521),
    // but one that did must rank below the course it names.
    C("XYZ", "1000", "Bridge to CS3000"),
  ];
  const search = (q) => {
    const tokens = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return catalog.map(c => ({ c, score: bankHitScore(c, tokens) }))
      .filter(h => h.score !== null)
      .sort((a, b) => compareBankHits(a, b, (x, y) => `${x.subject}${x.number}`.localeCompare(`${y.subject}${y.number}`)))
      .map(h => `${h.c.subject} ${h.c.number}`);
  };

  test("with or without the space, any case, the course is found and ranked first", () => {
    for (const q of ["CS3000", "cs3000", "Cs3000", "CS 3000", "cs-3000", "  cs3000  "]) assert.equal(search(q)[0], "CS 3000", q);
    assert.equal(search("GE4900")[0], "GE 4900");
    assert.equal(search("ARTD2380")[0], "ARTD 2380");
  });

  test("a code inside another subject's code is not a hit", () => {
    // "cs3000" is a substring of "ecs3000"; a prefix test cannot see it.
    // (XYZ 1000 follows only because its TITLE says "CS3000".)
    assert.deepEqual(search("cs3000"), ["CS 3000", "XYZ 1000"]);
    assert.ok(!search("cs30").includes("ECS 3000"));
  });

  test("typing a code character by character never loses the course", () => {
    for (const c of catalog) {
      const full = `${c.subject}${c.number}`.toLowerCase();
      for (let k = 1; k <= full.length; k++) assert.ok(search(full.slice(0, k)).includes(`${c.subject} ${c.number}`), full.slice(0, k));
    }
  });

  test("a code hit ranks above a title that merely contains the code", () => {
    // XYZ 1000 sorts LAST alphabetically too, so check it against a tieSort
    // that would put it first: only the score can keep it below.
    assert.deepEqual(search("cs30"), ["CS 3000", "CS 3001", "XYZ 1000"]);
    const tokens = ["cs3000"];
    const hits = catalog.map(c => ({ c, score: bankHitScore(c, tokens) })).filter(h => h.score !== null)
      .sort((a, b) => compareBankHits(a, b, (x, y) => (y.subject === "XYZ") - (x.subject === "XYZ")));
    assert.deepEqual(hits.map(h => h.c.subject), ["CS", "XYZ"]);
  });

  test("other queries are scored exactly as before: subject, spaced code, title words", () => {
    assert.equal(bankHitScore(catalog[0], ["cs"]), 8);
    assert.equal(bankHitScore(catalog[0], ["cs", "3000"]), 10);
    assert.equal(bankHitScore(catalog[0], ["algorithms"]), 1);
    assert.equal(bankHitScore(catalog[0], ["zzz"]), null);
    // Letters-then-digits words in TITLES still match as title words.
    assert.deepEqual(search("3d"), ["ARTD 2380"]);
    assert.deepEqual(search("k12"), ["EDU 6000"]);
  });

  test("every token must match, joined or not", () => {
    assert.deepEqual(search("cs3000 algorithms"), ["CS 3000"]);
    assert.deepEqual(search("cs3000 cs2500"), []);
    assert.deepEqual(search("cs3000 zzz"), []);
  });
});
