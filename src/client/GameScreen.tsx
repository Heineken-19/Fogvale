import { useEffect, useState } from "react";
import type { CommandResult, Countdowns, GameUpdate } from "../shared/protocol";
import type { PublicPhase, Reveal } from "../engine/game";
import { useText } from "./text";
import type { Client } from "./socket";
type DayPhase = Extract<PublicPhase, { kind: "day" }>;

export function GameScreen(props: {
  socket: Client;
  update: GameUpdate;
  isHost: boolean;
  /** Players with no open connection right now. */
  disconnected: ReadonlySet<string>;
}) {
  const text = useText();
  const { socket, update, isHost, disconnected } = props;
  const [error, setError] = useState<string>();
  const onResult = (res: CommandResult) => setError(res.ok ? undefined : text.commandErrors[res.reason]);
  const nameOf = (id: string) => update.players.find((p) => p.id === id)?.name ?? "?";
  const meAlive = update.players.find((p) => p.id === update.me.id)?.alive ?? false;
  const { phase } = update;
  /** The morning's news: each Day's, and the last one when a Night ended the game. */
  const dawn = phase.kind === "night" ? undefined : phase.dawn;

  return (
    <div className="game">
      <PhaseBanner phase={phase} countdowns={update.countdowns} />
      {disconnected.size > 0 && <p className="hint away">{text.away([...disconnected].map(nameOf))}</p>}
      {phase.kind === "night" && (
        <NightPanel
          update={update}
          nameOf={nameOf}
          onChoose={(targetId, heirId) => socket.emit("night:act", heirId ? { targetId, heirId } : { targetId }, onResult)}
          onOmen={(word) => socket.emit("night:omen", { word }, onResult)}
        />
      )}
      {dawn && (
        <section className="card dawn">
          <p>{text.dawnDeaths(dawn.deaths.map(nameOf))}</p>
          {dawn.omens && <p className="omens">{text.dawnOmens(dawn.omens)}</p>}
        </section>
      )}
      {phase.kind === "day" && (
        <DayPanel
          day={phase}
          update={update}
          meAlive={meAlive}
          nameOf={nameOf}
          disconnected={disconnected}
          onNominate={(nomineeId) => socket.emit("day:nominate", { nomineeId }, onResult)}
          onVote={(inFavour) => socket.emit("day:vote", { inFavour }, onResult)}
        />
      )}
      {isHost && phase.kind === "day" && (
        <section className="card host-tools">
          <button onClick={() => socket.emit("day:extend", onResult)}>{text.extendDay}</button>
          <button onClick={() => socket.emit("day:end", onResult)}>{text.endDay}</button>
        </section>
      )}
      {update.reveal && <RevealPanel reveal={update.reveal} />}
      {phase.kind === "ended" &&
        (isHost ? (
          <section className="card host-tools">
            <button onClick={() => socket.emit("game:new", (res) => setError(res.ok ? undefined : text.newGameErrors[res.error]))}>
              {text.newGame}
            </button>
          </section>
        ) : (
          <p className="hint">{text.waitingForNewGame}</p>
        ))}
      {error && <p className="error">{error}</p>}
      <RoleCard update={update} nameOf={nameOf} />
    </div>
  );
}

/** The end of the game: every role, side, Guise and Foggy status, then the Epilogue. */
function RevealPanel({ reveal }: { reveal: Reveal }) {
  const text = useText();
  return (
    <section className="card reveal">
      <h3>{text.revealTitle}</h3>
      <ul className="players">
        {reveal.players.map((p) => {
          const notes = [
            text.sides[p.side],
            ...(p.formerRole ? [text.formerRole(text.roles[p.formerRole].name)] : []),
            ...(p.guise ? [text.guise(text.roles[p.guise].name)] : []),
            ...(p.foggy ? [text.foggy] : []),
            ...(p.alive ? [] : [text.dead]),
          ];
          return (
            <li key={p.id} className={`side-${p.side}`}>
              <strong>{p.name}</strong> – {text.roles[p.role].name} ({notes.join(", ")})
            </li>
          );
        })}
      </ul>
      <h3>{text.epilogueTitle}</h3>
      {text.epilogue(reveal).map((line, i) => (
        <p key={i}>{line}</p>
      ))}
    </section>
  );
}

function PhaseBanner({ phase, countdowns }: { phase: PublicPhase; countdowns: Countdowns }) {
  const text = useText();
  if (phase.kind === "ended") {
    return (
      <section className={`card banner winner-${phase.winner}`}>
        <h2>{text.winner[phase.winner]}</h2>
      </section>
    );
  }
  return (
    <section className="card banner">
      <h2>{phase.kind === "day" ? text.day(phase.number) : text.night(phase.number)}</h2>
      {countdowns.nightEndsAt !== undefined && <Countdown label={text.nightEndsIn} endsAt={countdowns.nightEndsAt} />}
      {countdowns.voteEndsAt !== undefined && <Countdown label={text.voteEndsIn} endsAt={countdowns.voteEndsAt} vote />}
      {countdowns.dayEndsAt !== undefined && <Countdown label={text.dayEndsIn} endsAt={countdowns.dayEndsAt} />}
    </section>
  );
}

function Countdown({ label, endsAt, vote = false }: { label: string; endsAt: number; vote?: boolean }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(tick);
  }, []);
  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const clock = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <p className={vote ? "countdown countdown-vote" : "countdown"}>
      {label}: {clock}
    </p>
  );
}

/**
 * The private Night screen: a choice for players with a Night prompt, the same quiet screen for everyone else.
 * The Fog choosing itself then names its heir among the living Fogwalkers.
 */
function NightPanel(props: {
  update: GameUpdate;
  nameOf: (id: string) => string;
  onChoose: (targetId: string | null, heirId?: string) => void;
  onOmen: (word: string | null) => void;
}) {
  const text = useText();
  const { prompt, me } = props.update;
  const [namingHeir, setNamingHeir] = useState(false);
  const [heirId, setHeirId] = useState<string>();
  if (prompt?.role === "omen") return <OmenPrompt chosen={prompt.chosen} onOmen={props.onOmen} />;
  if (!prompt || prompt.chosen !== undefined) {
    return (
      <section className="card night">
        <p>{text.nightFalls}</p>
        {prompt?.chosen === me.id && heirId && <p className="hint">{text.youChoseSelf(props.nameOf(heirId))}</p>}
        {prompt?.chosen && prompt.chosen !== me.id && <p className="hint">{text.youChose(props.nameOf(prompt.chosen))}</p>}
        {prompt?.chosen === null && <p className="hint">{text.youPassed}</p>}
      </section>
    );
  }
  if (namingHeir && prompt.heirChoices) {
    return (
      <section className="card night prompt">
        <h3>{text.chooseHeir}</h3>
        <div className="choices">
          {prompt.heirChoices.map((id) => (
            <button
              key={id}
              onClick={() => {
                setHeirId(id);
                props.onChoose(me.id, id);
              }}
            >
              {props.nameOf(id)}
            </button>
          ))}
        </div>
        <button className="small pass" onClick={() => setNamingHeir(false)}>
          {text.back}
        </button>
      </section>
    );
  }
  return (
    <section className="card night prompt">
      <h3>{text.promptQuestion[prompt.role] ?? text.promptFallback}</h3>
      <div className="choices">
        {prompt.choices.map((id) =>
          id === me.id ? (
            <button key={id} onClick={() => setNamingHeir(true)}>
              {text.attackSelf}
            </button>
          ) : (
            <button key={id} onClick={() => props.onChoose(id)}>
              {props.nameOf(id)}
            </button>
          ),
        )}
      </div>
      {prompt.optional && (
        <button className="small pass" onClick={() => props.onChoose(null)}>
          {text.passTonight}
        </button>
      )}
    </section>
  );
}

/** A Ghost's Omen prompt: one word, which the engine may refuse; a refused word can be sent again. */
function OmenPrompt({ chosen, onOmen }: { chosen: string | null | undefined; onOmen: (word: string | null) => void }) {
  const text = useText();
  const [word, setWord] = useState("");
  if (chosen !== undefined) {
    return (
      <section className="card night">
        <p>{text.nightFalls}</p>
        <p className="hint">{chosen === null ? text.youKeptOmen : text.youLeftOmen(chosen)}</p>
      </section>
    );
  }
  return (
    <section className="card night prompt">
      <h3>{text.omenQuestion}</h3>
      <form
        className="omen"
        onSubmit={(e) => {
          e.preventDefault();
          onOmen(word.trim());
        }}
      >
        <input value={word} onChange={(e) => setWord(e.target.value)} placeholder={text.omenPlaceholder} autoFocus />
        <button type="submit" disabled={!word.trim()}>
          {text.leaveOmen}
        </button>
      </form>
      <button className="small pass" onClick={() => onOmen(null)}>
        {text.notTonight}
      </button>
    </section>
  );
}

function DayPanel(props: {
  day: DayPhase;
  update: GameUpdate;
  meAlive: boolean;
  nameOf: (id: string) => string;
  disconnected: ReadonlySet<string>;
  onNominate: (nomineeId: string) => void;
  onVote: (inFavour: boolean) => void;
}) {
  const text = useText();
  const { day, update, meAlive, nameOf } = props;
  const iNominated = day.nominations.some((n) => n.nominatorId === update.me.id);
  const canNominate = meAlive && !iNominated && !day.openVote;
  const nominated = new Set(day.nominations.map((n) => n.nomineeId));

  return (
    <>
      {day.openVote && (
        <section className="card vote">
          <h3>{text.nominatedBy(nameOf(day.openVote.nominatorId), nameOf(day.openVote.nomineeId))}</h3>
          {meAlive || !update.me.ghostVoteSpent ? (
            <div className="vote-buttons">
              <button className={day.openVote.myBallot === true ? "chosen" : ""} onClick={() => props.onVote(true)}>
                {text.voteFor}
              </button>
              <button className={day.openVote.myBallot === false ? "chosen" : ""} onClick={() => props.onVote(false)}>
                {text.voteAgainst}
              </button>
            </div>
          ) : (
            <p className="hint">{text.ghostVoteSpent}</p>
          )}
          {!meAlive && !update.me.ghostVoteSpent && <p className="hint">{text.ghostVoteHint}</p>}
        </section>
      )}

      <section className="card">
        <h3>{text.townSquare}</h3>
        <ul className="players">
          {update.players.map((p) => (
            <li key={p.id} className={p.alive ? "" : "ghost"}>
              {p.name}
              {p.id === update.me.id && <em> ({text.you})</em>}
              {!p.alive && <span className="badge">{text.ghost}</span>}
              {props.disconnected.has(p.id) && <span className="badge away">{text.disconnected}</span>}
              {canNominate && p.alive && p.id !== update.me.id && !nominated.has(p.id) && (
                <button className="small" onClick={() => props.onNominate(p.id)}>
                  {text.nominate}
                </button>
              )}
            </li>
          ))}
        </ul>
        {meAlive && iNominated && <p className="hint">{text.commandErrors["already-nominated"]}</p>}
      </section>

      {day.nominations.some((n) => n.votesFor) && (
        <section className="card">
          <h3>{text.todaysVotes}</h3>
          <ul className="results">
            {day.nominations
              .filter((n) => n.votesFor)
              .map((n) => (
                <li key={n.nomineeId}>
                  <strong>{nameOf(n.nomineeId)}</strong> {text.votesCount(n.votesFor!.length)}
                  <span className="hint"> {n.votesFor!.map(nameOf).join(", ")}</span>
                </li>
              ))}
          </ul>
          <p className="hint">{text.executionRule(update.players.filter((p) => p.alive).length)}</p>
        </section>
      )}
    </>
  );
}

function RoleCard({ update, nameOf }: { update: GameUpdate; nameOf: (id: string) => string }) {
  const text = useText();
  const role = text.roles[update.me.role];

  return (
    <section className={`card role-card side-${update.me.side}`}>
      <p className="hint">{text.yourRole}</p>
      <h2 className="role-name">{role.name}</h2>
      <p className="side">
        {text.categories[update.me.category]} · {text.sides[update.me.side]}
      </p>
      <p className="ability">{role.ability}</p>
      {update.me.formerRole && <p className="succession">{text.becameFog(text.roles[update.me.formerRole].name)}</p>}
      {update.me.guise && <p className="guise">{text.yourGuise(text.roles[update.me.guise].name)}</p>}
      {update.evilTeam && (
        <div className="evil-team">
          <p>
            <strong>{text.fogIs}:</strong> {nameOf(update.evilTeam.fogId)}
          </p>
          <p>
            <strong>{text.fogwalkersAre}:</strong> {update.evilTeam.fogwalkerIds.map(nameOf).join(", ")}
          </p>
          <p className="hint">{text.evilTeamNote}</p>
        </div>
      )}
      {update.nightInfo.length > 0 && (
        <div className="night-info">
          <h3>{text.learned}</h3>
          <ul>
            {update.nightInfo.map((info, i) => (
              <li key={i}>{text.nightLearned(info, nameOf)}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="hint">{text.keepSecret}</p>
    </section>
  );
}
