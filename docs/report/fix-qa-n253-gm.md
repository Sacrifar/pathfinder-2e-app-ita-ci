# Difetti del QA n253, area GM

## Esito
Fatto (7 punti), branch `claude/fix-qa-n253-gm` da `lavoro/migliorie-6` (b6da378d7).

## File e comportamento
- `src/i18n/it.ts`, `en.ts` (solo chiavi `gm.*`): condizioni maiuscole nel glossario GM; «Grab/Knockdown/Push/Pull/Constrict» resi Afferrare, Sgambettare, Spingere, Tirare, Stritolare; «Tira per colpire»; `gm.archive.count.one`; `gm.addAttack`.
- `utils/trailingAbilityName.ts` + `GMMonsterStatBlock.tsx`: tolto a schermo il nome della capacità in coda al testo. Causa: i `@Localize[…Glossary.X]` di Foundry nei testi importati diventano il solo nome.
- `GMCreatureBrowser.tsx`: «1 creatura su N». `GMMonsterEditor.tsx`: «Aggiungi attacco». `GMMonstersPage.tsx`: dopo l'eliminazione la riga «Mostro salvato.» sparisce.
- CSS: vedi sotto.
- Altri lettori controllati: il testo delle azioni è ripulito solo nello statblock; il dato salvato non cambia.

## Comandi eseguiti
- vitest mirato (57 file, 529 test): verdi. `npx tsc -b`: pulito.
- eslint sui file toccati: 0 errori (4 avvisi react-refresh).
- test:guardie: tutto verde in 505 s.

## Checklist
1. Test rosso prima del fix: no, vedi sotto. 2. Due lingue: sì. 3. Nomi inglesi: sì (glossario). 4. Slug/_id: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati salvati: sì, solo resa a schermo. 8. Desktop e mobile: sì, righe sotto. 9. Doppia applicazione: n.a. 10. Report e codice: sì. 11. Regola dal manuale: n.a. 12. Advisor: no (ritocchi piccoli). 13. Estensione: n.a. 14. Test dell'area: sì. 15. Lettori: sì. 16. Collisioni: sì, chiavi nuove uniche.

## Test visti rossi prima del fix
Nessuno eseguito prima del fix: i test (`creatureConditionCase.test.ts`, parte glossario; `trailingAbilityName.test.ts`) sono nati insieme alle correzioni.

## Misure CSS
- Letto docs/CSS-MAPPA.md («Prima di toccare un CSS»): sì. Regole in `gm-creatures.css` (statblock) e `mobile-character-sheet.css` (accanto alla regola B368 che sostituisce nel caso di 1-2 risultati).
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gm-save-label | a capo (QA) | non misurato: nessun browser | non misurato | non misurato |
| .feat-browser-modal .browser-detail | invariato | invariato | 244 px alto (QA) | non misurato: nessun browser |

## Da ricontrollare nel browser
- GM, editor del bestiario a 1440 e 375: nell'anteprima «VOLONTÀ» sta su una riga senza uscire dalla casella.
- Scheda a 375, «Sfoglia talenti», ricerca con 1-2 risultati, apri un talento: il dettaglio arriva in fondo; con 3+ risultati resta alto al massimo il 30% dello schermo.
- GM, archivio, Skarja o Megera Notturna: nessun «…congrega. Congrega»; Arcidrago Cornuto: la Presenza Spaventosa finisce con la CD.
- GM, editor: «Elimina mostro» → nessun «Mostro salvato.»; pulsante «Aggiungi attacco».

## Non verificato
Nessuna prova nel browser. Termini nuovi: nessuno (nomi presi da glossario e `monsterAbilityGlossary`).
