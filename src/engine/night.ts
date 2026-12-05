// The Night: who gets a Night prompt, and how the night's choices resolve.
import { TRIAL_ROLES, type Category, type RoleId, type Side } from "./roles";

type NightPlayer = {
  id: string;
  role: { id: RoleId; category: Category };
  side: Side;
  alive: boolean;
  /** The Good role a player with a Guise shows to abilities that examine them. */
  guise?: RoleId;
  /** A once-per-game ability already spent. */
  abilityUsed?: boolean;
  /** The Omen a Ghost has left. */
  omen?: string;
};

/**
 * A Night prompt asking a player to choose one player; an optional prompt may be passed.
 * `heirChoices` only for the Fog when it may attack itself: the living Fogwalkers it may name as heir.
 */
export type NightPrompt = ChoicePrompt | OmenPrompt;
export type ChoicePrompt = { role: RoleId; choices: string[]; optional?: true; heirChoices?: string[] };
/** A Ghost's only Night prompt, until they have left their Omen: one word, or a pass. */
export type OmenPrompt = { role: "omen"; optional: true };

/** One player as the Chronicle shows them. */
export type ChronicleEntry = { id: string; role: RoleId; side: Side; foggy: boolean; guise?: RoleId };

/** Something a player learned privately at Night. */
export type NightInfo =
  | { night: number; role: "tracker"; targetId: string; side: Side }
  | { night: number; role: "wanderer"; targetId: string; isFog: boolean }
  | { night: number; role: "herbalist"; targetId: string; roleId: RoleId }
  | { night: number; role: "hermit"; notFogId: string }
  | { night: number; role: "eavesdropper"; chronicle: ChronicleEntry[] };

/** Roles that are prompted at Night, in the order their actions resolve. */
const NIGHT_ORDER: { role: RoleId; fromNight: number; oncePerGame?: true }[] = [
  { role: "fogweaver", fromNight: 1 },
  { role: "guardian", fromNight: 2 },
  { role: "fog", fromNight: 2 },
  { role: "tracker", fromNight: 1 },
  { role: "wanderer", fromNight: 1 },
  { role: "herbalist", fromNight: 1, oncePerGame: true },
];

/**
 * The Night prompts for this Night, keyed by player id. No role may choose itself, except the Fog while a
 * living Fogwalker can be named its heir; a once-per-game ability may wait. A Ghost who has left no Omen
 * gets an Omen prompt.
 */
export function nightPrompts(players: NightPlayer[], night: number): Record<string, NightPrompt> {
  const living = players.filter((p) => p.alive);
  const heirChoices = living.filter((p) => p.role.category === "fogwalker").map((p) => p.id);
  const prompts: Record<string, NightPrompt> = {};
  for (const step of NIGHT_ORDER) {
    if (night < step.fromNight) continue;
    for (const player of living.filter((p) => p.role.id === step.role && !(step.oncePerGame && p.abilityUsed))) {
      if (step.role === "fog" && heirChoices.length > 0) {
        prompts[player.id] = { role: step.role, choices: living.map((p) => p.id), heirChoices };
        continue;
      }
      const choices = living.filter((p) => p.id !== player.id).map((p) => p.id);
      prompts[player.id] = step.oncePerGame ? { role: step.role, choices, optional: true } : { role: step.role, choices };
    }
  }
  for (const ghost of players.filter((p) => !p.alive && p.omen === undefined)) prompts[ghost.id] = { role: "omen", optional: true };
  return prompts;
}

/**
 * What one player's ability found out tonight. A Foggy player's finding is not settled yet:
 * the Storyteller picks among `answers`, the legal answers (the true one included).
 */
export type Finding = {
  playerId: string;
  truth: NightInfo;
  foggy: boolean;
  answers: NightInfo[];
  /** The rule-defined default for a Foggy player: a false answer. */
  falseAnswer: NightInfo;
  /** Only when a Guise hides it: the answer the examined player's true role or side would give. */
  real?: NightInfo;
};

export type NightOutcome = {
  deaths: string[];
  findings: Finding[];
  /** Players who spent a once-per-game ability tonight. */
  spent: string[];
  /** The player the Fogweaver made Foggy tonight. */
  fogweaverTargetId?: string;
};

/**
 * Resolves the Night in the fixed Night order; a player killed earlier in the order does not act.
 * `choices` holds each answered prompt's chosen player, or null for a passed prompt; prompts without
 * a choice (timed out) do nothing. `random` picks among true answers where the rules leave several (the Hermit's).
 * Abilities that examine a player with a Guise see the Guise.
 */
export function resolveNight(
  players: NightPlayer[],
  prompts: Record<string, NightPrompt>,
  choices: Record<string, string | null>,
  night: number,
  random: () => number,
): NightOutcome {
  const deaths: string[] = [];
  /** The answered prompt of a role, unless its player already died earlier in the Night order. */
  const choiceOf = (role: RoleId) => {
    const actor = Object.keys(prompts).find((id) => prompts[id]!.role === role && choices[id]);
    return actor && !deaths.includes(actor) ? { actor, targetId: choices[actor]! } : undefined;
  };
  const byId = (id: string) => players.find((p) => p.id === id)!;
  const fogweaverTargetId = choiceOf("fogweaver")?.targetId;
  const findings: Finding[] = [];
  const found = (playerId: string, truth: NightInfo, answers: NightInfo[], falseAnswer: NightInfo, real?: NightInfo) =>
    findings.push({ playerId, truth, foggy: isFoggy(byId(playerId), fogweaverTargetId), answers, falseAnswer, ...(real && { real }) });

  const protectedId = choiceOf("guardian")?.targetId;
  const attack = choiceOf("fog");
  if (attack && attack.targetId !== protectedId) deaths.push(attack.targetId);

  const tracking = choiceOf("tracker");
  if (tracking) {
    const { targetId } = tracking;
    const answer = (side: Side): NightInfo => ({ night, role: "tracker", targetId, side });
    const side = seenAs(byId(targetId)).side;
    const realSide = byId(targetId).side;
    const real = realSide !== side ? answer(realSide) : undefined;
    found(tracking.actor, answer(side), [answer("good"), answer("evil")], answer(side === "good" ? "evil" : "good"), real);
  }

  const wandering = choiceOf("wanderer");
  if (wandering) {
    const { targetId } = wandering;
    const answer = (isFog: boolean): NightInfo => ({ night, role: "wanderer", targetId, isFog });
    const isFog = byId(targetId).role.category === "fog";
    found(wandering.actor, answer(isFog), [answer(true), answer(false)], answer(!isFog));
  }

  const spent: string[] = [];
  const herbalism = choiceOf("herbalist");
  if (herbalism) {
    const { targetId } = herbalism;
    const answer = (roleId: RoleId): NightInfo => ({ night, role: "herbalist", targetId, roleId });
    const roleId = seenAs(byId(targetId)).roleId;
    const realRole = byId(targetId).role.id;
    const roleIds = [...new Set(TRIAL_ROLES.map((r) => r.id))];
    const real = realRole !== roleId ? answer(realRole) : undefined;
    found(herbalism.actor, answer(roleId), roleIds.map(answer), answer(roleIds.find((r) => r !== roleId)!), real);
    spent.push(herbalism.actor);
  }

  const hermit = night === 1 ? players.find((p) => p.role.id === "hermit" && p.alive) : undefined;
  if (hermit) {
    const others = players.filter((p) => p.id !== hermit.id);
    const notFog = others.filter((p) => p.role.category !== "fog");
    const fog = others.find((p) => p.role.category === "fog")!;
    const answer = (p: NightPlayer): NightInfo => ({ night, role: "hermit", notFogId: p.id });
    found(hermit.id, answer(notFog[Math.floor(random() * notFog.length)]!), others.map(answer), answer(fog));
  }

  const eavesdropper = night === 1 ? players.find((p) => p.role.id === "eavesdropper" && p.alive) : undefined;
  if (eavesdropper) {
    // The glimpse of the Chronicle is always true: there is no legal false Chronicle to offer.
    const chronicle = players.map((p) => chronicleEntry(p, isFoggy(p, fogweaverTargetId)));
    const truth: NightInfo = { night, role: "eavesdropper", chronicle };
    findings.push({ playerId: eavesdropper.id, truth, foggy: false, answers: [truth], falseAnswer: truth });
  }

  return fogweaverTargetId ? { deaths, findings, spent, fogweaverTargetId } : { deaths, findings, spent };
}

/** How a player looks to an ability that examines them: a player with a Guise shows it, a Good role. */
function seenAs(player: NightPlayer): { side: Side; roleId: RoleId } {
  return player.guise ? { side: "good", roleId: player.guise } : { side: player.side, roleId: player.role.id };
}

export function chronicleEntry(player: NightPlayer, foggy: boolean): ChronicleEntry {
  const entry: ChronicleEntry = { id: player.id, role: player.role.id, side: player.side, foggy };
  return player.guise ? { ...entry, guise: player.guise } : entry;
}

/** Foggy: an Evil Stranger for the whole game, and the Fogweaver's target until the next Night. */
export function isFoggy(player: NightPlayer, fogweaverTargetId: string | undefined): boolean {
  return player.id === fogweaverTargetId || (player.role.category === "stranger" && player.side === "evil");
}
