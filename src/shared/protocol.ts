// Socket.IO contract between the web client and the Room Server.

import type { PlayerView, Rejection } from "../engine/game";

export const MAX_NAME_LENGTH = 24;

/** `connected` is false while the player has no open connection; their seat is kept until they rejoin. */
export type LobbyPlayer = { id: string; name: string; isHost: boolean; connected: boolean };

/** The room language: every display text and the narration use it. */
export type Language = "hu" | "en";

export const LANGUAGES: readonly Language[] = ["hu", "en"];

/** `inGame` while the room has a game, over or not; false once the Host has sent everyone back to the lobby. */
export type Lobby = { roomCode: string; players: LobbyPlayer[]; inGame: boolean; language: Language };

export type JoinError = "room-not-found" | "name-taken" | "invalid-name" | "game-started" | "unknown-player";

export type JoinResult =
  | { ok: true; roomCode: string; inviteLink: string; playerId: string; playerToken: string }
  | { ok: false; error: JoinError };

export type StartError = "not-host" | "player-count" | "game-started";

export type StartResult = { ok: true } | { ok: false; error: StartError };

export type NewGameError = "not-host" | "no-game" | "game-running";

export type NewGameResult = { ok: true } | { ok: false; error: NewGameError };

export type RemoveError = "not-host" | "game-started" | "unknown-player";

export type RemoveResult = { ok: true } | { ok: false; error: RemoveError };

export type LanguageError = "not-host" | "game-started" | "invalid-language";

export type LanguageResult = { ok: true } | { ok: false; error: LanguageError };

export type { PlayerView } from "../engine/game";

/** When the running timers end (server time, ms); each is absent when that timer is not running. */
export type Countdowns = { nightEndsAt?: number; dayEndsAt?: number; voteEndsAt?: number };

/** One player's view of the game plus the running timers. */
export type GameUpdate = PlayerView & { countdowns: Countdowns };

export type CommandResult = { ok: true } | { ok: false; reason: Rejection | "not-host" | "no-game" };

export interface ClientToServerEvents {
  "room:create": (req: { name: string }, ack: (res: JoinResult) => void) => void;
  "room:join": (req: { roomCode: string; name: string }, ack: (res: JoinResult) => void) => void;
  /** Takes back the seat a player token belongs to, with everything that player has been shown. */
  "room:rejoin": (req: { roomCode: string; playerToken: string }, ack: (res: JoinResult) => void) => void;
  /** Host only, in the lobby: removes another player's seat. */
  "lobby:remove": (req: { playerId: string }, ack: (res: RemoveResult) => void) => void;
  /** Host only, in the lobby: the room language, fixed once a game starts. */
  "lobby:language": (req: { language: Language }, ack: (res: LanguageResult) => void) => void;
  "game:start": (ack: (res: StartResult) => void) => void;
  /** Host only, once the game is over: everyone goes back to the lobby, ready for a new game. */
  "game:new": (ack: (res: NewGameResult) => void) => void;
  /** `targetId` null passes an optional Night prompt; the Fog choosing itself names its `heirId`. */
  "night:act": (req: { targetId: string | null; heirId?: string }, ack: (res: CommandResult) => void) => void;
  /** A Ghost's Omen; `word` null passes. A rejected word may be sent again. */
  "night:omen": (req: { word: string | null }, ack: (res: CommandResult) => void) => void;
  "day:nominate": (req: { nomineeId: string }, ack: (res: CommandResult) => void) => void;
  "day:vote": (req: { inFavour: boolean }, ack: (res: CommandResult) => void) => void;
  /** Host only. */
  "day:end": (ack: (res: CommandResult) => void) => void;
  /** Host only. */
  "day:extend": (ack: (res: CommandResult) => void) => void;
}

export interface ServerToClientEvents {
  lobby: (lobby: Lobby) => void;
  /** Sent only to the player it belongs to. */
  "game:view": (update: GameUpdate) => void;
  /** Sent to a player the Host removed from the lobby; their connection is closed after it. */
  removed: () => void;
}
