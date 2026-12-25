# Revisione PR #647, delta `b26bc602f` → `a1b3bb084`: colonna a 768-1023 in tutte le linguette

Il delta cambia quattro file:
- `src/styles/desktop.css`
- `src/styles/spellsPanelScroll.css.test.ts`
- `docs/CSS-MAPPA.md`
- il report del delegato

**Esito: 0 alte, 0 medie, 0 basse.**

## Cosa cambia
Nel blocco `@media (min-width: 768px) and (max-width: 1023px)` è sparito `:has(.spells-panel)`. Ora, in ogni linguetta:
- `.desktop-content` ha `overflow-y: auto`;
- i figli hanno `flex-shrink: 0`;
- `.tab-content` ha `flex: none` e `overflow: visible`;
- `.main-content-area` tiene solo `min-width: 0`: niente più `overflow: visible`, quindi resta `overflow-y: auto` dalla regola base a `desktop.css:2243`.

## Verifiche
- **Incantesimi a 768, un solo scorrimento verticale.** La catena è `.desktop-content` (colonna flex, scorre) > `.tab-content` (`flex: none`, alta quanto il contenuto) > `.main-content-area`. Il terzo elemento è un figlio di una riga flex ed è stirato all'altezza di `.tab-content`, cioè a quella del proprio contenuto. Quindi `overflow-y: auto` non trova un'altezza da superare e non scorre in verticale, ma l'eccesso in orizzontale scorre lì dentro grazie a `min-width: 0`.
  - `.spells-panel.pathbuilder-style` e `.spells-tab-content` restano `flex: none` / `height: auto`.
  - Scorre solo la colonna, coerente con le misure del delegato (768 e 1023).
- **1024 e 1440.** Tutte le regole nuove stanno dentro la media query con massimo 1023: sopra, il CSS è identico a `b26bc602f`, e quindi anche alla #643.
- **Altri ospiti dei selettori.** `.desktop-content` e `.main-content-area` sono solo in `DesktopCharacterLayout.tsx:593` e `:645`. `CharacterSheetPage.tsx:648` usa `.desktop-layout` ma senza `.desktop-content`.
  - La stampa (`index.css:420-460`) usa `!important` e non è toccata.
  - Il layout touch/mobile usa `.mobile-sheet-host`, non `.desktop-layout`, e non è toccato.
- **Pannelli con `height: 100%`.** `.impulse-panel`, `.feat-detail-panel`, `.details-container`, `.gear-panel` e `.empty-state` calcolano `100%` di un genitore ad altezza automatica, quindi crescono col contenuto. Non collassano e non creano un secondo scorrimento. Non ci sono liste virtualizzate (nessun `react-window` né `useVirtualizer` in `src`).
- **`position: sticky`.** Nessun elemento appiccicoso dentro le linguette della terza colonna: gli unici sono nella barra in alto, nelle finestre e nel mobile. Che lo scorrimento sia passato da `.main-content-area` alla colonna non rompe niente.
- **Avviso di archiviazione (non misurato dal delegato).** Ho seguito il codice, non il browser.
  - Lo spaziatore `::after` va su `.main-content-area` quando la linguetta non contiene `.impulse-panel` o `.spells-tab-content`. `.tab-content` è l'ultimo figlio della colonna, quindi lo spaziatore è in fondo a ciò che scorre e l'ultima riga può salire sopra l'avviso.
  - `max-height: calc(100% - 3rem)` su un genitore ad altezza automatica diventa `none`: lo spaziatore resta intero, com'è documentato in `storage-error-notice.css:45`.
  - In Incantesimi e Impulsi lo spaziatore va su `.spells-tab-content` o `.impulse-panel`, che ora non scorrono più da soli ma restano l'ultimo blocco del contenuto. Effetto uguale.
- **Colonna Abilità (non misurata dal delegato).** È una colonna sorella fuori da `.desktop-content`. I selettori nuovi non la raggiungono.
- **Test.** `spellsPanelScroll.css.test.ts` ora cerca il blocco senza `:has` e controlla `overflow-y: auto` sulla colonna, `flex: none` su `.tab-content` e l'assenza di `:has(`. Resta legato alla stringa esatta d'apertura, la stessa fragilità già annotata. Il delegato l'ha visto rosso col vecchio selettore.

## Note (non rilievi)
- Gli scorrimenti laterali interni a 768 (Impulsi, Equipaggiamento di Q08, Forma di Q16) sono uguali prima e dopo, quindi preesistenti. Il delegato li elenca: se servono, vanno nella lista dei fuori lista.
- Il commento a `desktop.css:4720` descrive bene la regola nuova.

## Comandi eseguiti
- `git diff b26bc602f a1b3bb084` e `git show a1b3bb084:<file>`, in sola lettura, per:
  - `desktop.css`, `index.css`, `storage-error-notice.css`, `impulse-panel.css`;
  - `DesktopCharacterLayout.tsx`, `SpellsPanel.tsx`;
  - più un `git grep` su `sticky`, `height: 100%` e `desktop-content`.
- Nessun test lanciato (revisione in sola lettura).

## Non verificato
- Nessuna misura mia nel browser: l'avviso di archiviazione e la colonna Abilità li ho verificati solo leggendo il codice.

## Da ricontrollare nel browser
1. 768×900, DC2: in Incantesimi un solo scorrimento verticale (la colonna) fino all'ultimo incantesimo; la tabella larga scorre di lato dentro la lista, non la colonna.
2. 768×660 e 768×900, DC2 e G-chierico: Armi, Equipaggiamento, Talenti, Azioni, Difesa e Dettagli hanno il contenuto intero e scorre solo la colonna.
3. 768×900 con l'avviso di archiviazione aperto (per esempio storage pieno simulato): in Armi e in Incantesimi l'ultima riga sale sopra l'avviso.
4. 768: la colonna Abilità scorre da sola come prima.
5. 1024×768 e 1440×900: tutte le linguette identiche a prima.
