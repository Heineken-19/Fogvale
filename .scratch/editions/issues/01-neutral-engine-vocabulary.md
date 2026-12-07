# 01: Neutral engine vocabulary

**What to build:** Rename the Ködfalva setting words in engine, server, protocol, client code and tests to the neutral engine terms of the spec (Fog → Leader, Fogwalker → Accomplice, Woodfolk → Commoner, Foggy → Unreliable). Split `GLOSSARY.md` into engine terms and Ködfalva display names (HU/EN), add *Edition*, and update AGENTS.md and the core-game spec references. Players see exactly the same texts as before.

**Blocked by:** core-game 08–12 merged (the rename touches every file; run it when no core-game branch is open).

**Status:** needs-triage

- [ ] The neutral terms are confirmed by the team and recorded in `GLOSSARY.md`, each with its Ködfalva display name in HU and EN and an _Avoid_ line.
- [ ] No setting word remains in engine, server or protocol identifiers, events or test names (display texts excepted).
- [ ] The full suite, typecheck and build pass with no behaviour change.
- [ ] Every display text a player sees is unchanged.
