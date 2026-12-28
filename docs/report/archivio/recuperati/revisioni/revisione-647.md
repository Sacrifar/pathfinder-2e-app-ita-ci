# Revisione PR #647 — layout del pannello incantesimi

Branch `claude/fix-pannello-incantesimi-layout` → `lavoro/migliorie-6`, testa `b26bc602f` (un commit). Rivisto lo stato attuale; il delta della linguetta Armi a 768 (DC2, finestra di 44 px) non è ancora arrivato e sarà una revisione a parte.

**Esito: 0 alte, 0 medie, 0 basse.**

## Cosa ho controllato

### R1 — a 768 la lista della seconda classe aveva 0 righe (regressione della #643)
- Blocco nuovo in `src/styles/desktop.css`, dentro `@media (min-width: 768px) and (max-width: 1023px)`: `.desktop-content:has(.spells-panel)` scorre (`overflow-y: auto`). I figli hanno `flex-shrink: 0`; `.tab-content` e `.main-content-area` hanno `overflow: visible`; `.spells-panel.pathbuilder-style` e `.spells-tab-content` hanno `flex: none; height: auto`.
- Specificità: i selettori nuovi pesano (0,3,0) o più e battono la regola della #643 `:where(.spells-panel) > .spells-panel.pathbuilder-style` (0,2,0). L'override è voluto. A 768 scorre una sola volta la colonna `.desktop-content`, non più il pannello: niente doppio scorrimento e niente pannello schiacciato a 0.
- `.spells-tab-content` ha `overflow-x: auto`, quindi `overflow-y` vale `auto` per calcolo. Con `height: auto` però non scorre in verticale, perché non c'è un'altezza da superare.
- Ambito di `:has`: `SpellsPanel` è montato solo con la linguetta incantesimi attiva (`SheetTabContent.tsx:110`, `activeTab === 'spells' && …`; nella mappa delle linguette di `DesktopCharacterLayout.tsx:499` per il layout touch). La regola quindi non tocca Armi, Equipaggiamento e le altre linguette.
- Fuori dall'intervallo 768-1023 non cambia nulla: a 1024 e a 1440 resta la regola della #643, coerente con le misure del delegato.

### R2 — «Rango incantesimo 1» a capo lettera per lettera a 375 con l'avviso del curriculum
- In `mobile-character-sheet.css` (`max-width: 767px`), `.spell-level-header:has(.curriculum-warning)` va a capo (`flex-wrap: wrap`) e il titolo `h5` resta a dimensione naturale (`flex: 0 0 auto`). L'avviso va su una riga propria (`order: 1; flex: 1 0 100%`). Il titolo non si schiaccia più a una lettera di larghezza.
- Senza l'avviso l'intestazione non cambia, perché il `:has` limita la regola.

### Doppio scorrimento a 375 con classe singola
- `.mobile-sheet-content .spells-panel.pathbuilder-style` e `.spells-tab-content` hanno `flex: none`, `height: auto` e `overflow: visible`: scorre solo il contenitore della scheda mobile. Corretto.

### Test `src/styles/spellsPanelScroll.css.test.ts`
- Il test trova il blocco con una stringa esatta, rientri compresi. È fragile se qualcuno riformatta il CSS, ma accettabile: protegge proprio la regressione della #643. Non è un rilievo.

## Note (non rilievi)
- La lista «Trovato e non corretto» del delegato contiene tre voci:
  - linguetta Armi a 768 con una finestra di 44 px, in lavorazione da U;
  - finestre basse a ≥1024;
  - `.curriculum-warning` senza stile del testo.
  
  Le ultime due sono preesistenti: vanno in lista per il giro dei fuori lista, non bloccano questa PR.
- Nell'intervallo 768-1023 la #647 e la #643 si sovrappongono sulla stessa regola. Se il delta di U per Armi tocca `.desktop-content` in modo generale (senza `:has(.spells-panel)`), va ricontrollato che la linguetta incantesimi resti a uno scorrimento solo.

## Comandi eseguiti
- `git show b26bc602f:<file>` per i CSS, il test e `DesktopCharacterLayout.tsx`/`SheetTabContent.tsx`, in sola lettura.
- Nessun test lanciato: è una revisione in sola lettura e i controlli pesanti spettano alla CI o al coordinatore.

## Non verificato
- Nessuna misura nel browser fatta da me: mi baso sulle misure del delegato (DC2 a 768: 1158/1158 px, 13/13 righe; 1024 e 1440 invariati; 375 con uno scorrimento solo).

## Da ricontrollare nel browser
1. 768×900, DC2 (seconda classe), linguetta Incantesimi, sotto-linguetta della seconda classe: la lista mostra tutte le righe e la colonna scorre fino all'ultimo incantesimo (R1).
2. 768×900, G-chierico: Focalizzazione, Rituali e Innati raggiungibili scorrendo; un solo scorrimento.
3. 768×900: la linguetta Armi è uguale a prima di questa PR (il delta di U è a parte).
4. 375, G-chierico, IT ed EN: un solo scorrimento nella linguetta Incantesimi.
5. 375, Mago con avviso del curriculum: «Rango incantesimo 1» su una riga, avviso sotto il titolo (R2).
6. 1024 e 1440, DC2 e classe singola: pannello incantesimi invariato rispetto alla #643.
