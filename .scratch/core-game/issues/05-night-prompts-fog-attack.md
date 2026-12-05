# 05: Night — Night prompts, Fog attack and morning news

**What to build:** Nights become real. At Night start, every player whose role acts or learns something tonight gets a private Night prompt at the same moment, with a countdown (default 60 s); everyone else sees only "the Night is in progress". A timed-out prompt means the ability is not used (the Fog: no attack). When all prompts are answered or timed out, actions resolve in the fixed Night order. No Fog attack on Night 1; from Night 2 the Fog attacks any living player except itself (self-attack comes in ticket 08). Trial roles live here: Tracker (learns Good/Evil of a chosen player) and Guardian (from Night 2 protects another player from the Fog's attack). The morning shows template narration in the room language saying who died, without role or side.

**Blocked by:** 04 (Day — Nomination, vote, Execution and winning).

**Status:** ready-for-agent

- [x] All Night prompts open simultaneously; players without one see a neutral screen indistinguishable from others' waiting screen.
- [x] The Night ends when all prompts are answered or timed out.
- [x] A timed-out prompt skips that ability; a timed-out Fog makes no attack.
- [x] No Fog attack on Night 1; from Night 2 the Fog's target dies unless protected by the Guardian.
- [x] Tracker gets true Good/Evil information (Foggy comes in ticket 06).
- [x] Resolution follows the documented Night order.
- [x] Morning template narration names who died (or that nobody died), never their role or side.
- [x] Win conditions are checked after Night deaths too.
- [x] Engine tests cover the order, timeouts and that prompts/results reach only their owner.

## Comments

**Implemented (2026-12-05):** all criteria met. The game now opens with Night 1. The Rules Engine computes the Night prompts (Tracker from Night 1; Guardian and Fog from Night 2) and resolves them in the Night order Guardian → Fog → Tracker when every prompt is answered (night-action) or the Night times out (end-night). A player killed earlier in the order does not act, so a Tracker killed by the Fog learns nothing that Night. GameSession runs the Night timer (default 60 s); a Night without prompts resolves at once. Morning narration is a client-side template built from the Dawn's deaths (Hungarian only until ticket 03); if a Night death decides the game, the ended phase still carries that Dawn. Choices beyond the spec: no role may choose itself; a player may change their answer until the Night ends; each player keeps a list of what they have learned at Night. Note: when every prompt is answered early the Night ends early, which is visible to all (on Night 1 that reveals when the Tracker acted). "Dawn" was added to GLOSSARY.md.
