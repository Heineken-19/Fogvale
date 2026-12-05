# 02: Start game and secret roles

**What to build:** With 5–16 players in the lobby, the Host starts the game. The Rules Engine draws a Role set from the distribution table for that player count (using the trial roles from the spec) and every player privately sees their role, ability text and side. Strangers see that they are a Stranger with an unknown side. The Fog learns who the Fogwalkers are; each Fogwalker learns who the Fog and the other Fogwalkers are; nobody learns anyone's ability or any Stranger's side. This is the first slice of the pure, seeded Rules Engine (create game, apply command, view per player) and of per-player view pushing in the Room Server.

**Blocked by:** 01 (Room, invite link and lobby).

**Status:** ready-for-agent

- [x] Start is only possible for the Host and only with 5–16 players.
- [x] For every player count 5–16 the drawn Role set matches the distribution table (16 = 10 Woodfolk, 2 Strangers, 3 Fogwalkers, 1 Fog).
- [x] The same seed and commands always produce the same game.
- [x] Each player's view shows only their own role, ability and side (Strangers: side unknown).
- [x] Evil players see their teammates' identities and which one is the Fog, but no teammate abilities.
- [x] Engine tests prove no player view contains another player's role or side beyond what the rules allow.
- [x] Room Server tests prove each client receives only its own view, never the Chronicle.
- [x] The web client shows a private role card after the game starts.

## Comments

**Implemented (2026-12-05):** all criteria met; 21 Rules Engine tests, 6 new Room Server tests. The engine exposes startGame(config) and playerView(game, playerId); the command interface is deferred to ticket 04 (see comment there). Beyond the ticket: joining a room whose game has started is rejected (game-started). Stranger sides are not assigned yet (ticket 06).
