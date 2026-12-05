# 10: Game end, Epilogue and new game

**What to build:** When a side wins, every player sees the winner and the full reveal: every role, side, Guise and Foggy status (as far as those mechanisms exist). A template Epilogue in the room language explains who was misled when, based on the Chronicle (the LLM version comes in ticket 13). The Host can start a new game in the same room with the same players.

**Blocked by:** 04 (Day — Nomination, vote, Execution and winning).

**Status:** ready-for-agent

- [x] On a win, all clients show the winning side and the full reveal.
- [x] The template Epilogue is generated from the Chronicle in the room language.
- [x] The Host can start a new game; players stay in the room and return to the lobby with fresh state.
- [x] Nothing from the previous game leaks into the new game's views.
