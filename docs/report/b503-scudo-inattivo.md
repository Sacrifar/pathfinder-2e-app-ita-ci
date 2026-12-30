# B503: scudo concesso imbracciato che diventa inattivo

Esito: corretto (B503), più lo stile dei pulsanti disabilitati delle voci inattive (B502, solo CSS).

## Scelta di comportamento (come l'armatura)
Lo slot Scudo **si svuota**, come `equippedArmor` in `syncGrantedItems`. Motivo: un'unica regola per le due difese, e così spariscono insieme CA, scudo alzato, PF e Blocco con lo Scudo (tutti leggono `equippedShield`/`shieldState`). Una carta grigia nello slot avrebbe richiesto di spegnere a mano ogni consumatore (`getAC`, azioni, Blocco, Guardiano, Taumaturgo…). La voce resta in inventario, grigia «Inattivo» (già fatto da L-K16-1).

## Cosa fa ora
- `syncGrantedItems` (`src/utils/grantedItems.ts`) è un wrapper: dopo la sincronizzazione `releaseInactiveShield` ripone lo scudo imbracciato se la sua voce è concessa e inattiva: `equippedShield`, `equippedShieldInstanceId`, `shieldState` tolti, PF correnti salvati sulla voce (`customization.currentHP`, via `withShieldCurrentHp`). Gira a ogni ricalcolo, quindi ripara anche un salvataggio scritto prima del fix (voce già inattiva ma ancora imbracciata: lì la sincronizzazione non vedeva nessuna transizione).
- Fonte sparita (voce eliminata): se era imbracciata lo slot si svuota (come l'armatura).
- Riattivazione (revisione Coord-A): la voce rilasciata dallo slot porta `releasedFromSlot: 'shield' | 'armor'` (campo nuovo su `EquippedItem`, tolto alla riattivazione). Torna nello slot SOLO se il campo c'è e lo slot è libero (un altro scudo/armatura imbracciato non viene toccato); una voce che stava nello zaino resta nello zaino. Stesso meccanismo per l'armatura concessa. Cambio di comportamento dell'armatura: una voce già inattiva in un salvataggio vecchio (senza campo) alla riattivazione non viene più indossata da sola; il caso normale (indossata → inattiva → attiva) è invariato.
- Scelta della voce imbracciata: una sola regola in `equippedDefense.resolveEntry` (istanza fissata; altrimenti una copia attiva con quell'id; altrimenti la prima), usata da pannello, `releaseInactiveShield` e tutti i lettori. Prima il pannello prendeva la prima voce con quell'id, anche inattiva.
- `DefensePanel.tsx`: difesa in rendering: se la voce imbracciata è concessa inattiva (stato non ancora ricalcolato) lo slot appare vuoto, senza «Alza lo scudo», PF né classe `shield-raised`.
- `desktop.css`: `cursor: not-allowed` sui `button:disabled` di `.gear-item.granted-inactive` e `.weapon-card.granted-inactive` (B502). Armature e scudi inattivi stanno in inventario come `.gear-item`: tolto il selettore `.armor-inventory-item`, che nessun componente usa. Non verificato a schermo.
- Nessuna stringa i18n nuova.

## File
`src/utils/grantedItems.ts`, `src/utils/equippedDefense.ts`, `src/types/character.ts`, `src/components/desktop/DefensePanel.tsx`, `src/styles/desktop.css`; test `src/utils/grantedItemsShield.test.ts` (7: aggiunti zaino 5→4→5 e due scudi stesso id senza istanza), `src/utils/grantedItems.test.ts` (aggiunto armatura nello zaino) e `src/components/desktop/DefensePanelGrantedInactive.test.tsx` (2).

## Prove
- Nessun talento reale concede uno scudo: `grantedItemsShield.test.ts` avvolge `getActiveRules` con un talento finto (livello 5) che concede uno Steel Shield. Guerriero L5: voce attiva imbracciata e alzata → +`acBonus` dello scudo alla CA; stessa voce inattiva già imbracciata (salvataggio vecchio) → dopo il ricalcolo nessuno scudo, nessun bonus, PF (17) sulla voce; ciclo L5→L4→L5: scudo di nuovo imbracciato, abbassato, stessi PF (9), stesse rune e instanceId; un altro scudo imbracciato non viene sostituito né toccato.
- Verificato che i test falliscono senza `releaseInactiveShield` (3 su 5 rossi, prima delle aggiunte).
- `DefensePanelGrantedInactive.test.tsx`: attiva → slot con PF, `shield-raised`, pulsante Alza; inattiva → niente di tutto ciò.
- Dopo la revisione: zaino 5→4→5 (scudo e armatura) resta nello zaino; imbracciato 5→4→5 torna con `releasedFromSlot` messo e poi tolto; due scudi stesso id senza istanza: resta imbracciato quello comprato.
- Eseguiti: `npx vitest run` sui file nuovi + `grantedItems`, `grantedItemsInactive`, `grantedItemsLabels` e tutti i test che citano `equippedShield`/`equippedArmor`/`grantedItems`: 50 file, 725 test verdi. `grantedItemsShield.test.ts` reimporta i moduli dopo `vi.resetModules()` (con `isolate:false` il mock non arrivava ai moduli in cache: 5 test rossi nel gruppo, verdi da soli). `npm run check:delegato -- --base origin/lavoro/k16-seguiti --allow <i 7 file>`: VERDE (tsc -b 0 errori, eslint 0, area, i18n, dati ok). Il primo giro era rosso per un errore di tipo nel test del pannello, corretto.

## NON verificato
Nessun browser (come da brief). Suite completa non lanciata. Il CSS B502 non è visto a schermo.

## Da ricontrollare nel browser
1. PG con uno scudo concesso imbracciato e alzato (serve un salvataggio costruito a mano: nessun talento reale lo concede): scendi di livello sotto la fonte → slot Scudo vuoto, CA senza +2, inventario «Inattivo».
2. Risali di livello → scudo di nuovo nello slot, abbassato, con gli stessi PF.
3. Passa il mouse sui pulsanti disabilitati di una voce concessa inattiva (arma/armatura/oggetto): cursore «non consentito».
