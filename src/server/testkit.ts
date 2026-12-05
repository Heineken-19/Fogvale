// Helpers for Room Server tests: a manual clock and real Socket.IO clients.
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  GameUpdate,
  JoinResult,
  Lobby,
  ServerToClientEvents,
  StartResult,
} from "../shared/protocol";
import type { Clock } from "./clock";
import { startRoomServer, type RoomServer, type RoomServerOptions } from "./roomServer";

export type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

/** A clock that only moves when the test says so. */
export class ManualClock implements Clock {
  private time = 0;
  private tasks: { at: number; run: () => void }[] = [];

  now(): number {
    return this.time;
  }

  schedule(ms: number, run: () => void): () => void {
    const task = { at: this.time + ms, run };
    this.tasks.push(task);
    return () => {
      this.tasks = this.tasks.filter((t) => t !== task);
    };
  }

  /** Moves time forward, running every task that falls due, in time order. */
  advance(ms: number): void {
    const until = this.time + ms;
    for (;;) {
      const due = this.tasks.filter((t) => t.at <= until).sort((a, b) => a.at - b.at)[0];
      if (!due) break;
      this.tasks = this.tasks.filter((t) => t !== due);
      this.time = due.at;
      due.run();
    }
    this.time = until;
  }
}

export type Seated = { client: Client; playerId: string; playerToken: string; name: string };

export class TestRoomServer {
  /** A fresh clock for every started server. */
  clock = new ManualClock();
  private server?: RoomServer;
  private clients: Client[] = [];

  async start(options: Partial<RoomServerOptions> = {}): Promise<void> {
    this.clock = new ManualClock();
    this.server = await startRoomServer({
      port: 0,
      publicUrl: "https://kodfalva.test",
      clock: this.clock,
      ...options,
    });
  }

  async stop(): Promise<void> {
    this.clients.forEach((c) => c.disconnect());
    this.clients = [];
    await this.server?.close();
  }

  async connect(): Promise<Client> {
    if (!this.server) throw new Error("server not started");
    const client: Client = io(this.server.url, { transports: ["websocket"], forceNew: true });
    this.clients.push(client);
    await new Promise<void>((resolve) => client.on("connect", () => resolve()));
    return client;
  }

  /** A room with the Host plus guests named "Player N", everyone seated; the Host is first. */
  async fullRoom(size: number): Promise<{ roomCode: string; seated: Seated[] }> {
    const hostClient = await this.connect();
    const created = await createRoom(hostClient, "Player 1");
    if (!created.ok) throw new Error(created.error);
    const seated: Seated[] = [{ client: hostClient, playerId: created.playerId, playerToken: created.playerToken, name: "Player 1" }];
    for (let i = 2; i <= size; i++) {
      const client = await this.connect();
      const name = `Player ${i}`;
      const joined = await joinRoom(client, created.roomCode, name);
      if (!joined.ok) throw new Error(joined.error);
      seated.push({ client, playerId: joined.playerId, playerToken: joined.playerToken, name });
    }
    return { roomCode: created.roomCode, seated };
  }
}

export function createRoom(client: Client, name: string): Promise<JoinResult> {
  return new Promise((resolve) => client.emit("room:create", { name }, resolve));
}

export function joinRoom(client: Client, roomCode: string, name: string): Promise<JoinResult> {
  return new Promise((resolve) => client.emit("room:join", { roomCode, name }, resolve));
}

export function rejoinRoom(client: Client, roomCode: string, playerToken: string): Promise<JoinResult> {
  return new Promise((resolve) => client.emit("room:rejoin", { roomCode, playerToken }, resolve));
}

export function startGame(client: Client): Promise<StartResult> {
  return new Promise((resolve) => client.emit("game:start", resolve));
}

/** Resolves with the first event from now on that satisfies the predicate. */
function eventWhere<T>(client: Client, event: "lobby" | "game:view", predicate: (value: T) => boolean): Promise<T> {
  return new Promise((resolve) => {
    const listener = (value: T) => {
      if (!predicate(value)) return;
      client.off(event, listener as never);
      resolve(value);
    };
    client.on(event, listener as never);
  });
}

export function lobbyWhere(client: Client, predicate: (lobby: Lobby) => boolean): Promise<Lobby> {
  return eventWhere(client, "lobby", predicate);
}

export function viewWhere(client: Client, predicate: (update: GameUpdate) => boolean): Promise<GameUpdate> {
  return eventWhere(client, "game:view", predicate);
}
