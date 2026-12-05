# 03: Room language (HU/EN)

**What to build:** The Host chooses Hungarian or English for the room in the lobby. Every interface text, role name, ability text and system message every player sees is in that language. Code and data use the English glossary terms; Hungarian names are display text only.

**Blocked by:** 02 (Start game and secret roles).

**Status:** ready-for-agent

- [ ] The Host can switch the room language in the lobby; all clients update.
- [ ] All interface texts, role names and ability texts exist in both HU and EN.
- [ ] The language cannot change once the game has started.
- [ ] A test fails if any display text key is missing in either language.
- [ ] Hungarian display names follow `GLOSSARY.md` (e.g. Köd, Ködjáró, Jövevény, Erdőlakó).
