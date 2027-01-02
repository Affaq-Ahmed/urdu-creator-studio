# M1 run 3: review scope (set by the Product Owner, 2027-01-02)

The owner resolved run 2 and authorized run 3 as a **targeted verification**, not a broad review.

1. Verify the three run-2 review-2 findings are fixed, in `a186f27` and the follow-up commit:
   - R2-B1 auto direction and letters newer than the Unicode 15.1 bidi table (U+10EC2);
   - R2-B2 the grapheme fallback at the 200-cluster limit (GCB=V outside Hangul, Kirat Rai);
   - R2-B3 a sheet reopened after Reduce Motion changed while no sheet was mounted.
2. Check for regressions introduced by those fixes (the diff `BASE..CANDIDATE`).
3. Do not conduct another broad architectural review, and do not reopen previously resolved findings without concrete evidence (a reproduction on this candidate).
4. Judge Unicode fallback behaviour proportionately: the product supports Urdu, Roman Urdu and English text with emoji (PRD §1, §3 P0). A6 requires the 200-cluster limit to be counted correctly for Urdu combining marks and emoji. Limitations in other scripts that do not violate an acceptance criterion belong in the backlog (`docs/PROGRESS.md`, "Deferred backlog"), not as blockers.
5. Physical-device checks stay deferred to M4 (`docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`) and are not blockers for M1.

## Review 2 of run 3
Base `a717ebd`. Verify the two run-3 review-1 findings are fixed and check the fix for regressions, under the same limits as above:
- R1-B1: a sheet's animation must not change while it is open (Android recreates the dialog); the reduce-motion setting applies from the next opening.
- R1-B2: the bidi verification counts in `docs/reviews/M1-review.md` match the committed tables.
