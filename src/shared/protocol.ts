// Socket.IO contract between the web client and the Room Server.

import type { PlayerView } from "../engine/game";

export const MAX_NAME_LENGTH = 24;

export type LobbyPlayer = { id: string; name: string; isHost: boolean };

export type Lobby = { roomCode: string; players: LobbyPlayer[] };

export type JoinError = "room-not-found" | "name-taken" | "invalid-name" | "game-started";

export type JoinResult =
  | { ok: true; roomCode: string; inviteLink: string; playerId: string; playerToken: string }
  | { ok: false; error: JoinError };

export type StartError = "not-host" | "player-count" | "game-started";

export type StartResult = { ok: true } | { ok: false; error: StartError };

export type { PlayerView } from "../engine/game";

export interface ClientToServerEvents {
  "room:create": (req: { name: string }, ack: (res: JoinResult) => void) => void;
  "room:join": (req: { roomCode: string; name: string }, ack: (res: JoinResult) => void) => void;
  "game:start": (ack: (res: StartResult) => void) => void;
}

export interface ServerToClientEvents {
  lobby: (lobby: Lobby) => void;
  /** Sent only to the player it belongs to. */
  "game:view": (view: PlayerView) => void;
}
