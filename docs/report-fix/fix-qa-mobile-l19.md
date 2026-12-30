# Fix dal QA mobile L1-L9 (P2, P7, P8)

Branch: worktree `buff3-u2-ffb29a`, partito da `test/controlli-audit` (0135fcb1). Sessione di riserva, effort alto.

## Esito
- Punto 1 (gestore PF, "Cancell/a"): **corretto** (CSS).
- Punto 2 (riga `stat-breakdown` della sezione dedica a 375): **corretto** (CSS).
- Punto 3 (nomi delle divinità in inglese in "Accesso Divino"): **nessun nome mancante da tradurre**. Il modale usava già `nameIt`; l'unica divinità con traduzione esistente (Asmodeus → Asmodeo) esce già in italiano. Le altre 458 non hanno una traduzione e restano in originale per regola (GLOSSARIO-IT: i nomi propri di Golarion restano in originale). Ho solo estratto la scelta del nome in una funzione con test.

## File cambiati
- `src/styles/mobile-character-sheet.css`
  - `.hp-temp-controls > .hp-btn { flex: 0 0 auto; white-space: nowrap }` e `.hp-temp-controls > .hp-custom-input { flex: 1 1 60px; min-width: 60px }`: la regola esistente colpiva solo i `.hp-btn` figli diretti della sezione, mentre "Cancella" sta dentro `.hp-temp-controls`. Con PF temporanei > 0 la riga "Attuale: N" stringeva il pulsante a ~60 px e il testo si spezzava. Ora si restringe il campo, non il pulsante (font invariato, 16 px).
  - `.archetype-spellcasting-section > .stat-breakdown` (wrap, `gap: 2px 6px`, `line-height: 1.4`) e relativi `span` (`flex: 0 0 auto; white-space: nowrap`): ogni voce resta intera e la riga va a capo tra una voce e l'altra. Prima solo `.spell-stats-header .stat-breakdown` e `.innate-stats-strip` erano coperti.
- `src/utils/oracleChoices.ts`: nuova `getDivineAccessDeityLabel(deity, language)` (italiano se `nameIt`, altrimenti nome originale).
- `src/components/desktop/OracleModal.tsx`: il selettore di Accesso Divino la usa al posto dell'espressione in linea (comportamento identico).
- `src/utils/oracleChoices.test.ts`: nuovo test «il nome della divinità è italiano quando esiste una traduzione, originale altrimenti» (Asmodeus compare in un elenco Accesso Divino di almeno un mistero: `it` → "Asmodeo", `en` → "Asmodeus"; una divinità senza traduzione resta col nome inglese anche in italiano).

## Divinità rimaste in inglese (punto 3)
Negli elenchi di Accesso Divino di tutti i misteri compaiono 459 divinità/pantheon/filosofie distinti (`getDivineAccessDeities` su ogni mistero, livello 11). Solo **Asmodeus = Asmodeo** ha una traduzione (`DEITY_NAME_IT` in `src/data/deities.ts`, ripresa dal GLOSSARIO). Tutte le altre, tra cui quelle segnalate dal QA (Black Butterfly, Breath of the Endless Sky, Light of the Everlasting Flame, Green Faith, …), non hanno una traduzione esistente e restano in originale. Se si vuole tradurre qualcuno (es. nomi comuni come "Green Faith" → "Fede Verde", "Black Butterfly" → "Farfalla Nera"), serve una decisione dell'utente sulla regola «i nomi propri di Golarion restano in originale» e poi voci in `DEITY_NAME_IT`. L'elenco completo è in `…/scratchpad/divinita.txt` della sessione (non nel repo).

## Comandi e risultati
- `npx vitest run src/utils/oracleChoices.test.ts` → 4/4 verdi (incluso il nuovo).
- `npm run check:delegato -- --base test/controlli-audit --allow "<file toccati>"` → VERDE (area, residui, stili, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi). Nota: aspetto toccato, controllato a 375 e 1440.
- Scatti prima/dopo con script Playwright proprio (Mago L4 da `B-mago-custom-pack.json` + `cleric-dedication` + `basic-cleric-spellcasting`, 5 PF temporanei; dev server 5195, un solo Chromium), perché il kit `scatti.mjs` non ha le schermate «gestore PF» e «sezione dedica»:
  - 375, riga dedica: prima 5 voci su 9 con `scrollWidth > clientWidth` (es. "Attacco incantesimo +6" 134 > 109) e testi sovrapposti; dopo 0 voci in overflow, due righe pulite ("Divino | Sag +0 | Attacco incantesimo +6 |" / "CD incantesimo 16 | Addestrato").
  - 375, gestore PF con 5 temporanei: prima "Cancell/a" su due righe (scatto del QA `p2a-hp.png`, stessa situazione); dopo "Cancella" su una riga, 84×44 px, font 16 px (≥ 11), nessun overflow orizzontale del documento.
  - 1440: riga dedica identica (0 overflow, 15 px, una riga); "Cancella" 125×23 px una riga, invariato.
- `npm run qa:layout -- --solo difesa,incantesimi --vp mobile,360` → 4 schermate analizzate, 0 errori; baseline: 0 nuove, 0 aumentate, 0 risolte, 0 ridotte (restano le 2 voci di contrasto già in baseline).

## Cosa NON è verificato
- Suite completa Vitest (non lanciata: la fa il coordinatore); solo il file `oracleChoices.test.ts`.
- Altri viewport (768, 1024, 1280) e i modali di classe: non toccati dal CSS, non riscattati.
- Il gestore PF in layout desktop con PF temporanei > 0 (a 1440 il pulsante era già su una riga; non ho rifatto lo scatto con la riga "Attuale: N" a 1440).
- Altri `.stat-breakdown` dentro `.archetype-spellcasting-section` oltre alla riga di stato (non ce ne sono nel markup letto).
- Caso `apparition` (sezione `readOnly` dello stesso blocco): usa lo stesso markup, quindi ricade nella stessa regola, ma non l'ho provato.

## Da ricontrollare nel browser
1. Mago con Dedica del Chierico a 375 (tab Incantesimi, sezione "Cleric Incantesimi di archetipo"): la riga di stato va a capo senza sovrapposizioni; ripetere a 360.
2. Gestore PF a 375 e 360 con PF temporanei > 0: "Cancella" su una riga, "Attuale: N" a destra senza spezzare; ripetere con PF temporanei 0 e con valore a tre cifre.
3. Stesso gestore PF in lingua inglese ("Clear") a 375.
4. (Se si vuole) intestazione "Cleric Incantesimi di archetipo": il nome dell'archetipo resta in inglese (segnalato nel QA, fuori da questo brief: `archetypeEntry.archetype` in `SpellsPanel.tsx`, file escluso dal brief).
