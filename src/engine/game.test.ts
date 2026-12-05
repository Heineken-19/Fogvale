import { describe, expect, test } from "vitest";
import { playerView, startGame, type Category } from "./game";

function players(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
}

describe("Rules Engine: starting a game", () => {
  // Woodfolk, Stranger, Fogwalker, Fog — straight from the distribution table in the spec.
  const table: Record<number, [number, number, number, number]> = {
    5: [3, 0, 1, 1],
    6: [3, 1, 1, 1],
    7: [5, 0, 1, 1],
    8: [5, 1, 1, 1],
    9: [5, 2, 1, 1],
    10: [7, 0, 2, 1],
    11: [7, 1, 2, 1],
    12: [7, 2, 2, 1],
    13: [9, 0, 3, 1],
    14: [9, 1, 3, 1],
    15: [9, 2, 3, 1],
    16: [10, 2, 3, 1],
  };

  test.each(Object.entries(table))("%s players get the Role set from the distribution table", (count, expected) => {
    const game = startGame({ players: players(Number(count)), seed: 1 });

    const counts: Record<Category, number> = { woodfolk: 0, stranger: 0, fogwalker: 0, fog: 0 };
    for (const p of game.players) counts[p.role.category] += 1;

    expect([counts.woodfolk, counts.stranger, counts.fogwalker, counts.fog]).toEqual(expected);
  });

  test.each([4, 17])("a game cannot start with %i players", (count) => {
    expect(() => startGame({ players: players(count), seed: 1 })).toThrow(/5–16 players/);
  });

  test("the same seed always deals the same roles to the same players", () => {
    const deal = (seed: number) =>
      startGame({ players: players(16), seed }).players.map((p) => `${p.id}:${p.role.id}`);

    expect(deal(42)).toEqual(deal(42));
    expect(deal(42)).not.toEqual(deal(43));
  });

  test("only the Woodcutter may appear more than once in a Role set", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const roleIds = startGame({ players: players(16), seed }).players.map((p) => p.role.id);
      const repeated = roleIds.filter((id, i) => roleIds.indexOf(id) !== i);
      expect(new Set(repeated)).toEqual(repeated.length ? new Set(["woodcutter"]) : new Set());
    }
  });
});

describe("Rules Engine: what each player knows at the start", () => {
  const game = startGame({ players: players(14), seed: 7 });
  const inCategory = (category: Category) => game.players.filter((p) => p.role.category === category);
  const [fog] = inCategory("fog");
  const fogwalkers = inCategory("fogwalker");
  const [woodfolk] = inCategory("woodfolk");
  const [stranger] = inCategory("stranger");
  const evilTeam = { fogId: fog!.id, fogwalkerIds: fogwalkers.map((p) => p.id).sort() };

  test("a Woodfolk sees their own role on the Good side, and only names of everyone else", () => {
    const view = playerView(game, woodfolk!.id);

    expect(view.me).toEqual({
      id: woodfolk!.id,
      name: woodfolk!.name,
      role: woodfolk!.role.id,
      category: "woodfolk",
      side: "good",
    });
    expect(view.players).toHaveLength(14);
    expect(view.players.every((p) => Object.keys(p).sort().join() === "alive,id,name")).toBe(true);
    expect(view.evilTeam).toBeUndefined();
  });

  test("a Stranger sees that they are a Stranger, but not their side", () => {
    const view = playerView(game, stranger!.id);

    expect(view.me.role).toBe(stranger!.role.id);
    expect(view.me.category).toBe("stranger");
    expect(view.me.side).toBe("unknown");
    expect(view.evilTeam).toBeUndefined();
  });

  test("the Fog learns who the Fogwalkers are, but not their abilities", () => {
    const view = playerView(game, fog!.id);

    expect(view.me).toMatchObject({ role: "fog", side: "evil" });
    expect(view.evilTeam).toEqual(evilTeam);
  });

  test("every Fogwalker learns who the Fog and the other Fogwalkers are, but not their abilities", () => {
    for (const fogwalker of fogwalkers) {
      const view = playerView(game, fogwalker.id);

      expect(view.me).toMatchObject({ role: fogwalker.role.id, side: "evil" });
      expect(view.evilTeam).toEqual(evilTeam);
    }
  });

  test("no player's view tells them anything about other players beyond names and Evil teammates", () => {
    for (const player of game.players) {
      const view = playerView(game, player.id);
      const { me, players: others, phase: _publicPhase, evilTeam: teammates, nightInfo, prompt, ...nothingElse } = view;

      expect(me.id).toBe(player.id);
      expect(others.map((p) => Object.keys(p).sort().join())).toEqual(Array(14).fill("alive,id,name"));
      expect(teammates === undefined || Object.keys(teammates).sort().join() === "fogId,fogwalkerIds").toBe(true);
      expect(nightInfo).toEqual([]);
      expect(prompt === undefined || prompt.role === me.role).toBe(true);
      expect(nothingElse).toEqual({});
    }
  });
});
