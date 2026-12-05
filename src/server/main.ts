import { startRoomServer } from "./roomServer";

const port = Number(process.env.PORT ?? 3001);
// The address friends open in their browser; invite links are built from it.
const publicUrl = (process.env.PUBLIC_URL ?? "http://localhost:5173").replace(/\/$/, "");

const server = await startRoomServer({ port, publicUrl });
console.log(`Ködfalva Room Server listening on ${server.url} (invite links use ${publicUrl})`);
