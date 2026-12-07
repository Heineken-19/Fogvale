# One engine, several Editions, in neutral engine vocabulary

Ködfalva will ship more than one setting: the original Ködfalva (Fogvale) Edition and a second, ship-themed Edition, Widow's Watch, with the Host choosing the Edition in the lobby. We decided that both run on the same Rules Engine, Room Server and Storyteller adapter. An Edition is data plus role abilities: its role catalogue, its distribution table, the role categories it uses, its display texts in every room language, and its Storyteller style. The engine, the protocol and the code speak a neutral vocabulary (Leader, Accomplice, Commoner, Burdened, Stranger, Unreliable, …); setting words such as Fog, Fogwalker or The Drowned are display names that belong to one Edition.

## Considered Options

- **Two separate games (fork or second app)**: each setting free to diverge, but every fix to rooms, timers, secrecy and the Storyteller has to be made twice.
- **Ködfalva words stay the engine's words, other Editions reskin them**: the smallest change, but the code would keep calling a drowned ship's captain "the Fog", and every later Edition would inherit the confusion.
- **Neutral engine vocabulary, Editions as data** (chosen): a one-off rename, after which adding an Edition never touches the shared terms.

## Consequences

- `GLOSSARY.md` is split: engine terms (used in code, tests and docs) and, per Edition, the display name of each term in HU and EN.
- A role belongs to exactly one Edition; two Editions may reuse the same ability code under different names.
- The engine may know categories that only some Editions use (Stranger in Ködfalva, Burdened in Widow's Watch); each Edition's distribution table says how many of each it deals.
- Secrecy rules, ADR-0001 and ADR-0002 hold for every Edition unchanged.
- Every Edition's names, roles and texts must be original, like Ködfalva's own.
