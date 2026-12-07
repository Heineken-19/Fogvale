import { describe, expect, test } from "vitest";
import { LANGUAGES } from "../shared/protocol";
import { texts } from "./text";

/** Every key path in a text set, with the kind of value at it ("string", "function", "object"). */
function shape(value: unknown, path = ""): string[] {
  if (value === null || typeof value !== "object") return [`${path}: ${typeof value}`];
  return Object.keys(value)
    .sort()
    .flatMap((key) => shape((value as Record<string, unknown>)[key], path ? `${path}.${key}` : key));
}

/** Every plain string in a text set, functions skipped. */
function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value === null || typeof value !== "object") return [];
  return Object.values(value).flatMap(strings);
}

describe("display texts", () => {
  test("every room language has a text set with exactly the same keys", () => {
    const hungarian = shape(texts.hu);

    for (const language of LANGUAGES) expect(shape(texts[language]), language).toEqual(hungarian);
  });

  test("no text is empty", () => {
    for (const language of LANGUAGES) {
      expect(strings(texts[language]).filter((s) => !s.trim()), language).toEqual([]);
    }
  });

  test("the English set holds no untranslated Hungarian text", () => {
    const hungarianLetters = /[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/;
    const languageNames = Object.values(texts.en.languageNames);

    const untranslated = strings(texts.en).filter((s) => hungarianLetters.test(s) && !languageNames.includes(s));

    expect(untranslated).toEqual([]);
  });

  test("functions read the same in both languages' shape: an English Night 2 reads 'Night 2'", () => {
    expect(texts.en.night(2)).toBe("Night 2");
    expect(texts.hu.night(2)).toBe("2. éjszaka");
    expect(texts.en.votesCount(1)).toBe("– 1 vote");
  });
});
