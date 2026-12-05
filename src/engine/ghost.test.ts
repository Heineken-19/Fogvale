import { describe, expect, test } from "vitest";
import { apply, playerView, type Game } from "./game";
import { checkOmen } from "./omen";
import { firstDay, idsOf, nominateAndVote, run } from "./testing";

/** Day 2 of a 9-player game in which a Good player was executed on Day 1 and Night 2 passed quietly. */
function withGhost(): { game: Game; ghost: string } {
  const start = firstDay(9);
  const fog = idsOf(start, "fog")[0]!;
  const ghost = idsOf(start, "woodfolk")[0]!;
  const everyone = start.players.map((p) => p.id);
  const game = run(start, ...nominateAndVote(fog, ghost, everyone), { type: "end-day" }, { type: "end-night" });
  return { game, ghost };
}

/** The living players other than `except`, in seat order. */
const living = (game: Game, ...except: string[]) => game.players.filter((p) => p.alive && !except.includes(p.id)).map((p) => p.id);

const omen = (by: string, word: string | null) => ({ type: "omen" as const, by, word });

describe("Rules Engine: the Ghost vote", () => {
  test("a Ghost's vote in favour counts toward the Execution total", () => {
    const { game, ghost } = withGhost();
    const fog = idsOf(game, "fog")[0]!;
    const [nominee, ...rest] = living(game, fog);
    // 8 alive: 4 votes needed. Three living voters and the Ghost reach it; three alone do not.
    const voters = rest.slice(0, 3);

    const executed = run(game, ...nominateAndVote(fog, nominee!, [...voters, ghost]), { type: "end-day" });
    const spared = run(game, ...nominateAndVote(fog, nominee!, voters), { type: "end-day" });

    expect(executed.players.find((p) => p.id === nominee)?.alive).toBe(false);
    expect(spared.players.find((p) => p.id === nominee)?.alive).toBe(true);
  });

  test("the Ghost vote is spent even if the Nomination leads to no Execution, and cannot be cast again", () => {
    const { game, ghost } = withGhost();
    const [a, b, c, d] = living(game);

    const after = run(game, ...nominateAndVote(a!, b!, [ghost]));

    expect(playerView(after, ghost).me.ghostVoteSpent).toBe(true);
    const next = run(after, { type: "nominate", by: c!, nomineeId: d! });
    expect(apply(next, { type: "vote", by: ghost, inFavour: true })).toEqual({ ok: false, reason: "ghost-vote-spent" });
  });

  test("a Ghost who changes their mind before the vote closes keeps their Ghost vote", () => {
    const { game, ghost } = withGhost();
    const [a, b] = living(game);

    const after = run(
      game,
      { type: "nominate", by: a!, nomineeId: b! },
      { type: "vote", by: ghost, inFavour: true },
      { type: "vote", by: ghost, inFavour: false },
      { type: "close-vote" },
    );

    expect(after.phase).toMatchObject({ nominations: [{ votesFor: [] }] });
    expect(playerView(after, ghost).me.ghostVoteSpent).toBeUndefined();
  });

  test("a living player has no Ghost vote to spend", () => {
    const { game } = withGhost();
    const [a, b, c] = living(game);

    const after = run(game, ...nominateAndVote(a!, b!, [c!]));

    expect(playerView(after, c!).me.ghostVoteSpent).toBeUndefined();
  });
});

describe("Rules Engine: the Omen", () => {
  test("each Night a Ghost who has left no Omen gets an Omen prompt, which they may pass", () => {
    const { game, ghost } = withGhost();
    const night = run(game, { type: "end-day" });

    expect(playerView(night, ghost).prompt).toEqual({ role: "omen", optional: true });
    expect(playerView(run(night, omen(ghost, null)), ghost).prompt).toEqual({ role: "omen", optional: true, chosen: null });
  });

  test("an accepted Omen is told verbatim the next morning, and its Ghost gets no further Omen prompt", () => {
    const { game, ghost } = withGhost();
    const night = run(game, { type: "end-day" });

    const day = run(night, omen(ghost, "Hárfa"), { type: "end-night" });

    expect(playerView(day, "p1").phase).toMatchObject({ kind: "day", dawn: { deaths: [], omens: ["Hárfa"] } });
    expect(playerView(run(day, { type: "end-day" }), ghost).prompt).toBeUndefined();
  });

  test("a rejected Omen gives a reason and the Ghost may resubmit within the same prompt", () => {
    const { game, ghost } = withGhost();
    const night = run(game, { type: "end-day" });

    expect(apply(night, omen(ghost, "two words"))).toEqual({ ok: false, reason: "omen-not-one-word" });
    const day = run(night, omen(ghost, "lantern"), { type: "end-night" });
    expect(day.phase).toMatchObject({ dawn: { omens: ["lantern"] } });
  });

  test("a passed or timed-out Omen prompt leaves no Omen, and the prompt comes back the next Night", () => {
    const { game, ghost } = withGhost();

    const day = run(game, { type: "end-day" }, omen(ghost, null), { type: "end-night" });

    expect(day.phase).toMatchObject({ dawn: { deaths: [] } });
    expect(day.phase.kind === "day" && day.phase.dawn.omens).toBeUndefined();
    expect(playerView(run(day, { type: "end-day" }), ghost).prompt?.role).toBe("omen");
  });

  test("only a Ghost with an Omen prompt can leave an Omen", () => {
    const { game } = withGhost();
    const night = run(game, { type: "end-day" });
    const [alive] = living(night);

    expect(apply(night, omen(alive!, "lantern"))).toEqual({ ok: false, reason: "no-prompt" });
  });
});

describe("Rules Engine: checking an Omen", () => {
  test.each(["lantern", "Hárfa", "ŐSZ", "tűzőgép"])("accepts one word of letters: %s", (word) => {
    expect(checkOmen(word)).toBeUndefined();
  });

  test.each([
    ["two words", "omen-not-one-word"],
    ["", "omen-not-one-word"],
    ["abc1", "omen-characters"],
    ["hello!", "omen-characters"],
    ["a".repeat(21), "omen-too-long"],
    ["Fuck", "omen-blocked"],
    ["kurva", "omen-blocked"],
  ])("rejects %j: %s", (word, reason) => {
    expect(checkOmen(word)).toBe(reason);
  });
});
