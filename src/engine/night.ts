// The Night: who gets a Night prompt, and how the night's choices resolve.
import type { Category, RoleId, Side } from "./roles";

type NightPlayer = { id: string; role: { id: RoleId; category: Category }; side: Side; alive: boolean };

/** A Night prompt asking a player to choose one player. */
export type NightPrompt = { role: RoleId; choices: string[] };

/** Something a player learned privately at Night. */
export type NightInfo =
  | { night: number; role: "tracker"; targetId: string; side: Side }
  | { night: number; role: "wanderer"; targetId: string; isFog: boolean }
  | { night: number; role: "hermit"; notFogId: string };

/** Roles that are prompted at Night, in the order their actions resolve. */
const NIGHT_ORDER: { role: RoleId; fromNight: number }[] = [
  { role: "fogweaver", fromNight: 1 },
  { role: "guardian", fromNight: 2 },
  { role: "fog", fromNight: 2 },
  { role: "tracker", fromNight: 1 },
  { role: "wanderer", fromNight: 1 },
];

/** The Night prompts for this Night, keyed by player id. No role may choose itself. */
export function nightPrompts(players: NightPlayer[], night: number): Record<string, NightPrompt> {
  const living = players.filter((p) => p.alive);
  const prompts: Record<string, NightPrompt> = {};
  for (const step of NIGHT_ORDER) {
    if (night < step.fromNight) continue;
    for (const player of living.filter((p) => p.role.id === step.role)) {
      prompts[player.id] = { role: step.role, choices: living.filter((p) => p.id !== player.id).map((p) => p.id) };
    }
  }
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
};

export type NightOutcome = { deaths: string[]; findings: Finding[] };

/**
 * Resolves the Night in the fixed Night order; a player killed earlier in the order does not act.
 * `choices` holds each answered prompt's chosen player; prompts without a choice (timed out) do nothing.
 * `random` picks among true answers where the rules leave several (the Hermit's).
 */
export function resolveNight(
  players: NightPlayer[],
  prompts: Record<string, NightPrompt>,
  choices: Record<string, string>,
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
  const weavedId = choiceOf("fogweaver")?.targetId;
  const isFoggy = (id: string) => id === weavedId || isEvilStranger(byId(id));
  const findings: Finding[] = [];
  const found = (playerId: string, truth: NightInfo, answers: NightInfo[], falseAnswer: NightInfo) =>
    findings.push({ playerId, truth, foggy: isFoggy(playerId), answers, falseAnswer });

  const protectedId = choiceOf("guardian")?.targetId;
  const attack = choiceOf("fog");
  if (attack && attack.targetId !== protectedId) deaths.push(attack.targetId);

  const tracking = choiceOf("tracker");
  if (tracking) {
    const { targetId } = tracking;
    const answer = (side: Side): NightInfo => ({ night, role: "tracker", targetId, side });
    const side = byId(targetId).side;
    found(tracking.actor, answer(side), [answer("good"), answer("evil")], answer(side === "good" ? "evil" : "good"));
  }

  const wandering = choiceOf("wanderer");
  if (wandering) {
    const { targetId } = wandering;
    const answer = (isFog: boolean): NightInfo => ({ night, role: "wanderer", targetId, isFog });
    const isFog = byId(targetId).role.category === "fog";
    found(wandering.actor, answer(isFog), [answer(true), answer(false)], answer(!isFog));
  }

  const hermit = night === 1 ? players.find((p) => p.role.id === "hermit" && p.alive) : undefined;
  if (hermit) {
    const others = players.filter((p) => p.id !== hermit.id);
    const notFog = others.filter((p) => p.role.category !== "fog");
    const fog = others.find((p) => p.role.category === "fog")!;
    const answer = (p: NightPlayer): NightInfo => ({ night, role: "hermit", notFogId: p.id });
    found(hermit.id, answer(notFog[Math.floor(random() * notFog.length)]!), others.map(answer), answer(fog));
  }

  return { deaths, findings };
}

/** An Evil Stranger is Foggy for the whole game. */
function isEvilStranger(player: NightPlayer): boolean {
  return player.role.category === "stranger" && player.side === "evil";
}
