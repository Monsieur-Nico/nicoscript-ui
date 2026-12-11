// Serves the built gallery (_site/) at http://localhost:<port>/nicoscript-ui/, the same path as GitHub Pages.
// Usage: node scripts/serve.mjs [port]. Run `npm run build` first.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const site = fileURLToPath(new URL("../_site/", import.meta.url));
const base = "/nicoscript-ui/";
const port = +(process.argv[2] ?? 4173);
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml", ".json": "application/json" };

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!path.startsWith(base)) { res.writeHead(302, { location: base }).end(); return; }
  let file = normalize(join(site, path.slice(base.length)));
  if (!file.startsWith(normalize(site))) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(file)).isDirectory()) {
      if (!path.endsWith("/")) { res.writeHead(301, { location: path + "/" }).end(); return; }
      file = join(file, "index.html");
    }
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(await readFile(file));
  } catch {
    res.writeHead(404, { "content-type": "text/plain" }).end("Not found");
  }
}).listen(port, () => console.log(`gallery: http://localhost:${port}${base}`));
