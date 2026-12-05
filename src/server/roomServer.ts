import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  JoinResult,
  Lobby,
  ServerToClientEvents,
} from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { MAX_PLAYERS, MIN_PLAYERS, playerView, startGame, type Game } from "../engine/game";

export type RoomServerOptions = {
  /** 0 picks a free port. */
  port: number;
  /** Base URL players open; invite links are built from it. */
  publicUrl: string;
};

export type RoomServer = { url: string; close: () => Promise<void> };

type Player = { id: string; token: string; name: string; socketId: string };
type Room = { code: string; hostId: string; players: Player[]; game?: Game };

// No 0/O, 1/I/L: codes are read aloud and typed by hand.
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 5;

/** The display name as it will be shown, or undefined if it is not acceptable. */
function validName(raw: string): string | undefined {
  const name = raw.trim();
  return name && name.length <= MAX_NAME_LENGTH ? name : undefined;
}

export async function startRoomServer(options: RoomServerOptions): Promise<RoomServer> {
  const http = createServer();
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(http, {
    cors: { origin: true },
  });
  const rooms = new Map<string, Room>();

  function newRoomCode(): string {
    for (;;) {
      const code = Array.from(randomBytes(CODE_LENGTH), (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
      if (!rooms.has(code)) return code;
    }
  }

  function newPlayer(name: string, socketId: string): Player {
    return { id: randomUUID(), token: randomUUID(), name, socketId };
  }

  function lobbyOf(room: Room): Lobby {
    return {
      roomCode: room.code,
      players: room.players.map((p) => ({ id: p.id, name: p.name, isHost: p.id === room.hostId })),
    };
  }

  io.on("connection", (socket) => {
    /** The room and player this connection belongs to, once it has joined. */
    let seat: { room: Room; player: Player } | undefined;

    function admit(room: Room, player: Player, ack: (res: JoinResult) => void) {
      room.players.push(player);
      seat = { room, player };
      socket.join(room.code);
      ack({
        ok: true,
        roomCode: room.code,
        inviteLink: `${options.publicUrl}/?room=${room.code}`,
        playerId: player.id,
        playerToken: player.token,
      });
      io.to(room.code).emit("lobby", lobbyOf(room));
    }

    socket.on("room:create", (req, ack) => {
      const name = validName(req.name);
      if (!name) return ack({ ok: false, error: "invalid-name" });
      const host = newPlayer(name, socket.id);
      const room: Room = { code: newRoomCode(), hostId: host.id, players: [] };
      rooms.set(room.code, room);
      admit(room, host, ack);
    });

    socket.on("room:join", (req, ack) => {
      const room = rooms.get(req.roomCode.trim().toUpperCase());
      if (!room) return ack({ ok: false, error: "room-not-found" });
      if (room.game) return ack({ ok: false, error: "game-started" });
      const name = validName(req.name);
      if (!name) return ack({ ok: false, error: "invalid-name" });
      const taken = room.players.some((p) => p.name.toLocaleLowerCase() === name.toLocaleLowerCase());
      if (taken) return ack({ ok: false, error: "name-taken" });
      admit(room, newPlayer(name, socket.id), ack);
    });

    socket.on("game:start", (ack) => {
      if (!seat) return ack({ ok: false, error: "not-host" });
      const { room, player } = seat;
      if (room.hostId !== player.id) return ack({ ok: false, error: "not-host" });
      if (room.game) return ack({ ok: false, error: "game-started" });
      const count = room.players.length;
      if (count < MIN_PLAYERS || count > MAX_PLAYERS) return ack({ ok: false, error: "player-count" });

      const game = startGame({
        players: room.players.map(({ id, name }) => ({ id, name })),
        seed: randomBytes(4).readUInt32LE(),
      });
      room.game = game;
      ack({ ok: true });
      for (const p of room.players) io.to(p.socketId).emit("game:view", playerView(game, p.id));
    });

    socket.on("disconnect", () => {
      if (!seat) return;
      const { room, player } = seat;
      room.players = room.players.filter((p) => p.id !== player.id);
      const [nextHost] = room.players;
      if (!nextHost) {
        rooms.delete(room.code);
        return;
      }
      if (room.hostId === player.id) room.hostId = nextHost.id;
      io.to(room.code).emit("lobby", lobbyOf(room));
    });
  });

  await new Promise<void>((resolve) => http.listen(options.port, resolve));
  const { port } = http.address() as AddressInfo;

  return {
    url: `http://localhost:${port}`,
    close: () => new Promise((resolve) => io.close(() => resolve())),
  };
}
