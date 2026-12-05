import { afterEach, describe, expect, test } from "vitest";
import type { PendingDecision } from "../engine/game";
import type { GameUpdate } from "../shared/protocol";
import type { Storyteller } from "./storyteller";
import { startGame, TestRoomServer, viewWhere } from "./testkit";

const NIGHT = 60_000;
const STORYTELLER = 15_000;
const harness = new TestRoomServer();

afterEach(() => harness.stop());

/** Starts a 6-player game (always one Stranger, so it opens with a Stranger-sides decision). */
async function startWith(storyteller: Storyteller): Promise<GameUpdate> {
  await harness.start({ storyteller });
  const { seated } = await harness.fullRoom(6);
  const night = viewWhere(seated[0]!.client, (u) => u.countdowns.nightEndsAt !== undefined);
  await startGame(seated[0]!.client);
  return night;
}

describe("Room Server: Storyteller decisions", () => {
  test("the Storyteller is asked the open decision, and the Night begins once its pick is applied", async () => {
    const asked: PendingDecision[] = [];
    const storyteller: Storyteller = {
      decide: async (decision) => {
        asked.push(decision);
        return decision.options.at(-1)!.id;
      },
    };

    const night = await startWith(storyteller);

    expect(asked.map((d) => d.kind)).toEqual(["stranger-sides"]);
    expect(night.phase).toEqual({ kind: "night", number: 1 });
    expect(night.countdowns).toEqual({ nightEndsAt: NIGHT });
  });

  test("no Night timer runs while the Storyteller is deciding; a Storyteller that times out gets the default", async () => {
    await harness.start({ storyteller: { decide: () => new Promise<string>(() => {}) } });
    const { seated } = await harness.fullRoom(6);
    const waiting = viewWhere(seated[0]!.client, () => true);
    await startGame(seated[0]!.client);
    expect((await waiting).countdowns).toEqual({});
    const night = viewWhere(seated[0]!.client, (u) => u.countdowns.nightEndsAt !== undefined);

    harness.clock.advance(STORYTELLER);

    expect((await night).countdowns).toEqual({ nightEndsAt: STORYTELLER + NIGHT });
  });

  test("if the Storyteller errors, the decision's default is applied and the game goes on", async () => {
    const night = await startWith({ decide: () => Promise.reject(new Error("LM Studio is down")) });

    expect(night.countdowns).toEqual({ nightEndsAt: NIGHT });
  });

  test("a Foggy player's answer is decided before the Dawn, and nobody sees that the Storyteller was deciding", async () => {
    const kinds: string[] = [];
    const storyteller: Storyteller = {
      decide: async (decision) => {
        kinds.push(decision.kind);
        if (decision.kind === "foggy-info") throw new Error("LM Studio is down");
        return decision.options.at(-1)!.id; // the last Stranger is Evil, so Foggy
      },
    };
    await harness.start({ storyteller });
    const { seated } = await harness.fullRoom(6);
    const updates: GameUpdate[][] = seated.map(() => []);
    seated.forEach((s, i) => s.client.on("game:view", (u) => updates[i]!.push(u)));
    const nights = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.countdowns.nightEndsAt !== undefined)));
    await startGame(seated[0]!.client);
    const night = await nights;
    const dawn = Promise.all(seated.map((s) => viewWhere(s.client, (u) => u.phase.kind === "day")));

    // Every prompt is answered, so a Foggy Wanderer acts; a Foggy Hermit learns something anyway.
    for (const [i, view] of night.entries()) {
      if (view.prompt) await new Promise((r) => seated[i]!.client.emit("night:act", { targetId: view.prompt!.choices[0]! }, r));
    }
    harness.clock.advance(NIGHT);
    await dawn;

    expect(kinds).toEqual(["stranger-sides", "foggy-info"]);
    for (const own of updates) {
      const afterNightBegan = own.slice(own.findIndex((u) => u.countdowns.nightEndsAt !== undefined));
      const between = afterNightBegan.filter((u) => u.phase.kind === "night");
      expect(between.every((u) => u.countdowns.nightEndsAt !== undefined)).toBe(true);
    }
  });

  test("a pick that is not one of the listed options is replaced by the default", async () => {
    const night = await startWith({ decide: async () => "make everyone evil" });

    expect(night.countdowns).toEqual({ nightEndsAt: NIGHT });
  });
});
