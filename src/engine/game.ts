import { TRIAL_ROLES, type Category, type Role, type RoleId, type Side } from "./roles";
import { dealRoles, seededRandom } from "./setup";
import { chronicleEntry, isFoggy, nightPrompts, resolveNight, type ChronicleEntry, type NightInfo, type NightPrompt } from "./night";
import { checkOmen, type OmenRejection } from "./omen";
import { foggyInfoDecision, guiseDecision, strangerSidesDecision, type DecisionRecord, type PendingDecision } from "./decisions";

export type { Category, Role, RoleId, Side } from "./roles";
export { MAX_PLAYERS, MIN_PLAYERS } from "./setup";
export type { ChoicePrompt, ChronicleEntry, NightInfo, NightPrompt, OmenPrompt } from "./night";
export type { OmenRejection } from "./omen";
export { OMEN_MAX_LENGTH } from "./omen";
export type { DecisionRecord, PendingDecision } from "./decisions";

// ── State ───────────────────────────────────────────────────────────────────

export type PlayerSeat = { id: string; name: string };

export type GameConfig = {
  players: PlayerSeat[];
  /** All randomness in a game derives from this seed. */
  seed: number;
};

export type GamePlayer = PlayerSeat & {
  role: Role;
  /** The player's true side. */
  side: Side;
  alive: boolean;
  /** The Good role a Fogwalker with a Guise shows to abilities that examine them, chosen once at setup. */
  guise?: RoleId;
  /** A once-per-game ability already spent. */
  abilityUsed?: boolean;
  /** The role a Fogwalker held before a Succession made them the Fog. */
  formerRole?: RoleId;
  /** A Ghost who has cast their one Ghost vote. */
  ghostVoteSpent?: boolean;
  /** The Omen a Ghost has left (once per game). */
  omen?: string;
};

export type Nomination = {
  nominatorId: string;
  nomineeId: string;
  /** Who voted in favour, in seat order; absent while the vote is open. */
  votesFor?: string[];
};

/** What the morning reveals about the Night just ended; `omens`, verbatim and unsigned, only if any were left. */
export type Dawn = { deaths: string[]; omens?: string[] };

export type Phase =
  | {
      kind: "night";
      number: number;
      /** Night prompts, by player id. */
      prompts: Record<string, NightPrompt>;
      /** The player each answered prompt chose (a Ghost's Omen word), or null for a passed prompt, by player id. */
      choices: Record<string, string | null>;
      /** The living Fogwalker the Fog named as heir when it chose to attack itself. */
      heirId?: string;
      /** Set once the Night has resolved while Storyteller decisions still hold back the Dawn. */
      resolution?: { deaths: string[]; info: Record<string, NightInfo[]>; spent: string[]; fogweaverTargetId?: string };
    }
  | {
      kind: "day";
      number: number;
      dawn: Dawn;
      nominations: Nomination[];
      /** The Nomination currently being voted on; ballots stay secret until it closes. */
      openVote?: Nomination & { ballots: Record<string, boolean> };
    }
  | Ended;

/**
 * A player told something false at Night: by the Fog (`foggy`, the Storyteller's false answer) or by a
 * Guise (the answer the Guise shows). `told` is what they learned.
 */
export type Misleading = { night: number; playerId: string; cause: "foggy" | "guise"; told: NightInfo };

/** The game is over; `dawn` is set when the deciding deaths came at Night. */
export type Ended = { kind: "ended"; winner: Side; dawn?: Dawn };

/** The whole true state of a game: the Chronicle. */
export type Game = {
  players: GamePlayer[];
  phase: Phase;
  /** What each player has learned privately at Night, by player id. */
  nightInfo: Record<string, NightInfo[]>;
  /** All randomness in a game derives from this seed. */
  seed: number;
  /** Open Storyteller decisions, oldest first; the game waits until each is decided. */
  decisions: PendingDecision[];
  /** Every Storyteller decision made so far, with its pick. */
  decided: DecisionRecord[];
  /** The player the Fogweaver made Foggy last Night; Foggy until the next Night. */
  fogweaverTargetId?: string;
  /** Everyone told something false at Night so far, in the order it happened. */
  misled: Misleading[];
};

export function startGame(config: GameConfig): Game {
  const roles = dealRoles(config.players.length, config.seed);
  const players = config.players.map((seat, i) => {
    const role = roles[i]!;
    return { ...seat, role, side: startingSide(role), alive: true };
  });
  const decisions: PendingDecision[] = [];
  const strangerIds = players.filter((p) => p.role.category === "stranger").map((p) => p.id);
  if (strangerIds.length > 0) decisions.push(strangerSidesDecision(decisionId(decisions.length), strangerIds));
  for (const masked of players.filter((p) => p.role.id === "masked")) {
    decisions.push(guiseDecision(decisionId(decisions.length), masked.id, guisesFor(players)));
  }
  return { players, phase: nightPhase(players, 1), nightInfo: {}, seed: config.seed, decisions, decided: [], misled: [] };
}

/**
 * The Good roles a Guise may show: Woodfolk and Stranger roles not in play. If all are in play, the
 * Woodcutter, which may repeat and so can never be ruled out.
 */
function guisesFor(players: GamePlayer[]): RoleId[] {
  const inPlay = new Set(players.map((p) => p.role.id));
  const good = TRIAL_ROLES.filter((r) => r.category === "woodfolk" || r.category === "stranger");
  const free = good.filter((r) => !inPlay.has(r.id)).map((r) => r.id);
  return free.length > 0 ? free : good.filter((r) => r.repeatable).map((r) => r.id);
}

/** Decision ids number every decision of a game in order. */
function decisionId(index: number): string {
  return `d${index + 1}`;
}

function nightPhase(players: GamePlayer[], night: number): Phase {
  return { kind: "night", number: night, prompts: nightPrompts(players, night), choices: {} };
}

/** A player's true side at the start. Strangers are Good unless the Storyteller's setup decision makes one Evil. */
function startingSide(role: Role): Side {
  return role.category === "fog" || role.category === "fogwalker" ? "evil" : "good";
}

// ── Commands ────────────────────────────────────────────────────────────────

export type Command =
  /**
   * A Night prompt's answer; `targetId` null passes an optional prompt. The Fog choosing itself names
   * `heirId`, one of its prompt's `heirChoices`; no other answer may name one.
   */
  | { type: "night-action"; by: string; targetId: string | null; heirId?: string }
  /** A Ghost's Omen; `word` null passes. A rejected word may be resubmitted while the Night lasts. */
  | { type: "omen"; by: string; word: string | null }
  /** The Night prompt timer ran out: unanswered prompts are skipped and the Night resolves. */
  | { type: "end-night" }
  | { type: "nominate"; by: string; nomineeId: string }
  | { type: "vote"; by: string; inFavour: boolean }
  | { type: "close-vote" }
  | { type: "end-day" }
  /** The Storyteller's pick for the open decision. */
  | { type: "decide"; decisionId: string; optionId: string };

export type Rejection =
  | "game-over"
  | "not-day"
  | "not-night"
  | "no-prompt"
  | "invalid-target"
  | "unknown-player"
  | "ghost"
  | "ghost-vote-spent"
  | OmenRejection
  | "self-nomination"
  | "already-nominated"
  | "already-nominee"
  | "vote-open"
  | "no-open-vote"
  | "unknown-decision"
  | "unknown-option";

export type GameEvent =
  | { type: "day-began"; day: number; deaths: string[] }
  | ({ type: "nominated" } & Nomination)
  | ({ type: "vote-closed" } & Required<Nomination>)
  | { type: "executed"; playerId: string }
  | { type: "no-execution" }
  | { type: "night-began"; night: number }
  | { type: "game-won"; winner: Side }
  | { type: "decided"; decisionId: string; optionId: string };

export type ApplyResult =
  | { ok: true; game: Game; events: GameEvent[] }
  | { ok: false; reason: Rejection };

/** Applies one command; the given game is never modified. */
export function apply(game: Game, command: Command): ApplyResult {
  if (game.phase.kind === "ended") return reject("game-over");
  if (command.type === "decide") return decide(game, command.decisionId, command.optionId);
  if (game.decisions.length > 0) return reject(whileDeciding(command));
  switch (command.type) {
    case "night-action": {
      const { phase } = game;
      if (phase.kind !== "night") return reject("not-night");
      const prompt = phase.prompts[command.by];
      if (!prompt || prompt.role === "omen") return reject("no-prompt");
      const { targetId, heirId } = command;
      if (targetId === null ? !prompt.optional : !prompt.choices.includes(targetId)) return reject("invalid-target");
      const selfAttack = prompt.role === "fog" && targetId === command.by;
      if (selfAttack ? !heirId || !prompt.heirChoices?.includes(heirId) : heirId !== undefined) return reject("invalid-target");
      const choices = { ...phase.choices, [command.by]: targetId };
      const answeredAll = Object.keys(phase.prompts).every((id) => id in choices);
      // The Fog's latest answer decides the heir: a new answer replaces or drops the one named before.
      const { heirId: _previousHeir, ...withoutHeir } = phase;
      const kept = prompt.role === "fog" ? withoutHeir : phase;
      const next = { ...game, phase: selfAttack ? { ...kept, choices, heirId: heirId! } : { ...kept, choices } };
      return answeredAll ? dawnBreaks(next) : accept(next);
    }
    case "omen": {
      const { phase } = game;
      if (phase.kind !== "night") return reject("not-night");
      if (phase.prompts[command.by]?.role !== "omen") return reject("no-prompt");
      const rejection = command.word === null ? undefined : checkOmen(command.word);
      if (rejection) return reject(rejection);
      const choices = { ...phase.choices, [command.by]: command.word };
      const answeredAll = Object.keys(phase.prompts).every((id) => id in choices);
      const next = { ...game, phase: { ...phase, choices } };
      return answeredAll ? dawnBreaks(next) : accept(next);
    }
    case "end-night":
      if (game.phase.kind !== "night") return reject("not-night");
      return dawnBreaks(game);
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
      if (!voter.alive && voter.ghostVoteSpent) return reject("ghost-vote-spent");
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
      // A Ghost's vote in favour spends their Ghost vote, whatever comes of the Nomination.
      const players = game.players.map((p) => (!p.alive && ballots[p.id] ? { ...p, ghostVoteSpent: true } : p));
      return accept({ ...game, players, phase: { ...rest, nominations } }, { type: "vote-closed", ...closed });
    }
    case "end-day": {
      const { phase } = game;
      if (phase.kind !== "day") return reject("not-day");
      if (phase.openVote) return reject("vote-open");
      const executedId = executionOf(phase.nominations, game.players.filter((p) => p.alive).length);
      if (!executedId) return nightFalls(game, phase.number + 1, { type: "no-execution" });
      const players = succession(game.players.map((p) => (p.id === executedId ? { ...p, alive: false } : p)));
      const executed: GameEvent = { type: "executed", playerId: executedId };
      const winner = winnerOf(players);
      if (winner) {
        return accept({ ...game, players, phase: { kind: "ended", winner } }, executed, { type: "game-won", winner });
      }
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

/**
 * If the Fog has just died, a Succession: the Fog passes to the heir it named when attacking itself, or else
 * to a living Heir. The new Fog loses their old ability (and any Guise). Without either, the Fog stays dead.
 */
function succession(players: GamePlayer[], namedHeirId?: string): GamePlayer[] {
  if (players.some((p) => p.role.category === "fog" && p.alive)) return players;
  const heir =
    players.find((p) => p.alive && p.id === namedHeirId && p.role.category === "fogwalker") ??
    players.find((p) => p.alive && p.role.id === "heir");
  if (!heir) return players;
  const { guise: _guise, abilityUsed: _used, ...rest } = heir;
  const fog: GamePlayer = { ...rest, role: FOG_ROLE, formerRole: heir.role.id };
  return players.map((p) => (p.id === heir.id ? fog : p));
}

const FOG_ROLE = TRIAL_ROLES.find((r) => r.category === "fog")!;

/** Good wins when the Fog is dead; Evil wins when at most two Good players are alive. */
function winnerOf(players: GamePlayer[]): Side | undefined {
  const fogAlive = players.some((p) => p.role.category === "fog" && p.alive);
  if (!fogAlive) return "good";
  const livingGood = players.filter((p) => p.side === "good" && p.alive).length;
  return livingGood <= 2 ? "evil" : undefined;
}

function nightFalls(game: Game, night: number, ...events: GameEvent[]): ApplyResult {
  return accept({ ...game, phase: nightPhase(game.players, night) }, ...events, { type: "night-began", night });
}

/**
 * Resolves the Night's choices. A Foggy player's information waits for a Storyteller decision;
 * the Dawn comes once every such decision is made, so everyone gets their information at the same moment.
 */
function dawnBreaks(game: Game): ApplyResult {
  const { phase } = game;
  if (phase.kind !== "night") throw new Error("Dawn only breaks after a Night");
  const random = seededRandom(game.seed + phase.number);
  const { deaths, findings, spent, fogweaverTargetId } = resolveNight(game.players, phase.prompts, phase.choices, phase.number, random);
  const info: Record<string, NightInfo[]> = {};
  const decisions: PendingDecision[] = [];
  const misled = [...game.misled];
  for (const finding of findings) {
    if (finding.foggy) decisions.push(foggyInfoDecision(decisionId(game.decided.length + decisions.length), finding));
    else info[finding.playerId] = [...(info[finding.playerId] ?? []), finding.truth];
    if (!finding.foggy && finding.real) misled.push({ night: phase.number, playerId: finding.playerId, cause: "guise", told: finding.truth });
  }
  const resolution = fogweaverTargetId ? { deaths, info, spent, fogweaverTargetId } : { deaths, info, spent };
  const resolved = { ...game, phase: { ...phase, resolution }, decisions, misled };
  return decisions.length > 0 ? accept(resolved) : dawnComes(resolved);
}

/**
 * Why a command is refused while a decision is open: the same answer as outside the Night, so nobody
 * can tell that the Storyteller is deciding (a Guise, a Stranger's side, a Foggy player's information).
 */
function whileDeciding(command: Command): Rejection {
  return command.type === "night-action" || command.type === "omen" || command.type === "end-night" ? "not-night" : "not-day";
}

/** The Storyteller's pick for the open decision; only one of its listed options is accepted (ADR-0001). */
function decide(game: Game, id: string, optionId: string): ApplyResult {
  const [decision, ...rest] = game.decisions;
  if (!decision || decision.id !== id) return reject("unknown-decision");
  const next: Game = { ...game, decisions: rest, decided: [...game.decided, { decision, pickedOptionId: optionId }] };
  const event: GameEvent = { type: "decided", decisionId: id, optionId };
  if (decision.kind === "stranger-sides") {
    const option = decision.options.find((o) => o.id === optionId);
    if (!option) return reject("unknown-option");
    const players = next.players.map((p) => (p.id === option.evilStrangerId ? { ...p, side: "evil" as const } : p));
    return accept({ ...next, players }, event);
  }
  if (decision.kind === "guise") {
    const option = decision.options.find((o) => o.id === optionId);
    if (!option) return reject("unknown-option");
    const { playerId } = decision.context;
    return accept({ ...next, players: next.players.map((p) => (p.id === playerId ? { ...p, guise: option.id } : p)) }, event);
  }
  const option = decision.options.find((o) => o.id === optionId);
  if (!option) return reject("unknown-option");
  const { phase } = next;
  if (phase.kind !== "night" || !phase.resolution) throw new Error("Foggy information is decided only at Dawn");
  const { playerId, trueOptionId, realOptionId = trueOptionId } = decision.context;
  const { info } = phase.resolution;
  const resolution = { ...phase.resolution, info: { ...info, [playerId]: [...(info[playerId] ?? []), option.info] } };
  // Misled unless told the real answer (for the Hermit, any player who is not the Fog): by the Guise if
  // told what the Guise shows, else by the Fog.
  const told = option.info;
  const truthful = told.role === "hermit" ? findPlayer(next, told.notFogId)?.role.category !== "fog" : optionId === realOptionId;
  const misled: Misleading[] =
    truthful
      ? next.misled
      : [...next.misled, { night: phase.number, playerId, cause: optionId === trueOptionId ? "guise" : "foggy", told: option.info }];
  const withInfo = { ...next, misled, phase: { ...phase, resolution } };
  if (rest.length > 0) return accept(withInfo, event);
  const dawn = dawnComes(withInfo);
  return dawn.ok ? { ...dawn, events: [event, ...dawn.events] } : dawn;
}

/** The resolved Night's deaths and information take effect; then either a side wins or the Day begins. */
function dawnComes(game: Game): ApplyResult {
  const { phase } = game;
  if (phase.kind !== "night" || !phase.resolution) throw new Error("The Dawn needs a resolved Night");
  const { deaths, info, spent, fogweaverTargetId } = phase.resolution;
  const omenOf = (id: string) => (phase.prompts[id]?.role === "omen" ? (phase.choices[id] ?? undefined) : undefined);
  const afterNight = game.players.map((p) => {
    const omen = omenOf(p.id);
    return {
      ...p,
      ...(deaths.includes(p.id) && { alive: false }),
      ...(spent.includes(p.id) && { abilityUsed: true }),
      ...(omen !== undefined && { omen }),
    };
  });
  const omens = game.players.map((p) => omenOf(p.id)).filter((o) => o !== undefined);
  const dawn: Dawn = omens.length > 0 ? { deaths, omens } : { deaths };
  const players = succession(afterNight, phase.heirId);
  const nightInfo = { ...game.nightInfo };
  for (const [id, learned] of Object.entries(info)) nightInfo[id] = [...(nightInfo[id] ?? []), ...learned];
  const { fogweaverTargetId: _previousTarget, ...rest } = game;
  const after: Game = fogweaverTargetId ? { ...rest, fogweaverTargetId } : rest;
  const winner = winnerOf(players);
  if (winner) {
    return accept({ ...after, players, nightInfo, phase: { kind: "ended", winner, dawn } }, { type: "game-won", winner });
  }
  const day = phase.number;
  return accept(
    { ...after, players, nightInfo, phase: { kind: "day", number: day, dawn, nominations: [] } },
    { type: "day-began", day, deaths },
  );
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
      dawn: Dawn;
      nominations: Nomination[];
      /** The vote in progress; the viewer sees only their own ballot, if they cast one. */
      openVote?: { nominatorId: string; nomineeId: string; myBallot?: boolean };
    }
  | Ended;

/** What one player may know: their own role, the public table, and Evil teammates if Evil. */
export type PlayerView = {
  /**
   * `guise` only for a player with a Guise: the Good role they show. `formerRole` only for a player a
   * Succession made the Fog: the role they held before. `ghostVoteSpent` once a Ghost has cast their Ghost vote.
   */
  me: {
    id: string;
    name: string;
    role: RoleId;
    category: Category;
    side: KnownSide;
    guise?: RoleId;
    formerRole?: RoleId;
    ghostVoteSpent?: true;
  };
  players: PublicPlayer[];
  phase: PublicPhase;
  /** Only for Evil players. */
  evilTeam?: EvilTeam;
  /** The viewer's own Night prompt, while it is open; `chosen` once they have answered. */
  prompt?: NightPrompt & { chosen?: string | null };
  /** What the viewer has learned privately at Night so far. */
  nightInfo: NightInfo[];
  /** Only once the game is over, for everyone: the whole truth. */
  reveal?: Reveal;
};

/** What every player sees when the game is over: the Chronicle without the Storyteller's decision log. */
export type Reveal = Omit<Chronicle, "decisions">;

export function playerView(game: Game, playerId: string): PlayerView {
  const me = findPlayer(game, playerId);
  if (!me) throw new Error(`No player ${playerId} in this game`);
  const side = knownSide(me.role);
  const view: PlayerView = {
    me: {
      id: me.id,
      name: me.name,
      role: me.role.id,
      category: me.role.category,
      side,
      ...(me.guise && { guise: me.guise }),
      ...(me.formerRole && { formerRole: me.formerRole }),
      ...(me.ghostVoteSpent && { ghostVoteSpent: true as const }),
    },
    players: game.players.map(({ id, name, alive }) => ({ id, name, alive })),
    phase: publicPhase(game.phase, me.id),
    nightInfo: game.nightInfo[me.id] ?? [],
  };
  if (side === "evil") view.evilTeam = evilTeamOf(game);
  if (game.phase.kind === "ended") {
    const { decisions: _decisions, ...reveal } = chronicle(game);
    view.reveal = reveal;
  }
  if (game.phase.kind === "night") {
    const prompt = game.phase.prompts[me.id];
    const chosen = game.phase.choices[me.id];
    if (prompt) view.prompt = chosen === undefined ? prompt : { ...prompt, chosen };
  }
  return view;
}

function publicPhase(phase: Phase, viewerId: string): PublicPhase {
  if (phase.kind === "night") return { kind: "night", number: phase.number };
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

/** The Fog is the living one after a Succession; a dead Fog only once the game is over. */
function evilTeamOf(game: Game): EvilTeam {
  const fogs = game.players.filter((p) => p.role.category === "fog");
  const fog = fogs.find((p) => p.alive) ?? fogs[0];
  if (!fog) throw new Error("A game always has a Fog");
  const fogwalkerIds = game.players.filter((p) => p.role.category === "fogwalker").map((p) => p.id).sort();
  return { fogId: fog.id, fogwalkerIds };
}

/** The open Storyteller decision the game is waiting for, if any. */
export function pendingDecision(game: Game): PendingDecision | undefined {
  return game.decisions[0];
}

/** The Chronicle: the whole truth of a game, for the Storyteller and the Epilogue. */
export type Chronicle = {
  /** `formerRole` only for a player a Succession made the Fog. */
  players: (ChronicleEntry & { name: string; alive: boolean; formerRole?: RoleId })[];
  decisions: DecisionRecord[];
  misled: Misleading[];
};

export function chronicle(game: Game): Chronicle {
  return {
    players: game.players.map((p) => ({
      ...chronicleEntry(p, isFoggy(p, game.fogweaverTargetId)),
      name: p.name,
      alive: p.alive,
      ...(p.formerRole && { formerRole: p.formerRole }),
    })),
    decisions: game.decided,
    misled: game.misled,
  };
}
