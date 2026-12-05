# The rules helper sees only the public rules and the asking player's own information

Any player can privately ask the Storyteller rules questions during a game. The rules-helper conversation is built from the public rules plus that one player's own role, side-free knowledge and private information, never from the Chronicle (the full true game state). A small local LLM cannot be trusted to keep a secret it has been shown, so the only reliable guarantee is that the secret is never in its context.

## Consequences

- The rules helper is a separate LLM call with its own context builder, not the Storyteller's game-running context.
- It may be unable to answer questions whose answer depends on hidden state; that is intended.
