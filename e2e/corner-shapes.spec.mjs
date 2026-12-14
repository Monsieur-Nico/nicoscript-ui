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

test.describe("corner-shapes page", () => {
  test.beforeEach(async ({ page }) => page.goto("corner-shapes/"));
  const card = (page) => page.locator(".stage .corner-card");
  const slider = (page) => page.getByRole("slider", { name: "Level" });

  test("starts on the last level, the mix, with the base and every shape applied", async ({ page }) => {
    await expect(slider(page)).toHaveValue("5");
    expect(await enabledLevels(page)).toEqual([0, 1, 2, 3, 4, 5]);
    await expect(page.locator(".level-now")).toContainText("Mix");
    await expect(card(page)).toBeVisible();
    if (await supported(page)) expect(await corners(card(page))).toEqual(["squircle", "bevel", "squircle", "bevel"]);
  });

  test("the slider starts at level 0, the round card, and each level swaps the shape", async ({ page }) => {
    await slider(page).focus();
    await page.keyboard.press("Home");
    await expect(slider(page)).toHaveValue("0");
    expect(await enabledLevels(page)).toEqual([0]);
    await expect(page.locator(".level-now")).toContainText("Card");
    await expect(page.locator(".code .lv:visible")).toHaveCount(1);
    const round = await radius(card(page));
    const has = await supported(page);
    if (has) expect(await corners(card(page))).toEqual(["round", "round", "round", "round"]);

    for (const [n, shape] of [[1, "squircle"], [2, "bevel"], [3, "scoop"], [4, "notch"]]) {
      await page.keyboard.press("ArrowRight");
      await expect(slider(page)).toHaveValue(String(n));
      await expect(page.locator(`.code .lv[data-level="${n}"]`)).toHaveClass(/is-new/);
      if (has) expect(await corners(card(page))).toEqual([shape, shape, shape, shape]);
      // Without corner-shape the card keeps level 0's round corners and radius: the fallback.
      else expect(await radius(card(page))).toBe(round);
    }
  });

  test("the shelf shows all six side by side, each with its own shape whatever the slider says", async ({ page }) => {
    const previews = page.locator(".shelf .corner-card");
    await expect(previews).toHaveCount(6);
    await page.getByRole("button", { name: /Card/ }).first().click();
    if (await supported(page)) {
      const firsts = [];
      for (let i = 0; i < 6; i++) firsts.push((await corners(previews.nth(i)))[0]);
      expect(firsts).toEqual(["round", "squircle", "bevel", "scoop", "notch", "squircle"]);
    }
    await expect(page.locator(".shelf code")).toHaveText(["corner-shape: round", "corner-shape: squircle", "corner-shape: bevel", "corner-shape: scoop", "corner-shape: notch", "corner-shape: squircle bevel"]);
  });

  test("a shelf button jumps the slider to its level", async ({ page }) => {
    const shelf = page.locator(".shelf");
    await shelf.getByRole("button", { name: /Scoop/ }).click();
    await expect(slider(page)).toHaveValue("3");
    expect(await enabledLevels(page)).toEqual([0, 1, 2, 3]);
    await expect(page.locator(".level-now")).toContainText("Scoop");
    await expect(shelf.getByRole("button", { name: /Scoop/ })).toHaveAttribute("aria-pressed", "true");
    await expect(shelf.getByRole("button", { name: /Notch/ })).toHaveAttribute("aria-pressed", "false");
  });

  test("the card is a link keyboards reach, with a ring that follows its shape; the shelf's copies are out of the way", async ({ page }) => {
    await page.locator(".level-now").click();
    let ring = null;
    for (let i = 0; i < 30 && !ring; i++) {
      await page.keyboard.press("Tab");
      ring = await page.evaluate(() => {
        const el = document.activeElement;
        if (el?.closest(".shelf .variant-stage")) return { shelf: true };
        if (!el?.matches(".stage .corner-card")) return null;
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
    }
    expect(ring?.shelf).toBeUndefined();
    expect(ring?.style).toBe("solid");
    expect(ring?.width).toBeGreaterThanOrEqual(3);
  });

  test("the support note and badge match what this browser can do", async ({ page }) => {
    const has = await supported(page);
    await expect(page.locator('[data-support="1"]')).toHaveText(has ? /Corner shapes in this browser/ : /Round corners in this browser/);
    await expect(page.locator(".shelf-support")).toHaveText(has ? /draws all six shapes/ : /draws all six round/);
  });

  test.describe("copy buttons", () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });
    const clipboard = async (page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");

    test("copy the markup and the level on the slider, level 0 included", async ({ page }) => {
      await page.getByRole("button", { name: "Copy markup" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "corner-shapes.html"));
      await page.locator(".shelf").getByRole("button", { name: /Bevel/ }).click();
      await page.getByRole("button", { name: "Copy level 2" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "levels", "2-bevel.css"));
      await slider(page).focus();
      await page.keyboard.press("Home");
      await page.getByRole("button", { name: "Copy level 0" }).click();
      expect(await clipboard(page)).toBe(read("components", "corner-shapes", "levels", "0-card.css"));
      await expect(page.getByRole("status")).toHaveText("Level 0 copied");
    });
  });
});
