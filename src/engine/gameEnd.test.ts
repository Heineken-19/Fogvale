import { describe, expect, test } from "vitest";
import { chronicle, pendingDecision, playerView, startGame, type Game } from "./game";
import { act, fogOf, idOfRole, nominateAndVote, players, run, seedWith, withDefaults } from "./testing";
import type { RoleId } from "./roles";

/** Night 1 of a game dealing the given roles, setup decisions taken by default. */
function nightOne(count: number, roles: RoleId[], without: RoleId[] = []): Game {
  return withDefaults(startGame({ players: players(count), seed: seedWith(count, roles, without) }));
}

const decide = (game: Game, optionId: string) => run(game, { type: "decide", decisionId: pendingDecision(game)!.id, optionId });

describe("Rules Engine: who was misled when", () => {
  test("a Foggy player given a false answer is recorded as misled by the Fog that Night", () => {
    const night = nightOne(7, ["fogweaver", "tracker"], ["masked"]);
    const tracker = idOfRole(night, "tracker");
    const fog = fogOf(night);

    const day = decide(run(night, act(idOfRole(night, "fogweaver"), tracker), act(tracker, fog), { type: "end-night" }), "good");

    expect(chronicle(day).misled).toEqual([
      { night: 1, playerId: tracker, cause: "foggy", told: { night: 1, role: "tracker", targetId: fog, side: "good" } },
    ]);
  });

  test("a Foggy player the Storyteller gives the true answer is not misled", () => {
    const night = nightOne(7, ["fogweaver", "tracker"], ["masked"]);
    const tracker = idOfRole(night, "tracker");

    const day = decide(run(night, act(idOfRole(night, "fogweaver"), tracker), act(tracker, fogOf(night)), { type: "end-night" }), "evil");

    expect(chronicle(day).misled).toEqual([]);
  });

  test("a Foggy Hermit is misled only when shown the Fog, not when shown any other player who is not the Fog", () => {
    const setup = startGame({ players: players(6), seed: seedWith(6, ["hermit"], ["masked"]) });
    const hermit = idOfRole(setup, "hermit");
    const resolved = run(decide(setup, `evil:${hermit}`), { type: "end-night" });
    const fog = fogOf(setup);
    const otherNotFog = setup.players.find((p) => p.id !== hermit && p.id !== fog)!.id;

    expect(chronicle(decide(resolved, otherNotFog)).misled).toEqual([]);
    expect(chronicle(decide(resolved, fog)).misled).toMatchObject([{ playerId: hermit, cause: "foggy" }]);
  });

  test("a player examining the Masked player is recorded as misled by the Guise", () => {
    const night = nightOne(7, ["masked", "tracker"], ["fogweaver"]);
    const tracker = idOfRole(night, "tracker");
    const masked = idOfRole(night, "masked");

    const day = run(night, act(tracker, masked), { type: "end-night" });

    expect(chronicle(day).misled).toEqual([
      { night: 1, playerId: tracker, cause: "guise", told: { night: 1, role: "tracker", targetId: masked, side: "good" } },
    ]);
  });

  test("a Foggy player shown the Guise is misled by the Guise; shown the real side, not misled", () => {
    const night = nightOne(10, ["masked", "fogweaver", "tracker"]);
    const tracker = idOfRole(night, "tracker");
    const masked = idOfRole(night, "masked");
    const resolved = run(night, act(idOfRole(night, "fogweaver"), tracker), act(tracker, masked), { type: "end-night" });

    expect(chronicle(decide(resolved, "good")).misled).toMatchObject([{ playerId: tracker, cause: "guise" }]);
    expect(chronicle(decide(resolved, "evil")).misled).toEqual([]);
  });
});

describe("Rules Engine: the reveal", () => {
  test("nobody sees the reveal while the game is running", () => {
    const night = nightOne(7, []);

    for (const p of night.players) expect(playerView(night, p.id).reveal).toBeUndefined();
  });

  test("once a side has won, every player sees every role, side, Guise and Foggy status, and who was misled", () => {
    const night = nightOne(7, ["masked", "tracker"], ["heir"]);
    const tracker = idOfRole(night, "tracker");
    const masked = idOfRole(night, "masked");
    const fog = fogOf(night);
    const voters = night.players.map((p) => p.id);
    const ended = run(night, act(tracker, masked), { type: "end-night" }, ...nominateAndVote(tracker, fog, voters), { type: "end-day" });

    expect(ended.phase).toMatchObject({ kind: "ended", winner: "good" });
    for (const p of ended.players) {
      const { reveal } = playerView(ended, p.id);
      expect(reveal).toEqual({ players: chronicle(ended).players, misled: chronicle(ended).misled });
      expect(reveal?.players.find((r) => r.id === masked)).toMatchObject({ role: "masked", side: "evil", guise: "wanderer" });
      expect(reveal?.players.find((r) => r.id === fog)).toMatchObject({ role: "fog", side: "evil", alive: false, foggy: false });
      expect(reveal?.misled).toMatchObject([{ playerId: tracker, cause: "guise" }]);
    }
  });

  test("the reveal shows the role a Succession took from the new Fog", () => {
    const night = nightOne(7, ["heir"]);
    const heir = idOfRole(night, "heir");
    const fog = fogOf(night);
    const voters = night.players.map((p) => p.id);
    const nightTwo = run(night, { type: "end-night" }, ...nominateAndVote(heir, fog, voters), { type: "end-day" });

    expect(chronicle(nightTwo).players.find((p) => p.id === heir)).toMatchObject({ role: "fog", formerRole: "heir" });
  });
});
