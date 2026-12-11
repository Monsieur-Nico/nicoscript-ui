import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n";
const enabledLevels = (page) => page.$$eval("style[data-level]", (els) => els.filter((s) => !s.disabled).map((s) => +s.dataset.level));
const boxes = (page) => page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, mid: b.left + b.width / 2 }; };
  return { tip: r(document.querySelector(".stage .tip")), button: r(document.querySelector(".stage button")), arrow: getComputedStyle(document.querySelector(".stage .tip"), "::before").content };
});

test.describe("tooltip page", () => {
  test.beforeEach(async ({ page }) => page.goto("tooltip/"));
  const tip = (page) => page.locator(".stage").getByRole("tooltip");

  test("starts on the last level with the tooltip open above its button, arrow down", async ({ page }) => {
    await expect(page.getByRole("slider", { name: "Level" })).toHaveValue("6");
    expect(await enabledLevels(page)).toEqual([1, 2, 3, 4, 5, 6]);
    await expect(tip(page)).toBeVisible();
    await expect(tip(page)).toHaveText("Copy a link to this page");
    // It slides out for a fifth of a second; measure once it has landed.
    await expect(async () => {
      const b = await boxes(page);
      expect(b.tip.bottom).toBeLessThan(b.button.top);
      expect(Math.abs(b.tip.mid - b.button.mid)).toBeLessThan(2);
      expect(b.arrow).not.toBe("none");
    }).toPass();
  });

  test("it flips below the button when there's no room above", async ({ page }) => {
    await page.locator(".stage .tooltip").evaluate((el) => { el.style.cssText = "position: fixed; inset-block-start: 4px; inset-inline-start: 50%"; });
    await expect(async () => {
      const b = await boxes(page);
      expect(b.tip.top).toBeGreaterThan(b.button.bottom);
    }).toPass();
  });

  test("the level slider builds it: floating at level 1, anchored from level 2", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Level" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveValue("1");
    expect(await enabledLevels(page)).toEqual([1]);
    await expect(tip(page)).toBeVisible();
    // Level 1 is a popover with no anchor yet: centred in the window, not on the button.
    const viewport = page.viewportSize();
    let b = await boxes(page);
    expect(Math.abs(b.tip.mid - viewport.width / 2)).toBeLessThan(2);
    expect(b.arrow).toBe("none");

    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("2");
    await expect(page.locator(".level-now")).toContainText("Anchor");
    await expect(async () => {
      b = await boxes(page);
      expect(b.tip.bottom).toBeLessThan(b.button.top);
      expect(Math.abs(b.tip.mid - b.button.mid)).toBeLessThan(2);
    }).toPass();
  });

  test("hover and keyboard focus open it, and Escape closes it", async ({ page, isMobile }) => {
    test.skip(isMobile, "no hover or Tab key on a phone");
    await page.keyboard.press("Escape");
    await expect(tip(page)).toBeHidden();
    await page.locator(".stage button").hover();
    await expect(tip(page)).toBeVisible();
    await page.mouse.move(2, 2);
    await expect(tip(page)).toBeHidden();
    await page.locator(".stage button").focus();
    await expect(tip(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(tip(page)).toBeHidden();
  });

  test("the button is described by the tooltip", async ({ page }) => {
    await expect(page.locator(".stage").getByRole("button", { name: "Share" })).toHaveAccessibleDescription("Copy a link to this page");
  });

  test.describe("copy buttons", () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });
    const clipboard = async (page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");

    test("copy the markup and a level", async ({ page }) => {
      await page.getByRole("button", { name: "Copy markup" }).click();
      expect(await clipboard(page)).toBe(read("components", "tooltip", "tooltip.html"));
      await page.getByRole("button", { name: /Flip/ }).click();
      await page.getByRole("button", { name: "Copy level 3" }).click();
      expect(await clipboard(page)).toBe(read("components", "tooltip", "levels", "3-flip.css"));
    });
  });

  test("the support badges match what this browser can do", async ({ page }) => {
    const [interest, anchored] = await page.evaluate(() => [CSS.supports("selector(:interest-source)"), CSS.supports("container-type: anchored")]);
    await expect(page.locator('[data-support="1"]')).toHaveText(interest ? /Opens with interestfor/ : /Opens with :hover and :focus/);
    await expect(page.locator('[data-support="2"]')).toHaveText(anchored ? /Arrow follows the flip/ : /No arrow/);
  });
});
