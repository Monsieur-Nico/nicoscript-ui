import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { componentCss } from "./build.mjs";
import { levelsOf, valueOf } from "./site.mjs";

const dir = join(import.meta.dirname, "..", "components", "corner-shapes");
const text = (...p) => readFileSync(join(dir, ...p), "utf8").replace(/\r\n/g, "\n");
const markup = text("corner-shapes.html");
const files = levelsOf("corner-shapes");
const level = (n) => text("levels", files.find((f) => parseInt(f) === n));
const uses = [1, 2, 3, 4];

test("a base at level 0, then four uses, in order", () => {
  assert.deepEqual(files, ["0-base.css", "1-squircle.css", "2-scoop.css", "3-bevel.css", "4-mix.css"]);
});

test("the markup is the four uses with no script, and fits the video's code panel", () => {
  for (const cls of ["corner-icon", "corner-avatar", "corner-btn", "corner-coupon", "corner-tag", "corner-chat"]) assert.match(markup, new RegExp(`class="${cls}[" ]`), cls);
  assert.match(markup, /<a class="corner-btn" href="[^"]+">/);
  assert.doesNotMatch(markup, /<script|\son[a-z]+=/i);
  for (const line of markup.split("\n")) assert.ok(line.length <= 48, `too long: ${line}`);
});

test("level 0 is what every browser gets: round corners, a focus ring, and nothing that moves", () => {
  const css = level(0);
  assert.match(css, /border-radius: /);
  assert.doesNotMatch(css, /corner-[a-z-]*shape/);
  assert.match(css, /\.corner-btn:focus-visible \{\n  outline: 3px solid/);
  assert.doesNotMatch(css, /transition|animation/);
});

test("every use is corner-shape behind @supports, on the radius level 0 already gave it", () => {
  for (const n of uses) {
    const css = level(n);
    assert.match(css, /^@supports \(corner-shape: squircle\) \{\n  \.corner-/, `level ${n}`);
    assert.doesNotMatch(css, /border-radius|transition|animation/, `level ${n}`);
    for (const line of css.split("\n")) assert.ok(line.length <= 42, `level ${n} too long: ${line}`);
  }
  assert.deepEqual(uses.map((n) => valueOf(level(n), "corner-shape")), ["squircle", "scoop", "bevel", "squircle squircle bevel"]);
});

test("the mix gives each side of the chat its own pointed corner", () => {
  assert.match(level(4), /\.corner-chat \.in \{\n    corner-bottom-left-shape: bevel;\n    corner-bottom-right-shape: squircle;\n/);
});

test("the joined CSS names the base and all four uses", () => {
  const css = componentCss(dir, "corner-shapes");
  assert.deepEqual([...css.matchAll(/\/\* level (\d+): (\S+) \*\//g)].map((m) => `${m[1]} ${m[2]}`), ["0 base", "1 squircle", "2 scoop", "3 bevel", "4 mix"]);
});
