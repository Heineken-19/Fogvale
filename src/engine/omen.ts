// The Omen: the one word a Ghost may leave once per game, checked before it is accepted.

export type OmenRejection = "omen-not-one-word" | "omen-characters" | "omen-too-long" | "omen-blocked";

export const OMEN_MAX_LENGTH = 20;

/**
 * Words no Omen may contain, Hungarian and English, lower case. Matched anywhere in the word, so
 * compounds are caught too; only stems that do not occur inside ordinary words belong here.
 */
const BLOCKED_STEMS = [
  // English
  "fuck",
  "shit",
  "cunt",
  "bitch",
  "whore",
  "slut",
  "nigger",
  "nigga",
  "faggot",
  "retard",
  "wanker",
  "bastard",
  // Hungarian
  "kurva",
  "faszfej",
  "faszom",
  "geci",
  "picsa",
  "buzi",
  "baszd",
  "basz",
  "segg",
  "ribanc",
  "köcsög",
];

/**
 * Words blocked only on their own, because they occur inside ordinary words: Hungarian compounds hide
 * "szar" in szarvas, "fasz" in faszén, "kúr" in kúra.
 */
const BLOCKED_WORDS = ["dick", "cock", "ass", "anus", "fasz", "szar", "pina", "kúrás", "fos", "pöcs", "hülye", "nyomorék"];

/** Why an Omen is refused, or undefined if it is accepted: one word of letters, at most 20 of them, not blocked. */
export function checkOmen(word: string): OmenRejection | undefined {
  if (!/^\S+$/u.test(word)) return "omen-not-one-word";
  if (!/^\p{L}+$/u.test(word)) return "omen-characters";
  if ([...word].length > OMEN_MAX_LENGTH) return "omen-too-long";
  const lower = word.toLocaleLowerCase("hu");
  if (BLOCKED_WORDS.includes(lower) || BLOCKED_STEMS.some((stem) => lower.includes(stem))) return "omen-blocked";
  return undefined;
}
