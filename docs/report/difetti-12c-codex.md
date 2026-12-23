# Flessibilità in Combattimento e risorse spese

## Esito

Su `claude/codex-unione` restano le correzioni di `e891fc83f` per focalizzazione, innati e Studious Capacity. I tre lettori usano `resourceSourcePlan` per ricostruire le scelte temporanee nascoste.

## File e comportamento

| Risorsa | Esito |
|---|---|
| Focalizzazione | `recalcSpells` conserva 0/1 al ritorno al 9° e limita il massimo ricordato alle fonti rimaste. Riposo all’8° o rimozione e nuova scelta restituiscono il punto. |
| Innati | Stesso piano, identità delle copie invariata. Verificati riapertura, spesa ed esportazione. |
| Studious Capacity | `bardFeatEffects` consulta il piano comune. Verificate sospensione, riapertura e rimozione. Il talento del Bardo non è selezionabile come talento da Guerriero. |
| Slot ordinari, ristretti, dediche, apparizioni e seconda classe | Gestiti per rango, fonte o blocco di magia. Non cercano il talento nel piano. Verificati i test pertinenti degli slot e del riposo. |
| Altre risorse | Gli usi degli oggetti restano sull’oggetto. I lanci gratuiti di Oracolo e Stregone conservano l’uso della voce attiva, senza una memoria del talento sospeso. Sola lettura, nessuna modifica. |

Altri lettori controllati: `prepareCharacterUpdate`, `prepareStoredCharacter`, `spellcastingInitializer`, `customEffects`, `focusCalculator`, `RestModal`, `planRecalc`, `dormantSlots` e `secondaryClassSpellcasting`. Aggiornata `MAPPA-APP.md`.

## Lavoro aperto

I PF temporanei personalizzati tornano al comportamento di `704ed1ad7`. Un gruppo successivo dovrà conservare la spesa separatamente per fonte. La spesa di un talento non deve ridurre i punti concessi da un altro e la risalita di livello deve tener conto dei punti ripristinati a mano al livello inferiore.

## Test visti rossi prima del fix

In `resourceLevelChanges.test.ts`, gruppo «risorse da Flessibilità in Combattimento»:

- il punto speso al 9° resta speso dopo la riapertura all’8°, salvo riposo
- togliere e riprendere il talento dopo la risalita ridà il punto
- con un altro punto già speso, riprendere il temporaneo ridà solo il suo punto
- sospendere il Guerriero come seconda classe nasconde la scelta senza ricaricarla

## Checklist

1. Sì, quattro prove di focalizzazione viste rosse nel lavoro precedente. Nessuna prova nuova per il ripristino.
2. N.a., nessun testo UI.
3. N.a., nessun nome mostrato.
4. N.a., nessun rilevatore nuovo.
5. Sì, 9° → 8° → riapertura → 9°.
6. N.a., nessuna spunta.
7. N.a., inventario invariato.
8. Ricalcolo comune, schermi non verificati.
9. Sì, scelta stabile e temporanea e riserva condivisa.
10. Sì, confronto con diff e risultati.
11. Player Core pp. 139 e 298. Il talento dura fino ai preparativi successivi («You can use that feat until your next daily preparations.»). I preparativi ripristinano la focalizzazione. La conservazione al cambio di livello segue il brief.
12. Sì, due fonti e seconda classe hanno esposto altri due casi, corretti.
13. N.a., nessuna estensione a singoli oggetti.
14. Sì, test mirati dell’area indicata nel brief.
15. Sì, lettori elencati sopra.
16. Sì, test degli innati invariati.

## Comandi eseguiti

- `npx vitest run --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` sui file mirati, 573 prove superate su 574 in 44 file. Verdi `resourceLevelChanges`, `focusPool*`, `innateLevelChanges`, `customEffects*`, `fighterCombatFlexibility*`, `RestModal*`, riposo e cache del piano.
- Unico errore, riprodotto anche da solo in `HPManageModal.rageTempHp.dom.test.tsx:146`. La scheda mobile mostra correttamente 4 PF su 45. La simulazione del vecchio salvataggio a ogni tasto si aspetta 45 PF e ne ottiene 4. Test e calcolo dei PF identici a `704ed1ad7`, lasciati invariati.
- Superati `npx tsc -b`, ESLint sui nove file TypeScript e `git diff --check`. Confronto con `704ed1ad7` senza modifiche ai PF nel codice, nei test e nella mappa.

## Non verificato

Nessun browser, suite completa, banco, audit o CI. `test:guardie` escluso dal brief. Non eseguito `check:delegato` perché imposta tre fork, oltre il limite di due. Nessuna decisione richiesta.
