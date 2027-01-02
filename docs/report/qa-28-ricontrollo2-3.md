# QA 28, secondo ricontrollo del blocco 3: login

Commit provato `d5d1830b73e614ee21e0a06dbcfcdcd4692041ae`, ramo `claude/ricontrollo2-28-3`. GM su 5181, giocatore su 5182, due account di prova con l'accesso vero, browser integrato. Viewport emulati 1440×900 e 375×812.

Esiti: 6 righe OK, 0 DIF, 1 NP (B1270, prevista dal brief).

## Righe

| Riga | Combinazioni | Esito | Osservato |
|---|---|---|---|
| B1263, ingresso scaduto e ritorno della rete | 1440 IT, 375 IT | OK | Errore dopo 20,1-20,2 s. Riaccesa la rete senza toccare altro, il giocatore entra (in 0,5 s a 1440, dove è stato misurato) e il GM passa da «nessuno online» a «1 online» |
| B1263, scelta cambiata | Codice: 1440 IT, 375 IT. Personaggio: 1440 IT | OK | Il vecchio tentativo non fa entrare: giocatore fuori e GM «nessuno online», ancora così dopo 15-20 s. Durante i 20 s codice e personaggio sono bloccati, quindi il cambio è stato fatto dopo l'errore, a rete ancora staccata |
| B1264, espulsione con due schede aperte | 1440 (una scheda IT, una EN), 375 EN | OK | In tutte e due le schede solo «Il GM ti ha rimosso dalla sessione.» / «The GM removed you from the session.», per 8 s. Nessun testo rosso, nemmeno per un istante, e nessun errore di permesso in console. Uguale con un attacco lanciato al momento della rimozione (1440) e con scritture di presenza inviate dopo la rimozione, quindi rifiutate (375 EN) |
| B1265, iniziativa dopo l'espulsione | 1440 IT, 375 IT | OK | Tirato 19 (1440) e 25 (375). Espulso e rientrato con un altro personaggio: 0 per GM e giocatore, prima e dopo «Pulisci tiri». Disconnessione semplice, provata a 1440: resta 19; un 26 resta anche dopo la pulizia e il rientro |
| B1261, secondo tentativo senza rete | 1440 IT, 375 EN, `/join` e Menu | OK | «Errore di connessione alla sessione» / «Session connection error» a ogni tentativo, mai il testo sulle regole Firestore. Uguale quando l'app sa già di essere fuori linea e risponde in 0,15 s (`/join`, 375 EN) |
| B1262, avviso accanto al pulsante | 375 IT, 375 EN: `/join`, «Entra come GM» nella pagina e nel pannello GM | OK | Avviso subito sotto il pulsante premuto e sopra la barra fissa. Caso peggiore, pulsante a filo della barra e clic vero: la pagina scorre da sola e l'avviso finisce a 728 px, con la barra a 740 (pagina) o 751 (pannello) |
| B1269, avviso del dono | 1440 IT, 375 IT | OK | Dono di 3 mo, poi «Usa questa scheda in sessione» dopo 1-2,8 s: l'avviso resta 8,0 s dall'arrivo e poi sparisce. Le monete vanno al personaggio giusto, una volta sola. Lasciando il tavolo per entrare in un altro sparisce subito |
| B1270 | – | NP | Non si ottiene dai comandi dell'app; coperta da `gmSessionDeleted.test.ts` |

In tutte le finestre provate a 375 nessuno scorrimento orizzontale.

## Attorno

Tutte a 1440 IT, tutte coerenti fra giocatore e GM.

- **Uscita dalla scheda durante l'attesa**: ingresso dal Menu senza rete, «Torna alla home» dopo 3 s, rete riaccesa. Il giocatore entra mentre è nella home, compare l'etichetta «Sessione remota» in basso a destra e il GM lo vede online.
- **Uscita e ingresso in un altro tavolo**: con il primo ingresso ancora in attesa, da `/join` si sceglie un altro tavolo e un altro personaggio. Al ritorno della rete il giocatore entra solo nel secondo; nel primo il GM legge «nessuno online».
- **Giocatore espulso che riprova senza rete e poi cambia codice**: per il GM restano 0 giocatori. Nel database rimane la ricevuta senza personaggio, limite già dichiarato in [difetti-qa28-d-codex.md](difetti-qa28-d-codex.md). Rientrando dopo funziona.
- **Pagina ricaricata durante l'attesa**: il giocatore è fuori e il GM legge «nessuno online».
- **Tavolo eliminato con il giocatore dentro**: «La sessione è stata eliminata: non sei più collegato.», console pulita.

## DIF

Nessuno.

## Fuori lista

Le prime due c'erano già prima di queste correzioni.

1. Bassa. Con il Menu aperto l'avviso del dono resta dietro: a 375 è coperto del tutto, a 1440 se ne perde la prima parte. «Usa questa scheda in sessione» sta proprio nel Menu, quindi l'avviso si legge solo chiudendolo entro gli 8 s. Menu a `zIndex` 10000 (`MainMenu.tsx`), avviso a 9999 (`SessionQueue.tsx`).
2. Bassa. A 1440 la «×» dell'avviso del dono va a capo, a sinistra sotto il testo. Nell'avviso di espulsione è invece a destra sulla stessa riga.
3. Da valutare, non è un errore. Chi lascia la scheda durante l'attesa entra al tavolo in ritardo senza alcun messaggio: a 1440 lo dice solo l'etichetta in basso. A 375 non è stato provato.

## Non verificato

- La rete interrotta è simulata nella pagina (richieste bloccate ed evento `offline`), non staccata davvero.
- **Tiro che parte durante l'espulsione**: l'attacco a 1440 è terminato quando il giocatore era già fuori, quindi forse non è mai stato inviato. Il rifiuto certo è stato ottenuto a 375 EN ripetendo il battito di presenza dell'app, non un tiro, con l'ascolto della pagina sospeso per qualche secondo.
- In una prova con l'ascolto bloccato per tutto il tempo il tiro è rimasto in coda, è uscito l'avviso generico «Non sei più collegato alla sessione.» e il tiro è arrivato al GM al rientro. L'avviso generico dipende dal blocco, che impedisce anche di chiedere al server se il tavolo esiste: non è contato come difetto.
- «Conferma di uscita»: provata come uscita dalla scheda. La finestra «Esci» dell'account non è stata aperta, come da divieto.

## Pulizia

Eliminati i due tavoli e i due personaggi «QA28» creati in questo giro. I tre personaggi preesistenti hanno le stesse date di modifica di prima, nessun salvataggio o tiro in coda, i due account sono ancora collegati. Nessun tavolo senza GM creato.

Nel worktree c'erano già `.claude/launch.json` modificato e due report non salvati, che il coordinatore aveva chiesto di tenere: lasciati come sono, fuori dal commit.

Dal primo giro restano due tavoli senza GM e una copia di «Guerriero Goblin» nel bestiario dell'account GM.
