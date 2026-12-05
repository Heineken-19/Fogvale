// Storyteller decisions (ADR-0001): the engine lists the legal options, the Storyteller picks one by id.
import type { Finding, NightInfo } from "./night";

/** Stranger sides at setup: all Good, or exactly one named Stranger Evil. */
export type StrangerSidesDecision = {
  id: string;
  kind: "stranger-sides";
  context: { strangerIds: string[] };
  options: { id: string; evilStrangerId?: string }[];
  defaultOptionId: string;
};

/** The answer a Foggy player gets from their ability; the true answer is one of the options. */
export type FoggyInfoDecision = {
  id: string;
  kind: "foggy-info";
  context: { playerId: string; trueOptionId: string };
  options: { id: string; info: NightInfo }[];
  defaultOptionId: string;
};

export type PendingDecision = StrangerSidesDecision | FoggyInfoDecision;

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

/** A Foggy player's finding; by default they get a false answer. */
export function foggyInfoDecision(id: string, finding: Finding): FoggyInfoDecision {
  return {
    id,
    kind: "foggy-info",
    context: { playerId: finding.playerId, trueOptionId: answerId(finding.truth) },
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
    case "hermit":
      return info.notFogId;
  }
}
