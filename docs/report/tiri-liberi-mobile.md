# Tiri liberi su mobile (2 bug)

Branch `claude/tiri-liberi-mobile` (da `origin/lavoro/effetti-stampa-forme` 23800e5d3). Esito: entrambi i punti corretti.

## Punto 2: il dice box non si riapre dopo un tiro libero

**Causa.** `GlobalDiceDisplay` apre il pannello in un layout effect con dipendenze `[rolls.length, lastProcessedRoll, isInitialized]`. Il tiro libero fa `clearRolls()` + `rollDice()` nello stesso batch: la lista passa da `[vecchio]` a `[nuovo]`, quindi `rolls.length` resta 1 e l'effetto non rigira. Alla chiusura il pannello non azzera `rolls`, quindi: primo tiro libero (lista vuota → 1) apre; chiudi; secondo tiro libero (1 → 1) non apre. Un attacco o un'abilità aggiunge un tiro senza azzerare (la lunghezza cambia) e ripristina il comportamento. Non dipende dal dado (stesso dado due volte, o dadi diversi, fallisce uguale).

**Correzione** ([GlobalDiceDisplay.tsx](../../src/components/common/GlobalDiceDisplay.tsx)): nuova funzione esportata `latestRollKey(rolls)` (id del tiro in cima, ripiego sul timestamp); l'effetto dipende da quella chiave invece che dalla lunghezza, e `lastProcessedRoll` memorizza la chiave (stringa) invece del timestamp, così due tiri nello stesso millisecondo non si confondono. Gli aggiornamenti sul posto (risultato 3D) mantengono l'id: i dadi non si rilanciano.

**Test**: [GlobalDiceDisplay.reopen.test.ts](../../src/components/common/GlobalDiceDisplay.reopen.test.ts) (5 test: `[a]` → `[b]` a lunghezza uguale cambia la chiave; stesso dado/stesso istante con id diversi; aggiornamento 3D non cambia la chiave; lista vuota/senza id; tiro aggiunto allo storico). Non c'è un DOM nei test (niente jsdom/testing-library): il giro completo è provato nel browser.

**Browser (375x812, PG `A-guerriero-unicorn-rider-L2`, porta 5290).** Prima della correzione (file ripristinato temporaneamente al commit precedente): primo tiro d8 → box aperto; chiudi; apri menu, d8 → `overlay: false`, idem d20 e d8. Dopo: stesso giro con d8, d20, d8 → box sempre visibile con il tiro nuovo (totali diversi a ogni tiro). Stesso esito a 1440x900.

## Punto 1: etichette d10/d12/d20 a capo su telefono

**Causa.** Nel pannello (griglia 3 colonne) il pulsante ha `min-width: 44px` su mobile e `padding: 4px 8px`: il contenuto utile è 26 px, «d10» (grassetto) ne vuole ~28 e va a capo (altezza 58 px, 2 righe misurate).

**Correzione** in [src/styles/free-dice-roller.css](../../src/styles/free-dice-roller.css): `white-space: nowrap` sul pulsante e, nel blocco `@media (max-width: 768px)` già presente, `padding-inline: 4px`. Scelto questo file perché è l'unico che governa `.free-dice-roller__*` (CSS-MAPPA: «Dadi: tiro libero → `free-dice-roller.css`»; nessun altro file stilizza queste classi, verificato con grep). Niente `!important`, niente `style={{}}`.

**Misure** (righe di testo per pulsante, tramite `Range.getClientRects`): prima a 375: d10/d12/d20 = 2 righe, altezza 58; dopo: tutti 1 riga, altezza 44. A 1440: tutti 1 riga (48x36). Scatti in `scratchpad/qa/shots/panel-{prima,dopo}-375.png`.

## Da ricontrollare nel browser
- Scheda mobile 375 px: icona d20 in alto → pannello: d10/d12/d20 su una riga (fatto con Playwright; controllare anche 360 px).
- Tiro libero → chiudi → tiro libero di nuovo (fatto 375 e 1440); non provato: stesso giro dal pannello GM e con il tiro iniziale.

## Non verificato
- Suite completa e lint globale (compito del coordinatore). Nessuna prova con gesture touch reali oltre il clic emulato.
