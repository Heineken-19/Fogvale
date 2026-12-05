# 13: LM Studio Storyteller and evaluation suite

**What to build:** The real Storyteller. An adapter calls LM Studio's OpenAI-compatible endpoint at a configured base URL and model (so it can run on another machine on the network), using JSON-schema structured output for decisions and a per-call timeout. It writes morning narration and the Epilogue in the room language, atmospheric but friendly. On any error, timeout or invalid pick, the game uses the decision default and template narration. Public narration receives only public facts; only the Epilogue sees the Chronicle. A separate, manually run evaluation suite measures legal-choice rate, valid structured output, narration samples in HU and EN, and latency, so models can be compared.

**Blocked by:** 06 (Storyteller decisions — Strangers and Foggy).

**Status:** ready-for-agent

- [ ] The base URL and model name come from configuration; nothing is hard-wired to localhost.
- [ ] Decisions use structured output constrained to the offered option ids.
- [ ] Timeouts, network errors and invalid output fall back to defaults/templates without stopping the game.
- [ ] Morning narration requests contain no hidden information (tested with a recording fake).
- [ ] The default test run never needs LM Studio; the evaluation suite runs only on demand.
- [ ] The evaluation suite reports legal-choice rate, valid-output rate, latency and sample narrations per model.

## Comments

**From ticket 06 (2026-12-05):** Foggy-information decisions are made between the Night's resolution and the Dawn. With a slow Storyteller, the Dawn would come later only on Nights where someone is Foggy, which hints at Foggy players. Make every Dawn wait for the Storyteller the same way (for instance, decide Foggy answers in the same call that writes the morning narration, which happens every Night), or pad the Dawn to a fixed delay.

**From ticket 07 (2026-12-05):** the same timing concern applies at setup: a Guise or Stranger-sides decision delays the first Night only when a Masked player or a Stranger is in play. Make the start of every game wait the same way (or pad it).
