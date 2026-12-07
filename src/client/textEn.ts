import type { CommandResult, JoinError, NewGameError, RemoveError, StartError } from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { executionThreshold, MAX_PLAYERS, MIN_PLAYERS, OMEN_MAX_LENGTH, type Category, type KnownSide, type NightInfo, type Reveal, type RoleId, type Side } from "../engine/game";

const playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;

/** What a piece of Night information said, as a clause ("… a Jó oldalon áll"). */
function toldAs(info: NightInfo, nameOf: (id: string) => string): string {
  switch (info.role) {
    case "tracker":
      return `${nameOf(info.targetId)} is on the good side`;
    case "wanderer":
      return `${nameOf(info.targetId)} is ${info.isFog ? "the Fog" : "not the Fog"}`;
    case "herbalist":
      return `${nameOf(info.targetId)}'s role is ${text.roles[info.roleId].name}`;
    case "hermit":
      return `${nameOf(info.notFogId)} is not the Fog`;
    case "eavesdropper":
      return "the Chronicle says";
  }
}

// All display texts live here so ticket 03 (HU/EN) can add the English set.
// Role names and abilities are for the provisional trial roles.

export const en: typeof text = {
  tagline: "A village in the fog. Someone among you is not who they seem.",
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
  away: (names: string[]) => `Disconnected: ${names.join(", ")}. The game continues; they can return at any time with the invite link.`,
  remove: "Remove",
  removed: "The Host removed you from the room.",
  players: (n: number) => `Players (${n})`,
  waiting: `Waiting for others… The game can start with ${playerRange} players.`,
  startGame: "Start game",
  waitingForHost: "The Host is starting the game.",
  yourRole: "Your role",
  keepSecret: "Keep this secret. Don't show it to anyone.",
  fogIs: "is the Fog",
  fogwalkersAre: "are the Fogwalkers",
  evilTeamNote: "You know who each other are, but you don’t know each other’s abilities.",
  day: (n: number) => `${n}. day`,
  night: (n: number) => `${n}. night`,
  nightEndsIn: "until dawn",
  dayEndsIn: "until the end of the day",
  voteEndsIn: "until the vote ends",
  winner: { good: "The Good side won! The Fog has dispersed.", evil: "The Evil side won! The fog swallowed the village." } satisfies Record<Side, string>,
  nightFalls: "Night falls. Close your eyes and wait.",
  promptQuestion: {
    tracker: "Who are you watching tonight?",
    guardian: "Who are you protecting tonight?",
    fog: "Who are you attacking tonight?",
    fogweaver: "Who are you shrouding in fog tonight?",
    wanderer: "Whose Fog status do you want to know?",
    herbalist: "Whose role do you want to know? (Once per game.)",
  } as Partial<Record<RoleId, string>>,
  promptFallback: "Choose a player.",
  youChose: (name: string) => `You chose: ${name}. Wait for dawn.`,
  youPassed: "You are not using your ability tonight. Wait for dawn.",
  passTonight: "Not using tonight",
  omenQuestion: "As a Ghost, you may leave a single-word Omen once per game, which the Storyteller weaves into the next morning's narration.",
  omenPlaceholder: "A word",
  leaveOmen: "Leave Omen",
  notTonight: "Not tonight",
  youLeftOmen: (word: string) => `Your Omen: „${word}”. Everyone will hear it in the morning.`,
  youKeptOmen: "You are not leaving an Omen tonight. You can do so again tomorrow night.",
  attackSelf: "Myself (I’ll name a successor)",
  chooseHeir: "Who should be your heir? They will become the Fog when you die.",
  back: "Back",
  youChoseSelf: (heir: string) => `You are attacking yourself. Your heir is: ${heir}. Wait for dawn.`,
  becameFog: (former: string) => `Succession: You are no longer ${former}. You are the Fog, your old ability is lost.`,
  yourGuise: (role: string) => `Your Guise: ${role}. A Good ability examining you will see this.`,
  dawnDeaths: (names: string[]) =>
    names.length ? `At dawn, they were found: ${names.join(", ")}. The fog carried them away during the night.` : "It was a quiet night. Everyone emerged at dawn.",
  dawnOmens: (words: string[]) => `Words drift from the fog: ${words.map((w) => `„${w}”`).join(", ")}.`,
  learned: "What you learned tonight",
  /** One piece of Night information, as its owner reads it; `nameOf` turns player ids into names. */
  nightLearned: (info: NightInfo, nameOf: (id: string) => string) => {
    const when = `${info.night}. night`;
    switch (info.role) {
      case "tracker":
        return `${when}: ${nameOf(info.targetId)} is on the ${info.side === "good" ? "Good" : "Evil"} side.`;
      case "wanderer":
        return `${when}: ${nameOf(info.targetId)} is ${info.isFog ? "the Fog" : "not the Fog."}`;
      case "herbalist":
        return `${when}: ${nameOf(info.targetId)}'s role is: ${text.roles[info.roleId].name}.`;
      case "hermit":
        return `${when}: ${nameOf(info.notFogId)} is not the Fog.`;
      case "eavesdropper":
        return `${when}, from the Chronicle: ${info.chronicle
          .map((p) => {
            const notes = [text.sides[p.side], ...(p.guise ? [`Guise: ${text.roles[p.guise].name}`] : []), ...(p.foggy ? ["Foggy"] : [])];
            return `${nameOf(p.id)} – ${text.roles[p.role].name} (${notes.join(", ")})`;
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
      return role ? text.roles[role].name : "?";
    };
    const lines = reveal.misled.map(({ night, playerId, cause, told }) => {
      const examined = "targetId" in told ? told.targetId : undefined;
      const why =
        cause === "foggy" || !examined
          ? "was Foggy, received false information."
          : `a Guise misled them: ${nameOf(examined)} was actually ${roleOf(examined)}.`;
      return `${night}. night: ${nameOf(playerId)} (${roleOf(playerId)}) knew that ${toldAs(told, nameOf)}. ${why}`;
    });
    return [
      "Here's what really happened in the fog.",
      ...(lines.length ? lines : ["No one was misled by the fog in this game: every night’s news was true."]),
    ];
  },
  revealTitle: "The Chronicle",
  epilogueTitle: "Epilogue",
  dead: "dead",
  foggy: "Foggy",
  guise: (role: string) => `Guise: ${role}`,
  formerRole: (role: string) => `formerly ${role}`,
  newGame: "New game with the same group",
  waitingForNewGame: "The Host can start a new game.",
  townSquare: "Town Square",
  ghost: "Ghost",
  nominate: "Nominate",
  nominatedBy: (nominator: string, nominee: string) => `${nominator} nominated: ${nominee}`,
  voteFor: "Yes, execute",
  voteAgainst: "No",
  ghostVoteHint: "As a Ghost, you have a single vote for the rest of the game. Voting yes will use it.",
  ghostVoteSpent: "You have already spent your Ghost Vote.",
  todaysVotes: "Today's votes",
  votesCount: (n: number) => `– ${n} votes`,
  executionRule: (living: number) =>
    `Execution requires a majority of the votes, and at least ${executionThreshold(living)} (half of the living). A tie means no execution.`,
  extendDay: "Extend day",
  endDay: "End day",
  commandErrors: {
    "game-over": "The game is over.",
    "not-day": "This can only be done during the day.",
    "not-night": "This can only be done at night.",
    "no-prompt": "You have nothing to do tonight.",
    "invalid-target": "You cannot choose that player now.",
    "unknown-player": "Unknown player.",
    ghost: "Ghosts cannot do this.",
    "ghost-vote-spent": "You have already spent your Ghost Vote.",
    "omen-not-one-word": "The Omen must be exactly one word.",
    "omen-characters": "The Omen can only contain letters.",
    "omen-too-long": `The Omen is at most ${OMEN_MAX_LENGTH} characters.`,
    "omen-blocked": "You cannot leave this word as an Omen. Choose another one.",
    "self-nomination": "You cannot nominate yourself.",
    "already-nominated": "You have already nominated someone today.",
    "already-nominee": "That player has already been nominated today.",
    "vote-open": "A vote must first be closed.",
    "no-open-vote": "There is no open vote.",
    "unknown-decision": "This decision is no longer open.",
    "unknown-option": "This option is not available.",
    "not-host": "Only the Host can do this.",
    "no-game": "No game running.",
  } satisfies Record<Extract<CommandResult, { ok: false }>["reason"], string>,
  joinErrors: {
    "room-not-found": "No room with that code.",
    "name-taken": "That name is already taken in this room.",
    "invalid-name": `Enter a name (up to ${MAX_NAME_LENGTH} characters).`,
    "game-started": "The game has already started in this room.",
    "unknown-player": "There’s no space for you in this room.",
  } satisfies Record<JoinError, string>,
  removeErrors: {
    "not-host": "Only the Host can remove players.",
    "game-started": "Players cannot be removed during a game.",
    "unknown-player": "That player is not in the room.",
  } satisfies Record<RemoveError, string>,
  newGameErrors: {
    "not-host": "Only the Host can start a new game.",
    "no-game": "No completed game.",
    "game-running": "The game is already running.",
  } satisfies Record<NewGameError, string>,
  startErrors: {
    "not-host": "Only the Host can start the game.",
    "player-count": `A game requires ${playerRange} players.`,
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
    tracker: { name: "Tracker", ability: "Each night, choose a player: you’ll learn if they are on the Good or Evil side." },
    guardian: { name: "Guardian", ability: "From the second night onwards, each night choose another player: The Fog cannot attack them." },
    herbalist: { name: "Herbalist", ability: "Once per game, at night, choose a player: you’ll learn their role." },
    woodcutter: { name: "Woodcutter", ability: "You have no special ability. Your mind is your weapon." },
    wanderer: { name: "Wanderer", ability: "Each night, choose a player: you’ll learn if they are the Fog." },
    hermit: { name: "Hermit", ability: "On the first night, you’ll learn the name of a player who is not the Fog." },
    fogweaver: { name: "Fogweaver", ability: "Each night, choose a player: they will be Foggy until the next night." },
    masked: { name: "Masked", ability: "If a Good ability examines you, you appear to be a Good role that is not in play." },
    heir: { name: "Heir", ability: "If the Fog dies by any means other than its own attack, you will become the Fog." },
    eavesdropper: { name: "Eavesdropper", ability: "On the first night, you peek into the Chronicle: you see who is what." },
    fog: { name: "Fog", ability: "From the second night onwards, each night you attack a player. You can also attack yourself, naming a Fogwalker as your heir." },
  } satisfies Record<RoleId, { name: string; ability: string }>,
};
