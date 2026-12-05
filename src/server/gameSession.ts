import { apply, type Command, type Game } from "../engine/game";
import type { CommandResult, Countdowns } from "../shared/protocol";
import type { Clock } from "./clock";

export type Timers = {
  /** How long players have to answer their Night prompts. */
  nightMs: number;
  /** Length of the Day's discussion. */
  dayMs: number;
  /** How long a vote stays open after a Nomination. */
  voteMs: number;
  /** How much the Host's "extend" adds to the Day. */
  extendMs: number;
};

export const DEFAULT_TIMERS: Timers = { nightMs: 60_000, dayMs: 8 * 60_000, voteMs: 10_000, extendMs: 2 * 60_000 };

type Timer = { endsAt: number; cancel: () => void };

/**
 * Runs one game in a room: feeds commands to the Rules Engine, owns the Night, Day and vote timers,
 * and calls `onChange` after every change so the Room Server can send each player their view.
 * The Day timer keeps running during a vote; if it runs out first, the vote is closed and the Day ends.
 */
export class GameSession {
  private game: Game;
  private phaseTimer?: Timer;
  private voteTimer?: Timer;

  constructor(
    game: Game,
    private readonly clock: Clock,
    private readonly timers: Timers,
    private readonly onChange: (game: Game, countdowns: Countdowns) => void,
  ) {
    this.game = game;
    this.enterPhase();
    this.publish();
  }

  /** A player's own command (Night action, Nomination, vote). */
  command(command: Command): CommandResult {
    const phaseBefore = this.phaseKey();
    const result = this.applyToGame(command);
    if (!result.ok) return result;
    if (command.type === "nominate") this.voteTimer = this.schedule(this.timers.voteMs, () => this.closeVote());
    if (this.phaseKey() !== phaseBefore) this.enterPhase();
    this.publish();
    return { ok: true };
  }

  /** Ends the Day now (Host or Day timer), closing an open vote first. */
  endDay(): CommandResult {
    if (this.game.phase.kind !== "day") return { ok: false, reason: "not-day" };
    if (this.game.phase.openVote) this.applyToGame({ type: "close-vote" });
    this.applyToGame({ type: "end-day" });
    this.enterPhase();
    this.publish();
    return { ok: true };
  }

  extendDay(): CommandResult {
    if (this.game.phase.kind !== "day" || !this.phaseTimer) return { ok: false, reason: "not-day" };
    const remaining = this.phaseTimer.endsAt - this.clock.now();
    this.phaseTimer.cancel();
    this.phaseTimer = this.schedule(remaining + this.timers.extendMs, () => this.endDay());
    this.publish();
    return { ok: true };
  }

  /** Starts the timer the current phase needs; a Night with no prompts resolves at once. */
  private enterPhase(): void {
    this.cancelTimers();
    const { phase } = this.game;
    if (phase.kind === "night") {
      if (Object.keys(phase.prompts).length === 0) {
        this.applyToGame({ type: "end-night" });
        return this.enterPhase();
      }
      this.phaseTimer = this.schedule(this.timers.nightMs, () => this.endNight());
    } else if (phase.kind === "day") {
      this.phaseTimer = this.schedule(this.timers.dayMs, () => this.endDay());
    }
  }

  private endNight(): void {
    this.applyToGame({ type: "end-night" });
    this.enterPhase();
    this.publish();
  }

  private closeVote(): void {
    this.voteTimer = undefined;
    this.applyToGame({ type: "close-vote" });
    this.publish();
  }

  private phaseKey(): string {
    const { phase } = this.game;
    return phase.kind === "ended" ? "ended" : `${phase.kind}-${phase.number}`;
  }

  private schedule(ms: number, run: () => void): Timer {
    return { endsAt: this.clock.now() + ms, cancel: this.clock.schedule(ms, run) };
  }

  private cancelTimers(): void {
    this.phaseTimer?.cancel();
    this.voteTimer?.cancel();
    this.phaseTimer = this.voteTimer = undefined;
  }

  private applyToGame(command: Command): CommandResult {
    const result = apply(this.game, command);
    if (!result.ok) return { ok: false, reason: result.reason };
    this.game = result.game;
    return { ok: true };
  }

  private countdowns(): Countdowns {
    const { phase } = this.game;
    const phaseEndsAt = this.phaseTimer?.endsAt;
    return {
      ...(phaseEndsAt !== undefined && phase.kind === "night" && { nightEndsAt: phaseEndsAt }),
      ...(phaseEndsAt !== undefined && phase.kind === "day" && { dayEndsAt: phaseEndsAt }),
      ...(this.voteTimer && { voteEndsAt: this.voteTimer.endsAt }),
    };
  }

  /** Tells the Room Server the game changed, so every player gets their new view. */
  private publish(): void {
    if (this.game.phase.kind === "ended") this.cancelTimers();
    this.onChange(this.game, this.countdowns());
  }
}
