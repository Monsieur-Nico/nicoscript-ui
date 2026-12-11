import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { componentCss } from "./build.mjs";
import { levelsOf } from "./site.mjs";

const dir = join(import.meta.dirname, "..", "components", "tooltip");
const markup = readFileSync(join(dir, "tooltip.html"), "utf8");
const level = (n) => readFileSync(join(dir, "levels", levelsOf("tooltip")[n - 1]), "utf8");

test("the tooltip's levels, in order", () => {
  assert.deepEqual(levelsOf("tooltip"), ["1-bubble.css", "2-anchor.css", "3-flip.css", "4-arrow.css", "5-slide.css", "6-everywhere.css"]);
});

test("the markup is a real button whose interestfor and description point at a hint popover with the tooltip role", () => {
  const id = /<span class="tip" id="([^"]+)" popover="hint"\s+role="tooltip">/.exec(markup)?.[1];
  assert.ok(id, "a .tip span with an id, popover=hint and role=tooltip");
  assert.match(markup, new RegExp(`<button type="button" interestfor="${id}"\\s+aria-describedby="${id}">`));
  assert.match(markup, /^<span class="tooltip">/);
});

test("level 2 anchors each tooltip to its own button, so many can share a page", () => {
  const css = level(2);
  assert.match(css, /\.tooltip \{ anchor-scope: --tip; \}/);
  assert.match(css, /anchor-name: --tip/);
  assert.match(css, /position-anchor: --tip/);
  assert.match(css, /position-area: top/);
});

test("level 3 flips it below when there is no room above", () => {
  assert.match(level(3), /position-try-fallbacks: flip-block/);
});

test("level 4 points the arrow from the side it opened on, where anchored container queries exist", () => {
  const css = level(4);
  assert.match(css, /^@supports \(container-type: anchored\)/);
  assert.match(css, /container-type: anchored/);
  assert.match(css, /left: 50%;\n    translate: -50% 0;/);
  assert.match(css, /@container anchored\(fallback: flip-block\)/);
});

test("level 5 slides it out from its side, and only fades for reduced motion", () => {
  const css = level(5);
  assert.match(css, /margin-block-end: 0/);
  assert.match(css, /@starting-style/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n  \.tooltip \.tip \{\n    transition-property: opacity, display, overlay;/);
});

test("level 6 opens it on hover and keyboard focus where interestfor isn't supported", () => {
  const css = level(6);
  assert.match(css, /@supports not selector\(:interest-source\)/);
  assert.match(css, /:hover/);
  assert.match(css, /:focus-visible/);
});

test("the joined CSS names all six levels", () => {
  const css = componentCss(dir, "tooltip");
  assert.deepEqual([...css.matchAll(/\/\* level (\d+): (\S+) \*\//g)].map((m) => m[2]), ["bubble", "anchor", "flip", "arrow", "slide", "everywhere"]);
});
