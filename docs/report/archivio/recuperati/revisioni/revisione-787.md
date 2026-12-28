# Revisione PR #787 (claude/fix-css-1, punta cef336322)

Base: `git merge-base origin/claude/fix-css-1 origin/lavoro/migliorie-6` = `50f8cb198`. Diff: 3 CSS (+12/−2), 1 test nuovo (`src/styles/ritocchiAspetto.css.test.ts`), 2 fixture e 2 ricette QA, report del delegato.

## Esito

**Approvabile.** Nessun rilievo alto, medio, basso o cosmetico introdotto dalla PR. Una bassa preesistente fuori dal diff, segnalata dal delegato e non verificata da me (sotto).

## Rilievi

### Alte, medie
Nessuna.

### Basse
- **B1 (preesistente, fuori dal diff, dal «Visto di passaggio» del delegato, non verificata da me):** a 375, nella carta «Soffio del Draghetto», la casella «Inspira, Espira!» (`.dragonet-breath-inhale`) appare di pochi px.

### Cosmetiche
Nessuna.

## Schede verificate sul codice

### `desktop.css`: `.dragonet-breath-buttons > button { min-height: 44px; padding: 8px 16px; border-radius: 4px }`
1. **Portata (solo i quattro tasti dichiarati):** `dragonet-breath-buttons` è disegnata solo da `CryHavocCard.tsx:33`, `DragonetBreathCard.tsx:77`, `MindShardsCard.tsx:44` e `SpitAmbientMagicCard.tsx:47` (grep su tutto `src`). In tutte i figli diretti sono solo `<button class="btn-primary|btn-secondary">`: 1 tasto in Cry Havoc, fino a 4 nel Soffio del Draghetto, 3 in Frammenti Mentali e 3 in Sputo. `CryHavocCard` compare in due punti: `ActionsPanel` e `TacticUseBlock` (scheda della tattica). Nessun altro tasto è preso. Regge.
2. **Cascata:** specificità 0,1,1 contro 0,1,0 di `.btn-primary`/`.btn-secondary` (`components.css`), che non danno né padding né altezza al primario. Per i secondari `.btn-secondary:where(:not(.btn))` dava già 8px 16px e 4px: identico, cambia solo `min-height`. Nessuna regola `.actions-grid … button` o `dragonet … button` in altri CSS. Hover (`translateY`) e colori invariati. Regge.
3. **375, scorrimento orizzontale:** il contenitore è `display:flex; flex-wrap:wrap; gap:8px`. I bottoni non hanno `white-space: nowrap`: quello sta solo su `.btn`, che qui manca. Sulla scheda mobile e nelle finestre, `mobile-character-sheet.css:136` impone `white-space: normal`. L'elemento flex si restringe fino alla parola più lunga più 32 px di imbottitura: il testo va a capo dentro il tasto (il delegato misura il 66 px del quarto tasto del Draghetto) e la riga non scorre in orizzontale. Regge.
4. **Mobile, conflitti:** `.mobile-sheet-host button` (0,1,1, file caricato dopo) imposta anch'essa `min-height: 44px`: stesso valore, nessun conflitto. Regge.
5. **Rispetto di CSS-MAPPA:** il blocco «carte sotto un'azione» è condiviso da più classi (Comandante, Draghetto, Frammenti Mentali, Sputo) e già sta in `desktop.css`. La regola è accanto a `.dragonet-breath-buttons`. Niente `!important`, niente `style={{}}`. Valori uguali a quelli di `.btn-secondary:where(:not(.btn))`. Regge.

### `gm-cheat-sheet.css`: triangolino `width: 0.8em; flex: none`, titolo `max-width: calc(100% - 0.8em - 10px)`
1. **Lettori:** `.gm-cheat-card-name` e `-summary` sono usati solo da `GMCheatSheet.tsx:614-617` e `:663-666` (azioni e abilità dei mostri), più l'eccezione testuale in `testoIt.eccezioni.ts`, che non riguarda il layout. Regge.
2. **Calcolo:** il summary è flex con `wrap` e `gap: 4px 10px`. Il `::before`, elemento flex trasformato in blocco, accetta `width`. `0.8em` sul titolo e sul triangolino si riferisce alla stessa dimensione di carattere (il titolo cambia solo il peso). Con un titolo al massimo, la riga contiene esattamente triangolino, stacco e titolo; `.gm-cheat-card-check` (`flex: 1 1 8em`) va sotto, come già faceva con titoli lunghi. Regge.
3. **375 e media query:** a 375 l'unica regola su questi elementi è `min-height: 44px` sul summary (`:355`); `overflow-wrap: anywhere` sul titolo impedisce lo scorrimento. Regge.

### `rogue-modal.css`: `padding-block: 0.375rem` sulle label con casella
1. **Portata:** il selettore comprende anche `.rogue-modal-content label:has(> input[type="checkbox"])`. `.rogue-modal-content` è disegnata da `RogueModal.tsx:138` e anche da `RogueDailyModal.tsx:73`, che carica lo stesso CSS. `RogueModal.tsx` ha una sola casella (le debilitazioni); `RogueDailyModal`, `PlanChoiceModal` e `DetailModal` nessuna; non ci sono altri componenti importati con caselle. Regge.
2. **Voci su una riga:** il reset globale `*, *::before, *::after { box-sizing: border-box }` (`index.css:11-15`) fa contare l'imbottitura dentro i 44 px minimi: le voci su una riga restano alte 44 px, come misura il delegato. Regge.
3. **IT/EN:** la regola non dipende dalla lingua. In EN la voce su due righe a 375 è la quarta (misura del delegato). Regge.

## Test eseguiti (worktree temporaneo alla punta cef336322, poi rimosso; `--poolOptions.forks.maxForks=2`)
- `ritocchiAspetto.css.test.ts` + `RogueModal.debilitazioni.dom.test.tsx`: 2 file, 15 test verdi.
- **Prova inversa**: con i 3 CSS della base, `ritocchiAspetto.css.test.ts` dà 4 rossi su 4, come dichiara il report.
- Nota sul test: legge le dichiarazioni dal file, non misura il layout (lo dice il report stesso). Protegge solo dalla rimozione delle regole; le misure vere sono quelle del delegato nel browser.
- Non eseguiti: suite completa, `tsc -b`, lint, `test:guardie`, build (CI).

## Confronto con il report del delegato (`docs/report/fix-css-1.md`)
- **Coincide:** i tre cambi, i quattro componenti lettori di `.dragonet-breath-buttons`, i lettori di `.gm-cheat-card-name` e `.debilitations`, i 4 test rossi prima della correzione, la portata della regola del Ladro e l'allargamento del tasto a 375 (111 → 127 px).
- **Il report dice, il codice non fa:** nulla trovato.
- **Il codice fa, il report non dice:** il report cita solo `RogueModal.tsx` per la regola sulle label, ma anche `RogueDailyModal` usa `.rogue-modal-content`. Non ha caselle, quindi l'effetto è nullo: è un'omissione, non un difetto.
- **Non verificato dal delegato:** Frammenti Mentali e Sputo non aperti nel browser (stesso markup: per me regge dal codice); Bigino e Cry Havoc non misurati in EN.

## Da ricontrollare nel browser
Le ricette 1-4 del delegato bastano; aggiungerei:
- **375, IT:** carte di Frammenti Mentali e Sputo (non aperte dal delegato): tasti alti almeno 44 px, uno per riga se non ci stanno, nessuno scorrimento orizzontale della scheda.
- **1440 e 375, EN:** Bigino, nessuna carta con il triangolino da solo; Cry Havoc, «Roll damage» alto 44 px.
