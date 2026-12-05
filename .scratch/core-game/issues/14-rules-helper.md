# 14: Rules helper

**What to build:** Any player can privately ask the Storyteller a rules question at any time. Per ADR-0002, the helper's context is built only from the public rules and the asking player's own view, never the Chronicle; it answers in the room language. If the LLM is unavailable, the player gets a friendly "the Storyteller cannot answer right now" message.

**Blocked by:** 13 (LM Studio Storyteller and evaluation suite), 03 (Room language (HU/EN)).

**Status:** ready-for-agent

- [ ] A player can open a private rules-question panel and get an answer in the room language.
- [ ] The context sent to the LLM contains only the public rules and that player's own view (tested with a recording fake).
- [ ] Questions and answers are visible only to the asking player.
- [ ] An unavailable LLM gives a friendly message, not an error.
