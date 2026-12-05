import type { Category, Role, RoleId } from "./roles";
import { dealRoles } from "./setup";

export type { Category, Role, RoleId } from "./roles";
export { MAX_PLAYERS, MIN_PLAYERS } from "./setup";

// ── State ───────────────────────────────────────────────────────────────────

export type PlayerSeat = { id: string; name: string };

export type GameConfig = {
  players: PlayerSeat[];
  /** All randomness in a game derives from this seed. */
  seed: number;
};

export type Side = "good" | "evil";

export type GamePlayer = PlayerSeat & {
  role: Role;
  /** The player's true side. */
  side: Side;
  alive: boolean;
};

export type Nomination = {
  nominatorId: string;
  nomineeId: string;
  /** Who voted in favour, in seat order; absent while the vote is open. */
  votesFor?: string[];
};

export type Phase =
  | { kind: "night"; number: number }
  | {
      kind: "day";
      number: number;
      nominations: Nomination[];
      /** The Nomination currently being voted on; ballots stay secret until it closes. */
      openVote?: Nomination & { ballots: Record<string, boolean> };
    }
  | { kind: "ended"; winner: Side };

/** The whole true state of a game: the Chronicle. */
export type Game = { players: GamePlayer[]; phase: Phase };

export function startGame(config: GameConfig): Game {
  const roles = dealRoles(config.players.length, config.seed);
  return {
    players: config.players.map((seat, i) => {
      const role = roles[i]!;
      return { ...seat, role, side: startingSide(role), alive: true };
    }),
    phase: { kind: "night", number: 1 },
  };
}

/** A player's true side at the start. Strangers count as Good until the Storyteller assigns sides (ticket 06). */
function startingSide(role: Role): Side {
  return role.category === "fog" || role.category === "fogwalker" ? "evil" : "good";
}

// ── Commands ────────────────────────────────────────────────────────────────

export type Command =
  | { type: "end-night" }
  | { type: "nominate"; by: string; nomineeId: string }
  | { type: "vote"; by: string; inFavour: boolean }
  | { type: "close-vote" }
  | { type: "end-day" };

export type Rejection =
  | "game-over"
  | "not-day"
  | "not-night"
  | "unknown-player"
  | "ghost"
  | "self-nomination"
  | "already-nominated"
  | "already-nominee"
  | "vote-open"
  | "no-open-vote";

export type GameEvent =
  | { type: "day-began"; day: number }
  | ({ type: "nominated" } & Nomination)
  | ({ type: "vote-closed" } & Required<Nomination>)
  | { type: "executed"; playerId: string }
  | { type: "no-execution" }
  | { type: "night-began"; night: number }
  | { type: "game-won"; winner: Side };

export type ApplyResult =
  | { ok: true; game: Game; events: GameEvent[] }
  | { ok: false; reason: Rejection };

/** Applies one command; the given game is never modified. */
export function apply(game: Game, command: Command): ApplyResult {
  if (game.phase.kind === "ended") return reject("game-over");
  switch (command.type) {
    case "end-night": {
      if (game.phase.kind !== "night") return reject("not-night");
      const day = game.phase.number;
      return accept({ ...game, phase: { kind: "day", number: day, nominations: [] } }, { type: "day-began", day });
    }
    case "nominate": {
      const { phase } = game;
      if (phase.kind !== "day") return reject("not-day");
      const nominator = findPlayer(game, command.by);
      const nominee = findPlayer(game, command.nomineeId);
      if (!nominator || !nominee) return reject("unknown-player");
      if (!nominator.alive || !nominee.alive) return reject("ghost");
      if (nominator.id === nominee.id) return reject("self-nomination");
      if (phase.openVote) return reject("vote-open");
      if (phase.nominations.some((n) => n.nominatorId === nominator.id)) return reject("already-nominated");
      if (phase.nominations.some((n) => n.nomineeId === nominee.id)) return reject("already-nominee");
      const nomination = { nominatorId: nominator.id, nomineeId: nominee.id };
      return accept(
        {
          ...game,
          phase: { ...phase, nominations: [...phase.nominations, nomination], openVote: { ...nomination, ballots: {} } },
        },
        { type: "nominated", ...nomination },
      );
    }
    case "vote": {
      const { phase } = game;
      if (phase.kind !== "day") return reject("not-day");
      if (!phase.openVote) return reject("no-open-vote");
      const voter = findPlayer(game, command.by);
      if (!voter) return reject("unknown-player");
      if (!voter.alive) return reject("ghost");
      const ballots = { ...phase.openVote.ballots, [voter.id]: command.inFavour };
      return accept({ ...game, phase: { ...phase, openVote: { ...phase.openVote, ballots } } });
    }
    case "close-vote": {
      const { phase } = game;
      if (phase.kind !== "day") return reject("not-day");
      if (!phase.openVote) return reject("no-open-vote");
      const { ballots, nominatorId, nomineeId } = phase.openVote;
      const votesFor = game.players.filter((p) => ballots[p.id]).map((p) => p.id);
      const closed = { nominatorId, nomineeId, votesFor };
      const nominations = phase.nominations.map((n) => (n.nomineeId === nomineeId ? closed : n));
      const { openVote: _closedVote, ...rest } = phase;
      return accept({ ...game, phase: { ...rest, nominations } }, { type: "vote-closed", ...closed });
    }
    case "end-day": {
      const { phase } = game;
      if (phase.kind !== "day") return reject("not-day");
      if (phase.openVote) return reject("vote-open");
      const executedId = executionOf(phase.nominations, game.players.filter((p) => p.alive).length);
      if (!executedId) return nightFalls(game, phase.number + 1, { type: "no-execution" });
      const players = game.players.map((p) => (p.id === executedId ? { ...p, alive: false } : p));
      const executed: GameEvent = { type: "executed", playerId: executedId };
      const winner = winnerOf(players);
      if (winner) return accept({ players, phase: { kind: "ended", winner } }, executed, { type: "game-won", winner });
      return nightFalls({ ...game, players }, phase.number + 1, executed);
    }
  }
}

/** Votes an Execution needs: half the living players, rounded up. */
export function executionThreshold(livingCount: number): number {
  return Math.ceil(livingCount / 2);
}

/** The player executed at the end of a Day, if any: the unique most-voted nominee with at least half the living. */
function executionOf(nominations: Nomination[], livingCount: number): string | undefined {
  const needed = executionThreshold(livingCount);
  const tallies = nominations.map((n) => ({ nomineeId: n.nomineeId, votes: n.votesFor?.length ?? 0 }));
  const most = Math.max(0, ...tallies.map((t) => t.votes));
  const leaders = tallies.filter((t) => t.votes === most);
  return most >= needed && leaders.length === 1 ? leaders[0]!.nomineeId : undefined;
}

/** Good wins when the Fog is dead; Evil wins when at most two Good players are alive. */
function winnerOf(players: GamePlayer[]): Side | undefined {
  const fogAlive = players.some((p) => p.role.category === "fog" && p.alive);
  if (!fogAlive) return "good";
  const livingGood = players.filter((p) => p.side === "good" && p.alive).length;
  return livingGood <= 2 ? "evil" : undefined;
}

function nightFalls(game: Game, night: number, ...events: GameEvent[]): ApplyResult {
  return accept({ ...game, phase: { kind: "night", number: night } }, ...events, { type: "night-began", night });
}

function accept(game: Game, ...events: GameEvent[]): ApplyResult {
  return { ok: true, game, events };
}

function reject(reason: Rejection): ApplyResult {
  return { ok: false, reason };
}

function findPlayer(game: Game, id: string): GamePlayer | undefined {
  return game.players.find((p) => p.id === id);
}

// ── Views ───────────────────────────────────────────────────────────────────

/** The side a player is told; a Stranger's side is secret even from them. */
export type KnownSide = Side | "unknown";

/** Who the Fog and the Fogwalkers are, as every Evil player learns it (never their abilities). */
export type EvilTeam = { fogId: string; fogwalkerIds: string[] };

export type PublicPlayer = PlayerSeat & { alive: boolean };

export type PublicPhase =
  | { kind: "night"; number: number }
  | {
      kind: "day";
      number: number;
      nominations: Nomination[];
      /** The vote in progress; the viewer sees only their own ballot, if they cast one. */
      openVote?: { nominatorId: string; nomineeId: string; myBallot?: boolean };
    }
  | { kind: "ended"; winner: Side };

/** What one player may know: their own role, the public table, and Evil teammates if Evil. */
export type PlayerView = {
  me: { id: string; name: string; role: RoleId; category: Category; side: KnownSide };
  players: PublicPlayer[];
  phase: PublicPhase;
  /** Only for Evil players. */
  evilTeam?: EvilTeam;
};

export function playerView(game: Game, playerId: string): PlayerView {
  const me = findPlayer(game, playerId);
  if (!me) throw new Error(`No player ${playerId} in this game`);
  const side = knownSide(me.role);
  const view: PlayerView = {
    me: { id: me.id, name: me.name, role: me.role.id, category: me.role.category, side },
    players: game.players.map(({ id, name, alive }) => ({ id, name, alive })),
    phase: publicPhase(game.phase, me.id),
  };
  if (side === "evil") view.evilTeam = evilTeamOf(game);
  return view;
}

function publicPhase(phase: Phase, viewerId: string): PublicPhase {
  if (phase.kind !== "day") return phase;
  const { openVote, ...day } = phase;
  if (!openVote) return day;
  const { nominatorId, nomineeId, ballots } = openVote;
  const myBallot = ballots[viewerId];
  return { ...day, openVote: myBallot === undefined ? { nominatorId, nomineeId } : { nominatorId, nomineeId, myBallot } };
}

function knownSide(role: Role): KnownSide {
  return role.category === "stranger" ? "unknown" : startingSide(role);
}

function evilTeamOf(game: Game): EvilTeam {
  const fog = game.players.find((p) => p.role.category === "fog");
  if (!fog) throw new Error("A game always has a Fog");
  const fogwalkerIds = game.players.filter((p) => p.role.category === "fogwalker").map((p) => p.id).sort();
  return { fogId: fog.id, fogwalkerIds };
}
