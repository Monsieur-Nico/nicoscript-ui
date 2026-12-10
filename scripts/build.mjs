// Builds the copy-paste CSS: each component's levels joined in order (dist/<name>.css), and everything
// with the tokens first (dist/nicoscript-ui.css). The level files are the source; the videos show them.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n").trimEnd();

/** One component's CSS: its level files in order, each under a comment naming the level. */
export function componentCss(dir, name) {
  const files = readdirSync(join(dir, "levels")).filter((f) => /^\d+-.+\.css$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b));
  if (!files.length) throw new Error(`${name}: no level files in ${join(dir, "levels")}`);
  return [`/* ${name} · NicoScript UI */`, ...files.map((f) => `\n/* level ${f.replace(/\.css$/, "").replace("-", ": ")} */\n${read(join(dir, "levels", f))}`)].join("\n") + "\n";
}

export function build(out = join(root, "dist")) {
  mkdirSync(out, { recursive: true });
  const names = readdirSync(join(root, "components")).sort();
  const parts = [read(join(root, "tokens", "tokens.css")) + "\n"];
  for (const name of names) {
    const css = componentCss(join(root, "components", name), name);
    writeFileSync(join(out, `${name}.css`), css);
    parts.push(css);
  }
  writeFileSync(join(out, "nicoscript-ui.css"), parts.join("\n"));
  return names;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const names = build();
  console.log(`built ${names.length} component(s): ${names.join(", ")} → dist/`);
}
