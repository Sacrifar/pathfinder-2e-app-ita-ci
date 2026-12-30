# QA 28, ultimo ricontrollo con login: B1297, B1293, B1263

Commit provato `08ae806c86219f44eb84a4f91f678a4d604bcbb9` (controllato con `git rev-parse`), ramo `claude/ricontrollo3-28-login`. GM su 5181, giocatore su 5182, due account di prova con l'accesso vero, browser integrato. Viewport emulati 1440×900 e 375×812.

Esiti: 3 righe OK, 0 DIF, 0 NP.

## B1297, avviso di ingresso in ritardo: OK

Rete staccata, richiesta di ingresso, uscita dalla schermata, rete riaccesa. Il giocatore entra in 0,15-0,3 s.

| Percorso | Combinazioni | Osservato |
|---|---|---|
| Menu, poi home | 1440 IT, 1440 EN, 375 IT, 375 EN | «Sei entrato nella sessione.» / «You joined the session.» una volta sola. GM: «1 online» |
| `/join`, poi elenco dei personaggi | 1440 IT, 1440 EN, 375 IT, 375 EN | Uguale |
| `/join`, errore dopo 20 s, poi home | 1440 IT | Uguale |

Lasciato scadere, l'avviso dura 8,0 s. La «×» lo chiude subito e non torna cambiando pagina.

Casi in cui l'avviso non deve uscire, e non è uscito:

| Caso | Combinazioni | Giocatore | GM |
|---|---|---|---|
| Ingresso normale da `/join` e dal Menu, anche rientrando dopo «Disconnetti» | 1440 IT | Dentro | Online |
| Rimasto su `/join`, oppure uscito e tornato prima della rete | 1440 IT; rimasto dopo l'errore: 375 IT | Dentro | Online |
| Pagina ricaricata a ingresso fatto | 1440 IT, 375 IT | Dentro | Online |
| Rete persa e tornata a ingresso fatto | 1440 EN | Dentro | Non riletto |
| Dopo un'espulsione, e al rientro normale che segue | 1440 IT | Solo l'avviso di rimozione, poi dentro | 0 giocatori, poi online |
| Codice cambiato dopo l'errore, poi home | 1440 IT da `/join`, 375 IT dal Menu | Fuori | «nessuno online» |

Il GM non ha mai ricevuto l'avviso.

Sulla home a 375 tutti i pulsanti e quello della lingua restano liberi: l'avviso sta 36 px sotto l'ultimo pulsante in IT, 18 in EN. Nessuno scorrimento orizzontale.

## B1293, avviso del dono col Menu: OK

| Caso | 1440 IT | 375 IT | 375 EN |
|---|---|---|---|
| Dono col Menu già aperto | Avviso a destra del Menu (da x 332, Menu largo 320) | Avviso sotto, Menu accorciato da 812 a 748 px | Come 375 IT |
| Dono, poi apertura del Menu | L'avviso si sposta accanto al Menu | Non provato | L'avviso passa sotto e il Menu si accorcia |
| Menu chiuso | Avviso a tutta larghezza in basso | Non provato | Sopra la barra di navigazione, senza coprirla |
| Ingresso e dono insieme, Menu aperto | Due righe nello stesso riquadro | Due righe, Menu a 724 px | Non provato |
| Ingresso e dono insieme, home | Non provato | Pulsanti liberi, 22 px di distanza | Pulsanti liberi, ma a contatto con l'avviso |

- Il testo si legge intero e la «×» sta a destra, 44×44, non coperta da altro. Chiude solo l'avviso: il Menu resta aperto e a 375 torna a 812 px.
- Le due scadenze sono separate: a 375 IT sparisce prima l'ingresso (Menu da 724 a 748 px), poi il dono (812 px).
- Due doni ravvicinati stanno su due righe dello stesso riquadro (1440 IT).
- Le monete vanno al personaggio giusto, ogni dono una volta sola.

## B1263, controllo: OK

| Caso | Combinazioni | Giocatore | GM |
|---|---|---|---|
| Ritorno della rete, nessuna modifica | Tutte quelle di B1297; dopo l'errore: 1440 IT (uscito), 375 IT (rimasto su `/join`) | Dentro | «1 online» |
| Codice cambiato dopo l'errore | 1440 IT, 375 IT da `/join` e dal Menu | Fuori | «nessuno online» |

Nessun disaccordo fra i due in nessuna prova.

## Fuori lista

1. Da valutare, non è un errore. Se il GM rimuove un giocatore già scollegato mentre il suo nuovo ingresso aspetta la rete, al ritorno della rete il giocatore entra lo stesso, con l'avviso, e il GM lo vede online (1440 EN). È coerente con «potrà rientrare solo con il codice», perché il codice era già stato inserito.
2. Estetica, minima. A 375 EN, con ingresso e dono insieme, «Custom Pack» tocca il bordo dell'avviso, senza sovrapporsi: finisce a y 627 e l'avviso comincia a 628.

## Non verificato

- La rete interrotta è simulata nella pagina (richieste bloccate ed evento `offline`), non staccata davvero.
- La «×» è stata premuta da script, dopo aver controllato che nel suo centro non ci fosse altro sopra.
- Le combinazioni segnate «Non provato» nella tabella di B1293.
- In due prove il dono è sembrato arrivare in ritardo. Non avevo registrato l'ora del clic del GM, e la scheda del GM era in secondo piano, dove il browser rallenta gli script. In 18 ripetizioni con l'ora del clic il dono è sempre arrivato entro circa 0,3 s, quindi non è contato come difetto.

## Pulizia

Eliminati il tavolo e i due personaggi «QA28» creati in questo giro. I tre personaggi preesistenti hanno le stesse date di modifica di prima, nessun salvataggio o tiro in coda, i due account sono ancora collegati. Nessun tavolo senza GM creato. Restano dal primo giro due tavoli senza GM e una copia di «Guerriero Goblin» nel bestiario dell'account GM.
