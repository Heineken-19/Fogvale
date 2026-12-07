import { createServer } from "node:http";
import { randomBytes, randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  CommandResult,
  Countdowns,
  JoinResult,
  Lobby,
  ServerToClientEvents,
} from "../shared/protocol";
import { LANGUAGES, MAX_NAME_LENGTH, type Language } from "../shared/protocol";
import { MAX_PLAYERS, MIN_PLAYERS, playerView, startGame, type Command, type Game } from "../engine/game";
import { systemClock, type Clock } from "./clock";
import { DEFAULT_TIMERS, GameSession, type Timers } from "./gameSession";
import { scriptedStoryteller, type Storyteller } from "./storyteller";

export type RoomServerOptions = {
  /** 0 picks a free port. */
  port: number;
  /** Base URL players open; invite links are built from it. */
  publicUrl: string;
  /** Defaults to the system clock; tests pass a manual one. */
  clock?: Clock;
  timers?: Partial<Timers>;
  /** Makes the Storyteller's decisions; the scripted mock (always the default) until the LM Studio Storyteller. */
  storyteller?: Storyteller;
};

export type RoomServer = { url: string; close: () => Promise<void> };

/** `socketId` is absent while the player is disconnected: the seat stays theirs until they rejoin. */
type Player = { id: string; token: string; name: string; socketId?: string };
type Room = {
  code: string;
  hostId: string;
  players: Player[];
  language: Language;
  session?: GameSession;
  /** The game as players last saw it, so a player who rejoins gets their view back. */
  lastUpdate?: { game: Game; countdowns: Countdowns };
  /** Running while the Host is disconnected; when it fires the Host role moves on. */
  cancelHostHandover?: () => void;
  /** Running while nobody is connected; when it fires the room is deleted. */
  cancelDeletion?: () => void;
};

/** How long a disconnected Host keeps the role before the earliest connected player takes it over. */
export const HOST_HANDOVER_MS = 60_000;
/** How long a room with nobody connected is kept for players to rejoin. */
export const EMPTY_ROOM_MS = 10 * 60_000;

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
  const clock = options.clock ?? systemClock;
  const timers: Timers = { ...DEFAULT_TIMERS, ...options.timers };
  const storyteller = options.storyteller ?? scriptedStoryteller();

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
      players: room.players.map((p) => ({ id: p.id, name: p.name, isHost: p.id === room.hostId, connected: !!p.socketId })),
      inGame: !!room.session,
      language: room.language,
    };
  }

  const sendLobby = (room: Room) => io.to(room.code).emit("lobby", lobbyOf(room));

  /**
   * Starts or stops the room's timers after someone connects or disconnects: the Host handover while the
   * Host is away, the deletion while nobody is connected.
   */
  function reviewPresence(room: Room): void {
    const host = room.players.find((p) => p.id === room.hostId);
    if (host?.socketId) {
      room.cancelHostHandover?.();
      room.cancelHostHandover = undefined;
    } else if (!room.cancelHostHandover) {
      room.cancelHostHandover = clock.schedule(HOST_HANDOVER_MS, () => {
        room.cancelHostHandover = undefined;
        const next = room.players.find((p) => p.socketId);
        if (!next) return;
        room.hostId = next.id;
        sendLobby(room);
      });
    }

    if (room.players.some((p) => p.socketId)) {
      room.cancelDeletion?.();
      room.cancelDeletion = undefined;
    } else if (!room.cancelDeletion) {
      room.cancelDeletion = clock.schedule(EMPTY_ROOM_MS, () => {
        room.cancelHostHandover?.();
        room.session?.stop();
        rooms.delete(room.code);
      });
    }
  }

  io.on("connection", (socket) => {
    /** The room and player this connection belongs to, once it has joined. */
    let seat: { room: Room; player: Player } | undefined;

    /** Gives up this connection's seat: it stays the player's, shown disconnected, until they rejoin. */
    function vacate() {
      if (!seat || seat.player.socketId !== socket.id) return;
      const { room, player } = seat;
      player.socketId = undefined;
      socket.leave(room.code);
      sendLobby(room);
      reviewPresence(room);
    }

    /** Seats this connection as `player`, who is already in the room's player list. */
    function admit(room: Room, player: Player, ack: (res: JoinResult) => void) {
      if (seat?.player !== player) vacate();
      player.socketId = socket.id;
      seat = { room, player };
      socket.join(room.code);
      ack({
        ok: true,
        roomCode: room.code,
        inviteLink: `${options.publicUrl}/?room=${room.code}`,
        playerId: player.id,
        playerToken: player.token,
      });
      sendLobby(room);
      reviewPresence(room);
      if (room.lastUpdate) {
        const { game, countdowns } = room.lastUpdate;
        socket.emit("game:view", { ...playerView(game, player.id), countdowns });
      }
    }

    socket.on("room:create", (req, ack) => {
      const name = validName(req.name);
      if (!name) return ack({ ok: false, error: "invalid-name" });
      const host = newPlayer(name, socket.id);
      const room: Room = { code: newRoomCode(), hostId: host.id, players: [host], language: "hu" };
      rooms.set(room.code, room);
      admit(room, host, ack);
    });

    socket.on("room:join", (req, ack) => {
      const room = rooms.get(req.roomCode.trim().toUpperCase());
      if (!room) return ack({ ok: false, error: "room-not-found" });
      if (room.session) return ack({ ok: false, error: "game-started" });
      const name = validName(req.name);
      if (!name) return ack({ ok: false, error: "invalid-name" });
      const taken = room.players.some((p) => p.name.toLocaleLowerCase() === name.toLocaleLowerCase());
      if (taken) return ack({ ok: false, error: "name-taken" });
      const player = newPlayer(name, socket.id);
      room.players.push(player);
      admit(room, player, ack);
    });

    socket.on("room:rejoin", ({ roomCode, playerToken }, ack) => {
      const room = rooms.get(roomCode.trim().toUpperCase());
      if (!room) return ack({ ok: false, error: "room-not-found" });
      const player = room.players.find((p) => p.token === playerToken);
      if (!player) return ack({ ok: false, error: "unknown-player" });
      // The same player in another tab: that tab loses the seat.
      const previous = player.socketId;
      admit(room, player, ack);
      if (previous && previous !== socket.id) io.sockets.sockets.get(previous)?.disconnect(true);
    });

    socket.on("lobby:remove", ({ playerId }, ack) => {
      if (!seat || seat.room.hostId !== seat.player.id) return ack({ ok: false, error: "not-host" });
      const { room, player: host } = seat;
      if (room.session) return ack({ ok: false, error: "game-started" });
      const removed = room.players.find((p) => p.id === playerId && p.id !== host.id);
      if (!removed) return ack({ ok: false, error: "unknown-player" });
      room.players = room.players.filter((p) => p !== removed);
      ack({ ok: true });
      if (removed.socketId) {
        const connection = io.sockets.sockets.get(removed.socketId);
        removed.socketId = undefined;
        connection?.emit("removed");
        connection?.disconnect(true);
      }
      sendLobby(room);
    });

    socket.on("lobby:language", ({ language }, ack) => {
      if (!seat || seat.room.hostId !== seat.player.id) return ack({ ok: false, error: "not-host" });
      const { room } = seat;
      if (room.session) return ack({ ok: false, error: "game-started" });
      if (!LANGUAGES.includes(language)) return ack({ ok: false, error: "invalid-language" });
      room.language = language;
      ack({ ok: true });
      sendLobby(room);
    });

    socket.on("game:start", (ack) => {
      if (!seat) return ack({ ok: false, error: "not-host" });
      const { room, player } = seat;
      if (room.hostId !== player.id) return ack({ ok: false, error: "not-host" });
      if (room.session) return ack({ ok: false, error: "game-started" });
      const count = room.players.length;
      if (count < MIN_PLAYERS || count > MAX_PLAYERS) return ack({ ok: false, error: "player-count" });

      const game = startGame({
        players: room.players.map(({ id, name }) => ({ id, name })),
        seed: randomBytes(4).readUInt32LE(),
      });
      ack({ ok: true });
      room.session = new GameSession(game, clock, timers, storyteller, (current, countdowns) => {
        room.lastUpdate = { game: current, countdowns };
        for (const p of room.players) {
          if (p.socketId) io.to(p.socketId).emit("game:view", { ...playerView(current, p.id), countdowns });
        }
      });
      sendLobby(room);
    });

    socket.on("game:new", (ack) => {
      if (!seat) return ack({ ok: false, error: "not-host" });
      const { room, player } = seat;
      if (room.hostId !== player.id) return ack({ ok: false, error: "not-host" });
      if (!room.session) return ack({ ok: false, error: "no-game" });
      if (!room.session.isOver()) return ack({ ok: false, error: "game-running" });
      room.session.stop();
      room.session = undefined;
      room.lastUpdate = undefined;
      ack({ ok: true });
      sendLobby(room);
    });

    /** Runs an action against this player's running game, or explains why it cannot. */
    function withSession(
      ack: (res: CommandResult) => void,
      action: (session: GameSession, playerId: string, isHost: boolean) => CommandResult,
    ) {
      if (!seat?.room.session) return ack({ ok: false, reason: "no-game" });
      const { room, player } = seat;
      ack(action(room.session!, player.id, room.hostId === player.id));
    }

    const playerCommand = (ack: (res: CommandResult) => void, command: (by: string) => Command) =>
      withSession(ack, (session, playerId) => session.command(command(playerId)));

    socket.on("night:act", ({ targetId, heirId }, ack) =>
      playerCommand(ack, (by) => ({ type: "night-action", by, targetId, ...(heirId !== undefined && { heirId }) })),
    );
    socket.on("night:omen", ({ word }, ack) => playerCommand(ack, (by) => ({ type: "omen", by, word })));
    socket.on("day:nominate", ({ nomineeId }, ack) => playerCommand(ack, (by) => ({ type: "nominate", by, nomineeId })));
    socket.on("day:vote", ({ inFavour }, ack) => playerCommand(ack, (by) => ({ type: "vote", by, inFavour })));
    socket.on("day:end", (ack) =>
      withSession(ack, (session, _id, isHost) => (isHost ? session.endDay() : { ok: false, reason: "not-host" })),
    );
    socket.on("day:extend", (ack) =>
      withSession(ack, (session, _id, isHost) => (isHost ? session.extendDay() : { ok: false, reason: "not-host" })),
    );

    // The seat is kept and the game goes on; the player rejoins with their token.
    socket.on("disconnect", vacate);
  });

  await new Promise<void>((resolve) => http.listen(options.port, resolve));
  const { port } = http.address() as AddressInfo;

  return {
    url: `http://localhost:${port}`,
    close: () => new Promise((resolve) => io.close(() => resolve())),
  };
}
