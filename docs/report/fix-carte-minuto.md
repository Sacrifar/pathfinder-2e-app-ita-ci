# Carte da 1 minuto e fine dello scontro

## Esito

Fatto. Branch `claude/fix-carte-minuto` (da `origin/lavoro/migliorie-6` fd9e3abe1), commit della correzione 5d729e7fc, PR in bozza #736 verso `lavoro/migliorie-6`. Con «Svuota iniziativa» (il pulsante che il brief chiama «Azzera iniziativa») ora finiscono anche le carte accese la cui durata scritta è al massimo 1 minuto (10 round), qualunque numero di round resti.

**Quante carte cambiano: 155 voci di libreria** (prima restavano, ora finiscono):

| durata | voci |
|---|---|
| 1 minuto, con contatore | 125 |
| 1 minuto, senza contatore (sostenute, o che dipendono dall'incantesimo) | 21 |
| 2-5 round (Angelic Wings senza contatore compresa) | 9 |

In più: le 4 composizioni da 1 round quando Composizione Persistente le porta a 3-4 round, e la carta di Benedizione (regole scritte a mano, fuori libreria). Le 118 voci da 1 round finivano già. Il conto viene da un confronto prima/dopo su tutta la libreria (154 voci) più Zerk stadio 1, assente dai dati generati vecchi del worktree nel primo giro.

**Restano** quelle da 2, 5, 10, 20, 30 minuti, da 1 ora in su, senza durata, e le carte ricevute da un alleato (seguono la sua offerta).

## File e comportamento

- `src/utils/compositionDuration.ts`, stesso percorso della #733 (`initiativeClearedAt` → `applyCombatResetEffects` → `endEncounterEffects`):
  - `endsWithEncounter` prende anche le durate scritte «1 minutes» e «1-10 rounds». Guarda la durata della voce, non i round rimasti: una carta da 10 minuti con 8 round resta.
  - `endEncounterEffects` ritira anche le offerte con `rounds` di catalogo fino a 10, comprese quelle con regole scritte a mano: Benedire, **Benedizione**, Protezione, Chiamata alle Armi, Acquazzone, Balsamo dell'Oceano, Sicurezza, Sicurezza Superiore e le composizioni prolungate. La carta di chi lancia va via con l'offerta.
  - Con la carta se ne vanno i suoi PF temporanei.
- `src/utils/turnEffects.ts`: solo il commento di `applyCombatResetEffects`.
- `docs/MAPPA-APP.md`: riga «PF temporanei di un effetto», aggiornata la frase sulla fine dello scontro.

### Voci da 1 minuto che restano (`MAY_OUTLAST_A_MINUTE`)

| voce | perché |
|---|---|
| Dragon Wings | «Heightened (8th) The duration increases to 10 minutes.» |
| Musical Accompaniment | «Heightened (2nd) The duration increases to 10 minutes.» |
| Eye of the Arclords | «It can remain open for 2 minutes if you're a master in Arcana, or 5 minutes if you're legendary.» |
| Albatross Curse (Failure) | «Critical Failure As failure, but the duration is 1 hour.» (una sola carta per i due gradi) |

Angelic Wings finisce: 3 round, 1 minuto dal 5° grado.

### Regola

Incantesimo Benedire / Benedizione: durata 1 minuto. La scelta di farle finire con lo scontro è del compito (un combattimento concluso si considera abbia consumato il minuto); il manuale non dice che un effetto da 1 minuto finisca con lo scontro. Non ho consultato i .txt: nessun dubbio su Foundry contro manuale.

## Comandi eseguiti (con risultato)

- `npm run generate:pf2e-data`: exit 0 (i dati del worktree erano vecchi: 11 test sullo Zerk rossi prima di rigenerare).
- Test dei 159 file che usano durate, offerte, turni o la libreria (dopo la correzione, `maxForks=2`): 159 file, 2949 verdi. Poi ho corretto il test della composizione prolungata e rilanciato i 7 file principali: 158 verdi.
- `gameDataModuleScan` (config isolata): 2 verdi.
- ESLint sui file toccati: exit 0.
- `npm run test:guardie`: **non lanciato** (il brief lo esclude). `check:delegato`, `tsc -b`, suite completa, audit e build: non eseguiti, li fa la CI.

## Checklist

1. Test rosso prima del fix: sì, elenco sotto.
2. Stringhe in entrambe le lingue: n.a., nessuna stringa nuova.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a., nessun rilevatore di talento o oggetto nuovo.
5. Livello: n.a., la fine dello scontro non dipende dal livello.
6. Righe inerti nel pannello: n.a.
7. Dati calcolati salvati nell'inventario: no.
8. Desktop e mobile: logica condivisa; non verificato nel browser.
9. Doppia applicazione: sì; offerta e carta si tolgono insieme con `removeManualAllyOffer`, e una seconda passata non trova nulla.
10. Il report dice quello che fa il codice: sì.
11. Regola: vedi «Regola» sopra; le quattro eccezioni hanno la frase della `description` e il test sull'intera libreria.
12. Advisor: sì.
13. Estensione ad altri oggetti: sì, per gruppo di durata e non voce per voce. Ho cercato nelle `description` delle fonti le durate più lunghe di 1 minuto (le quattro eccezioni); le 155 voci sono coperte dal test sull'intera libreria, non lette una a una.
14. Test di tutta l'area: sì. Riscritti sulla regola nuova (si aspettavano che Benedire, Protezione o una composizione prolungata restassero): `encounterEffects.test.ts` (Benedire → Eroismo, `spell:protection` → `spell:resist-energy`), `compositionDuration.test.ts` (2), `libraryEffectCounter.test.ts` (1), `allyOffersManual.test.ts` (1).
15. Tutte le strade dello stesso dato: carte (`activeEffects`), offerte (`manualAllyOffers`), PF temporanei, doni del GM (`sessionGift`: non sono `fromAlly`, quindi finiscono anche loro), offerte ricevute (seguono l'alleato).
16. Collisioni e doppioni: nessuna chiave nuova.

Altri lettori controllati: `applyCombatResetEffects` / `applyEncounterEndEffects` (`useTurnEffects`), `endOneRoundAllyOffers` e `endOneRoundActiveEffects` (restano come prima), `endTimedEffectsOnRest` (non cambia).

## Test visti rossi prima del fix

- `encounterEffects.test.ts` › «Bless (1 minuto) finisce anche con round rimasti…», «Stoke the Heart / Angelic Wings / Life Boost / Untwisting Iron Pillar: finisce», «in tutta la libreria…», «le offerte da 1 minuto sono ritirate con la propria carta…», «con una carta da 1 minuto se ne vanno anche i suoi PF temporanei».
- `encounterEffects.test.ts` › «una composizione prolungata (4 round)…»: nella prima versione passava anche senza correzione (l'eroe non aveva Composizione Persistente, l'offerta si fermava a 1 round); corretto e visto rosso togliendo la correzione.
- `useTurnEffects.encounterEnd.dom.test.tsx` › «le carte accese: quella da 1 minuto finisce, quella da 10 minuti resta».

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

Serve una sessione con GM e giocatore; personaggio `scripts/qa/fixtures/A-guerriero-rune-incorporate-L5.json`.

1. Scheda del giocatore in sessione: «+Bonus» → Effetti → accendi Benedire ed Eroismo. GM: «Svuota iniziativa». Atteso: la carta Benedire sparisce, quella di Eroismo resta.
2. Stesso personaggio: accendi Chiamata alle Armi (PF temporanei) → «Svuota iniziativa» → carta sparita, PF temporanei a 0.
3. **Fixture mancante, da creare** (un personaggio con l'incantesimo Benedizione; nessuna fixture lo ha): scheda in sessione → «I miei bonus agli alleati» → offri Benedizione → «Svuota iniziativa». Atteso: la carta Benedizione di chi lancia e l'offerta spariscono, e l'alleato perde la carta ricevuta.

## Non verificato

- Nulla nel browser.
- I doni del GM che accendono una carta da 1 minuto: che finiscano anche loro viene dalla lettura di `sessionGift.ts` (non sono `fromAlly`), senza test.
- I bonus scritti a mano (`character.buffs`) con durata 10 round restano dopo «Svuota iniziativa»: fuori dal compito (solo carte di libreria e offerte).

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: nessuna.
- Candidato hook: test su un worktree con dati generati vecchi → rossi falsi (lezione già in LEZIONI-AGENTI riga 40, ripetuta) → rimedio: `npm run generate:pf2e-data` quando `effect-library.json` o `custom-items` sono più nuovi del blob generato.
- Candidato strumento: quello già segnalato dalla #733 (stampare, per ogni effetto di libreria, la frase sulla durata della fonte): l'ho rifatto a mano anche qui.

## Advisor

Due consultazioni. La prima (prima del codice) ha indicato di decidere sulla durata scritta e non sui round rimasti, di ritirare le offerte e non solo filtrare le carte (Benedizione ha una carta senza durata) e di decidere una per una le voci senza contatore. La seconda, a lavoro committato, ha chiesto di controllare i chiamanti del reset (`applyEncounterEndEffects` ha un solo chiamante, `useTurnEffects`, dietro `isEncounterEndTransition`) e le attese della vecchia regola in `scripts/qa` (nessuna), e di dichiarare le conseguenze note.

## Decisioni (opzione consigliata già applicata)

1. Le carte sostenute «fino a 1 minuto» finiscono con lo scontro.
2. Le quattro voci che possono durare più di 1 minuto restano.
3. Finiscono anche le carte da 1 minuto subite dal personaggio (penalità) e quelle mandate dal GM.
4. Conseguenza nota della regola richiesta: se il GM svuota l'iniziativa **prima** di un nuovo scontro, spariscono anche le carte da 1 minuto accese in anticipo (Benedire, un mutageno minore, Zerk stadio 1 con il suo +2 all'iniziativa).
5. Zerk stadio 1 e Demon Dust stadio 1 finiscono con lo scontro (lo stadio dura 1 minuto; la droga può durare di più e lo stadio successivo si accende a mano).
