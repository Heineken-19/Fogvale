# 03: Host picks the Edition in the lobby

**What to build:** The room holds an Edition (default Ködfalva). In the lobby the Host chooses it next to the language; every lobby shows it; the Role set redraws from that Edition; the game starts with it, and all role texts, terms and Storyteller narration use it.

**Blocked by:** 02 (Edition module), core-game 12 (Role set).

**Status:** needs-triage

- [ ] `lobby:edition` changes the Edition: Host only, lobby only, known Editions only; each refusal has its own reason.
- [ ] Every client in the room sees the Edition in the lobby.
- [ ] The Role set shown to the Host comes from the chosen Edition and redraws when it changes.
- [ ] Narration and rules-helper calls carry the Edition's style and public rules.
- [ ] Room Server tests: no client receives another Edition's role texts or any secret.
