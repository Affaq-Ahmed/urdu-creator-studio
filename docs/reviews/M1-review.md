# M1 independent implementation review

**Run 1 `M1-20270101T075634Z-90507-31037`: BLOCKED after 2 of 2 reviews; resolved by the owner** ("owner approved fixing R2 findings and a new review run").
**Run 2 `M1-20270101T165651Z-53499-14800`: BLOCKED after 2 of 2 reviews (status `needs-human`).** Review 1 on `bfc0059`: 6 findings, fixed in `8ee1423`. Review 2 on `8ee1423`: the six reproductions fixed; 3 new findings (two regressions from those fixes), all confirmed and fixed test-first after the run (below). No review has passed; A14 is open. The owner resolved run 2 and authorized a targeted run 3 (`docs/reviews/M1-run3-scope.md`).
**Run 3 `M1-20270102T115240Z-92153-6935`: BLOCKED after 2 of 2 reviews (status `needs-human`).** Review 1 on `a717ebd`: R2-B1..B3 verified, 2 findings fixed. Review 2 on `89aa008`: both verified fixed; 1 low-severity finding (R2-B1), confirmed and fixed test-first after the run. No review has passed; A14 is open. The owner decides next.

| Item | Result |
| --- | --- |
| Branch | `feature/m1-scene-engine-editor` (not pushed) |
| Base | `f15ceb4` (approved specifications) |
| Round 1 candidate | `6da8e92`: gates `npm run check` exit 0 (304/304 tests, expo-doctor 20/20). Review **BLOCKED** (8 findings) |
| Round 2 candidate | `cc69bd5`: gates `npm run check` exit 0 (373/373 tests in 33 suites, expo-doctor 20/20). Review **BLOCKED** (5 findings) |
| Device acceptance | **BLOCKED: DEVICE VALIDATION** (deferred to M4) |
| Logs | `.git/agent-review/runs/M1-20270101T075634Z-90507-31037/` (`review-1.*`, `review-2.*`, gate logs) |

## Round 1 (candidate `6da8e92`): all 8 fixed in `cc69bd5`

Each finding was reproduced from the code and fixed with a failing test first. The ledger in `docs/superpowers/plans/2027-01-01-m1-scene-engine-editor.md` names the tests.

| Id | Finding | Fix |
| --- | --- | --- |
| R1-B1 | Undo during text entry dropped typing | Store ignores undo, redo and apply while a transaction is open; Undo/Redo are disabled during entry; the editing id comes from an existing layer |
| R1-B2 | A late photo import could land in another poster | `runPhotoImport` checks that the same screen and draft are still active; one import at a time; `draft` changes on every load |
| R1-B3 | Photos retained beyond the undo limit | Store keeps photos reachable from past, present, future or the open transaction and releases the rest (`releasePhoto`: dispose, and delete the file only when it is inside the app cache) |
| R1-B4 | Short drag could pan and tap on Android | Tap `maxDistance` 8 dp, equal to pan activation; taps compete with pan/pinch. Native arbitration is not unit-testable, so it needs a device check |
| R1-B5 | Grapheme fallback miscounted ZWNJ, ZWJ and standalone marks | Fallback rewritten to UAX #29 GB3–GB13 |
| R1-B6 | Auto direction ignored LRM/RLM and isolates | `baseDirection` implements P2 marks and isolate skipping |
| R1-B7 | No button path for text box height | `setTextBox` action and a Box height control; `ValueControl` now shows its label |
| R1-B8 | Default text clipped in landscape | Default font size follows the canvas's shorter side |

## Round 2 (candidate `cc69bd5`): 5 blockers, all confirmed, fixed after the run

| Id | Finding | Confirmation | Fix (after the run, test-first) |
| --- | --- | --- | --- |
| R2-B1 (high) | A pending Create import can overwrite a template chosen meanwhile | `create.tsx` template rows have no `busy` guard and the import checks only `mounted` | Request token invalidated by any other creation path or by closing the sheet (route tests with queued navigation) |
| R2-B2 | A successful import is silently dropped when text entry is open | `apply` is a no-op during a transaction, but `addPhoto` and `select` still run | `applyWhenIdle`: placed as its own undo step when the transaction ends; dropped if another poster loads |
| R2-B3 | Discard leaves photos in memory and in the cache until the next poster | Discard only navigates (my round-1 ruling deferred cleanup to the next load) | `discard()` on the navigator's `removed` event (real removals only; StrictMode replay never discards) |
| R2-B4 | An unclosed isolate hides the direction of the next paragraph | `baseDirection('\u2067 2026\nHappy Birthday علی!')` returns `rtl`, expected `ltr` | Isolates end at bidi class B separators; tests for each |
| R2-B5 | Grapheme fallback lacks GB9c (Indic conjuncts) | Fallback counts 400 against Intl's 200 for `'क्\u200Dष'.repeat(200)`, and 2 against 1 for `'क्ष'` | GB9c from Indic_Conjunct_Break 15.1 data; conjunct cases compared with Intl.Segmenter |

## Run 2, review 1 (candidate `bfc0059`): 6 blockers, all confirmed, fixed test-first

| Id | Finding | Confirmation | Fix |
| --- | --- | --- | --- |
| R1-B1 | Close skipped the discard prompt while the first text edit was still open | `dirty` was `past.length > 0`; the open transaction was ignored | `isDirty`: committed steps, or an open transaction that changed the scene or has queued edits; used by ✕ and by navigation removal |
| R1-B2 | A clamped photo drag cleared redo without changing the poster | A photo edit returned a new object even when the clamp changed nothing | A clamped edit that changes nothing returns the same photo, so it is no history step |
| R1-B3 | Reopening text entry dropped the manual direction choice | The manual flag lived only in TextEntry state; Adjust never set one | `directionSource: 'manual'` on the layer, set by text entry and Adjust; typing keeps it |
| R1-B4 | Leading BN/NSM/AN characters counted as strong RTL | Block ranges, not Bidi_Class; uncased LTR letters (Devanagari, Thai, CJK) were missed too | Strong L and R/AL from Unicode Bidi_Class tables (`scripts/gen-bidi-data.py`) |
| R1-B5 | Fallback grapheme count wrong around spacing marks | Extend and SpacingMark were merged; a 5000-string random test found many more mismatches | Grapheme_Cluster_Break tables generated from ICU (`scripts/gen-grapheme-data.mjs`); compared with Intl.Segmenter |
| R1-B6 | A sheet shown before the reduce-motion setting resolved slid | The hook started at `false` | Unknown counts as reduce (fade); the known value is shared, so later sheets slide from the first frame |

## Run 2, review 2 (candidate `8ee1423`): 3 blockers, all confirmed, fixed after the run

| Id | Finding | Confirmation | Fix |
| --- | --- | --- | --- |
| R2-B1 | An Arabic letter newer than the bidi table (U+10EC2) was skipped | Python's Unicode 15.1 leaves it unassigned | Unassigned code points take DerivedBidiClass's R/AL default ranges; elsewhere they stay not strong, so new emoji don't become LTR |
| R2-B2 | Kirat Rai text at exactly 200 clusters was rejected by the fallback | GCB=V hard-coded to the Hangul ranges; U+16D63, U+16D67–U+16D6A missed | L, V, T jamo probed from ICU like the other properties; the reported case and Kirat Rai in the random test |
| R2-B3 | Reopening a sheet after turning Reduce Motion on could slide | The shared cached value went stale while no sheet was listening | No cache: each mount fades until its own read returns |

Pre-review verification for run 3 (by the implementer; counts corrected after run 3 review 1): the R2-B1 fix had itself made 56 marks, digits, symbols and punctuation added after Unicode 15.1 strong RTL (for example U+0897, U+FBC3); the follow-up removes them, so the defaults apply only to Unicode 17 letters and still-unassigned code points (tests RED→GREEN). Net change to STRONG_RTL since `8ee1423`: 2,398 code points added (84 Unicode 17 letters, 2,314 unassigned), none removed; STRONG_LTR unchanged. The grapheme fallback equals Intl.Segmenter on all 559,504 pairs of a 748-code-point supported-language repertoire and 300,000 random strings from it (0 mismatches); a smaller all-pairs test (284,089 pairs) is in the suite and fails when GB9 is broken.

## Run 3 (targeted, scope `docs/reviews/M1-run3-scope.md`), review 1 (candidate `a717ebd`): R2-B1..B3 verified fixed; 2 findings, both confirmed and fixed

| Id | Finding | Confirmation | Fix |
| --- | --- | --- | --- |
| R1-B1 | A sheet opened while the setting was pending switched fade → slide when it resolved; Android recreates the dialog | `ReactModalHostView.kt` sets `createNewDialog` on any `animationType` change | The animation is fixed when the sheet opens and kept for that presentation; the setting applies from the next opening |
| R1-B2 | Verification counts misstated | Recomputed: +2,398 (84 letters, 2,314 unassigned), follow-up removed 56 | Counts corrected above |

Deferred by the reviewer (outside the supported languages): Garay plus and minus signs U+10D8E/U+10D8F are Bidi_Class R in Unicode 17 but treated as not strong. Recorded in the backlog.

## Run 3, review 2 (candidate `89aa008`): R1-B1 and R1-B2 verified fixed; 1 finding, confirmed, fixed after the run

| Id | Finding | Confirmation | Fix |
| --- | --- | --- | --- |
| R2-B1 (low) | Closing a sheet could switch its animation fade → slide; iOS applies the new style before dismissing | The render-phase update re-rendered the hidden sheet, which took the latest setting | `usePresentedAnimation`: only opening picks up the setting; closing keeps the presented animation (hook test RED→GREEN) |

## Missing evidence (reported by the reviewer)

- A1, A3, A8: now in `docs/evidence/m1/web-preview/` (labelled "Web preview, not device"; reproducible with `scripts/m1-web-evidence.mjs`).
- A13: dependency versions and results recorded in PROGRESS (done with this handoff).
- A14: no passing independent review yet (run 2 has one review left).
- Hermes `Intl.Segmenter` availability on SDK 58 is unverified. The fallback matches Intl.Segmenter (ICU 78.3) on the reviewers' cases and on 5000 seeded random strings; that is tested agreement, not a proof of parity. Runtime confirmation stays with M4.
- Device: D1–D13 and AC10 deferred to M4. M1 gesture checks E1–E3 (short-drag arbitration, quick tap sequences, import during text entry) added to `docs/features/M0-device-checklist.md`.
