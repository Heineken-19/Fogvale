# 11: Reconnect and Host lobby tools

**What to build:** A player who loses connection keeps their seat; the game does not pause. Reopening the invite link in the same browser (player token) restores their seat, role and all private information they have received. Everyone sees who is currently disconnected. In the lobby, the Host can remove a player.

**Blocked by:** 02 (Start game and secret roles).

**Status:** ready-for-agent

- [ ] Disconnecting never pauses the game; the seat stays.
- [ ] Rejoining with the player token restores the full private view, including earlier Night results.
- [ ] A different token cannot take over someone else's seat.
- [ ] All clients see a disconnected marker on the player.
- [ ] The Host can remove a player from the lobby (not during a game).
- [ ] Room Server tests cover disconnect/rejoin mid-Night and mid-Day.
