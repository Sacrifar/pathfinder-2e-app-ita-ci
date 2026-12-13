# Difetti del QA n254, area GM e creature

## Esito
Fatti i 7 punti, branch `claude/fix-qa-n254-gm` da `origin/lavoro/migliorie-6` (dd6892af8).

## File e comportamento
- `utils/trailingAbilityName.ts` + `GMMonsterStatBlock.tsx`: se il testo di una capacità è solo il nome non si disegna; valore e tratti restano («(Aura, Magico)», «15 m»); via le etichette «Effetto: <Nome>» e la coda «Antimagia del Golem». Il valore di Telepatia, Rigenerazione ecc. sta nell'intestazione della capacità. Solo resa a schermo.
- Spiegazione del glossario: non ripete il costo già scritto accanto al nome (Stritolare Superiore e le altre azioni con lo stesso schema).
- Congrega: Foundry chiama la voce «Coven Spells»; nuovo campo `coven` (`gmMonsters.ts`, `gmMonsterStorage.ts`, `foundryCreatureToGMMonster.ts`, `monsterDisplay.ts`, chiave `gm.spellcasting.coven`). Titolo «Incantesimi occulti innati (congrega)». Le copie già salvate nel bestiario non hanno il campo e restano com'erano.
- Piaga Abissale: aggiunto il punto prima di «Tiro salvezza» (`l28.it.json` Skarja, `l32.it.json` Myrna Rath).
- `i18n/it.ts`: condizioni maiuscole (compreso `gm.stealthUndetectedBy`); «su Tempra/Riflessi/Volontà» nei 9 casi più 3 «sui Riflessi».
- `condizioniMaiuscoleUi.test.ts`: copre `gm.*` e `gmCheat.*` e i tiri salvezza.
- Punto 7: il residuo a 375 px NON è nel bestiario, è il dettaglio di «Sfoglia talenti» (`mobile-character-sheet.css`): la regola «il dettaglio riempie» vale ora fino a 5 risultati (prima 2).
- Altri lettori controllati: il testo delle azioni delle creature si disegna solo in `GMMonsterStatBlock`.

Aggiunta (decisione utente): «CD su Tempra/Riflessi/Volontà» in 9 chiavi di `it.ts`, con guardia vista rossa; aggiornate le attese di 3 test. Dopo questa aggiunta test:guardie non è stato rilanciato.

## Comandi eseguiti
- vitest mirato (i18n, utils, statblock, styles): verdi dopo la correzione di un test; suite isolata (conversione, testi orfani, righe italiane): 39 test verdi.
- `npx tsc -b`: pulito. eslint sui file toccati: 0 errori, 1 avviso react-refresh preesistente.
- test:guardie: tutto verde in 383 s.

## Checklist
1. Test rosso prima: in parte, vedi sotto. 2. Due lingue: sì. 3. Nomi inglesi: sì. 4. Slug/_id: n.a. 5. Livello: n.a. 6. Pannello situazionale: n.a. 7. Dati salvati: testo solo a schermo; `coven` è un dato della conversione. 8. Desktop e mobile: sì. 9. Doppia applicazione: n.a. 10. Report e codice: sì. 11. Regola dal manuale: n.a. 12. Advisor: no. 13. Estensione: scansione di tutto il bestiario prima della regola. 14. Test dell'area: sì. 15. Lettori: sì. 16. Collisioni: chiave nuova unica.

## Test visti rossi prima del fix
- `condizioniMaiuscoleUi.test.ts` › chiavi del GM e tiri salvezza.
- Gli altri test nuovi (nome in coda, titolo congrega, statblock) sono nati con la correzione.

## Misure CSS
- Letto docs/CSS-MAPPA.md («Prima di toccare un CSS»): sì; regola esistente in `mobile-character-sheet.css`.
| elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .feat-browser-modal .browser-detail (3-5 risultati) | invariato | invariato | 244 px (QA) | non misurato: nessun browser |

## Da ricontrollare nel browser
- GM, archivio, «Skarja», 1440 e 375, italiano: due titoli, «Incantesimi occulti innati» e «Incantesimi occulti innati (congrega)»; Piaga Abissale «…non è curata. Tiro salvezza su Tempra CD 33».
- GM, archivio, «Night Hag»: stessi due titoli; «Incantesimi Costanti» e simili compaiono una volta sola.
- GM, archivio, una creatura con Telepatia (es. «Telepatia 30 m»): sotto il nome solo «(Aura, Magico)»; una con Rigenerazione: nessun testo ripetuto.
- GM, archivio, creatura con Stritolare Superiore: apri il chip, la spiegazione inizia con «Come Stritolare».
- GM, archivio, un golem: il testo di Antimagia del Golem non finisce con «Antimagia del Golem».
- Scheda a 375, «Sfoglia talenti», ricerca con 4 risultati, apri un talento: il dettaglio arriva al piede.
- GM, promemoria, strutture: «La struttura è Rotta».

## Non verificato
Nessuna prova nel browser.
