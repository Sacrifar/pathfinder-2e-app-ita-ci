# Isolamento dei dati degli account

## Esito
Implementati i cinque punti su `claude/codex-z2acc`, senza commit, push o PR.

## File e comportamento
- `AuthContext`, `App`, `CharacterSheetPage`, `archiveSession` e `accountArchive` separano gli account prima della sincronizzazione. Al cambio si chiudono i pannelli, dalla scheda si torna all’elenco e si aggiorna la pagina anche senza trasferimenti. Nessun UID sul lavoro senza account fino al primo accesso.
- `characterStorage` e `firebaseSync` tengono gli ID in attesa fino alla conferma. La sincronizzazione in corso e il limite dei 30 secondi riguardano un solo utente. Una risposta tardiva non può togliere dalla coda un ID omonimo di un altro account.
- `logoutCloudSaveError`, `useLogoutConfirm`, dizionari EN e IT. Uscita annullata anche dopo un rifiuto. Si vedono i nomi e si può riprovare, esportare o uscire esplicitamente senza salvare. In quest’ultimo caso il browser conserva comunque le modifiche per il rientro dello stesso UID se c’è spazio.
- `gmItemLibrary`, `gmMonsterStorage`, `gmEncounterLibrary` e i relativi servizi cloud con `cloudSyncEngine` distinguono le raccolte confermate da quelle da recuperare, comprese le cancellazioni. Al rientro si riusano le fusioni per ID e data. Se la copia di sicurezza non entra, si mantiene l’originale e si blocca l’accesso all’archivio con avviso.

Altri lettori controllati: elenco, creazione, stampa, importazione file (`characterExport`) e link, `SessionQueue` (pubblicazione e doni), `sessionSale`, archivi GM e importazione del bestiario, avviso di errore dello storage. Percorso aggiunto alla mappa §2.10.

## Test visti rossi prima del fix
`AuthContext.app.dom.test.tsx` › isolamento degli archivi. Rosse le prime otto prove (uscita qui e altrove, file letto dopo il cambio, rifiuto, scadenza alla riapertura, accesso offline, invio appeso e cambio diretto), verdi le 14 precedenti.

Giro di critica nello stesso file. Rossi il recupero dei tre punti dopo scadenza e rifiuto, il salvataggio ritardato quando l’altra scheda ha già cambiato archivio e la copia più recente al ritorno della rete. Quest’ultima appariva in elenco ma l’invio in attesa rimetteva il vecchio nome nel cloud. Le prove aggiuntive per uso senza account e rifiuto persistente sono state eseguite dopo il fix. Per la quota il primo rosso dipendeva dalla simulazione dello storage, corretta sull’istanza come in `GMMonstersPage.saveError.dom.test.tsx`.

## Comandi eseguiti
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` (cache risultati non scrivibile). Verdi le 28 prove di accesso nell’app, 14 nuove. Due attese sullo stato prima dell’autosalvataggio non erano rispettate sotto carico, entrambe verdi al rilancio senza cambiare i test.
- Verdi anche le prove vicine su accesso differito, conferma di uscita, sincronizzazione e due dispositivi, storage e code, importazione, raccolte GM, doni, iniziativa, cicli di importazione e `storageWritesScan` (24). `qaFixtures` verde con 32 skip previsti. Tre file con config isolata (cloud bestiario e oggetti, avvio senza dati) verdi, 38 test.
- TypeScript mirato con configurazione temporanea estesa da quella del repo, sui 22 file TS/TSX. Con la sola libreria ES2020 mancano dichiarazioni usate dal codice preesistente (`Error.cause`, `replaceAll`, `Object.hasOwn`, `at`). Verde con `--lib ES2022,DOM,DOM.Iterable`. ESLint sugli stessi file senza errori, avviso Fast Refresh sull’export di `useAuth`. `git diff --check` pulito.
- test:guardie: non eseguito (nessuna PR, controlli mirati da brief). Saltato `check:delegato` perché lancia `tsc -b` completo e fino a tre fork.

## Checklist
1. Rosso prima del fix — sì per i cinque difetti, dettagli sopra.
2. Testi EN/IT — sì, avvisi provati in italiano per rifiuto e quota.
3. Nomi a schermo — sì, nome del personaggio o testo localizzato.
4. Slug e ID Foundry — n.a., qui si usano UID degli account e ID dei PG.
5. Livello — n.a., nessuna progressione.
6. Pannello situazionale — n.a., invariato.
7. Inventario — n.a., nessun nuovo valore derivato.
8. Desktop e mobile — codice comune, dimensioni non misurate.
9. Doppia applicazione — n.a., nessuna regola di gioco.
10. Report — sì, verificato sul diff e sugli esiti.
11. Manuali — n.a., persistenza.
12. Critica — sì, ricarica, due schede, risposta tardiva, rifiuto e quota.
13. Altri oggetti — n.a., nessun oggetto modificato.
14. Area — parziale, manca la prova delle vendite indicata sotto.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, stesso ID tra account e fusione al rientro.

## Da ricontrollare nel browser
Con la rete finta a 1440 e 375 px, dalla scheda `Cbis-guerriero-buckler-pulito.json` di Anna aprire il menu, scegliere «Esci» e confermare. Atteso l’elenco con «Nessun personaggio». Ripetere dopo «Punto eroe 3 di 3» con rifiuto della scrittura. Verificare che «Guerriero Buckler (pulito)», «Esporta i personaggi» ed «Esci senza salvare» siano leggibili e raggiungibili.

## Non verificato
`GearSellSection.divisa.dom.test.tsx` non parte perché manca `fast-check` in `node_modules`. La sandbox nega la lettura della cache npm e la richiesta di autorizzazione è fallita. Nessuna installazione. Nessuna suite completa, build, browser o Firebase vero. Due schede simulate tramite eventi. Nessuna prova del mancato download del modulo di accesso.

## Decisioni richieste
Nessuna.

## Candidato strumento
Iniettare un orologio controllabile nelle prove dei salvataggi differiti per renderle indipendenti dal carico del PC.
