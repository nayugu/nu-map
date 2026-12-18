// BROWSER · the error lines: what they connect, where they land, what they cover.
//
// Reported as "a weird dotted red line next to one of my classes, within the
// class, that floats above the Settings box". Three separate defects wore that
// one description, and none of them is visible from Node — the lines are
// measured from rendered cards and drawn by a fixed SVG, so only a browser can
// say where a line ends up or what it is painted over:
//
//   1. A line from a course to ITSELF. A substitution whose substituting
//      course requires the course it stands in for inherits that edge as
//      X → X, always "same term", always wrong-order. fp === tp, and the
//      bezier's pull turns the zero-length path into a short red dashed
//      stroke with an arrowhead inside the card.
//   2. Lines measured once and never again on a layout change, so a resize
//      left them pointing where the cards used to be.
//   3. The sticky header at z 30 under the SVG at z 40, so the lines were
//      drawn across the Settings panel and over the bar itself.
//
// Skips itself rather than failing when the dev server is not up, matching
// the other files here.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";

const APP = process.env.NUMAP_URL ?? "http://localhost:5173";

async function reachable(url) {
  try {
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 1500);
    await fetch(url, { signal: c.signal });
    clearTimeout(timer);
    return true;
  } catch { return false; }
}
const up = await reachable(APP);

describe("browser · relation lines", { skip: up ? false : `no dev server at ${APP}` }, () => {
  let browser;
  before(async () => { ({ chromium: browser } = await import("playwright")); browser = await browser.launch(); });
  after(async () => { await browser?.close(); });

  /** Seeded through addInitScript — see coop-grant.browser.test.js for why. */
  const seed = (placements, substitutions) => `(${((pl, su) => {
    const P = "ncp-";
    localStorage.setItem(P + "plan-index", JSON.stringify([
      { id: "default", name: "T", studentType: "undergrad", parentId: null, lastOpened: Date.now() },
    ]));
    localStorage.setItem(P + "plan-data-default", JSON.stringify({
      version: 1, studentType: "undergrad",
      entSem: "fall", entYear: 2025, gradSem: "spring", gradYear: 2029, currentSemId: "fall2025",
      major: null, placements: pl, specialTermPl: {}, semOrders: {}, placedOut: [], substitutions: su,
    }));
    localStorage.setItem(P + "tour-seen", "true");
  }).toString()})(${JSON.stringify(placements)},${JSON.stringify(substitutions)})`;

  async function open({ placements, substitutions = [], width = 1500 }) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    await ctx.addInitScript(seed(placements, substitutions));
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e)));
    await page.goto(APP, { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    for (let i = 0; i < 6; i++) {
      const skip = page.getByRole("button", { name: /^Skip$/ }).first();
      if (await skip.count() && await skip.isVisible().catch(() => false)) {
        await skip.click().catch(() => {}); await page.waitForTimeout(250);
      } else break;
    }
    await page.waitForTimeout(1200);
    return { ctx, page, errors };
  }

  /**
   * Every drawn relation path, with its two endpoints mapped to SCREEN pixels
   * through the SVG's own transform — so the scroll shift and the desktop
   * uiScale are both accounted for, exactly as the browser paints them.
   */
  const linesOnScreen = (page) => page.evaluate(() =>
    [...document.querySelectorAll("svg path")]
      .filter(p => /url\(#end-/.test(p.getAttribute("marker-end") || ""))
      .map(p => {
        const nums = (p.getAttribute("d").match(/-?\d+(\.\d+)?/g) || []).map(Number);
        const m = p.getScreenCTM();
        const at = (x, y) => { const q = new DOMPoint(x, y).matrixTransform(m); return { x: q.x, y: q.y }; };
        return {
          marker: p.getAttribute("marker-end"),
          from: at(nums[0], nums[1]),
          to: at(nums[nums.length - 2], nums[nums.length - 1]),
        };
      }));

  /** Screen-space centre of the card whose code reads `code`. */
  const cardCentre = (page, code) => page.evaluate((code) => {
    const el = [...document.querySelectorAll('[draggable="true"]')]
      .filter(d => (d.textContent || "").replace(/\s+/g, " ").includes(code))
      .sort((a, b) => (a.textContent || "").length - (b.textContent || "").length)[0];
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, code);

  // CS 3650 needs CS 2510 or CS 3100 first. Placing it a year BEFORE CS 3100
  // is a real wrong-order violation — the control that proves the filter
  // below removes only self-lines, not lines.
  const WRONG_ORDER = { CS3650: "fall2025", CS3100: "fall2026" };

  test("a substitution that would point a course at itself draws no line", async () => {
    // CS 3100 recorded as CS 2510 — which CS 3100 itself lists as a
    // prerequisite. The inherited edge is CS 3100 → CS 3100.
    const { ctx, page, errors } = await open({
      placements: { CS3100: "fall2026", MATH2341: "fall2026" },
      substitutions: [{ from: "CS3100", to: "CS2510" }],
    });
    const lines = await linesOnScreen(page);
    await ctx.close();
    assert.deepEqual(errors, []);
    const self = lines.filter(l => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) < 1);
    assert.equal(self.length, 0, `a zero-length line is still drawn: ${JSON.stringify(self)}`);
  });

  test("selecting the course does not bring the self-line back", async () => {
    // The selection block has its OWN substitution loop, separate from the
    // always-on one, and it drew the same CS 3100 → CS 3100 line.
    const { ctx, page, errors } = await open({
      placements: { CS2100: "spr2026", CS3100: "fall2026", CS3700: "spr2027" },
      substitutions: [{ from: "CS3100", to: "CS2510" }],
    });
    await page.locator('[draggable="true"]', { hasText: "CS 3100" }).first().click();
    await page.waitForTimeout(700);
    const lines = await linesOnScreen(page);
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.equal(lines.filter(l => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) < 1).length, 0,
      "a zero-length line is drawn while CS 3100 is selected");
    // …and the substitution's REAL link survives: CS 3700 needs CS 2510 and
    // not CS 3100, so this green dashed line exists only through it.
    assert.ok(lines.some(l => /end-substitution-prereq\)/.test(l.marker)),
      `the substituted line to CS 3700 is gone: ${lines.map(l => l.marker).join(", ")}`);
  });

  test("a course the catalog lists as its own prerequisite draws no self-line, nor does its retake", async () => {
    // SPNS 1101's catalog prerequisite is SPNS 1101. A failed take plus a
    // retake used to draw a wrong-order line from the card to itself.
    const { ctx, page, errors } = await open({
      placements: { SPNS1101: "fall2025", "SPNS1101#2": "spr2026", SPNS1102: "fall2026" },
    });
    const lines = await linesOnScreen(page);
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.equal(lines.filter(l => Math.hypot(l.to.x - l.from.x, l.to.y - l.from.y) < 1).length, 0,
      `a zero-length line is still drawn: ${JSON.stringify(lines)}`);
  });

  test("a genuine wrong-order prerequisite still draws, card to card", async () => {
    const { ctx, page, errors } = await open({ placements: WRONG_ORDER });
    const lines = await linesOnScreen(page);
    const a = await cardCentre(page, "CS 3100"), b = await cardCentre(page, "CS 3650");
    await ctx.close();
    assert.deepEqual(errors, []);
    const order = lines.filter(l => /prerequisite-order/.test(l.marker));
    assert.equal(order.length, 1, `expected one wrong-order line, got ${JSON.stringify(lines)}`);
    assert.ok(a && b, "a seeded card did not render");
    assert.ok(Math.hypot(order[0].from.x - a.x, order[0].from.y - a.y) < 3, "line does not start on CS 3100");
    assert.ok(Math.hypot(order[0].to.x - b.x, order[0].to.y - b.y) < 3, "line does not end on CS 3650");
  });

  test("after a resize the line still starts and ends on its cards", async () => {
    const { ctx, page, errors } = await open({ placements: WRONG_ORDER, width: 1500 });
    // Narrow enough to reflow the rows, wide enough to stay on the desktop layout.
    await page.setViewportSize({ width: 1180, height: 900 });
    await page.waitForTimeout(800);
    const lines = (await linesOnScreen(page)).filter(l => /prerequisite-order/.test(l.marker));
    const a = await cardCentre(page, "CS 3100"), b = await cardCentre(page, "CS 3650");
    await ctx.close();
    assert.deepEqual(errors, []);
    assert.equal(lines.length, 1);
    const off = Math.max(Math.hypot(lines[0].from.x - a.x, lines[0].from.y - a.y),
                         Math.hypot(lines[0].to.x - b.x, lines[0].to.y - b.y));
    assert.ok(off < 3, `the line is ${off.toFixed(1)} px from its cards after a resize`);
  });

  test("the header, and every menu opening from it, paints above the lines", async () => {
    // Structural rather than pixel-sampled: the SVG ignores pointer events, so
    // elementFromPoint cannot see it. Both elements share one stacking context
    // (the scaled app container), so their z-indexes decide it outright.
    const { ctx, page } = await open({ placements: WRONG_ORDER });
    const z = await page.evaluate(() => {
      const header = document.querySelector("[data-timeline-header]");
      const svg = [...document.querySelectorAll("svg")].find(s => s.querySelector('marker[id^="end-"]'));
      return { header: Number(getComputedStyle(header).zIndex), lines: Number(getComputedStyle(svg).zIndex) };
    });
    await ctx.close();
    assert.ok(z.header > z.lines, `header z ${z.header} is not above the lines' z ${z.lines}`);
  });
});
