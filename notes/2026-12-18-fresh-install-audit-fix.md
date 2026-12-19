# 2026-12-18 fresh-install audit and fix

Short record. The full report is `D:\Muse\handoffs\bookvizion-fresh-install-audit-fix.md`.

## Fault

A fresh BookVizion TV install on a Google TV box (Onn 4K Pro) opened the plain web Bookshelf, not the TV shelf. The Library chose TV mode from the WebView user agent. The Onn's user agent has no `AFT`, `BRAVIA`, `SmartTV`, `GoogleTV`, `Android TV` or `Fire TV`. The wrapper never sets `window.BookVizionTV`. The app bundles no Library copy, so nothing on the device was stale and Refresh or clearing data could not change the result.

## Fix

`index.html` head script: TV mode is also on when `window.BookVizionAndroid` exists. The wrapper injects it before the page loads on every device. `?tv=0` still forces TV mode off. Commit `4b98aeb`. Restore point tag `restore-point-pre-fresh-install-fix-2026-12-18` at `495983d`.

No wrapper build. The 1.0.14 wrapper (versionCode 16) already injects the bridge.

## Rule for later edits

Do not rely on the user agent to detect TV. If this head script is ever rewritten, keep the bridge test. Check a fresh install on the Onn, not only on a Fire TV stick.

## Not fixed (FIX-LATER)

See the report. Examples: five reading modes where three were expected, Scroll mode paints the reader behind the shelf, the static "8 books" first-paint footer.
