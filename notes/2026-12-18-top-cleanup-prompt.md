PROJECT: BookVizion-Library (D:\Hermes\projects\MyDigitalStudioz-Projects\BookVizion-Library)
JOB: Top-area cleanup round — Library-ONLY. The wrapper repo (BookVizion-TV) is NOT part of this job: do not open, edit, bump, or rebuild it. No new APK, no version change; the sticks receive this through the normal Library load.

WHY (Jon's calls, 2026-12-18, from his hands-on walkthrough of 1.0.14 + the reader tab): Exit is oversized, About sits in the middle of the settings, the new tab overlaps the book art, the reader-bar buttons are too big, and one settings row is a mislabeled duplicate (item 5 — evidence included).

STEP 0 — BASELINE GATE
- Repo: D:\Hermes\projects\MyDigitalStudioz-Projects\BookVizion-Library, branch main.
- Expected tip: bfb5a16 (post-reader-tab). Run fresh git status + last 3 git log and STOP/report if the tree differs from that baseline.
- Cut and push restore point restore-point-pre-top-cleanup-2026-12-18 from bfb5a16 before any edit.
- FIRST STEP: save a copy of this prompt into the repo as notes/2026-12-18-top-cleanup-prompt.md

THE WORK (five items, nothing else)
1. Exit app becomes a small circular ✕. In the settings panel header, put a small round ✕ button on the SAME line as the BookVizion title (right end of the title line) and remove the big "Exit app" button from the header button row. "← Back to Bookshelf" / "← Back to Book" stays exactly as is. Invariants: the ✕ is focusable with ZERO scrolling from panel open in BOTH panels (shelf and in-book), sits in a sensible D-pad focus order, and triggers the same exit-confirm flow as the old button.
2. About moves to the very bottom of the panel. The "About — BookVizion TV x.y.z" line currently sits mid-list (between DISPLAY and READING). Render it as the FINAL line of the settings scroll list, after the last section. It stays a non-focusable label and must keep reading the live version through the existing B2 version mechanism — no hardcoding, do not touch that mechanism.
3. The reader tab moves off the artwork. Reposition #tvReadTab into the dark margin band ABOVE the page area — the zone where the book title and "Page X of N" render — centered horizontally. It must never overlap page art in either layout (single-page cover or two-page spread), at any cover size. Anchor it to that band, not to the art. All existing tab behavior is unchanged: hides while the reader bar is open, hidden on the strip and Overview, not focusable, takes no keys.
4. Reader bar buttons shrink ~20%. Shelf / Text / Settings: reduce padding and font size by roughly a fifth. Same labels, same order, same bar position; the gold focus fill/ring must remain clearly visible at the new size.
5. Remove the duplicate "Simple shelf" row from the APP section of the settings panel. Evidence: the row's get/set are wired straight to Reading mode (get: readingMode() === "simple"; set: setReadingMode(next ? "simple" : "hardcover")) — it is a second switch for the same setting, which is why it confused the user. Remove the row definition and its handler branch. Reading mode itself (Hardcover / Magazine / Simple) is UNTOUCHED and remains the only control for that setting. No state migration: a device currently in Simple reading mode simply keeps it.

DON'T TOUCH: book art/text bytes, the fold logic (A1), Down discipline (A4), the tab's glyphs or show/hide logic (position only), any other settings row, the About version mechanism, splash, shelf backdrop, the gear popup, the wrapper repo.

VERIFICATION — J2, D-pad only (the real input path). J2: 192.168.0.247, Fire OS 6, released 1.0.14.
- Shelf settings panel: title line carries the circular ✕ at its right end; no "Exit app" button remains in the header row (screenshot). Focus reaches the ✕ with zero scrolling; Select opens the exit confirm (screenshot — then cancel out of it).
- Scroll the panel to the bottom: About is the last line and reads 1.0.14 (screenshot). Confirm it no longer appears between DISPLAY and READING.
- APP section: no "Simple shelf" row (screenshot). Reading mode still cycles Hardcover / Magazine / Simple and the choice persists across panel close/reopen.
- In-book settings panel: same header (✕ present, zero-scroll focusable), same About at the bottom.
- Reader: open Marmalade's cover AND a two-page spread (Santa or HHP): the tab sits in the dark band above the art with zero overlap in both layouts (screenshots).
- Up: the bar raises with the smaller buttons; focus lands on Text with the gold fill clearly visible (screenshot).
- Regressions: text sheet opens/closes (Select and Back), Down opens the strip, explicit Select opens Overview, fold spot-check at Santa pp. 4–5 Medium, shelf gear popup intact.
- Leave J2 on 1.0.14, Text Medium, Classic shelf, Full channel.

COMMITS & REPORT
- Exact-path commits only; push Library main; confirm GitHub Pages serves the new build (report the stamped asset versions).
- Report back: baseline confirmation + restore point, files/commits changed, per-item verification with the screenshots above, and anything that failed stated plainly. No silent extras.
