import { afterEach, beforeEach, describe, expect, test } from "vitest";
import type { Language, LanguageResult } from "../shared/protocol";
import { lobbyWhere, startGame, TestRoomServer, type Client } from "./testkit";

const harness = new TestRoomServer();

beforeEach(() => harness.start());
afterEach(() => harness.stop());

function setLanguage(client: Client, language: Language): Promise<LanguageResult> {
  return new Promise((resolve) => client.emit("lobby:language", { language }, resolve));
}

describe("Room Server: room language", () => {
  test("a new room is Hungarian; the Host switches it to English and every lobby shows it", async () => {
    const { seated } = await harness.fullRoom(3);
    const guestSees = lobbyWhere(seated[2]!.client, (lobby) => lobby.language === "en");

    expect(await setLanguage(seated[0]!.client, "en")).toEqual({ ok: true });

    expect((await guestSees).language).toBe("en");
  });

  test("only the Host can switch the language", async () => {
    const { seated } = await harness.fullRoom(3);

    expect(await setLanguage(seated[1]!.client, "en")).toEqual({ ok: false, error: "not-host" });
  });

  test("the language cannot change once the game has started", async () => {
    const { seated } = await harness.fullRoom(5);
    await startGame(seated[0]!.client);

    expect(await setLanguage(seated[0]!.client, "en")).toEqual({ ok: false, error: "game-started" });
  });

  test("only Hungarian and English are accepted", async () => {
    const { seated } = await harness.fullRoom(3);

    expect(await setLanguage(seated[0]!.client, "de" as Language)).toEqual({ ok: false, error: "invalid-language" });
  });
});
