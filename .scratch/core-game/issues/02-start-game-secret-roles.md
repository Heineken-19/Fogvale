# 02: Start game and secret roles

**What to build:** With 5–16 players in the lobby, the Host starts the game. The Rules Engine draws a Role set from the distribution table for that player count (using the trial roles from the spec) and every player privately sees their role, ability text and side. Strangers see that they are a Stranger with an unknown side. The Fog learns who the Fogwalkers are; each Fogwalker learns who the Fog and the other Fogwalkers are; nobody learns anyone's ability or any Stranger's side. This is the first slice of the pure, seeded Rules Engine (create game, apply command, view per player) and of per-player view pushing in the Room Server.

**Blocked by:** 01 (Room, invite link and lobby).

**Status:** ready-for-agent

- [ ] Start is only possible for the Host and only with 5–16 players.
- [ ] For every player count 5–16 the drawn Role set matches the distribution table (16 = 10 Woodfolk, 2 Strangers, 3 Fogwalkers, 1 Fog).
- [ ] The same seed and commands always produce the same game.
- [ ] Each player's view shows only their own role, ability and side (Strangers: side unknown).
- [ ] Evil players see their teammates' identities and which one is the Fog, but no teammate abilities.
- [ ] Engine tests prove no player view contains another player's role or side beyond what the rules allow.
- [ ] Room Server tests prove each client receives only its own view, never the Chronicle.
- [ ] The web client shows a private role card after the game starts.
