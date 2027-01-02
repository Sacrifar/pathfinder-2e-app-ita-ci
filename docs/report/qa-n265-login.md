# QA n265 con login (GM 5181, giocatore 5182)

Punta `19f08b2a3`, browser del pannello, due account. Viewport emulati 1440×900 e 375×812. Comandi dell'app premuti via DOM, stato letto da scheda e salvataggio.

Deviazione: le righe di avviso/offerta delle tattiche dicono «GM invia», ma il GM non ha il tasto e non riceve l'avviso: si provano in una sessione senza GM con i due account come giocatori.

## Righe

Sigle: S = fix-qa-n264-sessione, T = fix-turni-fuori-sessione, U = feat-tattiche-uso, R = feat-tattiche-reazione.

| n. | Fonte | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
|---|---|---|---|---|---|---|---|---|
| 1 | S 1: senza GM, «Svuota iniziativa» sotto la tabella, conferma e «Annulla» | OK | OK | OK | OK | 1440 / 375 | OK | `/gm/session`; tasti 44 px anche a 1440 |
| 2 | S 2: senza GM, scheda desktop: round a 1, Benedire via, Eroismo resta | OK | OK | — | — | 1440 | OK | turni passati dal secondo giocatore, con la scheda aperta |
| 3 | S 3: come 2 dal telefono, comandi ≥ 44 px | — | — | OK | OK | 375 | OK | comandi 48-50 px |
| 4 | S 4: senza GM, Incantesimo Vampirico: PF temporanei a 0 | OK | OK | OK | OK | 1440 / 375 | OK | danno 10 → 5 PF temporanei; un turno; «Svuota iniziativa» → 0 |
| 5 | S 5: con GM il giocatore non vede il comando; «Sì, svuota» e «svuota tiri» ≥ 44 px | OK | OK | OK | OK | 1440 / 375 | OK | GM a 375 IT: «Sì, svuota» 79×44, «Pulisci tiri» 294×44, «Sì, pulisci» 77×44, «Annulla» 65×44; in EN «Yes, clear» 78×44, «Cancel» 60×44, «Clear rolls» 294×44 |
| 6 | S: senza login, modale Necromante di H-necromante-L5 | OK | OK | OK | OK | 1440 / 375 | OK | livello 5, linguette «Incantesimi sepolcrali» e «Schiavi»; provato a sessione collegata |
| 7 | T no-sess 1: tre tasti IT/EN, ≥ 44 px a 375, niente scorrimento | OK | OK | OK | OK | 1440 / 375 | OK | 1440: alti 32 px; 375: 44 px, nessuno scorrimento orizzontale |
| 8 | T no-sess 2: Spaventato 2 → 1 → via → «Niente da aggiornare» | OK | OK | OK | OK | 1440 / 375 | OK | |
| 9 | T no-sess 3: Inno Coraggioso cade al secondo inizio turno | OK | OK | OK | OK | 1440 / 375 | OK | |
| 10 | T no-sess 4: «Fine incontro» con conferma e «Annulla» | OK | OK | OK | OK | 1440 / 375 | OK | |
| 11 | T no-sess 5: «Fine turno» toglie Spaventato 1 al compagno | OK | OK | OK | OK | 1440 / 375 | OK | famiglio; a 375 condizione messa a 1440, «Fine turno» premuto a 375 |
| 12 | T sess 1: GM senza iniziativa: tre tasti presenti | OK | OK | OK | OK | 1440 / 375 | OK | 1440: alti 32 px; 375: 44 px, nessuno scorrimento |
| 13 | T sess 2: «Fine turno» Spaventato 2 → 1 | OK | OK | OK | OK | 1440 / 375 | OK | |
| 14 | T sess 3-4: turno al PG: tasti spariscono, Spaventato 1 | OK | OK | OK | OK | 1440 / 375 | OK | PG con dado fisico 20, combattente a 1; nel turno del PG: tasti assenti, Spaventato 1 |
| 15 | T sess 5: turno al combattente: Spaventato via | OK | OK | OK | OK | 1440 / 375 | OK | letto passo per passo dopo ogni «Passa al successivo» |
| 16 | T sess 6: «Svuota iniziativa»: tasti tornano | OK | OK | OK | OK | 1440 / 375 | OK | |
| 17 | T sess 7: altro PG e scheda aperta dal GM: tasti presenti | OK | OK | OK | OK | 1440 / 375 | OK | tasti assenti solo sul PG collegato; l'app non fa aprire al GM la scheda di un giocatore: provato con una scheda dell'account GM |
| 18 | U 6: offerta Addestramento Alpinistico, scalata 6 m, cade dopo due inizi turno | OK | OK | OK | OK | 1440 / 375 | OK | «(tattica)», scalata 6 m a chi offre e a chi accetta; scadenza provata solo a 1440 IT: cade al secondo inizio turno del comandante, anche all'alleato; a 1440 EN verificata solo la visualizzazione (20 ft sulle due schede), offerta e accettazione non ripetute |
| 19 | U 7: Più Grandi Sono con 3 aiutanti: spunta +3 sul tiro, totale invariato | OK | OK | OK | OK | 1440 / 375 | OK | Atletica resta +4; vedi Fuori lista 2 |
| 20 | R 1: «Avvisa gli alleati», avviso, «Cosa puoi fare», «Ho capito» | OK | OK | OK | OK | 1440 / 375 | OK | chi invia vede «Alleati avvisati: Colpire Forte!»; vedi Fuori lista 1 |
| 21 | R 2: due pressioni, un solo avviso | OK | OK | OK | OK | 1440 / 375 | OK | |
| 22 | R 3: ricarica dopo chiusura: non ricompare | OK | OK | OK | OK | 1440 / 375 | OK | |
| 23 | R 4: tattica a uso limitato: «Usata», tasto disattivato | OK | OK | OK | OK | 1440 / 375 | OK | «Di nuovo disponibile» riattiva il tasto |
| 24 | R 5: fuori sessione e GM: niente tasto | OK | OK | OK | OK | 1440 / 375 | OK | fuori sessione niente «Avvisa» nei 4 casi; GM: nessun tasto né avviso, visto a 375 IT e 1440 IT |
| 25 | R 6: avviso dentro lo schermo, tasti ≥ 44 px | OK | OK | OK | OK | 1440 / 375 | OK | 375: da x 8 a 367, tasti 44 px, nessuno scorrimento |
| 26 | R extra: il turno passa e l'avviso aperto sparisce | OK | OK | OK | OK | 1440 / 375 | OK | inviato a turno in corso; senza turno in corso resta fino a «Ho capito» (righe 20-22) |
| 27 | R extra: Ombre offerta a «Maestro», spunte sul tiro di Furtività | OK | OK | OK | OK | 1440 / 375 | OK | alleato non addestrato, livello 5: +3 circostanza e +5 competenza, facoltative; Furtività resta +2 |

## KO

Nessuno (27 righe su 27 OK).

## Fuori lista

1. **Bassa.** Testo dell'avviso di tattica: con un nome che finisce in «!» si legge «segnala Colpire Forte!.» (EN «signals Strike Hard!.»). Passi: il Comandante preme «Avvisa gli alleati» su Colpire Forte!, l'alleato legge l'avviso. Atteso: niente punto dopo il «!». Il test `src/components/desktop/TacticsPanel.signal.dom.test.tsx:141` fissa oggi il «!.».
2. **Bassa.** La spunta facoltativa sul tiro si chiama «Più Sono Grandi», la tattica «Più Grandi Sono». Passi: offrire «The Bigger They Are» con 3 aiutanti e guardare le spunte di Atletica dell'alleato. Atteso: stesso nome. La spunta prende il nome del talento omonimo (`src/data/i18n/feats.it.json:3547`), la tattica da `src/data/allyBuffCatalog.ts:435`.

## Note di metodo

- All'avvio Vite serviva moduli vecchi dopo l'allineamento (`/sheet` in errore su `bloodlineSkills.ts`): sparito riavviando i due server. Non è un difetto dell'app.
- Il login del giro n264 non era rimasto: rifatto dall'utente.
- La colonna «Larghezza effettiva» riporta il viewport emulato.

## Fixture create

- Account giocatore (5182): «QA n265 Turni» (`qa0n265tur`), «QA n265 Guerriero» (`qa0n265gue`), «QA n265 Necromante» (`qa0n265nec`), «QA n265 Comandante» (`qa0n265com`).
- Account GM (5181): «QA n265 Alleato» (`qa0n265all`).
- Sessioni (codici tolti dal report): D (senza GM, lasciata al round 4 a turno in corso, con offerte di prova attive), E (con GM, iniziativa svuotata). Entrambe lasciate aperte.
- I personaggi «QA n264 …» non sono stati toccati.
