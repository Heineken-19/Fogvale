// Helpers shared by Rules Engine tests.
import { apply, pendingDecision, startGame, type Category, type ChoicePrompt, type Command, type Game, type NightPrompt, type RoleId } from "./game";

/** Seats p1..pN named "Player N". */
export function players(count: number) {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i + 1}`, name: `Player ${i + 1}` }));
}

/** Applies commands in order and fails the test on any rejection. */
export function run(game: Game, ...commands: Command[]): Game {
  for (const command of commands) {
    const result = apply(game, command);
    if (!result.ok) throw new Error(`${command.type} rejected: ${result.reason}`);
    game = result.game;
  }
  return game;
}

/** Decides every open Storyteller decision with its default, as the scripted mock Storyteller does. */
export function withDefaults(game: Game): Game {
  for (let decision = pendingDecision(game); decision; decision = pendingDecision(game)) {
    game = run(game, { type: "decide", decisionId: decision.id, optionId: decision.defaultOptionId });
  }
  return game;
}

/** A game in Night 1, its setup decisions taken by default. */
export function newGame(count: number, seed = 3): Game {
  return withDefaults(startGame({ players: players(count), seed }));
}

/** The first Day, with Night 1's prompts left unanswered (timed out). */
export function firstDay(count: number, seed = 3): Game {
  return withDefaults(run(newGame(count, seed), { type: "end-night" }));
}

/** The first seed (from 1) whose game deals all the given roles and none of `without`. */
export function seedWith(count: number, roles: RoleId[], without: RoleId[] = []): number {
  for (let seed = 1; seed < 10_000; seed++) {
    const dealt = new Set(startGame({ players: players(count), seed }).players.map((p) => p.role.id));
    if (roles.every((r) => dealt.has(r)) && !without.some((r) => dealt.has(r))) return seed;
  }
  throw new Error(`No seed deals ${roles.join(", ")} to ${count} players`);
}

/** Ids of players in a category, in seat order. */
export function idsOf(game: Game, category: Category): string[] {
  return game.players.filter((p) => p.role.category === category).map((p) => p.id);
}

/** The id of the player holding a role (the first one, for a repeatable role). */
export function idOfRole(game: Game, role: string): string {
  const player = game.players.find((p) => p.role.id === role);
  if (!player) throw new Error(`No ${role} in this game`);
  return player.id;
}

/** A Night action: `by` chooses `targetId`. */
export const act = (by: string, targetId: string) => ({ type: "night-action" as const, by, targetId });

/** Passes an optional Night prompt. */
export const pass = (by: string) => ({ type: "night-action" as const, by, targetId: null });

/** A Night prompt that offers a choice of players; fails the test for a missing or Omen prompt. */
export function choicePrompt(prompt: NightPrompt | undefined): ChoicePrompt {
  if (!prompt || prompt.role === "omen") throw new Error("Expected a Night prompt with a choice of players");
  return prompt;
}

/** The Fog's id. */
export const fogOf = (game: Game) => idsOf(game, "fog")[0]!;

/** Nominates and closes a vote in which exactly the given voters vote in favour. */
export function nominateAndVote(by: string, nomineeId: string, votersFor: string[]): Command[] {
  return [
    { type: "nominate", by, nomineeId },
    ...votersFor.map((voter): Command => ({ type: "vote", by: voter, inFavour: true })),
    { type: "close-vote" },
  ];
}
