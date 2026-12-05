// Storyteller decisions (ADR-0001): the engine lists the legal options, the Storyteller picks one by id.
import type { Finding, NightInfo } from "./night";
import type { RoleId } from "./roles";

/** Stranger sides at setup: all Good, or exactly one named Stranger Evil. */
export type StrangerSidesDecision = {
  id: string;
  kind: "stranger-sides";
  context: { strangerIds: string[] };
  options: { id: string; evilStrangerId?: string }[];
  defaultOptionId: string;
};

/**
 * The answer a Foggy player gets from their ability; the true answer is one of the options. `realOptionId`
 * only when a Guise hides the examined player: the answer their true role or side would give.
 */
export type FoggyInfoDecision = {
  id: string;
  kind: "foggy-info";
  context: { playerId: string; trueOptionId: string; realOptionId?: string };
  options: { id: string; info: NightInfo }[];
  defaultOptionId: string;
};

/** The Guise of a Fogwalker who has one (the Masked), chosen once at setup among Good roles. */
export type GuiseDecision = {
  id: string;
  kind: "guise";
  context: { playerId: string };
  options: { id: RoleId }[];
  defaultOptionId: RoleId;
};

export type PendingDecision = StrangerSidesDecision | FoggyInfoDecision | GuiseDecision;

/** A decision as the Chronicle keeps it: what was offered and what was picked. */
export type DecisionRecord = { decision: PendingDecision; pickedOptionId: string };

export const ALL_GOOD = "all-good";

export function strangerSidesDecision(id: string, strangerIds: string[]): StrangerSidesDecision {
  return {
    id,
    kind: "stranger-sides",
    context: { strangerIds },
    options: [{ id: ALL_GOOD }, ...strangerIds.map((s) => ({ id: `evil:${s}`, evilStrangerId: s }))],
    defaultOptionId: ALL_GOOD,
  };
}

/** `guises` are the Good roles the player may show; the first is the default. */
export function guiseDecision(id: string, playerId: string, guises: RoleId[]): GuiseDecision {
  return { id, kind: "guise", context: { playerId }, options: guises.map((g) => ({ id: g })), defaultOptionId: guises[0]! };
}

/** A Foggy player's finding; by default they get a false answer. */
export function foggyInfoDecision(id: string, finding: Finding): FoggyInfoDecision {
  return {
    id,
    kind: "foggy-info",
    context: {
      playerId: finding.playerId,
      trueOptionId: answerId(finding.truth),
      ...(finding.real && { realOptionId: answerId(finding.real) }),
    },
    options: finding.answers.map((info) => ({ id: answerId(info), info })),
    defaultOptionId: answerId(finding.falseAnswer),
  };
}

function answerId(info: NightInfo): string {
  switch (info.role) {
    case "tracker":
      return info.side;
    case "wanderer":
      return info.isFog ? "fog" : "not-fog";
    case "herbalist":
      return info.roleId;
    case "hermit":
      return info.notFogId;
    case "eavesdropper":
      return "chronicle";
  }
}
