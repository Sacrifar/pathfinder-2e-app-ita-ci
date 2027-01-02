# Revisione fix-soglia-1024 (T, claude/fix-soglia-1024)

Base 7ac4e79cd, punta a964028c7: dcaed379b (fix), 3d8407ec6 e a964028c7 (report). 64 file. Report di T: `docs/report/fix-soglia-1024.md`.

**Esito: da correggere, 1 rilievo basso (B1, solo documentazione).** Il codice è corretto: nessun buco, larghezze intere invariate, guardia efficace.

## Punti richiesti

### 1. Nessun buco rimasto: sì
- Ho scansionato tutte le condizioni `(max|min)-width` a punta a964028c7, nei CSS e nel codice TS. Le `min-width` in `@media` sono solo 480, 768, 1024, 1100 e 1200.
- Le `max-width` subito sotto sono tutte nella forma nuova: `767.98px` (76 nei CSS e 7 query nel codice), `1023.98px` (5), `1099.98px` (1), `1199.98px` (1).
- Le uniche `max-width` intere in N−1 rimaste non hanno nessuna `min-width` gemella, quindi non lasciano buchi: `1599px` (`gm-monsters.css:108`), `359px` (`mobile-character-sheet.css:282`), `709px` (container `gm-tracker`, `gm-session.css:660`). Sotto di loro vale lo stile di base.
- Nessuna `@container` ha una `min-width`.
- Nel codice:
  - `matchMedia`/`useMediaQuery` usano tutte `767.98px`, tranne `(min-width: 768px)` di `ResponsiveLayout.tsx:53`, che è il lato giusto della coppia;
  - le altre `matchMedia` riguardano `prefers-reduced-motion` e `pointer`;
  - nessun confronto su `innerWidth` fa da soglia: `hpPopoverPlacement.ts:15` e `SheetInitiativePanel.tsx:80` misurano lo spazio, non scelgono un layout;
  - `SessionPanel.tsx:143` (`width < 624`) è allineato alla container query `623.98px` e già coperto da `SessionPanelNarrow.dom.test.tsx:94`.
- Fuori da `src` (`index.html`, `public/`) non c'è nessuna soglia.
- `max-width: 1024px` non esiste più. L'unica, in `desktop.css`, stringeva `.level-sidebar`, una classe che nessun componente disegna: `printCss.test.ts:55` la cita proprio come nome morto. Passarla a `1023.98px` non ha effetti visibili.
- **Restano sovrapposizioni** a 480, 768, 1100 e 1200, con `max-width` e `min-width` uguali. Non sono buchi e sono preesistenti. Le 28 `max-width: 768px` sono volute (finestre compatte e tasti da 44 px al tablet verticale), e cambiarle toglierebbe misure a 768 px esatti, contro il punto 3. Le quattro coppie con lo stesso selettore che T ha elencato a 768 sono comportamento di oggi: le lascio alla tua decisione, come chiede T.

### 2. Forma unica e supporto: sì
- La forma è `max-width: (N − 0,02)px` sotto e `min-width: Npx` sopra, ovunque. Le container query già esistenti (`623.98px`, `559.98px`) erano nella stessa forma.
- I valori decimali nelle media query sono validi in ogni browser target (Chrome, Edge, Firefox, Safari): il tipo `<length>` accetta numeri reali.
- Lo scarto 0,02 è quello di Bootstrap, scelto perché Safari arrotondava le frazioni più piccole.
- Ho fatto il conto sugli zoom comuni: 125%, 150%, 175%, 90%, 110%, 67% e combinazioni come 175% × 110%. Nessuna larghezza reale cade fra N − 0,02 e N, perché servirebbe un passo di pixel sotto 0,02 px CSS.
- La sintassi a intervalli (`width < 1024px`) è stata scartata a ragione: nel progetto nessun target di build la traduce.

### 3. Larghezze intere invariate: sì
- Dopo aver tolto i numeri, il diff dei CSS ha solo righe `@media (max-width: N)` cambiate da N−1 a N−0,02, più due eccezioni:
  - `max-width: 1024px` diventa `1023.98px`, sulla classe morta;
  - in `condition-browser.css` due regole con `height: 85dvh`, sotto `min-width: 769px` e sotto `max-width: 768px`, diventano una sola regola senza condizione, nello stesso punto del file. Hanno la stessa specificità (0,1,0), e prima l'altezza valeva già 85dvh a ogni larghezza intera, quindi il risultato non cambia.
- Su un intero K, `K ≤ N−1` e `K ≤ N−0,02` danno sempre lo stesso esito, quindi 375, 767, 768, 1023, 1024, 1099, 1100, 1199, 1200 e 1440 restano identiche. Le misure di T a 1440 e 375 lo confermano: `.desktop-topbar`, `.desktop-content`, `.level-sidebar-new`, `.mobile-sheet-host`, `.condition-browser-modal`.
- Le 7 query del codice cambiano allo stesso modo.
- Il finto `matchMedia` di `testoItHarness.ts` ora legge i decimali. Con 375 e 1440 l'esito è lo stesso di prima, e senza la correzione «767.98» sarebbe stato letto come 767 (comunque corretto a 375).

### 4. Guardia (`src/styles/soglieMedia.test.ts`): efficace, senza falsi positivi oggi
- Trova i buchi: una `max-width` M con una `min-width` N tali che `0,02 < N − M ≤ 1` (767/768, 767,5/768). Accetta 1023,98/1024 e ignora le proprietà `max-width: …;`, perché pretende le parentesi.
- Scansiona CSS e TS sotto `src`, tranne `src/data` e i `.test.*`, e toglie i commenti `/* */`. Il test controlla anche di vedere più di 150 soglie e almeno un `.tsx`, così non resta verde se non vede niente.
- Frena le sovrapposizioni solo a 768 (al massimo 28, possono solo scendere) e a 1024 (zero).
- È in `GUARDIE_MAIN`. `check:delegato` ora segnala `767` intero e accetta `767.98`, con un test nuovo in `delegateCheck.test.ts`.
- Falsi positivi: i set di min e max sono globali, quindi una soglia di un file si confronta con una di un altro, e una container query con una media query. Oggi non succede. Se succedesse, il rimedio indicato (N − 0,02) resta innocuo, quindi va bene così.
- Cosa NON vede, senza conseguenze oggi:
  - le unità `em`/`rem` (c'è `max-width: 56rem` in `storage-error-notice.css:18`, senza gemella);
  - la sintassi a intervalli;
  - le query costruite con un template (`${x}px`);
  - nuove sovrapposizioni a 480, 1100 e 1200.

### 5. Righe browser
Le righe di T sono corrette e riproducibili: serve una larghezza frazionaria vera, cioè lo zoom di Chrome o di Windows, perché un viewport o un iframe arrotondano. Le riporto sotto con due aggiunte.

## Rilievi

### B1 (bassa): le lezioni dicono ancora che il layout mobile è `max-width: 767px`
T ha aggiornato `docs/CSS-MAPPA.md` e ha aggiunto la lezione nuova, ma le lezioni di dettaglio che gli agenti leggono danno ancora 767 come soglia da usare o come fatto attuale:
- `docs/lezioni/qa-browser-2.md:18`: «Il layout mobile dell'app è `max-width: 767px` (JS)»;
- `docs/lezioni/qa-browser-3.md:61`: «`useMediaQuery('(max-width: 767px)')`»;
- `docs/lezioni/qa-browser-5.md:14` («`useMediaQuery` a 767px») e `:33` («serve … dentro `@media (max-width: 767px)`»): quest'ultima è un'istruzione da copiare.

Scenario: un delegato segue la riga 33 e scrive `@media (max-width: 767px)`. Il codice non si rompe (`soglieMedia.test.ts` e `check:delegato` lo fermano), ma il giro costa un tentativo e la lezione contraddice la mappa CSS.

Rimedio: in quelle quattro righe scrivere `767.98px`, oppure aggiungere «(dal 2026-12-09 `767.98px`)». I report storici in `docs/report-fix/` e `docs/ux-reports/` restano come sono: raccontano lo stato di allora.

## Note (non bloccanti)
- Sovrapposizioni a 768: le quattro coppie con selettore comune (`condition-browser.css:54` ↔ `desktop.css:7471`; `desktop.css:11476`, `guardian-modal.css:551`, `situational-effects.css:53` ↔ `desktop.css:490`) sono comportamento di oggi a 768 px esatti. Se vuoi chiuderle, serve un lotto a parte con misure a 768 prima e dopo.
- La guardia potrebbe un domani contare anche le `em`/`rem` (×16) e congelare le sovrapposizioni a 480, 1100 e 1200 come fa con 768. Non serve per questo fix.
- `test:guardie` per T non era ancora stato lanciato: la PR in bozza arriva dopo.

## Comandi eseguiti
- `git fetch origin claude/fix-soglia-1024`, `git log`/`git diff 7ac4e79cd a964028c7` (stat, CSS normalizzati, `condition-browser.css`, `desktop.css`, strumenti), `git show a964028c7:<file>` (guardia, report di T, `useMediaQuery.ts`, `gm-session.css`).
- `git grep` a a964028c7: tutte le `(max|min)-width` nei CSS e nel TS; `matchMedia`/`innerWidth`; `@container`; `767|1023|1099|1199px` residui fuori dai report; `.level-sidebar` nei componenti; soglie in `index.html`/`public`; `em`/`rem` e sintassi a intervalli.
- Nessun test, build o tsc lanciato: lettura del codice, senza checkout.

## Da ricontrollare nel browser
Larghezza frazionaria vera: Chrome con zoom 125% (o Windows al 125%) e finestra interna di 959 / 1279 / 1374 / 1499 px fisici, cioè 767,2 / 1023,2 / 1099,2 / 1199,2 px CSS. Ridimensionare il viewport non basta.
- Scheda `DC2-guerriero-mago-L5` a 767,2 px, IT: atteso il layout del telefono (linguette Creazione, Difesa, Attacco…), non il desktop schiacciato con il nome «Guerri…».
- Stessa scheda a 1023,2×800: testata su due righe (circa 107,8 px), colonna destra con `overflow-y: auto` che scorre fino in fondo.
- Stessa scheda a 1199,2×800: testata su due righe (circa 104,3 px).
- `/gm/monsters`, linguetta Combattimento, a 1099,2 px: una sola colonna.
- Finestra delle condizioni (dal tracker del GM o dalla scheda) a 767,2 e a 768,8 px: altezza 85dvh in tutti e due i casi, lista sopra il dettaglio sotto 768.
- Larghezze intere invariate: la stessa scheda a 375, 768 (tablet verticale: layout desktop con le finestre compatte come oggi), 1024 e 1440, confrontate con la versione online.
