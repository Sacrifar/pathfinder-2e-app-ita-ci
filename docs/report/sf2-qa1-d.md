# SF2 QA1, lotto D: colonne e testi delle righe incantesimo

Esito: B03, B04, B06 corretti; B07 non riproducibile nel codice attuale (percorso già tradotto), coperto da test di regressione. Correttivo dopo la revisione del coordinatore (7 punti + ordine «fuoco persistente») incluso.

## Punti

- **B03 (Lupo di Evoca Animale).** I testi delle azioni delle creature evocate restavano inglesi («The wolf's Strikes deal 1d4 extra damage…», «Knockdown»). Nuova `actionTextIt()` in `src/utils/summonLocalization.ts`, collegata a `localizeSummonMonster` (campo di visualizzazione `textIt` su `MonsterAction`, `src/data/gmMonsters.ts`; `text` e la creatura salvata restano inglesi) e letta da `GMMonsterStatBlock.tsx` in italiano. Famiglie coperte: testo = solo nome dell'azione (Knockdown, Grab…: nome italiano), Pack Attack («I Colpi della creatura infliggono 1d4 danni extra…»), Constrict. Il title del chip glossario ora nomina l'azione in italiano («Spiega Sgambettare»). Test di rendering in `GMMonsterStatBlock.test.tsx` (Lupo localizzato: in IT testo italiano e niente «The wolf's», in EN il contrario).
- **B04 («1 or 2»).** `localizeCastTime` (`src/utils/spellText.ts`) gestisce «N or M [actions]» → «1 o 2»; «2 to 2 rounds» → «da 2 azioni a 2 round». Un solo formattatore per riga, dettaglio, browser, GM; ora anche `HeritageSpellModal.tsx` e `RitualsPanel.tsx` (due punti) lo usano. Nel dettaglio dell'incantesimo (`SpellsPanel.tsx`, due punti) il testo non è più stampato due volte: `renderSpellActionIcon` lo mostra già.
- **B06 (colonne troncate).** Due casi diversi:
  - Colonna Danni (es. «7d6 fuoco + 6…»): regola `.spell-row .spell-row-damage` in `desktop.css` (`white-space: normal; overflow: visible; text-overflow: clip; overflow-wrap: anywhere`); la formula va a capo.
  - «Trance del Domatore d…» è il NOME (`.spell-row-name`), non i Danni (Beastmaster Trance non ha danni). Decisione del coordinatore: la cella del nome tiene l'ellissi (CSS-MAPPA vieta testo lungo a capo lì) ma ha il nome intero nel `title` («Nome — Vedi dettagli incantesimo») e nel nome accessibile (`aria-label`), in `SpellRow.tsx`. Test DOM in `SpellsPanel.spellModification.dom.test.tsx`.
- **B07 («persistent»).** `spellRollTitleFormula` passa già da `localizeSpellDamage`; non ho trovato un altro punto che compone quel titolo (probabile build precedente a 96ebdfcf4). Test di regressione. In più, su decisione del coordinatore, in italiano «persistent» segue il tipo come nei titoli degli impulsi: «2 fuoco persistente» (non più «2 persistente fuoco»), in `localizeSpellDamage`; aggiornati i test che fissavano l'ordine vecchio (`spellDamagePersistent`, `spellDamageHeightenE15`, `spellText`, `GlobalDiceDisplay.spellTitle`).

## Test e controlli

- Test: `spellText.test.ts`, `summonLocalization.test.ts`, `GlobalDiceDisplay.spellTitle.test.ts`, `spellRowDamageCss.test.ts` (regola presente; jsdom non fa layout), `GMMonsterStatBlock.test.tsx`, `SpellsPanel.spellModification.dom.test.tsx`, `spellDamagePersistent.test.ts`, `spellDamageHeightenE15.test.ts`; verdi con 3 fork.
- `tsc -b`, eslint, `check:delegato --audit`: vedi in fondo.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `desktop.css` accanto alla regola condivisa `.spell-row-damage` (la colonna Danni delle righe vive lì, non esiste un CSS dedicato). Nessun `!important`.
- Elementi toccati: `.spell-row .spell-row-damage` (tab Incantesimi, righe incantesimo e focus). La cella del nome non ha CSS nuovo (solo title/aria).
- Misura su schede vere (dev server del worktree, fixture Q37 Beastmaster e Q30 Mago, lingua it): la riga è un clone di una riga reale della tab Incantesimi con il testo «7d6 fuoco + 6 fuoco persistente» nella cella Danni; «prima» = la stessa cella con `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`. Le schede fixture non hanno incantesimi di danno con persistente, per questo il testo è inserito a mano.

| elemento | 1440 prima (L×A px) | 1440 dopo | 1040 prima | 1040 dopo |
|---|---|---|---|---|
| cella Danni (contenitore righe 924 px a 1440, 524 px a 1040) | 90×15, troncata | 90×45, intera su 3 righe | 56×15, troncata | 56×75, intera su 5 righe |
| riga | altezza 42 | altezza 66 | 42 | 96 |
| nome «Trance del Domatore di Bestie» (Q37, solo lettura) | 220 px, intero | invariato | 130 px, ellissi (nome intero nel title) | invariato |

- **Ritocco colonne (richiesta del coordinatore, stesso `desktop.css`, container query `spell-rows`):** colonna Danni da `minmax(64px,90px)` a `minmax(72px,130px)` nei livelli ≤1040 e ≤700; nel ≤560 da `minmax(56px,90px)` a `minmax(72px,110px)`, con la colonna Nome che scende da `minmax(130px,1fr)` a 112 (≤560) e da 140 a 130 (≤700). Misure sulla scheda Q30 (riga clonata, «7d6 fuoco + 6 fuoco persistente»), tabella nuova/vecchia:

| viewport (contenitore) | Danni nuovo | Danni vecchio | riga nuova / vecchia | Nome nuovo / vecchio | overflow orizzontale |
|---|---|---|---|---|---|
| 1440 (924) | 130 px, 2 righe | 90 px, 3 righe | 51 / 66 | 172 / ~220 | no |
| 1040 (524) | 72 px, 3 righe | 56 px, 5 righe | 66 / 96 | 112 / 130 | no |
| 1024 (508) | 72 px, 3 righe | 56 px, 5 righe | 66 / 96 | 112 / 130 | no |

  **Ultimo giro (revisione):**
  - La regola `.desktop-layout .spell-row` nel `@container (max-width: 560px)` dentro `@media (768–1023)` (desktop.css ~518) era più specifica e riportava Danni a `minmax(56px,90px)`: allineata ai valori nuovi (`minmax(112px,1fr) 56px minmax(56px,70px) minmax(72px,110px) …`). Misure con `-` = contenitore 492 px a 1000 e 284 px a 800: Danni 72×45 (prima 56×75), riga 66 (prima 96), Nome 112 (prima 130); a 800 il contenitore (284 px) sborda in orizzontale già prima del ritocco (preesistente, identico).
  - Nome «Trance del Domatore di Bestie» (Q37) a 1440: serve 177 px, la colonna ne ha 220, non è troncato. Per dargli spazio nella fascia ≤1040 ho tolto a Gittata (max 70→60), Area (100→80) e Durata (110→100), non al Nome. A 1000 il nome (186 px) è troncato da 112 px ma ha il nome intero nel title.
  - «da 2 azioni a 2 round» nella colonna Azioni: `.spell-row-actions .spell-cast-time-text` con `white-space: normal` (a 1440: 3 righe, 40 px, nessuno sbordo; riga 61 px). Le altre righe (icone azione, «—») non hanno `.spell-cast-time-text`: invariate.
  - Tolto l'`aria-label` dal nome (solo title). «Potenziamento Persistente» (Inventore) passa dal traduttore: «1d6 fuoco persistente».

  Le altre colonne (azioni 52, durata/area nascoste, raggio 56, lancio 52, pulsanti) restano uguali. L'obiettivo «al massimo 2 righe» è raggiunto a 1440 ma non a 1040/1024: servirebbero ~105 px, che con il contenitore da 508–524 px si ottengono solo togliendo altro al Nome (già 112 px) o ai pulsanti. Lì restano 3 righe: decisione al coordinatore.
- 375 px (layout mobile, righe flessibili con regole proprie in `mobile-character-sheet.css`): cella Danni 143×15 troncata → 143×30 intera su 2 righe; riga 174 → 186 px. Misurata sulla scheda Q30 a 375 px.

## Da ricontrollare nel browser

- Scheda con Palla di Fuoco + Lingering Flames a rango 5, tab Incantesimi, 1440 e 1040: Danni intero, altre colonne allineate (non c'è una fixture con questi dati).
- Guarigione Animale (focus): colonna Azioni «1 o 2»; dettaglio dell'incantesimo senza testo doppio.
- Evoca Animale → Lupo, dettaglio in italiano (Attacco di Branco, Sgambettare); titolo del pulsante dadi del danno persistente («fuoco persistente»).

## Non verificato / decisioni

- **Altri testi di animali evocati:** ~676 testi di azioni distinti sui soli animali (~130 000 caratteri): solo le tre famiglie sopra sono in italiano, il resto resta inglese. Tradurre il resto è un lotto a sé.
- «Sgambettare (Knockdown)» sul chip dei Colpi non toccato (forma bilingue voluta e testata).
- Range del tempo di lancio: nei dati l'unico caso con unità è «2 to 2 rounds» (Vampiric Revelry, Metallic Meteorite Glyph) → «da 2 azioni a 2 round» (numeri uguali = azioni → round); «N to M <unità>» con numeri diversi («1 to 3 minutes») → «da 1 a 3 minuti». L'euristica «numeri uguali» è mia, perché il testo inglese non distingue altrimenti i due casi.

## Advisor

nessuna consultazione.

## Candidati

- Candidato hook: `cat > file <<EOF` in `src/` (negato B5) → Write.
