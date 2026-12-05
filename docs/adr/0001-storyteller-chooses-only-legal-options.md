# The Storyteller only chooses among legal options offered by the engine

The Storyteller is a small local LLM (LM Studio), and it is the heart of the game: it decides who is Foggy and what false information they get, which side each Stranger is on, and how the morning is narrated. We decided that it never writes game state directly. The deterministic rules engine owns all state, computes the set of legal options at every decision point, and the Storyteller picks one of them (by id, via structured output) and writes narration. An invalid or missing pick falls back to a rule-defined default.

## Considered Options

- **LLM owns the state / free-form game master**: most "alive", but a small model will break rules, forget facts and cannot be tested.
- **Narration only, everything deterministic**: safe, but the game loses the judgement calls that make it exciting.

## Consequences

- Every place the rules leave a choice to the Storyteller must be modelled explicitly as a decision point with an enumerable option set.
- The whole game is testable with a mock Storyteller; the real model is only exercised in separate, slower evaluation runs.
