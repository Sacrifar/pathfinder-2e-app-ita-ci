# Servitori: offerte degli alleati e stampa (PR 2 di 2)

Ramo `claude/feat-servitori-buff-2`, sopra `claude/feat-servitori-buff` (**da unire dopo #751**, e quindi dopo #749), PR in bozza verso `lavoro/migliorie-6`.

## Esito

- Le offerte degli alleati della sessione si accettano anche per un servitore, dal suo riquadro «Effetti e condizioni» («Dagli alleati»); il ritiro e il «non confermato» seguono le stesse regole del PG.
- La stampa dei compagni (pagina 5) conta effetti e condizioni di compagno, famiglio, costrutto ed evocazioni, e una riga «Effetti e condizioni» dice quali.
- La riga «Abile» del famiglio (scheda e stampa) conta anch'essa i modificatori: nella PR 1 mancava.
- Riga dell'iniziativa per il GM: nessuna modifica. Pubblica solo nome e PF dei servitori, che questi effetti non cambiano.

## File cambiati e comportamento

| File | Cosa |
|---|---|
| `utils/minionAllyOffers.ts` (nuovo) | accettazione e riconciliazione per servitore, con le funzioni di `allyEffects` |
| `hooks/useAllyEffectsReconcile.ts` | riconcilia anche i servitori |
| `components/desktop/MinionEffects.tsx`, `styles/minion-effects.css` | righe «Dagli alleati»; non elencate le offerte già prese né quelle a cui il servitore è immune (mentali sui privi di mente, linguistiche su chi non capisce) |
| `utils/minionStates.ts` | una carta di un alleato non sostituisce quella messa a mano; le spunte se ne vanno con la carta ritirata o scaduta (senza, l'offerta ripresa tornava già spuntata) |
| `utils/minionModifiers.ts` | una carta di un alleato non nasconde l'effetto dato dal PG (i due possono avere rango diverso: vale il più alto); nome italiano delle voci scritte a mano; nomi condivisi con la stampa |
| `utils/minionView.ts`, `pets/FamiliarSheetLines.tsx`, `PetsPanel.tsx` | abilità di Abile con i modificatori |
| `utils/printCompanions.ts` | numeri stampati uguali a quelli della scheda, con la riga di cosa contano |
| `utils/printCompanions.ts`, `pets/familiarLabels.ts` | revisione #752: in stampa resistenze, debolezze e immunità date dagli effetti, unite a quelle proprie (compagno, famiglio, costrutto; l'evocazione le aveva già dalla vista) |

La correzione comune delle resistenze è nella #751 (`docs/report/feat-servitori-buff.md`).

## Comandi eseguiti

- `npx tsc -b`: pulito.
- `npm run lint`: 0 errori (60 avvisi preesistenti).
- `npx vitest run` (maxForks 2) su pannelli dei compagni, SummonCard, InventorModal, SituationalEffectsPanel, components/print, printCompanions, turnEffects, summonedCreatures, compositionDuration, allyOffers, allyEffects, useAllyEffectsReconcile, summonModifiers, importCycles, chunkCycles, i18n, minion*, allyBuffCatalog, styles: 122 file, 1126 test verdi.
- Dopo l'unione di `lavoro/migliorie-6` (con #749 e #746; conflitti risolti in `InventorModal.tsx` e `printCompanions.ts`): `tsc` pulito, lint 0 errori, stessi test più `utils/print*` e `inventorConstruct`: 142 file, 1346 test verdi. I numeri di partenza delle ricette sono ricontrollati e invariati.

- Dopo la correzione delle resistenze (revisione #752): `tsc` pulito, lint 0 errori; stessi file: 144 file, 1362 test verdi. Test visto rosso per la stampa del compagno (`printCompanions.test.ts`).

- Dopo l'unione del ricontrollo della #751 (B3 e immunità del costrutto; in stampa le immunità proprie e date stanno in una riga sola, senza doppioni): `tsc` pulito, lint 0 errori, 81 file / 718 test verdi.

- CI rossa (run 49080911077): il mock di `gmSession` in `PetAreaDamage.dom.test.tsx` non aveva `activeSession`, che le carte dei servitori ora leggono per le offerte; con `isolate: false` gli altri rossi venivano a cascata. File con quel mock rilanciati isolati: unica radice. Dopo la correzione, 105 file (servitori e mock della sessione) in un solo processo, `maxForks=1`: 896 test verdi.

## Cosa NON è verificato

- Suite completa, isolati, audit, build, `test:guardie`: CI.
- Le righe «Dagli alleati» nel riquadro non hanno un test dell'interfaccia (servirebbe una sessione finta): la logica è coperta da `minionAllyOffers.test.ts`.
- Niente nel browser. La riga in più sulla carta stampata non è controllata a video nell'impaginazione (l'altezza delle carte la calcola `companionBlockMm` dalle righe).

## Misure CSS

`minion-effects.css` (vedi `docs/CSS-MAPPA.md`): aggiunto il blocco `.minion-effects-offers`; a 1440 e a 375: non misurato, nessun browser. Le spunte tengono i 44 px sotto i 768.

## Da ricontrollare nel browser

Ogni ricetta a 1440 e a 375, IT ed EN.

Con sessione (login). Due personaggi nella stessa sessione: A = `G-bardo-composizioni-L5`, B = `D-strega-famiglio-L5` (famiglio «Mimì»: CA 17, Tempra +9, Riflessi +7, Volontà +9, Percezione +8).

1. A lancia Inno Coraggioso e lo offre. Sulla scheda di B, linguetta Compagni, sotto il famiglio: «Dagli alleati» con la riga di Inno Coraggioso col nome di A. Spuntata: carta «Inno Coraggioso · da A · round rimasti: 2»; la riga sparisce dall'elenco; il PG di B non cambia. Spuntando «+1 … paura» i TS diventano +10 / +8 / +10.
2. A toglie l'offerta: la carta del famiglio sparisce da sola e i TS tornano +9 / +7 / +9. A la rioffre e B la riprende: la spunta «paura» è di nuovo spenta.
3. A = `G-campione-aura-L14`: «Aura di Vita» si accetta per il famiglio; nel pannello situazionale di B resta la sua riga per il PG.
4. B evoca anche una creatura priva di mente (per esempio uno scheletro, con `O3S6-mago-evocazioni-riti-L20` come B): sotto l'evocazione le offerte mentali di A (Inno Coraggioso) non compaiono; l'aura del campione sì.

Senza login:

5. **Stampa** (`Q18-ranger-gittata-L8`): Spaventato 2 sul compagno, poi stampa. Carta del compagno nella pagina 5: CA 21, TS +10 / +11 / +9, riga «Effetti e condizioni: Spaventato 2».
6. **Famiglio con Abile** (`D-strega-famiglio-L5`): nelle abilità del famiglio togliere quelle scelte e prendere Abile (Arcano): riga «Arcano +6». Spaventato 1: «Arcano +5», sulla scheda e in stampa.
7. **Resistenze in stampa** (`Q18-ranger-gittata-L8`): sul compagno «+ Effetto» → «Resistere all'Energia», Fuoco, grado 4, poi stampa. Carta del compagno: righe «Effetti e condizioni: Resistere all'Energia» e «Resistenze: fuoco 10» (EN «Resistances: fire 10»). Stessa prova sul famiglio (`D-strega-famiglio-L5`: «Resistenze: fuoco 10») e sul costrutto (`DCP1-inventore-costrutto-L3`: «Resistenze: Resistenza fuoco 10», come le sue righe proprie che portano già la parola).

## Visto di passaggio

- Con più famigli o compagni ogni riquadro elenca le stesse offerte: si accettano una per servitore.
- `docs/report/qa-n264-U.md` è non tracciato nel worktree: non è di questo lotto, non toccato.

## Altri lettori controllati

- `activeEffects` di un alleato: PG (`SituationalEffectsPanel`, invariato) e ora `MinionEffects`; ritiro in `useAllyEffectsReconcile`; scadenze in `turnEffects` (già per i servitori nella PR 1).
- Numeri dei servitori: scheda, finestre di classe, stampa. `sessionMinions.ts` pubblica solo nome e PF.
- Pagina 1 della stampa (PG): non toccata.

## Decisioni

1. Un'offerta si accetta per un servitore alla volta, come sul PG («sono nel raggio»).
2. La stampa fa come la pagina del PG: i numeri contano effetti e condizioni del momento, e il foglio li nomina. Le forme del costrutto (torretta, muro, antimagia) restano righe a parte come prima.
3. Le condizioni dei servitori non si pubblicano al GM (come quelle del PG).
4. Le offerte che danno resistenze le sommano a quelle del servitore; quelle che danno solo PF temporanei si possono accettare ma restano un promemoria (i PF temporanei dei servitori non sono gestiti).

## Checklist, test e advisor

- Test nuovi: `minionAllyOffers.test.ts`; casi in più in `printCompanions.test.ts`, `minionView.test.ts`, `minionModifiers.test.ts` (guardia sul tratto linguistico). Scritti insieme al codice: non visti rossi prima (provano funzioni e righe che prima non c'erano).
- IT ed EN: nessuna chiave nuova (riusate `minion.*` e `situational.*`).
- Nessuna riga nel pannello situazionale; sotto un servitore si elencano solo offerte che per lui si accettano davvero.
- Nessuna doppia applicazione: un solo bonus per tipo (carta dell'alleato e dono del PG insieme).
- Advisor: per questa PR una consultazione: ha chiesto la riga «cosa contano» in stampa, le spunte da togliere con la carta, la guardia sui linguistici e ricette con valori esatti; fatte tutte.
