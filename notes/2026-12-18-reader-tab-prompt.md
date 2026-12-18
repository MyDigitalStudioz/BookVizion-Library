PROJECT: BookVizion-Library (D:\Hermes\projects\MyDigitalStudioz-Projects\BookVizion-Library)
JOB: Reader tab + hint removal — a Library-ONLY micro-round. The wrapper repo (BookVizion-TV) is NOT part of this job: do not open, edit, bump, or rebuild it. No new APK, no version change; the sticks receive this through the normal Library load.

WHY (Jon's calls, 2026-12-18, from his hands-on walkthrough of 1.0.14):
1. The reader hint footer ("Arrows turn · Select text · Up controls · Down pages · Back shelf") is removed ENTIRELY — Jon: "just in the way." This supersedes 1.0.14's A5 fade behavior. Gone means gone: element, show/fade logic, and CSS.
2. With the bar hidden until Up, a new reader has no way to know controls exist above the book. Jon picked the fix: a persistent icons-only tab at the top of the reader — shelf, text, and gear glyphs, NO WORDS anywhere.

STEP 0 — BASELINE GATE
- Repo: D:\Hermes\projects\MyDigitalStudioz-Projects\BookVizion-Library, branch main.
- Expected tip: 5ad174e (post-1.0.14). Run fresh git status + last 3 git log and STOP/report if the tree differs from that baseline.
- Cut and push restore point restore-point-pre-reader-tab-2026-12-18 from 5ad174e before any edit.
- FIRST STEP: save a copy of this prompt into the repo as notes/2026-12-18-reader-tab-prompt.md

THE WORK
1. Remove the reader hint footer completely (#tvHintRead and everything that shows, fades, or positions it). Verify no other reader element depends on it. The shelf hint, strip/overview footers, and the settings-panel footer are NOT in scope — leave them exactly as they are.
2. Add the reader tab:
   - Position: top center of the reader, small and compact, sitting over the page art's top edge.
   - Content: three glyphs only — shelf (books), text (page/lines), gear — matching the Library's existing icon style and the charcoal/gold palette. No text labels, no tooltips, no words.
   - Resting state: translucent/quiet — clearly present to a fresh eye, never competing with the art.
   - When the reader bar is raised (Up), the tab brightens to full strength (it is the bar's visible anchor); when the bar drops, it returns to its quiet state. If it reads cleaner for the tab to hide while the full bar is open and reappear when the bar closes, that is acceptable — pick ONE behavior, keep it consistent, and state which you shipped.
   - Visual affordance ONLY: the tab is NOT focusable and must not intercept keys or change the D-pad model in any way (Up still raises the bar and lands focus on Text; everything from 1.0.14 behaves identically).
   - It must never render over the text sheet in a conflicting way, and must sit correctly under the settings panel when the panel is open (panel covers it — fine).
   - Reader only — do not add it to the shelf or anywhere else.
3. DON'T TOUCH: book art/text bytes, the fold logic (A1), Down discipline (A4), slideshow removal (A6), the settings panel, splash, shelf. This is a two-item change; anything else you notice gets reported, not fixed.

VERIFICATION — J2, D-pad only (the real input path). J2: 192.168.0.247, Fire OS 6, released 1.0.14.
- Open Marmalade: tab visible at rest over the art; NO hint text anywhere (screenshot).
- Up: bar raises, focus lands on Text, tab in its raised state (screenshot).
- Open the text sheet: sheet clean, tab not conflicting (screenshot). Close with Select and with Back.
- Settings from the bar: panel opens over the book; Back returns to the same spread, focus on page.
- Spot-check the fold at Medium (Santa pp. 4–5) — must be unchanged.
- Regression sweep: page turns both ways, Down opens the strip, explicit Select opens Overview, shelf gear popup intact.
- Leave J2 on 1.0.14, Text Medium, Classic shelf, Full channel.

COMMITS & REPORT
- Exact-path commits only; push Library main; confirm GitHub Pages serves the new build (note the stamped asset versions, as the 1.0.14 report did).
- Report back: baseline confirmation + restore point, the files/commits changed, which tab behavior you shipped (brighten vs hide-while-bar-open), the verification screenshots, and anything that failed stated plainly. No silent extras.
