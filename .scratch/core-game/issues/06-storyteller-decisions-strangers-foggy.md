# 06: Storyteller decisions — Strangers and Foggy

**What to build:** The Storyteller starts making the game's judgement calls through the pending-decision mechanism of ADR-0001: when the rules leave a choice open, the engine pauses with a decision id, a kind, the context the Storyteller may see, the legal options and a default; the Room Server asks the Storyteller adapter (the scripted mock in this ticket) and applies its pick, or the default on failure. Decisions in this ticket: Stranger sides at setup (all Good, or exactly one Evil Stranger) and the answer a Foggy player gets (from the legal answers, which may include the true one). Trial roles: Wanderer (learns whether a chosen player is the Fog), Hermit (Night 1: learns one player who is not the Fog), Fogweaver (makes a chosen player Foggy until the next Night). An Evil Stranger is Foggy for the whole game.

**Blocked by:** 05 (Night — Night prompts, Fog attack and morning news).

**Status:** ready-for-agent

- [ ] The engine never resumes a pending decision except with one of its listed option ids; unknown ids are rejected.
- [ ] Stranger sides are decided at setup with at most one Evil Stranger; no player, including the Stranger, learns any Stranger's side.
- [ ] A Foggy player's information comes from a Storyteller decision and looks exactly like real information.
- [ ] An Evil Stranger is Foggy for the whole game.
- [ ] Fogweaver, Wanderer and Hermit work as in the spec, in the documented Night order.
- [ ] If the Storyteller errors or times out, the decision's default is applied and the game continues.
- [ ] Every Storyteller decision, its options and its pick are recorded in the Chronicle.
- [ ] The scripted mock Storyteller makes all default tests deterministic.
