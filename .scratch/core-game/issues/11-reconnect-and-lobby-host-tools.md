# 11: Reconnect and Host lobby tools

**What to build:** A player who loses connection keeps their seat; the game does not pause. Reopening the invite link in the same browser (player token) restores their seat, role and all private information they have received. Everyone sees who is currently disconnected. In the lobby, the Host can remove a player.

**Blocked by:** 02 (Start game and secret roles).

**Status:** ready-for-agent

- [x] Disconnecting never pauses the game; the seat stays.
- [x] Rejoining with the player token restores the full private view, including earlier Night results.
- [x] A different token cannot take over someone else's seat.
- [x] All clients see a disconnected marker on the player.
- [x] The Host can remove a player from the lobby (not during a game).
- [x] Room Server tests cover disconnect/rejoin mid-Night and mid-Day.

## Comments

**From ticket 01 review (2026-12-05):** ticket 01 shipped with "disconnect = leave": a dropped connection removes the player from the lobby, an empty room is deleted, and if the Host leaves the earliest remaining player becomes Host (covered by Room Server tests). This ticket must replace that with "disconnect = seat kept, marked disconnected", decide whether Host handover still happens (and after how long), and update those tests.

**Implementation decisions (2026-12-06):** a disconnect keeps the seat, shown as `connected: false` in the lobby (also during a game). A disconnected Host keeps the role for 60 s (`HOST_HANDOVER_MS`); then the earliest connected player becomes Host, in the lobby and in a game alike. A room with nobody connected is deleted after 10 minutes (`EMPTY_ROOM_MS`), stopping its game. Rejoining from a second tab moves the seat there and disconnects the old tab, which currently keeps its stale screen without a notice. The Host can also remove a disconnected player, which frees their name.
