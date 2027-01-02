# Quinto giro

## Esito
Corretti B1002 e B1003 sul ramo `claude/codex-z3sch`, base `4c8181035`. Nessun commit, push o PR.

## File e comportamento
- B1002. `useTurnEffects` applica subito gli svuotamenti entro 10 s anche con orologi sfalsati. Oltre 10 s conserva la protezione dai vecchi svuotamenti già superati nella stessa sessione. Pubblica sempre il turno. Se serve la copia cloud, la coda aspetta una sola volta, fino a 3 s. Errore, scadenza, chiusura della scheda e `pagehide` usano la copia disponibile. Alla chiusura salva subito se il PG esiste ancora e partecipa alla stessa sessione, perché alla riapertura il primo stato fa solo da riferimento. Una risposta tardiva non ripete la coda.
- B1003. `PetsPanel.handlePetHPChange` usa `healedMinionConditions` per il compagno manuale e il famiglio curati da 0 PF. Player Core pp. 411–412. Tornano coscienti ma restano Proni. Perdere Morente aumenta Ferito una volta anche se la cura riempie i PF. Il ripristino completo è solo nel pannello di classe e passa già da `healCompanion`.

Altri lettori controllati: `CharacterSheetPage`, `TurnControls`, `sessionTurnStore`, `characterStorage`, `AuthContext`, `firebaseSync`, `changeFamiliarHp`, `CompanionView`, `ClassCompanionPanel`, `MinionEffects`, `getSessionMinions`.

## Test visti rossi prima del fix
- `CharacterSheetPage.iniziativa.dom` sul limite di 10 s, inizio turno con svuotamento già applicato, errore, silenzio e chiusura. Al giro di critica il passaggio a Kyra con uno svuotamento già applicato lasciava Spaventato a 3. Anche `endedTurnKey` ora riceve solo lo svuotamento effettivo.
- `CharacterSheetPage.gestiScheda.dom` su computer e telefono. L’orso a 2 PF e il famiglio a 5/5 restavano Morenti sulla carta e dopo la riapertura. Ora mostrano rispettivamente Ferito 2 e Ferito 1, entrambi Proni.

## Comandi eseguiti
Vitest `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con Firestore finto e tempi finti. 3.946 prove verdi in 30 file, 32 escluse nelle fixture QA. Ripetuti i sei file dei turni dopo l’ultima correzione. Verdi anche `tsc --noEmit` mirato (ES2022, DOM, dichiarazioni del progetto), ESLint sui quattro file e `git diff --check`.

Confronto temporaneo con `git show 2d8d27e8f:src/hooks/useTurnEffects.ts`, 180 passi per seme (134–137), cloud funzionante, lento, in errore e muto. Stessi PF, risorse, condizioni, Furia, indicazione e segni del turno dal vivo, subito e dopo le promesse. Inclusi round, uscite e rientri, modifiche del giocatore e orologi sfalsati. Rimossa la prova temporanea.

## Checklist
1. Sì, otto prove rosse e poi verdi.
2. N.a., nessun nuovo testo.
3. Sì, carte verificate in italiano.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna spunta aggiunta.
7. N.a., inventario invariato.
8. Sì, carte su entrambe le schede e hook condiviso.
9. Sì, Ferito e ricarica una volta sola.
10. Sì, conteggi senza ripetizioni né prove temporanee.
11. Sì, Player Core sopra.
12. Sì, corretta anche la fine turno con svuotamento già applicato.
13. N.a., nessuna estensione a oggetti.
14. Sì, prove vicine e fixture QA.
15. Sì, lettori sopra.
16. Sì, riapertura, PG rimosso, due dispositivi e cambio sessione.

## Non verificato
Schede vere in happy-dom. Nessun browser, servizio reale o controllo completo. `test:guardie` include il banco escluso dal brief. `check:delegato` usa la cache e tre fork, quindi controlli mirati eseguiti separatamente. Se il cloud manca alla scadenza o alla chiusura, eventuali modifiche remote ancora ignote seguono la normale sincronizzazione.

## Decisioni richieste
Nessuna.

## Sesto giro
B1004. In `useTurnEffects.drain`, se Svuota arriva dopo oltre 10 s ed è già applicato, il turno ricevuto insieme diventa solo il riferimento per il successivo. Entro 10 s il comportamento resta quello del quinto giro.
Quattro prove di `CharacterSheetPage.iniziativa.dom` rosse prima e verdi dopo. Inizio e fine turno a 10.001 ms, più due risvegli con download dal PC. Sulla scheda e nel cloud finto Spaventato resta a 3 e scende a 2 alla prossima fine turno, il bonus resta a 99 round e passa a 98 al prossimo inizio turno (Player Core pp. 435 e 444). Verdi anche i due casi dal vivo a 10.000 ms.
Altri lettori controllati: `CharacterSheetPage`, `sessionTurnStore`, `TurnControls`, `ActiveConditions`, `characterStorage` e `firebaseSync`.
Verdi 182 prove dei turni in 10 file e 3.481 di registro e fixture QA (32 escluse), con `--no-cache --poolOptions.forks.maxForks=2`. Verdi anche `tsc --noEmit` mirato (ES2022 e DOM), ESLint e `git diff --check`. Stesse esclusioni del quinto giro. In `MAPPA-APP.md` §4, fuori incarico, la frase sul turno sempre considerato vale solo dal vivo quando Svuota è già applicato.

## Settimo giro
B1007. Al risveglio, se il PC ha già applicato Svuota, `useTurnEffects` cancella i segni locali dello scontro precedente. Dal vivo li conserva. Aggiornata `MAPPA-APP.md` §4.
In `CharacterSheetPage.iniziativa.dom` entrambi i risvegli dopo un round 1 già contato (tavolo vuoto e turno di Kyra) erano rossi prima e verdi dopo. Sulla scheda e nel cloud finto il bonus passa da 100 a 99 round a inizio turno e Spaventato da 2 a 1 alla fine (Player Core pp. 435 e 444).
In `useTurnEffects.encounterEnd.dom` due schede dal vivo contano una volta sola. Prova verde sulla base, rossa cancellando i segni anche dal vivo (98 round), verde con la correzione.
Altri lettori controllati: `CharacterSheetPage`, `TurnControls`, `turnEffects`, `characterStorage` e `firebaseSync`.
Verdi 185 prove dei turni in 10 file e 3.481 di registro e fixture QA (32 escluse) con `--no-cache --poolOptions.forks.maxForks=2`. Verdi anche `tsc --noEmit` mirato, ESLint e `git diff --check`. Stesse esclusioni del quinto giro.
