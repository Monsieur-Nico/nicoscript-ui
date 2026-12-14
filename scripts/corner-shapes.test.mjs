import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { componentCss } from "./build.mjs";
import { levelsOf } from "./site.mjs";

const dir = join(import.meta.dirname, "..", "components", "corner-shapes");
const text = (...p) => readFileSync(join(dir, ...p), "utf8").replace(/\r\n/g, "\n");
const markup = text("corner-shapes.html");
const files = levelsOf("corner-shapes");
const level = (n) => text("levels", files.find((f) => parseInt(f) === n));
const shapes = [1, 2, 3, 4, 5];

test("a base card at level 0, then five shapes, in order", () => {
  assert.deepEqual(files, ["0-card.css", "1-squircle.css", "2-bevel.css", "3-scoop.css", "4-notch.css", "5-mix.css"]);
});

test("the markup is one link card with no script, and fits the video's code panel", () => {
  assert.match(markup, /^<a class="corner-card" href="[^"]+">/);
  assert.match(markup, /<strong>[^<]+<\/strong>/);
  assert.doesNotMatch(markup, /<script|\son[a-z]+=/i);
  for (const line of markup.split("\n")) assert.ok(line.length <= 48, `too long: ${line}`);
});

test("level 0 is the card every browser gets: round corners, a focus ring, and nothing that moves", () => {
  const css = level(0);
  assert.match(css, /border-radius: /);
  assert.doesNotMatch(css, /corner-shape/);
  assert.match(css, /\.corner-card:focus-visible \{\n  outline: 3px solid/);
  assert.doesNotMatch(css, /transition|animation/);
});

test("every shape is one value of corner-shape, behind @supports, with its own radius", () => {
  for (const n of shapes) {
    const css = level(n);
    assert.match(css, /^@supports \(corner-shape: squircle\) \{\n  \.corner-card \{\n/, `level ${n}`);
    assert.match(css, /\n    border-radius: [\d.]+em;\n/, `level ${n}`);
    assert.doesNotMatch(css, /transition|animation/, `level ${n}`);
    for (const line of css.split("\n")) assert.ok(line.length <= 40, `level ${n} too long: ${line}`);
  }
  const values = shapes.map((n) => /\n    corner-shape: ([a-z ]+);\n/.exec(level(n))?.[1]);
  assert.deepEqual(values, ["squircle", "bevel", "scoop", "notch", "squircle bevel"]);
});

test("the joined CSS names the card and all five shapes", () => {
  const css = componentCss(dir, "corner-shapes");
  assert.deepEqual([...css.matchAll(/\/\* level (\d+): (\S+) \*\//g)].map((m) => `${m[1]} ${m[2]}`), ["0 card", "1 squircle", "2 bevel", "3 scoop", "4 notch", "5 mix"]);
});
