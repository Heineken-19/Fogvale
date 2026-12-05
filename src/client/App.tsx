import { useEffect, useMemo, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  JoinError,
  JoinResult,
  Lobby,
  ServerToClientEvents,
} from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
type Joined = Extract<JoinResult, { ok: true }>;

// Display texts live in one place so ticket 03 (HU/EN) can swap them out.
const text = {
  tagline: "Egy falu a ködben. Valaki köztetek nem az, akinek mondja magát.",
  yourName: "A neved",
  createRoom: "Új szoba",
  or: "vagy",
  roomCode: "Szobakód",
  join: "Csatlakozás",
  lobby: "Lobby",
  inviteLink: "Meghívó link",
  copy: "Másolás",
  copied: "Kimásolva",
  host: "Házigazda",
  you: "te",
  players: (n: number) => `Játékosok (${n})`,
  waiting: "Várjuk a többieket… A játék 5–16 fővel indulhat.",
  errors: {
    "room-not-found": "Nincs ilyen kódú szoba.",
    "name-taken": "Ez a név már foglalt ebben a szobában.",
    "invalid-name": "Adj meg egy nevet.",
  } satisfies Record<JoinError, string>,
};

export function App() {
  const socket: Client = useMemo(() => io({ autoConnect: true }), []);
  const [joined, setJoined] = useState<Joined>();
  const [lobby, setLobby] = useState<Lobby>();

  useEffect(() => {
    socket.on("lobby", setLobby);
    return () => {
      socket.off("lobby", setLobby);
    };
  }, [socket]);

  function onJoined(result: Joined) {
    localStorage.setItem(`kodfalva:token:${result.roomCode}`, result.playerToken);
    history.replaceState(null, "", `?room=${result.roomCode}`);
    setJoined(result);
  }

  return (
    <main className="page">
      <header className="title">
        <h1>Ködfalva</h1>
        <p>{text.tagline}</p>
      </header>
      {joined && lobby ? (
        <LobbyView lobby={lobby} me={joined} />
      ) : (
        <Entrance socket={socket} onJoined={onJoined} />
      )}
    </main>
  );
}

function Entrance({ socket, onJoined }: { socket: Client; onJoined: (r: Joined) => void }) {
  const [name, setName] = useState("");
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get("room") ?? "");
  const [error, setError] = useState<JoinError>();

  const onJoinResult = (result: JoinResult) => (result.ok ? onJoined(result) : setError(result.error));

  return (
    <section className="card">
      <label>
        {text.yourName}
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_NAME_LENGTH} autoFocus />
      </label>
      {!code && (
        <>
          <button onClick={() => socket.emit("room:create", { name }, onJoinResult)}>{text.createRoom}</button>
          <div className="or">{text.or}</div>
        </>
      )}
      <form
        className="join"
        onSubmit={(e) => {
          e.preventDefault();
          socket.emit("room:join", { roomCode: code, name }, onJoinResult);
        }}
      >
        <label>
          {text.roomCode}
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={5} />
        </label>
        <button type="submit" disabled={!code.trim()}>
          {text.join}
        </button>
      </form>
      {error && <p className="error">{text.errors[error]}</p>}
    </section>
  );
}

function LobbyView({ lobby, me }: { lobby: Lobby; me: Joined }) {
  const [copied, setCopied] = useState(false);

  async function copyInvite() {
    await navigator.clipboard.writeText(me.inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="card">
      <h2>
        {text.lobby} <span className="code">{lobby.roomCode}</span>
      </h2>
      <div className="invite">
        <span>{text.inviteLink}</span>
        <code>{me.inviteLink}</code>
        <button onClick={copyInvite}>{copied ? text.copied : text.copy}</button>
      </div>
      <h3>{text.players(lobby.players.length)}</h3>
      <ul className="players">
        {lobby.players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === me.playerId && <em> ({text.you})</em>}
            {p.isHost && <span className="badge">{text.host}</span>}
          </li>
        ))}
      </ul>
      <p className="hint">{text.waiting}</p>
    </section>
  );
}
