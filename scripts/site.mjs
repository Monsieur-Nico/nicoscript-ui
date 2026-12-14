// Builds the gallery (GitHub Pages) into _site/: a home page and one page per component. Every page is
// generated from the same files the library ships and the videos show: components/<name>/<name>.html and
// its level files, read here at build time. The components stay zero-JS; the gallery adds site/site.js only
// for the level slider and the copy buttons.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, componentCss } from "./build.mjs";
import { components } from "../site/components.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p) => readFileSync(join(root, ...p), "utf8").replace(/\r\n/g, "\n").trimEnd();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const repo = "https://github.com/Monsieur-Nico/nicoscript-ui";
const site = "https://monsieur-nico.github.io/nicoscript-ui/";

/** A component's level files, in order. */
export const levelsOf = (name) =>
  readdirSync(join(root, "components", name, "levels")).filter((f) => /^\d+-.+\.css$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));

/**
 * The value a level gives a property, read from its declaration (not from an @supports test that names the
 * same property), or "" when it doesn't set it.
 */
export const valueOf = (css, property) => new RegExp(`(?<![(\\w-])${property}\\s*:\\s*([^;{}()]+);`).exec(css)?.[1].trim() ?? "";

/** Bytes as "0.9 KB". */
export const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
/** The CSS size of the first `n` level files: their bytes only, as the video's end card counts them. */
const cssSize = (levels, n = levels.length) => kb(levels.slice(0, n).reduce((sum, l) => sum + Buffer.byteLength(l.css), 0));

/* ---------- syntax colours, at build time: the same token kinds the videos' code panel uses ---------- */
const span = (cls, s) => (s ? `<span class="t-${cls}">${esc(s)}</span>` : "");
const valueRuns = (s) =>
  s.split(/(\s+|[(),;]|\d*\.?\d+(?:em|s|%)?)/).filter(Boolean)
    .map((tok) => span(/^[\d.]+(em|s|%)?$/.test(tok) ? "num" : /^[(),;]$/.test(tok) ? "punct" : "val", tok)).join("");

/** One line of CSS as HTML with a span per token kind; the text itself is unchanged. */
export function colorizeCss(line) {
  const trimmed = line.trimStart();
  const indent = line.slice(0, line.length - trimmed.length);
  if (trimmed.startsWith("/*")) return indent + span("com", trimmed);
  if (trimmed.startsWith("@")) {
    const sp = trimmed.indexOf(" ");
    return indent + (sp < 0 ? span("at", trimmed) : span("at", trimmed.slice(0, sp)) + valueRuns(trimmed.slice(sp)));
  }
  const decl = /^([a-z-]+)(:)(.*)$/.exec(trimmed);
  if (decl && !trimmed.includes("{")) return indent + span("prop", decl[1]) + span("punct", decl[2]) + valueRuns(decl[3]);
  if (/^\.?\d/.test(trimmed)) return indent + valueRuns(trimmed);
  const brace = trimmed.indexOf("{");
  if (brace === -1) return indent + span(trimmed.startsWith("}") ? "punct" : "sel", trimmed);
  let out = indent + span("sel", trimmed.slice(0, brace)) + span("punct", "{");
  const inner = trimmed.slice(brace + 1), close = inner.lastIndexOf("}");
  const body = close === -1 ? inner : inner.slice(0, close);
  const m = /^(\s*)([a-z-]+)(:)(.*?)(;?)(\s*)$/.exec(body);
  if (m) out += m[1] + span("prop", m[2]) + span("punct", m[3]) + valueRuns(m[4]) + span("punct", m[5]) + m[6];
  else out += esc(body);
  if (close !== -1) out += span("punct", "}");
  return out;
}

/** One line of markup as HTML, coloured the same way. */
export function colorizeHtml(line) {
  let out = "";
  for (const m of line.matchAll(/(<\/?[a-z]+)|(\s[a-z-]+)(=)("[^"]*")|(\/?>)|([^<>]+)/g)) {
    if (m[1]) out += span("sel", m[1]);
    else if (m[2]) out += span("prop", m[2]) + span("punct", m[3]) + span("val", m[4]);
    else if (m[5]) out += span("sel", m[5]);
    else out += esc(m[6]);
  }
  return out;
}

/* ---------- page parts ---------- */
const logo = `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6.5 1.75h7.25l6.5 5.75v12.25a2.5 2.5 0 0 1-2.5 2.5h-11.25a2.5 2.5 0 0 1-2.5-2.5v-15.5a2.5 2.5 0 0 1 2.5-2.5z M13.75 1.75v4a2.5 2.5 0 0 0 2.5 2.5h4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><text x="17.6" y="19.6" text-anchor="end" font-size="7.6" font-weight="800" fill="var(--accent)" font-family="Segoe UI, system-ui, sans-serif">NS</text></svg>`;

const social = [
  ["YouTube", "https://www.youtube.com/@thenicoscript", "@thenicoscript"],
  ["Instagram", "https://www.instagram.com/nicoscript/", "@nicoscript"],
  ["TikTok", "https://www.tiktok.com/@nicoscript", "@nicoscript"],
];

function layout({ title, description, path, up, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#0c0f14" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#f5f7fa" media="(prefers-color-scheme: light)">
<link rel="canonical" href="${site}${path}">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}site.css">
${body.head ?? ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top wrap">
  <a class="brand" href="${up || "./"}">${logo}<span>NicoScript UI</span></a>
  <nav aria-label="Site"><a href="${up || "./"}#components">Components</a><a href="${repo}">GitHub</a></nav>
</header>
<main id="main">
${body.main}
</main>
<footer class="foot wrap">
  <p><strong>Every component is plain CSS with zero JavaScript.</strong> This gallery adds a few lines of script for its own level slider and copy buttons; the code you copy has none.</p>
  <p><a href="${repo}">Code on GitHub</a> · MIT licence · Level by Level videos on ${social.map(([n, u]) => `<a href="${u}">${n}</a>`).join(", ")}</p>
</footer>
${body.tail ?? ""}
</body>
</html>
`;
}

const pre = (lines, colorize) => lines.map(colorize).join("\n");

function info(name) {
  const meta = components[name];
  if (!meta) throw new Error(`site/components.mjs has no entry for ${name}`);
  const files = levelsOf(name);
  if (meta.levels.length !== files.length) throw new Error(`${name}: ${files.length} level files but ${meta.levels.length} levels in site/components.mjs`);
  // A level's number is its file's: 1-….css is level 1, and a base at 0-….css is level 0.
  const levels = files.map((file, i) => ({ ...meta.levels[i], n: parseInt(file), file, css: read("components", name, "levels", file) }));
  const markup = read("components", name, `${name}.html`);
  const component = componentCss(join(root, "components", name), name);
  return { name, ...meta, levels, markup, component, size: cssSize(levels) };
}

const badges = (c) => `<ul class="badges" aria-label="At a glance">
    <li><span class="badge badge-zero">0 KB JS</span></li>
    <li><span class="badge">${c.size} CSS</span></li>
    <li><span class="badge">${c.levels.length} levels</span></li>${(c.support ?? []).map((s, i) => `
    <li data-support="${i + 1}"><span class="badge support"><span class="support-yes">${esc(s.yes)}</span><span class="support-no">${esc(s.no)}</span></span></li>`).join("")}
  </ul>`;

/** Each support badge shows its yes or its no from the browser's own @supports answer, and so does the shelf. */
const supportCss = (c) => [
  ...(c.support ?? []).map((s, i) =>
    `@supports (${s.feature}) { [data-support="${i + 1}"] .support-yes { display: inline; } [data-support="${i + 1}"] .support-no { display: none; } }`),
  ...(c.variants && c.support?.length ? [`@supports (${c.support[0].feature}) { .shelf-support .support-yes { display: inline; } .shelf-support .support-no { display: none; } }`] : []),
].join("\n");

/**
 * A style's levels side by side (`variants` in site/components.mjs): the markup once per level, each copy in
 * its own shadow root with only the base and that level, so the slider's levels don't reach it. The copies are
 * inert: they're pictures, and the button under each moves the slider to its level.
 */
function shelf(c) {
  const v = c.variants;
  if (!v) return "";
  const base = c.levels[0].n === 0 ? c.levels[0] : null;
  const last = c.levels.at(-1);
  const items = c.levels.map((l) => {
    const css = l === base ? base.css : [base?.css, l.css].filter(Boolean).join("\n");
    const value = l === base ? v.initial : valueOf(l.css, v.property);
    return `
    <li style="--lv:${l.colour}">
      <div class="variant-stage" inert><template shadowrootmode="open"><style>\n${css}\n</style>${c.markup}</template></div>
      <button type="button" class="variant-go" data-go="${l.n}" aria-pressed="${l === last}"><span class="tick-n">${l.n}</span> ${esc(l.name)}</button>
      <code>${colorizeCss(`${v.property}: ${value}`)}</code>
    </li>`;
  }).join("");
  return `
<section class="wrap shelf" aria-labelledby="shelf-title">
  <h2 id="shelf-title">${esc(v.title)}</h2>
  <p class="shelf-lead">${esc(v.lead)}</p>
  <ol class="shelf-list">${items}
  </ol>
  <p class="shelf-support"><strong><span class="support-yes">${esc(v.yes)}</span><span class="support-no">${esc(v.no)}</span></strong> ${esc(v.note)}</p>
</section>
`;
}

function homePage(list) {
  const cards = list.map((c) => `
    <article class="card">
      <div class="card-stage">${c.markup.replace('type="checkbox"', 'type="checkbox" checked')}</div>
      <div class="card-body">
        <h3><a class="card-link" href="${c.name}/">${esc(c.title)}</a></h3>
        <p>${esc(c.summary)}</p>
        <ol class="chips" aria-label="Levels"${c.levels[0].n === 1 ? "" : ` style="counter-reset: lv ${c.levels[0].n - 1}"`}>${c.levels.map((l) => `<li style="--lv:${l.colour}">${esc(l.name)}</li>`).join("")}</ol>
        <p class="meta">${c.levels.length} levels · 0 KB JS · ${c.size} CSS</p>
      </div>
    </article>`).join("");
  return layout({
    title: "NicoScript UI · Components in plain CSS, zero JavaScript",
    description: "Components in plain CSS with zero JavaScript, each built level by level. Copy one level or all of them.",
    path: "", up: "",
    body: {
      head: `<link rel="stylesheet" href="css/nicoscript-ui.css">`,
      main: `<section class="hero wrap">
  <p class="eyebrow">Level by Level</p>
  <h1>NicoScript UI</h1>
  <p class="lead">Components in plain CSS with <strong>zero JavaScript</strong>, each built one level at a time. Start at level 1 and stop wherever you like: every level works on its own.</p>
  <p class="actions"><a class="button button-primary" href="#components">Browse the components</a><a class="button" href="${repo}">Code on GitHub</a></p>
</section>

<section class="wrap" id="components" aria-labelledby="components-title">
  <h2 id="components-title">Components</h2>
  <div class="cards">${cards}
  </div>
</section>

<section class="wrap how" aria-labelledby="how-title">
  <h2 id="how-title">How to use them</h2>
  <ol class="steps">
    <li><strong>Copy the tokens once.</strong> <code>tokens.css</code> holds the colours and radius every component reads, in light and dark.</li>
    <li><strong>Copy a component's markup.</strong> Real HTML elements underneath, so keyboards and screen readers work.</li>
    <li><strong>Copy as many levels as you want.</strong> Each level adds one idea; take all of them for the full effect.</li>
  </ol>
</section>

<section class="wrap watch" aria-labelledby="watch-title">
  <h2 id="watch-title">Watch them built</h2>
  <p>Every component gets a short video that builds it from these exact files, level by level.</p>
  <ul class="social">${social.map(([n, u, h]) => `<li><a href="${u}"><strong>${n}</strong> <span>${h}</span></a></li>`).join("")}</ul>
</section>`,
    },
  });
}

function componentPage(c) {
  const last = c.levels.at(-1);
  const sources = { markup: c.markup + "\n", levels: c.levels.map((l) => l.css + "\n"), component: c.component, tokens: read("tokens", "tokens.css") + "\n" };
  const levelData = c.levels.map((l, i) => ({ name: l.name, blurb: l.blurb, file: l.file, size: cssSize(c.levels, i + 1) }));
  const code = c.levels.map((l) =>
    `<span class="lv${l === last ? " is-new" : ""}" data-level="${l.n}" style="--lv:${l.colour}">${colorizeCss(`/* level ${l.n}: ${l.name.toLowerCase()} */`)}\n${pre(l.css.split("\n"), colorizeCss)}</span>`).join("");
  return layout({
    title: `${c.title} · NicoScript UI`,
    description: `${c.title} in plain CSS, zero JavaScript, in ${c.levels.length} levels. ${c.summary}`,
    path: `${c.name}/`, up: "../",
    body: {
      head: `<link rel="stylesheet" href="../css/tokens.css">\n<style>\n${supportCss(c)}\n</style>\n${c.levels.map((l) => `<style data-level="${l.n}">\n${l.css}\n</style>`).join("\n")}`,
      main: `<section class="intro wrap">
  <p class="crumb"><a href="../#components">Components</a> <span aria-hidden="true">/</span> ${esc(c.title)}</p>
  <h1>${esc(c.title)}</h1>
  <p class="lead">${esc(c.summary)}</p>
  ${badges(c)}
</section>
${shelf(c)}
<section class="build wrap" data-levels="${c.levels.length}" aria-label="Build it level by level">
  <div class="demo-col">
    <div class="stage">
      ${c.markup.replace('type="checkbox"', 'type="checkbox" checked').split("\n").join("\n      ")}
    </div>
    <div class="slider" hidden>
      <div class="slider-row">
        <label for="level">Level</label>
        <input id="level" type="range" min="${c.levels[0].n}" max="${last.n}" step="1" value="${last.n}" aria-valuetext="Level ${last.n}: ${esc(last.name)}" style="--fill:100%">
      </div>
      <ol class="ticks" style="--n:${c.levels.length}">${c.levels.map((l) => `<li><button type="button" data-go="${l.n}" style="--lv:${l.colour}" aria-pressed="${l.n === last.n}"><span class="tick-n">${l.n}</span> ${esc(l.name)}</button></li>`).join("")}</ol>
    </div>
    <p class="level-now" style="--lv:${last.colour}"><strong>Level <span data-now="n">${last.n}</span> · <span data-now="name">${esc(last.name)}</span></strong> <span data-now="blurb">${esc(last.blurb)}</span></p>
  </div>

  <div class="code-col">
    <div class="panel">
      <div class="panel-head"><span class="file">${c.name}.html</span><button type="button" class="copy" data-copy="markup">Copy markup</button></div>
      <pre class="code" tabindex="0" aria-label="Markup"><code>${pre(c.markup.split("\n"), colorizeHtml)}</code></pre>
    </div>
    <div class="panel">
      <div class="panel-head">
        <span class="file"><span data-now="file">levels/${esc(last.file)}</span> <span class="file-size">· <span data-now="size">${levelData.at(-1).size}</span> so far</span></span>
        <span class="copies"><button type="button" class="copy" data-copy="level">Copy level ${last.n}</button><button type="button" class="copy copy-primary" data-copy="component">Copy all ${c.levels.length} levels</button></span>
      </div>
      <pre class="code code-css" tabindex="0" aria-label="CSS up to the chosen level"><code>${code}</code></pre>
    </div>
  </div>
</section>

<section class="wrap use" aria-labelledby="use-title">
  <h2 id="use-title">Use it</h2>
  <ol class="steps">
    <li><strong>The tokens, once per site.</strong> Colours and radius, light and dark. <button type="button" class="copy" data-copy="tokens">Copy tokens.css</button></li>
    <li><strong>The markup,</strong> wherever you want a ${esc(c.title.toLowerCase())}.</li>
    <li><strong>The CSS:</strong> stop at any level, or take all ${c.levels.length}. Also as a file: <a href="../css/${c.name}.css">${c.name}.css</a> (or the whole library, <a href="../css/nicoscript-ui.css">nicoscript-ui.css</a>).</li>
  </ol>
  <p><a href="${repo}/tree/main/components/${c.name}">The ${esc(c.title.toLowerCase())} on GitHub</a></p>
</section>

<section class="wrap videos" aria-labelledby="videos-title">
  <h2 id="videos-title">Watch it built</h2>
  ${c.videos.length
    ? `<ul class="social">${c.videos.map((v) => `<li><a href="${esc(v.url)}"><strong>${esc(v.label)}</strong></a></li>`).join("")}</ul>`
    : `<p class="soon">The Level by Level video for this one is on its way. Follow along on ${social.map(([n, u]) => `<a href="${u}">${n}</a>`).join(", ")}.</p>`}
</section>
<p class="toast" role="status" aria-live="polite"></p>`,
      tail: `<script type="application/json" id="sources">${JSON.stringify({ ...sources, meta: levelData }).replace(/</g, "\\u003c")}</script>
<script src="../site.js" defer></script>`,
    },
  });
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><style>path{stroke:#151a23}@media (prefers-color-scheme:dark){path{stroke:#f3f4f8}}</style><path d="M6.5 1.75h7.25l6.5 5.75v12.25a2.5 2.5 0 0 1-2.5 2.5h-11.25a2.5 2.5 0 0 1-2.5-2.5v-15.5a2.5 2.5 0 0 1 2.5-2.5z M13.75 1.75v4a2.5 2.5 0 0 0 2.5 2.5h4" fill="none" stroke-width="1.8" stroke-linejoin="round"/><text x="17.6" y="19.6" text-anchor="end" font-size="7.6" font-weight="800" fill="#00c99e" font-family="Segoe UI, system-ui, sans-serif">NS</text></svg>\n`;

/** Writes the gallery to `out` and returns the component names it has pages for. */
export function buildSite(out = join(root, "_site")) {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(join(out, "css"), { recursive: true });
  build(join(out, "css"));
  writeFileSync(join(out, "css", "tokens.css"), read("tokens", "tokens.css") + "\n");
  for (const f of ["site.css", "site.js"]) copyFileSync(join(root, "site", f), join(out, f));
  writeFileSync(join(out, "favicon.svg"), favicon);
  writeFileSync(join(out, ".nojekyll"), "");
  const names = readdirSync(join(root, "components")).sort();
  const list = names.map(info);
  writeFileSync(join(out, "index.html"), homePage(list));
  for (const c of list) {
    mkdirSync(join(out, c.name), { recursive: true });
    writeFileSync(join(out, c.name, "index.html"), componentPage(c));
  }
  return names;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const names = buildSite();
  console.log(`gallery: ${names.length} component page(s): ${names.join(", ")} → _site/`);
}
