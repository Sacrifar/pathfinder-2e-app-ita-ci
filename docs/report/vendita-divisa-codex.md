# Vendita divisa

## Terzo giro

- Quarto giro (IT/EN). Dopo 20 s B invita a ricaricare o chiudere la scheda A da cui è partita la vendita. In A resta il consiglio di ricaricare la pagina. Al cambio di sessione il ricavato va solo a te finché non scegli di dividerlo. L’invito a scegliere compare solo se ci sono compagni.
- In `GearSellSection.schede.dom.test.tsx` «B fuori sessione» e «senza compagni» con arrivo di Ezren prima rosse e poi verdi. Vitest 90/91, una prova di `GearSellSectionGranted.test.tsx` fallisce in Node per `document is not defined`, file verde (4/4) con `happy-dom`. TypeScript ed ESLint mirati verdi. Nessuna prova in browser reale.

Ramo `claude/codex-z1`, senza commit, push o PR. In `sessionSale.ts` ogni invio tiene un Web Lock condiviso per vendita fino all’esito della transazione e al salvataggio della ricevuta. Le due decisioni manuali chiedono lo stesso lock in esclusiva dopo la conferma, senza mettersi in coda. Restano il contatore locale e il percorso sincrono di Solo io.

Il pannello aperto controlla i lock ogni mezzo secondo quando c’è una vendita in sospeso senza tentativi locali. Una scheda chiusa libera il lock senza lasciare segnali nell’archivio. Senza Web Locks la protezione vale nella sola pagina che invia. Fuori dalla sessione originale compare il suggerimento di ricaricare dopo 20 secondi. La pagina che invia ricorda il timeout anche cambiando pannello. Un’altra pagina conta i 20 secondi da quando osserva l’invio.

In `GearSellSection.tsx` il cambio di sessione azzera Cassa comune e le esclusioni, conserva la lista e avvisa anche se il clic precede l’evento di archivio. Il pannello usa solo i membri del tavolo corrente. Scegliendo di nuovo Cassa comune con Ezren, la prova dà 62 mr a lui e 63 al venditore. L’uscita completa conserva l’avviso al primo clic e la vendita individuale al secondo. Aggiunti i due testi in `it.ts` e `en.ts` e aggiornato il percorso in `MAPPA-APP.md`.

Altri lettori controllati: `GearPanel` in `DesktopCharacterLayout` e `SheetTabContent`, `subscribeSessionChange`, `activeSession`, `withCoinGiftTimeout`, `saveSessionCharacter`, `characterStorage` e il ricaricamento da evento `storage` di `CharacterSheetPage`.

### Test visti rossi prima del fix

In `GearSellSection.schede.dom.test.tsx` otto rossi su nove sulla base. B fuori sessione offriva le uscite durante l’invio di A, anche prima della chiusura simulata di A. Annulla e Concludi chiudevano la vendita se A ritentava durante la conferma. Due Riprova sovrapposti lasciavano decidere troppo presto. Senza Web Locks mancava il suggerimento dopo i 20 s. Cambiando tavolo rimanevano la selezione o l’avviso di uscita a seconda dell’ordine fra evento e clic. Verde già sulla base l’uscita completa.

Giro di critica. Nella decima prova il consiglio mancava tornando da Armi dopo l’attesa. Spostata la memoria del timeout locale nel servizio. Per provare la nuova vendita con Ezren ho completato il secondo tavolo finto aggiungendo il venditore tra i membri, come richiedono le regole dei doni.

### Comandi eseguiti ed esito

- Vitest con un fork, `--no-cache --silent`. Su 19 file, 3.700 verdi di cui 3.479 in `qaFixtures.test.ts` e 32 saltati dalle condizioni di quel file. Altre 8 verdi con `--config vitest.isolated.config.ts src/services/gmSessionCoinGifts.test.ts`. Escluse le fixture, 229 prove verdi in 19 file. Tutte le 10 nuove verdi. Con due copie di `sessionSale`, lo stesso localStorage e Web Locks simulati, B riceve l’evento di archivio, restano due spade e nessuna corda, le monete sono 41 + 41 + 43 = 125 mr.
- `tsc -b` mirato e ESLint verdi sui cinque file TS/TSX. Configurazione temporanea in Temp che estende quella del repo, con le dichiarazioni ambientali e `vite.config.ts` come nel progetto. Senza quest’ultimo mancava il riferimento a ESNext di `type-fest` e comparivano nove errori nelle dipendenze su `hasOwn`, `replaceAll` e `Error`. Nessun cambio alla configurazione del repo. `git diff --check` verde.
- `test:guardie` non eseguito, nessuna PR in questo giro. `check:delegato` non eseguito perché lo script imposta fino a tre fork per i test vicini e il limite locale è due. Eseguiti a parte test vicini, fixture, tipi e lint. Git avvisa di non poter leggere l’ignore globale dell’utente. Nessun blocco sui file assegnati.

### Checklist

1. Sì, rossi sopra. L’uscita completa è una prova di conservazione.
2. Sì, entrambe le chiavi in IT ed EN, prove a schermo in italiano.
3. Sì, nessun identificatore tecnico nei due messaggi.
4. N.a., nessun rilevatore di talenti o oggetti.
5. N.a., nessuna soglia di livello.
6. N.a., nessuna modifica al pannello situazionale.
7. Sì, nessun nuovo valore salvato negli oggetti o nel personaggio.
8. Pannello condiviso, aspetto da verificare a entrambe le larghezze.
9. Sì, due tentativi sovrapposti e una sola quota per destinatario.
10. Sì, verificati file e conteggi.
11. N.a., prezzi e regole di gioco invariati.
12. Sì, ritorno da Armi e conferma aperta durante un nuovo invio.
13. N.a., nessuna estensione ad altri oggetti.
14. Sì, vendita, doni, `sellItems`, tesoro, condivisione e lista dei personaggi.
15. Sì, lettori elencati sopra.
16. Sì, due copie del servizio, ricevuta comune e lock per vendita.

### Da ricontrollare nel browser

Chrome a 1440 e 375 px, `O3S1-guerriero-armi-L8.json`. In sessione con due compagni aprire Equipaggiamento → Vendita, aggiungere la spada, lasciare Metà Prezzo e scegliere Cassa comune. Da un’altra scheda entrare al tavolo di Ezren. Nella prima verificare Solo io, spada ×1, assenza dell’anteprima e «La sessione è cambiata. Scegli di nuovo come dividere il ricavato.» Scegliere Cassa comune e verificare 25 mr per ciascuno.

### Non verificato

Nessun browser reale, emulatore, suite completa, build, banco o CI. Le prove usano la scheda reale in happy-dom, Firestore finto e rilascio simulato dei lock alla chiusura. Nessun CSS modificato. Nessuna decisione richiesta.

## Correttivo 2 · claude/codex-z1
Fatto. Nei test il totale è 125 mr sia dividendo 41 + 41 + 43 sia rivendendo da soli dopo l’annullamento offline.

La vendita usa una transazione senza letture. Un solo tentativo SDK per clic evita di scambiare un rifiuto successivo per l’esito di un invio precedente. Il tesoro del GM continua a usare il batch. Dopo 20 s la scheda permette di ritentare e aspetta la fine di tutti i tentativi prima delle uscite manuali, anche cambiando pannello. Tolto `applySale.payoutCp`. I tre importi (77, totale + 5000, 0) ora passano da `completePendingSale` con il limite sul totale originario.

`sessionSale` registra `coin_<saleId>` in `receivedSessionGiftIds` anche all’annullamento. Se il cloud sostituisce la scheda, la conferma usa le quantità e la quota originali sulla copia più recente. Una ricevuta in memoria o già scritta da un’altra scheda impedisce una nuova chiusura. `GearSellSection` ascolta `subscribeSessionChange` e rilegge la sessione al clic. Fuori sessione conserva la lista e avvisa in IT/EN prima di consentire la vendita individuale. Una vendita sospesa mostra invece le uscite manuali appena possibile.

Altri lettori controllati: `CharacterSheetPage`, `characterStorage`, `firebaseSync`, `sessionGiftDelivery`, `SessionQueue`, `GMSessionManager`, `sessionMemberStorage` e `firestore.rules`.

Il finto registra anche i tentativi di scrittura offline, ricontrolla la rete allo sblocco e rifiuta la lettura in transazione dei doni altrui per un giocatore. I test ora iniettano i guasti della vendita nella transazione. In `GearSellSection.rete.dom.test.tsx` al ritorno della rete si attendono zero quote fino a «Riprova», anche dopo ricarica. Verdi le sei prove sulla rete e quella sul limite della quota.

### Test visti rossi prima del fix
`GearSellSection.rete.dom.test.tsx` (10 casi) ha riprodotto l’invio automatico, la rivendita dopo annullamento, le uscite durante un tentativo, il mancato accredito dopo 20 s e il pannello rimasto nella vecchia sessione. In `sellItems.test.ts` 5200 invece di 200. In `GearSellSection.divisa.dom.test.tsx` 82 invece di 125 dopo il download e ricevuta assente alle due uscite. Sul passaggio intermedio con recupero della vendita e senza ricevuta, doppia conferma da 168 e riapplicazione dopo la chiusura o l’annullamento in un’altra scheda (questi ultimi due verdi sulla base).

Giro di critica: prima dell’evento `storage`, l’archivio dell’altra scheda veniva sovrascritto nei due casi (conclusione e annullamento). Aggiunta la verifica della ricevuta persistita.

### Verifiche del correttivo
Vitest con un solo fork e `--no-cache`, 248 prove verdi in 18 file più 8 isolate, 256 in totale. Tra queste 43 sulla scheda vera di vendita, comprese le due con evento tardivo. `git diff --check` pulito.

`npx.cmd tsc -b` ha segnalato solo EPERM sulla cache. Autorizzazione respinta con `approval request failed`. Verde con una configurazione temporanea che estende quella del progetto e sposta solo `tsBuildInfoFile`. ESLint verde sugli 11 file TS/TSX. Verdi le 8 prove isolate di `gmSessionCoinGifts`. Nessun commit, push o PR. Esclusi suite completa, `test:guardie`, banco, CI ed emulatore. Nessun browser, build o `check:delegato`.

### Da ricontrollare nel browser
1440 e 375 px, stessa fixture e sessione del primo intervento. Preparare la spada in Cassa comune. Da una seconda scheda uscire dalla sessione e nella prima premere Vendi. Attesi «Non sei più nella sessione», spada ancora nella lista e monete invariate.

## Primo intervento (storico)

## Esito
Fatto sul ramo `claude/codex-z1`, senza commit. Nei cinque casi che davano 207 mr ora arrivano 41 + 41 + 43 = 125 mr. Le 5 mo ricevute dal GM restano.

## File e comportamento
`GearSellSection` salva la vendita sul venditore tramite `sessionSale` prima del lotto Firestore. Alla conferma, `sellItems` applica le quantità disponibili e la quota originaria. `saveSessionCharacter` salva subito e avvisa la scheda come per i doni. Rimossi la firma calcolata dalle spunte e il riferimento alla vecchia scheda.

Altri lettori controllati: `CharacterSheetPage`, `SessionQueue`, `characterStorage`, `firebaseSync`, `CharacterListPage`, `characterExport`, `shareLink`. Il cloud conserva la vendita. Duplicazione, file e link la escludono.

## Test visti rossi prima del fix
- `GearSellSection.divisa.dom.test.tsx` ha dato 207 invece di 125 mr con Solo io, spunta, scollegamento, cambio pannello e ricarica. Persi 500 mr con Armi aperto e una spada con un altro PG aperto.
- Rossi anche riepilogo e salvataggio prima dell’invio, spazio esaurito, doppia perdita con quota ritirata, quantità ridotte, carrello ricomposto, uscite manuali e sequenze casuali (seme 125). Il test del primo rifiuto è diventato rosso verificando anche il salvataggio iniziale.
- `CharacterListPage.cloud.dom.test.tsx` (Duplica e importa da file) e `shareLink.test.ts` (link vecchio e nuovo) conservavano la vendita.
- Cambiato un atteso. Per `unavailable` il client ignora l’esito e mostra «Vendita in sospeso». Verificato il vecchio messaggio con `permission-denied` al primo tentativo. Restano i controlli su identificativo e importi.
- `SessionQueue.doni.dom.test.tsx` ha perso l’avviso al primo rifiuto. Il Firestore finto ritentava i doni anche quando si aggiornava la presenza. Ora avvisa solo gli ascoltatori dei documenti o delle raccolte interessate. Nessun atteso cambiato nei doni.

## Comandi eseguiti
- Vitest mirato, un fork, `--no-cache`. Verdi 273 prove vicine in 27 file, 8 prove isolate di `gmSessionCoinGifts` e 208 prove in 12 file nel giro finale (27 vendita e 10 doni). In tutto 428 prove distinte in 33 file.
- `npx.cmd tsc -b` ha segnalato il campo nuovo nell’elenco esaustivo K5 e un EPERM sulla cache. Modifica di `src/certificazione/contratti/stato.ts` e richiesta di scrittura della cache respinte con `approval request failed`. In un secondo passaggio (`claude/z1-k5`) il campo è `Character.pendingSale`, dichiarato in K5 tra lo stato speso e presente nel PG speso di `spendi`. L’importazione lo esclude e il contratto lo controlla. Verde `npx.cmd tsc -b` con configurazione temporanea che estende quella del progetto e sposta solo `tsBuildInfoFile`.
- ESLint mirato sui 15 file TS/TSX e `git diff --check` verdi. `test:guardie` escluso dal brief.

## Checklist
1. Sì, rossi sopra. Il controllo aggiuntivo sul livello è successivo al fix.
2. Sì, dizionari IT/EN e prove in italiano.
3. Sì, etichette dell’inventario e nomi dei compagni salvati all’invio.
4. N.a., chiavi delle voci di inventario.
5. Sì, vendita identica nei passaggi 1 → 2 → 1.
6. N.a., nessun effetto situazionale.
7. Sì, nessun prezzo derivato salvato negli oggetti.
8. Sì, pannello condiviso. Aspetto da verificare.
9. Sì, id dei doni stabile e controllo dell’id prima dell’accredito.
10. Sì, riesaminati diff e prove.
11. N.a., nessuna regola di prezzo o arrotondamento cambiata.
12. Sì, provati anche archivio pieno e ricomposizione durante un invio lento.
13. N.a., nessuna estensione a oggetti di gioco.
14. Sì, prove vicine comprese importazioni e invio di monete.
15. Sì, lettori sopra.
16. Sì, risposta tardiva e destinatario con ricevuta.

## Da ricontrollare nel browser
1440 e 375 px, `O3S1-guerriero-armi-L8.json`, sessione con due compagni collegati. In Equipaggiamento → Vendita aggiungere la spada lunga, lasciare Metà Prezzo e scegliere Cassa comune. Con la rete interrotta premere Vendi. Dopo 20 s controllare che «Vendita in sospeso», spada ×1, due quote da 16 mr, 18 mr al venditore e «Riprova» siano leggibili. Riattivare la rete e riprovare. Attesi 50 mr in tutto e una sola spada tolta.

## Non verificato
Nessun browser, emulatore, banco, suite completa, build, CI o `check:delegato`. Nessun CSS modificato, riusate le classi di `desktop.css` indicate per la vendita. Il giocatore deve verificare con i compagni prima della scelta manuale perché non può leggere i loro doni.

## Decisioni richieste
Nessuna. Conservati anche nome e uid del mittente per ritentare la stessa scrittura solo nella sessione e con l’account originari.

## Lezione nuova
`docs/lezioni/test-tipi-lint.md` — `--no-cache` evita EPERM su `results.json` in Vitest. Candidato hook per PowerShell, usare `npx.cmd` quando la firma blocca `npx.ps1`.
