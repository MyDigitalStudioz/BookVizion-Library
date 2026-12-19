# BookVizion — FIX-LATER round: clear the audit list

Source of this work list: the independent audit at D:\Muse\handoffs\bookvizion-fresh-install-audit-fix.md (Sonnet, 2026-12-18). Its 11-item FIX-LATER list is this round's entire scope — every item below is one of those 11, in the audit's numbering. Nothing else gets fixed, added, or refactored. When this round verifies, the list is empty and BookVizion 1.0.14 is complete.

Repos and baselines (verify before editing; STOP and report if a tip differs):
- BookVizion-Library, main at 4b98aeb (the fresh-install fix is live on Pages).
- BookVizion-TV (wrapper), main at 6015db1, tag v1.0.14 — touched ONLY for items 9 and (if it fails) 10. No version change unless item 10 forces a code fix.
- Harlows-Helping-Paws, main at 82d5da7 — touched ONLY if item 8 proves out.
Before any edit, cut and push a restore point in each repo you will touch: restore-point-pre-fix-later-round-2026-12-18. Save this prompt to the Library repo's notes/2026-12-18-fix-later-round-prompt.md as its own first commit.
Housekeeping note: audit item 7 is already resolved — restore-point-pre-final-round-2026-12-18 exists as a BRANCH (the auditor looked for a tag). Do not spend time on it; leave all refs as they are.

Devices: J2 (192.168.0.247) and the Onn (192.168.0.145) are both available; the owner is watching and will accept ADB prompts. All interaction testing is D-pad / real input path only.

THE ITEMS

1 + 2. Reading modes: five exist, three were specced; Scroll is broken.
The Reading mode cycle currently shows five modes. Only Hardcover, Magazine, and Simple were ever specced by the owner. First, enumerate all five modes from the code and name them in your report. Then REMOVE every mode beyond the specced three — Scroll is one of them, and its known fault (it paints the reader behind the shelf) goes away with it. A device storing a removed mode's value must fall back to Hardcover wherever the value is read. If removing a mode would break something structural (shared rendering path the other modes need), STOP on that mode and report instead of forcing it.

3. Shelf panel Select quirk.
After the settings panel is closed from the shelf, pressing Select reopens the panel until Down is pressed. After a panel close, focus and Select must return to the shelf: Select on a book opens the book; the panel reopens only from its gear. Fix the focus hand-off; do not change any other focus behavior (the reader's bounce guard and bar focus were audited PASS — leave them alone).

4. The "Channel: Stable · Library check OK" toast.
This toast appeared on a real device (post-clear relaunch) and the auditor could not find its text in any file inspected. Search ALL FOUR repos (wrapper including native code, Library, both book repos — the toast's wording smells like a book-page component) for its source: "Library check", "Channel:", the toast mechanism. If found: it must report the channel the app is actually on (a fresh install is Full) or be removed if it is vestigial — your call, justified in the report. If it genuinely exists in no source, say so plainly and list every location you searched.

5. "8 books" first paint.
The Library page's static first paint announces 8 books (with placeholder content) before the script swaps in the real catalog seconds later. On the TV shelf this never survives to visibility, but it is wrong data painted first. Make the static first paint neutral — no book count and no fake catalog entries; the real shelf paints when the data arrives. Do not slow the load down to achieve it.

6. Hand-set footer constants.
BUILD_ITERATION / BUILD_STAMP in the page are hand-maintained, which is how a "v13.65 · Build 2026-11-12" footer survived into the current app and misled everyone during the fresh-install diagnosis. Make the stamp truthful by construction: derive it from real data at stamp/sync time (the repo already has scripts/stamp-tv-assets.mjs — extend that path), or remove the stamp line from the page. No hand-typed version or date strings may remain in the rendered page.

8. Helping Paws spread 25–26 (verify first, fix only if proven).
The auditor's OPINION: page 25's sheet text (people laughing at the TV and games) does not match page 25's art (Grandpa Rob hugging Harlow), and page 26's text (Rob's hello) does not match page 26's art (the TV and games table) — the two look crossed. Read both pages' art at full size, both pages' sheet text, and the pages around them for story flow. If the slots are crossed, swap the two text slots in the book's text layer at the source (Harlows-Helping-Paws flipbook/index.html, text array only — no art, order, or structure changes), re-run the Library sync, and verify on device. If the current order is actually correct (narrative explains it), change nothing and report the evidence. Do not "fix" an opinion.

9. Wrapper README.
The BookVizion-TV README still describes the old ?app= cache story. Update its load-mechanism description to the current truth: the wrapper injects window.BookVizionAndroid before page load; the Library loads live from GitHub Pages; TV mode turns on via the bridge; the version-gated cache clear behaves as the code says it does (read the code first — describe what it does, not what it used to do). Documentation only: no code, no version change in the wrapper.

10. Offline first run — device-test it.
The audit traced (never reproduced) the native offline screen. Test it: on the Onn, disable its network (airplane mode or forget/disable Wi-Fi), force-stop BookVizion, cold-launch. Expected: the app's own offline screen with a Retry button — never a shelf, never a website page. Re-enable the network, tap Retry, and confirm the TV shelf loads. If any leg fails, fix the wrapper's error path — and if that requires wrapper code changes, that is a version build (1.0.15 / versionCode 17, plain release build, tag, GitHub release, version.json) with its own restore point, and you say so loudly in the report. Restore the Onn's network settings exactly as found when done.

11. Strip / Overview empty-band check.
The final round removed the instruction footers; the auditor had no "before" picture to prove no empty band remains. Produce the proof: run the pre-final-round Library (from the restore-point-pre-final-round-2026-12-18 branch) on a local server, capture the strip and Overview on J2, capture the same screens on the current Library, and compare the layouts with measurements. If a leftover band exists in the current build, remove it. If the space is the screens' normal layout, report the measurements and change nothing.

VERIFICATION (all on real devices, D-pad only)
- Reading mode cycles exactly Hardcover / Magazine / Simple; a stored removed-mode value falls back to Hardcover; the choice persists across panel reopen and app restart.
- Shelf: open the panel, close it, press Select on a book — the book opens (item 3).
- Cold-launch after a data clear on the Onn: no "Channel: Stable" toast, or the toast now truthfully says Full (item 4); first paint shows no "8 books" and no fake catalog (item 5); the website-face footer, if any remains, shows a true generated stamp (item 6).
- Item 8's outcome verified on device (sheet text for pages 25 and 26 read against their art).
- Item 10's four legs, in order, with the Onn's network restored.
- Regressions: Santa fold at Medium; Remember three legs quick pass (ON resumes / OFF cover / ON resumes); reader tab in its band; reader bar lands on Text; channel stays Full; Overview opens on the largest book.
- The Onn reader smoke test from the audit still passes (sheet at Medium, no clipping).

END STATES AND REPORT
Leave J2 on 1.0.14 with: Text Small, Classic shelf, Full channel, Page layout Auto, Remember my place OFF, Reading mode Hardcover. (The audit left Remember ON with test places stored; the settings go back to this list. Stored places may stay.) Leave the Onn on 1.0.14, defaults, network settings as found.

Report: per item (1–6, 8–11) — what you found, what you changed (repo + commit), and the verification evidence; the five-mode enumeration for item 1; item 4's search log if unfound; item 8's evidence either way; item 10's leg-by-leg results; any wrapper version build's full identity (version, versionCode, APK size, SHA-256) if one was needed; the regression results; and the exact end states. Any item you could not complete is stated plainly as not completed, with the reason.
