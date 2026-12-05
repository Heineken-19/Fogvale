// The Night: who gets a Night prompt, and how the night's choices resolve.
import type { RoleId, Side } from "./roles";

type NightPlayer = { id: string; role: { id: RoleId }; side: Side; alive: boolean };

/** A Night prompt asking a player to choose one player. */
export type NightPrompt = { role: RoleId; choices: string[] };

/** Something a player learned privately at Night. */
export type NightInfo = { night: number; role: "tracker"; targetId: string; side: Side };

/** Roles that are prompted at Night, in the order their actions resolve. */
const NIGHT_ORDER: { role: RoleId; fromNight: number; mayChooseSelf: boolean }[] = [
  { role: "guardian", fromNight: 2, mayChooseSelf: false },
  { role: "fog", fromNight: 2, mayChooseSelf: false },
  { role: "tracker", fromNight: 1, mayChooseSelf: false },
];

/** The Night prompts for this Night, keyed by player id. */
export function nightPrompts(players: NightPlayer[], night: number): Record<string, NightPrompt> {
  const living = players.filter((p) => p.alive);
  const prompts: Record<string, NightPrompt> = {};
  for (const step of NIGHT_ORDER) {
    if (night < step.fromNight) continue;
    for (const player of living.filter((p) => p.role.id === step.role)) {
      const choices = living.filter((p) => step.mayChooseSelf || p.id !== player.id).map((p) => p.id);
      prompts[player.id] = { role: step.role, choices };
    }
  }
  return prompts;
}

export type NightOutcome = { deaths: string[]; info: Record<string, NightInfo[]> };

/**
 * Resolves the Night in the fixed Night order; a player killed earlier in the order does not act. `choices` holds each answered prompt's chosen player;
 * prompts without a choice (timed out) do nothing.
 */
export function resolveNight(
  players: NightPlayer[],
  prompts: Record<string, NightPrompt>,
  choices: Record<string, string>,
  night: number,
): NightOutcome {
  const deaths: string[] = [];
  /** The answered prompt of a role, unless its player already died earlier in the Night order. */
  const choiceOf = (role: RoleId) => {
    const actor = Object.keys(prompts).find((id) => prompts[id]!.role === role && choices[id]);
    return actor && !deaths.includes(actor) ? { actor, targetId: choices[actor]! } : undefined;
  };
  const protectedId = choiceOf("guardian")?.targetId;
  const attack = choiceOf("fog");
  if (attack && attack.targetId !== protectedId) deaths.push(attack.targetId);

  const info: Record<string, NightInfo[]> = {};
  const tracking = choiceOf("tracker");
  if (tracking) {
    const target = players.find((p) => p.id === tracking.targetId)!;
    info[tracking.actor] = [{ night, role: "tracker", targetId: target.id, side: target.side }];
  }
  return { deaths, info };
}
