# Ködfalva (English name: Fogvale)

An original browser social-deduction game for 5–16 friends playing remotely in rooms (voice happens outside the game, e.g. Discord). An AI Storyteller wakes players at night, narrates, and keeps the game exciting; it also answers rules questions. All players are human: no AI players. Hungarian and English. Domain vocabulary: `GLOSSARY.md`. The LLM runs locally via LM Studio (OpenAI-compatible API).

## Ground rules

- **Original**: every name, role, rule text and picture is Ködfalva's own; the game is in the Blood on the Clocktower genre but borrows nothing from it or any other existing game.
- **Secrecy** is the core invariant. Each client receives only its own player's view (`playerView`). Nothing a player can observe (an update, its timing, a missing countdown, a rejection reason) may reveal a role, side, Guise, Foggy status or an open Storyteller decision. Check every change for leaks and cover them with Room Server tests.
- The Storyteller only picks among the legal options the engine offers (ADR-0001); the rules helper sees only the public rules and the asking player's own information (ADR-0002). ADRs live in `docs/adr/`.
- Code, tests, UI texts and docs use the `GLOSSARY.md` terms; its _Avoid_ words stay out.

## Code map

- `src/engine`: Rules Engine, pure and seeded: `startGame`, `apply(game, command)`, `playerView`, `chronicle`. Test helpers: `src/engine/testing.ts`.
- `src/server`: Room Server (Socket.IO), `GameSession` (timers through an injectable `Clock`), Storyteller adapter. Tests drive real Socket.IO clients through `src/server/testkit.ts` with a `ManualClock`.
- `src/shared/protocol.ts`: socket events. `src/client`: React UI; every display text lives in `src/client/text.ts`.

## Workflow

- The spec is `.scratch/core-game/spec.md`; tickets are `.scratch/core-game/issues/NN-<slug>.md`, each with a `Blocked by:` line. A ticket is done when all its boxes are ticked and an `**Implemented (date):**` comment is appended under `## Comments`.
- Work a ticket with `/mattpocock-skills:implement <ticket path>`: TDD at the two seams (the Rules Engine API; the Room Server with real clients and the `ManualClock`), then a Standards + Spec review of `git diff`, then one commit named `Ticket NN: <title>`.
- Several people share this repo: claim a ticket by adding `Claimed by: <name>` under its `Status:` line, work on a branch `ticket-NN-<slug>`, and merge through a pull request.
- Done means `npm run typecheck`, `npm test` and `npm run build` all pass.

## Gotchas

- **Windows**: run Vitest from PowerShell. Under Git Bash it fails every file with "failed to find the runner / current suite" or "reading 'config'", even for a trivial test. The same error appears when its output is piped into `head`; write the output to a log file instead.
- Engine games are dealt from a seed: get a game with given roles from `seedWith(count, roles, without)`, and decide its setup decisions (Stranger sides, Guise) with `withDefaults` before sending Night commands.
- LM Studio may run on another machine. If its server listens only on localhost, expose it with a Windows `netsh interface portproxy` rule plus an inbound firewall rule for that port.

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
