# Stampa L2d: dati degli incantesimi (`getSpellPrintData`)

Branch `claude/stampa-L2d` (base `origin/lavoro/effetti-stampa-forme`, 23fe488f9).

## Esito
Il lavoro di estrazione era **già presente sulla base** (commit `e139a7556` «elenchi e limiti del pannello in funzioni pure», `1622044dd` e `df8b531d0` «getSpellPrintData» + allineamento al pannello). Non l'ho rifatto né duplicato:

- `src/utils/spellListData.ts`: elenchi e limiti (noti validi per rango, focus, innati, oggetti, rituali, voci di dedica). `SpellsPanel.tsx` li importa e li usa già (righe 40-43, 441-498, 1557): nessuna formula duplicata.
- `src/utils/printSpells.ts`: `getSpellPrintData(character)` → `{entries[], focus, innate, itemSpells, rituals, hasContent}`. `entries` è l'array delle voci (classe + dediche/apparizioni) con tradizione, tipo, attacco, CD, trucchetti, slot max/usati per rango, preparati o noti/potenziati.

## Aggiunto in questa sessione
1. `getSpellPrintDataOrNull(character)` in `printSpells.ts`: `null` se `hasContent` è falso (pagina 4 omessa). `getSpellPrintData` resta com'è (nessun altro chiamante ancora).
2. `src/utils/printSpellsPanelParity.test.ts` (5 test): per chierico L5 preparato, stregone L5 spontaneo e cineta L12 (fixture `scripts/qa/fixtures/G-cineta-scudi-frantumati-L12.json`, passata da `recalculateCharacter`) confronta con le stesse funzioni che usa il pannello: noti per rango (nomi), trucchetti, focus (trucchetti/incantesimi), innati, oggetti, rituali, slot max/usati e numero di voci di dedica. Più `null` per un Guerriero senza incantesimi e dati non nulli per un Mago.

Nota sul cineta L12: la fixture non ha slot di classe; i suoi incantesimi sono dati da oggetti/talenti (innati/oggetti), e il test controlla che non ci sia voce di classe e che almeno una sezione non vuota coincida col pannello.

## Comandi
- `npx vitest run src/utils/printSpellsPanelParity.test.ts src/utils/printSpells.test.ts`: 30/30 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui due file: pulito.

## Non verificato
Suite completa; browser (nessuna modifica a SpellsPanel).

## Da ricontrollare nel browser
- Scheda → tab Incantesimi (chierico preparato, stregone spontaneo, cineta L12): invariata, a 1440 e 375 px (nessun file di UI toccato).
