# Revisione PR #643: sotto-linguette della seconda classe schiacciate sul telefono (riserva U)

Head `08838ff09`, base `lavoro/migliorie-6`. File cambiati: `src/styles/desktop.css` (+10), il test CSS nuovo `spellSubtabsSecondClass.css.test.ts`, un'asserzione in `SpellsPanel.secondaryClass.dom.test.tsx` e il report del delegato.

**Esito: 0 alte, 0 medie, 0 basse.**

## Struttura (`SpellsPanel.tsx:1102-1150`)

- Il pannello esterno `.spells-panel.pathbuilder-style` contiene, nell'ordine:
  - `.spell-subtabs`;
  - la barra generica del plasmaggio;
  - con la sotto-linguetta della seconda classe aperta, il `SpellsPanel classOnly`, cioè un altro `.spells-panel.pathbuilder-style`, **figlio diretto** di quello esterno.
- Il pannello annidato non disegna sotto-linguette né barra. Disegna solo `renderClassSpellsTab()`, cioè `.spells-tab-content` (`flex: 1; overflow-y: auto`, `desktop.css:4715`).

## CSS

1. **`:where(.spells-panel) > .spells-panel.pathbuilder-style { flex: 1; min-height: 0; height: auto }`**
   - La specificità è (0,2,0), uguale alla regola base `.spells-panel.pathbuilder-style`, e la regola sta subito dopo: vince solo per l'ordine. Il test CSS fissa sia l'ordine sia i valori.
   - Corrisponde **solo** al pannello annidato. Il pannello della prima classe non è mai figlio di un `.spells-panel`, quindi resta a `height: 100%`: nessun effetto sulla prima classe.
   - **Nessun doppio scorrimento.** Il pannello annidato non ha `overflow` proprio e prende lo spazio rimasto (`flex: 1; min-height: 0`). A scorrere è il suo `.spells-tab-content`, l'unico elemento scorrevole, come per la prima classe.
   - Sul telefono, se l'altezza del contenitore non è definita, `flex: 1` cade sull'altezza del contenuto: scorre la pagina, sempre una cosa sola.
   - Prima, con `height: 100%`, il pannello annidato chiedeva l'intera altezza e restringeva i fratelli. Le sotto-linguette, che sul telefono hanno `overflow-x: auto` (`mobile-character-sheet.css:542`) e quindi altezza minima automatica 0, scendevano a 2 px. Il pannello sporgeva inoltre di quell'altezza.
2. **`.spell-subtabs { flex-shrink: 0 }`**
   - Vale anche per la prima classe. Impedisce soltanto che la fila si restringa sotto la sua altezza naturale, e lì nessuno la restringeva: il valore misurato non cambia.
   - Sul telefono la fila resta su una riga scorrevole in orizzontale (`flex-wrap: nowrap`, `overflow-x: auto`), alta 44 px dai bottoni.
   - Sul desktop resta `flex-wrap: wrap`.

`:where` è usato come chiede la lista «Prima di toccare un CSS» di `docs/CSS-MAPPA.md`, cioè senza alzare la specificità. Le regole stanno in `desktop.css` accanto a quella base, perché il pannello è comune a desktop e telefono.

## Test

- Il test CSS legge `desktop.css` senza commenti e cerca le regole con il selettore esatto. Era rosso prima della correzione, come dichiara il report.
- L'asserzione DOM fissa la struttura da cui dipende il selettore (pannello annidato figlio diretto, `.spell-subtabs` fra i fratelli): se cambia il JSX, il test si rompe invece di far tornare il difetto in silenzio.

## Da ricontrollare nel browser

1. **375 px**, `DC2-guerriero-mago-L5`, IT ed EN, linguetta Incantesimi:
   - la fila delle sotto-linguette è alta almeno 44 px;
   - Focalizzazione, Rituali e Innati si toccano;
   - la lista della seconda classe arriva fino all'ultima riga con un solo scorrimento.
2. **375 px**, `DC1-mago-chierico-L5`, sotto-linguetta del Chierico: stessi controlli. Sulla sotto-linguetta del Mago (prima classe) nulla cambia.
3. **1440 e 768 px**, stesse schede: nessun doppio scorrimento e nessuna sporgenza in fondo al pannello.

## Comandi eseguiti

- `gh pr view 643`.
- `git diff origin/lavoro/migliorie-6...08838ff09`.
- Lettura del CSS (`desktop.css` 4500-4545 e 4715, `mobile-character-sheet.css` 463 e 542-543) e del JSX (`SpellsPanel.tsx` 1100-1150).

**Non eseguito:** test e misure nel browser (sono revisore, niente comandi pesanti né browser).
