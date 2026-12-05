import type { Socket } from "socket.io-client";
import type { ClientToServerEvents, ServerToClientEvents } from "../shared/protocol";

/** The browser's connection to the Room Server. */
export type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
