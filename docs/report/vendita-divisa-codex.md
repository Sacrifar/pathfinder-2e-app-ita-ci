# Vendita divisa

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
