import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  JoinResult,
  Lobby,
  ServerToClientEvents,
} from "../shared/protocol";
import { startRoomServer, type RoomServer } from "./roomServer";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;

let server: RoomServer;
let clients: Client[] = [];

beforeEach(async () => {
  server = await startRoomServer({ port: 0, publicUrl: "https://kodfalva.test" });
});

afterEach(async () => {
  clients.forEach((c) => c.disconnect());
  clients = [];
  await server.close();
});

async function connect(): Promise<Client> {
  const client: Client = io(server.url, { transports: ["websocket"], forceNew: true });
  clients.push(client);
  await new Promise<void>((resolve) => client.on("connect", () => resolve()));
  return client;
}

function createRoom(client: Client, name: string): Promise<JoinResult> {
  return new Promise((resolve) => client.emit("room:create", { name }, resolve));
}

function joinRoom(client: Client, roomCode: string, name: string): Promise<JoinResult> {
  return new Promise((resolve) => client.emit("room:join", { roomCode, name }, resolve));
}

async function hostRoom(name: string): Promise<{ client: Client; roomCode: string }> {
  const client = await connect();
  const result = await createRoom(client, name);
  if (!result.ok) throw new Error(`could not create room: ${result.error}`);
  return { client, roomCode: result.roomCode };
}

/** Resolves with the first lobby update from now on that satisfies the predicate. */
function lobbyWhere(client: Client, predicate: (lobby: Lobby) => boolean): Promise<Lobby> {
  return new Promise((resolve) => {
    const listener = (lobby: Lobby) => {
      if (!predicate(lobby)) return;
      client.off("lobby", listener);
      resolve(lobby);
    };
    client.on("lobby", listener);
  });
}

const playerNames = (lobby: Lobby) => lobby.players.map((p) => p.name);
const namesAndHost = (lobby: Lobby) => lobby.players.map((p) => [p.name, p.isHost]);

describe("Room Server", () => {
  test("creating a room gives a short room code, an invite link, and makes the creator the Host", async () => {
    const anna = await connect();
    const lobby = lobbyWhere(anna, () => true);

    const result = await createRoom(anna, "Anna");

    if (!result.ok) throw new Error(`expected success, got ${result.error}`);
    expect(result.roomCode).toMatch(/^[A-Z0-9]{4,6}$/);
    expect(result.inviteLink).toBe(`https://kodfalva.test/?room=${result.roomCode}`);
    expect(await lobby).toEqual({
      roomCode: result.roomCode,
      players: [{ id: result.playerId, name: "Anna", isHost: true }],
    });
  });

  test("a friend who joins with the room code appears in everyone's lobby", async () => {
    const host = await hostRoom("Anna");
    const bence = await connect();
    const hostSees = lobbyWhere(host.client, (l) => l.players.length === 2);
    const benceSees = lobbyWhere(bence, (l) => l.players.length === 2);

    const result = await joinRoom(bence, host.roomCode, "Bence");

    expect(result.ok).toBe(true);
    expect(namesAndHost(await hostSees)).toEqual([["Anna", true], ["Bence", false]]);
    expect(namesAndHost(await benceSees)).toEqual([["Anna", true], ["Bence", false]]);
  });

  test("every player gets their own private player token, never shown in the lobby", async () => {
    const anna = await connect();
    const created = await createRoom(anna, "Anna");
    if (!created.ok) throw new Error(created.error);
    const bence = await connect();
    const joined = await joinRoom(bence, created.roomCode, "Bence");
    if (!joined.ok) throw new Error(joined.error);

    expect(created.playerToken).toMatch(/^[0-9a-f-]{36}$/);
    expect(joined.playerToken).toMatch(/^[0-9a-f-]{36}$/);
    expect(joined.playerToken).not.toBe(created.playerToken);
  });

  test("a name longer than 24 characters is rejected", async () => {
    const host = await hostRoom("Anna");
    const verbose = await connect();

    const result = await joinRoom(verbose, host.roomCode, "Bartholomew Montgomery III.");

    expect(result).toEqual({ ok: false, error: "invalid-name" });
  });

  test("a name already taken in the room is rejected, ignoring case and surrounding spaces", async () => {
    const host = await hostRoom("Anna");
    const impostor = await connect();

    const result = await joinRoom(impostor, host.roomCode, "  anna ");

    expect(result).toEqual({ ok: false, error: "name-taken" });
  });

  test("joining a room code that does not exist is rejected", async () => {
    const lost = await connect();

    const result = await joinRoom(lost, "ZZZZZ", "Bence");

    expect(result).toEqual({ ok: false, error: "room-not-found" });
  });

  test("a room code typed in lower case with spaces still finds the room", async () => {
    const host = await hostRoom("Anna");
    const bence = await connect();

    const result = await joinRoom(bence, ` ${host.roomCode.toLowerCase()} `, "Bence");

    expect(result.ok).toBe(true);
  });

  test("a player who leaves disappears from everyone's lobby", async () => {
    const host = await hostRoom("Anna");
    const bence = await connect();
    await joinRoom(bence, host.roomCode, "Bence");
    const hostSees = lobbyWhere(host.client, (l) => !playerNames(l).includes("Bence"));

    bence.disconnect();

    expect(playerNames(await hostSees)).toEqual(["Anna"]);
  });

  test("when the Host leaves the lobby, the earliest remaining player becomes Host", async () => {
    const host = await hostRoom("Anna");
    const bence = await connect();
    await joinRoom(bence, host.roomCode, "Bence");
    const cili = await connect();
    await joinRoom(cili, host.roomCode, "Cili");
    const ciliSees = lobbyWhere(cili, (l) => !playerNames(l).includes("Anna"));

    host.client.disconnect();

    expect(namesAndHost(await ciliSees)).toEqual([["Bence", true], ["Cili", false]]);
  });

  test("an empty name is rejected", async () => {
    const host = await hostRoom("Anna");
    const nameless = await connect();

    expect(await joinRoom(nameless, host.roomCode, "   ")).toEqual({ ok: false, error: "invalid-name" });
    expect(await createRoom(nameless, "")).toEqual({ ok: false, error: "invalid-name" });
  });
});
