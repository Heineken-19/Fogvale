# Ködfalva

An original browser social-deduction game for 5–16 friends playing remotely in rooms (voice happens outside the game, e.g. Discord). An AI Storyteller wakes players at night, narrates, and keeps the game exciting; it also answers rules questions. All players are human: no AI players. Hungarian and English. Domain vocabulary: `GLOSSARY.md`. The LLM runs locally via LM Studio (OpenAI-compatible API).

## Agent skills

### Issue tracker

Issues and specs live as local markdown files under `.scratch/<feature>/`. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five-role vocabulary (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) as a `Status:` line in each issue file. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` + `docs/adr/` at the repo root. See `docs/agents/domain.md`.
