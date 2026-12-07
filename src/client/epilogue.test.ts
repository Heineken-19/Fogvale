import { describe, expect, test } from "vitest";
import type { Reveal } from "../engine/game";
import { hu as text } from "./text";

const players: Reveal["players"] = [
  { id: "a", name: "Anna", role: "tracker", side: "good", foggy: false, alive: true },
  { id: "b", name: "Bence", role: "masked", side: "evil", foggy: false, guise: "wanderer", alive: true },
  { id: "c", name: "Csilla", role: "fog", side: "evil", foggy: false, alive: false },
  { id: "d", name: "Dani", role: "herbalist", side: "good", foggy: true, alive: true },
];

describe("the template Epilogue", () => {
  test("tells, Night by Night, who was misled and by what", () => {
    const reveal: Reveal = {
      players,
      misled: [
        { night: 1, playerId: "a", cause: "guise", told: { night: 1, role: "tracker", targetId: "b", side: "good" } },
        { night: 2, playerId: "d", cause: "foggy", told: { night: 2, role: "herbalist", targetId: "c", roleId: "woodcutter" } },
      ],
    };

    expect(text.epilogue(reveal)).toEqual([
      "Íme, mi történt valójában a ködben.",
      "1. éjszaka: Anna (Nyomolvasó) azt tudta meg, hogy Bence a Jó oldalon áll. Álca vezette félre: Bence valójában Álarcos.",
      "2. éjszaka: Dani (Füvesasszony) azt tudta meg, hogy Csilla szerepe Favágó. Ködös volt, hamis hírt kapott.",
    ]);
  });

  test("says so when nobody was misled", () => {
    expect(text.epilogue({ players, misled: [] })).toEqual([
      "Íme, mi történt valójában a ködben.",
      "Ebben a játékban senkit sem vezetett félre a köd: minden éjszakai hír igaz volt.",
    ]);
  });
});
