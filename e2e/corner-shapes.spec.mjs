import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n";
const enabledLevels = (page) => page.$$eval("style[data-level]", (els) => els.filter((s) => !s.disabled).map((s) => +s.dataset.level));
const supported = (page) => page.evaluate(() => CSS.supports("corner-shape", "squircle"));
// The four corners, clockwise from the top left, as the browser computed them. Chrome gives each keyword as
// its superellipse() exponent, so they're named back.
const KEYWORDS = { "superellipse(1)": "round", "superellipse(2)": "squircle", "superellipse(0)": "bevel", "superellipse(-1)": "scoop", "superellipse(-infinity)": "notch" };
const corners = (loc) => loc.evaluate((el) => {
  const s = getComputedStyle(el);
  return ["top-left", "top-right", "bottom-right", "bottom-left"].map((c) => s.getPropertyValue(`corner-${c}-shape`).trim());
}).then((list) => list.map((v) => KEYWORDS[v] ?? v));
const radius = (loc) => loc.evaluate((el) => getComputedStyle(el).borderTopLeftRadius);
const all = (shape) => [shape, shape, shape, shape];

test.describe("corner-shapes page", () => {
  test.beforeEach(async ({ page }) => page.goto("corner-shapes/"));
  const piece = (page, sel) => page.locator(`.stage ${sel}`).first();
  const slider = (page) => page.getByRole("slider", { name: "Level" });
  // Which piece each level shapes, and how its corners end up.
  const uses = [
    [1, "Squircle", ".corner-icon", all("squircle")],
    [2, "Scoop", ".corner-coupon", all("scoop")],
    [3, "Bevel", ".corner-tag", all("bevel")],
    [4, "Mix", ".corner-chat p:not(.in)", ["squircle", "squircle", "bevel", "squircle"]],
  ];

  test("starts on the last level, the mix, with the base and every use applied", async ({ page }) => {
    await expect(slider(page)).toHaveValue("4");
    expect(await enabledLevels(page)).toEqual([0, 1, 2, 3, 4]);
    await expect(page.locator(".level-now")).toContainText("Mix");
    for (const sel of [".corner-icon", ".corner-btn", ".corner-coupon", ".corner-tag", ".corner-chat"]) await expect(piece(page, sel)).toBeVisible();
    if (await supported(page)) {
      for (const [, , sel, shape] of uses) expect(await corners(piece(page, sel)), sel).toEqual(shape);
      // Bubbles from the other person point the other way.
      expect(await corners(piece(page, ".corner-chat .in"))).toEqual(["squircle", "squircle", "squircle", "bevel"]);
    }
  });

  test("the slider starts at level 0, all round, and each level shapes its own piece", async ({ page }) => {
    await slider(page).focus();
    await page.keyboard.press("Home");
    await expect(slider(page)).toHaveValue("0");
    expect(await enabledLevels(page)).toEqual([0]);
    await expect(page.locator(".level-now")).toContainText("Base");
    await expect(page.locator(".code .lv:visible")).toHaveCount(1);
    const has = await supported(page);
    const rounds = {};
    for (const [, , sel] of uses) {
      rounds[sel] = await radius(piece(page, sel));
      if (has) expect(await corners(piece(page, sel)), sel).toEqual(all("round"));
    }

    for (const [n, name, sel, shape] of uses) {
      await page.keyboard.press("ArrowRight");
      await expect(slider(page)).toHaveValue(String(n));
      await expect(page.locator(".level-now")).toContainText(name);
      await expect(page.locator(`.code .lv[data-level="${n}"]`)).toHaveClass(/is-new/);
      if (has) expect(await corners(piece(page, sel)), sel).toEqual(shape);
      // Without corner-shape the piece keeps level 0's round corners: the fallback.
      else expect(await radius(piece(page, sel))).toBe(rounds[sel]);
      // No level changes the radius level 0 gave.
      expect(await radius(piece(page, sel))).toBe(rounds[sel]);
    }
  });

  test("the button is a link keyboards reach, with a ring that follows its shape", async ({ page }) => {
    await page.locator(".level-now").click();
    let ring = null;
    for (let i = 0; i < 30 && !ring; i++) {
      await page.keyboard.press("Tab");
      ring = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el?.matches(".stage .corner-btn")) return null;
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
    }
    expect(ring?.style).toBe("solid");
    expect(ring?.width).toBeGreaterThanOrEqual(3);
  });

  test("the support badge matches what this browser can do", async ({ page }) => {
    const has = await supported(page);
    await expect(page.locator('[data-support="1"]')).toHaveText(has ? /Corner shapes in this browser/ : /Round corners in this browser/);
  });

  test.describe("copy buttons", () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });
    const clipboard = async (page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");

    test("copy the markup and the level on the slider, level 0 included", async ({ page }) => {
      await page.getByRole("button", { name: "Copy markup" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "corner-shapes.html"));
      await page.locator(".ticks").getByRole("button", { name: /Bevel/ }).click();
      await page.getByRole("button", { name: "Copy level 3" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "levels", "3-bevel.css"));
      await slider(page).focus();
      await page.keyboard.press("Home");
      await page.getByRole("button", { name: "Copy level 0" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "levels", "0-base.css"));
      await expect(page.getByRole("status")).toHaveText("Level 0 copied");
    });
  });
});
