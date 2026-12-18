// BROWSER · a degree audit plan PDF becomes a plan, through the real Import button.
//
// The importer's decisions are pinned in Node (`test/unit/audit-import-*.test.js`).
// What Node cannot see is the path between them and the student: the file input
// routing a PDF away from the library-file importer and into New Plan, reading
// it with the browser's own DecompressionStream, the two-pass build that needs
// the cohort's program list, and `createPlan` writing the seed. Any one of those can
// be broken while every unit test stays green.
//
// The PDF is SYNTHETIC (test/helpers/syntheticPdf.js) — a real audit carries a
// student's name and NUID and must never enter the repo. The privacy assertion
// at the end checks the consequence rather than the parser: nothing the app
// wrote to storage contains the fixture's name or ID.
import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { ensureBuild, serveDist } from "./helpers/serveDist.js";
import { itextPdf, SAMPLE_PLAN_LINES } from "../helpers/syntheticPdf.js";

const SEED_NAME = "Seed plan for audit import";

describe("audit import · a plan PDF becomes a plan", () => {
  let browser, server, port, launchError = null;

  before(async () => {
    await ensureBuild();
    ({ server, port } = await serveDist());
    try {
      const { chromium } = await import("playwright");
      browser = await chromium.launch();
    } catch (e) { launchError = e; }
  });

  after(async () => {
    await browser?.close();
    await new Promise((r) => server?.close(r));
  });

  const seed = `(${((name) => {
    const K = "ncp-";
    if (localStorage.getItem(K + "plan-index")) return;   // once, not per navigation
    localStorage.setItem(K + "plan-index", JSON.stringify([
      { id: "default", name, studentType: "undergrad", parentId: null, lastOpened: Date.now() },
    ]));
    localStorage.setItem(K + "plan-data-default", JSON.stringify({
      version: 1, studentType: "undergrad",
      entSem: "fall", entYear: 2025, gradSem: "spring", gradYear: 2029,
      major: "", conc: "", minor1: "", placements: {},
      specialTermPl: {}, semOrders: {}, placedOut: [], substitutions: [],
    }));
    localStorage.setItem(K + "tour-seen", "true");
  }).toString()})(${JSON.stringify(SEED_NAME)})`;

  test("Import → PDF → Create plan writes a new plan with the audit's courses", async () => {
    assert.equal(launchError, null,
      `chromium unavailable — run \`npx playwright install chromium\`: ${launchError?.message}`);
    const ctx = await browser.newContext({ viewport: { width: 1500, height: 1000 } });
    await ctx.addInitScript(seed);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", e => errors.push(String(e?.message ?? e)));

    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load", timeout: 60_000 });

    // Plan menu → Manage… opens the library, which owns the Import input.
    const planBtn = page.locator(".hdr-btn", { hasText: SEED_NAME }).first();
    await planBtn.waitFor({ timeout: 30_000 });
    const skip = page.getByRole("button", { name: /^Skip$/ }).first();
    const manage = page.getByRole("button", { name: "Manage…" }).first();
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) {
      if (await skip.isVisible().catch(() => false)) { await skip.click().catch(() => {}); continue; }
      if (!(await manage.isVisible().catch(() => false))) await planBtn.click({ timeout: 500 }).catch(() => {});
      opened = await manage.click({ timeout: 500 }).then(() => true).catch(() => false);
    }
    assert.ok(opened, "could not open the plan library");

    const input = page.locator('input[type="file"][accept*=".pdf"]').first();
    await input.waitFor({ state: "attached", timeout: 15_000 });
    await input.setInputFiles({
      name: "view-plan.pdf", mimeType: "application/pdf",
      buffer: Buffer.from(itextPdf(SAMPLE_PLAN_LINES)),
    });

    // The PDF opens New Plan, filled in from the audit, rather than a sheet of
    // its own. The summary is drawn only once the PDF has been read and mapped.
    await page.getByText("New plan from degree audit").waitFor({ timeout: 15_000 });
    const summary = page.getByText(/courses from your degree audit will be added/);
    await summary.waitFor({ timeout: 15_000 });

    // "Show the PDF as read": every line, with where it went. It sits above
    // New Plan, and Escape closes only IT.
    await page.getByRole("button", { name: "Show the PDF as read" }).click();
    const view = page.getByRole("dialog", { name: "Your PDF, as read" });
    await view.waitFor({ timeout: 5_000 });
    const row = view.getByRole("listitem").filter({ hasText: "5180" });
    assert.match(await row.innerText(), /Summer B 2027/, "a course line does not say where it went");
    const coop = view.getByRole("listitem").filter({ hasText: "COOP 3945" });
    assert.match(await coop.innerText(), /Co-op, not added/);
    assert.ok(!/JANE|EXAMPLE|001234567/.test(await view.innerText()), "the view shows the student's identity");
    // The sample's one problem line: a course-list entry with no code. It must
    // stand out, not sit dimmed among the lines that are fine.
    const left = view.locator('[data-tone="left"]');
    assert.equal(await left.count(), 1, "only the no-code entry should be highlighted");
    assert.match(await left.innerText(), /NO AP CREDIT[\s\S]*No course code/);
    await page.keyboard.press("Escape");
    await view.waitFor({ state: "detached", timeout: 5_000 });
    assert.ok(await summary.isVisible(), "Escape on the view closed New Plan too");

    await page.getByRole("button", { name: "Create plan" }).click();
    await summary.waitFor({ state: "detached", timeout: 15_000 });

    const stored = await page.waitForFunction(() => {
      const idx = JSON.parse(localStorage.getItem("ncp-plan-index") ?? "[]");
      const made = idx.find(p => p.name === "My Plan");
      if (!made) return null;
      const slot = localStorage.getItem(`ncp-plan-data-${made.id}`);
      return slot ? {
        slot: JSON.parse(slot),
        open: JSON.parse(localStorage.getItem("ncp-plan-data-default")),
        all: Object.entries(localStorage).map(([k, v]) => k + v).join("\n"),
      } : null;
    }, null, { timeout: 15_000 }).then(h => h.jsonValue());

    const { placements, specialTermPl } = stored.slot;
    // Planned courses land in their own terms, not in Incoming Credit.
    assert.equal(placements.CS3000, "fall2027", "a planned course lost its term");
    assert.equal(placements.CS5180, "sumB2027", "the abbreviated title broke the code match");
    // Courses only: no co-op is placed, as a block or as a course.
    assert.deepEqual(specialTermPl ?? {}, {}, "a co-op was placed");
    // It is a NEW plan: the one that was open gains nothing.
    assert.deepEqual(stored.open.placements ?? {}, {}, "the import wrote into the open plan");
    // Nothing the app stored carries the student's identity.
    assert.ok(!/JANE|EXAMPLE|001234567/.test(stored.all), "the student's name or ID reached storage");

    assert.deepEqual(errors, [], `page errors: ${errors.join(" | ")}`);
    await ctx.close();
  });
});
