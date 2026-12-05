import { TRIAL_ROLES, type Category, type Role } from "./roles";

export const MIN_PLAYERS = 5;
export const MAX_PLAYERS = 16;

/** Players per category for each player count (spec: role distribution table). */
const DISTRIBUTION: Record<number, Record<Category, number>> = {
  5: { woodfolk: 3, stranger: 0, fogwalker: 1, fog: 1 },
  6: { woodfolk: 3, stranger: 1, fogwalker: 1, fog: 1 },
  7: { woodfolk: 5, stranger: 0, fogwalker: 1, fog: 1 },
  8: { woodfolk: 5, stranger: 1, fogwalker: 1, fog: 1 },
  9: { woodfolk: 5, stranger: 2, fogwalker: 1, fog: 1 },
  10: { woodfolk: 7, stranger: 0, fogwalker: 2, fog: 1 },
  11: { woodfolk: 7, stranger: 1, fogwalker: 2, fog: 1 },
  12: { woodfolk: 7, stranger: 2, fogwalker: 2, fog: 1 },
  13: { woodfolk: 9, stranger: 0, fogwalker: 3, fog: 1 },
  14: { woodfolk: 9, stranger: 1, fogwalker: 3, fog: 1 },
  15: { woodfolk: 9, stranger: 2, fogwalker: 3, fog: 1 },
  16: { woodfolk: 10, stranger: 2, fogwalker: 3, fog: 1 },
};

/** Draws a Role set for the player count and deals it in seat order. */
export function dealRoles(playerCount: number, seed: number): Role[] {
  const distribution = DISTRIBUTION[playerCount];
  if (!distribution) {
    throw new Error(`A game needs ${MIN_PLAYERS}–${MAX_PLAYERS} players, got ${playerCount}`);
  }
  const random = seededRandom(seed);
  const roleSet = (Object.keys(distribution) as Category[]).flatMap((category) =>
    drawRoles(category, distribution[category], random),
  );
  return shuffle(roleSet, random);
}

function drawRoles(category: Category, count: number, random: () => number): Role[] {
  const pool = TRIAL_ROLES.filter((r) => r.category === category);
  const unique = shuffle(pool.filter((r) => !r.repeatable), random);
  const filler = pool.find((r) => r.repeatable);
  const drawn = unique.slice(0, count);
  while (drawn.length < count) {
    if (!filler) throw new Error(`Not enough ${category} roles for ${count} players`);
    drawn.push(filler);
  }
  return drawn;
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/** mulberry32: small, fast, deterministic. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
