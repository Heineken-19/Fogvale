import { afterEach, describe, expect, test } from "vitest";
import type { PendingDecision } from "../engine/game";
import type { GameUpdate } from "../shared/protocol";
import { choicePrompt } from "../engine/testing";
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

    // Setup decisions: the Stranger's side, and a Guise if a Masked player was dealt.
    expect(asked[0]?.kind).toBe("stranger-sides");
    expect(asked.every((d) => d.kind === "stranger-sides" || d.kind === "guise")).toBe(true);
    expect(night.phase).toEqual({ kind: "night", number: 1 });
    expect(night.countdowns).toEqual({ nightEndsAt: NIGHT });
  });

  test("nobody sees the game until the Storyteller's setup decisions are made; a Storyteller that times out gets the default", async () => {
    await harness.start({ storyteller: { decide: () => new Promise<string>(() => {}) } });
    const { seated } = await harness.fullRoom(6);
    const received: GameUpdate[] = [];
    seated[0]!.client.on("game:view", (u) => received.push(u));
    await startGame(seated[0]!.client);
    await new Promise((r) => setTimeout(r, 50));
    // Nothing is sent while the Storyteller decides, so nobody can tell that a decision is open.
    expect(received).toEqual([]);
    let nightBegan = false;
    const night = viewWhere(seated[0]!.client, (u) => u.countdowns.nightEndsAt !== undefined).then((u) => ((nightBegan = true), u));

    // Each setup decision (the Stranger's side, perhaps a Guise) times out in turn.
    for (let i = 0; i < 2 && !nightBegan; i++) {
      harness.clock.advance(STORYTELLER);
      await new Promise((r) => setTimeout(r, 50));
    }

    expect((await night).countdowns).toEqual({ nightEndsAt: harness.clock.now() + NIGHT });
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
      if (view.prompt) await new Promise((r) => seated[i]!.client.emit("night:act", { targetId: choicePrompt(view.prompt).choices[0]! }, r));
    }
    harness.clock.advance(NIGHT);
    await dawn;

    expect(kinds[0]).toBe("stranger-sides");
    expect(kinds).toContain("foggy-info");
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
