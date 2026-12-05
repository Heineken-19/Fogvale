# 04: Day — Nomination, vote, Execution and winning

**What to build:** The game can be played through Days alone (Nights are an empty pass-through until ticket 05). During a Day, any living player may nominate another living player once; each player can be nominated once per Day. Each Nomination opens a timed vote (default 10 s) whose votes are revealed together. At Day end (Day timer, default 8 min, or the Host ending it) the most-voted player is executed if their count is at least half the living players (rounded up); a tie means no Execution. The executed player becomes a Ghost: they still see the public game but cannot nominate or vote (Ghost votes come in ticket 09). After every death, win conditions are checked: Fog dead → Good wins (no Succession yet); living Good players ≤ 2 → Evil wins. Deaths never reveal role or side. The Host can extend or end the Day.

**Blocked by:** 02 (Start game and secret roles).

**Status:** ready-for-agent

- [ ] Living players can nominate once per Day; a second Nomination by the same player is rejected.
- [ ] A player already nominated today cannot be nominated again.
- [ ] Votes are hidden until the vote timer ends, then revealed together.
- [ ] Execution needs most votes and at least half the living players (rounded up); ties and low counts execute nobody.
- [ ] Executing the Fog ends the game with a Good win.
- [ ] Evil wins as soon as at most two Good players are alive (Evil Strangers count as Evil, Good Strangers as Good).
- [ ] The executed player's role and side are not revealed to anyone.
- [ ] Ghosts cannot nominate or cast normal votes.
- [ ] The Host can extend or end the Day; the Day timer is visible to all.
- [ ] Timers are driven by a controllable clock in tests.

## Comments

**From ticket 02 review (2026-12-05):** the Rules Engine so far is `startGame(config)` + `playerView(game, playerId)`; the spec's command interface ("apply one command to the state, returning the new state and the resulting events, or a rejection with a reason") was deferred because ticket 02 had only one action. This ticket introduces it with the Day commands (Nomination, vote, Day end); starting a game can stay a constructor. Player-count validation currently throws.
