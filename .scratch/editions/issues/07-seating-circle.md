# 07: Seating circle (Lookout, Turncoat)

**What to build:** Players sit in a circle in seat order; the engine knows each seat's living neighbours and the distance in either direction, and the client shows the circle. Adds Lookout (direction prompt; counts living seats to the first living Deep seat) and Turncoat (False Colours via the existing Guise; on the first Middle Watch learns both living neighbours' roles).

**Blocked by:** 06 (Widow's Watch skeleton).

**Status:** needs-triage

- [ ] The engine gives living neighbours and directional counts, skipping Shades.
- [ ] Lookout's answer is correct in both directions, and an Addled Lookout's answer comes from a Captain's decision.
- [ ] A Turncoat examined by a Crew ability shows its False Colours.
- [ ] Every player sees the seating circle in the client.
