import { describe, expect, test } from "vitest";
import { apply, chronicle, pendingDecision, playerView, startGame, type Game } from "./game";
import { act, fogOf, idOfRole, idsOf, players, run, seedWith, withDefaults } from "./testing";

/** A game of `count` players dealing the given roles (and no Masked player), its setup decisions still open. */
function dealt(count: number, roles: Parameters<typeof seedWith>[1]): Game {
  return startGame({ players: players(count), seed: seedWith(count, roles, ["masked"]) });
}

const decide = (game: Game, optionId: string) => run(game, { type: "decide", decisionId: pendingDecision(game)!.id, optionId });

describe("Rules Engine: Storyteller decisions", () => {
  test("a game with Strangers opens with the Storyteller deciding their sides: all Good, or exactly one Stranger Evil", () => {
    const game = dealt(9, ["wanderer", "hermit"]);
    const [a, b] = idsOf(game, "stranger");

    expect(pendingDecision(game)).toMatchObject({
      kind: "stranger-sides",
      options: [{ id: "all-good" }, { id: `evil:${a}`, evilStrangerId: a }, { id: `evil:${b}`, evilStrangerId: b }],
      defaultOptionId: "all-good",
    });
  });

  test("a game without Strangers needs no decision to start", () => {
    expect(pendingDecision(dealt(7, []))).toBeUndefined();
  });

  test("while a decision is open the game waits, refusing commands as if the Night had not begun", () => {
    const game = dealt(6, ["wanderer"]);
    const wanderer = idOfRole(game, "wanderer");

    expect(apply(game, { type: "end-night" })).toEqual({ ok: false, reason: "not-night" });
    expect(apply(game, act(wanderer, fogOf(game)))).toEqual({ ok: false, reason: "not-night" });
    expect(apply(game, { type: "nominate", by: wanderer, nomineeId: fogOf(game) })).toEqual({ ok: false, reason: "not-day" });
  });

  test("a decision is resumed only with one of its listed option ids", () => {
    const game = dealt(6, ["wanderer"]);
    const { id } = pendingDecision(game)!;

    expect(apply(game, { type: "decide", decisionId: id, optionId: "evil:p99" })).toEqual({ ok: false, reason: "unknown-option" });
    expect(apply(game, { type: "decide", decisionId: "d9", optionId: "all-good" })).toEqual({ ok: false, reason: "unknown-decision" });
  });

  test("nobody learns a Stranger's side, the Stranger included: every view is the same whichever side is picked", () => {
    const game = dealt(6, ["wanderer"]);
    const stranger = idOfRole(game, "wanderer");

    const allGood = decide(game, "all-good");
    const oneEvil = decide(game, `evil:${stranger}`);

    for (const p of game.players) expect(playerView(oneEvil, p.id)).toEqual(playerView(allGood, p.id));
    expect(chronicle(oneEvil).players.find((p) => p.id === stranger)?.side).toBe("evil");
    expect(chronicle(allGood).players.find((p) => p.id === stranger)?.side).toBe("good");
  });

  test("every decision, its options and its pick are recorded in the Chronicle", () => {
    const game = dealt(6, ["wanderer"]);
    const decision = pendingDecision(game)!;

    const after = decide(game, decision.defaultOptionId);

    expect(chronicle(after).decisions).toEqual([{ decision, pickedOptionId: "all-good" }]);
  });
});

describe("Rules Engine: Foggy information", () => {
  /** Night 1 of a 6-player game whose Stranger is the Wanderer, made Evil by the Storyteller. */
  function evilWanderer() {
    const game = dealt(6, ["wanderer"]);
    const wanderer = idOfRole(game, "wanderer");
    return { night: decide(game, `evil:${wanderer}`), wanderer };
  }

  test("an Evil Stranger is Foggy: their information waits for the Storyteller, who sees the legal answers", () => {
    const { night, wanderer } = evilWanderer();
    const fog = fogOf(night);

    const resolved = run(night, act(wanderer, fog), { type: "end-night" });

    expect(resolved.phase.kind).toBe("night");
    expect(pendingDecision(resolved)).toMatchObject({
      kind: "foggy-info",
      context: { playerId: wanderer, trueOptionId: "fog" },
      options: [{ id: "fog" }, { id: "not-fog" }],
      defaultOptionId: "not-fog",
    });
  });

  test("once the Night has resolved, acting is refused as after any Night: nothing reveals that a decision is open", () => {
    const { night, wanderer } = evilWanderer();
    const resolved = run(night, act(wanderer, fogOf(night)), { type: "end-night" });

    expect(apply(resolved, act(wanderer, fogOf(night)))).toEqual({ ok: false, reason: "not-night" });
    expect(apply(resolved, { type: "end-night" })).toEqual({ ok: false, reason: "not-night" });
  });

  test("a Foggy player's information looks exactly like real information", () => {
    const { night, wanderer } = evilWanderer();
    const fog = fogOf(night);

    const misled = decide(run(night, act(wanderer, fog), { type: "end-night" }), "not-fog");

    expect(misled.phase.kind).toBe("day");
    expect(playerView(misled, wanderer).nightInfo).toEqual([{ night: 1, role: "wanderer", targetId: fog, isFog: false }]);
  });

  test("the Storyteller may also give a Foggy player the true answer", () => {
    const { night, wanderer } = evilWanderer();
    const fog = fogOf(night);

    const day = decide(run(night, act(wanderer, fog), { type: "end-night" }), "fog");

    expect(playerView(day, wanderer).nightInfo).toEqual([{ night: 1, role: "wanderer", targetId: fog, isFog: true }]);
  });

  test("an Evil Stranger stays Foggy on later Nights", () => {
    const { night, wanderer } = evilWanderer();
    const dayOne = withDefaults(run(night, { type: "end-night" }));

    const nightTwo = run(dayOne, { type: "end-day" }, act(wanderer, fogOf(night)), { type: "end-night" });

    expect(pendingDecision(nightTwo)).toMatchObject({ kind: "foggy-info", context: { playerId: wanderer } });
  });

  test("a Good Wanderer truly learns whether the chosen player is the Fog", () => {
    const night = decide(dealt(6, ["wanderer"]), "all-good");
    const wanderer = idOfRole(night, "wanderer");

    const day = run(night, act(wanderer, fogOf(night)), { type: "end-night" });

    expect(playerView(day, wanderer).nightInfo).toEqual([{ night: 1, role: "wanderer", targetId: fogOf(night), isFog: true }]);
  });

  test("the Fogweaver acts first: the player they choose is Foggy that Night, and only that Night", () => {
    const night = dealt(7, ["fogweaver", "tracker"]);
    const fogweaver = idOfRole(night, "fogweaver");
    const tracker = idOfRole(night, "tracker");
    const fog = fogOf(night);

    const resolved = run(night, act(fogweaver, tracker), act(tracker, fog), { type: "end-night" });

    expect(pendingDecision(resolved)).toMatchObject({
      kind: "foggy-info",
      context: { playerId: tracker, trueOptionId: "evil" },
      defaultOptionId: "good",
    });
    const nightTwo = run(withDefaults(resolved), { type: "end-day" });
    const dayTwo = run(nightTwo, act(tracker, fog), { type: "end-night" });
    expect(pendingDecision(dayTwo)).toBeUndefined();
    expect(playerView(dayTwo, tracker).nightInfo).toEqual([
      { night: 1, role: "tracker", targetId: fog, side: "good" },
      { night: 2, role: "tracker", targetId: fog, side: "evil" },
    ]);
  });

  test("on Night 1 the Hermit learns one other player who is not the Fog, and nothing on later Nights", () => {
    const night = decide(dealt(6, ["hermit"]), "all-good");
    const hermit = idOfRole(night, "hermit");

    const dayOne = run(night, { type: "end-night" });
    const dayTwo = run(dayOne, { type: "end-day" }, { type: "end-night" });

    const [learned, ...more] = playerView(dayTwo, hermit).nightInfo;
    expect(more).toEqual([]);
    expect(learned).toMatchObject({ night: 1, role: "hermit" });
    const notFogId = learned?.role === "hermit" ? learned.notFogId : undefined;
    expect([hermit, fogOf(night), undefined]).not.toContain(notFogId);
  });

  test("a Foggy Hermit may be shown the Fog itself", () => {
    const game = dealt(6, ["hermit"]);
    const hermit = idOfRole(game, "hermit");

    const resolved = run(decide(game, `evil:${hermit}`), { type: "end-night" });

    expect(pendingDecision(resolved)).toMatchObject({ kind: "foggy-info", defaultOptionId: fogOf(game) });
    expect(playerView(decide(resolved, fogOf(game)), hermit).nightInfo).toEqual([{ night: 1, role: "hermit", notFogId: fogOf(game) }]);
  });

  test("on Night 1 the Fogweaver, the Wanderer and the Herbalist are prompted alongside the Tracker", () => {
    const night = withDefaults(dealt(8, ["fogweaver", "wanderer", "tracker", "herbalist"]));

    const prompted = night.players.filter((p) => playerView(night, p.id).prompt).map((p) => p.role.id).sort();

    expect(prompted).toEqual(["fogweaver", "herbalist", "tracker", "wanderer"]);
  });
});
