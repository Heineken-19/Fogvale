import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { CommandResult, GameUpdate } from "../shared/protocol";
import { choicePrompt } from "../engine/testing";
import { startGame, TestRoomServer, viewWhere, type Client, type Seated } from "./testkit";

const NIGHT = 60_000;
const MINUTE = 60_000;
const harness = new TestRoomServer();

beforeEach(() => harness.start());
afterEach(() => harness.stop());

function act(client: Client, targetId: string): Promise<CommandResult> {
  return new Promise((resolve) => client.emit("night:act", { targetId }, resolve));
}

function pass(client: Client): Promise<CommandResult> {
  return new Promise((resolve) => client.emit("night:act", { targetId: null }, resolve));
}

/** A started 7-player game in Night 1, with everyone's latest update. */
async function firstNight(): Promise<{ seated: Seated[]; latest: GameUpdate[] }> {
  const { seated } = await harness.fullRoom(7);
  const latest: GameUpdate[] = [];
  seated.forEach((s, i) => s.client.on("game:view", (update) => (latest[i] = update)));
  const allInNight = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
  await startGame(seated[0]!.client);
  await allInNight;
  return { seated, latest };
}

const withRole = (seated: Seated[], latest: GameUpdate[], role: string) => {
  const i = latest.findIndex((u) => u.me.role === role);
  return { seat: seated[i]!, update: latest[i]! };
};

describe("Room Server: the Night", () => {
  test("the game opens with Night 1 and a 60-second countdown; only players with a Night prompt see one", async () => {
    const { latest } = await firstNight();

    for (const update of latest) {
      expect(update.phase).toEqual({ kind: "night", number: 1 });
      expect(update.countdowns).toEqual({ nightEndsAt: NIGHT });
    }
    // 7 players always deal a Tracker and a Herbalist; the Fogweaver, if dealt, also acts from Night 1.
    const prompted = latest.filter((u) => u.prompt).map((u) => u.me.role);
    expect(prompted).toEqual(expect.arrayContaining(["tracker", "herbalist"]));
    expect(prompted.every((role) => ["tracker", "herbalist", "fogweaver"].includes(role))).toBe(true);
  });

  test("once every prompt is answered the Day begins, and the Tracker privately sees what they learned", async () => {
    const { seated, latest } = await firstNight();
    const tracker = withRole(seated, latest, "tracker");
    const target = choicePrompt(tracker.update.prompt).choices[0]!;
    const dawn = viewWhere(tracker.seat.client, (u) => u.phase.kind === "day");
    const others = latest.flatMap((u, i) => (u.prompt && u !== tracker.update ? [{ seat: seated[i]!, update: u }] : []));
    for (const other of others) await act(other.seat.client, choicePrompt(other.update.prompt).choices.find((id) => id !== tracker.seat.playerId)!);

    expect(await act(tracker.seat.client, target)).toEqual({ ok: true });

    const day = await dawn;
    expect(day.nightInfo).toEqual([{ night: 1, role: "tracker", targetId: target, side: expect.any(String) }]);
    expect(day.countdowns).toEqual({ dayEndsAt: 8 * MINUTE });
  });

  test("the Herbalist may pass their once-per-game prompt; nobody else may pass", async () => {
    const { seated, latest } = await firstNight();
    const herbalist = withRole(seated, latest, "herbalist");
    const tracker = withRole(seated, latest, "tracker");

    expect(await pass(tracker.seat.client)).toEqual({ ok: false, reason: "invalid-target" });
    expect(await pass(herbalist.seat.client)).toEqual({ ok: true });
  });

  test("a player without a Night prompt cannot act", async () => {
    const { seated, latest } = await firstNight();
    const someone = latest.findIndex((u) => !u.prompt);

    expect(await act(seated[someone]!.client, seated[0]!.playerId)).toEqual({ ok: false, reason: "no-prompt" });
  });

  test("when the Night prompt timer runs out, unanswered prompts are skipped and the Day begins", async () => {
    const { seated } = await firstNight();
    const dawn = viewWhere(seated[0]!.client, (u) => u.phase.kind === "day");

    harness.clock.advance(NIGHT);

    expect((await dawn).phase).toMatchObject({ kind: "day", number: 1, dawn: { deaths: [] } });
  });

  test("on Night 2 the Fog's attack is announced at dawn", async () => {
    const { seated, latest } = await firstNight();
    harness.clock.advance(NIGHT);
    await Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "day")));
    const nightTwo = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "night")));
    await new Promise<CommandResult>((resolve) => seated[0]!.client.emit("day:end", resolve));
    await nightTwo;
    const fog = withRole(seated, latest, "fog");
    const victim = withRole(seated, latest, "woodcutter").seat.playerId;
    await act(fog.seat.client, victim);
    const dawn = viewWhere(seated[0]!.client, (u) => u.phase.kind === "day");

    harness.clock.advance(NIGHT);

    expect((await dawn).phase).toMatchObject({ kind: "day", number: 2, dawn: { deaths: [victim] } });
  });
});
