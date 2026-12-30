# Monete: campo numerico visibile e spesa/guadagno rapido

## Esito
Segnalazione utente (2026-11-20, telefono): in modifica monete restavano solo «+/−» e le conversioni, senza modo di scrivere un valore. Corretto: campo numerico ben visibile, cancella-e-riscrivi senza salti a 0, nuovo blocco «Importo / Moneta / Spendi / Ricevi». Stesso comportamento su desktop.

## Causa (misurata, non ipotizzata)
- A 375 px il campo `.currency-input` misurava **10 × 44 px**: la regola `.mobile-sheet-content .gear-panel .currency-grid` (4 colonne da 84,75 px) batte quella `auto-fit minmax(140px)`, e `.currency-input { flex:1; width:0 }` lo riduceva a una fessura (screenshot `prima-375.png`).
- `parseInt(value) || 0` a ogni cancellazione rimetteva 0: scrivere «42» dopo aver cancellato dava «042» (verificato nel browser).

## Cosa è cambiato
- `src/components/desktop/CurrencyEditor.tsx` (nuovo): la sezione monete estratta da `GearPanel.tsx` (che ora la usa). Campo `type="text" inputMode="numeric"`, solo cifre (max 9), **bozza** del solo campo col focus: il valore è applicato a ogni cifra valida, il campo vuoto resta vuoto mentre si scrive e diventa 0 solo al blur.
- `src/utils/currencySpend.ts` (nuovo): `spendCoins` / `receiveCoins`, funzioni pure.
- `src/i18n/en.ts` e `it.ts`: chiavi `currency.amount/spend/receive/coin/notEnough/valueFor`.
- CSS: `desktop.css` (campo 64 px, stile del blocco rapido) e `mobile-character-sheet.css` (in modifica la griglia monete è 2×2, campo ≥ 64 px e 16 px, controlli del blocco rapido da 44 px).

## Regola di spesa (scelta dopo consulto advisor)
1. Se la ricchezza totale è minore dell'importo: **blocca**, nulla cambia, avviso in linea (`role="alert"`: «Monete insufficienti per questo importo»).
2. Altrimenti si paga prima con la moneta scelta; poi si rompe la moneta più grande più vicina, col resto reso in monete più piccole di quella rotta (greedy); solo se non bastano le più grandi si usano le più piccole (10 = 1). Il borsellino non viene rimescolato oltre il necessario.
3. «Ricevi» aggiunge solo alla moneta scelta. Importo intero ≥ 1: con campo vuoto o 0 i pulsanti sono disabilitati. Un solo aggiornamento del personaggio per operazione.
4. **Nota sull'esempio del brief:** «spendi 5 ma con 0 ma e 1 mo» dà **5 ma** (1 mo = 10 ma, resto 5 ma), non 9 ma. Il test usa 5.

**Conferma dell'utente (via coordinatore, 2026-11-20):** nessun blocco per una moneta che non basta; il resto si cambia da solo dalle monete più grandi (si rompe la più vicina fra quelle disponibili, si ripete se serve); avviso e nessuna modifica solo se il totale non basta. La regola sopra lo fa già: test di un passo (1 mo → 5 ma), due passi (1 mp → 9 mo + 5 ma; con anche mo, rompe la mo) e totale insufficiente.

## Revisione del coordinatore (2026-11-20)
1. **Input non numerico rifiutato, non corretto:** «2,5», «1.5», «-5», «1a2-» non vengono più ripuliti in 25/15/5/12. Il valore non è applicato, il campo mostra il testo digitato con bordo rosso (`aria-invalid`) e un avviso `role="alert"` («Solo numeri interi…»); stesso comportamento nel campo Importo (Spendi/Ricevi disabilitati). Test per ciascuno dei 4 casi.
2. **Spesa con una divisione** (`currencySpend.ts`): per ogni moneta più grande si calcola quante ne servono (`ceil`) invece di rompere una moneta per giro; stessi risultati, test con 300 000 000 mp e importo 123 456 789 mr.
3. **aria-label dei ±** da chiavi i18n `currency.decrease` / `currency.increase` («Togli 1 MO», «Aggiungi 1 MO»; EN «Remove 1 GP», «Add 1 GP»).
4. **320 px:** sotto 360 px la griglia in modifica passa a una colonna (campo 200×44 px); misurato nessun overflow (`scrollWidth` 320, bordo destro massimo 308). A 375 restano 2 colonne (75,5×44), a 1440 64×27. Screenshot `dopo-320.png`, `dopo-375-rev.png`.
5. **Bug preesistente `currencyToGold`** (`src/utils/currency.ts`): 1 mp valeva 100 mo, ora 10 (come `getTotalWealthGp` e `deductCurrency`); corretta anche `formatPrice` (stessa tabella, non usata altrove). `canAfford` è usata da EquipmentBrowser, WeaponsPanel e modali di armature, scudi e armi: ora 1 mp contro 50 mo → non acquistabile; 5 mp + 1 mo contro 51 mo → sì (`currency.test.ts`). Altre tabelle di conversione controllate: `inventoryData.ts`, `deductCurrency`, `values.ts` (legacy), test di vendita: già corrette (pp = 10 mo).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole nuove in `mobile-character-sheet.css` (dentro la media query, selettori più specifici di quelli esistenti, niente `!important`) e le classi `.currency-*` già vivono in `desktop.css`, dove ho aggiunto `.currency-quick*` accanto alle sorelle.
- Elementi toccati: `.currency-input`, `.currency-grid` (solo in modifica), `.currency-quick*` (tab Equipaggiamento della scheda; modifica monete aperta).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .currency-input | 50×27 | 64×27 | 10×44 | 75,5×44 |
| .currency-btn (±) | 24×24 | 24×24 | 44 di larghezza | 44 di larghezza |
| colonne .currency-grid | 4 × 213 | 4 × 213 | 4 × 84,75 | 2 × 171,5 |
| .currency-quick-input | – | 434×32 | – | 171,5×44 (16 px) |

Misure a 390 px: il kit QA (`lib.mjs`) forza 375 px quando `mobile` è attivo, quindi la misura «390» coincide con la 375; con 390 reali le colonne sarebbero 2 × ~179 px (stessa struttura, più spazio). Screenshot: `docs/report/monete-mobile/` (`prima-375`, `dopo-375`, `dopo-375-scritto` con 42 scritto, `prima-1440`, `dopo-1440`).

## Test
- `src/utils/currencySpend.test.ts` (8): spesa dalla moneta scelta, 1 mo → 5 ma, 1 mo → 1 mr (9 ma + 9 mr), rottura della più grande, uso delle più piccole, importo oltre il totale (blocca senza modificare), azzeramento esatto, ricevi.
- `src/components/desktop/CurrencyEditor.test.tsx` (6, wrapper con stato): inputMode numerico, valore esatto 137, cancella e riscrivi (vuoto, poi 42 e non 042; blur vuoto = 0), caratteri non numerici ignorati, Spendi/Ricevi, spesa oltre il disponibile con avviso.
- Comando: `npx vitest run` dei due file + `GearPanelCarry.test.tsx`: 16/16 verdi. Prova nel browser (Playwright, dev server sulla 5233, fermato): scritto 137, cancellato (campo vuoto), riscritto 42 → 42, a 375 e 1440.

## Da ricontrollare nel browser
- Telefono reale (iOS): nessuno zoom al focus dei campi (16 px) e tastiera numerica.
- 390 px reali e modo scuro/chiaro del blocco «Importo».
- Spendi/Ricevi cliccati nel browser (coperti solo dal test DOM).

## Non verificato
Suite completa (non lanciata, spetta al coordinatore). `npm run check:delegato -- --base HEAD --audit`: tutto OK (tsc 0 errori, eslint 0, audit 435 test verdi) salvo «area» per gli screenshot, poi rieseguito senza `--audit` con gli stessi file elencati e VERDE. Nota: `--base main` dà falsi KO su tutto il branch `lavoro` (main è dietro di molti commit).

## Advisor
1 consultazione prima del codice: ha fissato la regola di spesa, segnalato l'errore aritmetico dell'esempio, l'uso di una bozza unica e di un solo `onCharacterUpdate`, la causa da misurare prima di correggere.
