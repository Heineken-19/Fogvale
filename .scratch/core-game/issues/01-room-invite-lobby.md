# 01: Room, invite link and lobby

**What to build:** A friend opens the web app and creates a room with one click. The room gets a short code and a shareable invite link. Other friends open the link (or type the code), enter a display name and land in the lobby, where everyone sees who is present and who the Host is. This ticket also lays down the project skeleton: TypeScript web client (React + Vite), Node server with Socket.IO, and Vitest, so later tickets only add behaviour. See spec: `.scratch/core-game/spec.md`.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Creating a room returns a short room code and an invite link; the creator becomes the Host.
- [ ] Joining by link or by code with a display name puts the player in the lobby.
- [ ] A name already taken in the room is rejected with a clear message.
- [ ] Every client in the lobby sees the current player list, updated live as players join or leave.
- [ ] Joining a non-existent room code gives a clear error.
- [ ] Joining issues a random player token stored in the browser (used later for rejoining).
- [ ] Room Server tests drive the server in-process with several real Socket.IO clients.
- [ ] One command runs all tests; another starts client and server for local play.
