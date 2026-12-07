import type { CommandResult, JoinError, LanguageError, NewGameError, RemoveError, StartError } from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { executionThreshold, MAX_PLAYERS, MIN_PLAYERS, OMEN_MAX_LENGTH, type Category, type KnownSide, type NightInfo, type Reveal, type RoleId, type Side } from "../engine/game";
import type { Texts } from "./text";

const playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;

/** What a piece of Night information said, as a clause ("… is on the Good side"). */
function toldAs(info: NightInfo, nameOf: (id: string) => string): string {
  switch (info.role) {
    case "tracker":
      return `${nameOf(info.targetId)} is on the ${info.side === "good" ? "Good" : "Evil"} side`;
    case "wanderer":
      return `${nameOf(info.targetId)} ${info.isFog ? "is the Fog" : "is not the Fog"}`;
    case "herbalist":
      return `${nameOf(info.targetId)} is the ${en.roles[info.roleId].name}`;
    case "hermit":
      return `${nameOf(info.notFogId)} is not the Fog`;
    case "eavesdropper":
      return "the Chronicle read as it did";
  }
}

/** The English display texts; keys and shapes match the Hungarian set in text.ts. */
export const en: Texts = {
  title: "Fogvale",
  tagline: "A village in the fog. Someone among you is not who they claim to be.",
  yourName: "Your name",
  createRoom: "New room",
  or: "or",
  roomCode: "Room code",
  join: "Join",
  lobby: "Lobby",
  inviteLink: "Invite link",
  copy: "Copy",
  copied: "Copied",
  host: "Host",
  you: "you",
  disconnected: "disconnected",
  away: (names: string[]) => `Disconnected: ${names.join(", ")}. The game goes on; they can come back any time with the invite link.`,
  remove: "Remove",
  removed: "The Host removed you from the room.",
  players: (n: number) => `Players (${n})`,
  waiting: `Waiting for the others… A game needs ${playerRange} players.`,
  startGame: "Start game",
  waitingForHost: "The Host starts the game.",
  language: "Language",
  languageNames: { hu: "Magyar", en: "English" },
  languageErrors: {
    "not-host": "Only the Host can change the language.",
    "game-started": "The language cannot change during a game.",
    "invalid-language": "This language is not available.",
  } satisfies Record<LanguageError, string>,
  yourRole: "Your role",
  keepSecret: "Only you can see this. Don't show it to anyone.",
  fogIs: "The Fog",
  fogwalkersAre: "The Fogwalkers",
  evilTeamNote: "You know who you all are, but not each other's abilities.",
  day: (n: number) => `Day ${n}`,
  night: (n: number) => `Night ${n}`,
  nightEndsIn: "Until dawn",
  dayEndsIn: "Day ends in",
  voteEndsIn: "Vote ends in",
  winner: { good: "The Good side wins! The Fog has lifted.", evil: "The Evil side wins! The fog has swallowed the village." } satisfies Record<Side, string>,
  nightFalls: "Night has fallen. Close your eyes and wait.",
  promptQuestion: {
    tracker: "Whom do you watch tonight?",
    guardian: "Whom do you protect tonight?",
    fog: "Whom do you attack tonight?",
    fogweaver: "Whom do you wrap in fog tonight?",
    wanderer: "Whom do you want to know about: are they the Fog?",
    herbalist: "Whose role do you want to learn? (Once per game.)",
  } as Partial<Record<RoleId, string>>,
  promptFallback: "Choose a player.",
  youChose: (name: string) => `You chose ${name}. Wait for dawn.`,
  youPassed: "You are not using your ability tonight. Wait for dawn.",
  passTonight: "Not tonight",
  omenQuestion: "As a Ghost you may leave one Omen: a single word the Storyteller tells the village in the morning.",
  omenPlaceholder: "One word",
  leaveOmen: "Leave Omen",
  notTonight: "Not tonight",
  youLeftOmen: (word: string) => `Your Omen: “${word}”. Everyone hears it in the morning.`,
  youKeptOmen: "You leave no Omen tonight. You can do it another Night.",
  attackSelf: "Myself (I name a successor)",
  chooseHeir: "Which Fogwalker becomes your successor? They become the Fog when you die.",
  back: "Back",
  youChoseSelf: (heir: string) => `You attack yourself. Your successor: ${heir}. Wait for dawn.`,
  becameFog: (former: string) => `Succession: you are no longer the ${former}. You are the Fog; your old ability is gone.`,
  yourGuise: (role: string) => `Your Guise: ${role}. Good abilities that examine you see this role.`,
  dawnDeaths: (names: string[]) =>
    names.length ? `At dawn they were found: ${names.join(", ")}. The fog took them in the night.` : "A quiet night. At dawn everyone turned up.",
  dawnOmens: (words: string[]) => `Words drift out of the fog: ${words.map((w) => `“${w}”`).join(", ")}.`,
  learned: "What you learned at Night",
  /** One piece of Night information, as its owner reads it; `nameOf` turns player ids into names. */
  nightLearned: (info: NightInfo, nameOf: (id: string) => string) => {
    const when = `Night ${info.night}`;
    switch (info.role) {
      case "tracker":
        return `${when}: ${nameOf(info.targetId)} is on the ${info.side === "good" ? "Good" : "Evil"} side.`;
      case "wanderer":
        return `${when}: ${nameOf(info.targetId)} ${info.isFog ? "is the Fog." : "is not the Fog."}`;
      case "herbalist":
        return `${when}: ${nameOf(info.targetId)} is the ${en.roles[info.roleId].name}.`;
      case "hermit":
        return `${when}: ${nameOf(info.notFogId)} is not the Fog.`;
      case "eavesdropper":
        return `${when}, from the Chronicle: ${info.chronicle
          .map((p) => {
            const notes = [en.sides[p.side], ...(p.guise ? [`Guise: ${en.roles[p.guise].name}`] : []), ...(p.foggy ? ["Foggy"] : [])];
            return `${nameOf(p.id)} – ${en.roles[p.role].name} (${notes.join(", ")})`;
          })
          .join("; ")}.`;
    }
  },
  /** The template Epilogue: who was misled when, from the Reveal, one paragraph per line. */
  epilogue: (reveal: Reveal): string[] => {
    const byId = (id: string) => reveal.players.find((p) => p.id === id);
    const nameOf = (id: string) => byId(id)?.name ?? "?";
    const roleOf = (id: string) => {
      const role = byId(id)?.role;
      return role ? en.roles[role].name : "?";
    };
    const lines = reveal.misled.map(({ night, playerId, cause, told }) => {
      const examined = "targetId" in told ? told.targetId : undefined;
      const why =
        cause === "foggy" || !examined
          ? "They were Foggy and got false news."
          : `A Guise misled them: ${nameOf(examined)} was really the ${roleOf(examined)}.`;
      return `Night ${night}: ${nameOf(playerId)} (${roleOf(playerId)}) learned that ${toldAs(told, nameOf)}. ${why}`;
    });
    return [
      "Here is what really happened in the fog.",
      ...(lines.length ? lines : ["Nobody was misled by the fog this game: every Night's news was true."]),
    ];
  },
  revealTitle: "The Chronicle",
  epilogueTitle: "Epilogue",
  dead: "dead",
  foggy: "Foggy",
  guise: (role: string) => `Guise: ${role}`,
  formerRole: (role: string) => `formerly the ${role}`,
  newGame: "New game with the same group",
  waitingForNewGame: "The Host can start a new game.",
  townSquare: "The village square",
  ghost: "Ghost",
  nominate: "Nominate",
  nominatedBy: (nominator: string, nominee: string) => `${nominator} nominated ${nominee}`,
  voteFor: "Yes, execute",
  voteAgainst: "No",
  ghostVoteHint: "As a Ghost you have one vote for the rest of the game. Voting yes spends it.",
  ghostVoteSpent: "You have already spent your Ghost vote.",
  todaysVotes: "Today's votes",
  votesCount: (n: number) => `– ${n} ${n === 1 ? "vote" : "votes"}`,
  executionRule: (living: number) =>
    `An Execution needs the most votes and at least ${executionThreshold(living)} (half the living). A tie executes nobody.`,
  extendDay: "Extend the Day",
  endDay: "End the Day",
  commandErrors: {
    "game-over": "The game is over.",
    "not-day": "You can only do this by Day.",
    "not-night": "You can only do this at Night.",
    "no-prompt": "You have nothing to do tonight.",
    "invalid-target": "You cannot choose that player now.",
    "unknown-player": "Unknown player.",
    ghost: "A Ghost cannot do this.",
    "ghost-vote-spent": "You have already spent your Ghost vote.",
    "omen-not-one-word": "An Omen is exactly one word.",
    "omen-characters": "An Omen may contain letters only.",
    "omen-too-long": `An Omen is at most ${OMEN_MAX_LENGTH} letters.`,
    "omen-blocked": "You cannot leave this word as an Omen. Choose another.",
    "self-nomination": "You cannot nominate yourself.",
    "already-nominated": "You have already nominated today.",
    "already-nominee": "That player has already been nominated today.",
    "vote-open": "Wait until the current vote closes.",
    "no-open-vote": "There is no open vote.",
    "unknown-decision": "This decision is no longer open.",
    "unknown-option": "That option is not available.",
    "not-host": "Only the Host can do this.",
    "no-game": "No game is running.",
  } satisfies Record<Extract<CommandResult, { ok: false }>["reason"], string>,
  joinErrors: {
    "room-not-found": "There is no room with that code.",
    "name-taken": "That name is already taken in this room.",
    "invalid-name": `Enter a name (at most ${MAX_NAME_LENGTH} characters).`,
    "game-started": "The game in this room has already started.",
    "unknown-player": "You no longer have a seat in this room.",
  } satisfies Record<JoinError, string>,
  removeErrors: {
    "not-host": "Only the Host can remove players.",
    "game-started": "Nobody can be removed during a game.",
    "unknown-player": "That player is no longer in the room.",
  } satisfies Record<RemoveError, string>,
  newGameErrors: {
    "not-host": "Only the Host can start a new game.",
    "no-game": "There is no finished game.",
    "game-running": "The game is still running.",
  } satisfies Record<NewGameError, string>,
  startErrors: {
    "not-host": "Only the Host can start the game.",
    "player-count": `A game needs ${playerRange} players.`,
    "game-started": "The game has already started.",
  } satisfies Record<StartError, string>,
  sides: {
    good: "Good side",
    evil: "Evil side",
    unknown: "Your side is unknown, even to you",
  } satisfies Record<KnownSide, string>,
  categories: {
    woodfolk: "Woodfolk",
    stranger: "Stranger",
    fogwalker: "Fogwalker",
    fog: "Fog",
  } satisfies Record<Category, string>,
  roles: {
    tracker: { name: "Tracker", ability: "Each Night, choose a player: you learn whether they are Good or Evil." },
    guardian: { name: "Guardian", ability: "Each Night from Night 2, choose another player: the Fog's attack on them fails." },
    herbalist: { name: "Herbalist", ability: "Once per game, at Night, choose a player: you learn their role." },
    woodcutter: { name: "Woodcutter", ability: "You have no special ability. Your wits are your weapon." },
    wanderer: { name: "Wanderer", ability: "Each Night, choose a player: you learn whether they are the Fog." },
    hermit: { name: "Hermit", ability: "On Night 1 you learn the name of a player who is not the Fog." },
    fogweaver: { name: "Fogweaver", ability: "Each Night, choose a player: they are Foggy until the next Night." },
    masked: { name: "Masked", ability: "When a Good ability examines you, you appear as a Good role that is not in play." },
    heir: { name: "Heir", ability: "If the Fog dies other than by its own attack, you become the Fog." },
    eavesdropper: { name: "Eavesdropper", ability: "On Night 1 you glimpse the Chronicle: you see who is who." },
    fog: { name: "Fog", ability: "Each Night from Night 2 you attack a player. You may attack yourself if you name a Fogwalker as your successor." },
  } satisfies Record<RoleId, { name: string; ability: string }>,
};
