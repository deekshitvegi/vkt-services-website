/* Builds the static preview of the site into a folder that can be published
 * as one self-contained page plus its files.
 *
 *   node preview/build.mjs [outDir]        (run from app/)
 *
 * Steps: vite build (preview/vite.config.ts) -> copy exactly the media the
 * bundle references from public/ -> turn the built index.html into a page
 * fragment (the host wraps it in its own <html>/<head>/<body>) -> write
 * manifest.json listing every file, split into upload batches. */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.resolve(process.argv[2] || path.join(APP, "preview", "dist"));
const PUBLIC = path.join(APP, "public");
const PAGE_NAME = "vkt-services.html";

// Upload limits per publish call (kept a little under the host's caps).
const BATCH_FILES = 240;
const BATCH_BYTES = 60 * 1024 * 1024;

execFileSync(process.execPath, [path.join(APP, "node_modules/vite/bin/vite.js"), "build", "-c", "preview/vite.config.ts"], {
  cwd: APP,
  stdio: "inherit",
  env: { ...process.env, VKT_PREVIEW_OUT: OUT },
});

/* ---- media referenced by the bundle ---- */
const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)],
  );

const refs = new Set();
for (const file of walk(OUT)) {
  if (!/\.(js|css|html)$/.test(file)) continue;
  const text = fs.readFileSync(file, "utf8");
  // Spaces are allowed: some original company brochures have them in their names.
  // No .glb: the preview host does not serve 3D model files (see shims/store.ts).
  for (const m of text.matchAll(/\.\/((?:assets|brochures)\/[^"'`)\\\n]+?\.(?:png|jpe?g|webp|gif|svg|pdf|mp4))/g)) {
    refs.add(decodeURIComponent(m[1]));
  }
}
// The scroll film builds its frame paths at runtime (f_0001.jpg ... f_0061.jpg).
for (const dir of ["film", "film-day"]) {
  for (const f of fs.readdirSync(path.join(PUBLIC, "assets", dir))) refs.add(`assets/${dir}/${f}`);
}

const missing = [];
for (const rel of refs) {
  const src = path.join(PUBLIC, rel);
  if (!fs.existsSync(src)) {
    missing.push(rel);
    continue;
  }
  const dest = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
}

/* ---- page fragment ---- */
const html = fs.readFileSync(path.join(OUT, "index.html"), "utf8");
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1];
const headKeep = head
  .replace(/<meta charset="utf-8"\s*\/?>/i, "")
  .replace(/<meta name="viewport"[^>]*>/i, "");
// <title> first (the host scans the top of the file for it).
const title = headKeep.match(/<title>[\s\S]*?<\/title>/)[0];
const fragment = `${title}\n${headKeep.replace(title, "").trim()}\n${body.trim()}\n`;
fs.writeFileSync(path.join(OUT, PAGE_NAME), fragment);
fs.rmSync(path.join(OUT, "index.html"));

/* ---- manifest + batches ---- */
const CONTENT_TYPES = { ".glb": "model/gltf-binary" };
const files = walk(OUT)
  .map((abs) => path.relative(OUT, abs).split(path.sep).join("/"))
  .filter((rel) => rel !== PAGE_NAME && rel !== "manifest.json")
  .map((rel) => ({ path: rel, bytes: fs.statSync(path.join(OUT, rel)).size }))
  // code + small media first so the page is usable after the first upload
  .sort((a, b) => Number(/^app\//.test(b.path)) - Number(/^app\//.test(a.path)) || a.bytes - b.bytes);

const batches = [];
let cur = [];
let curBytes = 0;
for (const f of files) {
  if (cur.length && (cur.length >= BATCH_FILES || curBytes + f.bytes > BATCH_BYTES)) {
    batches.push(cur);
    cur = [];
    curBytes = 0;
  }
  const ext = path.extname(f.path).toLowerCase();
  cur.push(CONTENT_TYPES[ext] ? { path: f.path, contentType: CONTENT_TYPES[ext] } : { path: f.path });
  curBytes += f.bytes;
}
if (cur.length) batches.push(cur);

const totalBytes = files.reduce((s, f) => s + f.bytes, 0);
fs.writeFileSync(
  path.join(OUT, "manifest.json"),
  JSON.stringify({ page: PAGE_NAME, fileCount: files.length, totalBytes, missing, batches }, null, 2),
);

console.log(
  `\nPreview ready in ${OUT}\n  page: ${PAGE_NAME}\n  files: ${files.length} (${(totalBytes / 1048576).toFixed(1)} MB) in ${batches.length} upload batches` +
    (missing.length ? `\n  MISSING (${missing.length}): ${missing.join(", ")}` : "\n  all referenced media found"),
);
