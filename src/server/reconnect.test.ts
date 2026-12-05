import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { CommandResult, GameUpdate, Lobby, RemoveResult } from "../shared/protocol";
import { choicePrompt } from "../engine/testing";
import { EMPTY_ROOM_MS, HOST_HANDOVER_MS } from "./roomServer";
import { joinRoom, lobbyWhere, rejoinRoom, startGame, TestRoomServer, viewWhere, type Client, type Seated } from "./testkit";

const harness = new TestRoomServer();

beforeEach(() => harness.start());
afterEach(() => harness.stop());

const connected = (lobby: Lobby) => lobby.players.map((p) => [p.name, p.connected]);
const namesAndHost = (lobby: Lobby) => lobby.players.map((p) => [p.name, p.isHost]);
const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

describe("Room Server: disconnecting and rejoining in the lobby", () => {
  test("a player who disconnects keeps their seat, and everyone sees them marked disconnected", async () => {
    const { seated } = await harness.fullRoom(3);
    const hostSees = lobbyWhere(seated[0]!.client, (l) => l.players.some((p) => !p.connected));

    seated[1]!.client.disconnect();

    expect(connected(await hostSees)).toEqual([["Player 1", true], ["Player 2", false], ["Player 3", true]]);
  });

  test("rejoining with the player token takes back the same seat, shown connected again", async () => {
    const { roomCode, seated } = await harness.fullRoom(3);
    seated[1]!.client.disconnect();
    await settle();
    const again = await harness.connect();
    const hostSees = lobbyWhere(seated[0]!.client, (l) => l.players.every((p) => p.connected));

    const result = await rejoinRoom(again, roomCode, seated[1]!.playerToken);

    expect(result).toMatchObject({ ok: true, roomCode, playerId: seated[1]!.playerId, playerToken: seated[1]!.playerToken });
    expect(connected(await hostSees)).toEqual([["Player 1", true], ["Player 2", true], ["Player 3", true]]);
  });

  test("a token that is not a seat in this room is rejected, and no seat is taken over", async () => {
    const { roomCode, seated } = await harness.fullRoom(3);
    const other = await harness.fullRoom(1);
    seated[1]!.client.disconnect();
    await settle();
    const thief = await harness.connect();

    expect(await rejoinRoom(thief, roomCode, "not-a-token")).toEqual({ ok: false, error: "unknown-player" });
    expect(await rejoinRoom(thief, roomCode, other.seated[0]!.playerToken)).toEqual({ ok: false, error: "unknown-player" });
    expect(await rejoinRoom(thief, "ZZZZZ", seated[1]!.playerToken)).toEqual({ ok: false, error: "room-not-found" });
  });

  test("the name of a disconnected player stays taken", async () => {
    const { roomCode, seated } = await harness.fullRoom(2);
    seated[1]!.client.disconnect();
    await settle();
    const impostor = await harness.connect();

    expect(await joinRoom(impostor, roomCode, "Player 2")).toEqual({ ok: false, error: "name-taken" });
  });

  test("rejoining from a second tab moves the seat there; the old tab is disconnected", async () => {
    const { roomCode, seated } = await harness.fullRoom(2);
    const oldTab = seated[1]!.client;
    const oldTabClosed = new Promise((resolve) => oldTab.on("disconnect", resolve));
    const newTab = await harness.connect();

    expect(await rejoinRoom(newTab, roomCode, seated[1]!.playerToken)).toMatchObject({ ok: true });

    await oldTabClosed;
    await settle();
    // The old tab closing does not mark the seat disconnected: the next lobby still shows it connected.
    const hostSees = lobbyWhere(seated[0]!.client, (l) => l.players.length === 3);
    await joinRoom(await harness.connect(), roomCode, "Player 3");
    expect(connected(await hostSees)).toEqual([["Player 1", true], ["Player 2", true], ["Player 3", true]]);
  });
});

test("a connection that takes a seat in another room leaves its old seat disconnected", async () => {
  const first = await harness.fullRoom(2);
  const second = await harness.fullRoom(1);
  const firstHostSees = lobbyWhere(first.seated[0]!.client, (l) => !l.players[1]!.connected);

  await joinRoom(first.seated[1]!.client, second.roomCode, "Wanderer");

  expect(connected(await firstHostSees)).toEqual([["Player 1", true], ["Player 2", false]]);
});

describe("Room Server: the Host while disconnected", () => {
  test("a disconnected Host stays Host for a grace period, then the earliest connected player takes over", async () => {
    const { seated } = await harness.fullRoom(3);
    seated[0]!.client.disconnect();
    await settle();
    seated[1]!.client.disconnect();
    await settle();
    const p3Sees = lobbyWhere(seated[2]!.client, (l) => !l.players[0]!.isHost);

    harness.clock.advance(HOST_HANDOVER_MS - 1);
    await settle();
    harness.clock.advance(1);

    expect(namesAndHost(await p3Sees)).toEqual([["Player 1", false], ["Player 2", false], ["Player 3", true]]);
  });

  test("a Host who rejoins within the grace period stays Host", async () => {
    const { roomCode, seated } = await harness.fullRoom(2);
    seated[0]!.client.disconnect();
    await settle();
    await rejoinRoom(await harness.connect(), roomCode, seated[0]!.playerToken);

    harness.clock.advance(HOST_HANDOVER_MS);
    const p2Sees = lobbyWhere(seated[1]!.client, (l) => l.players.length === 3);
    await joinRoom(await harness.connect(), roomCode, "Player 3");

    expect(namesAndHost(await p2Sees)).toEqual([["Player 1", true], ["Player 2", false], ["Player 3", false]]);
  });

  test("a room nobody is connected to is deleted once it has been empty long enough", async () => {
    const { roomCode, seated } = await harness.fullRoom(2);
    seated.forEach((s) => s.client.disconnect());
    await settle();
    const late = await harness.connect();

    harness.clock.advance(EMPTY_ROOM_MS - 1);
    expect(await rejoinRoom(late, roomCode, seated[0]!.playerToken)).toMatchObject({ ok: true });
    late.disconnect();
    await settle();
    harness.clock.advance(EMPTY_ROOM_MS);

    expect(await rejoinRoom(await harness.connect(), roomCode, seated[1]!.playerToken)).toEqual({
      ok: false,
      error: "room-not-found",
    });
  });
});

function remove(client: Client, playerId: string): Promise<RemoveResult> {
  return new Promise((resolve) => client.emit("lobby:remove", { playerId }, resolve));
}

describe("Room Server: the Host removing a player from the lobby", () => {
  test("the removed player is told so, loses their seat, and leaves everyone's lobby", async () => {
    const { roomCode, seated } = await harness.fullRoom(3);
    const toldRemoved = new Promise((resolve) => seated[1]!.client.on("removed", () => resolve(true)));
    const hostSees = lobbyWhere(seated[0]!.client, (l) => l.players.length === 2);

    expect(await remove(seated[0]!.client, seated[1]!.playerId)).toEqual({ ok: true });

    expect(await toldRemoved).toBe(true);
    expect(namesAndHost(await hostSees)).toEqual([["Player 1", true], ["Player 3", false]]);
    expect(await rejoinRoom(await harness.connect(), roomCode, seated[1]!.playerToken)).toEqual({
      ok: false,
      error: "unknown-player",
    });
  });

  test("a disconnected player can be removed too, freeing their name", async () => {
    const { roomCode, seated } = await harness.fullRoom(2);
    seated[1]!.client.disconnect();
    await settle();

    expect(await remove(seated[0]!.client, seated[1]!.playerId)).toEqual({ ok: true });
    expect(await joinRoom(await harness.connect(), roomCode, "Player 2")).toMatchObject({ ok: true });
  });

  test("only the Host can remove, never themselves, and not once the game has started", async () => {
    const { seated } = await harness.fullRoom(5);

    expect(await remove(seated[1]!.client, seated[2]!.playerId)).toEqual({ ok: false, error: "not-host" });
    expect(await remove(seated[0]!.client, seated[0]!.playerId)).toEqual({ ok: false, error: "unknown-player" });
    await startGame(seated[0]!.client);
    expect(await remove(seated[0]!.client, seated[2]!.playerId)).toEqual({ ok: false, error: "game-started" });
  });
});

const NIGHT = 60_000;

function act(client: Client, targetId: string): Promise<CommandResult> {
  return new Promise((resolve) => client.emit("night:act", { targetId }, resolve));
}

/** A started 7-player game in Night 1, with everyone's latest update. */
async function firstNight(): Promise<{ seated: Seated[]; latest: GameUpdate[]; roomCode: string }> {
  const { roomCode, seated } = await harness.fullRoom(7);
  const latest: GameUpdate[] = [];
  seated.forEach((s, i) => s.client.on("game:view", (update) => (latest[i] = update)));
  const allInNight = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
  await startGame(seated[0]!.client);
  await allInNight;
  return { roomCode, seated, latest };
}

/** Connects a new client and takes back `seat` with its token; resolves with the view it is sent. */
async function rejoinGame(roomCode: string, seat: Seated): Promise<{ client: Client; view: GameUpdate }> {
  const client = await harness.connect();
  const view = viewWhere(client, () => true);
  const result = await rejoinRoom(client, roomCode, seat.playerToken);
  if (!result.ok) throw new Error(result.error);
  return { client, view: await view };
}

describe("Room Server: disconnecting and rejoining during a game", () => {
  test("mid-Night: the game does not wait, and a rejoining player gets their prompt back and can still answer", async () => {
    const { roomCode, seated, latest } = await firstNight();
    const i = latest.findIndex((u) => u.me.role === "tracker");
    const before = latest[i]!;
    const watcher = seated[i === 0 ? 1 : 0]!.client;
    const watcherSeesGone = lobbyWhere(watcher, (l) => l.inGame && l.players.some((p) => !p.connected));
    seated[i]!.client.disconnect();
    expect(connected(await watcherSeesGone).filter(([, on]) => !on)).toEqual([[seated[i]!.name, false]]);

    const back = await rejoinGame(roomCode, seated[i]!);

    expect(back.view).toEqual(before);
    expect(await act(back.client, choicePrompt(before.prompt).choices[0]!)).toEqual({ ok: true });
  });

  test("mid-Night: while the player is away the Night timer still ends the Night", async () => {
    const { seated } = await firstNight();
    seated[3]!.client.disconnect();
    await settle();
    const dawn = viewWhere(seated[0]!.client, (u) => u.phase.kind === "day");

    harness.clock.advance(NIGHT);

    expect((await dawn).phase).toMatchObject({ kind: "day", number: 1 });
  });

  test("mid-Day: a player who rejoins sees the Day and their earlier Night results", async () => {
    const { roomCode, seated, latest } = await firstNight();
    const i = latest.findIndex((u) => u.me.role === "tracker");
    const target = choicePrompt(latest[i]!.prompt).choices[0]!;
    await act(seated[i]!.client, target);
    const dawn = viewWhere(seated[i]!.client, (u) => u.phase.kind === "day");
    harness.clock.advance(NIGHT);
    const day = await dawn;
    expect(day.nightInfo).toHaveLength(1);
    seated[i]!.client.disconnect();
    await settle();

    const back = await rejoinGame(roomCode, seated[i]!);

    expect(back.view).toEqual(day);
    expect(back.view.nightInfo).toEqual([{ night: 1, role: "tracker", targetId: target, side: expect.any(String) }]);
  });

  test("mid-Day: the Day timer ends the Day while a player is away, and they rejoin into the Night", async () => {
    const { roomCode, seated } = await firstNight();
    harness.clock.advance(NIGHT);
    await settle();
    seated[2]!.client.disconnect();
    await settle();
    const nightTwo = viewWhere(seated[0]!.client, (u) => u.phase.kind === "night" && u.phase.number === 2);

    harness.clock.advance(8 * 60_000);
    await nightTwo;

    const back = await rejoinGame(roomCode, seated[2]!);
    expect(back.view.phase).toMatchObject({ kind: "night", number: 2 });
    expect(back.view.me.id).toBe(seated[2]!.playerId);
  });
});
