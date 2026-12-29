# QA 28, ricontrollo del blocco 3: login

Commit provato `b10e98d32037d48dd8484a0077f01f0faaaa5012`, ramo `claude/ricontrollo-28-3`. GM su 5181, giocatore su 5182, due account di prova, browser integrato. Viewport emulati 1440×900 e 375×812. Rete staccata solo nella pagina.

Le righe sono provate con l'accesso vero, tranne quella segnata «accesso finto»: lì l'uscita è confermata davvero, e sugli account di prova non si poteva.

Esiti delle righe: 17 OK, 1 DIF, 2 NP. Difetti trovati: 4 (3 medi, 1 basso), alcuni visti in righe per il resto OK.

## Righe

| Riga | Combinazioni | Esito | Osservato |
|---|---|---|---|
| G19, finestra di uscita con un salvataggio in volo, **accesso vero** | 1440 IT, 375 IT | OK | Aperta e annullata, mai confermata, come da incarico: «Annulla», «Esci» e la «×» da 44 px. Tornata la rete il salvataggio si completa |
| G19, uscita confermata con un salvataggio in volo, **accesso finto** | 1440 IT, 375 IT, 1440 EN | OK | Salito di livello (5 → 6) e trattenuta la scrittura. «Esci»: dopo 10,1-10,6 s «Uscita annullata. Il salvataggio nel cloud di QA28 Finto Uno è ancora in corso…» con «Annulla», «Esporta i personaggi» e «Riprova», senza «Esci senza salvare». L'esportazione scarica due file, uno per personaggio, e quello modificato è al livello 6. «Riprova» con la scrittura ancora ferma ridà l'avviso; «Annulla» lascia account e dati intatti. Concluso il salvataggio (livello 6 nel cloud finto), «Riprova» esce in meno di 0,2 s e l'elenco locale è vuoto. Nessun testo tagliato, nessuno scorrimento orizzontale, pulsanti da almeno 44 px |
| Codice inesistente, pagina `/join` | 1440 e 375, IT ed EN | OK | «Non c'è nessuna sessione con questo codice.» / «There is no session with this code.»; durante l'attesa «Ingresso in corso…» e comandi spenti. A 375 il messaggio è fuori schermo: DIF 2 |
| Codice inesistente, Menu | 1440 e 375, IT ed EN | OK | Stesso testo, sotto il campo, sempre visibile |
| Codice inesistente, «Entra come GM» | 1440 e 375 IT | OK | Stesso testo. A 375 fuori schermo: DIF 2 |
| Codice di un tavolo eliminato | Pagina 1440 EN, Menu 375 IT | OK | Stesso testo, non più quello tecnico |
| `/join` a 375 | IT, EN | OK | Pagina larga 375 px, il pulsante per il GM va a capo |
| Cambio di personaggio in linea | Menu 1440 IT, con l'altra scheda del giocatore in EN | OK | «Usa questa scheda in sessione»: aggiornati GM, scheda usata e altra scheda aperta |
| Espulsione, due schede del giocatore | 1440 IT + EN, 375 IT + EN (3 volte) | OK | «Il GM ti ha rimosso dalla sessione.» / «The GM removed you from the session.» in entrambe, per 8 s; spariscono codice e round. In console restano errori: DIF 4 |
| Uscita volontaria, due schede | Pagina 1440 EN, Menu 375 EN, altra scheda IT | OK | Nessun avviso in nessuna delle due |
| Tavolo eliminato, due schede del giocatore | 375 IT + 1440 EN, 375 EN + 1440 IT | OK | «La sessione è stata eliminata: non sei più collegato.» in entrambe, console pulita |
| Eliminazione dal pannello del GM | 375 IT, 1440 IT | OK | «Sessione … eliminata.»; la seconda scheda del GM (1440) dice «La sessione è stata eliminata: non sei più collegato.» Nessuna sessione recente. Con la rete staccata prima della conferma (375): «Eliminazione non completata…» e il pulsante resta «Elimina sessione» |
| Tesoro, dono di 3 mo | GM 1440 e 375 IT; giocatore con due schede aperte | OK | 15 → 18 mo, ancora 18 dopo due ricariche; secondo dono 18 → 21. Registro 3 e poi 6 mo. «×» dell'avviso raggiungibile |
| Vendita, da solo | 1440 e 375 IT | OK | Spada d'Arme e Mazza a metà Prezzo: 5 ma ciascuna, una volta sola, uguale nelle due schede. «Vendi» col margine interno, nessun bersaglio sotto 44 px a 375 |
| Vendita divisa con un compagno | – | NP | In un tavolo con GM l'altro account è il GM, quindi non c'è un compagno. Il tavolo senza GM usato nel primo giro qui è escluso; con due compagni serve un terzo account |
| «Mostra tiri dei giocatori» | GM 1440 IT, giocatore 1440 EN | OK | Spento: al giocatore resta solo l'iniziativa. Riacceso: torna il tiro d'attacco. Uguale con «Mostra tiri» del singolo giocatore. Vedi Fuori lista 1 |
| Codice dopo «Disconnetti» | 1440 EN | OK | Il codice digitato resta nel campo |
| Rete assente durante l'ingresso | Pagina 375 EN e 1440 IT, Menu 375 EN | DIF | Il primo tentativo va come atteso: errore di connessione dopo 20,0-20,6 s, comandi riaccesi, codice conservato. Problemi al secondo tentativo e al ritorno della rete: DIF 1, 2 e 3 |
| Cambio di personaggio senza rete | Menu 375 EN; A → B → A → B e uscita prima del ritorno della rete, 1440 IT; «Usa questo personaggio» 375 EN | OK | Al ritorno della rete tavolo e dispositivo hanno lo stesso personaggio, con id, livello e statistiche giusti. Uscendo prima, il Menu offre «Collegati a sessione» e il GM vede il giocatore non in linea |
| Composizione Prolungata (vecchia voce 12), sessione recente dopo un tavolo senza GM (voce 11), falso avviso alla creazione senza GM (voce 2) | – | NP | Le ultime due richiedono un tavolo senza GM, escluso. La prima non è nell'elenco del blocco e non è stata provata |

Verificate anche due voci del primo giro: l'elenco dei personaggi già aperto in un'altra scheda aggiorna il livello da solo (9 → 10), e uscendo da un'altra scheda la testata non tiene più il codice vecchio.

## DIF

### 1. Senza rete, dal secondo tentativo d'ingresso torna il messaggio tecnico (media)

- **Passi**: rete staccata, codice valido, «Entra nella sessione»; dopo l'errore premi di nuovo, sempre senza rete. Uguale da Menu → «Collegati a sessione».
- **Atteso**: «Errore di connessione alla sessione», come al primo tentativo.
- **Osservato**: dopo 0,1-0,2 s «Session operation failed. Check connection, authentication and Firestore rules; pending rolls will retry.» (in italiano la stessa chiave dice «Operazione fallita. Verifica connessione, accesso e regole Firestore…»). Due volte su due dalla pagina e due su due dal Menu, a 375 EN.
- **Punto probabile**: `sessionErrorKey` in `src/services/sessionFeedback.ts:3` riconosce solo `timeout`. Quando Firestore sa già di essere fuori linea rifiuta subito con «Failed to get document from server…».

### 2. A 375 l'errore d'ingresso resta fuori dallo schermo (media)

- **Passi**: `/join` a 375, codice inesistente oppure rete staccata, «Entra nella sessione». Uguale in Pannello GM → «Entra come GM».
- **Osservato**: il messaggio sta in fondo alla scheda. Col pulsante a metà schermo cade a 745 px, sotto la barra fissa; nel pannello del GM a 905 px su 812. Chi preme vede solo il pulsante riaccendersi, anche dopo 20 s di attesa. Dal Menu invece si legge.
- **Punto probabile**: `src/pages/GMSessionPage.tsx`, `<p role="alert">` dopo la scheda; `src/components/desktop/GMSessionManager.tsx:547`.

### 3. Dopo un ingresso scaduto il GM vede in linea un giocatore che non è al tavolo (media)

- **Passi**: il giocatore è già stato al tavolo e si è disconnesso: il GM legge «nessuno online». Rete staccata, «Entra nella sessione», attendi l'errore dei 20 s, riaccendi la rete senza riprovare.
- **Osservato**: il giocatore resta fuori dal tavolo, ma il GM legge «Giocatori 1 (1 online)» e la riga è ancora così dopo 15 s. Due volte su due.
- **Nota**: `docs/report/difetti-qa28-c-codex.md` dichiara come limite che la registrazione può completarsi dopo la scadenza. Non dice che il giocatore risulta in linea.
- **Punto probabile**: `joinSession` in `src/services/gmSession.ts:404`: la scrittura del membro resta in coda dopo la scadenza e nessuno la corregge.

### 4. Errori di permesso in console dopo l'espulsione (bassa)

- **Passi**: giocatore con due schede aperte, il GM lo rimuove. Tre volte su tre, a 1440 e a 375.
- **Osservato**: «Session initiative unavailable», «Session members unavailable for ally offers», «Session listener error», tutti con «Missing or insufficient permissions.». In `/join` il banner rosso tecnico è comparso per circa 50 ms prima dell'avviso giusto (due volte su tre). Con l'eliminazione del tavolo la console resta pulita.
- **Punto probabile**: B1173. `isRemovalFailure` in `src/services/gmSession.ts:1552` risponde `false` se la lettura del membro arriva dalla copia locale (righe 1564-1565).

## Fuori lista

1. Con «Mostra tiri dei giocatori» spento i tiri spariscono anche dal registro del GM, non solo dai giocatori. Il codice lo fa di proposito (`visibleRolls`), ma l'etichetta non lo dice: da confermare.
2. Dopo l'espulsione, rientrando con un altro personaggio la riga dell'iniziativa riprende il 27 tirato da quello di prima.
3. Tesoro, a 1440 e a 375: il testo e le etichette toccano il bordo dei riquadri «Monete», «Destinatari» e «Oggetto».
4. Vendita a 375: «Nessun oggetto con un Prezzo da vendere» è tagliato nella tendina.
5. Menu a 1440: il segnaposto «Codice sessione (8 caratteri)» è tagliato.
6. Finestra di uscita, tutte le combinazioni: nei 10 s di attesa dopo «Esci» i pulsanti si spengono, ma nessun testo dice che l'app sta aspettando il salvataggio.
7. Finestra di uscita a 375: i pulsanti sono in alto e, quando compare l'avviso, passano in fondo allo schermo. Alla prima apertura dal Menu la finestra parte 68 px più in basso, alla seconda dal bordo (due giri su due).
8. Finestra di uscita: il testo dell'avviso tocca le linee sopra e sotto.

## Non verificato

- G19 con Firebase vero: l'uscita confermata è provata solo con l'accesso finto. Per tenere la scrittura in volo `scripts/qa/sessione-finta.mjs` è stato esteso in memoria, senza toccare il repo: l'involucro di serie sostituisce proprio l'uscita e il salvataggio, qui lasciati veri, e al loro posto sono finte le chiamate a Firebase (accesso, scritture, letture). Le raccolte del GM restano finte.
- G19, caso del salvataggio in coda da una seconda scheda, con «Esci senza salvare».
- Vendita divisa, tavoli senza GM, Composizione Prolungata.
- Rete interrotta davvero: è simulata nella pagina (richieste bloccate ed evento `offline`).
- Gli errori senza rete non sono stati provati in tutte le combinazioni: il secondo tentativo solo a 375 EN.

## Pulizia

Eliminati i tre tavoli creati in questo giro e i due personaggi «QA28». I personaggi preesistenti hanno le stesse date di modifica di prima. Nessun salvataggio in coda, i due account sono ancora collegati. Nessun tavolo senza GM creato.

Restano dal primo giro due tavoli senza GM e una copia di «Guerriero Goblin» nel bestiario dell'account GM.
