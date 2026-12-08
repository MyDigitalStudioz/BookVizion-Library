#!/usr/bin/env node
/* Stamps the TV assets that index.html loads (tv.css, tv.js, tv-pages.js) with a content hash, e.g. tv.js?v=3fa9c21b.
   GitHub Pages serves everything with max-age=600 and its ETag/Last-Modified are just the deploy time, so without a
   changing URL a Fire TV can run a new index.html against a stale tv.js for up to ten minutes. Run after editing any of
   the three files:

     node scripts/stamp-tv-assets.mjs           # rewrite index.html
     node scripts/stamp-tv-assets.mjs --check   # exit 1 if index.html is stale, write nothing

   No dependencies (Node 18+). */
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const check = process.argv.includes("--check");
const htmlPath = join(root, "index.html");
const raw = readFileSync(htmlPath, "utf8");
let html = raw;
const names = ["tv.css", "tv.js", "tv-pages.js"];
for (const name of names) {
  const body = readFileSync(join(root, name)).toString("utf8").replace(/\r\n/g, "\n");
  const hash = createHash("sha1").update(body).digest("hex").slice(0, 8);
  const re = new RegExp('((?:href|src)=")' + name.replace(/\./g, "\\.") + '(?:\\?v=[0-9a-f]+)?(")', "g");
  if (!re.test(html)) { console.error("not found in index.html: " + name); process.exit(2); }
  html = html.replace(re, "$1" + name + "?v=" + hash + "$2");
  console.log(name + " -> ?v=" + hash);
}
if (html === raw) { console.log("index.html already current"); process.exit(0); }
if (check) { console.error("index.html is stale"); process.exit(1); }
writeFileSync(htmlPath, html);
console.log("index.html updated");
