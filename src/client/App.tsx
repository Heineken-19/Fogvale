import { useEffect, useMemo, useState } from "react";
import { io, type Socket } from "socket.io-client";
import type {
  ClientToServerEvents,
  JoinError,
  JoinResult,
  Lobby,
  PlayerView,
  ServerToClientEvents,
  StartError,
} from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { MAX_PLAYERS, MIN_PLAYERS } from "../engine/game";
import { text } from "./text";

type Client = Socket<ServerToClientEvents, ClientToServerEvents>;
type Joined = Extract<JoinResult, { ok: true }>;

export function App() {
  const socket: Client = useMemo(() => io({ autoConnect: true }), []);
  const [joined, setJoined] = useState<Joined>();
  const [lobby, setLobby] = useState<Lobby>();
  const [view, setView] = useState<PlayerView>();

  useEffect(() => {
    socket.on("lobby", setLobby);
    socket.on("game:view", setView);
    return () => {
      socket.off("lobby", setLobby);
      socket.off("game:view", setView);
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
      {view ? (
        <RoleCard view={view} />
      ) : joined && lobby ? (
        <LobbyView socket={socket} lobby={lobby} me={joined} />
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
      {error && <p className="error">{text.joinErrors[error]}</p>}
    </section>
  );
}

function LobbyView({ socket, lobby, me }: { socket: Client; lobby: Lobby; me: Joined }) {
  const [copied, setCopied] = useState(false);
  const [startError, setStartError] = useState<StartError>();
  const iAmHost = lobby.players.some((p) => p.id === me.playerId && p.isHost);
  const count = lobby.players.length;
  const canStart = count >= MIN_PLAYERS && count <= MAX_PLAYERS;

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
      <h3>{text.players(count)}</h3>
      <ul className="players">
        {lobby.players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === me.playerId && <em> ({text.you})</em>}
            {p.isHost && <span className="badge">{text.host}</span>}
          </li>
        ))}
      </ul>
      {iAmHost ? (
        <button
          disabled={!canStart}
          onClick={() => socket.emit("game:start", (res) => setStartError(res.ok ? undefined : res.error))}
        >
          {text.startGame}
        </button>
      ) : (
        <p className="hint">{text.waitingForHost}</p>
      )}
      {!canStart && <p className="hint">{text.waiting}</p>}
      {startError && <p className="error">{text.startErrors[startError]}</p>}
    </section>
  );
}

function RoleCard({ view }: { view: PlayerView }) {
  const role = text.roles[view.me.role];
  const nameOf = (id: string) => view.players.find((p) => p.id === id)?.name ?? "?";

  return (
    <section className={`card role-card side-${view.me.side}`}>
      <p className="hint">{text.yourRole}</p>
      <h2 className="role-name">{role.name}</h2>
      <p className="side">
        {text.categories[view.me.category]} · {text.sides[view.me.side]}
      </p>
      <p className="ability">{role.ability}</p>
      {view.evilTeam && (
        <div className="evil-team">
          <p>
            <strong>{text.fogIs}:</strong> {nameOf(view.evilTeam.fogId)}
          </p>
          <p>
            <strong>{text.fogwalkersAre}:</strong> {view.evilTeam.fogwalkerIds.map(nameOf).join(", ")}
          </p>
          <p className="hint">{text.evilTeamNote}</p>
        </div>
      )}
      <p className="hint">{text.keepSecret}</p>
    </section>
  );
}
