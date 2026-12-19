# Fix QA n255, scheda

## Esito
Fatto, 4 punti. Branch `claude/fix-qa-n255-scheda` da `lavoro/migliorie-6` 9e87d0223.

## File e comportamento
- `CharacterSheetPage`, `levelSections`, `DesktopCharacterLayout`, `SheetTabContent`: righe «Talento aggiunto», «Talento gratuito» e linguetta Talenti passano l'indice della voce; «Rimuovi» toglie quella copia.
- `classSpecializations.ts`: nomi italiani delle sei Menti Coscienti (quelli già in `translations.ts`).
- `PlanChoiceSummary`, `planChoiceSummaryLabel`, `en.ts`/`it.ts`: «Non scelta» per le etichette femminili (chiave `choice.notChosenFeminine`). «Implemento: Non scelto» resta.
- `printLevels`, `printLayoutPages`: i talenti aggiunti fuori slot di abilità, generali e di stirpe (non d'archetipo) vanno nella colonna sinistra. I talenti gratuiti concessi restano a destra come prima.

## Comandi eseguiti
- vitest mirato (pagina, scheda, stampa, piano, finestre d'archetipo): 19 file, 288 test verdi.
- `npx tsc -b`: pulito. eslint sui file toccati: 0 errori, 1 avviso preesistente (`DesktopCharacterLayout.tsx:113`).
- test:guardie: un rosso nella corsa principale (`rawFeatsReads.audit.test.ts`, due letture nuove senza marcatore; 4365 verdi), corse audit e isolati verdi, circa 6 minuti. Aggiunti i marcatori `// feats-grezzo:`, poi quel file, i test della pagina e `qaN255Scheda` verdi, `tsc -b` pulito. Le guardie intere non sono state rilanciate.

## Checklist
1. Test rosso prima del fix: in parte, vedi sotto. 2. EN e IT: sì. 3. Nomi inglesi: sì, corretti. 4. Slug e `_id`: sì per «Rimuovi» (confronto su entrambi). 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati salvati: n.a., nessuno. 8. Desktop e mobile: stesse righe del piano. 9. Doppia applicazione: n.a. 10. Report = codice: sì. 11. Regole dal manuale: n.a. 12. Advisor: no, fix piccoli. 13. Estensioni: «Non scelta» vale per tutte le finestre che usano `PlanChoiceSummary`. 14. Test dell'area: sì. 15. Lettori: piano, linguetta Talenti, stampa. 16. Doppioni: in stampa una copia concessa con lo stesso nome resta a destra.

## Test visti rossi prima del fix
- `CharacterSheetPage.removeAddedCopy.dom.test.tsx` › entrambi i casi (sparisce sempre la copia nello slot).
- I test di Mente Cosciente, «Non scelta» e colonna di stampa non sono stati eseguiti prima del fix.

## Da ricontrollare nel browser
Fixture: nessuna nuova; sono ricette del QA n255.
1. Guerriero 8: «Addestramento nelle Abilità» nello slot di abilità dell'8° (Acrobazia), poi due da «Sfoglia talenti» (Arcano, Atletica). Piano, riga «Talento aggiunto» di Arcano, «Rimuovi»: restano Acrobazia e Atletica.
2. Stesso personaggio, `/sheet/:id/print`: i talenti aggiunti stanno al livello 8 nella colonna sinistra, non in quella di classe.
3. Psichico 1: finestra e piano, Mente Cosciente: «Il Sussurro Silenzioso», «L'Afferrare a Distanza».
4. Guerriero 2 con Dedizione del Taumaturgo senza scelte, finestra Archetipo Taumaturgo: «Abilità: Non scelta», «Implemento: Non scelto».

## Non verificato
- Browser e stampa vera.
- Rimuovere una copia di un talento ripetibile che concede talenti bonus toglie ancora tutti i bonus di quel talento (comportamento preesistente).
