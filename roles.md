# Widow's Watch: Role Set (v1) — DRAFT

> Draft for reaction. Nothing here is final until the "Original role set" ticket resolves.

22 roles: 13 Hands, 4 Landsmen, 4 Mutineers, 1 Drowned. All names, text and mechanics are original to *Widow's Watch*; each fills a structural slot known to balance in the genre, and a few (marked ★) are new ideas meant to add excitement.

Design limits: no role reads or changes vote counts; no role adds a phase; every target is a seat list or yes/no the engine can enumerate; every Captain's choice is picked from an engine-generated list.

## Hands (Crew, 13)

| # | Role | Ability | Slot |
|---|---|---|---|
| H1 | **Purser** | First Middle Watch: you learn one Crew role and three seats. Exactly one of those seats holds that role. | Starting info |
| H2 | **Bosun** | First Middle Watch: you learn how many Deep seats sit within two seats of you, on either side. | Starting info |
| H3 | **Lookout** | Each Middle Watch: choose clockwise or anticlockwise. You learn how many living seats you pass, starting with your neighbour, before reaching the first living Deep seat. | Nightly info |
| H4 | **Chaplain** | Each Middle Watch after a seat was Cast Overboard that day: choose a living seat. You learn whether it is on the same team as the seat Cast Overboard. | Nightly info ★ |
| H5 | **Sailmaker** | Each Middle Watch after a seat was Cast Overboard: if you voted yes on that court-martial, you learn its role. | Execution info ★ |
| H6 | **Ship's Surgeon** | Each Middle Watch except the first: choose a seat (yourself allowed, not the same seat two watches in a row). If the Drowned chooses that seat tonight, it is not Taken by the Sea. | Protector |
| H7 | **Royal Marine** | The first time the Drowned chooses you, you survive, and you learn that you were attacked. | Hard to kill |
| H8 | **Gunner** | Once per game, during the Day Watch: publicly fire on a seat. If it is the Drowned, it dies. If it is Crew, you die instead. | Day killer ★ |
| H9 | **Powder Monkey** | The first time you are court-martialled, if the seat that nominated you is Deep, it dies at once. | Nomination trap |
| H10 | **Ship's Cat** | When you die, in any way: choose a living seat. You learn whether it is Deep. | Death trigger |
| H11 | **Albatross** | If the Drowned takes you, it is Addled until the end of the next Middle Watch, so its next choice takes no one. | Death trigger ★ |
| H12 | **Quartermaster** | If three seats are alive at the start of a Day Watch and you are one of them: you may name one seat. If it is the Drowned, the Crew wins. If not, the Deep wins. | Endgame ★ |
| H13 | **Signalman** | Once per game, at the start of a Day Watch: fire a signal. Everyone learns how many Deep seats are alive. | Public info ★ |

## Landsmen (Crew, 4)

| # | Role | Drawback | Slot |
|---|---|---|---|
| L1 | **Grogged Sailor** | You do not know you are a Landsman: you are shown a Hand role that is not in play and believe it is yours. You are always Addled. | Setup Change (hidden) |
| L2 | **Jonah** | You may register as Deep, even as the Drowned. | Registers falsely |
| L3 | **Stowaway** | If you are Cast Overboard, the Drowned takes two seats on the next Middle Watch. | Execution penalty ★ |
| L4 | **Siren-Struck** | On the first Middle Watch, the Drowned learns which seat you are. | Known to the Deep ★ |

## Mutineers (Deep, 4)

| # | Role | Ability | Slot |
|---|---|---|---|
| M1 | **Sea-Witch** | Each Middle Watch: choose a seat (not the same one two watches in a row). It is Addled until your next choice. | Addler |
| M2 | **Turncoat** | You may register as Crew, even as a Hand. First Middle Watch: you learn the roles of both your living neighbours. | Registers falsely |
| M3 | **Press-Ganger** | Setup Change: two Hands are replaced by Landsmen. | Setup Change |
| M4 | **Widow** | If the Drowned is Cast Overboard while five or more seats are alive, you become the Drowned. (Other deaths of the Drowned do not trigger this.) | Heir ★ (theme name) |

## The Drowned (Deep, 1)

| # | Role | Ability |
|---|---|---|
| D1 | **The Drowned** | Each Middle Watch except the first: choose a seat. It is Taken by the Sea. If you choose yourself, you die and a living Mutineer of the Captain's choice becomes the Drowned. |

## Middle Watch order

**First Middle Watch**
1. Sea-Witch
2. Deep learn each other; the Drowned learns its False Colours (7+ seats)
3. Siren-Struck revealed to the Drowned
4. Turncoat
5. Purser
6. Bosun
7. Lookout

**Every other Middle Watch**
1. Sea-Witch
2. Ship's Surgeon
3. The Drowned (Royal Marine, Albatross, Stowaway resolve here)
4. Ship's Cat (if it died since its last chance)
5. Lookout
6. Chaplain
7. Sailmaker

Day Watch abilities: Signalman (start of day), Quartermaster (start of day), Gunner (any time before the day closes), Powder Monkey (on nomination), Ship's Cat (if it dies by day, it acts at once).

## Captain's judgement calls created

- **Addled seats** (Grogged Sailor, Sea-Witch target, Albatross-hit Drowned): which false information an Addled info role receives, from engine-generated options.
- **Registering falsely** (Jonah, Turncoat): whether they register falsely to each ability that checks them.
- **Purser**: which role and which two decoy seats to show.
- **Grogged Sailor**: which not-in-play Hand role the seat believes it holds.
- **The Drowned's self-kill**: which Mutineer inherits.
