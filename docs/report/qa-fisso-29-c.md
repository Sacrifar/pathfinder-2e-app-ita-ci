# QA fisso prima del deploy, blocco C (QF-35…40) e nuovo salvataggio cloud

Commit provato `2d0e31f5f88706bb60d7cfd16cf9c3defe1d297f` (controllato con `git rev-parse HEAD`), ramo `claude/qa-fisso-29-c`. Accesso vero con due account, dall'app locale e con Firestore vero: GM su 5181 a 1440×900 in italiano, giocatore su 5182 a 375×812 in inglese. Browser integrato, viewport emulati. Ricette: [QA-FISSO.md](../QA-FISSO.md).

**Esito: QF 6 OK, 0 KO, 0 NP, 0 ricette errate. Salvataggio cloud: 4 prove su 4 OK. Nessun rilievo che blocchi il deploy.** Un rilievo rarissimo fra i non bloccanti.

| Riga | Esito | Osservato |
|---|---|---|
| QF-35 | OK | G5 importato con «Importa da file», id nuovo. Il giocatore legge «Connected as» e «QF Guerriero»; il GM «Giocatori 1 (1 online)» con QF Guerriero, CA 22 |
| QF-36 | OK | Stesso ordine sui due schermi: QF Guerriero 20, goblin 10. Il GM legge «Guerriero Goblin», il giocatore «Goblin Warrior». Sul tracker del GM PF 6/6 e CA 16 |
| QF-37 | OK | QF Guerriero round 1 → goblin round 1 → QF Guerriero round 2; «Turno precedente» → goblin round 1. Il giocatore ha visto gli stessi passi senza ricaricare |
| QF-38 | OK | «Spaventato 1» / «Frightened 1» compare e sparisce nei due tracker. Con la condizione la scheda non cambia: CA 22, +13/+11/+10, Percezione +10, Longsword +13/+8/+3 |
| QF-39 | OK | Giocatore: «Attack: Longsword», 8 + 13 = 21. Registro del GM: «QF Guerriero · Attacco: Spada d'Arme», `1d20+13 [8]`, 21 |
| QF-40 | OK | Dopo la ricarica: stesso ordine, turno del goblin, round 1, PF 6/6, stesso tiro nel registro. A sessione chiusa il giocatore legge senza ricaricare «The GM closed the session. You can leave; if the GM reopens it you will see it running again.» e il nuovo tiro (18) avvisa «The GM closed the session: this roll stays on this device and was not sent to the table.». Il personaggio salvato è identico a prima |

## Nuovo salvataggio cloud

Personaggio nuovo «QF Nuvola», a 1440 in italiano; l'avviso fra due dispositivi visto anche a 375. Ogni esito è riletto dal server.

| Prova | Esito | Osservato |
|---|---|---|
| Una modifica arriva sul server e resta | OK | Monete 15 → 21 e una nota: sul server entro 4 s, uguali dopo la ricarica |
| Campi diversi | OK | **Due finestre** insieme, monete in una e nota nell'altra: restano entrambe, senza avvisi. **Due dispositivi**, il secondo rimasto indietro e senza rete: al ritorno della rete restano le 100 mo del primo e la nota del secondo, senza avvisi |
| Stesso campo | OK | **Due dispositivi** (120 mo e poi 140 mo): resta il 140, la nota si unisce e compare «Due dispositivi hanno modificato QF Nuvola. Dove non è stato possibile unire le modifiche, è rimasta la versione più recente. Controlla il risultato.» con «Scarica l'altra copia». Il file contiene la copia scartata, con 120 mo. **Due finestre** a 200 ms: resta la prima e la seconda legge «Un'altra finestra ha modificato gli stessi dati di QF Nuvola. È rimasta la copia già salvata. […]», senza pulsante di scarico, come previsto dal codice |
| Eliminazione | OK | Non torna dopo la ricarica. Non torna neppure rimettendo la copia vecchia nell'archivio locale, come un dispositivo rimasto indietro: all'avvio viene tolta |

Nessuna scrittura rifiutata dalle regole di Firestore. In console solo l'errore atteso «Connection failed» a rete spenta e quello del rilievo qui sotto. A 375 nessuno scorrimento orizzontale nelle schermate misurate; i pulsanti dell'avviso sono abbastanza grandi.

**Limite: i due dispositivi sono emulati.** Con un solo browser connesso a questo account ho rimesso nell'archivio locale lo stato vecchio, con la rete spenta solo in quella pagina, e ho fatto la modifica dalla schermata. Firestore, la sincronizzazione e, per lo stesso campo e per l'eliminazione, l'avvio dell'app sono quelli veri. Due browser reali insieme non sono stati provati. Il clic su «Scarica l'altra copia» è stato intercettato per leggere il file senza scaricarlo.

## Non bloccanti

- **Basso, rarissimo:** due finestre che cambiano lo stesso campo nello stesso millisecondo. Una modifica (70 mo) si perde senza avviso, resta l'altra (60) e in console compare «Cloud copies diverge at the same timestamp». Visto una volta, non ripetuto: serve uno script, a mano non capita. Il salvataggio dopo la modifica successiva è tornato regolare.

## Note

- **Accessi:** all'inizio il profilo del browser integrato era vuoto, ricreato il 29/12 alle 06:41 per una causa non trovata. L'utente ha rifatto i due accessi. Personaggi del giocatore e bestiario del GM sono tornati dal cloud.
- **QF-36:** la creatura c'era già nel bestiario del GM, quindi «Copia nel mio bestiario» non è stato provato.

## Pulizia

- Eliminati il tavolo (rilettura dal server: non esiste più), «QF Guerriero» e «QF Nuvola». Nessun tavolo senza GM creato, nessuna copia di creatura.
- Personaggi prima e dopo: 0 nell'account GM, 3 in quello del giocatore. I tre hanno lo stesso contenuto e le stesse date, in locale e nel cloud; nessuno è stato aperto né segnalato in conflitto.
- I due accessi sono ancora validi, lingua italiana. Server su 5181 e 5182 fermati.
- Restano dai giri precedenti, non toccati: due tavoli senza GM e la copia di «Guerriero Goblin» nel bestiario del GM.
