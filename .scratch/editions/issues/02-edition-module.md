# 02: Edition module (Ködfalva as the first Edition)

**What to build:** Introduce the Edition: `src/editions/kodfalva/` holds the current role catalogue, distribution table, Night order, role display texts (HU/EN, typed by a shared `EditionTexts`) and Storyteller style. `startGame` takes an Edition id and draws only from that Edition. The game plays exactly as before.

**Blocked by:** 01 (Neutral engine vocabulary).

**Status:** needs-triage

- [ ] `startGame` takes an Edition id; a game deals only that Edition's roles, per its distribution table, for every player count 5–16.
- [ ] Role names and abilities come from the Edition's texts; shared UI texts stay in `text.ts` / `textEn.ts`.
- [ ] A test fails if an Edition lacks a text key in any room language.
- [ ] The Chronicle and Epilogue name the Edition.
