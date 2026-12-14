import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n";
const enabledLevels = (page) => page.$$eval("style[data-level]", (els) => els.filter((s) => !s.disabled).map((s) => +s.dataset.level));
const backdrop = (page) => page.locator(".stage dialog").evaluate((el) => getComputedStyle(el, "::backdrop").backgroundColor);

test.describe("dialog page", () => {
  test.beforeEach(async ({ page }) => page.goto("dialog/"));
  const opener = (page) => page.locator(".stage").getByRole("button", { name: "Delete draft" });
  const dialog = (page) => page.getByRole("dialog", { name: "Delete draft?" });

  test("starts on the last level, closed, with the button that opens it", async ({ page }) => {
    await expect(page.getByRole("slider", { name: "Level" })).toHaveValue("5");
    expect(await enabledLevels(page)).toEqual([1, 2, 3, 4, 5]);
    await expect(opener(page)).toBeVisible();
    await expect(dialog(page)).toBeHidden();
  });

  test("the button opens it as a modal: focus moves in, and Tab can't reach the page behind", async ({ page }) => {
    await opener(page).click();
    await expect(dialog(page)).toBeVisible();
    expect(await dialog(page).evaluate((el) => el.matches(":modal"))).toBe(true);
    await expect(dialog(page).getByRole("button", { name: "Cancel" })).toBeFocused();
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      const where = await page.evaluate(() => {
        const el = document.activeElement;
        return !el || el === document.body ? "nowhere" : el.closest("dialog") ? "inside" : el.textContent.trim() || el.tagName;
      });
      expect(["inside", "nowhere"], `Tab ${i + 1} landed on ${where}, behind the dialog`).toContain(where);
    }
  });

  test("Escape closes it and gives focus back to its button", async ({ page }) => {
    await opener(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog(page)).toBeHidden();
    await expect(opener(page)).toBeFocused();
  });

  test("Cancel closes it, and so does a click outside it", async ({ page }) => {
    await opener(page).click();
    await dialog(page).getByRole("button", { name: "Cancel" }).click();
    await expect(dialog(page)).toBeHidden();
    await opener(page).click();
    await expect(dialog(page)).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(dialog(page)).toBeHidden();
  });

  test("the level slider builds it: the browser's backdrop at level 1, dimmed from level 2", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Level" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveValue("1");
    expect(await enabledLevels(page)).toEqual([1]);
    const plain = await backdrop(page);
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".level-now")).toContainText("Backdrop");
    expect(await backdrop(page)).not.toBe(plain);
    await opener(page).click();
    await expect(dialog(page)).toBeVisible();
  });

  for (const scheme of ["dark", "light"]) {
    test(`open in ${scheme} mode, it passes the automated accessibility checks, contrast included`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await opener(page).click();
      await expect(dialog(page)).toBeVisible();
      await expect(dialog(page)).toHaveCSS("opacity", "1");
      const { violations } = await new AxeBuilder({ page }).include(".stage dialog").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
    });
  }

  test("its buttons show a focus ring", async ({ page }) => {
    await opener(page).click();
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const s = getComputedStyle(document.activeElement);
      return { name: document.activeElement.textContent, width: parseFloat(s.outlineWidth), style: s.outlineStyle };
    });
    expect(ring.name).toBe("Delete");
    expect(ring.style).not.toBe("none");
    expect(ring.width).toBeGreaterThanOrEqual(2);
  });

  test.describe("copy buttons", () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });
    const clipboard = async (page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");

    test("copy the markup and a level", async ({ page }) => {
      await page.getByRole("button", { name: "Copy markup" }).click();
      expect(await clipboard(page)).toBe(read("components", "dialog", "dialog.html"));
      await page.getByRole("button", { name: /Backdrop/ }).click();
      await page.getByRole("button", { name: "Copy level 2" }).click();
      expect(await clipboard(page)).toBe(read("components", "dialog", "levels", "2-backdrop.css"));
    });
  });

  test("the support badge matches what this browser can do", async ({ page }) => {
    const discrete = await page.evaluate(() => CSS.supports("transition-behavior: allow-discrete"));
    await expect(page.locator('[data-support="1"]')).toHaveText(discrete ? /Fades in and out/ : /Opens without the fade/);
  });
});
