# 06: Storyteller decisions — Strangers and Foggy

**What to build:** The Storyteller starts making the game's judgement calls through the pending-decision mechanism of ADR-0001: when the rules leave a choice open, the engine pauses with a decision id, a kind, the context the Storyteller may see, the legal options and a default; the Room Server asks the Storyteller adapter (the scripted mock in this ticket) and applies its pick, or the default on failure. Decisions in this ticket: Stranger sides at setup (all Good, or exactly one Evil Stranger) and the answer a Foggy player gets (from the legal answers, which may include the true one). Trial roles: Wanderer (learns whether a chosen player is the Fog), Hermit (Night 1: learns one player who is not the Fog), Fogweaver (makes a chosen player Foggy until the next Night). An Evil Stranger is Foggy for the whole game.

**Blocked by:** 05 (Night — Night prompts, Fog attack and morning news).

**Status:** ready-for-agent

- [x] The engine never resumes a pending decision except with one of its listed option ids; unknown ids are rejected.
- [x] Stranger sides are decided at setup with at most one Evil Stranger; no player, including the Stranger, learns any Stranger's side.
- [x] A Foggy player's information comes from a Storyteller decision and looks exactly like real information.
- [x] An Evil Stranger is Foggy for the whole game.
- [x] Fogweaver, Wanderer and Hermit work as in the spec, in the documented Night order.
- [x] If the Storyteller errors or times out, the decision's default is applied and the game continues.
- [x] Every Storyteller decision, its options and its pick are recorded in the Chronicle.
- [x] The scripted mock Storyteller makes all default tests deterministic.

## Comments

**Implemented (2026-12-05):** all criteria met. The Rules Engine keeps a queue of open Storyteller decisions (id, kind, context, options, default); while one is open every other command is refused, and `decide` accepts only a listed option id (`unknown-option`, `unknown-decision`). A game with Strangers opens with a Stranger-sides decision (default: all Good). At Dawn, each Foggy player's finding becomes a Foggy-information decision whose options are the legal answers, the true one included (default: a false answer); the Day begins only when all are decided. The Room Server asks a Storyteller adapter (the scripted mock, always the default, until ticket 13); an error, a timeout (15 s) or an unknown pick applies the default. Every decision and its pick is in the Chronicle (`chronicle(game)`). Night order: Fogweaver → Guardian → Fog → Tracker → Wanderer → Hermit (Night 1).
Choices and limits:
- Secrecy: while a resolved Night waits for Foggy information the server sends no update, and commands are refused exactly as after any Night. The remaining signal is timing (a slow Storyteller delays the Dawn only when someone is Foggy); see ticket 13.
- The Tracker learns an Evil Stranger's true side (Evil): "true Good/Evil information" in the spec.
- The Hermit's true answer, when several non-Fog players qualify, is picked by the seeded engine, not by the Storyteller; only Foggy answers are Storyteller decisions, as this ticket lists.
- Fogweaver's Foggy covers the information resolved that same Night (no Day abilities exist yet). Foggy status in the Chronicle comes with the Eavesdropper (07) / Epilogue (10).
