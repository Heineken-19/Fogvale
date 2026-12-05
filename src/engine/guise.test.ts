import { describe, expect, test } from "vitest";
import { chronicle, pendingDecision, playerView, startGame, type Game } from "./game";
import { act, fogOf, idOfRole, players, run, seedWith, withDefaults, pass } from "./testing";
import type { RoleId } from "./roles";

/** Night 1 of a game dealing the given roles, setup decisions taken by default. */
function nightOne(count: number, roles: RoleId[]): Game {
  return withDefaults(startGame({ players: players(count), seed: seedWith(count, roles) }));
}


describe("Rules Engine: the Guise", () => {
  test("the Masked player's Guise is a Storyteller decision among the Good roles not in play", () => {
    // 10 players: every unique Woodfolk role is dealt and no Stranger, so both Stranger roles are free.
    const game = startGame({ players: players(10), seed: seedWith(10, ["masked"]) });

    const guise = game.decisions.find((d) => d.kind === "guise");

    expect(guise).toMatchObject({
      context: { playerId: idOfRole(game, "masked") },
      options: [{ id: "wanderer" }, { id: "hermit" }],
      defaultOptionId: "wanderer",
    });
  });

  test("when every Good role is in play, the Guise falls back to the Woodcutter, who may repeat", () => {
    // 9 players: both Strangers and every unique Woodfolk role are dealt.
    const game = startGame({ players: players(9), seed: seedWith(9, ["masked", "wanderer", "hermit"]) });

    expect(game.decisions.find((d) => d.kind === "guise")).toMatchObject({ options: [{ id: "woodcutter" }] });
  });

  test("the Masked player knows their Guise, and it stays the same all game", () => {
    const night = nightOne(7, ["masked"]);
    const masked = idOfRole(night, "masked");

    const later = run(night, { type: "end-night" }, { type: "end-day" }, { type: "end-night" });

    expect(playerView(night, masked).me.guise).toBe("wanderer");
    expect(playerView(later, masked).me.guise).toBe("wanderer");
    for (const p of night.players.filter((p) => p.id !== masked)) expect(playerView(night, p.id).me.guise).toBeUndefined();
  });

  test("a Tracker examining the Masked player sees Good", () => {
    const night = nightOne(7, ["masked"]);
    const tracker = idOfRole(night, "tracker");
    const masked = idOfRole(night, "masked");

    const day = run(night, act(tracker, masked), { type: "end-night" });

    expect(playerView(day, tracker).nightInfo).toEqual([{ night: 1, role: "tracker", targetId: masked, side: "good" }]);
  });

  test("a Herbalist examining the Masked player sees the Guise", () => {
    const night = nightOne(7, ["masked"]);
    const herbalist = idOfRole(night, "herbalist");
    const masked = idOfRole(night, "masked");

    const day = run(night, act(herbalist, masked), { type: "end-night" });

    expect(playerView(day, herbalist).nightInfo).toEqual([{ night: 1, role: "herbalist", targetId: masked, roleId: "wanderer" }]);
  });
});

describe("Rules Engine: the Herbalist", () => {
  test("learns the role of the chosen player", () => {
    const night = nightOne(7, []);
    const herbalist = idOfRole(night, "herbalist");

    const day = run(night, act(herbalist, fogOf(night)), { type: "end-night" });

    expect(playerView(day, herbalist).nightInfo).toEqual([{ night: 1, role: "herbalist", targetId: fogOf(night), roleId: "fog" }]);
  });

  test("may pass a Night and keep the ability; once used, is not prompted again", () => {
    const night = nightOne(7, []);
    const herbalist = idOfRole(night, "herbalist");

    const nightTwo = run(night, pass(herbalist), { type: "end-night" }, { type: "end-day" });
    const nightThree = run(nightTwo, act(herbalist, fogOf(night)), { type: "end-night" }, { type: "end-day" });

    expect(playerView(nightTwo, herbalist).prompt).toMatchObject({ role: "herbalist", optional: true });
    expect(playerView(nightThree, herbalist).prompt).toBeUndefined();
  });

  test("only an optional prompt may be passed", () => {
    const night = nightOne(7, []);

    expect(run(night, act(idOfRole(night, "herbalist"), fogOf(night))).phase.kind).toBe("night");
    expect(() => run(night, pass(idOfRole(night, "tracker")))).toThrow("invalid-target");
  });

  test("a Foggy Herbalist's answer is a Storyteller decision among the roles, the true one included", () => {
    const night = withDefaults(startGame({ players: players(7), seed: seedWith(7, ["fogweaver"]) }));
    const herbalist = idOfRole(night, "herbalist");

    const resolved = run(night, act(idOfRole(night, "fogweaver"), herbalist), act(herbalist, fogOf(night)), { type: "end-night" });

    const decision = pendingDecision(resolved);
    expect(decision).toMatchObject({ kind: "foggy-info", context: { playerId: herbalist, trueOptionId: "fog" } });
    expect(decision?.options.map((o) => o.id)).toContain("fog");
    expect(decision?.defaultOptionId).not.toBe("fog");
  });
});

describe("Rules Engine: the Eavesdropper", () => {
  test("on Night 1 sees the Chronicle: every role, side, Guise and Foggy status; nobody else sees it", () => {
    const night = nightOne(13, ["eavesdropper", "fogweaver", "masked"]);
    const eavesdropper = idOfRole(night, "eavesdropper");
    const weaved = idOfRole(night, "tracker");

    const day = withDefaults(run(night, act(idOfRole(night, "fogweaver"), weaved), { type: "end-night" }));

    const [glimpse, ...more] = playerView(day, eavesdropper).nightInfo;
    expect(more).toEqual([]);
    expect(glimpse).toEqual({
      night: 1,
      role: "eavesdropper",
      chronicle: day.players.map((p) => ({
        id: p.id,
        role: p.role.id,
        side: p.side,
        foggy: p.id === weaved,
        ...(p.role.id === "masked" && { guise: "wanderer" }),
      })),
    });
    for (const p of day.players.filter((p) => p.id !== eavesdropper)) {
      expect(playerView(day, p.id).nightInfo.some((info) => info.role === "eavesdropper")).toBe(false);
    }
  });

  test("the Chronicle keeps every role, side, Guise and who is Foggy", () => {
    const night = nightOne(10, ["fogweaver", "masked"]);
    const weaved = idOfRole(night, "tracker");

    const day = withDefaults(run(night, act(idOfRole(night, "fogweaver"), weaved), { type: "end-night" }));

    const entries = chronicle(day).players;
    expect(entries.find((p) => p.id === weaved)).toMatchObject({ role: "tracker", side: "good", foggy: true });
    expect(entries.find((p) => p.role === "masked")).toMatchObject({ side: "evil", guise: "wanderer", foggy: false });
  });
});
