# M1 independent implementation review

**Implementation verdict: BLOCKED. Needs a human decision.** Both reviewer invocations for run `M1-20270101T075634Z-90507-31037` are used (status `needs-human`). Five round-2 blockers are confirmed and open. No new run was started, and the run was not resolved or closed.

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

## Round 2 (candidate `cc69bd5`): 5 open blockers, all confirmed

| Id | Finding | Confirmation | Likely fix (not applied) |
| --- | --- | --- | --- |
| R2-B1 (high) | A pending Create import can overwrite a template chosen meanwhile | `create.tsx` template rows have no `busy` guard and the import checks only `mounted` | Request token invalidated when any other creation path starts or the sheet closes; check token and draft before loading or navigating; disable template rows while busy |
| R2-B2 | A successful import is silently dropped when text entry is open | `apply` is a no-op during a transaction, but `addPhoto` and `select` still run | Place the photo when the transaction ends (or refuse with a message); register and select only if placement succeeded |
| R2-B3 | Discard leaves photos in memory and in the cache until the next poster | Discard only navigates (my round-1 ruling deferred cleanup to the next load) | Release the draft's photos in the Discard action itself, not in an unmount effect |
| R2-B4 | An unclosed isolate hides the direction of the next paragraph | `baseDirection('\u2067 2026\nHappy Birthday علی!')` returns `rtl`, expected `ltr` | Reset isolate depth at paragraph separators (LF, CR, U+2029, U+0085, U+001C–U+001E); tests for each |
| R2-B5 | Grapheme fallback lacks GB9c (Indic conjuncts) | Fallback counts 400 against Intl's 200 for `'क्\u200Dष'.repeat(200)`, and 2 against 1 for `'क्ष'` | Add GB9c from Indic_Conjunct_Break data, or confirm Hermes `Intl.Segmenter` and keep the fallback as a guard only |

## Missing evidence (reported by the reviewer)

- A1, A3, A8: labelled web-preview screenshots. The walkthrough was done in Chrome (web preview, not device evidence): every preset blank, rounded and circle fixtures, selection, drag, undo, colour panel, text entry with live Nastaliq and one undo step, export sheet, Size panel. The screenshots were not saved as files.
- A13: dependency versions and results recorded in PROGRESS (done with this handoff).
- A14: no passing independent review.
- Hermes `Intl.Segmenter` availability on SDK 58 is unverified (decides whether the grapheme fallback is a production path).
- Device: D1–D13 and AC10 deferred to M4. Proposed M4 addition: on Android, a short drag (under 500 ms) from one layer into another pans only and does not change the selection (R1-B4).
