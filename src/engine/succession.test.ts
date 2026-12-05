import { describe, expect, test } from "vitest";
import { apply, playerView, type Game, type GameEvent } from "./game";
import { act, choicePrompt, firstDay, idOfRole, idsOf, nominateAndVote, run, seedWith } from "./testing";

/** Night 2 of a game, nobody executed on Day 1. */
function secondNight(count: number, seed: number): Game {
  return run(firstDay(count, seed), { type: "end-day" });
}

const selfAttack = (fog: string, heirId: string) => ({ type: "night-action" as const, by: fog, targetId: fog, heirId });

/** The game's events never name a Succession. */
function publicEvents(game: Game, ...commands: Parameters<typeof apply>[1][]): GameEvent[] {
  const events: GameEvent[] = [];
  for (const command of commands) {
    const result = apply(game, command);
    if (!result.ok) throw new Error(`${command.type} rejected: ${result.reason}`);
    events.push(...result.events);
    game = result.game;
  }
  return events;
}

describe("Rules Engine: Succession by the Fog's own attack", () => {
  test("from Night 2 the Fog may choose itself, naming a living Fogwalker as heir", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");

    const prompt = choicePrompt(playerView(night, fog).prompt);

    expect(prompt.choices).toContain(fog);
    expect(prompt.heirChoices).toEqual(idsOf(night, "fogwalker"));
  });

  test("a self-attack without a living Fogwalker as heir is refused", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");
    const woodcutter = idOfRole(night, "woodcutter");

    expect(apply(night, act(fog, fog))).toEqual({ ok: false, reason: "invalid-target" });
    expect(apply(night, selfAttack(fog, woodcutter))).toEqual({ ok: false, reason: "invalid-target" });
  });

  test("an heir may be named only with a self-attack", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");
    const [fogwalker] = idsOf(night, "fogwalker");

    expect(apply(night, { ...act(fog, idOfRole(night, "woodcutter")), heirId: fogwalker! })).toEqual({
      ok: false,
      reason: "invalid-target",
    });
  });

  test("with no living Fogwalker, self-attack is not offered", () => {
    // 5 players: one Fogwalker. Execute them on Day 1, then the Fog's Night 2 prompt has no heir to name.
    const day = firstDay(5);
    const [fogwalker] = idsOf(day, "fogwalker");
    const voters = day.players.map((p) => p.id);
    const nominator = voters.find((id) => id !== fogwalker)!;
    const night = run(day, ...nominateAndVote(nominator, fogwalker!, voters), { type: "end-day" });
    const fog = idOfRole(night, "fog");

    const prompt = choicePrompt(playerView(night, fog).prompt);

    expect(prompt.choices).not.toContain(fog);
    expect(prompt.heirChoices).toBeUndefined();
  });

  test("after a self-attack the Fog dies, the heir is the Fog, loses their old ability and is told privately", () => {
    const seed = seedWith(7, ["fogweaver"]);
    const night = secondNight(7, seed);
    const fog = idOfRole(night, "fog");
    const heir = idOfRole(night, "fogweaver");

    const day = run(night, selfAttack(fog, heir), { type: "end-night" });

    expect(day.phase).toMatchObject({ kind: "day", number: 2, dawn: { deaths: [fog] } });
    expect(playerView(day, heir).me).toMatchObject({ role: "fog", category: "fog", side: "evil", formerRole: "fogweaver" });
    const third = run(day, { type: "end-day" });
    expect(playerView(third, heir).prompt?.role).toBe("fog");
    expect(Object.values(third.phase.kind === "night" ? third.phase.prompts : {}).map((p) => p.role)).not.toContain("fogweaver");
  });

  test("a Masked heir loses their Guise", () => {
    const seed = seedWith(7, ["masked"]);
    const night = secondNight(7, seed);
    const fog = idOfRole(night, "fog");
    const heir = idOfRole(night, "masked");

    const day = run(night, selfAttack(fog, heir), { type: "end-night" });

    expect(playerView(day, heir).me.guise).toBeUndefined();
  });

  test("the Fogwalkers' knowledge of who the Fog is updates; nobody else learns of it", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");
    const [heir, ...others] = idsOf(night, "fogwalker");

    const day = run(night, selfAttack(fog, heir!), { type: "end-night" });

    for (const evil of [heir!, ...others]) {
      expect(playerView(day, evil).evilTeam?.fogId).toBe(heir);
      expect(playerView(day, evil).evilTeam?.fogwalkerIds).not.toContain(heir);
    }
    const good = idOfRole(day, "woodcutter");
    expect(playerView(day, good).me.formerRole).toBeUndefined();
    expect(playerView(day, good).evilTeam).toBeUndefined();
  });

  test("no public view or event reveals the Succession", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");
    const [heir] = idsOf(night, "fogwalker");

    const events = publicEvents(night, selfAttack(fog, heir!), { type: "end-night" });
    const day = run(night, selfAttack(fog, heir!), { type: "end-night" });

    expect(events).toEqual([{ type: "day-began", day: 2, deaths: [fog] }]);
    const view = playerView(day, idOfRole(day, "woodcutter"));
    expect(view.players.find((p) => p.id === heir)).toEqual({ id: heir, name: expect.any(String), alive: true });
  });

  test("the Guardian protecting the Fog stops its self-attack: no Succession", () => {
    const night = secondNight(7, 3);
    const fog = idOfRole(night, "fog");
    const [heir] = idsOf(night, "fogwalker");

    const day = run(night, act(idOfRole(night, "guardian"), fog), selfAttack(fog, heir!), { type: "end-night" });

    expect(day.players.find((p) => p.id === fog)?.alive).toBe(true);
    expect(playerView(day, heir!).me.role).not.toBe("fog");
  });
});

describe("Rules Engine: Succession by the Heir", () => {
  test("executing the Fog with a living Heir passes the Fog to the Heir; the game continues", () => {
    const seed = seedWith(7, ["heir"]);
    const day = firstDay(7, seed);
    const fog = idOfRole(day, "fog");
    const heir = idOfRole(day, "heir");
    const voters = day.players.map((p) => p.id);

    const result = apply(run(day, ...nominateAndVote(heir, fog, voters)), { type: "end-day" });

    expect(result.ok && result.events).toEqual([
      { type: "executed", playerId: fog },
      { type: "night-began", night: 2 },
    ]);
    const night = result.ok ? result.game : day;
    expect(playerView(night, heir).me).toMatchObject({ role: "fog", formerRole: "heir" });
    expect(playerView(night, heir).prompt?.role).toBe("fog");
  });

  test("executing the Fog with no Heir alive ends the game with a Good win", () => {
    const seed = seedWith(7, [], ["heir"]);
    const day = firstDay(7, seed);
    const fog = idOfRole(day, "fog");
    const voters = day.players.map((p) => p.id);
    const nominator = voters.find((id) => id !== fog)!;

    const ended = run(day, ...nominateAndVote(nominator, fog, voters), { type: "end-day" });

    expect(ended.phase).toEqual({ kind: "ended", winner: "good" });
  });

  test("the Fog's self-attack passes the Fog to the named heir, not to the Heir", () => {
    const seed = seedWith(10, ["heir", "fogweaver"]);
    const night = secondNight(10, seed);
    const fog = idOfRole(night, "fog");
    const named = idOfRole(night, "fogweaver");

    const day = run(night, selfAttack(fog, named), { type: "end-night" });

    expect(playerView(day, named).me.role).toBe("fog");
    expect(playerView(day, idOfRole(day, "heir")).me.role).toBe("heir");
  });
});
