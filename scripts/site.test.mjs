import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { componentCss } from "./build.mjs";
import { buildSite, colorizeCss, kb, levelsOf, valueOf } from "./site.mjs";
import { components } from "../site/components.mjs";

const root = join(import.meta.dirname, "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd();
const out = mkdtempSync(join(tmpdir(), "nsui-site-"));
const names = buildSite(out);
const page = (...p) => readFileSync(join(out, ...p), "utf8");

test("every component folder has gallery details, and every level its blurb and colour", () => {
  for (const name of readdirSync(join(root, "components"))) {
    const meta = components[name];
    assert.ok(meta, `site/components.mjs has no entry for ${name}`);
    const levels = levelsOf(name);
    assert.equal(meta.levels.length, levels.length, `${name}: one entry per level file`);
    for (const l of meta.levels) assert.ok(l.blurb && /^#[0-9a-f]{6}$/i.test(l.colour), `${name}: level ${l.name} needs a blurb and a colour`);
  }
});

test("the site has a home page and one page per component, and the home links each one", () => {
  assert.deepEqual(names, readdirSync(join(root, "components")).sort());
  const home = page("index.html");
  for (const name of names) {
    assert.ok(existsSync(join(out, name, "index.html")));
    assert.match(home, new RegExp(`href="${name}/"`));
  }
});

test("a component page carries each level file verbatim, in its own style element, in order", () => {
  const html = page("toggle", "index.html");
  const styles = [...html.matchAll(/<style data-level="(\d+)">\n([\s\S]*?)\n<\/style>/g)];
  assert.deepEqual(styles.map((m) => +m[1]), [1, 2, 3, 4, 5]);
  levelsOf("toggle").forEach((f, i) => assert.equal(styles[i][2], read("components", "toggle", "levels", f)));
});

test("a component page embeds the exact text each copy button copies", () => {
  const html = page("toggle", "index.html");
  const src = JSON.parse(/<script type="application\/json" id="sources">([\s\S]*?)<\/script>/.exec(html)[1].replace(/\\u003c/g, "<"));
  assert.equal(src.markup, read("components", "toggle", "toggle.html") + "\n");
  assert.equal(src.component, componentCss(join(root, "components", "toggle"), "toggle"));
  assert.equal(src.tokens, read("tokens", "tokens.css") + "\n");
  assert.deepEqual(src.levels, levelsOf("toggle").map((f) => read("components", "toggle", "levels", f) + "\n"));
});

test("the size badge counts the level files only, as the video's end card does, and the JS badge says zero", () => {
  const html = page("toggle", "index.html");
  const bytes = levelsOf("toggle").reduce((n, f) => n + Buffer.byteLength(read("components", "toggle", "levels", f)), 0);
  const size = kb(bytes);
  assert.equal(size, "1.0 KB");
  assert.match(html, new RegExp(`0 KB JS</span>[\\s\\S]*?${size.replace(".", "\\.")} CSS`));
  assert.match(page("index.html"), new RegExp(`0 KB JS · ${size.replace(".", "\\.")} CSS`));
  // At the last level, "so far" is the same number.
  const src = JSON.parse(/<script type="application\/json" id="sources">([\s\S]*?)<\/script>/.exec(html)[1]);
  assert.equal(src.meta.at(-1).size, size);
});

test("the components themselves stay free of JavaScript", () => {
  for (const name of readdirSync(join(root, "components"))) {
    const markup = read("components", name, `${name}.html`);
    assert.doesNotMatch(markup, /<script|\son[a-z]+=|javascript:/i, `${name}.html has script`);
  }
});

test("the CSS colouring keeps every character and marks selectors, properties and values", () => {
  for (const f of levelsOf("toggle")) {
    const css = read("components", "toggle", "levels", f);
    for (const line of css.split("\n")) assert.equal(colorizeCss(line).replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/&quot;/g, '"'), line);
  }
  assert.equal(colorizeCss(".toggle .track {"), '<span class="t-sel">.toggle .track </span><span class="t-punct">{</span>');
  assert.match(colorizeCss("  block-size: 2em;"), /<span class="t-prop">block-size<\/span>.*<span class="t-num">2em<\/span>/);
});

test("the library CSS ships with the site, so pages can link to it", () => {
  assert.equal(page("css", "toggle.css"), componentCss(join(root, "components", "toggle"), "toggle"));
  assert.ok(page("css", "nicoscript-ui.css").startsWith("/* NicoScript UI tokens"));
});

test("each support badge follows its own @supports feature, set on the page rather than in the gallery's CSS", () => {
  for (const name of names) {
    const html = page(name, "index.html");
    (components[name].support ?? []).forEach((s, i) => {
      assert.match(html, new RegExp(`<li data-support="${i + 1}">`));
      assert.ok(html.includes(`@supports (${s.feature}) { [data-support="${i + 1}"] .support-yes { display: inline; } [data-support="${i + 1}"] .support-no { display: none; } }`), `${name}: @supports for ${s.feature}`);
    });
  }
  assert.doesNotMatch(read("site", "site.css"), /corner-shape/);
});

test("the tooltip page has all six levels and embeds its markup verbatim", () => {
  const html = page("tooltip", "index.html");
  assert.deepEqual([...html.matchAll(/<style data-level="(\d+)">/g)].map((m) => +m[1]), [1, 2, 3, 4, 5, 6]);
  assert.match(html, /id="share-tip" popover="hint"\s+role="tooltip"/);
  assert.match(page("index.html"), /href="tooltip\/"/);
});

test("the dialog page has all five levels and embeds its markup verbatim", () => {
  const html = page("dialog", "index.html");
  assert.deepEqual([...html.matchAll(/<style data-level="(\d+)">/g)].map((m) => +m[1]), [1, 2, 3, 4, 5]);
  assert.match(html, /<dialog id="confirm" closedby="any"/);
  assert.match(page("index.html"), /href="dialog\/"/);
});

test("a level is numbered by its file, so a base at 0-….css is level 0 and the slider starts there", () => {
  const html = page("corner-shapes", "index.html");
  assert.deepEqual([...html.matchAll(/<style data-level="(\d+)">/g)].map((m) => +m[1]), [0, 1, 2, 3, 4, 5]);
  assert.match(html, /<input id="level" type="range" min="0" max="5" step="1" value="5"/);
  assert.deepEqual([...html.matchAll(/<button type="button" data-go="(\d+)" style/g)].map((m) => +m[1]), [0, 1, 2, 3, 4, 5]);
  assert.match(html, /Copy level 5/);
  // Components that start at level 1 keep their numbers.
  assert.match(page("toggle", "index.html"), /<input id="level" type="range" min="1" max="5"/);
});

test("a property's value is read from its declaration, not from the @supports test above it", () => {
  assert.equal(valueOf("@supports (corner-shape: squircle) {\n  .a {\n    corner-shape: bevel;\n  }\n}", "corner-shape"), "bevel");
  assert.equal(valueOf(".a { border-radius: 1em; }", "corner-shape"), "");
});

test("a component with variants shows every level side by side, each in its own shadow root with the base and that level only", () => {
  const html = page("corner-shapes", "index.html");
  const shelf = /<section class="wrap shelf"[\s\S]*?<\/section>/.exec(html)?.[0];
  assert.ok(shelf, "the corner-shapes page has a shelf");
  const items = [...shelf.matchAll(/<li style="--lv:[^"]+">([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  assert.equal(items.length, 6);
  const files = levelsOf("corner-shapes");
  const base = read("components", "corner-shapes", "levels", files[0]);
  items.forEach((item, i) => {
    const style = /<template shadowrootmode="open"><style>\n([\s\S]*?)\n<\/style>/.exec(item)?.[1];
    assert.equal(style, i === 0 ? base : `${base}\n${read("components", "corner-shapes", "levels", files[i])}`, `item ${i}`);
    assert.match(item, /<div class="variant-stage" inert>/);
    assert.match(item, new RegExp(`data-go="${i}"`));
    assert.ok(item.includes(read("components", "corner-shapes", "corner-shapes.html")), `item ${i} carries the markup`);
  });
  const code = (item) => /<code>([\s\S]*?)<\/code>/.exec(item)[1].replace(/<[^>]+>/g, "");
  assert.equal(code(items[0]), "corner-shape: round");
  assert.equal(code(items[2]), "corner-shape: scoop");
  assert.doesNotMatch(page("toggle", "index.html"), /class="wrap shelf"/);
});

test("the corner-shapes page has its levels and markup, and the home page links it", () => {
  const html = page("corner-shapes", "index.html");
  assert.match(html, /<a class="corner-card" href="#">/);
  assert.match(page("index.html"), /href="corner-shapes\/"/);
});

test("a component page links every posted video under Watch it built, and the toggle's episode is on all three platforms", () => {
  for (const name of names) {
    const html = page(name, "index.html");
    for (const v of components[name].videos) assert.ok(html.includes(`href="${v.url}"`), `${name}: no link to ${v.url}`);
  }
  assert.deepEqual(components.toggle.videos.map((v) => v.label), ["Instagram", "YouTube", "TikTok"]);
});
