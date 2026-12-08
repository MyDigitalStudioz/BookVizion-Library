#!/usr/bin/env node
/* Refresh the BookVizion TV book data from each book's own published page. One command, no dependencies (Node 18+):

     node scripts/sync-tv-books.mjs            write tv-pages.js
     node scripts/sync-tv-books.mjs --check    diff only, write nothing, exit 1 if the TV data is stale

   Source of truth: catalog.json lists every book with the `url` of its published viewer (host page + `#book=<catalog id>`). This script
   downloads that published page, reads the book's own catalog entry (page list, text layer, textBaked flag, info), downloads every page image
   and stamps each URL with ?v=<first 8 hex of the image's SHA-1>. Images stay on the books' own hosts (nothing is copied into this repo);
   the content-hash stamp makes a changed image a new URL, so the TV's HTTP cache and thumbnail cache can never serve stale art
   (same idea as the Marmalade cover ?v= fix). The text layer comes from the same entry, so Page text works from the book's own text.

   Nothing is written unless every page of every book downloaded and validated. */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "tv-pages.js");
const CHECK = process.argv.includes("--check");

function log() { console.log(...arguments); }
function die(msg) { console.error("sync-tv-books: " + msg); process.exit(2); }

async function get(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { "Cache-Control": "no-cache", "User-Agent": "bookvizion-tv-sync" } });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { last = e; await new Promise(res => setTimeout(res, 700 * (i + 1))); }
  }
  throw new Error(url + " -> " + last.message);
}

/* A published engine page holds its catalog as JavaScript. Pull the catalog block out and evaluate it in an empty sandbox. */
function readCatalog(html) {
  const a = html.indexOf("function shelfPages(slug)");
  const b = html.indexOf("var shelfImports = [];");
  if (a < 0 || b < 0) throw new Error("no catalog block in the published page");
  const bm = html.match(/var BOOK = (\{[\s\S]*?\n\});/);
  let BOOK = { title: "", pages: [] };
  try { BOOK = vm.runInNewContext("(" + bm[1] + ")", {}, { timeout: 2000 }); } catch (e) { /* only the hidden built-in entry uses it */ }
  const sandbox = { BOOK, pad2: n => (n < 10 ? "0" : "") + n };
  return vm.runInNewContext(html.slice(a, b) + "; CATALOG;", sandbox, { timeout: 4000 });
}

async function pool(items, n, fn) {
  const out = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    for (;;) { const i = next++; if (i >= items.length) return; out[i] = await fn(items[i], i); }
  }));
  return out;
}

const catalogFile = JSON.parse(readFileSync(join(root, "catalog.json"), "utf8"));
const rows = catalogFile.books.slice().sort((x, y) => (x.order | 0) - (y.order | 0));
const overrides = existsSync(join(root, "scripts", "tv-sync-overrides.json")) ? JSON.parse(readFileSync(join(root, "scripts", "tv-sync-overrides.json"), "utf8")) : {};
const subst = overrides.substitute || {};
const warnings = [];
const pageCache = new Map();
const hashCache = new Map();
const effective = new Map();   // published url -> url actually used (differs only for an override)
const result = { covers: {}, pages: {}, text: {}, info: {}, aspect: {}, textBaked: {} };
const report = [];

for (const row of rows) {
  const u = new URL(row.url);
  const entryId = u.hash.replace(/^#book=/, "");
  if (!entryId) die(row.id + ": catalog url has no #book=");
  const pageUrl = u.origin + u.pathname;
  if (!pageCache.has(pageUrl)) {
    log("fetching published page " + pageUrl);
    pageCache.set(pageUrl, readCatalog((await get(pageUrl)).toString("utf8")));
  }
  const entry = pageCache.get(pageUrl).find(e => e.id === entryId);
  if (!entry || !Array.isArray(entry.pages) || entry.pages.length < 2) die(row.id + ": no page list for '" + entryId + "' on " + pageUrl);
  const abs = entry.pages.map(p => { const x = new URL(p, pageUrl); x.searchParams.delete("v"); return x.toString(); });
  const uniq = [...new Set(abs)];
  await pool(uniq, 6, async url => {
    if (hashCache.has(url)) return;
    let buf;
    try { buf = await get(url); }
    catch (e) {
      if (!subst[url]) throw e;
      warnings.push("WARN " + url + " is missing on its own host; showing " + subst[url] + " (scripts/tv-sync-overrides.json)");
      buf = await get(subst[url]);
      effective.set(url, subst[url]);
    }
    if (buf.length < 2000) throw new Error(url + " is suspiciously small (" + buf.length + " bytes)");
    hashCache.set(url, createHash("sha1").update(buf).digest("hex").slice(0, 8));
  });
  const versioned = abs.map(url => (effective.get(url) || url) + "?v=" + hashCache.get(url));
  result.pages[row.id] = versioned;
  result.covers[row.id] = versioned[0];
  const text = Array.isArray(entry.text) ? entry.text.map(t => (typeof t === "string" && t.trim() ? t : null)) : null;
  if (text && text.length !== versioned.length) die(row.id + ": text layer has " + text.length + " slots for " + versioned.length + " pages");
  result.text[row.id] = text && text.some(Boolean) ? text : null;
  result.textBaked[row.id] = entry.textBaked === true;
  result.aspect[row.id] = entry.aspect || 1;
  const info = entry.info || {};
  result.info[row.id] = { author: info.author || "", status: info.status || "", about: info.about || "" };
  report.push({ id: row.id, entry: entryId, host: pageUrl, pages: versioned.length, textSlots: text ? text.filter(Boolean).length : 0, textBaked: result.textBaked[row.id] });
}

const header = "/* GENERATED by scripts/sync-tv-books.mjs — do not edit by hand. Source: each book's own published page (see catalog.json urls).\n"
  + "   Page URLs are stamped ?v=<content hash>; `text` is the book's own text layer; `textBaked` books already carry their text in the art. */\n";
const body = "window.__BV_TV_PAGES = " + JSON.stringify({
  covers: result.covers, text: result.text, textBaked: result.textBaked, aspect: result.aspect, info: result.info, ...result.pages
}, null, 1) + ";\n";
const next = header + body;
const prev = existsSync(OUT) ? readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") : "";
for (const r of report) log(r.id.padEnd(28), String(r.pages).padStart(3) + " pages", String(r.textSlots).padStart(3) + " text slots", r.textBaked ? "textBaked" : "", "<-", r.host + "#book=" + r.entry);
for (const w of warnings) log(w);
if (next === prev) { log("TV book data is current."); process.exit(0); }
if (CHECK) { log("TV book data is STALE (would change)."); process.exit(1); }
writeFileSync(OUT, next);
log("wrote " + OUT);
