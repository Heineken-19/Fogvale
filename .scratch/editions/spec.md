# Spec: Editions (Ködfalva and Widow's Watch on one engine)

Status: needs-triage

## Problem Statement

We have a working engine for Ködfalva and a draft of a second setting, Widow's Watch (a ship whose crew hunts a drowned captain hiding among them; draft roles in `roles.md`). We want both in the same app and the same code: the Host picks which one the room plays. Today the engine, protocol and code are written in Ködfalva words (Fog, Fogwalker, Woodfolk, Foggy), there is a single role list, and the client has one text set per language, so a second setting has nowhere to live.

## Solution

An **Edition** is a playable setting: a role catalogue, a distribution table, the categories it uses, display texts in every room language and a Storyteller style. The app is still called Ködfalva; it ships two Editions, Ködfalva (the current game) and Widow's Watch. In the lobby the Host chooses the Edition next to the language; every lobby shows it; it is fixed once a game starts. All rules machinery (phases, prompts, Storyteller decisions, Succession, Ghosts, secrecy) is shared. The engine and code speak a neutral vocabulary; each Edition supplies the names players see (ADR-0003).

## User Stories

1. As a Host, I want to choose the Edition in the lobby, so that we can play the setting we are in the mood for.
2. As a player, I want to see the chosen Edition in the lobby, so that I know what we are about to play.
3. As a player, I want every role name, role text, side and term in the chosen Edition's words and in the room language, so that the setting feels whole.
4. As a player, I want the Storyteller to narrate in the chosen Edition's tone and setting, so that a ship game does not talk about fog in the woods.
5. As a Host, I want the Role set drawn and editable from the chosen Edition's roles only, so that the two settings never mix.
6. As a player, I want the rules helper to explain the chosen Edition's rules, so that my questions get answers about the roles in play.
7. As a developer, I want the engine to use neutral terms, so that adding an Edition never changes shared code words.

## Implementation Decisions

- **Neutral engine vocabulary** (proposal, to be confirmed in ticket 01):

  | Engine term | Ködfalva display (EN / HU) | Widow's Watch display (EN) |
  |---|---|---|
  | Good / Evil | Good / Jó, Evil / Gonosz | Crew / Deep |
  | Leader | Fog / Köd | The Drowned |
  | Accomplice | Fogwalker / Ködjáró | Mutineer |
  | Commoner | Woodfolk / Erdőlakó | Hand |
  | Stranger | Stranger / Jövevény | (not used) |
  | Burdened | (not used) | Landsman |
  | Unreliable | Foggy / Ködös | Addled |
  | Night / Day | Night / Éjszaka, Day / Nappal | Middle Watch / Day Watch |
  | Execution | Execution / Kivégzés | Cast Overboard |
  | Storyteller | Storyteller / Mesélő | Captain |

  Terms that are already neutral (Guise, Succession, Heir, Ghost, Ghost vote, Omen, Nomination, Dawn, Chronicle, Role set, Room, Host…) stay; an Edition may still give them its own display name.
- **Edition module**: one module per Edition under `src/editions/<id>/`, giving its id, role catalogue (id, category, repeatable, ability), distribution table for 5–16 players, Night order, display texts (HU and EN, typed against one shared `EditionTexts` type so a missing key fails the build and a test), and Storyteller style text. Shared UI texts (buttons, lobby, timers) stay in `src/client/text.ts` / `textEn.ts`.
- **Engine**: `startGame` takes the Edition id in its config and draws from that Edition's catalogue; role ids are unique across Editions. Role abilities are engine code; an Edition's catalogue references them.
- **Burdened**: a new engine category: a Good player whose role has a drawback, who knows their side (unlike a Stranger). Used by Widow's Watch only.
- **Room Server**: the room holds an Edition (default Ködfalva); `lobby:edition` (Host only, lobby only, known Edition only) changes it and redraws the Role set; every lobby view shows it.
- **Storyteller adapter**: narration and rules-helper calls carry the Edition's style text and public rules; decisions are unchanged (ADR-0001, ADR-0002).
- **Widow's Watch role set**: `roles.md` is a draft only. Before implementation it must be reworked so that every name and mechanic is original (several draft roles mirror existing games' roles almost exactly), aligned with the engine's win rule (Evil wins at ≤ 2 living Good, so a "three seats alive" ability can never trigger), and given HU names.

## Testing Decisions

- The vocabulary rename is a pure refactor: the full existing suite passes unchanged in behaviour.
- Rules Engine: a game started with each Edition deals only that Edition's roles, per its distribution table, for every player count; Burdened players know they are Good.
- Room Server: Edition selection (Host only, refused after start, unknown Edition refused), every client sees it, and no view carries another Edition's texts or any secret.
- A text test fails if any Edition lacks a key in any room language.

## Out of Scope

- Mixing roles from two Editions in one game.
- Editions made by players, or loaded at runtime.
- A separate app name or branding per Edition.

## Further Notes

- Depends on core-game tickets 08–12 being merged: the rename touches every file, so it must run when no core-game branch is open.
- Core-game tickets 12 (Role set), 13 (LM Studio Storyteller) and 14 (rules helper) become Edition-aware through this spec.
