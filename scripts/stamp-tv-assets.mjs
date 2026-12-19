#!/usr/bin/env node
/* Stamps the TV assets that index.html loads (tv.css, tv.js, tv-pages.js) with a content hash, e.g. tv.js?v=3fa9c21b.
   The same three files also produce BUILD_STAMP (one sha1 prefix) in the script and in #shelfFootStamp, so the
   website footer cannot carry a hand-typed version or date. GitHub Pages serves everything with max-age=600 and its
   ETag/Last-Modified are just the deploy time, so without a changing URL a Fire TV can run a new index.html against
   a stale tv.js for up to ten minutes. Run after editing any of the three files:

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
const bodies = [];
for (const name of names) {
  const body = readFileSync(join(root, name)).toString("utf8").replace(/\r\n/g, "\n");
  bodies.push(body);
  const hash = createHash("sha1").update(body).digest("hex").slice(0, 8);
  const re = new RegExp('((?:href|src)=")' + name.replace(/\./g, "\\.") + '(?:\\?v=[0-9a-f]+)?(")', "g");
  if (!re.test(html)) { console.error("not found in index.html: " + name); process.exit(2); }
  html = html.replace(re, "$1" + name + "?v=" + hash + "$2");
  console.log(name + " -> ?v=" + hash);
}
/* Footer stamp: the same three files, one hash. index.html must not
   carry a hand-typed version or date. Both the script constant and
   the static footer text are rewritten here so they cannot drift. */
const stamp = createHash("sha1").update(bodies.join("\n")).digest("hex").slice(0, 8);
const stampJs = 'var BUILD_STAMP = "' + stamp + '";';
if (!/var BUILD_STAMP = "[^"]*";/.test(html)) { console.error("BUILD_STAMP assignment not found"); process.exit(2); }
html = html.replace(/var BUILD_STAMP = "[^"]*";/, stampJs);
const stampHtml = '<span id="shelfFootStamp"> &middot; Build ' + stamp + "</span>";
if (!/<span id="shelfFootStamp">[\s\S]*?<\/span>/.test(html)) { console.error("shelfFootStamp not found"); process.exit(2); }
html = html.replace(/<span id="shelfFootStamp">[\s\S]*?<\/span>/, stampHtml);
console.log("BUILD_STAMP -> " + stamp);
if (html === raw) { console.log("index.html already current"); process.exit(0); }
if (check) { console.error("index.html is stale"); process.exit(1); }
writeFileSync(htmlPath, html);
console.log("index.html updated");
