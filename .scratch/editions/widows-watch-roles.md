# Widow's Watch: role spec (draft 2)

Status: needs-triage (draft for review; open decisions at the end)

Reworks `roles.md` (draft 1) for ticket 05. Engine terms follow the Editions spec (`.scratch/editions/spec.md`); this file gives Widow's Watch's display names and roles. Every mechanic here is meant to be original to Ködfalva: where draft 1 mirrored an existing game's role, the role was dropped or given a different trigger, effect or cost.

## Setting

The whaler *Widow's Watch* sails home through a black winter sea. Its captain drowned in a storm, and something came back aboard wearing a sailor's face. The Captain (the Storyteller) keeps the log and wakes the crew one by one at night.

## Display names

| Engine term | EN | HU |
|---|---|---|
| Edition | Widow's Watch | Widow's Watch |
| Good / Evil | Crew / Deep | Legénység / Mélység |
| Leader | The Drowned | A Vízbefúlt |
| Accomplice | Mutineer | Lázadó |
| Commoner | Hand | Matróz |
| Burdened | Landsman | Szárazföldi |
| Unreliable | Addled | Kótyagos |
| Guise | False Colours | Hamis lobogó |
| Night / Day | Middle Watch / Day Watch | Éjféli őrség / Nappali őrség |
| Nomination | Charge | Vádemelés |
| Execution | Cast Overboard | Vízbe vetés |
| Dawn | Eight Bells | Nyolc harangütés |
| Ghost / Ghost vote | Shade / Last Bell | Árny / Utolsó harang |
| Omen | Message in a Bottle | Palackposta |
| Succession | The Drowned rises again | A Vízbefúlt újra felbukkan |
| Storyteller | Captain | Kapitány |
| Chronicle | Ship's Log | Hajónapló |

## Distribution

Same as Ködfalva's table, with Landsmen in the Stranger column (Widow's Watch has no Strangers):

| Players | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Hand | 3 | 3 | 5 | 5 | 5 | 7 | 7 | 7 | 9 | 9 | 9 | 10 |
| Landsman | 0 | 1 | 0 | 1 | 2 | 0 | 1 | 2 | 0 | 1 | 2 | 2 |
| Mutineer | 1 | 1 | 1 | 1 | 1 | 2 | 2 | 2 | 3 | 3 | 3 | 3 |
| The Drowned | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 | 1 |

Press-Ganger changes one Hand into a Landsman at setup; the seed picks which.

## Hands (Commoner, 12)

| Role (EN / HU) | Ability | Engine mechanism |
|---|---|---|
| **Navigator** / Navigátor | Each Middle Watch from the second: choose a living seat. You learn the side of the last player that seat charged (nothing if it has never charged). | Night info from Day records |
| **Logkeeper** / Hajónaplós | Each Middle Watch after a Cast Overboard: you learn how many Deep players voted for it. | Night info from Day records |
| **Lookout** / Őrszem | Each Middle Watch: choose clockwise or anticlockwise. You learn how many living seats you pass, starting with your neighbour, before the first living Deep seat. | Seating circle |
| **Chaplain** / Tábori lelkész | Each Middle Watch after a Cast Overboard: choose a living seat. You learn whether it is on the same side as the player Cast Overboard. | Night info from Day records |
| **Ship's Surgeon** / Hajóorvos | Each Middle Watch from the second: choose another seat (not the same one two watches in a row). If the Drowned takes it tonight, it survives, but the fever leaves it Addled until the next Middle Watch ends. | Protection; Unreliable from an event |
| **Diver** / Búvár | Once per game, during a Middle Watch: choose a Shade. You learn their true role. | Prompt that targets Shades |
| **Scribe** / Írnok | When you are a Shade, your Message in a Bottle may be up to three words. | Omen length per role |
| **Quartermaster** / Szállásmester | Once per game, at the start of a Day Watch with exactly four players alive: you may name a living seat publicly. If it is the Drowned, it dies and cannot rise again; if not, you die. | Day ability; Succession blocked |
| **Signalman** / Jelzőmester | Once per game, at the start of a Day Watch: fire a flare. Everyone learns how many Deep players are alive. | Day ability; public information |
| **Albatross** / Albatrosz | If the Drowned takes you, its next attack fails. | Leader attack modifier |
| **Rigger** / Árbocmászó | Each Middle Watch: choose a seat. You learn whether it used a Middle Watch ability tonight. | Night info from Night choices |
| **Deckhand** / Fedélzeti matróz | No ability. May appear more than once. | (exists) |

## Landsmen (Burdened, 4)

| Role (EN / HU) | Drawback | Engine mechanism |
|---|---|---|
| **Seasick Passenger** / Tengeribeteg utas | No ability. After a Day Watch on which you voted for a Cast Overboard, you are below deck: you cannot vote on the next Day Watch. | Vote restriction from an event |
| **Stowaway** / Potyautas | If you are Cast Overboard, the Drowned takes two seats on the next Middle Watch. | Two attacks in one Night |
| **Siren-Struck** / Szirénbűvölt | On the first Middle Watch, the Drowned learns which seat you are. | Leader Night 1 information |
| **Landlubber** / Szárazföldi patkány | You cannot charge anyone. | Nomination restriction |

## Mutineers (Accomplice, 5)

| Role (EN / HU) | Ability | Engine mechanism |
|---|---|---|
| **Sea-Witch** / Tengeri boszorka | On odd Middle Watches (1st, 3rd, 5th…): choose a seat. It is Addled until your next choice. | Unreliable (exists), odd-Night prompt |
| **Turncoat** / Köpönyegforgató | You fly False Colours (a Hand role not in play, chosen by the Captain). On the first Middle Watch, you learn the roles of both living neighbours. | Guise (exists); seating circle |
| **Press-Ganger** / Kényszertoborzó | At setup, one Hand (picked by the seed) is replaced by a Landsman, and on the first Middle Watch you learn which seat it is. | Setup change |
| **First Mate** / Első tiszt | The Heir: if the Drowned dies other than by its own attack, you become the Drowned. | Heir (exists) |
| **Bilge Rat** / Fenékpatkány | Each Middle Watch after a Cast Overboard: you learn the true role of the player Cast Overboard. | Night info from Day records |

## The Drowned (Leader, 1)

| Role (EN / HU) | Ability |
|---|---|
| **The Drowned** / A Vízbefúlt | Each Middle Watch from the second: choose a seat; it is taken by the sea. You may choose yourself and name a living Mutineer, who becomes the Drowned (Succession, as in the core rules). |

## Middle Watch order

**First Middle Watch:** Sea-Witch → Deep players learn each other → Siren-Struck shown to the Drowned → Press-Ganger → Turncoat → Lookout → Rigger.

**Every other Middle Watch:** Sea-Witch (odd watches only) → Ship's Surgeon → The Drowned (Albatross and Stowaway resolve here) → Rigger → Lookout → Navigator → Logkeeper → Chaplain → Bilge Rat → Diver → Message in a Bottle.

**Day Watch:** Signalman and Quartermaster at the start, before the first Charge; Signalman first.

## Captain's decisions (all from engine options, ADR-0001)

- False information for each Addled player's finding (exists): Navigator, Logkeeper, Lookout, Chaplain, Rigger, Diver, Signalman (a false count is broadcast to everyone).
- Turncoat's False Colours (exists, Guise decision).
- Which Hand the Press-Ganger replaces is seeded, not a Captain's decision (D6).

## Dropped from draft 1, and why

| Draft 1 role | Why | Replacement |
|---|---|---|
| Purser, Bosun | One-of-three-seats info and count-around-you info mirror existing roles | Navigator, Logkeeper (vote-record info) |
| Sailmaker | Learning the executed player's role is an existing role's ability | Bilge Rat gives it to the Deep side instead |
| Royal Marine, Gunner, Powder Monkey, Ship's Cat | Near copies of existing roles | Rigger, Diver, Scribe, Quartermaster (changed) |
| Grogged Sailor, Jonah | Near copies (a false own role; registering as Evil) | Seasick Passenger, Landlubber |
| Widow | Same name and trigger as an existing role | First Mate, our own Heir rule |
| False Colours as Leader bluffs | An existing mechanic | The name now shows Guise |

## Decisions

- **D1 (decided)** The Edition is called *Widow's Watch* in both languages.
- **D5 (decided)** Seasick Passenger has no ability; its drawback is a vote restriction instead of Addling.
- **D6 (decided)** The seed picks which Hand the Press-Ganger replaces.
- **D7 (decided)** Only the Drowned kills on the Deep side; the Mutineers' power is information and Addling.

## Open decisions

- **D2** Can Unreliable make a non-information ability fail (an Addled Surgeon's protection, an Addled Drowned's attack)? Core rule today: no, Unreliable affects information only. This draft assumes no.
- **D3** Does Signalman's count include players with False Colours as Crew (Turncoat)? Proposal: no, the count is true unless the Signalman is Addled.
- **D4** Quartermaster: is "exactly four alive" too rare? Alternative: "four or fewer, once per game".
- Balance needs playtesting before the set is final.
