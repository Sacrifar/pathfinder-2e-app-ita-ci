# Prove automatiche: doni della sessione, vendita divisa, rune delle armi

## Esito

Fatto. Ramo `claude/test-zone-1b`: la correzione della vendita divisa (`claude/codex-z1`) più le prove di `claude/test-zone-1`, con i sette rilievi della revisione chiusi. Nessun push, nessun file dell'app cambiato da queste prove.

I tre difetti del primo giro e il quarto, trovato col server finto più fedele, sono corretti nel ramo ([vendita-divisa-codex.md](vendita-divisa-codex.md)). Difetti aperti: nessuno.

| Zona | File | Prove |
|---|---|---|
| Doni della sessione | `SessionQueue.doni.dom.test.tsx` | 11 |
| Vendita divisa | `GearSellSection.divisa.dom.test.tsx` | 35 |
| Vendita con la rete che va e viene, e di oggetti in uso | `GearSellSection.rete.dom.test.tsx` | 18 |
| Due schede del browser e sessione cambiata (di Codex) | `GearSellSection.schede.dom.test.tsx` | 13 |
| Rune, campi manuali, togliere rune e armi | `WeaponOptionsModal.rune.dom.test.tsx` | 29 |
| Il Firestore finto | `firestoreFintoTestUtils.test.ts` | 27 |
| Limite di 20 secondi sulle monete del Tesoro del GM | `gmSessionCoinGifts.test.ts` (suite isolata) | 1 nuova su 9 |

## File e comportamento

**`src/services/firestoreFintoTestUtils.ts`**: Firestore finto in memoria. `gmSession.ts` resta quello vero. Si comporta come il codice dell'SDK installato:

- Le scritture di un utente stanno in una coda ordinata. Senza rete aspettano, anche dopo una ricarica della pagina, e partono quando la rete torna. Dopo la ricarica nessuno riceve più la risposta.
- Solo un rifiuto certo (`permission-denied`) le respinge.
- `runTransaction` senza rete fallisce e non resta in coda. Il lavoro gira lo stesso, perché solo la lettura e il commit chiedono il server. Se il lavoro o le regole falliscono non scrive nulla. Può anche scrivere e perdere la risposta.
- Finché il server non risponde al commit di una transazione, la pagina di quell'utente è ferma: scritture, letture, ascolti e altre transazioni aspettano, e le scritture non si vedono nemmeno in locale. Gli altri utenti vanno avanti, e anche un'altra scheda del browser dello stesso utente, che ha la sua coda (`appeso-altrove`).
- Una transazione appesa fallisce se intanto la rete cade. Se la pagina si ricarica può ancora arrivare al server, ma nessuno riceve la conferma; la pagina nuova non la aspetta, e le richieste ferme dietro di lei sono perse.
- `rete.rifiuta` vale anche per le transazioni.
- Le regole di `firestore.rules` sui doni valgono uguali per scrittura singola, gruppo e transazione. Un dono già presente può cambiare solo le due date, altrimenti è rifiutato tutto il gruppo.
- Un ascolto si sveglia solo se cambia quello che vede, e dopo la risposta a chi ha scritto.

Non copia: le regole degli altri documenti, `orderBy` su un campo assente, le transazioni ripetute per scritture concorrenti.

**`src/pages/schedaVeraTestUtils.tsx`**: monta la scheda vera con la coda della sessione accanto. `riapri()` è una ricarica della pagina: rilegge `localStorage`, dimentica gli invii in viaggio di `sessionSale.ts` e nessuna vecchia promessa risponde più. `apriAltra(id)` cambia personaggio senza ricaricare. Contiene anche l'unico finto dei Web Locks, attivo in tutte le prove che montano la scheda; `senzaLocks()` prova un browser che non li ha.

Regole usate per gli attesi:

- Player Core: un oggetto si vende a metà del Prezzo; arma Grande in mano a un Medio: Prezzo e Volume doppi, maldestro 1, nessun altro vantaggio (p. 270).
- Prezzi e dadi delle rune dai dati di Foundry: potenziamento +1 35 mo e +2 935 mo, poderosa 65 mo e superiore 1065 mo, infuocata e gelida 500 mo («deals an additional 1d6 fire damage on a successful Strike»).
- GM Core: potenziare una runa costa la differenza di Prezzo.

Altri lettori controllati: nessuno, il lavoro non cambia dati né codice dell'app.

## Rilievi della revisione

1. **Ascolti svegliati a vuoto**: una soluzione sola, nel finto (sopra). Le due versioni precedenti sono state tolte.
2. **Regole dei doni**: nel finto. In più, dalla scheda: dopo una conferma persa si passa a «Prezzo pieno» e la vendita si chiude lo stesso con le quote già spedite.
3. **Dono in arrivo restando in Equipaggiamento**: 5 mo del GM durante l'invio si sommano ai 43 mr.
4. **Monete delle rune**: due rune di proprietà comprate insieme (1935 mo), spiccioli che restano, arma già Grande che non si ripaga.
5. **Compagno silenzioso**: chi non dà segni da 100 secondi non divide, chi si è visto da 80 sì.
6. **Bomba di Zolfo**: la prova legge la spada per nome e senza spada è rossa.
7. **Messaggio finale**: controllato per intero, con ricavo, quota di ciascuno e parte mia.

Prove rosse tenute fuori dal ramo (`zzZone1`, `zzRete1b`), rilanciate sul codice corretto cambiando solo la preparazione, cioè il guasto sulla transazione invece che sul gruppo:

- `zzZone1`: 7 verdi su 7. Sei erano già coperte in `GearSellSection.divisa.dom.test.tsx`; portata la settima, un'arma eliminata durante l'invio non ritorna.
- `zzRete1b`, annullamento senza rete: verde, già coperta da «annullo offline e rivendo da solo».
- `zzRete1b`, le altre due: rosse, e non sono difetti. Aspettavano che l'invio partisse da solo al ritorno della rete, proprio quello che la correzione toglie. Le sostituisce «al ritorno della rete parte solo con «Riprova»».

Gesti aggiunti, tutti verdi sull'app: dono con un altro personaggio aperto, vendita di un'arma impugnata, vendita di uno zaino pieno, eliminare un'arma, togliere una runa.

## Difetti trovati

Nessuno aperto. Quello trovato col finto più fedele è corretto in `6b49bbbe0`:

- Annullare una vendita con l'invio ancora in coda pagava i compagni e lasciava gli oggetti al venditore. Senza rete si premeva «Vendi», si usciva dalla sessione e si sceglieva «Non è arrivata: annulla»; al ritorno della rete arrivavano 41 + 41 mr ai compagni e Valeros aveva ancora 4 spade e la corda.
- Causa: il gruppo di scritture restava nella coda di Firestore. Ora la vendita è una transazione, che senza rete fallisce e basta.

Non contati:

- **«Annulla» dopo una ricarica con l'invio in viaggio.** Si preme «Vendi», la richiesta non ha risposta, si ricarica, si esce dalla sessione e si conferma «Non è arrivata: annulla». Se la vecchia richiesta arriva al server dopo la conferma, i compagni prendono 41 + 41 mr e gli oggetti restano al venditore (provato col finto, fuori dal ramo). Nel browser la ricarica interrompe la richiesta, quindi dovrebbe restare ferma sul server per tutto il tempo dei clic. Il terzo giro lascia annullare di proposito quando la scheda che inviava è chiusa, e la conferma chiede di verificare coi compagni.
- Una scheda ferma può mostrare le uscite manuali per mezzo secondo dopo che un'altra ha iniziato a inviare. Premerle non fa niente, perché il lock le blocca.
- Se il server rifiuta la cancellazione di un dono, la scheda ritenta subito e senza pausa. Con le regole di oggi non succede, perché chi riceve può sempre cancellare.

I tre difetti del primo giro, corretti in `727078c06`: cambiare la divisione dopo una conferma persa pagava due volte i compagni; cambiare scheda o ricaricare faceva lo stesso; una vendita conclusa da un'altra scheda cancellava quello che era arrivato nel frattempo.

## Secondo giro della revisione: il finto e l'SDK

Provato sull'SDK vero con la rete simulata, senza Firestore vero: durante il commit di una transazione aspettano le scritture (programma del revisore) e anche letture e ascolti (programma mio). Cinque prove descrivevano il contrario. L'atteso è cambiato perché descriveva l'SDK, non l'app:

| Prima | Adesso |
|---|---|
| «Riprova» può concludere prima del primo invio | parte solo dopo la risposta al primo; due conferme, una ricevuta |
| la scheda si salva nel cloud durante l'invio | il salvataggio aspetta la risposta, poi arriva |
| una copia si scarica dal cloud durante l'invio | scaricata prima, applicata durante; le monete attese sono le stesse |
| le 5 mo del GM arrivano durante l'invio (due prove) | arrivano con la risposta; il totale atteso è lo stesso |

«Una risposta tardiva dopo la ricarica non conclude due volte» verificava una cosa che nel browser non accade. Ora la vecchia richiesta arriva al server prima o dopo «Riprova», la pagina nuova non ne sa niente e la vendita si conclude una volta sola.

Prova nuova: ricarica con l'invio in viaggio, esci, le due uscite si vedono.

## Unione del terzo giro di Codex

Unito `c03d86c63` (Web Locks fra schede, cassa comune che segue la sessione), poi la punta definitiva `acd5d6f39` (due testi e nessun avviso con la lista vuota), subito verde. Nessun atteso cambiato. Tre rossi durante l'unione, tutti del finto:

1. «Due Riprova si sovrappongono»: il blocco della transazione valeva per utente, quindi l'invio della scheda A fermava la B. Ora le transazioni di A sono `appeso-altrove`.
2. Le due prove che rivendono dopo «annulla» non trovavano «Vendi»: la lista preparata sembrava svuotarsi. Controllato in Chrome con l'app vera e un personaggio di prova, senza accesso né sessione: la lista resta. Il finto concedeva il lock nello stesso istante; Chrome lo concede in un task a parte e risponde prima che React ridisegni (ordine misurato). Ora il finto fa lo stesso.
3. Ancora «due Riprova», dopo il punto 2: il server finto rispondeva nello stesso istante e la scheda B non faceva in tempo a mostrare il proprio invio. Ora la risposta arriva in un task a parte.

## Quattro prove che dipendevano dall'ordine dei file

Nell'ultimo giro delle prove vicine erano rosse le quattro «conferma tardiva dopo la chiusura in un'altra scheda» di `GearSellSection.divisa.dom.test.tsx`, verdi se lanciate con i soli file della vendita. Non è un difetto dell'app.

- **Causa**: `characterStorage` si mette in ascolto delle altre schede una volta sola. Con `isolate: false` il modulo resta in memoria, mentre happy-dom dà una pagina nuova a ogni file: se un file precedente aveva già aperto la scheda, l'evento non arrivava più. Nel browser modulo e pagina nascono insieme.
- **Correzione**: `divisa` e `schede`, i due file che simulano la scrittura di un'altra scheda, scartano la vecchia copia del modulo prima degli import. Nessun atteso cambiato.
- **Verifica**: `featPreselect`, `removeAddedCopy`, `divisa` in un processo solo, 4 rosse prima e 41 verdi su 41 dopo. Con `singleFork` il problema non si vede, perché la pagina resta la stessa per tutti i file.

## I tre rossi della CI su `claude/codex-z1`

Tutti nelle prove, corretti in un commit a parte.

1. **`GearSellSectionGranted.test.tsx`** e **`GearSellNames.dom.test.tsx`**, «document is not defined»: «Vendi» ora rilegge il personaggio salvato, e queste prove avevano un `window` senza `document`. Ora girano con una pagina vera (happy-dom); `sessionSale` resta quello vero, nessun atteso cambiato.
2. **`nomiInglesi.test.ts`**, 20 talenti invece di 18: `customTempHp.test.ts` e `drainedCustomTempHp.test.ts` azzerano già il Pacchetto personale. Sporcavano `GMTreasurePanel.test.tsx` e `treasure.test.ts`, che assegnavano un `localStorage` finto a `globalThis` e non lo toglievano. Da lì in poi, nello stesso processo, il Pacchetto finiva «salvato» e l'azzeramento lo rileggeva. Ora usano `vi.stubGlobal`.
   - Visto rosso con i file in quell'ordine in un processo solo, con lo stesso messaggio della CI (20 con «dieci» e «sei», 22 con le voci di `customTempHp`). Verde dopo, 96 prove su 96.
   - Altri colpevoli: nessuno. Una sonda a fine file su tutti i 46 file che toccano il Pacchetto o assegnano `localStorage` trovava 13 file con residui prima, tutti ereditati da quei due, e zero dopo.

## Comandi eseguiti (con risultato)

- test:guardie: verde (corsa principale 6072 prove, audit 195, isolati 14; 538 s), una volta sola, dopo l'unione di `acd5d6f39`. Dopo sono cambiati solo tre file di prova: la preparazione di `divisa` e `schede`, e la prova nuova in `gmSessionCoinGifts`.
- Prove vicine, 63 file in ordine mescolato, dopo la correzione delle quattro prove: 805 verdi su 805 col seme 11 e col seme 22. Prima della correzione 801 su 805 con entrambi.
- `gmSessionCoinGifts.test.ts` con la configurazione isolata: 9 verdi su 9.
- `check:delegato` con base `claude/codex-z1`: verde (tipi, lint, area, file cambiati).
- Suite completa e suite isolata intera: non lanciate, vanno in CI.

## Checklist

1. Test rosso prima del fix: sì, con i guasti elencati sotto (qui non ci sono fix).
2. Stringhe in entrambe le lingue: n.a., nessun testo nuovo nell'app.
3. Nomi inglesi nell'interfaccia italiana: n.a.; le prove leggono i testi italiani.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: solo la scheda desktop, vedi «Non verificato».
9. Doppia applicazione: sì per i doni e per le monete.
10. Il report dice quello che fa il codice: sì, conteggi presi dall'uscita dei comandi.
11. Regola dal manuale: sì, vedi «File e comportamento».
12. Giro di critica: sì, la revisione con i sette rilievi.
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, prove vicine più guardie.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

I guasti sono messi in una copia in memoria dei file, fuori dal repo, uno per volta.

- **Finto** (12): sveglia sempre tutti, avvisa prima di rispondere, nessuna regola, gruppo scritto a metà, errore senza rete, coda persa con la ricarica, risposta che arriva dopo la ricarica (gruppo e transazione), ordine non rispettato, transazione in coda, transazione che scrive subito, transazione appesa che ignora la rete caduta.
- **Transazione appesa e pagina nuova** (17, tutti rossi): la transazione non ferma niente, ferma anche gli altri utenti, lascia passare letture o ascolti; la pagina nuova aspetta quella vecchia, ne riprende le richieste o gli ascolti, ricorda gli invii in viaggio o riceve la vecchia risposta; `rifiuta` ignorato (transazione normale e appesa); rete caduta ignorata; nell'app, ricevuta ignorata, identificativo nuovo a ogni tentativo, vendita non salvata prima di spedire, scheda vecchia salvata alla conferma, uscite manuali durante un invio.
- **Dopo l'unione del terzo giro** (24, tutti rossi): i 17 qui sopra ripetuti sul codice unito, più decisione senza lock, invio senza lock, lock degli altri non guardati, lock che restano dopo la ricarica, transazione di un'altra scheda che ferma questa, cassa comune che resta al cambio di sessione, lista svuotata dopo «annulla».
- **Limite di 20 secondi del Tesoro** (3, tutti rossi): limite tolto dal gruppo di scritture, limite a 10 secondi, limite a 30. La vecchia prova del limite ora passa dalla transazione e col limite tolto dal gruppo restava verde.
- **Rilievi e gesti** (14): quote nuove sulla stessa vendita, scheda vecchia salvata alla conferma, una runa gratis su due, spiccioli persi, Grande ripagata, assenti che dividono, spada mancante, quota sbagliata nel messaggio, dono al personaggio aperto, arma venduta che resta, contenuto nascosto o venduto con lo zaino, eliminate tutte le copie, runa che non si toglie.
- **Doni** (12): dono impugnato, quantità persa, monete sostituite invece che sommate, effetto non acceso, avviso mancante, X che non chiude, ricevuta ignorata, dono non cancellato dal server, mai riprovato, errore muto, errore che resta, archivio pieno ma confermato.
- **Vendita** (15, riscritti sul codice nuovo): 14 rossi. Venduta tutta la pila, «Prezzo pieno» ignorato, «Svuota» che vende, resto perso, spunta ignorata, quota zero inviata, identificativo nuovo a ogni tentativo, identificativo mai rinnovato, venduto anche se l'invio fallisce, ricevuta ignorata, vendita non salvata prima di spedire, gruppo in coda invece della transazione, uscite manuali durante un invio, doppio clic senza blocco né pulsante spento. Il doppio clic senza il solo blocco interno non si vede, perché il pulsante è comunque spento.
- **Rune e campi** (31, primo giro, non ripetuti: quelle prove non sono cambiate): 30 rossi. Il ricalcolo saltato dopo l'acquisto da solo non si vede, perché la pagina ricalcola comunque a ogni modifica.

## Da ricontrollare nel browser

Niente.

## Non verificato

- Il Firestore vero e la rete vera: il server è finto per regola dell'incarico.
- La scheda mobile.
- Il tesoro del GM senza rete: usa ancora un gruppo di scritture, che resta in coda e parte da solo al ritorno della rete.
- Il tiro dei dadi: le prove leggono attacco e danni sulla carta, non la finestra dei dadi (compreso il danno persistente dell'infuocata al critico).
- I materiali speciali nel modale delle armi, fuori dall'incarico.
- «Arma improvvisata»: provata col magus del Maelstrom Resurgente, dove la spunta ha effetto. Il -2 non applicato alle altre armi è dichiarato nel suggerimento del campo, quindi non l'ho contato come difetto.

## Decisioni richieste

Nessuna.

## Lezione nuova

- Senza rete Firestore non respinge una scrittura: la tiene in coda e la spedisce dopo, anche a pagina ricaricata. Una prova che simula l'assenza di rete con un errore `unavailable` prova un caso che non esiste, e nasconde quelli veri.
- Il commit di una transazione occupa la coda unica dell'SDK: finché il server non risponde, nella stessa pagina non passano scritture, letture né ascolti. Senza rete invece fallisce subito.
- Per rileggere da zero un solo modulo con stato, come fa una ricarica: `import('./modulo?pagina=N')` ne carica una copia, e i moduli che importa restano gli stessi (`venditaDaCapo` in `schedaVeraTestUtils.tsx`).
- Un modulo che registra ascoltatori una volta sola (`characterStorage`) resta legato alla pagina del primo file: con `isolate: false` gli eventi dei file dopo non gli arrivano. Per riprodurre un rosso così serve `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, non `singleFork`.
- Un finto che risponde nello stesso istante, dentro `act()`, fa ridisegnare React in momenti che nel browser non esistono. Lock e server finti devono rispondere in un task a parte (`setTimeout` 0); davanti a un rosso così, prima di chiamarlo difetto si guarda l'app nel browser.
- `src/testSetup.ts` rilegge componenti e servizi fra un file e l'altro, non le utils. Chi sostituisce un modulo di `data/` o `utils/` deve sostituire anche gli import che caricano utils vere legate a quello. Per questo `sessionGiftDelivery.test.ts` diventava rossa dopo `SessionQueue.gameData.test.tsx`: corretto con un commit a parte.
- Un globale finto si mette con `vi.stubGlobal`, mai assegnandolo a `globalThis`: con `isolate: false` resta nel processo e rompe file che non c'entrano. Chi risulta «sporco» nel messaggio può non essere chi sporca.
- Dopo un rifiuto la scheda ritenta da sola: per leggere l'errore il server deve rifiutare finché la prova non lo accetta (`rete.rifiuta` / `rete.accetta`), non una volta sola.
