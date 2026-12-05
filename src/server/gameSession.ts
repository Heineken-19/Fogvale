import { apply, pendingDecision, type Command, type Game, type PendingDecision } from "../engine/game";
import type { CommandResult, Countdowns } from "../shared/protocol";
import type { Clock } from "./clock";
import type { Storyteller } from "./storyteller";

export type Timers = {
  /** How long players have to answer their Night prompts. */
  nightMs: number;
  /** Length of the Day's discussion. */
  dayMs: number;
  /** How long a vote stays open after a Nomination. */
  voteMs: number;
  /** How much the Host's "extend" adds to the Day. */
  extendMs: number;
  /** How long the Storyteller may take over one decision before its default is applied. */
  storytellerMs: number;
};

export const DEFAULT_TIMERS: Timers = { nightMs: 60_000, dayMs: 8 * 60_000, voteMs: 10_000, extendMs: 2 * 60_000, storytellerMs: 15_000 };

type Timer = { endsAt: number; cancel: () => void };

/**
 * Runs one game in a room: feeds commands to the Rules Engine, owns the Night, Day and vote timers,
 * and calls `onChange` after every change so the Room Server can send each player their view.
 * The Day timer keeps running during a vote; if it runs out first, the vote is closed and the Day ends.
 * While a Storyteller decision is open no phase timer runs; the Storyteller's pick, or the decision's
 * default if it errors, times out or picks an unknown option, lets the game go on.
 */
export class GameSession {
  private game: Game;
  private phaseTimer?: Timer;
  private voteTimer?: Timer;
  /** The id of the decision the Storyteller is being asked about. */
  private asking?: string;
  /** Set once the room has moved on to a new game: nothing more is sent. */
  private stopped = false;

  constructor(
    game: Game,
    private readonly clock: Clock,
    private readonly timers: Timers,
    private readonly storyteller: Storyteller,
    private readonly onChange: (game: Game, countdowns: Countdowns) => void,
  ) {
    this.game = game;
    this.enterPhase();
    this.publish();
    this.askStoryteller();
  }

  /** A player's own command (Night action, Nomination, vote). */
  command(command: Command): CommandResult {
    return this.advance(command, () => {
      if (command.type === "nominate") this.voteTimer = this.schedule(this.timers.voteMs, () => this.closeVote());
    });
  }

  /** Ends the Day now (Host or Day timer), closing an open vote first. */
  endDay(): CommandResult {
    if (this.game.phase.kind !== "day") return { ok: false, reason: "not-day" };
    if (this.game.phase.openVote) this.applyToGame({ type: "close-vote" });
    return this.advance({ type: "end-day" });
  }

  /** True once a side has won. */
  isOver(): boolean {
    return this.game.phase.kind === "ended";
  }

  /** Leaves this game behind for good: its timers stop, and a late Storyteller answer changes nothing. */
  stop(): void {
    this.stopped = true;
    this.cancelTimers();
  }

  extendDay(): CommandResult {
    if (this.game.phase.kind !== "day" || !this.phaseTimer) return { ok: false, reason: "not-day" };
    const remaining = this.phaseTimer.endsAt - this.clock.now();
    this.phaseTimer.cancel();
    this.phaseTimer = this.schedule(remaining + this.timers.extendMs, () => this.endDay());
    this.publish();
    return { ok: true };
  }

  /**
   * Applies a command; if it was accepted, runs `then`, starts the new phase's timers if the phase changed,
   * tells the players and asks the Storyteller about any decision now open.
   */
  private advance(command: Command, then?: () => void): CommandResult {
    const phaseBefore = this.phaseKey();
    const result = this.applyToGame(command);
    if (!result.ok) return result;
    then?.();
    if (this.phaseKey() !== phaseBefore) this.enterPhase();
    this.publish();
    this.askStoryteller();
    return result;
  }

  /** Starts the timer the current phase needs; a Night with no prompts resolves at once. */
  private enterPhase(): void {
    this.cancelTimers();
    const { phase } = this.game;
    if (pendingDecision(this.game)) return;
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
    this.advance({ type: "end-night" });
  }

  /** Asks the Storyteller about the open decision, applying its default on error, timeout or an unknown pick. */
  private askStoryteller(): void {
    const decision = pendingDecision(this.game);
    if (!decision || this.asking === decision.id) return;
    this.asking = decision.id;
    let settled = false;
    const settle = (optionId: string) => {
      if (settled) return;
      settled = true;
      cancelTimeout();
      this.asking = undefined;
      this.decide(decision, optionId);
    };
    const cancelTimeout = this.clock.schedule(this.timers.storytellerMs, () => settle(decision.defaultOptionId));
    this.storyteller.decide(decision).then(settle, () => settle(decision.defaultOptionId));
  }

  /** Applies the Storyteller's pick; if the engine refuses it, the decision's default. */
  private decide(decision: PendingDecision, optionId: string): void {
    const pick = (id: string) => this.advance({ type: "decide", decisionId: decision.id, optionId: id });
    const result = pick(optionId);
    if (!result.ok && result.reason === "unknown-option") pick(decision.defaultOptionId);
  }

  private closeVote(): void {
    this.voteTimer = undefined;
    this.applyToGame({ type: "close-vote" });
    this.publish();
  }

  private phaseKey(): string {
    const { phase } = this.game;
    if (phase.kind === "ended") return "ended";
    return `${phase.kind}-${phase.number}${pendingDecision(this.game) ? "-deciding" : ""}`;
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

  /**
   * Tells the Room Server the game changed, so every player gets their new view. Nothing is sent while
   * a Storyteller decision is open: players would learn that one is (a Guise, an Evil Stranger, a Foggy player).
   */
  private publish(): void {
    if (this.stopped || pendingDecision(this.game)) return;
    if (this.game.phase.kind === "ended") this.cancelTimers();
    this.onChange(this.game, this.countdowns());
  }
}
