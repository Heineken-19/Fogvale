import type { PendingDecision } from "../engine/game";

/** The Storyteller adapter: picks one option id for an open decision (ADR-0001). */
export interface Storyteller {
  decide(decision: PendingDecision): Promise<string>;
}

/**
 * The scripted mock Storyteller: always picks the decision's rule-defined default.
 * It stands in until the LM Studio Storyteller arrives, and keeps tests deterministic.
 */
export function scriptedStoryteller(): Storyteller {
  return { decide: async (decision: PendingDecision) => decision.defaultOptionId };
}
