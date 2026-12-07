# Ködfalva (angolul: Fogvale)

Böngészős társasjáték 5–16 barátnak, a titkos szerepes, „ki a gonosz?” műfajban. Egy AI Mesélő vezeti: éjjel felébreszti a játékosokat, narrál, és a szabálykérdésekre is válaszol. A hang Discordon megy, a játék a böngészőben. Magyarul és angolul.

A szabályok és a fogalmak a [GLOSSARY.md](GLOSSARY.md)-ben vannak, a teljes terv a [.scratch/core-game/spec.md](.scratch/core-game/spec.md)-ben.

## Indítás

Kell hozzá Node.js 24 vagy újabb.

```
npm install
npm run dev
```

Utána nyisd meg a http://localhost:5173 címet. A szerver a 3001-es porton fut, a Vite oda továbbítja a játék forgalmát. Egy szobához legalább 5 játékos kell; helyben több böngészőablakkal is kipróbálhatod.

| Parancs | Mire jó |
|---|---|
| `npm test` | az összes teszt (Windowson PowerShellből futtasd) |
| `npm run typecheck` | típusellenőrzés |
| `npm run build` | éles build |

## Közös munka

- **Feladatok:** a [.scratch/core-game/issues/](.scratch/core-game/issues/) mappában vannak, egy fájl egy ticket. Azzal kezdhetsz, amelyiknek a `Blocked by:` sorában felsorolt ticketek már készen vannak (minden pontjuk ki van pipálva).
- **Foglalás:** mielőtt nekiállsz, írd be a ticketbe a `Status:` sor alá, hogy `Claimed by: <neved>`, és pushold, hogy más ne kezdje el ugyanazt.
- **Ág és PR:** dolgozz külön ágon (`ticket-NN-rovid-nev`), és pull requesttel vidd be a fő ágba.
- **Minden ticketnél:** a tesztek, a típusellenőrzés és a build legyen zöld.

## Claude Code-dal

A projekt a Matt Pocock skilleket használja. Telepítsd egyszer a Claude Code-ban:

```
/plugin install mattpocock-skills@claude-plugins-official
```

Egy ticket megvalósítása:

```
/mattpocock-skills:implement .scratch/core-game/issues/NN-valami.md
```

Az ügynököknek szóló szabályok (titoktartás, fogalmak, buktatók) az [AGENTS.md](AGENTS.md)-ben vannak; a Claude Code ezt automatikusan beolvassa.

### Kezdő prompt új gépen

Ezt másold be egy új Claude Code munkamenetbe:

```
Olvasd el az AGENTS.md-t, a GLOSSARY.md-t és a .scratch/core-game/issues/ ticketjeit.
Mondd meg röviden, hol tart a projekt: mely ticketek készek (minden pont kipipálva),
melyek nyitottak, és melyikbe kezdhetek most bele (a Blocked by sora szerint kész,
és nincs rajta Claimed by). Utána várj, amíg kiválasztom.
```

## Helyi LLM (LM Studio)

Az AI Mesélő egy LM Studióban futó helyi modell lesz (OpenAI-kompatibilis API, a 13-as ticket köti be). Addig egy beépített helyettes Mesélő fut, így a játék és a tesztek LM Studio nélkül is működnek. Ha az LM Studio egy másik gépen fut, és csak a saját gépének (localhost) szolgál ki, a hálózat felé egy Windows `netsh interface portproxy` szabállyal és egy tűzfalszabállyal lehet kinyitni.
