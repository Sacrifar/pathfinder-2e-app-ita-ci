# Innati personalizzati quando cambia la voce del talento

## Esito

Correzione su `claude/codex-unione`, base `a16685460`, senza commit. In A, B e C resta una riga a 0/1 anche alla riapertura. La rimozione dell'ultima fonte dimentica la spesa.

## File e comportamento

`customEffects.ts` metteva il posto di ogni talento nella chiave. Ora legge la ripetibilità da `featSlotUsage.ts`. Un talento unico o uno speciale non assegnato conserva la stessa chiave. Per i ripetibili `grantOwnership.ts` salva il posto iniziale in `CharacterFeat.innateOrigin` quando trasferisce la stessa copia. `recalcSpells.ts` lo riserva anche se un'altra copia occupa il posto liberato. `innateRows.ts` recupera le chiavi precedenti. Se il vecchio salvataggio contiene due contatori dello stesso talento unico, conserva la spesa maggiore.

Altri lettori controllati: `spellListData`, `InnateSpellsTab`, `SpellsPanel`, `RestModal`, `summonSources`, `summonPickerLogic`, `printSpells`, `sorcererEvolutions`, caricamento ed esportazione. Aggiornata `MAPPA-APP.md`.

## Test visti rossi prima del fix

`innateLevelChanges.test.ts` — A, B al 1° e al 9°, C, riapertura con entrambe le vecchie chiavi, speciale non assegnato e trasferimento di Ancestral Paragon ad Advanced General Training. Al secondo giro è fallito anche il recupero del contatore nascosto dopo C. Tutti verdi dopo la correzione.

## Comandi eseguiti

Vitest con massimo due fork, 473 test verdi in 24 file. Dopo la correzione di un accesso facoltativo nel test, ripetuti i 24 test degli innati, tutti verdi. Superati `npx tsc -b`, ESLint sui sette file TypeScript e `git diff --check`.

Controllo aggiuntivo `qaFixtures.test.ts` con 81 errori preesistenti. Ripetuto caricando i sei moduli originali di `a16685460` e poi quelli modificati. Coincidono tutti i nomi dei test falliti, i messaggi e i diff. Fixture invariate.

`test:guardie`, suite completa, banco e CI esclusi dal brief. Saltato `check:delegato` perché il suo comando per i test vicini imposta tre fork.

## Checklist

1. Sì, prove rosse sopra. Le prove di conservazione dei comportamenti esistenti erano già verdi.
2. N.a., nessuna stringa nuova.
3. N.a., nessuna etichetta nuova.
4. Sì, General Training passa da ID Foundry a slug alla riapertura.
5. Sì, discesa, risalita e rimozione sotto soglia.
6. N.a., nessun effetto situazionale.
7. N.a., inventario invariato.
8. Ricalcolo comune verificato, nessun browser.
9. Sì, due voci del talento unico danno una riga.
10. Sì, verificati diff e conteggi.
11. N.a., persistenza definita dal brief. General Training concede «You gain a 1st-level general feat.»
12. Sì, provati il riuso del posto e la vecchia spesa nascosta. Focalizzazione e PF temporanei già corretti nel subentro.
13. N.a., nessuna nuova regola di gioco.
14. Sì, test richiesti e lettori collegati.
15. Sì, lettori elencati sopra.
16. Sì, copie distinte e riuso del posto in ordine inverso.

## Non verificato

Nessuna prova manuale nel browser. Nei vecchi salvataggi che hanno già perso ogni traccia della spesa non è possibile ricostruirla. Per i ripetibili il trasferimento richiede che il piano identifichi la stessa copia.
