# 08: Night information from Day records (Navigator, Logkeeper, Chaplain, Bilge Rat)

**What to build:** Night abilities that read what happened on the Day: who charged whom, who voted for the Cast Overboard. Adds Navigator (side of the last player a seat charged), Logkeeper (how many Deep players voted for the Cast Overboard), Chaplain (is a seat on the same side as the one Cast Overboard) and Bilge Rat (the Cast Overboard player's true role).

**Blocked by:** 06 (Widow's Watch skeleton).

**Status:** needs-triage

- [ ] Logkeeper, Chaplain and Bilge Rat act only on the Middle Watch after a Cast Overboard; the others' prompts do not change with it. Covered by a Room Server timing test.
- [ ] Navigator learns nothing when the chosen seat has never charged.
- [ ] Addled findings come from a Captain's decision over the legal answers.
- [ ] False Colours apply where an ability examines a player.
