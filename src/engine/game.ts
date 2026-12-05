import { TRIAL_ROLES, type Category, type Role, type RoleId } from "./roles";

export type { Category, Role, RoleId } from "./roles";

export type PlayerSeat = { id: string; name: string };

export type GameConfig = {
  players: PlayerSeat[];
  /** All randomness in a game derives from this seed. */
  seed: number;
};

export type GamePlayer = PlayerSeat & { role: Role };

export type Game = { players: GamePlayer[] };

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

export function startGame(config: GameConfig): Game {
  const distribution = DISTRIBUTION[config.players.length];
  if (!distribution) {
    throw new Error(`A game needs ${MIN_PLAYERS}–${MAX_PLAYERS} players, got ${config.players.length}`);
  }
  const random = seededRandom(config.seed);
  const roleSet = (Object.keys(distribution) as Category[]).flatMap((category) =>
    drawRoles(category, distribution[category], random),
  );
  const roles = shuffle(roleSet, random);
  return { players: config.players.map((seat, i) => ({ ...seat, role: roles[i]! })) };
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
function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Side = "good" | "evil";

/** The side a player is told; a Stranger's side is secret even from them. */
export type KnownSide = Side | "unknown";

/** Who the Fog and the Fogwalkers are, as every Evil player learns it (never their abilities). */
export type EvilTeam = { fogId: string; fogwalkerIds: string[] };

/** What one player may know: their own seat and role, everyone's names, and Evil teammates if Evil. */
export type PlayerView = {
  me: { id: string; name: string; role: RoleId; category: Category; side: KnownSide };
  players: PlayerSeat[];
  /** Only for Evil players. */
  evilTeam?: EvilTeam;
};

export function playerView(game: Game, playerId: string): PlayerView {
  const me = game.players.find((p) => p.id === playerId);
  if (!me) throw new Error(`No player ${playerId} in this game`);
  const side = knownSide(me.role);
  const view: PlayerView = {
    me: { id: me.id, name: me.name, role: me.role.id, category: me.role.category, side },
    players: game.players.map(({ id, name }) => ({ id, name })),
  };
  if (side === "evil") view.evilTeam = evilTeamOf(game);
  return view;
}

function knownSide(role: Role): KnownSide {
  switch (role.category) {
    case "woodfolk":
      return "good";
    case "stranger":
      return "unknown";
    case "fogwalker":
    case "fog":
      return "evil";
  }
}

function evilTeamOf(game: Game): EvilTeam {
  const fog = game.players.find((p) => p.role.category === "fog");
  if (!fog) throw new Error("A game always has a Fog");
  const fogwalkerIds = game.players.filter((p) => p.role.category === "fogwalker").map((p) => p.id).sort();
  return { fogId: fog.id, fogwalkerIds };
}
