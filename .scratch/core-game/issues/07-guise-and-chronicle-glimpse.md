# 07: Guise and Chronicle glimpse

**What to build:** The remaining information mechanisms. The Masked Fogwalker gets a Guise once, at setup: the Storyteller picks a Good role not in play, and every Good ability that examines the Masked player sees that Guise (Tracker sees Good; Herbalist sees the Guise role). Herbalist: once per game at Night, chooses a player and learns their role. Eavesdropper: on Night 1 sees a snapshot of the Chronicle.

**Blocked by:** 06 (Storyteller decisions — Strangers and Foggy).

**Status:** ready-for-agent

- [x] The Masked player's Guise is chosen once by a Storyteller decision among Good roles not in play and stays consistent all game.
- [x] Good abilities examining the Masked player see the Guise; the Masked player knows their Guise.
- [x] Herbalist can use the ability once per game; Foggy rules apply to its result.
- [x] Eavesdropper's Night 1 view contains the Chronicle snapshot (roles, sides, Foggy statuses) and nobody else's view does.
- [x] Engine tests cover a Tracker and a Herbalist examining the Masked player.

## Comments

**Implemented (2026-12-05):** all criteria met. Setup adds a Guise decision for each Masked player; the Guise is stored once and shown to the Masked player in their view. Abilities that examine a player with a Guise see it: the Tracker sees Good, the Herbalist sees the Guise role (the Wanderer's "is it the Fog" is unaffected). Herbalist: optional Night prompt from Night 1 until used; Foggy Herbalists get a Foggy-information decision over all roles. Eavesdropper: on Night 1, after the Fogweaver acts, a Chronicle glimpse (role, side, Guise, Foggy for every player) only in their own Night information. The Chronicle now also records Guise and Foggy.
Choices and limits:
- Guise options: Woodfolk and Stranger roles not in play (Strangers count as Good roles here); if every one is in play, the Woodcutter, which may repeat. With the trial pool every unique Woodfolk role is always dealt, so Stranger roles are the usual Guises.
- The Herbalist may pass a Night (keeps the ability), so Nights do not always wait for the timer.
- The Eavesdropper's glimpse is always true; a Foggy Eavesdropper is not misled (no legal false Chronicle is defined).
- Secrecy: the server sends no update while any Storyteller decision is open (setup or Dawn), and commands are refused with the ordinary not-night / not-day reasons; the "storyteller-deciding" reason is gone. Timing with a slow Storyteller remains for ticket 13.
