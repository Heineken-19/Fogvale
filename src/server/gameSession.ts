import { apply, type Command, type Game } from "../engine/game";
import type { CommandResult, Countdowns } from "../shared/protocol";
import type { Clock } from "./clock";

export type Timers = {
  /** Length of the Day's discussion. */
  dayMs: number;
  /** How long a vote stays open after a Nomination. */
  voteMs: number;
  /** How much the Host's "extend" adds to the Day. */
  extendMs: number;
};

export const DEFAULT_TIMERS: Timers = { dayMs: 8 * 60_000, voteMs: 10_000, extendMs: 2 * 60_000 };

type Timer = { endsAt: number; cancel: () => void };

/**
 * Runs one game in a room: feeds commands to the Rules Engine, owns the Day and vote timers,
 * and calls `publish` after every change so the Room Server can send each player their view.
 * The Day timer keeps running during a vote; if it runs out first, the vote is closed and the Day ends.
 * Nights are an empty pass-through until Night prompts exist (ticket 05).
 */
export class GameSession {
  private game: Game;
  private dayTimer?: Timer;
  private voteTimer?: Timer;

  constructor(
    game: Game,
    private readonly clock: Clock,
    private readonly timers: Timers,
    private readonly onChange: (game: Game, countdowns: Countdowns) => void,
  ) {
    this.game = game;
    this.passThroughNight();
    this.publish();
  }

  /** A player's own command (Nomination, vote). */
  command(command: Command): CommandResult {
    const result = this.applyToGame(command);
    if (!result.ok) return result;
    if (command.type === "nominate") this.voteTimer = this.schedule(this.timers.voteMs, () => this.closeVote());
    this.publish();
    return { ok: true };
  }

  /** Ends the Day now (Host or Day timer), closing an open vote first. */
  endDay(): CommandResult {
    if (this.game.phase.kind !== "day") return { ok: false, reason: "not-day" };
    this.cancelTimers();
    if (this.game.phase.openVote) this.applyToGame({ type: "close-vote" });
    this.applyToGame({ type: "end-day" });
    this.passThroughNight();
    this.publish();
    return { ok: true };
  }

  extendDay(): CommandResult {
    if (this.game.phase.kind !== "day" || !this.dayTimer) return { ok: false, reason: "not-day" };
    // Only Days have a Day timer, so the guard above also covers "no timer to extend".
    const remaining = this.dayTimer.endsAt - this.clock.now();
    this.dayTimer.cancel();
    this.dayTimer = this.schedule(remaining + this.timers.extendMs, () => this.endDay());
    this.publish();
    return { ok: true };
  }

  private closeVote(): void {
    this.voteTimer = undefined;
    this.applyToGame({ type: "close-vote" });
    this.publish();
  }

  private passThroughNight(): void {
    if (this.game.phase.kind !== "night") return;
    this.applyToGame({ type: "end-night" });
    this.dayTimer = this.schedule(this.timers.dayMs, () => this.endDay());
  }

  private schedule(ms: number, run: () => void): Timer {
    return { endsAt: this.clock.now() + ms, cancel: this.clock.schedule(ms, run) };
  }

  private cancelTimers(): void {
    this.dayTimer?.cancel();
    this.voteTimer?.cancel();
    this.dayTimer = this.voteTimer = undefined;
  }

  private applyToGame(command: Command): CommandResult {
    const result = apply(this.game, command);
    if (!result.ok) return { ok: false, reason: result.reason };
    this.game = result.game;
    return { ok: true };
  }

  private countdowns(): Countdowns {
    return {
      ...(this.dayTimer && { dayEndsAt: this.dayTimer.endsAt }),
      ...(this.voteTimer && { voteEndsAt: this.voteTimer.endsAt }),
    };
  }

  /** Tells the Room Server the game changed, so every player gets their new view. */
  private publish(): void {
    if (this.game.phase.kind === "ended") this.cancelTimers();
    this.onChange(this.game, this.countdowns());
  }
}
