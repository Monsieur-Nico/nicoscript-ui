import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { componentCss } from "../scripts/build.mjs";

const root = join(import.meta.dirname, "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd() + "\n";

const enabledLevels = (page) => page.$$eval("style[data-level]", (els) => els.filter((s) => !s.disabled).map((s) => +s.dataset.level));
const trackColour = (page) => page.locator(".stage .track").evaluate((el) => getComputedStyle(el).backgroundColor);

test.describe("home", () => {
  test("links the corner shapes", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Corner shapes" }).click();
    await expect(page).toHaveURL(/\/corner-shapes\/$/);
  });

  test("links the dialog", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Dialog" }).click();
    await expect(page).toHaveURL(/\/dialog\/$/);
  });

  test("links the tooltip", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: "Tooltip" }).click();
    await expect(page).toHaveURL(/\/tooltip\/$/);
  });

  test("introduces the library and links the toggle", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("NicoScript UI");
    await expect(page.getByText("zero JavaScript").first()).toBeVisible();
    await page.getByRole("link", { name: "Toggle switch" }).click();
    await expect(page).toHaveURL(/\/toggle\/$/);
  });
});

test.describe("toggle page", () => {
  test.beforeEach(async ({ page }) => page.goto("toggle/"));

  test("starts on the last level with every level applied", async ({ page }) => {
    await expect(page.getByRole("slider", { name: "Level" })).toHaveValue("5");
    expect(await enabledLevels(page)).toEqual([1, 2, 3, 4, 5]);
    await expect(page.locator(".level-now")).toContainText("Squircle");
  });

  test("the slider builds the demo and its CSS up level by level", async ({ page }) => {
    const slider = page.getByRole("slider", { name: "Level" });
    await slider.focus();
    await page.keyboard.press("Home");
    await expect(slider).toHaveValue("1");
    expect(await enabledLevels(page)).toEqual([1]);
    await expect(page.locator(".code .lv:visible")).toHaveCount(1);
    // Level 1 has no thumb yet.
    expect(await page.locator(".stage .track").evaluate((el) => getComputedStyle(el, "::after").content)).toBe("none");

    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("2");
    expect(await enabledLevels(page)).toEqual([1, 2]);
    await expect(page.locator(".code .lv:visible")).toHaveCount(2);
    await expect(page.locator('.code .lv[data-level="2"]')).toHaveClass(/is-new/);
    await expect(page.locator(".level-now")).toContainText("Thumb");
    // At level 2 the switch doesn't react yet: checking it leaves the track grey.
    const off = await trackColour(page);
    await page.locator(".stage label").click();
    expect(await trackColour(page)).toBe(off);

    await slider.focus();
    await page.keyboard.press("ArrowRight");
    await expect(slider).toHaveValue("3");
    await page.locator(".stage").getByRole("switch").check();
    expect(await trackColour(page)).toBe("rgb(0, 224, 176)");
  });

  test("the level names jump straight to a level", async ({ page }) => {
    await page.getByRole("button", { name: /Spring/ }).click();
    await expect(page.getByRole("slider", { name: "Level" })).toHaveValue("4");
    expect(await enabledLevels(page)).toEqual([1, 2, 3, 4]);
  });

  test("the demo works from the keyboard", async ({ page }) => {
    const sw = page.locator(".stage").getByRole("switch", { name: "Wi-Fi" });
    await sw.focus();
    await expect(sw).toBeChecked();
    await page.keyboard.press("Space");
    await expect(sw).not.toBeChecked();
    await page.keyboard.press("Space");
    await expect(sw).toBeChecked();
  });

  test.describe("copy buttons", () => {
    test.use({ permissions: ["clipboard-read", "clipboard-write"] });
    // The OS clipboard may hand back Windows line endings; what was written is compared.
    const clipboard = async (page) => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");

    test("copy the markup", async ({ page }) => {
      await page.getByRole("button", { name: "Copy markup" }).click();
      expect(await clipboard(page)).toBe(read("components", "toggle", "toggle.html"));
      await expect(page.getByRole("status")).toHaveText("Markup copied");
    });

    test("copy the level on the slider", async ({ page }) => {
      await page.getByRole("button", { name: /Thumb/ }).click();
      await page.getByRole("button", { name: "Copy level 2" }).click();
      expect(await clipboard(page)).toBe(read("components", "toggle", "levels", "2-thumb.css"));
      await expect(page.getByRole("status")).toHaveText("Level 2 copied");
    });

    test("copy the whole component", async ({ page }) => {
      await page.getByRole("button", { name: "Copy all 5 levels" }).click();
      expect(await clipboard(page)).toBe(componentCss(join(root, "components", "toggle"), "toggle"));
    });

    test("copy the tokens", async ({ page }) => {
      await page.getByRole("button", { name: "Copy tokens.css" }).click();
      expect(await clipboard(page)).toBe(read("tokens", "tokens.css"));
    });
  });

  test("the support badge matches what this browser can do", async ({ page }) => {
    const squircle = await page.evaluate(() => CSS.supports("corner-shape", "squircle"));
    await expect(page.locator(".support")).toHaveText(squircle ? /Squircle corners in this browser/ : /Round pill in this browser/);
    await expect(page.locator(".badges")).toContainText("0 KB JS");
  });
});

for (const scheme of ["dark", "light"]) {
  test.describe(`${scheme} mode`, () => {
    test.use({ colorScheme: scheme });
    for (const path of ["./", "toggle/", "tooltip/", "dialog/", "corner-shapes/"]) {
      test(`${path} passes the automated accessibility checks, contrast included`, async ({ page }) => {
        await page.goto(path);
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    }
  });
}

for (const path of ["toggle/", "tooltip/", "dialog/", "corner-shapes/"]) test(`every focusable control on ${path} shows a visible focus ring`, async ({ page }) => {
  await page.goto(path);
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const s = getComputedStyle(el);
      const stage = el.closest(".stage");
      const visible = (st) => st.outlineStyle !== "none" && parseFloat(st.outlineWidth) >= 2;
      return { name: el.textContent?.trim() || el.getAttribute("aria-label") || el.tagName, ok: visible(s) || (stage && visible(getComputedStyle(stage))) };
    });
    if (!ring) break;
    expect(ring.ok, `focus ring on ${ring.name}`).toBe(true);
  }
});
