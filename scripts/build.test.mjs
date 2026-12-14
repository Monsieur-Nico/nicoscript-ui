import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build, componentCss } from "./build.mjs";

const root = join(import.meta.dirname, "..");

test("a component's CSS is its levels, in order, each named", () => {
  const css = componentCss(join(root, "components", "toggle"), "toggle");
  const order = [...css.matchAll(/\/\* level (\d+): (\S+) \*\//g)].map((m) => `${m[1]} ${m[2]}`);
  assert.deepEqual(order, ["1 track", "2 thumb", "3 switch", "4 spring", "5 squircle"]);
  assert.match(css, /\.toggle:has\(:checked\) \.track::after \{\n  translate: 1\.25em 0;/);
});

test("every component has markup, 3 to 6 levels, and only reads tokens it defines", () => {
  const tokens = readFileSync(join(root, "tokens", "tokens.css"), "utf8");
  for (const name of readdirSync(join(root, "components"))) {
    const dir = join(root, "components", name);
    readFileSync(join(dir, `${name}.html`), "utf8");
    const levels = readdirSync(join(dir, "levels")).filter((f) => f.endsWith(".css"));
    assert.ok(levels.length >= 3 && levels.length <= 6, `${name}: ${levels.length} levels`);
    for (const [, v] of componentCss(dir, name).matchAll(/var\((--ns-[a-z-]+)\)/g)) assert.ok(tokens.includes(`${v}:`), `${name} uses ${v}, which tokens.css doesn't define`);
  }
});

test("build writes one file per component and the whole library with the tokens first", () => {
  const out = mkdtempSync(join(tmpdir(), "nsui-"));
  assert.deepEqual(build(out), ["corner-shapes", "dialog", "toggle", "tooltip"]);
  const all = readFileSync(join(out, "nicoscript-ui.css"), "utf8");
  assert.ok(all.indexOf(":root") < all.indexOf(".toggle"));
  assert.equal(readFileSync(join(out, "toggle.css"), "utf8"), componentCss(join(root, "components", "toggle"), "toggle"));
});
