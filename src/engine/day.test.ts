import { describe, expect, test } from "vitest";
import { apply, playerView, startGame, type Category, type Command, type Game } from "./game";

function players(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
}

/** Applies commands in order and fails the test on any rejection. */
function run(game: Game, ...commands: Command[]): Game {
  for (const command of commands) {
    const result = apply(game, command);
    if (!result.ok) throw new Error(`${command.type} rejected: ${result.reason}`);
    game = result.game;
  }
  return game;
}

function firstDay(count: number, seed = 3): Game {
  return run(startGame({ players: players(count), seed }), { type: "end-night" });
}

describe("Rules Engine: the Day", () => {
  test("after the first Night, the first Day begins with everyone alive", () => {
    const game = firstDay(5);

    const view = playerView(game, "p1");

    expect(view.phase).toEqual({ kind: "day", number: 1, nominations: [] });
    expect(view.players.every((p) => p.alive)).toBe(true);
  });

  test("a living player's Nomination is visible to everyone, with its vote open", () => {
    const game = run(firstDay(5), { type: "nominate", by: "p1", nomineeId: "p2" });

    for (const viewer of ["p1", "p3"]) {
      expect(playerView(game, viewer).phase).toMatchObject({
        kind: "day",
        nominations: [{ nominatorId: "p1", nomineeId: "p2" }],
        openVote: { nominatorId: "p1", nomineeId: "p2" },
      });
    }
  });

  test("a player cannot nominate themselves", () => {
    expect(apply(firstDay(5), { type: "nominate", by: "p1", nomineeId: "p1" })).toEqual({
      ok: false,
      reason: "self-nomination",
    });
  });

  test("each living player may nominate only once per Day", () => {
    const game = run(firstDay(6), { type: "nominate", by: "p1", nomineeId: "p2" }, { type: "close-vote" });

    expect(apply(game, { type: "nominate", by: "p1", nomineeId: "p3" })).toEqual({
      ok: false,
      reason: "already-nominated",
    });
  });

  test("a player can be nominated only once per Day", () => {
    const game = run(firstDay(6), { type: "nominate", by: "p1", nomineeId: "p2" }, { type: "close-vote" });

    expect(apply(game, { type: "nominate", by: "p3", nomineeId: "p2" })).toEqual({
      ok: false,
      reason: "already-nominee",
    });
  });

  test("no new Nomination while a vote is open", () => {
    const game = run(firstDay(6), { type: "nominate", by: "p1", nomineeId: "p2" });

    expect(apply(game, { type: "nominate", by: "p3", nomineeId: "p4" })).toEqual({ ok: false, reason: "vote-open" });
  });

  test("ballots stay secret while the vote is open; each voter sees only their own", () => {
    const game = run(
      firstDay(5),
      { type: "nominate", by: "p1", nomineeId: "p2" },
      { type: "vote", by: "p3", inFavour: true },
      { type: "vote", by: "p4", inFavour: false },
    );

    expect(playerView(game, "p3").phase).toMatchObject({ openVote: { myBallot: true } });
    expect(playerView(game, "p4").phase).toMatchObject({ openVote: { myBallot: false } });
    expect(playerView(game, "p5").phase).toMatchObject({ openVote: { nominatorId: "p1", nomineeId: "p2" } });
    const { phase } = playerView(game, "p5");
    expect(phase.kind === "day" && Object.keys(phase.openVote ?? {}).sort()).toEqual(["nominatorId", "nomineeId"]);
  });

  test("when the vote closes, everyone sees who voted in favour", () => {
    const game = run(
      firstDay(5),
      { type: "nominate", by: "p1", nomineeId: "p2" },
      { type: "vote", by: "p3", inFavour: true },
      { type: "vote", by: "p1", inFavour: true },
      { type: "vote", by: "p4", inFavour: false },
      { type: "close-vote" },
    );

    expect(playerView(game, "p5").phase).toEqual({
      kind: "day",
      number: 1,
      nominations: [{ nominatorId: "p1", nomineeId: "p2", votesFor: ["p1", "p3"] }],
    });
  });

  test("a voter may change their mind until the vote closes", () => {
    const game = run(
      firstDay(5),
      { type: "nominate", by: "p1", nomineeId: "p2" },
      { type: "vote", by: "p3", inFavour: true },
      { type: "vote", by: "p3", inFavour: false },
      { type: "close-vote" },
    );

    expect(playerView(game, "p1").phase).toMatchObject({ nominations: [{ votesFor: [] }] });
  });
});

/** Ids of players in a category, in seat order. */
function idsOf(game: Game, category: Category): string[] {
  return game.players.filter((p) => p.role.category === category).map((p) => p.id);
}

/** Nominates and closes a vote in which exactly the given voters vote in favour. */
function nominateAndVote(by: string, nomineeId: string, votersFor: string[]): Command[] {
  return [
    { type: "nominate", by, nomineeId },
    ...votersFor.map((voter): Command => ({ type: "vote", by: voter, inFavour: true })),
    { type: "close-vote" },
  ];
}

describe("Rules Engine: Execution and winning", () => {
  test("the most-voted player is executed when their votes reach half the living players", () => {
    const game = firstDay(7);
    const [a, b, c, d] = game.players.map((p) => p.id) as [string, string, string, string];
    const fog = idsOf(game, "fog")[0]!;
    const target = [a, b, c, d].find((id) => id !== fog)!;

    // 7 alive: half rounded up is 4.
    const after = run(game, ...nominateAndVote(fog, target, [a, b, c, d].slice(0, 4)), { type: "end-day" });

    expect(playerView(after, fog).players.find((p) => p.id === target)).toEqual({
      id: target,
      name: game.players.find((p) => p.id === target)!.name,
      alive: false,
    });
  });

  test("fewer votes than half the living players executes nobody", () => {
    const game = run(firstDay(7), ...nominateAndVote("p1", "p2", ["p3", "p4", "p5"]), { type: "end-day" });

    expect(game.players.every((p) => p.alive)).toBe(true);
    expect(playerView(game, "p1").phase).toEqual({ kind: "night", number: 2 });
  });

  test("a tie for the most votes executes nobody", () => {
    const game = run(
      firstDay(9),
      ...nominateAndVote("p1", "p2", ["p1", "p3", "p4", "p5", "p6"]),
      ...nominateAndVote("p3", "p4", ["p1", "p2", "p3", "p5", "p6"]),
      { type: "end-day" },
    );

    expect(game.players.every((p) => p.alive)).toBe(true);
  });

  test("the Day cannot end while a vote is open", () => {
    const game = run(firstDay(5), { type: "nominate", by: "p1", nomineeId: "p2" });

    expect(apply(game, { type: "end-day" })).toEqual({ ok: false, reason: "vote-open" });
  });

  test("an executed player becomes a Ghost who cannot nominate or cast an ordinary vote", () => {
    const start = firstDay(7);
    const fog = idsOf(start, "fog")[0]!;
    const ghost = start.players.find((p) => p.id !== fog)!.id;
    const everyone = start.players.map((p) => p.id);
    let game = run(start, ...nominateAndVote(fog, ghost, everyone), { type: "end-day" }, { type: "end-night" });
    const someoneElse = everyone.find((id) => id !== ghost && id !== fog)!;

    expect(apply(game, { type: "nominate", by: ghost, nomineeId: someoneElse })).toEqual({ ok: false, reason: "ghost" });
    game = run(game, { type: "nominate", by: someoneElse, nomineeId: fog });
    expect(apply(game, { type: "vote", by: ghost, inFavour: true })).toEqual({ ok: false, reason: "ghost" });
  });

  test("executing the Fog ends the game with a Good win", () => {
    const game = firstDay(7);
    const fog = idsOf(game, "fog")[0]!;
    const everyone = game.players.map((p) => p.id);

    const after = run(game, ...nominateAndVote(everyone.find((id) => id !== fog)!, fog, everyone), {
      type: "end-day",
    });

    expect(playerView(after, "p1").phase).toEqual({ kind: "ended", winner: "good" });
  });

  test("Evil wins as soon as at most two Good players are alive", () => {
    // 5 players: 3 Woodfolk, 1 Fogwalker, the Fog. Executing a Woodfolk leaves 2 Good alive.
    const game = firstDay(5);
    const [woodfolk] = idsOf(game, "woodfolk");
    const everyone = game.players.map((p) => p.id);

    const after = run(game, ...nominateAndVote(everyone.find((id) => id !== woodfolk)!, woodfolk!, everyone), {
      type: "end-day",
    });

    expect(playerView(after, "p1").phase).toEqual({ kind: "ended", winner: "evil" });
  });

  test("nothing more can happen once the game has ended", () => {
    const game = firstDay(5);
    const [woodfolk] = idsOf(game, "woodfolk");
    const everyone = game.players.map((p) => p.id);
    const after = run(game, ...nominateAndVote(everyone.find((id) => id !== woodfolk)!, woodfolk!, everyone), {
      type: "end-day",
    });

    expect(apply(after, { type: "end-night" })).toEqual({ ok: false, reason: "game-over" });
  });
});
