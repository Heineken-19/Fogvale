import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { CommandResult, GameUpdate } from "../shared/protocol";
import { startGame, TestRoomServer, viewWhere, type Client, type Seated } from "./testkit";

const MINUTE = 60_000;
/** Night 1 ends when its 60-second prompt timer runs out; Day 1 starts then. */
const NIGHT = 60_000;
const harness = new TestRoomServer();

beforeEach(() => harness.start());
afterEach(() => harness.stop());

function send(client: Client, event: "day:end" | "day:extend"): Promise<CommandResult>;
function send(client: Client, event: "day:nominate", req: { nomineeId: string }): Promise<CommandResult>;
function send(client: Client, event: "day:vote", req: { inFavour: boolean }): Promise<CommandResult>;
function send(client: Client, event: string, req?: object): Promise<CommandResult> {
  return new Promise((resolve) =>
    req ? (client.emit as Function)(event, req, resolve) : (client.emit as Function)(event, resolve),
  );
}

/** A started 5-player game in its first Day (Night 1 timed out), with everyone's latest update. */
async function firstDay(): Promise<{ seated: Seated[]; host: Client; latest: GameUpdate[] }> {
  const { seated } = await harness.fullRoom(5);
  const latest: GameUpdate[] = [];
  seated.forEach((s, i) => s.client.on("game:view", (update) => (latest[i] = update)));
  const allInNight = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
  await startGame(seated[0]!.client);
  await allInNight;
  const allInDay = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "day")));
  harness.clock.advance(NIGHT);
  await allInDay;
  return { seated, host: seated[0]!.client, latest };
}

describe("Room Server: the Day", () => {
  test("after the game starts, everyone is in Day 1 with a visible 8-minute Day timer", async () => {
    const { latest } = await firstDay();

    for (const update of latest) {
      expect(update.phase).toMatchObject({ kind: "day", number: 1 });
      expect(update.countdowns).toEqual({ dayEndsAt: NIGHT + 8 * MINUTE });
    }
  });

  test("a Nomination opens a 10-second vote, and everyone sees the votes when it closes", async () => {
    const { seated } = await firstDay();
    const [p1, p2, p3] = seated as [Seated, Seated, Seated];
    const voteOpen = viewWhere(p3.client, (u) => u.phase.kind === "day" && !!u.phase.openVote);

    expect(await send(p1.client, "day:nominate", { nomineeId: p2.playerId })).toEqual({ ok: true });
    // The Day timer stays visible during the vote.
    expect((await voteOpen).countdowns).toEqual({ dayEndsAt: NIGHT + 8 * MINUTE, voteEndsAt: NIGHT + 10_000 });
    expect(await send(p3.client, "day:vote", { inFavour: true })).toEqual({ ok: true });

    const revealed = viewWhere(p1.client, (u) => u.phase.kind === "day" && u.phase.nominations[0]?.votesFor !== undefined);
    harness.clock.advance(10_000);

    expect((await revealed).phase).toMatchObject({
      nominations: [{ nominatorId: p1.playerId, nomineeId: p2.playerId, votesFor: [p3.playerId] }],
    });
  });

  test("a command the rules refuse is answered with the reason", async () => {
    const { seated } = await firstDay();
    const [p1, p2, p3] = seated as [Seated, Seated, Seated];
    await send(p1.client, "day:nominate", { nomineeId: p2.playerId });

    expect(await send(p3.client, "day:nominate", { nomineeId: p1.playerId })).toEqual({ ok: false, reason: "vote-open" });
  });

  test("when the Day timer runs out, the Day ends with its Execution and the next Day begins", async () => {
    const { seated } = await firstDay();
    const [p1, p2] = seated as [Seated, Seated];
    await send(p1.client, "day:nominate", { nomineeId: p2.playerId });
    await Promise.all(seated.map((s) => send(s.client, "day:vote", { inFavour: true })));
    const nextDay = viewWhere(p1.client, (u) => u.phase.kind !== "day" || u.phase.number === 2);

    harness.clock.advance(8 * MINUTE);

    const update = await nextDay;
    expect(update.players.find((p) => p.id === p2.playerId)?.alive).toBe(false);
  });

  test("only the Host can end or extend the Day", async () => {
    const { seated } = await firstDay();

    expect(await send(seated[1]!.client, "day:end")).toEqual({ ok: false, reason: "not-host" });
    expect(await send(seated[1]!.client, "day:extend")).toEqual({ ok: false, reason: "not-host" });
  });

  test("the Host can extend the Day by two minutes", async () => {
    const { host, seated } = await firstDay();
    const extended = viewWhere(seated[2]!.client, (u) => u.countdowns.dayEndsAt === NIGHT + 10 * MINUTE);

    expect(await send(host, "day:extend")).toEqual({ ok: true });

    expect((await extended).countdowns).toEqual({ dayEndsAt: NIGHT + 10 * MINUTE });
  });

  test("the Host can end the Day early; an open vote is closed first", async () => {
    const { host, seated } = await firstDay();
    const [, p2, p3] = seated as [Seated, Seated, Seated];
    await send(p2.client, "day:nominate", { nomineeId: p3.playerId });
    const nextDay = viewWhere(p2.client, (u) => u.phase.kind === "day" && u.phase.number === 2);

    expect(await send(host, "day:end")).toEqual({ ok: true });
    harness.clock.advance(NIGHT); // Night 2's prompts time out

    expect((await nextDay).countdowns).toEqual({ dayEndsAt: 2 * NIGHT + 8 * MINUTE });
  });

  test("when a side wins, everyone sees the winner and no timer remains", async () => {
    const { seated, latest } = await firstDay();
    // 5 players: whoever is executed, the game is decided only if it is the Fog or a Woodfolk.
    // Execute players one Day at a time until the game ends.
    for (let day = 1; latest[0]!.phase.kind !== "ended"; day++) {
      const living = latest[0]!.players.filter((p) => p.alive);
      const nominator = seated.find((s) => s.playerId === living[0]!.id)!;
      const nomineeId = living[1]!.id;
      await send(nominator.client, "day:nominate", { nomineeId });
      await Promise.all(seated.map((s) => send(s.client, "day:vote", { inFavour: true })));
      const changed = Promise.all(
        seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "ended" || u.phase.number === day + 1)),
      );
      // The Host runs the room even as a Ghost.
      expect(await send(seated[0]!.client, "day:end")).toEqual({ ok: true });
      harness.clock.advance(NIGHT); // nobody acts at Night
      await changed;
    }

    for (const update of latest) {
      expect(update.phase).toMatchObject({ kind: "ended" });
      expect(update.countdowns).toEqual({});
    }
  });
});
