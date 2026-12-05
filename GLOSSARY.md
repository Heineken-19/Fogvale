# Ködfalva

A browser social-deduction game for 5–16 friends playing remotely. An AI Storyteller runs each game: it wakes players privately at night, narrates, and makes the judgement calls the rules leave open. Every term has a Hungarian display name (shown as _HU_).

## Sides

**Good**:
The side of the Woodfolk and Good Strangers; it wins the moment the Fog dies without a Succession.
_HU_: Jó
_Avoid_: Town, village team

**Evil**:
The side of the Fog, the Fogwalkers and Evil Strangers; it wins the moment at most two Good players are alive.
_HU_: Gonosz
_Avoid_: Mafia, wolves, the Fog (as a team name)

**Woodfolk**:
A Good player with a Woodfolk role; the Woodfolk are the majority of the table (singular and plural: "a Woodfolk", "three Woodfolk").
_HU_: Erdőlakó
_Avoid_: Villager, Falusi, citizen, townsperson

**Fog**:
The Evil leader and killer; exactly one player is the Fog at any time, and the word never names the team.
_HU_: Köd
_Avoid_: Demon, werewolf, boss

**Fogwalker**:
An Evil player with an ability who helps the Fog; the Fog and the Fogwalkers know who each other are, but not each other's abilities.
_HU_: Ködjáró
_Avoid_: Minion, henchman

**Succession**:
The Fog passing to a living Fogwalker when the Fog dies, so the game continues: to the heir the Fog names when it attacks itself, or to a living Heir when the Fog dies any other way.
_HU_: Utódlás
_Avoid_: Promotion, respawn

**Heir**:
A kind of Fogwalker role that becomes the Fog when the Fog dies by any means other than its own attack.
_HU_: Örökös
_Avoid_: Successor, second-in-command

**Guise**:
The role a player appears to be when a Good ability examines them, if that differs from their true role; the Storyteller picks it from the legal options.
_HU_: Álca
_Avoid_: Disguise, mask, registering as

**Stranger**:
A player whose side (Good or Evil) is secretly assigned by the Storyteller and is unknown to everyone, the Stranger included; they win or lose with that side. An Evil Stranger is always Foggy.
_HU_: Jövevény
_Avoid_: Outsider, neutral, wildcard

## Game flow

**Night**:
The phase in which players use their secret abilities, each prompted privately by the Storyteller, and the evil side attacks.
_HU_: Éjszaka

**Day**:
The phase of open discussion, nominations and voting; at most one player is executed per Day, and possibly none.
_HU_: Nappal

**Night prompt**:
What a player sees privately during the Night: either information for them or a choice of players to make; players with nothing to do see only that the Night is in progress.
_HU_: Éjszakai felkérés
_Avoid_: Wake-up call, turn

**Dawn**:
The moment a Night ends: its choices resolve in the Night order and the morning news names who died, without revealing their roles.
_HU_: Hajnal

**Nomination**:
A living player's proposal, once per Day, that another player be executed; each player can be nominated at most once per Day.
_HU_: Jelölés
_Avoid_: Accusation

**Execution**:
Removal of the player with the most votes at the end of the Day, if that is at least half of the living players; a tie means no execution.
_HU_: Kivégzés
_Avoid_: Lynch, vote-out

## Storyteller

**Storyteller**:
The AI game master that wakes players, narrates, and chooses among the legal options whenever the rules leave a decision open.
_HU_: Mesélő
_Avoid_: Narrator, GM, host

**Room**:
A group of friends gathered to play, reached by its room code or invite link; it holds the lobby and, one at a time, their games.
_HU_: Szoba
_Avoid_: Lobby (for the room itself), table, server

**Lobby**:
The waiting stage of a Room before a game starts, where players gather and the Host configures the game.
_HU_: Lobby
_Avoid_: Waiting room

**Invite link**:
A link that opens the game with the Room's code filled in; the room code is the same thing to type by hand.
_HU_: Meghívó link
_Avoid_: Join URL

**Host**:
The player who created the room; they configure the game and its timers but know nothing more than any other player.
_HU_: Házigazda
_Avoid_: Admin, owner

**Chronicle**:
The complete true state of a game (every role, side, Foggy status and death), seen by the Storyteller and glimpsed only through specific abilities.
_HU_: Krónika
_Avoid_: Board, grimoire, game state

**Foggy**:
A player status in which the player's ability may return false information without their knowledge; the Storyteller chooses which false information.
_HU_: Ködös
_Avoid_: Poisoned, drunk, confused

**Role set**:
The roles in play in one game, drawn by the game for the player count and editable by the Host.
_HU_: Szerepkészlet
_Avoid_: Script, deck

**Epilogue**:
The Storyteller's closing narration once a side has won, revealing every role, side and Foggy status and who was misled when.
_HU_: Epilógus
_Avoid_: Summary, recap

## After death

**Ghost**:
A player who has been killed or executed; they still watch and reason with the living, but have no ability and cannot nominate; they act only through a Ghost vote and an Omen, and their only Night prompt is the chance to leave their Omen.
_HU_: Szellem
_Avoid_: Dead player, spectator

**Ghost vote**:
The single vote a Ghost may cast during the rest of the game.
_HU_: Szellemszavazat

**Omen**:
A one-word message a Ghost may leave once per game, which the Storyteller weaves into the next morning's narration.
_HU_: Ómen
_Avoid_: Clue, hint
