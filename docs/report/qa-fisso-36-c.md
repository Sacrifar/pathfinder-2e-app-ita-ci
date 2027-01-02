# QA fisso prima del deploy (giro 36), blocco C: QF-35…40 e nome al tavolo

Versione provata `1b46b8f6344f40d083f175e3a94ea0a0434b5ced`, ramo `claude/qa-fisso-36-c` (nessuna differenza in `src`). Accesso vero con due account, dall'app locale e con Firestore vero: GM su 5181 a 1440×900 in italiano, giocatore su 5182 a 375×812 in inglese. Browser integrato, viewport emulati. Ricette: [QA-FISSO.md](../QA-FISSO.md).

**Esito: QF 6 OK, 0 KO, 0 NP, 0 ricette errate. Nome al tavolo: OK. Nessun rilievo che blocchi il deploy.**

| Riga | Esito | Osservato |
|---|---|---|
| QF-35 | OK | G5 importato con «Import from file», id nuovo. Il giocatore legge «Connected as» e «QF Guerriero»; il GM «Giocatori 1 (1 online)» con QF Guerriero, CA 22 |
| QF-36 | OK | Stesso ordine sui due schermi: QF Guerriero 20, goblin 10. Il GM legge «Guerriero Goblin», il giocatore «Goblin Warrior». Sul tracker del GM PF 6/6 e CA 16 |
| QF-37 | OK | QF Guerriero round 1 → goblin round 1 → QF Guerriero round 2; «Turno precedente» → goblin round 1. Il giocatore ha visto gli stessi passi senza ricaricare |
| QF-38 | OK | «Spaventato 1» / «Frightened 1» compare e sparisce nei due tracker. Con la condizione la scheda non cambia: CA 22, +13/+11/+10, Percezione +10, Longsword +13/+8/+3 |
| QF-39 | OK | Due tiri di Longsword: 23 (`1d20+13 [10]`) e 18 (`1d20+13 [5]`). Il registro del GM mostra gli stessi dadi e totali come «QF Guerriero · Attacco: Spada d'Arme» |
| QF-40 | OK | Dopo la ricarica: stesso ordine, turno del goblin, round 1, PF 6/6, stessi tiri. A tavolo chiuso il giocatore legge senza ricaricare «The GM closed the session. You can leave; if the GM reopens it you will see it running again.»; il nuovo tiro avvisa «The GM closed the session: this roll stays on this device and was not sent to the table.» e sul server i tiri restano quelli di prima. Il personaggio salvato è identico |

## Nome al tavolo (unione 36)

| Prova | Esito | Osservato |
|---|---|---|
| Nome all'ingresso | OK | Il GM vede «QF Guerriero» in evidenza, il nome dell'account solo come dettaglio accanto |
| Nome cambiato durante la sessione | OK | Da «QF Guerriero» a «QF Nome Nuovo» dalla scheda del giocatore (a 1440, unica misura con il comando): elenco dei giocatori, tracker e «Passa al successivo» del GM sono già aggiornati alla prima lettura, pochi secondi dopo, senza ricaricare |
| Tiro dopo il cambio | OK | Il tiro nuovo (30) è firmato «QF Nome Nuovo»; i due vecchi restano «QF Guerriero» |
| Ricarica di entrambi | OK | Il nome nuovo resta nell'elenco e nel tracker del GM e nella pagina del giocatore |
| E-mail dell'account | OK | Nessun indirizzo nei dati del membro riletti dal server, né nel testo della pagina del GM |

Nessun errore in console. Nessuno scorrimento orizzontale a 375 nelle schermate misurate (pagina della sessione e scheda).

## Non bloccanti

- **Basso:** sul telefono non ho trovato un comando per cambiare il nome del personaggio. Nel codice esiste solo nella barra della scheda desktop (`TopBar.tsx`). Non so se sia voluto.
- **Basso, di aspetto:** il dado fermo vicino al bordo si vede di lato e mette in evidenza una faccia che non è quella tirata: il 2 è più leggibile del 18 che ha dato 31. Totale e registro sono giusti. Visto una volta a 375.

## Note

- **QF-36:** la creatura c'era già nel bestiario del GM, quindi «Copia nel mio bestiario» non è stato provato.
- **QF-39:** il tiro parte verso il tavolo quando il dado si ferma. Con la scheda del browser in secondo piano l'animazione rallenta e il GM lo riceve più tardi. Per questo alla prima lettura il registro era vuoto: non è un errore, i tiri sono arrivati tutti.
- **Non provati:** due giocatori con lo stesso nome (numerazione «#1», «#2») e un personaggio senza nome. Con due soli accessi c'è un solo giocatore al tavolo.

## Pulizia

- Eliminati il tavolo (rilettura dal server: non esiste più) e il personaggio di prova. Nessun tavolo senza GM creato, nessuna copia di creatura.
- Personaggi prima e dopo: 0 nell'account GM, 3 in quello del giocatore. I tre hanno lo stesso contenuto e le stesse date, in locale e nel cloud; nessuno è stato aperto.
- I due accessi sono ancora validi, lingua italiana. Server fermati; il profilo del browser con gli accessi è rimasto.
- Restano dai giri precedenti, non toccati: i tavoli senza GM e la copia di «Guerriero Goblin» nel bestiario del GM.
