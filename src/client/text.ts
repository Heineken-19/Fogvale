import type { JoinError, StartError } from "../shared/protocol";
import { MAX_NAME_LENGTH } from "../shared/protocol";
import { MAX_PLAYERS, MIN_PLAYERS, type Category, type KnownSide, type RoleId } from "../engine/game";

const playerRange = `${MIN_PLAYERS}–${MAX_PLAYERS}`;

// All display texts live here so ticket 03 (HU/EN) can add the English set.
// Role names and abilities are for the provisional trial roles.

export const text = {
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
  waiting: `Várjuk a többieket… A játék ${playerRange} fővel indulhat.`,
  startGame: "Játék indítása",
  waitingForHost: "A Házigazda indítja a játékot.",
  yourRole: "A szereped",
  keepSecret: "Ezt csak te látod. Ne mutasd meg senkinek.",
  fogIs: "A Köd",
  fogwalkersAre: "A Ködjárók",
  evilTeamNote: "Tudjátok, kik vagytok, de egymás képességeit nem ismeritek.",
  joinErrors: {
    "room-not-found": "Nincs ilyen kódú szoba.",
    "name-taken": "Ez a név már foglalt ebben a szobában.",
    "invalid-name": `Adj meg egy nevet (legfeljebb ${MAX_NAME_LENGTH} karakter).`,
    "game-started": "Ebben a szobában már elkezdődött a játék.",
  } satisfies Record<JoinError, string>,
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
    hermit: { name: "Remete", ability: "Az első éjjel megtudod egy játékos nevét, aki biztosan nem a Köd." },
    fogweaver: { name: "Ködszövő", ability: "Minden éjjel válassz egy játékost: a következő éjszakáig Ködös lesz." },
    masked: { name: "Álarcos", ability: "Ha egy Jó képesség vizsgál, egy játékban nem lévő Jó szerepnek látszol." },
    heir: { name: "Örökös", ability: "Ha a Köd nem a saját támadásától hal meg, te leszel a Köd." },
    eavesdropper: { name: "Hallgatózó", ability: "Az első éjjel belepillantasz a Krónikába: látod, ki mi." },
    fog: { name: "Köd", ability: "A második éjszakától minden éjjel megtámadsz egy játékost. Megtámadhatod magadat is, ha megnevezel egy Ködjárót utódodnak." },
  } satisfies Record<RoleId, { name: string; ability: string }>,
};
