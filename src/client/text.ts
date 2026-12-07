import { createContext, useContext } from "react";
import type { CommandResult, JoinError, Language, LanguageError, NewGameError, RemoveError, StartError } from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { en } from "./textEn";
import { executionThreshold, MAX_PLAYERS, MIN_PLAYERS, OMEN_MAX_LENGTH, type Category, type KnownSide, type NightInfo, type Reveal, type RoleId, type Side } from "../engine/game";

const playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;

/** What a piece of Night information said, as a clause ("… a Jó oldalon áll"). */
function toldAs(info: NightInfo, nameOf: (id: string) => string): string {
  switch (info.role) {
    case "tracker":
      return `${nameOf(info.targetId)} a ${info.side === "good" ? "Jó" : "Gonosz"} oldalon áll`;
    case "wanderer":
      return `${nameOf(info.targetId)} ${info.isFog ? "a Köd" : "nem a Köd"}`;
    case "herbalist":
      return `${nameOf(info.targetId)} szerepe ${hu.roles[info.roleId].name}`;
    case "hermit":
      return `${nameOf(info.notFogId)} nem a Köd`;
    case "eavesdropper":
      return "a Krónika ilyen";
  }
}

// All display texts live here, one set per room language; the English set is in textEn.ts.
// Role names and abilities are for the provisional trial roles.

export const hu = {
  title: "Ködfalva",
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
  disconnected: "nincs kapcsolat",
  away: (names: string[]) => `Nincs kapcsolat: ${names.join(", ")}. A játék megy tovább; a meghívó linkkel bármikor visszatérhetnek.`,
  remove: "Eltávolítás",
  removed: "A Házigazda eltávolított a szobából.",
  players: (n: number) => `Játékosok (${n})`,
  waiting: `Várjuk a többieket… A játék ${playerRange} fővel indulhat.`,
  startGame: "Játék indítása",
  waitingForHost: "A Házigazda indítja a játékot.",
  language: "Nyelv",
  languageNames: { hu: "Magyar", en: "English" } satisfies Record<Language, string>,
  languageErrors: {
    "not-host": "Csak a Házigazda változtathatja meg a nyelvet.",
    "game-started": "Játék közben a nyelv nem változhat.",
    "invalid-language": "Ez a nyelv nem választható.",
  } satisfies Record<LanguageError, string>,
  yourRole: "A szereped",
  keepSecret: "Ezt csak te látod. Ne mutasd meg senkinek.",
  fogIs: "A Köd",
  fogwalkersAre: "A Ködjárók",
  evilTeamNote: "Tudjátok, kik vagytok, de egymás képességeit nem ismeritek.",
  day: (n: number) => `${n}. nap`,
  night: (n: number) => `${n}. éjszaka`,
  nightEndsIn: "Hajnalig",
  dayEndsIn: "A nap vége",
  voteEndsIn: "Szavazás vége",
  winner: { good: "A Jó oldal nyert! A Köd eloszlott.", evil: "A Gonosz oldal nyert! A köd elnyelte a falut." } satisfies Record<Side, string>,
  nightFalls: "Leszállt az éj. Csukd be a szemed, és várj.",
  promptQuestion: {
    tracker: "Kit figyelsz meg ma éjjel?",
    guardian: "Kit védesz meg ma éjjel?",
    fog: "Kit támadsz meg ma éjjel?",
    fogweaver: "Kit borítasz ködbe ma éjjel?",
    wanderer: "Kiről akarod megtudni, ő-e a Köd?",
    herbalist: "Kinek a szerepét akarod megtudni? (Egyszer a játék során.)",
  } as Partial<Record<RoleId, string>>,
  promptFallback: "Válassz egy játékost.",
  youChose: (name: string) => `Választottál: ${name}. Várd a hajnalt.`,
  youPassed: "Ma éjjel nem használod a képességed. Várd a hajnalt.",
  passTonight: "Ma éjjel nem használom",
  omenQuestion: "Szellemként egyszer hagyhatsz egy Ómet: egyetlen szót, amelyet a Mesélő reggel elmond a falunak.",
  omenPlaceholder: "Egy szó",
  leaveOmen: "Ómen hagyása",
  notTonight: "Ma éjjel nem",
  youLeftOmen: (word: string) => `Ómened: „${word}”. Reggel mindenki hallja.`,
  youKeptOmen: "Ma éjjel nem hagysz Ómet. Holnap éjjel újra megteheted.",
  attackSelf: "Magamat (utódot nevezek meg)",
  chooseHeir: "Melyik Ködjáró legyen az utódod? Ő lesz a Köd, amikor meghalsz.",
  back: "Vissza",
  youChoseSelf: (heir: string) => `Magadat támadod meg. Utódod: ${heir}. Várd a hajnalt.`,
  becameFog: (former: string) => `Utódlás: már nem ${former} vagy. Te vagy a Köd, a régi képességed elveszett.`,
  yourGuise: (role: string) => `Álcád: ${role}. Aki Jó képességgel vizsgál, ennek lát.`,
  dawnDeaths: (names: string[]) =>
    names.length ? `Hajnalban rátaláltak: ${names.join(", ")}. A köd elvitte az éjjel.` : "Csendes éjszaka volt. Hajnalban mindenki előkerült.",
  dawnOmens: (words: string[]) => `A ködből szavak szállnak: ${words.map((w) => `„${w}”`).join(", ")}.`,
  learned: "Amit éjjel megtudtál",
  /** One piece of Night information, as its owner reads it; `nameOf` turns player ids into names. */
  nightLearned: (info: NightInfo, nameOf: (id: string) => string) => {
    const when = `${info.night}. éjszaka`;
    switch (info.role) {
      case "tracker":
        return `${when}: ${nameOf(info.targetId)} a ${info.side === "good" ? "Jó" : "Gonosz"} oldalon áll.`;
      case "wanderer":
        return `${when}: ${nameOf(info.targetId)} ${info.isFog ? "a Köd." : "nem a Köd."}`;
      case "herbalist":
        return `${when}: ${nameOf(info.targetId)} szerepe: ${hu.roles[info.roleId].name}.`;
      case "hermit":
        return `${when}: ${nameOf(info.notFogId)} nem a Köd.`;
      case "eavesdropper":
        return `${when}, a Krónikából: ${info.chronicle
          .map((p) => {
            const notes = [hu.sides[p.side], ...(p.guise ? [`álca: ${hu.roles[p.guise].name}`] : []), ...(p.foggy ? ["Ködös"] : [])];
            return `${nameOf(p.id)} – ${hu.roles[p.role].name} (${notes.join(", ")})`;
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
      return role ? hu.roles[role].name : "?";
    };
    const lines = reveal.misled.map(({ night, playerId, cause, told }) => {
      const examined = "targetId" in told ? told.targetId : undefined;
      const why =
        cause === "foggy" || !examined
          ? "Ködös volt, hamis hírt kapott."
          : `Álca vezette félre: ${nameOf(examined)} valójában ${roleOf(examined)}.`;
      return `${night}. éjszaka: ${nameOf(playerId)} (${roleOf(playerId)}) azt tudta meg, hogy ${toldAs(told, nameOf)}. ${why}`;
    });
    return [
      "Íme, mi történt valójában a ködben.",
      ...(lines.length ? lines : ["Ebben a játékban senkit sem vezetett félre a köd: minden éjszakai hír igaz volt."]),
    ];
  },
  revealTitle: "A Krónika",
  epilogueTitle: "Epilógus",
  dead: "halott",
  foggy: "Ködös",
  guise: (role: string) => `álca: ${role}`,
  formerRole: (role: string) => `korábban ${role}`,
  newGame: "Új játék ugyanezzel a társasággal",
  waitingForNewGame: "A Házigazda új játékot indíthat.",
  townSquare: "A falu tere",
  ghost: "Szellem",
  nominate: "Jelölöm",
  nominatedBy: (nominator: string, nominee: string) => `${nominator} jelölte: ${nominee}`,
  voteFor: "Igen, végezzük ki",
  voteAgainst: "Nem",
  ghostVoteHint: "Szellemként egyetlen szavazatod van a játék hátralévő részére. Ha igennel szavazol, elhasználod.",
  ghostVoteSpent: "A Szellemszavazatodat már elhasználtad.",
  todaysVotes: "A mai szavazások",
  votesCount: (n: number) => `– ${n} szavazat`,
  executionRule: (living: number) =>
    `Kivégzéshez a legtöbb szavazat kell, és legalább ${executionThreshold(living)} (az élők fele). Holtversenynél senki.`,
  extendDay: "Nap meghosszabbítása",
  endDay: "Nap lezárása",
  commandErrors: {
    "game-over": "A játék véget ért.",
    "not-day": "Ezt csak nappal lehet.",
    "not-night": "Ezt csak éjjel lehet.",
    "no-prompt": "Ma éjjel nincs teendőd.",
    "invalid-target": "Őt most nem választhatod.",
    "unknown-player": "Ismeretlen játékos.",
    ghost: "Szellemként ezt nem teheted meg.",
    "ghost-vote-spent": "A Szellemszavazatodat már elhasználtad.",
    "omen-not-one-word": "Az Ómen pontosan egy szó.",
    "omen-characters": "Az Ómenben csak betűk lehetnek.",
    "omen-too-long": `Az Ómen legfeljebb ${OMEN_MAX_LENGTH} betű.`,
    "omen-blocked": "Ezt a szót nem hagyhatod Ómenként. Válassz másikat.",
    "self-nomination": "Magadat nem jelölheted.",
    "already-nominated": "Ma már jelöltél.",
    "already-nominee": "Őt ma már jelölték.",
    "vote-open": "Előbb le kell zárulnia a mostani szavazásnak.",
    "no-open-vote": "Nincs nyitott szavazás.",
    "unknown-decision": "Ez a döntés már nem nyitott.",
    "unknown-option": "Ez nem választható.",
    "not-host": "Ezt csak a Házigazda teheti meg.",
    "no-game": "Nincs futó játék.",
  } satisfies Record<Extract<CommandResult, { ok: false }>["reason"], string>,
  joinErrors: {
    "room-not-found": "Nincs ilyen kódú szoba.",
    "name-taken": "Ez a név már foglalt ebben a szobában.",
    "invalid-name": `Adj meg egy nevet (legfeljebb ${MAX_NAME_LENGTH} karakter).`,
    "game-started": "Ebben a szobában már elkezdődött a játék.",
    "unknown-player": "Ebben a szobában már nincs helyed.",
  } satisfies Record<JoinError, string>,
  removeErrors: {
    "not-host": "Csak a Házigazda távolíthat el játékost.",
    "game-started": "Játék közben senkit nem lehet eltávolítani.",
    "unknown-player": "Ez a játékos már nincs a szobában.",
  } satisfies Record<RemoveError, string>,
  newGameErrors: {
    "not-host": "Csak a Házigazda indíthat új játékot.",
    "no-game": "Nincs befejezett játék.",
    "game-running": "A játék még tart.",
  } satisfies Record<NewGameError, string>,
  startErrors: {
    "not-host": "Csak a Házigazda indíthatja a játékot.",
    "player-count": `A játékhoz ${playerRange} játékos kell.`,
    "game-started": "A játék már elindult.",
  } satisfies Record<StartError, string>,
  sides: {
    good: "Jó oldal",
    evil: "Gonosz oldal",
    unknown: "Az oldalad ismeretlen, még előtted is",
  } satisfies Record<KnownSide, string>,
  categories: {
    woodfolk: "Erdőlakó",
    stranger: "Jövevény",
    fogwalker: "Ködjáró",
    fog: "Köd",
  } satisfies Record<Category, string>,
  roles: {
    tracker: { name: "Nyomolvasó", ability: "Minden éjjel válassz egy játékost: megtudod, Jó vagy Gonosz." },
    guardian: { name: "Őrző", ability: "A második éjszakától minden éjjel válassz egy másik játékost: a Köd támadása nem éri el." },
    herbalist: { name: "Füvesasszony", ability: "Egyszer a játék során, éjjel válassz egy játékost: megtudod a szerepét." },
    woodcutter: { name: "Favágó", ability: "Nincs különleges képességed. Az eszed a fegyvered." },
    wanderer: { name: "Vándor", ability: "Minden éjjel válassz egy játékost: megtudod, ő-e a Köd." },
    hermit: { name: "Remete", ability: "Az első éjjel megtudod egy játékos nevét, aki nem a Köd." },
    fogweaver: { name: "Ködszövő", ability: "Minden éjjel válassz egy játékost: a következő éjszakáig Ködös lesz." },
    masked: { name: "Álarcos", ability: "Ha egy Jó képesség vizsgál, egy játékban nem lévő Jó szerepnek látszol." },
    heir: { name: "Örökös", ability: "Ha a Köd nem a saját támadásától hal meg, te leszel a Köd." },
    eavesdropper: { name: "Hallgatózó", ability: "Az első éjjel belepillantasz a Krónikába: látod, ki mi." },
    fog: { name: "Köd", ability: "A második éjszakától minden éjjel megtámadsz egy játékost. Megtámadhatod magadat is, ha megnevezel egy Ködjárót utódodnak." },
  } satisfies Record<RoleId, { name: string; ability: string }>,
};

/** A display text set: every room language has one with exactly these keys. */
export type Texts = typeof hu;

export const texts: Record<Language, Texts> = { hu, en };

/** The display texts of the room language, for components below the App's provider. */
export const TextContext = createContext<Texts>(hu);

export function useText(): Texts {
  return useContext(TextContext);
}
