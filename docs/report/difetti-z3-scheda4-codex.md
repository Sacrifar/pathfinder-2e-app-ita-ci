# Quarto giro

## Esito
Corretti B997 e B998 sul ramo `claude/codex-z3sch`, base `2d8d27e8f`. Nessun commit, push o PR.

## File e comportamento
- B997. `longRest` e `animalCompanion` aggiornano anche le condizioni in `minionStateUpdate`, separato da `minionStates` per evitare un ciclo con `effectActivation`. Player Core pp. 411–412. Tornando da 0 ad almeno 1 PF si perdono Morente e Privo di sensi, si resta Proni e Ferito aumenta una volta se si perde Morente. Come per il PG, a fine riposo a PF pieni Ferito termina. La cura naturale a PF positivi lascia dormire.
- Il +1 PF di classe usa la stessa cura da zero. Per animali manuali e famigli i pulsanti di `PetsPanel.handlePetHPChange` aggiornano solo i PF, direttamente o con `changeFamiliarHp`. Difetto segnalato e lasciato invariato come da brief.
- B998. `Character.lastInitiativeClear?: { sessionCode: string; initiativeClearedAt: number }` sopravvive a migrazione, JSON e ricalcolo. `useTurnEffects` registra il primo stato solo come riferimento. Per uno svuotamento nuovo attende `syncCloud` e rilegge la scheda prima di salvare, anche se le risorse erano piene. I turni successivi aspettano. Se la sincronizzazione fallisce riprova al prossimo aggiornamento del tavolo o al ritorno della rete, finché la scheda resta aperta.
- Aggiornati B997 e B998 nel registro, la mappa e «Fine incontro» nelle decisioni (schede aperte e frequenza di Bloodline Conduit).

Altri lettori controllati: `RestModal`, `PetsPanel`, `ClassCompanionPanel`, `getSessionMinions`, `CharacterSheetPage`, `TurnControls`, `characterStorage`, `firebaseSync`, `characterExport`, `prepareStoredCharacter`.

## Test visti rossi prima del fix
- `CharacterSheetPage.gestiScheda.dom` sul riposo da 0 e a PF pieni (computer e telefono), più due pressioni di +1 PF sulla carta di classe. Corrette le attese nuove per includere Prono come sul PG.
- `CharacterSheetPage.iniziativa.dom` sul JSON dopo due spese, sul telefono risvegliato prima del download (3/3 anche in cloud invece di 1/3) e sulla sessione diversa con un evento fuori ordine. Al giro di critica il telefono ricreava il PG cancellato sul PC. Aggiunta la prova rossa e impedita la scrittura dopo la cancellazione.
- Verifiche aggiunte dopo i fix, verdi al primo giro, sul famiglio senza PF salvati e sui turni in attesa del cloud (Spaventato 2 → 1).

## Comandi eseguiti
Vitest `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 4.568 prove verdi in 34 file distinti, 32 escluse nelle fixture QA. Verdi `tsc --noEmit` mirato (8 file e dipendenze, librerie ES2022 e DOM), ESLint sugli 8 file e `git diff --check`.

## Checklist
1. Sì, rossi sopra per entrambi i difetti.
2. N.a., nessun nuovo testo UI.
3. Sì, comandi italiani.
4. Sì, Morente con slug e id.
5. N.a., nessuna soglia nuova.
6. N.a., nessuna spunta aggiunta.
7. N.a., inventario invariato.
8. Sì, riposo desktop e mobile, hook comune.
9. Sì, Ferito e ricarica una volta sola.
10. Sì, conteggi senza ripetizioni.
11. Sì, Player Core sopra.
12. Sì, ciclo di import e cancellazione risolti.
13. N.a., nessuna estensione a oggetti.
14. Sì, test vicini e fixture QA.
15. Sì, lettori sopra.
16. Sì, stesso PG su due dispositivi e cambio sessione.

## Non verificato
`test:guardie` escluso perché comprende il banco. `check:delegato` usa tre fork e la cache, verifiche mirate eseguite separatamente. Nessuna suite completa, build, CI o app pubblicata. Schede vere in happy-dom, Firestore finto. La prova copre le spese già salvate sul server quando il telefono si risveglia. Le modifiche contemporanee ancora locali seguono la normale sincronizzazione dell'app.

## Decisioni richieste
Nessuna. Candidato strumento: prova comune sulle cure da 0 PF di tutte le carte.
