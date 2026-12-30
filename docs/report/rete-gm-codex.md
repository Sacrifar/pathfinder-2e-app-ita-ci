# Rete interrotta su scheda e tavolo GM

## Esito
Ramo `claude/codex-rete-gm`. B1623–B1625 in `648e66090`. B1626 e prima correzione di B1627 in `dcbc73520`. Completato B1627 nel worktree con il server finto. Resta aperto l’ordine dei comandi diversi dai tiri fra due dispositivi del GM.

## File e comportamento
### Correttivi monete
B1626 introdotto dal lotto e B1627 preesistente. Dopo il ricontrollo di `dcbc73520`, `firebaseSync` esclude sempre la somma delle differenze con un invio incerto. Con un oggetto o un effetto ricevuto da A, la spesa di 5 mo su 10 lascia 5 su entrambi i dispositivi, senza avviso, sia che l’invio fosse arrivato sia che fosse fallito.

In `characterStorage.mergeDeliveries` una nuova ricevuta `coin_` con invio incerto conta come modifica anche se il rimborso riporta il saldo a 10. Se le copie divergono vince la più recente e l’avviso offre l’altra. Le ricevute restano unite. `receivedSessionGiftIds` e `sessionGiftCredits` identificano la consegna ma non contengono l’importo. Senza invio incerto il dono di 3 e la spesa indipendente di 5 su 10 danno ancora 8 senza avviso.

### Lotto iniziale
In `firebaseSync` e `syncBases` il recupero locale conserva la scheda inviata anche per un invio semplice. Se entrambe le copie sono avanzate, `characterStorage` ricostruisce il confronto solo per i campi tornati al valore iniziale su B e diversi sul server. Così resta la modifica indipendente di A. Sulla stessa nota vince la copia più recente e l’avviso offre l’altra.

In `gmSession`, quando il browser è offline o il tavolo arriva dalla cache, il gruppo di scritture parte subito e lascia intatti il riferimento temporale e i totali salvati da «Pulisci tiri». Dopo la conferma una transazione verifica GM e numero del clic e aggiorna solo il tempo. Sottrae l’attesa misurata sul primo dispositivo e conserva come minimo il tempo del precedente svuotamento sul server. Così un tiro tra i due clic resta escluso, quello successivo resta in tabella. Invariata la soglia di due minuti di `gmRollTime`.

Altri lettori controllati: invio automatico, rientro e ricarica, fusione di doni e portamonete, coda e avviso delle copie, `watchSession`, `latestInitiatives`, `clearSessionRolls`, GM, /join, scheda, tiri dei mostri e fine incontro.

## Test visti rossi prima del fix
- Ricontrollo B1627, `firebaseSync.twoDevices.test.ts` › dono oggetto e dono effetto con invio arrivato, 0 mo invece di 5. Con invio mai arrivato entrambi i controlli erano già verdi. Rossi anche i due ordini del rimborso esatto, mancava l’avviso.
- Correttivo monete, `firebaseSync.twoDevices.test.ts` › monete dopo invio incerto. Rosse le otto combinazioni di spesa/incasso, invio arrivato/non arrivato e annullamento sì/no, oltre al caso con una nota più recente su B. Al riesame anche il nuovo tentativo nella stessa transazione restituiva 3 anziché 8. Ora il controllo vale anche prima del salvataggio locale del tentativo. Il controllo senza invio incerto era verde già prima.
- `firebaseSync.twoDevices.test.ts` › B annulla dopo la risposta persa, A riceve la scheda e cambia la stessa nota (false e true). Prima tornava «provvisoria» o mancava la copia con la nota vuota.
- Stesso file › B ritenta l’annullamento. Con il secondo invio fallito tornava «provvisoria». Ora rimane la conferma già letta.
- `GMSessionPage.tavolo.dom.test.tsx` › Svuota nella coda offline del GM con vista aperta (false e true) e Svuota offline prima che il tavolo segnali la disconnessione. Valeros aveva 0 anziché 16.

## Comandi eseguiti
### Ricontrollo B1627
Vitest con massimo due processi, un comando per volta. Verdi tutte le 103 prove di `firebaseSync.twoDevices` e 254 prove in 16 file di sessionGift, characterStorage, doni, effetti e vendita. TypeScript mirato verde sui tre file modificati. `npm run check:delegato -- --base dcbc73520 --no-tsc --allow …` senza audit, sui cinque file del correttivo. Fixture QA e cinque file di test verdi, ESLint senza errori o nuovi avvisi. Nessuna prova del banco o dell’emulatore modificata. Riga finale integrale `ESITO: VERDE`. Pulito `git diff --check`.

### Correttivo monete
Vitest con massimo due processi, un comando alla volta. Verdi le 97 prove di `firebaseSync.twoDevices`, 321 prove in 21 file su sessionGift, characterStorage, vendita, doni, effetti e monete, 9 in `gmSessionCoinGifts` con configurazione isolata e i tre casi B1624–B1625 in `GMSessionPage.tavolo.dom`.

TypeScript mirato verde sui tre file modificati. `npm run check:delegato -- --base 648e66090 --no-tsc --allow …` sui cinque file, senza audit e senza cache Vitest. Fixture QA e cinque file verdi. ESLint senza errori o nuovi avvisi. Nessuna prova del banco o dell’emulatore modificata. Riga finale integrale `ESITO: VERDE`. Pulito `git diff --check`.

### Lotto iniziale
Vitest mirato con massimo due processi. Verdi 215 prove in 6 file di sincronizzazione, archivio e registro, 332 in 12 file su tavolo, scheda ed effetti, 49 in 2 file con configurazione isolata su monete ed eliminazione.

TypeScript mirato verde sui sei file con `tsc -p` nello scratchpad, includendo `pwaManifest.test.ts` per i tipi di Vite come nel QA29. `npm run check:delegato -- --base cc2509d85 --no-tsc --allow …` sui dieci file, senza audit, con `qa29-ci-two.cjs` per il limite di due processi e senza cache Vitest. Fixture QA e sette file verdi, incluso tutto `GMSessionPage.tavolo.dom.test.tsx` (283 prove). ESLint senza errori o nuovi avvisi. Nessuna prova del banco o dell’emulatore modificata. Riga finale integrale `ESITO: VERDE`. Pulito `git diff --check`.

test:guardie non eseguito, il brief richiede solo prove pertinenti e check:delegato.

## Checklist
1. Sì, sei casi rossi nel lotto iniziale, dieci nel primo correttivo e quattro al ricontrollo di B1627. I controlli già verdi sono indicati sopra.
2. N.a., nessun testo nuovo.
3. N.a., nessun nome mostrato in più.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., pannello situazionale invariato.
7. Sì, il recupero resta locale.
8. Sì, servizi comuni alle due viste.
9. Sì, doni e monete verificati.
10. Sì, esiti dei comandi e limiti riportati.
11. N.a., nessuna regola di gioco modificata.
12. Sì, il secondo guasto e la notifica tardiva hanno richiesto i due correttivi sopra.
13. N.a., nessuna estensione ad altri oggetti.
14. Sì, prove dei servizi e dei comandi interessati.
15. Sì, lettori elencati sopra.
16. Sì, un avviso solo e nessun ritorno dei tiri precedenti togliendo il 16.

## Da ricontrollare nel browser
Nessuna modifica di interfaccia. I test DOM leggono la tabella del GM e del giocatore.

## Non verificato
Nessun Firestore reale, emulatore, browser, suite completa, build, tsc -b, audit o CI. Restano i limiti di spazio del recupero locale, che ora conserva anche l’input degli invii semplici. Serve una base per riconoscere i campi annullati. Senza conferma non si distingue un invio accettato da uno fallito seguito da A che scrive proprio lo stesso valore.

## Decisioni richieste
Nessuna. Restano nei seguiti la finestra di rete dell’ultima scrittura, la disconnessione ancora invisibile e gli altri comandi del GM. Chiudendo la pagina prima della conferma o se fallisce anche la correzione del tempo, restano le date locali. Per ordinare anche mostri, turni e frecce servirebbe confrontare ogni comando sul server o conservarlo fino alla conferma. Fuori dal lotto per il vincolo di semplicità.
