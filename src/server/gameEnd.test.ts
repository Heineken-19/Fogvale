import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { CommandResult, GameUpdate, NewGameResult } from "../shared/protocol";
import { lobbyWhere, startGame, TestRoomServer, viewWhere, type Client, type Seated } from "./testkit";

/** A Night ends when its 60-second prompt timer runs out. */
const NIGHT = 60_000;
const harness = new TestRoomServer();

beforeEach(() => harness.start());
afterEach(() => harness.stop());

const send = (client: Client, event: string, req?: object): Promise<CommandResult> =>
  new Promise((resolve) => (req ? (client.emit as Function)(event, req, resolve) : (client.emit as Function)(event, resolve)));

const newGame = (client: Client): Promise<NewGameResult> => new Promise((resolve) => client.emit("game:new", resolve));

/** Starts a 5-player game and executes the Fog (and any successor) Day after Day until Good wins. */
async function playToTheEnd(): Promise<{ seated: Seated[]; latest: GameUpdate[] }> {
  const { seated } = await harness.fullRoom(5);
  const latest: GameUpdate[] = [];
  seated.forEach((s, i) => s.client.on("game:view", (update) => (latest[i] = update)));
  const allInNight = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
  await startGame(seated[0]!.client);
  await allInNight;
  const over = () => latest[0]!.phase.kind === "ended";
  for (;;) {
    const nextPhase = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind !== "night")));
    harness.clock.advance(NIGHT);
    await nextPhase;
    if (over()) return { seated, latest };
    const living = seated.filter((s) => latest[0]!.players.find((p) => p.id === s.playerId)!.alive);
    const fog = living.find((s) => latest[seated.indexOf(s)]!.me.category === "fog")!;
    const nominator = living.find((s) => s !== fog)!;
    expect(await send(nominator.client, "day:nominate", { nomineeId: fog.playerId })).toEqual({ ok: true });
    for (const s of seated) await send(s.client, "day:vote", { inFavour: true });
    const after = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind !== "day")));
    expect(await send(seated[0]!.client, "day:end")).toEqual({ ok: true });
    await after;
    if (over()) return { seated, latest };
  }
}

describe("Room Server: game end and a new game", () => {
  test("when a side wins, every player sees the winner and the same full reveal", async () => {
    const { latest } = await playToTheEnd();

    for (const update of latest) {
      expect(update.phase).toMatchObject({ kind: "ended", winner: "good" });
      expect(update.reveal?.players).toHaveLength(5);
      expect(update.reveal).toEqual(latest[0]!.reveal);
    }
  });

  test("only the Host may start a new game, and only once the game is over", async () => {
    const { seated } = await harness.fullRoom(5);
    expect(await newGame(seated[0]!.client)).toEqual({ ok: false, error: "no-game" });
    await startGame(seated[0]!.client);
    expect(await newGame(seated[0]!.client)).toEqual({ ok: false, error: "game-running" });
    expect(await newGame(seated[1]!.client)).toEqual({ ok: false, error: "not-host" });
  });

  test("a new game returns everyone to the lobby, and the next game starts fresh", async () => {
    const { seated } = await playToTheEnd();
    const inLobby = Promise.all(seated.map((s) => lobbyWhere(s.client, (l) => !l.inGame)));
    const views: GameUpdate[] = [];
    seated.forEach((s) => s.client.on("game:view", (u) => views.push(u)));

    expect(await newGame(seated[1]!.client)).toEqual({ ok: false, error: "not-host" });
    expect(await newGame(seated[0]!.client)).toEqual({ ok: true });
    const lobbies = await inLobby;

    for (const lobby of lobbies) expect(lobby.players.map((p) => p.name)).toEqual(seated.map((s) => s.name));
    expect(views).toEqual([]);

    const allInNight = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
    expect(await startGame(seated[0]!.client)).toEqual({ ok: true });
    for (const update of await allInNight) {
      expect(update.phase).toEqual({ kind: "night", number: 1 });
      expect(update.players.every((p) => p.alive)).toBe(true);
      expect(update.reveal).toBeUndefined();
      expect(update.nightInfo).toEqual([]);
    }
  });
});
