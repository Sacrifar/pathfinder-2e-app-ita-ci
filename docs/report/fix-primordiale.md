# «Primal» si traduce «primordiale» nei testi delle creature

## Esito
Fatto. Branch `claude/fix-primordiale` (base `ddece5be0`).

## File e comportamento
Solo valori italiani, nessuna chiave inglese.

| Dove | Inglese | Prima → dopo |
|---|---|---|
| bestiary-texts lotto-1 (nomi) | Primal Destruction / Hunt / Sink / Weapon | Distruzione / Caccia / Arma Primeva, Abisso Primevo → … Primordiale |
| bestiary-texts lotto-2 (nomi) | Primal Fear / Purpose / Staff | Paura Primeva, Scopo / Bastone Primevo → … Primordiale |
| descriptions n2b-02 (praskith) | primal spellcasters | primevi → primordiali |
| descriptions n6c-03 (3 sciami di vespe) | primal enchanters | primevi → primordiali |
| descriptions n6c-03 (tigre mannara) | primal curse | primeva → primordiale |

### Lasciati
| Dove | Inglese | Motivo |
|---|---|---|
| n2c-02, n2c-03 (5 draghi) «draghi primevi» | primeval dragons | altra parola |
| n5a-01 (elasmosauro) «rettili primevi» | primeval reptiles | altra parola |
| equipment: Vischio Primevo (e Superiore), Stendardo dell'Ululato Primevo | Primeval … | altra parola |

Fey Staff (`equipment-combat.it.json`): «un Primevo» → «un Anziano» (an Eldest; decisione dell'utente Eldest = «Anziani», revisione #595 M1, applicata altrove dalla PR #594); tolta la relativa eccezione dalla guardia.

- Guardia: `src/utils/seguiti3ItalianResidue.test.ts` ora copre tutti i file `creature*` di `src/data/i18n`: «primev*» ammesso solo quante volte l'inglese corrispondente dice «primeval».
- Altri lettori controllati: i sette nomi di capacità non sono citati in altri file.

## Comandi eseguiti
- `seguiti3ItalianResidue`: rosso prima, verde dopo.
- Dopo l'unione di `bc9146fa0`: test:guardie verde (75 file / 4368, 12 / 160, 2 / 7); orfani e `monsterRowsItScan` 11/11.

## Checklist
1. sì. 2. sì (solo italiano). 3. n.a. 4. n.a. 5. n.a. 6. n.a. 7. n.a. 8. n.a. 9. n.a. 10. sì. 11. n.a. 12. no. 13. n.a. 14. sì. 15. sì. 16. sì (chiavi invariate).

## Test visti rossi prima del fix
- `seguiti3ItalianResidue.test.ts` › nei testi IT delle creature "primev*" traduce solo "primeval", mai "primal".

## Da ricontrollare nel browser
- GM → Bestiario: una creatura con «Primal Weapon» mostra «Arma Primordiale».

## Non verificato
- Browser.
