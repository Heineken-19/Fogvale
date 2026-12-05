import { describe, expect, test } from "vitest";
import { apply, playerView, type Game } from "./game";
import { act, choicePrompt, firstDay, idOfRole, idsOf, newGame, pass, run } from "./testing";

/** Who has a Night prompt, as each player's own view shows it. */
function prompted(game: Game): string[] {
  return game.players.filter((p) => playerView(game, p.id).prompt).map((p) => p.role.id).sort();
}

/** Night 2 of a 7-player game in which nobody was executed on Day 1. */
function secondNight(seed = 3): Game {
  return run(firstDay(7, seed), { type: "end-day" });
}

describe("Rules Engine: Night prompts", () => {
  test("on Night 1 the Fog and the Guardian are not prompted: no attack, no protection yet", () => {
    expect(prompted(newGame(7))).toEqual(["herbalist", "tracker"]);
  });

  test("from Night 2 the Fog and the Guardian are prompted too", () => {
    expect(prompted(secondNight())).toEqual(["fog", "guardian", "herbalist", "tracker"]);
  });

  test("a Night prompt offers the living players the role may choose", () => {
    const game = secondNight();
    const fog = idOfRole(game, "fog");
    const guardian = idOfRole(game, "guardian");

    // The Fog may also choose itself, to pass the Fog on (Succession).
    expect(choicePrompt(playerView(game, fog).prompt).choices).toEqual(game.players.map((p) => p.id));
    expect(choicePrompt(playerView(game, guardian).prompt).choices).not.toContain(guardian);
  });

  test("players see that it is Night, and nothing about anyone else's prompt", () => {
    const game = secondNight();
    const woodcutter = idOfRole(game, "woodcutter");

    const view = playerView(game, woodcutter);

    expect(view.phase).toEqual({ kind: "night", number: 2 });
    expect(view.prompt).toBeUndefined();
  });
});


describe("Rules Engine: resolving the Night", () => {
  test("the Fog's target dies, and the morning names them without revealing their role", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");
    const victim = idOfRole(night, "woodcutter");

    const day = run(night, act(fog, victim), { type: "end-night" });

    const view = playerView(day, "p1");
    expect(view.phase).toMatchObject({ kind: "day", number: 2, dawn: { deaths: [victim] } });
    expect(view.players.find((p) => p.id === victim)).toEqual({ id: victim, name: expect.any(String), alive: false });
  });

  test("the Guardian's chosen player survives the Fog's attack", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");
    const guardian = idOfRole(night, "guardian");
    const victim = idOfRole(night, "woodcutter");

    const day = run(night, act(guardian, victim), act(fog, victim), { type: "end-night" });

    expect(playerView(day, "p1").phase).toMatchObject({ dawn: { deaths: [] } });
  });

  test("the Tracker privately learns the side of the chosen player, and nobody else does", () => {
    const night = newGame(7);
    const tracker = idOfRole(night, "tracker");
    const fog = idOfRole(night, "fog");

    const day = run(night, act(tracker, fog), pass(idOfRole(night, "herbalist")));

    expect(playerView(day, tracker).nightInfo).toEqual([{ night: 1, role: "tracker", targetId: fog, side: "evil" }]);
    for (const other of day.players.filter((p) => p.id !== tracker)) {
      expect(playerView(day, other.id).nightInfo).toEqual([]);
    }
  });

  test("the Night ends as soon as every prompted player has answered", () => {
    const night = newGame(7);

    const after = run(night, act(idOfRole(night, "tracker"), idOfRole(night, "fog")), pass(idOfRole(night, "herbalist")));

    expect(after.phase.kind).toBe("day");
  });

  test("a player sees their own choice until the Night ends", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");
    const victim = idOfRole(night, "woodcutter");

    const after = run(night, act(fog, victim));

    expect(playerView(after, fog).prompt).toMatchObject({ role: "fog", chosen: victim });
  });

  test("prompts left unanswered when the Night times out are skipped: no attack happens", () => {
    const night = secondNight();

    const day = run(night, act(idOfRole(night, "tracker"), "p1"), { type: "end-night" });

    expect(day.players.every((p) => p.alive)).toBe(true);
  });

  test("a player without a Night prompt cannot act", () => {
    const night = secondNight();

    expect(apply(night, act(idOfRole(night, "woodcutter"), "p1"))).toEqual({ ok: false, reason: "no-prompt" });
  });

  test("the Fog cannot choose a player outside its prompt's choices", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");

    expect(apply(night, act(fog, "nobody"))).toEqual({ ok: false, reason: "invalid-target" });
  });

  test("Evil wins at dawn if the Night leaves at most two Good players alive", () => {
    // 5 players: 3 Woodfolk, 1 Fogwalker, the Fog. Night 2 kills a Woodfolk, leaving 2 Good alive.
    const night = run(firstDay(5), { type: "end-day" });
    const fog = idOfRole(night, "fog");
    const victim = idsOf(night, "woodfolk").find((id) => id !== idOfRole(night, "guardian"))!;

    const after = run(night, act(fog, victim), { type: "end-night" });

    expect(playerView(after, "p1").phase).toEqual({ kind: "ended", winner: "evil", dawn: { deaths: [victim] } });
  });

  test("a Tracker killed by the Fog acts after the Fog in the Night order, so learns nothing that Night", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");
    const tracker = idOfRole(night, "tracker");

    const day = run(night, act(tracker, fog), act(fog, tracker), { type: "end-night" });

    expect(playerView(day, tracker).nightInfo).toEqual([]);
  });

  test("a player may change their choice until the Night ends", () => {
    const night = secondNight();
    const fog = idOfRole(night, "fog");
    const first = idOfRole(night, "woodcutter");
    const second = idOfRole(night, "tracker");

    const day = run(night, act(fog, first), act(fog, second), { type: "end-night" });

    expect(playerView(day, "p1").phase).toMatchObject({ dawn: { deaths: [second] } });
  });
});
