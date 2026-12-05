# 05: Night — Night prompts, Fog attack and morning news

**What to build:** Nights become real. At Night start, every player whose role acts or learns something tonight gets a private Night prompt at the same moment, with a countdown (default 60 s); everyone else sees only "the Night is in progress". A timed-out prompt means the ability is not used (the Fog: no attack). When all prompts are answered or timed out, actions resolve in the fixed Night order. No Fog attack on Night 1; from Night 2 the Fog attacks any living player except itself (self-attack comes in ticket 08). Trial roles live here: Tracker (learns Good/Evil of a chosen player) and Guardian (from Night 2 protects another player from the Fog's attack). The morning shows template narration in the room language saying who died, without role or side.

**Blocked by:** 04 (Day — Nomination, vote, Execution and winning).

**Status:** ready-for-agent

- [ ] All Night prompts open simultaneously; players without one see a neutral screen indistinguishable from others' waiting screen.
- [ ] The Night ends when all prompts are answered or timed out.
- [ ] A timed-out prompt skips that ability; a timed-out Fog makes no attack.
- [ ] No Fog attack on Night 1; from Night 2 the Fog's target dies unless protected by the Guardian.
- [ ] Tracker gets true Good/Evil information (Foggy comes in ticket 06).
- [ ] Resolution follows the documented Night order.
- [ ] Morning template narration names who died (or that nobody died), never their role or side.
- [ ] Win conditions are checked after Night deaths too.
- [ ] Engine tests cover the order, timeouts and that prompts/results reach only their owner.
