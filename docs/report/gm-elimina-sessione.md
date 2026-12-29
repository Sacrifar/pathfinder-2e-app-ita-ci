# gm-elimina-sessione: comando «Elimina sessione» per il GM

## Esito

Fatto, con il correttivo delle due revisioni. Branch `claude/gm-elimina-sessione`, base `origin/lavoro/migliorie-6` (72ef7700b).

> **⚠ Questo lotto cambia `firestore.rules`, e le regole vanno pubblicate PRIMA dell'app.** Con le regole vecchie l'eliminazione si ferma a metà e il tavolo resta «in eliminazione».

## Progetto

**Prima.** «Chiudi sessione» (`closeSession`) scrive solo `closed: true` su `gmSessions/{code}` e fa uscire il GM. Rientrando con il codice il tavolo si riapre. Non esisteva nessuna cancellazione.

**Sotto il documento della sessione:** `members/{uid}`, `members/{uid}/gifts`, `rolls`, `rollSecrets`, `gmRolls`, `gmState` (abilità e PF dei mostri, note), `order/manual`, `decks/critical`.

**Come si cancella** (piano Spark, niente Cloud Functions):

1. legge la sessione dal server e controlla `gmUid`;
2. **marca** il tavolo `closed: true, deleting: true`. Da qui le regole rifiutano ogni creazione sotto il tavolo e ogni modifica del suo documento: non si riapre e non si torna indietro;
3. svuota: doni, poi ordine e mazzo, poi registro e `gmState`;
4. nell'ultimo lotto cancella membri e documento della sessione, insieme.

- **Ogni scrittura è una transazione:** non entra nella coda offline del dispositivo, quindi senza rete fallisce invece di partire più tardi. Non aspetta le scritture del GM rimaste in sospeso.
- **L'esito viene dal server:** documento assente = riuscita (anche se l'ha finita un altro dispositivo); nessuna risposta entro 20 s = «non confermato», e la conferma tardiva chiude comunque.
- **Interrotta a metà:** il tavolo resta «in eliminazione». Il GM vede solo quell'avviso e «Riprendi eliminazione» (niente «Riapri», «Chiudi», «Esci (resta aperta)», tavolo).

**Cosa vedono i collegati.** Un giocatore esce **già alla marcatura** con «La sessione è stata eliminata». Se il suo documento sparisce e la sessione non è leggibile (rete), l'avviso è neutro («Non sei più collegato alla sessione.») e tiri in coda e ultimo codice restano.

**Cosa resta.** Le schede non sono nella sessione: non si toccano. Oggetti, monete ed effetti già ricevuti restano; i doni non ritirati spariscono. Gli effetti offerti dagli alleati restano sulla scheda segnati «non confermato», come quando ci si scollega (`reconcileAllyEffects`). Sul dispositivo si cancellano sessione attiva, ultimo codice, tiri in coda e dati del tavolo (tesoro, consegne in sospeso, pericoli).

## File e comportamento

| File | Cosa |
|---|---|
| `src/services/gmSessionDelete.ts` (nuovo) | ordine della cancellazione, operazioni iniettate |
| `src/services/gmSession.ts` | `deleteSession`; stato `deleting`; `removedUids`; riconoscimento «eliminata» in `watchSession`, `watchSessionClosed`, ascolto del membro, `isRemovalFailure` |
| `src/services/gmSessionDeletionStatus.ts` (nuovo) | stato del comando per codice, fuori dai componenti |
| `src/utils/sessionLocalKeys.ts` (nuovo) | chiavi locali legate a un codice |
| `DeleteSessionControl.tsx`, `GMSessionManager.tsx`, `GMSessionPage.tsx` | comando, vista «in eliminazione» |
| `SessionRemovedNotice.tsx` | quattro avvisi; ora montato in `App.tsx` (serve anche al GM che elimina per codice) |
| `SessionQueue.tsx`, `treasure.ts`, `gmSessionCharacterParty.ts` | ritocchi conseguenti |
| `en.ts`, `it.ts` | chiavi `gm.*` |
| `firestore.rules` | vedi sotto |
| `testoItComponenti.ts`, `vitest*.config.ts`, `MAPPA-APP.md`, `lezioni/test-tipi-lint.md` | censimento, test, documenti |

**Dove si vede il comando.** In sessione accanto a «Chiudi sessione» (mai nelle sessioni senza GM); fuori dalla sessione accanto a «Entra come GM» (pannello del GM e linguetta GM di `/join`): si elimina con il codice, senza riaprire il tavolo.

## Regole Firestore (da pubblicare a parte, prima dell'app)

```
function live(code) { return session(code).get('deleting', false) != true; }
function emptying(code) { return gm(code) && !live(code); }

// gmSessions/{code}: l'update del GM aggiunge  && resource.data.get('deleting', false) != true
// && live(code) in: members create; gifts create (le tre); rolls create; rollSecrets create;
//                   gmState create/update; order create/update; decks create e update; gmRolls create
// members/{uid}/gifts/{id}
allow delete: if (signed() && request.auth.uid == uid) || emptying(code);
// order/{id} e decks/{id}
allow delete: if emptying(code);
```

- **Non è più una modifica solo additiva:** restringe, ma **solo** con `deleting == true`, campo che l'app online non scrive mai. Compatibile con l'app online.
- **A tavolo aperto o solo chiuso** il GM continua a non poter togliere mazzo, ordine e doni.
- **App nuova con regole vecchie:** la marcatura passa, la cancellazione di doni, ordine o mazzo è rifiutata, il tavolo resta «in eliminazione» (ripreso dopo la pubblicazione, finisce).
- Non cambiati di proposito: update dei membri (battito, per non aggiungere una lettura), update di `rolls`, update dei doni.
- **Limite delle letture nelle regole** (monete in lotto): il documento della sessione era già letto da `gm(code)`, quindi `live` non ne aggiunge. Misurato sull'emulatore con le regole di prima e con le nuove: stesso massimo, 17 destinatari da un giocatore e 18 dal GM; il tetto dell'app è 15.

## Comandi eseguiti

| Comando | Risultato |
|---|---|
| secondo giro: area sessione (servizi, pannelli GM e sessione, mobile, `/join`, avvisi, i18n) | 97 file, 920 passati |
| terzo giro, dopo il lotto di `removeSessionMember`: servizi `gmSession*`, pannelli GM e sessione, `/join`, mostri, avvisi | 65 file, 670 passati (l'area più larga non è stata rilanciata) |
| terzo giro: `vitest -c vitest.isolated.config.ts` `gmSessionDeleted` + `gmSessionRemoved` | 32 passati |
| terzo giro: emulatore, `-c vitest.emulator.config.ts` (tutti) | 23 passati: 11 eliminazione, 12 mazzo |
| terzo giro: `npx tsc -b`; `npx eslint` sui quattro file di codice toccati | puliti |

**I test sull'emulatore non giravano in CI** alla consegna di questo lotto: valgono i risultati locali qui sopra. Dal lotto 4b li lancia il lavoro `emulatore` di `ci.yml`.

`test:guardie`, audit, build e suite completa: **non lanciati** (il brief li vieta sul PC).

## Checklist

1. Test rosso prima del fix: **parziale** (vedi sotto).
2. Stringhe in entrambe le lingue: **sì**, con un test sulle chiavi.
3. Nomi inglesi nell'interfaccia italiana: **no**, nessuno.
4. Slug e `_id`: **n.a.**
5. Livello: **n.a.**
6. Righe inerti nel pannello situazionale: **n.a.**
7. Dati calcolati non salvati nell'inventario: **n.a.**
8. Desktop e mobile: **sì** nel codice; 375 px da guardare.
9. Doppia applicazione: **sì**, un solo avviso e una sola cancellazione per codice (test).
10. Il report dice quello che fa il codice: **sì**.
11. Regola dal manuale: **n.a.**
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **n.a.**
14. Test di tutta l'area: **sì**.
15. Tutte le strade dello stesso dato: **sì**.
16. Collisioni e doppioni: **sì** (coda, ultimo codice e chiavi locali filtrati per codice).

## Test visti rossi prima del fix

- Primo giro: `gmSessionDelete.test.ts` (il modulo non esisteva); 5 casi di `gmSessionDeleted.test.ts` spegnendo di proposito il riconoscimento.
- Correttivo: i test nuovi sono stati **scritti dopo il codice**, non visti rossi sul codice di `82cb65100`. La prova che i rilievi erano veri è la riga di codice nella tabella sotto.

## Da ricontrollare nel browser

QA con login: GM su 5181, giocatore su 5182. Personaggio del giocatore: fixture `A-guerriero-unicorn-rider-L2.json` (basta un personaggio qualunque). **Prima pubblicare le regole.** A 1440 e 375, IT ed EN.

| Dove | IT | EN |
|---|---|---|
| pulsante | «Elimina sessione» | "Delete session" |
| conferma | «Eliminare la sessione CODICE e i suoi dati? È definitivo: …» → «Sì, elimina per sempre» | "Delete session CODE and its data? This is permanent: …" → "Yes, delete for good" |
| GM, esito (avviso in basso) | «Sessione CODICE eliminata.» | "Session CODE deleted." |
| giocatore | «La sessione è stata eliminata: non sei più collegato.» | "The session was deleted: you are no longer connected." |
| non è il GM | «Solo il GM che ha creato la sessione può eliminarla.» | "Only the GM who created the session can delete it." |
| codice inesistente | «Non c'è nessuna sessione con questo codice.» | "There is no session with this code." |
| senza rete | «Eliminazione non completata: controlla la connessione e riprova.» | "Deletion not completed: check the connection and try again." |
| non confermato | «Il server non ha ancora confermato l'eliminazione: …» | "The server has not confirmed the deletion yet: …" |
| tavolo a metà | «Questa sessione è in eliminazione: non si può più riaprire. …» + «Riprendi eliminazione» | "This session is being deleted: it cannot be reopened. …" + "Resume deletion" |

1. **Tavolo pieno (prova le regole nuove).** GM: `/gm/monsters`, modo combattimento, «Crea sessione», due combattenti di cui uno dal bestiario con un attacco. Giocatore: `/join`, codice, «Entra», un tiro di «Iniziativa». Prima di eliminare:
   - GM: «Sposta su nell'iniziativa» su una riga (`order/manual`);
   - GM: spunta «Mazzo dei critici», attacco del mostro, «Pesca la carta del colpo critico» (`decks/critical`);
   - giocatore: chiude la scheda del browser; entro 90 s il GM, «Tesoro», «Dai le monete» (dono in attesa). Per l'avviso usare un secondo giocatore.

   GM: «Elimina sessione» → conferma. Atteso: schermata senza sessione, avviso «Sessione CODICE eliminata.», niente riga «Sessione recente», nessun banner rosso.
2. **Giocatore collegato** su `/join`: entro pochi secondi avviso «eliminata», torna il modulo di ingresso, nessun «Il GM ti ha rimosso»; personaggio intatto.
3. **Giocatore sulla scheda** (desktop, e 375 con la linguetta Iniziativa): stesso atteso.
4. **Annulla:** nulla cambia.
5. **Tavolo già chiuso:** «Chiudi sessione» → «Sì, chiudi»; «Usa codice» → «Elimina sessione» → conferma. Atteso avviso di riuscita, campo svuotato; il giocatore non lo vede riaprirsi; con lo stesso codice non rientra.
6. **Ripresa:** GM con DevTools, rete «Offline» subito dopo «Sì, elimina per sempre» (tavolo con molti tiri). Atteso: errore o «non confermato», avviso «in eliminazione» e «Riprendi eliminazione», nessun «Riapri». Tornata la rete, riprendere: riesce. Ricaricando la pagina a metà deve comparire lo stesso stato.
7. **Secondo dispositivo GM** (stesso account) aperto sul tavolo: elimina dal primo. Il secondo passa per «in eliminazione» e poi alla schermata senza sessione, senza banner rosso.
8. **Senza rete prima della conferma:** dopo al massimo 20 s il testo «senza rete»; il tavolo resta com'era (non è stato marcato).
9. **Altro GM o codice sbagliato:** dall'account del giocatore, linguetta GM di `/join`, codice esistente → «non è il GM»; `00000000` → «codice inesistente».
10. **Sessione senza GM:** nessun «Elimina sessione».
11. **375 px:** testata con il pulsante, conferma, avviso «in eliminazione», senza scorrimento orizzontale.

## Non verificato

- Cloud vero e browser: nessuna prova. Regole provate solo sull'emulatore.
- La ripresa dopo una vera caduta di rete (provata con Firestore finto e, sull'emulatore, partendo da un tavolo lasciato a metà).
- Lettura del testo italiano a schermo (audit `testo-it`): voci aggiunte al censimento, non lanciato.
- **Residui possibili:**
  - doni di un giocatore rimosso **prima di questa versione** che non compare da nessuna parte sul tavolo: l'uid non è ricavabile, il documento resta (lo legge solo lui);
  - su un tavolo lasciato a metà, i comandi di `/gm/monsters` fuori dal pannello sessione non scrivono nulla e non danno errore.
- Se la conferma arriva **dopo** «non confermato», l'avviso di riuscita compare ma il codice scritto a mano resta nel campo.
- Un'app non ancora aggiornata mostra al giocatore «Il GM ti ha rimosso dalla sessione.» e, al GM, un tavolo chiuso che non riesce a riaprire.

## Decisioni

1. **Non esiste un elenco di sessioni** (`allow list: if false`): il comando sta accanto a «Chiudi» e, per i tavoli chiusi, accanto a «Entra come GM» (con il codice).
2. **Lotti dal client**, niente Cloud Functions.
3. **L'eliminazione è irreversibile dal primo passo:** meglio finirla che riaprire un tavolo mezzo svuotato.
4. **Nessun rifiuto viene tollerato:** un errore ferma tutto e si riprende.
5. **B4, doni di monete non ritirati:** il GM può cancellarli solo a tavolo in eliminazione, da cui non si torna. Un client modificato non può quindi far sparire monete e riaprire il tavolo. Resta che il GM, eliminando, perde i doni di tutti: è il senso del comando, e la conferma lo dice.
6. **Il giocatore esce con un avviso suo** invece di restare come a sessione chiusa.
7. **Gli effetti degli alleati non si toglono** all'eliminazione (segnati «non confermato»).

## Visto di passaggio

- Il «Tesoro» del GM manda tutte le quote in un lotto: con più di 15 destinatari l'invio fallisce (`too-many-recipients`), già prima di questo lotto.
- `removeSessionMember` lascia i doni non ritirati del giocatore rimosso (l'eliminazione ora li ritrova).
- `clearSessionRolls` cancella tutto il registro in un solo lotto, senza spezzarlo.
- Il modulo «Entra come GM» è duplicato fra `GMSessionManager` e `GMSessionPage`.
- I test `*.emulator.test.ts` non girano in CI. Risolto dopo, col lotto 4b: lavoro `emulatore` di `ci.yml`.

## Advisor

Primo giro: 2 consulti (come cancellare; prima della consegna). Correttivo: prima di riscrivere (ha confermato il disegno in due tempi e chiesto transazioni e tabella) e prima della consegna.

## Correttivo dopo le due revisioni

Elenco chiuso: C1-C30 (Codex), B1-B6 e K1-K3 (revisore Claude; K = cosmetiche). Righe riferite a `82cb65100`. A = corretto qui, B = rimandato con motivo. Verificati sul codice prima di toccarlo: nessuno è risultato falso.

| Voce | Vero? e prova | Esito |
|---|---|---|
| C1 alta, B1: «non completata» con scritture in coda | vero: `writeBatch`/`updateDoc` restano nella coda persistente (`gmSession.ts:103-108`) | A: scritture in transazione, esito riletto dal server |
| C2 alta: attesa infinita dietro una scrittura pendente | vero: `serializedTableWrite` senza timeout (`:129-131`) | A: nessuna attesa sulle code |
| C3 alta, B5: scritture accettate durante lo svuotamento | vero: nessuna regola guardava `closed` | A: stato `deleting`, `live(code)` |
| C4 alta, B5: ogni rifiuto letto come «regole non pubblicate» | vero: `removeIfRulesAllow` (`gmSessionDelete.ts:46-50`) | A: tolto |
| C5 media: doni di rimossi | vero: `holders` senza `hiddenMinions` | A: `hiddenMinions` e `removedUids`. B per le rimozioni precedenti: nessuna traccia da leggere |
| C6 media: conferma del server non ricevuta | vero: senza `includeMetadataChanges` il cambio di `fromCache` non arriva | A |
| C7 media: seconda scheda dello stesso browser | vero: `dropDeletedSession` usciva se lo storage era vuoto (`:151`) | A |
| C8 media, B2: lettura fallita = «ti ha rimosso» | vero: `sessionGone` → `false` (`:147`) | A: tre esiti, avviso neutro |
| C9 media: l'ascolto del tavolo A chiude il B | vero: `activateSession(null)` senza controllo (`:878`) | A |
| C10 media: «Entra come GM» durante l'eliminazione | vero: `GMSessionManager.tsx:525-531`, `GMSessionPage.tsx:325-331` | A: regole, servizio, pulsante. Test «mentre cancella per codice non si può rientrare…», «rientrare su un tavolo in eliminazione non lo riapre» |
| C11 media: ogni errore taciuto durante l'eliminazione | vero (`gmSession.ts:889`) | A: solo `permission-denied`/`not-found` |
| C12 media: tavolo mezzo svuotato riapribile | vero: `gmSessionDelete.ts:85-91`, `GMSessionManager.tsx:591-595` | A. Test «tavolo lasciato a metà…», «interrotta a metà…», emulatore «…si riprende» |
| C13, C14 basse, K3: esito perso o nascosto | vero: `GMSessionPage.tsx:173,463`, `GMSessionManager.tsx:442-444,483,566,585` | A: avviso globale in `App.tsx` |
| C15 bassa: conferma non azzerata | vero (`DeleteSessionControl.tsx:28-29`) | A. Test «cambiando codice la conferma…» |
| C16 bassa: campo codice svuotato | vero: `GMSessionManager.tsx:531`, `GMSessionPage.tsx:331`, senza condizione | A: si svuota solo se è ancora quel codice; spento durante l'eliminazione |
| C17 bassa, K1: dati locali lasciati | vero: `gmSession.ts:113-119`, `gmSessionCharacterParty.ts:56`, `treasure.ts:66,109` | A. Test «cancella, esce, dimentica…» |
| C18 bassa: oltre 400 membri | vero: `gmSessionDelete.ts:89-91` | A: i giocatori escono già alla marcatura |
| C19-C21 basse: test dell'emulatore | veri: `gmSessionDelete.emulator.test.ts:56-109` | A: tavoli nuovi per prova, divieti a tavolo aperto, chiuso e in eliminazione, contenuti confrontati |
| C22, C23 basse: finto Firestore permissivo | veri: `gmSessionDeleted.test.ts:33-38,184-200` | A: server e cache separati, opzioni di `onSnapshot` controllate |
| C24 bassa: limite confrontato con la sua costante | vero: `gmSessionDelete.test.ts:39,158-163` | A: valore scritto, 400 |
| C25-C27 basse: test del componente | veri: `DeleteSessionControl.dom.test.tsx:30,120-125,173-177` | A |
| C28 bassa: mock di `getDoc` vuoto | vero: `gmSessionRemoved.test.ts:13,52-58` | A: `getDocFromServer` risponde «la sessione c'è» |
| C29 cosmetica: «Esci (resta aperta)» | vero: `GMSessionManager.tsx:570-573` | A |
| C30 cosmetica: conteggio nell'avviso in console | vero: `gmSessionDelete.ts:49` | A: avviso tolto |
| B3: due GM insieme | vero: `gm(code)` falso a documento sparito, mostrato come «non completata» | A: esito riletto dal server. Test «un altro dispositivo GM finisce prima…» |
| B4: GM e doni di monete a tavolo chiuso | vero: `emptying` guardava solo `closed` | A: vedi Decisioni 5 |
| B6: emulatore fuori dalla CI | vero | B: servono Java e firebase-tools nel workflow, fuori da questo lotto |
| K2: avvisi in console sul secondo dispositivo | vero | B: solo console, nessun effetto a schermo |

**Test esistenti cambiati** (perché è cambiato il comportamento o la firma, non per farli passare):

- `gmSessionLeave.test.ts`, «does not rewrite the session when nothing refers to the player»: ora si aspetta **una** scrittura, la traccia `removedUids`, e nient'altro.
- `gmSession.test.ts`, `gmSessionClosedRolls.test.ts`, `gmSessionClosedWatch.test.ts`, `gmSessionRemoved.test.ts`: il finto `onSnapshot` riceve le opzioni come secondo argomento.
- `SessionRemovedNotice.test.tsx`: lo stato dell'avviso dice quale avviso, non più vero/falso.

## CI rossa su `82cb65100`

Un solo test: `testoIt.audit.test.ts` «nessun difetto nuovo», `[ordinale-perso: 4?]` sulla conferma. Un codice che finisce per cifra, seguito da «?», si legge come un «°» perso nella codifica (B195). Cambiata la frase nelle due lingue («…la sessione {code} e i suoi dati?»), senza eccezioni. Audit lanciato in locale su richiesta del coordinatore: 10 passati, 3 saltati (scrittura e controlli sul campione completo).

## Terzo giro: revisione del correttivo (N1-N4, copertura)

| Voce | Vero? e prova | Esito |
|---|---|---|
| N1 bassa: lotto delle monete senza tetto | **falso, per codice**: `sendSessionCoinGiftsWithIds` (tutte e due le strade passano di lì) lancia `too-many-recipients` oltre `MAX_COIN_GIFT_RECIPIENTS = 15` | nessuna modifica |
| N1 bassa: `live` toglie un destinatario per lotto | **falso, misurato**: sull'emulatore stesso massimo con le regole di `origin/lavoro/migliorie-6` e con le nuove (17 da un giocatore, 18 dal GM). Sonda rilanciabile: `gm-elimina-coin-limit.cjs` nella cartella di appunti condivisa (argomento: la cartella del repo), dentro `firebase emulators:exec` | A per la copertura: test sul bordo e tetto dell'app col codice vero |
| N2 bassa: PWA vecchia in cache durante l'eliminazione | vero | **B**: un'app già scaricata non si può correggere dal server. La marcatura scrive anche `closed: true`, che la versione online già capisce (tavolo chiuso, i tiri restano sul dispositivo: `origin/main`, `gmSession.ts`); la finestra dura quanto lo svuotamento, poi compare «Il GM ti ha rimosso» |
| N3 bassa: `removedUids` in parallelo alla rimozione | vero: due scritture separate, errore solo in console | A: un lotto solo. Se è rifiutato il giocatore resta e l'errore arriva al GM. Test unitario ed emulatore |
| N4 cosmetica: «nothing new can be written» | vero: gli update di documenti esistenti restano permessi | A: commento delle regole e MAPPA |
| Copertura: `deleting` scritto da chi non è il GM | vero: non provato | A: emulatore con giocatore, altro account e membro di una sessione senza GM (col controllo a vuoto) |

**Il margine di N1 non dipende dall'emulatore:** nel caso peggiore una quota costa un accesso per destinatario più quello del mittente e quello della sessione; con 15 destinatari sono al massimo 17-18 su 20, anche se la produzione contasse `live` come lettura in più. I numeri 17/18 (giocatore) e 18/19 (GM) sono invece osservazioni sull'emulatore.

Cambiato di nuovo `gmSessionLeave.test.ts`: la rimozione si aspetta un lotto (update e delete) al posto di `deleteDoc` + `updateDoc`.

Resta non provato sull'emulatore: gli update dei giocatori su documenti **esistenti** durante l'eliminazione (permessi di proposito).

## CI rossa su `ed51fe9eb`

Un solo test: `authLoadingState.test.tsx` rende il pannello GM con `react-dom/server`, e `useDeletionStatus` chiamava `useSyncExternalStore` senza il terzo argomento. Aggiunto (stesso snapshot); quel test e quelli di pannelli GM, `/join` e mostri passano in locale (8 file, 43 test), `tsc -b` pulito.

## Lezione nuova

`docs/lezioni/test-tipi-lint.md`: le regole Firestore si provano in locale sull'emulatore; Vitest 2 non ha `toHaveBeenCalledExactlyOnceWith`.
