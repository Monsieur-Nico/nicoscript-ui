import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { componentCss } from "./build.mjs";
import { levelsOf } from "./site.mjs";

const dir = join(import.meta.dirname, "..", "components", "dialog");
const text = (...p) => readFileSync(join(dir, ...p), "utf8").replace(/\r\n/g, "\n");
const markup = text("dialog.html");
const level = (n) => text("levels", levelsOf("dialog")[n - 1]);

test("the dialog's levels, in order", () => {
  assert.deepEqual(levelsOf("dialog"), ["1-card.css", "2-backdrop.css", "3-actions.css", "4-fade.css", "5-spring.css"]);
});

test("the markup is a real dialog that a button opens as a modal, with invoker commands and no script", () => {
  const id = /<dialog id="([^"]+)" closedby="any"/.exec(markup)?.[1];
  assert.ok(id, "a <dialog> with an id and closedby=any");
  assert.match(markup, new RegExp(`<button type="button" command="show-modal"\\s+commandfor="${id}">`));
  assert.equal([...markup.matchAll(new RegExp(`command="close"\\s+commandfor="${id}"`, "g"))].length, 2, "Cancel and Delete both close it");
  const title = /aria-labelledby="([^"]+)"/.exec(markup)?.[1];
  assert.match(markup, new RegExp(`<h2 id="${title}">`));
  assert.match(markup, /^<div class="dialog">/);
  assert.doesNotMatch(markup, /<script|onclick/);
});

test("the markup fits the video's code panel", () => {
  for (const line of markup.split("\n")) assert.ok(line.length <= 48, `too long: ${line}`);
});

test("level 2 dims the page behind it with ::backdrop", () => {
  assert.match(level(2), /\.dialog dialog::backdrop \{/);
});

test("level 3 lines up the buttons and rings the focused one", () => {
  const css = level(3);
  assert.match(css, /justify-content: end/);
  assert.match(css, /:focus-visible/);
});

test("level 4 fades it in and out of the top layer", () => {
  const css = level(4);
  assert.match(css, /transition-behavior: allow-discrete/);
  assert.match(css, /overlay/);
  assert.match(css, /display/);
  assert.match(css, /@starting-style/);
  assert.match(css, /:not\(\[open\]\)::backdrop/);
});

test("level 5 gives it a spring, and only fades for reduced motion", () => {
  const css = level(5);
  assert.match(css, /linear\(/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n  \.dialog dialog \{\n    transition-property: opacity, display, overlay;/);
});

test("the joined CSS names all five levels", () => {
  const css = componentCss(dir, "dialog");
  assert.deepEqual([...css.matchAll(/\/\* level (\d+): (\S+) \*\//g)].map((m) => m[2]), ["card", "backdrop", "actions", "fade", "spring"]);
});
