# QA fisso prima del deploy, blocco C (QF-35…40)

Commit provato `875614c5c4dc38b432d4392dc3cd58fcef813b8c` (controllato con `git rev-parse HEAD`), ramo `claude/qa-fisso-28-c`. Accesso vero con due account, dall'app locale: GM su 5181 a 1440×900 in italiano, giocatore su 5182 a 375×812 in inglese. Browser integrato, viewport emulati. Ricette: [QA-FISSO.md](../QA-FISSO.md).

**Esito: 6 OK, 0 KO, 0 NP, 0 ricette errate.** Un rilievo cosmetico fuori lista.

| Riga | Esito | Osservato |
|---|---|---|
| QF-35 | OK | G5 importato con «Import from file», id nuovo. Il giocatore legge «Connected as» e «QF Guerriero»; il GM «Giocatori 1 (1 online)» con QF Guerriero, CA 22. La scheda si apre con i numeri di G5 |
| QF-36 | OK | Stesso ordine sui due schermi: QF Guerriero 20, goblin 10. Il GM legge «Guerriero Goblin», il giocatore «Goblin Warrior». Sul tracker del GM PF 6/6 e CA 16 |
| QF-37 | OK | QF Guerriero round 1 → goblin round 1 → QF Guerriero round 2; «Turno precedente» → goblin round 1. Il giocatore ha visto ogni passo senza ricaricare |
| QF-38 | OK | «Spaventato 1» / «Frightened 1» compare e sparisce nei due tracker. Con la condizione la scheda resta a CA 22, +13/+11/+10, Percezione +10, Longsword +13/+8/+3 |
| QF-39 | OK | Giocatore: «Attack: Longsword», dado 10, +13, totale 23. Registro del GM: «QF Guerriero · Attacco: Spada d'Arme», `1d20+13 [10]`, 23 |
| QF-40 | OK | Dopo la ricarica dei due schermi: stesso ordine, turno del goblin, round 1, PF 6/6, stesso tiro nel registro. Chiusa la sessione, il giocatore legge senza ricaricare «The GM closed the session. You can leave; if the GM reopens it you will see it running again.». Il nuovo attacco (5 + 13 = 18) avvisa «The GM closed the session: this roll stays on this device and was not sent to the table.». Il personaggio salvato è identico a prima |

Nessun errore in console sui due schermi. A 375 nessuno scorrimento orizzontale nelle schermate misurate (`/join` e scheda).

## Note sulle righe

- QF-36: la creatura c'era già nel bestiario del GM, quindi «Copia nel mio bestiario» non è stato provato.
- QF-40, in più: rientrato il GM, l'avviso di chiusura sparisce dalla scheda del giocatore e nel registro non ci sono i due tiri fatti a sessione chiusa.

## Fuori lista

1. **Cosmetico:** nel riquadro «Initiative» della scheda del giocatore il testo della condizione tocca i bordi della pillola («Frightened 1»): spazio laterale 0, visto a 375 EN e a 1440 EN. `.sheet-initiative li` (`src/styles/sheet-initiative.css:146`, `padding: 4px 0`) vince su `.gm-condition-chip` (`src/styles/gm-session.css:342`), perché anche la pillola è un `li`. Sul tracker del GM lo spazio c'è. Non trovato in BUG-REGISTRO; se sia preesistente non è stato verificato su una versione precedente.

Controllato e non contato come difetto: tre attacchi di fila hanno dato 9 sul d20. In altri otto tiri i totali sono stati 30, 16, 17, 31, 25, 24, 20 e 31, quindi il risultato non è bloccato.

## Pulizia

- Eliminati la sessione (rilettura dal server: non esiste più) e il personaggio «QF Guerriero». Nessuna copia di creatura creata.
- I tre personaggi che c'erano già hanno le stesse date di modifica. I due accessi sono ancora validi, lingua di nuovo italiana.
- Server su 5181 e 5182 fermati.
- Restano dal primo giro con login, non toccati: due tavoli senza GM e la copia di «Guerriero Goblin» nel bestiario del GM, usata qui per QF-36.
