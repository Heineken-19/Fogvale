import { useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import type {
  JoinError,
  JoinResult,
  GameUpdate,
  Language,
  LanguageError,
  Lobby,
  RemoveError,
  StartError,
} from "../shared/protocol";
import { LANGUAGES, MAX_NAME_LENGTH } from "../shared/protocol";
import { MAX_PLAYERS, MIN_PLAYERS } from "../engine/game";
import { TextContext, texts, useText } from "./text";
import { GameScreen } from "./GameScreen";
import type { Client } from "./socket";

type Joined = Extract<JoinResult, { ok: true }>;

const tokenKey = (roomCode: string) => `kodfalva:token:${roomCode}`;
/** The room in the address bar: the invite link's, or the one this tab joined. */
const roomInUrl = () => new URLSearchParams(location.search).get("room")?.trim().toUpperCase() ?? "";

export function App() {
  const socket: Client = useMemo(() => io({ autoConnect: true }), []);
  const [joined, setJoined] = useState<Joined>();
  const [lobby, setLobby] = useState<Lobby>();
  const [view, setView] = useState<GameUpdate>();
  /** The room language, kept after leaving a room so its last message stays readable. */
  const [language, setLanguage] = useState<Language>("hu");
  const [removedNotice, setRemovedNotice] = useState(false);
  const text = texts[language];

  function leaveRoom() {
    setJoined(undefined);
    setLobby(undefined);
    setView(undefined);
  }

  // On every (re)connection, a player token saved for this room takes the seat back.
  useEffect(() => {
    const rejoin = () => {
      const roomCode = roomInUrl();
      const playerToken = roomCode && localStorage.getItem(tokenKey(roomCode));
      if (!playerToken) return;
      socket.emit("room:rejoin", { roomCode, playerToken }, (result) => {
        if (result.ok) return onJoined(result);
        localStorage.removeItem(tokenKey(roomCode));
        leaveRoom();
      });
    };
    const onRemoved = () => {
      localStorage.removeItem(tokenKey(roomInUrl()));
      leaveRoom();
      setRemovedNotice(true);
    };
    socket.on("connect", rejoin);
    socket.on("removed", onRemoved);
    return () => {
      socket.off("connect", rejoin);
      socket.off("removed", onRemoved);
    };
  }, [socket]);

  useEffect(() => {
    /** Back in the lobby for a new game: nothing of the last game stays on screen. */
    const onLobby = (next: Lobby) => {
      setLobby(next);
      setLanguage(next.language);
      if (!next.inGame) setView(undefined);
    };
    socket.on("lobby", onLobby);
    socket.on("game:view", setView);
    return () => {
      socket.off("lobby", onLobby);
      socket.off("game:view", setView);
    };
  }, [socket]);

  function onJoined(result: Joined) {
    localStorage.setItem(tokenKey(result.roomCode), result.playerToken);
    history.replaceState(null, "", `?room=${result.roomCode}`);
    setRemovedNotice(false);
    setJoined(result);
  }

  return (
    <TextContext.Provider value={text}>
    <main className="page">
      <header className="title">
        <h1>{text.title}</h1>
        <p>{text.tagline}</p>
      </header>
      {removedNotice && <p className="error">{text.removed}</p>}
      {view ? (
        <GameScreen
          socket={socket}
          update={view}
          isHost={!!lobby?.players.some((p) => p.id === joined?.playerId && p.isHost)}
          disconnected={new Set(lobby?.players.filter((p) => !p.connected).map((p) => p.id))}
        />
      ) : joined && lobby ? (
        <LobbyView socket={socket} lobby={lobby} me={joined} />
      ) : (
        <Entrance socket={socket} onJoined={onJoined} />
      )}
    </main>
    </TextContext.Provider>
  );
}

function Entrance({ socket, onJoined }: { socket: Client; onJoined: (r: Joined) => void }) {
  const text = useText();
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
  const text = useText();
  const [languageError, setLanguageError] = useState<LanguageError>();
  const [copied, setCopied] = useState(false);
  const [startError, setStartError] = useState<StartError>();
  const [removeError, setRemoveError] = useState<RemoveError>();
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
      <div className="language">
        <span>{text.language}:</span>
        {iAmHost ? (
          LANGUAGES.map((language) => (
            <button
              key={language}
              className={language === lobby.language ? "small chosen" : "small"}
              onClick={() =>
                socket.emit("lobby:language", { language }, (res) => setLanguageError(res.ok ? undefined : res.error))
              }
            >
              {text.languageNames[language]}
            </button>
          ))
        ) : (
          <strong>{text.languageNames[lobby.language]}</strong>
        )}
      </div>
      {languageError && <p className="error">{text.languageErrors[languageError]}</p>}
      <h3>{text.players(count)}</h3>
      <ul className="players">
        {lobby.players.map((p) => (
          <li key={p.id}>
            {p.name}
            {p.id === me.playerId && <em> ({text.you})</em>}
            {p.isHost && <span className="badge">{text.host}</span>}
            {!p.connected && <span className="badge away">{text.disconnected}</span>}
            {iAmHost && p.id !== me.playerId && (
              <button
                className="small"
                onClick={() =>
                  socket.emit("lobby:remove", { playerId: p.id }, (res) => setRemoveError(res.ok ? undefined : res.error))
                }
              >
                {text.remove}
              </button>
            )}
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
      {removeError && <p className="error">{text.removeErrors[removeError]}</p>}
    </section>
  );
}

