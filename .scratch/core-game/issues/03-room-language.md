# 03: Room language (HU/EN)

**What to build:** The Host chooses Hungarian or English for the room in the lobby. Every interface text, role name, ability text and system message every player sees is in that language. Code and data use the English glossary terms; Hungarian names are display text only.

**Blocked by:** 02 (Start game and secret roles).

**Status:** ready-for-agent

- [x] The Host can switch the room language in the lobby; all clients update.
- [x] All interface texts, role names and ability texts exist in both HU and EN.
- [x] The language cannot change once the game has started.
- [x] A test fails if any display text key is missing in either language.
- [x] Hungarian display names follow `GLOSSARY.md` (e.g. Köd, Ködjáró, Jövevény, Erdőlakó).

## Comments

**Implemented (2026-12-07):** all criteria met. Rooms start Hungarian; the Host switches the language in the lobby (`lobby:language`, Host only, refused once a game has started or for an unknown language) and every lobby shows it. The client keeps one text set per language (`hu` in text.ts, `en` in textEn.ts, typed `Texts`) and gives components the room language's set through a React context. A test fails if a key is missing or empty in either set, and flags Hungarian letters left in the English set. English title: Fogvale. First English draft by a local model (gemma-3-12b via Aider), then corrected (a missing import, a wrong Tracker clause, Hungarian-style ordinals, mislabelled headings). The Storyteller's narration language comes with ticket 13.
