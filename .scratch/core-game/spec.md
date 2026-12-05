# Spec: Ködfalva core game (rules engine, rooms, Storyteller)

Status: ready-for-agent

## Problem Statement

I want to play a hidden-role social-deduction game with 5–16 friends who are not in the same room. Games of this kind live or die on the game master: someone has to know every rule, wake players secretly at night, track who is lying and who is misled, keep the tempo, and make judgement calls that keep the game close and exciting. Nobody in my group wants to sit out as game master, and doing it by hand over a video call is slow and leaks secrets. I want a browser game where an AI Storyteller does that job, so every friend can play, while we talk to each other on Discord.

## Solution

Ködfalva is a browser game. One friend (the Host) creates a room, picks Hungarian or English, and shares an invite link. Everyone joins with a name, no account. When the game starts, each player privately sees their role. The game alternates Night and Day:

- At Night, a player whose role gives them information or a choice sees a private Night prompt on their own screen; everyone else just sees that the Night is in progress. The engine resolves all actions and the Storyteller narrates the morning.
- By Day, players talk on Discord; the game handles Nominations, timed votes and the Execution.

The Evil side (the Fog, a killer, plus Fogwalkers) hides among the Good side (Woodfolk, plus Strangers whose side is secret even to themselves). Good wins when the Fog dies without a Succession; Evil wins when at most two Good players are alive. Dead players become Ghosts who keep reasoning with the living and get one Ghost vote and one Omen.

The Storyteller is a local LLM running in LM Studio. It never changes the game itself (ADR-0001): the rules engine offers it the legal options at every open decision (who a Stranger sides with, what false information a Foggy player gets, which Guise a disguised player shows) and it picks one with the goal of a close, fair, atmospheric, non-scary game. It writes the narration in the room's language. Players can privately ask it rules questions; that helper sees only the public rules and the asking player's own information (ADR-0002). When the game ends, an Epilogue reveals the whole Chronicle.

This spec delivers the full game loop with a small set of **trial roles** that exercise every mechanism. The final role set gets its own spec.

## User Stories

### Rooms and joining

1. As a Host, I want to create a room with one click, so that I can start organizing a game quickly.
2. As a Host, I want the room to have a short code and a shareable invite link, so that I can paste it into our Discord.
3. As a player, I want to join a room by opening the invite link or typing the code, so that I do not need an account.
4. As a player, I want to enter a display name when I join, so that my friends recognise me.
5. As a player, I want to be told if my chosen name is already taken in the room, so that two players are never confused.
6. As a player, I want to see everyone currently in the lobby, so that I know who we are waiting for.
7. As a Host, I want to choose the room language (Hungarian or English), so that all narration and texts are in our language.
8. As a player, I want every interface text, role text and narration in the room language, so that nobody is mixed between languages.
9. As a Host, I want to see which Role set the game drew for the current player count, so that I know what is in play before starting.
10. As a Host, I want to redraw or edit the Role set within the distribution rules, so that we can try specific roles.
11. As a Host, I want to adjust the Night prompt, Day discussion and vote timers, so that the tempo suits our group.
12. As a Host, I want the Start button enabled only with 5–16 players, so that we never start an invalid game.
13. As a Host, I want to remove a player from the lobby, so that a mistaken join can be fixed.
14. As a player, I want the Host to be an ordinary player during the game, so that hosting gives no unfair knowledge.

### Setup

15. As a player, I want the game to draw roles according to the distribution table for our player count, so that the sides are balanced.
16. As a player, I want to privately see my role, its ability text and my side when the game starts, so that I know how to play.
17. As a Stranger, I want to see that I am a Stranger with an unknown side, so that I understand I might be playing for either side.
18. As the Fog, I want to learn which players are Fogwalkers, so that I can coordinate with them.
19. As a Fogwalker, I want to learn who the Fog and the other Fogwalkers are, so that I can protect the Fog.
20. As an Evil player, I want not to learn the abilities of my teammates, so that we have to talk to each other secretly.
21. As an Evil player, I want not to learn which Stranger (if any) is Evil, so that the Stranger stays a real unknown.
22. As a player, I want the Storyteller to decide each Stranger's side at the start, with at most one Evil Stranger, so that the game stays balanced.

### Night

23. As a player whose role acts tonight, I want a private Night prompt that lets me pick the required player(s), so that I can use my ability.
24. As a player whose role learns something tonight, I want the information to appear privately on my screen, so that only I see it.
25. As a player with nothing to do tonight, I want a neutral "the Night is in progress" screen, so that others cannot tell from my behaviour whether I have a Night ability.
26. As a player, I want a visible countdown on my Night prompt, so that I know how long I have.
27. As a player who did not answer in time, I want my ability to be skipped rather than chosen for me, so that the game never acts in my name.
28. As a player, I want the Night to end as soon as everyone with a Night prompt has answered or the timer runs out, so that Nights stay short even with 16 players.
29. As a player, I want abilities to be resolved in a fixed, documented order, so that the outcome is predictable from the rules.
30. As the Fog, I want no attack on the first Night, so that the first morning is about information, not a death.
31. As the Fog, I want to attack any living player from the second Night on, including a Fogwalker, so that I can bluff.
32. As the Fog, I want to be able to attack myself and name a living Fogwalker as my heir, so that I can pass the Fog in a tight spot.
33. As the new Fog after a Succession, I want to be told privately that I am now the Fog, so that I can continue the attack.
34. As a Ghost, I want my only Night prompt to be the option to leave my one Omen, so that I can still influence the game once.

### Information, Foggy and Guise

35. As a player whose ability gives information, I want true information when I am not Foggy, so that careful reasoning pays off.
36. As a Foggy player, I want my information to look exactly like real information, so that I cannot tell I was misled.
37. As the Storyteller, I want the engine to list the legal false answers for a Foggy player, so that I can pick one that keeps the game close.
38. As an Evil Stranger, I want to be Foggy for the whole game, so that my information unknowingly helps Evil.
39. As a Fogwalker with a Guise, I want Good abilities that examine me to see a Good role that is not in play, chosen by the Storyteller, so that I can hide in the fog.
40. As a Good player, I want a Guise to be consistent within a game, so that the deduction remains fair.

### Morning and Day

41. As a player, I want a morning narration in the room language telling who died in the Night, without revealing their role or side, so that deduction stays open.
42. As a player, I want the narration to include any Omen word verbatim, so that Ghost messages reach the living.
43. As a player, I want the narration to be atmospheric but friendly, not horror, so that the game stays light among friends.
44. As a living player, I want to nominate another living player once per Day, so that I can push for an Execution.
45. As a player, I want each player to be nominatable at most once per Day, so that the Day cannot loop.
46. As a player, I want a short timed vote after each Nomination with all votes revealed at once, so that nobody waits to copy others.
47. As a Ghost, I want to spend my single Ghost vote on any Nomination, so that I can still help my side.
48. As a Ghost, I want my Ghost vote to be spent whether or not that Nomination leads to an Execution, so that the rule is simple.
49. As a player, I want the Day to end with the Execution of the most-voted player, if that count is at least half of the living players, so that only a real majority kills.
50. As a player, I want a tie or too few votes to mean no Execution, so that a split table protects everyone.
51. As a Host, I want to extend or end the Day, so that we can adapt to the discussion.
52. As a player, I want a visible Day timer, so that I know how much discussion time is left.

### Death, Ghosts, Succession and winning

53. As a dead player, I want to become a Ghost who still sees the public game, so that I stay part of it.
54. As a player, I want the Fog's death to end the game with a Good win, unless a Succession happens, so that the win condition is clear.
55. As an Heir Fogwalker, I want to become the Fog automatically when the Fog dies other than by its own attack, so that Evil survives an Execution of the Fog.
56. As a player, I want the game to simply continue (without revealing why) after a Succession, so that the table has to work it out.
57. As a player, I want Evil to win the moment at most two Good players are alive, so that the end is clear.
58. As a player, I want win conditions checked after every death, so that the game ends at the right moment.

### End of game

59. As a player, I want to see every role, side, Guise and Foggy status when the game ends, so that we can talk it through.
60. As a player, I want the Storyteller's Epilogue explaining who was misled when, so that the reveal is fun.
61. As a Host, I want to start a new game in the same room with the same players, so that we can play again quickly.

### Connection

62. As a player who lost connection, I want to rejoin with the same link and get my seat, role and all my private information back, so that a network hiccup does not ruin my game.
63. As a player, I want the game to keep running while someone is disconnected, so that one person cannot stall everyone.
64. As a player, I want to see who is currently disconnected, so that we know why someone is silent.

### Storyteller and rules helper

65. As a player, I want to privately ask the Storyteller a rules question at any time, so that I do not need to read a rulebook.
66. As a player, I want the rules helper never to reveal anything I am not entitled to know, so that the game stays fair.
67. As a player, I want the game to keep working with plain template narration if the LLM is slow or unavailable, so that a model problem never stops a game.
68. As a Host, I want to point the game at an LM Studio server on another machine on our network, so that the GPU computer can host the model.
69. As a developer, I want every Storyteller decision and its options logged in the Chronicle, so that I can review its choices after a game.

## Implementation Decisions

### Shape

- TypeScript throughout. Web client: React (Vite). Server: Node with Socket.IO. Tests: Vitest.
- Three deep modules with small interfaces: the **Rules Engine**, the **Room Server** and the **Storyteller adapter**. The web client is a thin view over per-player views pushed by the Room Server.
- No accounts and no database. Game state lives in server memory; a server restart ends running games. A player is identified by a random player token stored in the browser, issued on join and used to rejoin.
- The room language is fixed per room (HU or EN). Code and documents use the English glossary terms; Hungarian names are display text only.

### Rules Engine

- Pure and synchronous: no I/O, no clock, no LLM. All randomness comes from a seed in the game config, so a game replays identically from the same seed and commands.
- Interface (conceptual):
  - create a game from a config (players, language, Role set, timers, seed);
  - apply one command to the state, returning the new state and the resulting events, or a rejection with a reason;
  - produce the view for one player (only what that player may know), the public view, and the Chronicle.
- Commands: start game, Night action (player choice), Omen submission, Nomination, vote, Ghost vote, prompt timeout, Day end (timer or Host), Storyteller decision.
- The engine never waits. When the rules leave a choice to the Storyteller, the engine enters a **pending decision**: an id, a kind, the context the Storyteller may see, a list of legal options (each with an id), and a rule-defined default option. The game resumes only on a Storyteller-decision command naming one of those option ids; an unknown id is rejected (ADR-0001).
- Decision kinds in this spec: Stranger sides at setup (all Good, or exactly one named Stranger Evil); the false answer for a Foggy player's information; the Guise of a disguised Fogwalker (chosen once, among Good roles not in play).
- Role distribution (Woodfolk / Stranger / Fogwalker / Fog):

  | Players | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Woodfolk | 3 | 3 | 5 | 5 | 5 | 7 | 7 | 7 | 9 | 9 | 9 | 10 |
  | Stranger | 0 | 1 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 | 2 |
  | Fogwalker | 1 | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 | 3 | 3 |
  | Fog | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

- Phases: Setup → Night 1 → Day 1 → Night 2 → … until a win. No Fog attack on Night 1.
- Night: every player with something to do gets a Night prompt at the same moment. The Night closes when all prompts are answered or timed out; a timed-out prompt means the ability is not used (for the Fog: no attack). Actions resolve in a fixed order listed with the roles. An ability that needs an earlier result uses a second prompt wave within the same Night.
- Day: each living player may nominate once; each player may be nominated once. A vote lasts the vote timer; votes are revealed together. A Ghost may add their single Ghost vote to any one Nomination, spending it. At Day end, the most-voted player is executed if their count is at least half of the living players (rounded up); a tie for most votes means no Execution.
- Deaths never reveal role or side. Win check after every death: Fog dead and no Succession → Good wins; living Good players ≤ 2 → Evil wins.
- Succession: if the Fog attacks itself, it must name a living Fogwalker, who becomes the Fog and loses their old ability. If the Fog dies any other way and a living Heir exists, the Heir becomes the Fog. Otherwise no Succession.
- An Evil Stranger is Foggy for the whole game. A Foggy player's information comes from a Storyteller decision over the legal false answers; the engine may also offer the true answer as an option, so Foggy is "may be false", not "always false".
- An Omen is one word, checked by the engine (length, characters, a word blocklist) before acceptance; rejected words can be resubmitted within the same prompt.
- **Trial roles** (provisional names, replaced by the role spec) to exercise every mechanism; Woodfolk roles may repeat, so the trial pool covers every player count:
  - Woodfolk: *Tracker*, each Night chooses a player and learns Good or Evil; *Guardian*, each Night from Night 2 chooses another player, and the Fog's attack on them fails; *Herbalist*, once per game at Night chooses a player and learns their role; *Woodcutter*, no ability, may repeat.
  - Strangers: *Wanderer*, each Night chooses a player and learns whether they are the Fog; *Hermit*, on Night 1 learns one player who is not the Fog.
  - Fogwalkers: *Fogweaver*, each Night chooses a player, who is Foggy until the next Night; *Masked*, has a Guise; *Heir*, the Heir; *Eavesdropper*, on Night 1 sees a snapshot of the Chronicle.
  - Fog: attacks one player each Night from Night 2 (itself allowed, naming an heir).
- Night order for trial roles: Fogweaver → Guardian → Fog → Tracker → Wanderer → Herbalist → Hermit / Eavesdropper (Night 1 only) → Omen.

### Room Server

- Owns rooms (short code, invite link, lobby, Host, language, timers, Role set), the player tokens, the clock (timers become timeout / Day-end commands), and the flow between engine and Storyteller: when the engine has a pending decision, the server asks the Storyteller adapter, then applies the decision (or the default on failure or timeout).
- After every applied command, it pushes to each connected socket only that player's view; there is no broadcast of engine state.
- Disconnected players keep their seat; the game does not pause. Rejoining with the player token restores the full private view.

### Storyteller adapter

- One interface used by the Room Server, with three operations: **decide** (pending decision → one option id), **narrate** (narration request → text), and **answer a rules question** (public rules + one player's own view + question → text).
- Narration requests carry only the facts that text is allowed to reveal: public facts for morning narration (who died, Omens to include verbatim), the full Chronicle only for the Epilogue.
- The rules helper is a separate call whose context is built from the public rules and the asking player's own view only, never the Chronicle (ADR-0002).
- The LM Studio implementation calls the OpenAI-compatible endpoint at a configured base URL and model name, uses structured (JSON-schema) output for decisions, and applies a per-call timeout. On error, timeout or an invalid option, the Room Server uses the decision's default option, and the Storyteller adapter falls back to template narration in the room language.
- Prompt style: the Storyteller aims for a close, fair game, never targets one player out of spite, and keeps a mysterious but friendly tone.
- A scripted mock implementation (fixed answers per decision kind, deterministic narration) is used everywhere except the evaluation suite.

## Testing Decisions

- Good tests exercise external behaviour through a module's public interface: commands in, events and views out. They never assert on internal state shapes or private helpers, so the engine can be refactored freely.
- **Rules Engine (primary seam):** scenario tests that build a seeded game, apply a scripted sequence of commands (including Storyteller decisions) and assert on events, per-player views and the winner. Cover: distribution for every player count, setup knowledge for each side, Night prompts and timeouts, resolution order, Foggy and Guise, Stranger sides, Nomination and voting rules, Ghost vote, Omen, Succession (both paths), both win conditions, and that no player view contains information that player may not have.
- **Room Server:** tests that start the server in-process and drive it with several real Socket.IO clients and the mock Storyteller: room creation, join and name clash, language, Host controls and timers (with a controllable clock), reconnect with a token, LLM failure falling back to defaults, and above all that no client ever receives another player's secret data.
- **Storyteller evaluation suite:** a separate, manually run suite against a live LM Studio, measuring legal-choice rate, valid structured output, narration quality in HU and EN (spot-checked by a human), and latency per model. Not part of the default test run.
- A couple of browser smoke tests may come later; rules are not tested through the browser.
- Prior art: none; this is a greenfield repository.

## Out of Scope

- The final role set (names, abilities, texts); trial roles stand in for it.
- AI players. All players are human.
- In-game chat, whispers or voice; players use Discord.
- Accounts, persistence, game history across server restarts.
- Spectators who are not players.
- Storyteller-invented events beyond the defined decision points.
- Neutral third sides, Strangers that change sides during a game.
- Public hosting, scaling and anti-cheat beyond never sending secrets to the wrong client.
- Mobile apps (the web client should still be usable on a phone browser).

## Further Notes

- Vocabulary follows `GLOSSARY.md`; decisions follow ADR-0001 (the Storyteller only picks legal options) and ADR-0002 (the rules helper never sees the Chronicle).
- The development laptop has no NVIDIA GPU; LM Studio runs on the RTX 4060 machine and is reached over the network. All default tests must pass without it.
- Model choice (e.g. Gemma 3 12B or Qwen3 8B, quantised for 8 GB VRAM) is settled by the evaluation suite, not by this spec.
- The game, its names, roles and texts must stay original to Ködfalva.
