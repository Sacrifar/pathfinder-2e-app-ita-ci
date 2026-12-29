# Prove automatiche: accesso e uscita, tavolo della sessione, iniziativa del giocatore

## Esito

Prove scritte e verdi sul ramo `claude/test-zone-2a` (parte da `claude/unione-z1`). Nessun file dell'app cambiato, nessun push. I difetti trovati non sono corretti: le prove con l'atteso giusto, rosse, stanno fuori dal ramo e sono descritte più sotto.

| Zona | File | Prove |
|---|---|---|
| Accesso, uscita, sincronizzazione | `src/contexts/AuthContext.app.dom.test.tsx` | 14 |
| Tavolo della sessione, GM e giocatori | `src/pages/GMSessionPage.tavolo.dom.test.tsx` | 17 |
| Iniziativa vista dalla scheda | `src/pages/CharacterSheetPage.iniziativa.dom.test.tsx` | 17 |
| Il Firestore finto | `src/services/firestoreFintoTestUtils.test.ts` | 38 (erano 27) |

Tutte montano l'app intera (`App.tsx`), premono i pulsanti veri e leggono quello che si vede. Di finto c'è solo la rete.

## File e comportamento

- **`firestoreFintoTestUtils.ts`**: oltre ai doni, ora applica le regole di `firestore.rules` a personaggi e raccolte di un account, tavolo, membri, tiri, segreti dei tiri, dati del GM, ordine e mazzi, in lettura e in scrittura. Ha anche l'accesso finto: `rete.accede`, `rete.esce`, `rete.sceltaGoogle`.
- **`schedaVeraTestUtils.tsx`**: `apriApp(indirizzo)` monta l'app intera con l'accesso vero; `altroBrowser()` è un'altra persona dal suo computer, sulla stessa rete.
- **`accessoVeroTestUtils.ts`** e **`tavoloVeroTestUtils.ts`** (nuovi): i gesti di chi entra ed esce e di chi siede al tavolo. `leggeUnGiocatore(uid)` chiede al server tutto quello che un giocatore può leggere, anche con un client modificato.

Attesi scritti a mano. Regole lette sulla description completa del JSON: Incredible Initiative, Chronoskimmer Dedication, Battle Planner. Percezione del guerriero di 1° livello: esperto, +5.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

## Difetti trovati

Nove, in ordine di gravità. Fra parentesi la prova rossa.

1. **La scheda rimasta aperta dopo l'uscita riscrive il personaggio, che poi finisce nell'account di chi entra dopo** (`zzZone2aAccesso`, 1a e 1b). `src/utils/characterUpdate.ts:31`.
2. **L'uscita cancella l'unica copia di una modifica che il cloud ha rifiutato** (2). `src/services/firebaseSync.ts:111` guarda solo i salvataggi in viaggio, non quelli in attesa di un nuovo tentativo.
3. **Accesso scaduto alla riapertura: l'archivio di Anna resta e sale nell'account di Bruno** (3). `src/contexts/AuthContext.tsx`, `onUser`: `previousUser` è vuoto, quindi non si svuota nulla.
4. **«Pulisci tiri» a metà combattimento porta a 0 l'iniziativa dei giocatori** (`zzZone2aTavolo`, 6). `src/services/gmSession.ts:916` cancella i tiri da cui `initiativeOrder` (`gmSessionLogic.ts`) ricava i totali.
5. **Tolto il mostro a cui tocca, il turno riparte dal primo della lista** (`zzZone2aIniziativa`, 9): chi aveva già agito agisce di nuovo. `src/services/gmSessionLogic.ts:241`, `src/services/gmSession.ts:837`.
6. **Due iniziative scritte a mano quasi insieme: una si perde** (7 e 7b). `src/services/gmSession.ts:844` riscrive tutta la mappa fuori dalla coda del tavolo.
7. **Con un salvataggio di Anna senza risposta, Bruno non riceve i suoi personaggi** fino alla sincronizzazione successiva (4). `syncCharactersThrottled` riusa la sincronizzazione di Anna.
8. **Il link di invito non porta il codice** (8). `src/components/desktop/GMSessionManager.tsx:549` copia `/join?code=…`, ma nessuno legge `code`: il campo resta vuoto.
9. **Passaggio diretto da Anna a Bruno in un'altra scheda: l'elenco aperto mostra ancora i personaggi di Anna** (5). Nel cloud i dati restano giusti.

Passi, atteso e ottenuto di ciascuno sono nel file di consegna.

## Test visti rossi prima del fix

Nessun fix in questo lavoro. Ogni prova è stata vista rossa con un guasto messo apposta in una copia fuori dal repo: 61 guasti (14 + 23 + 24), tutti visti. L'elenco è nel file di consegna.

Al primo giro cinque guasti non erano stati visti:

- quattro toccavano un punto protetto da due strade indipendenti (svuotamento all'uscita, uscita senza rete, ingresso in un tavolo in eliminazione, saluto del tavolo eliminato): guastate insieme, le prove diventano rosse;
- uno mostrava una prova debole («rimosso mentre un suo tiro parte»): ora controlla che l'errore di connessione non compaia nemmeno per un attimo.

Dopo la revisione (ramo `claude/test-zone-2a2`): cinque prove in più nei tre file dell'app (accesso 15, tavolo 20, iniziativa 18) per i sei guasti che nessuna prova vedeva, ognuna vista rossa col suo guasto. Coprono raccolte del GM all'accesso scaduto, tavolo e tiri in attesa di chi c'era prima, tiri spenti dal GM, tiri e ordine a mano dopo «Svuota iniziativa».
Per i tiri in attesa la prova conta anche i tentativi: le regole rifiutano comunque quel tiro, quindi il solo registro resta uguale con e senza guasto.

## Checklist

- [x] Solo file di test, aiuti di test e questo report
- [x] Attesi scritti a mano, nessuno copiato dal risultato dell'app
- [x] Nessuna prova verde che fissi un comportamento sbagliato
- [x] Niente Firestore vero, emulatore, credenziali o dati privati
- [x] `docs/DECISIONI-UTENTE.md` guardato prima di chiamare difetto un comportamento
- [x] Prove vicine in due ordini casuali
- [x] test:guardie: esito al primo giro 1 rosso, `storageWritesScan` (scrittura diretta su `localStorage` in `accessoVeroTestUtils.ts`); corretto con `safeSetItem` e rilanciata solo quella guardia, verde (24 su 24). Il giro intero, ripetuto sul ramo `claude/test-zone-2a2`, è verde
- [x] `check:delegato`: rosso al primo giro sulle prove dei file cambiati, verde sullo stato finale

## Non verificato

- Firestore vero, rete vera, finestra di Google vera e scheda mobile.
- Le due schede dello stesso browser sono simulate con gli eventi che una scheda manda all'altra, non con due pagine aperte.
- Suite completa e suite isolata intera: vanno in CI.

## Lezioni

- `characterStorage` si mette in ascolto di `storage` una volta sola: con `isolate: false` un file che simula un'altra scheda deve ricaricare quel modulo (blocco `vi.hoisted` in testa ai file).
- In happy-dom i dadi 3D non si fermano mai. Con `@3d-dice/dice-box` sostituito da uno che non parte, l'app usa il tiro calcolato e lo spedisce.
- Un guasto che lascia un tiro in coda per sempre fa girare l'app a vuoto e finire la memoria del processo: va messo in modo che la coda non riparta.
- Un segreto cercato come cifre sciolte (`/26/`) in tutto quello che il giocatore legge può comparire per caso in un identificativo: la prova sui PF del mostro è diventata rossa così in un giro su cinque. Ora il numero si cerca come valore intero di un campo, e i quattro file sono verdi in otto giri di fila.
- Un guasto non visto non vuol dire per forza prova debole: prima si cerca una seconda protezione nel codice.
