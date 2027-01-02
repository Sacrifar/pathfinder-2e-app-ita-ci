# Nome al tavolo · 30 dicembre 2026

## Tabella dei casi prima delle prove

| Personaggio | Google o dato precedente | Risultato al tavolo |
|---|---|---|
| Seelah | Anna | Seelah in evidenza, Anna solo come dettaglio |
| Seelah | assente, e-mail, uid o spazi | Seelah, senza ripetizioni |
| assente | Anna | Giocatore (Anna) oppure Player (Anna) |
| assente o spazi | assente, e-mail o uid | Giocatore oppure Player nella lingua di chi legge |
| Seelah | membro vecchio con e-mail | Subito Seelah. Alla pubblicazione si sostituisce il dato anche nella copia locale |
| Passaggio da Seelah a Kyra | copia con e-mail | Kyra, nessun recupero dell’indirizzo al cambio |
| Due Seelah o due senza nome | anche senza dettagli utili | Seelah #1 e Seelah #2 oppure Giocatore #1 e Giocatore #2. Stesso numero nei doni e nei tesori, anche se il primo è offline |
| Tiro del giocatore già in coda | e-mail nella vecchia firma | Al nuovo invio resta il personaggio del tiro originale |
| GM con un proprio personaggio | stesso account | Come GM non crea un membro né riprende la scheda di un altro tavolo. Conserva la firma del mostro o del tiro. Dove partecipa come giocatore vale il PG scelto |

Il nome mancante resta una stringa vuota nei dati condivisi. La vista usa `t('character.player')`. L’uid serve ancora come chiave tecnica di consegna.

## Ritocco 1 · revisione di 75107dde4

| Prova nel finto | Risultato atteso |
|---|---|
| Copia locale pulita, indirizzo riscritto sul server | Presenza, segnale e uscita sostituiscono la firma lasciando intatta la scheda sul server |
| K@ra con dettaglio D@do, poi Lia | Resta il 22 del tiro senza id. K@ra resta fra i nomi precedenti e scompare dal dettaglio |
| Vendita di K@ra confermata dal server con risposta persa | Riprova conclude una sola volta con gli stessi id e le stesse quote |
| Vecchio dono del GM con e-mail e monete di K@ra | Nell’avviso si leggono GM e K@ra |
| Vecchio tiro firmato «Nome Google» | Al reinvio si legge Seelah, il PG originale |
| Alleato senza nome | Giocatore o Player nei segnali, nelle offerte e negli effetti, anche del compagno |

### Test visti rossi prima del fix del ritocco

- **B2006 · B1** — In `GMSessionPage.tavolo.dom.test.tsx` i tre aggiornamenti lasciavano l’indirizzo sul server. Ora ogni scrittura include la firma pulita calcolata in locale. Nessuna lettura aggiuntiva da Firestore e nessuna ripubblicazione della scheda.
- **B2007 · B2, S1 e S2** — Nello stesso file risultava «Giocatore 0». In `GearSellSection.rete.dom.test.tsx` restava la vendita sospesa. In `SessionQueue.doni.dom.test.tsx` si leggeva «Giocatore» come mittente. Riviste due aspettative del primo intervento in `gmSessionOffers.test.ts` e `gmSessionCoinGifts.test.ts` perché la decisione del 30/12 conserva i nomi scelti per la scheda. Prima della correzione sparivano gli alias e la firma della quota diventava vuota.
- **B2008 · S5** — In `gmSession.test.ts` restava «Nome Google» nel tiro. La coda locale ora conserva la firma GM e usa il personaggio del tiro per i giocatori. Il dettaglio che coincide con un nome in `previousNames` viene omesso anche al cambio di scheda. Senza cronologia non si può riconoscere una vecchia firma del PG identica a un possibile nome Google.
- **B2009 · S6** — Aggiornate le aspettative su «Unknown Adventurer» in `ActiveConditions.test.tsx` e `TacticsPanel.signal.dom.test.tsx`. Nuove prove in `SituationalEffectsPanel.ally.test.tsx` e `MinionEffects.test.tsx`. Tutte e quattro rosse prima della correzione. `myMember` in `GMSessionPage` e la scheda indicata da `SessionSheetSwitch` appartengono al titolare, quindi le diciture private restano invariate.

### Storia del dato e compatibilità

Ho verificato la storia Git con `git log -S`, `git log -G` e `git show`. Nessun percorso trovato scriveva l’e-mail dell’account in `characterName`. Il ripiego su `rollerName` in 177accad7 era una scelta locale per i bersagli. Il nome scelto per il PG resta tale anche se somiglia a un indirizzo o a un uid. `safeAccountName` riconosce l’uid del membro e indirizzi con dominio e suffisso, anche fra parentesi angolari.

Gli oggetti in 53ca8bfc2 e gli effetti in 7b4e1d165 potevano invece salvare l’e-mail in `fromName` fino a dabdacea4. Per questi doni resta il filtro in lettura. Le monete hanno sempre ricevuto il nome del venditore o «GM». Ripristinati la rimozione degli spazi esterni e il limite di 80 caratteri. A parità di id le regole sulle quote ammettono solo timestamp diversi. Nessun campo nuovo e nessuna modifica a `firestore.rules`.

**Limite noto di B1.** Un vecchio client può ancora inviare indirizzi. Le scritture già affidate all’SDK dalla versione precedente sono indipendenti dalla coda locale dell’app. Possono esporre l’indirizzo anche dopo il ricaricamento e lasciarlo sul server finché manca una riscrittura pulita. Nessuna bonifica dei documenti storici.

**Seguiti verificati sul codice e lasciati aperti su indicazione del coordinatore.** S3 riguarda la numerazione storica nel riepilogo di un tesoro sospeso dopo la rimozione di un omonimo. S4 riguarda gli omonimi nelle esclusioni dalla vendita, nell’iniziativa e nel registro. Restano invariati destinatari e chiavi di selezione.

### Verifiche del ritocco

- Rosso su 12 casi in nove file, più la firma della quota nella configurazione isolata. La prima verifica estesa ha trovato un nome di soli spazi fuori dalla numerazione. Ripristinato il controllo degli spazi in `playerNames`.
- Solo archivio finto, un comando per volta, Vitest con `--poolOptions.forks.maxForks=2 --no-cache`. Esclusi `test:guardie` completo, suite, build, `tsc -b`, audit, giri, browser, emulatore e Firebase reale. Nessuna installazione o file temporaneo del ritocco. Nessun git add o commit.
- Guardie pertinenti e destinatari, 41 prove verdi in sei file (`bugRegistryAreas`, `importCycles`, `localizedEntityTextScan`, `i18nParity`, `GMSessionManager.dono.dom`, `GMTreasurePanel`).
- `npm.cmd run check:delegato -- --no-tsc --allow "<25 percorsi del ritocco>"` senza audit, con le opzioni Vitest inoltrate tramite `NODE_OPTIONS` per il singolo comando. Verdi 33 file principali, il file isolato delle quote e la fixture QA. Tutte le 13 prove viste rosse sono passate. ESLint su 22 file senza errori o nuovi avvisi, un avviso preesistente. Riga finale integrale `ESITO: VERDE`.
- Registro ricontato con 1.720 righe. Restano da verificare visivamente a 1440 e 375 px le diciture degli alleati senza nome e l’avviso di consegna di K@ra con il solo archivio finto.

## Primo intervento · 75107dde4

Le sezioni seguenti documentano il primo intervento e le verifiche di allora. Per il filtro dei nomi, la cronologia e il mittente delle monete vale il ritocco sopra.

Implementato sul ramo `claude/codex-nome-tavolo`. Le 18 prove di regressione viste rosse sono verdi, compreso il caso aggiunto nel giro di critica. Nessun git add o commit.

## Test visti rossi prima del fix

I primi 14 casi in sette file hanno fallito prima del codice. Sono poi falliti anche i tre casi aggiunti per presenza, iniziativa e vendita. Gli stessi 16 casi principali sono passati in 52,75 s e i 10 test delle monete in 18,28 s.

- B2000 · `GMSessionPage.tavolo.dom.test.tsx` › ingresso da menu e da join senza pubblicare l’indirizzo dell’account.
- B2001 · `SessionSheetSwitch.test.tsx` › riscritta per richiesta esplicita la prova che esigeva prima e-mail e poi uid senza nome Google. La nuova aspettativa è Spadaccino. Aggiunti i tre cambi con e-mail, uid e nome del vecchio PG nella copia locale.
- B2002 · `gmSessionOffers.test.ts` › la normale pubblicazione sostituisce email e nomi precedenti non validi anche in locale, la presenza da sola ripulisce il vecchio rollerName senza cambiare il PG.
- B2003 · `gmSession.test.ts` › il GM con una scheda salvata firma da GM e da giocatore usa il PG, la coda vecchia riparte col personaggio del tiro e senza email. `SessionPanelRolls.test.tsx` › registro senza nome con vecchia email mostra Player.
- B2004 · `GMSessionManager.dono.dom.test.tsx` › il personaggio è in evidenza e il nome Google resta secondario, omonimi e senza nome restano distinti anche con il primo offline, consegna al secondo. `GMSessionPage.tavolo.dom.test.tsx` › il tavolo legge Giocatore anche in iniziativa con un membro vecchio senza nome.
- B2005 · `GMTreasurePanel.test.tsx` › stessi nomi per monete, oggetti e riepilogo in it ed en. `gmSessionCoinGifts.test.ts` › la quota della vendita non porta un indirizzo come nome del mittente.

Nel giro di critica, `GMTreasurePanel.test.tsx` › B2005, il numero degli omonimi non collide con un nome già numerato, è fallito con due etichette diverse su tre. Ora la numerazione salta i nomi già presenti.

Adeguato anche `GMSessionPage.comandiGm.dom.test.tsx`. Il selettore trova il PG nel nome principale della riga. Una seconda aspettativa obsoleta richiedeva «Valeros (io)» e «Kyra (kyra)» con gli uid tra parentesi. Ora richiede «Valeros» e «Kyra» come da richiesta del 30/12. Restano i controlli sulla selezione, sulla quantità e sul destinatario effettivo. Ho individuato questa aspettativa leggendo il test dopo la prima correzione, senza una corsa rossa separata.

## File e comportamento del primo intervento

- `src/utils/sessionPlayerNames.ts` esclude le stringhe con @ e quelle uguali all’uid del membro dopo la rimozione degli spazi esterni. `characterName` resta il PG. `rollerName` del membro conserva il nome Google valido se disponibile, altrimenti il PG o la stringa vuota. Nei tiri nuovi vale il PG o GM. Nessun campo nuovo.
- `MainMenu`, `GMSessionPage` e `SessionSheetSwitch` preparano il membro. Al cambio di scheda si conserva un nome secondario valido dello stesso account, scartando anche la copia del vecchio nome del PG. Le viste private dell’account restano invariate.
- `gmSession` filtra il membro all’ingresso, in lettura e alla pubblicazione, anche nella cronologia del PG. Se il vecchio nome locale è un indirizzo o l’uid, anche presenza, uscita e segnale tattico sostituiscono la firma senza ripubblicare le statistiche. La ricevuta iniziale di registrazione resta solo una ricevuta. I vecchi tiri in coda usano i dati del tiro originale anche se il tavolo attivo è cambiato.
- `GMSessionManager`, `GMItemLibrary` e `GMTreasurePanel` usano l’elenco completo prima di filtrare i destinatari. Dettaglio solo se diverso dal nome principale. Il riepilogo dei tesori non salva il dettaglio Google. `SessionQueue` filtra il mittente dei doni, `GearSellSection` traduce il partecipante senza nome. `gmSessionCharacter` aggiorna il commento sul valore vuoto.

Altri lettori controllati: `SessionPanel` per registro e iniziativa, `SheetInitiativePanel`, `MobileInitiativePanel`, `GMMonstersPage` per i bersagli delle condizioni, `GMEffectApplyPopover` per gli effetti, `allyOffersValidation` e `tacticSignal` per i nomi dei PG. `HomePage`, `CharacterListPage`, `ResponsiveLayout`, la sezione account del menu e «Connesso come» sono personali. Nessun cambiamento alle regole Firestore.

## Comandi eseguiti nel primo intervento

Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. I test dei doni in monete usano la configurazione isolata.

- Controprova e regressioni dei lettori in 20 file mirati, 361 prove verdi in 87,03 s. Compresi i comandi GM e il caso del nome già numerato.
- Primo `check:delegato` rosso per il gruppo principale. Riprodotto a parte `SessionPanel.nomiItaliani.dom.test.tsx` › FL-A3, che attendeva «Avventuriero sconosciuto» e riceveva «Giocatore». Aggiornato il ripiego secondo la richiesta e aggiunto il controllo esplicito sul nome nel registro. Resta il controllo del valore vuoto sul dispositivo del giocatore.
- FL-A3 verificato di nuovo insieme alle altre 14 prove del file, tutte verdi. Il secondo controllo ha segnalato zero prove raccolte per `GearSellSection.divisa.dom.test.tsx`. Mancavano `fast-check` e `pure-rand` in questo worktree. Ho verificato le versioni 5.0.1 e 8.4.2 contro il lockfile e usato la copia di `../doppio-1-codex/node_modules` in sola lettura. La configurazione provvisoria estendeva quella del progetto con un solo alias per `fast-check`. Esbuild non poteva leggere la configurazione nello scratchpad, quindi l’ho usata nel `node_modules` locale. Ho eliminato entrambe le copie temporanee.
- `npm.cmd run check:delegato -- --no-tsc --allow "<28 percorsi della modifica>"`, senza audit, sul lavoro non committato. 27 file principali e 1 isolato verdi, fixture QA verde, chiavi allineate, ESLint senza errori o nuovi avvisi su 25 file. Nessuna prova del banco o dell’emulatore fra i file cambiati. Riga finale integrale `ESITO: VERDE`.
- Gli script di chiusura non inoltrano tutte le opzioni a Vitest. Per `test:guardie` e `check:delegato` uso `NODE_OPTIONS` limitato al singolo comando per passare `--no-cache` e fissare `maxForks=2` ai processi Vitest interni. Nessuna modifica agli script del progetto.
- test:guardie: verde in 495 s, una sola esecuzione di `npm.cmd run test:guardie -- --skip-audit`. Gruppo principale con 106 file verdi, 6.368 prove superate e 33 saltate. Gruppo isolato con 3 file verdi e 15 prove superate. Dati generati invariati.
- `git diff --check` verde. Registro ricontato con 1.716 righe.
- `Get-CimInstance` negato dal sandbox. Come da `docs/lezioni/shell-comandi.md`, controllati i processi Node con più letture di `Get-Process` per CPU, memoria e orario di avvio.

## Checklist

Per il ritocco valgono le verifiche riportate sopra. Il controllo degli omonimi ha intercettato il caso degli spazi e la prova della vendita verifica sia le quote sia il singolo addebito degli oggetti. La lista seguente riporta il primo intervento.

1. **Rosso prima del fix** · Sì per i nuovi casi. Le aspettative preesistenti sono documentate sopra.
2. **Stringhe EN e IT** · Sì, chiave esistente `character.player` provata in entrambe le lingue.
3. **Nomi inglesi** · Sì, ripiego deciso da chi legge.
4. **Slug e id Foundry** · Non applicabile, identità dei membri.
5. **Livello** · Non applicabile, nessuna soglia.
6. **Pannello situazionale** · Non applicabile, nessuna spunta.
7. **Inventario** · Non applicabile, nessun valore derivato aggiunto.
8. **Desktop e mobile** · Sì per i lettori dell’iniziativa, misure visive da ricontrollare.
9. **Doppia applicazione** · Non applicabile alle regole. In vista il nome secondario uguale al primario scompare.
10. **Report e codice** · Verificati con ricerche sui lettori e sui test.
11. **Manuale** · Non applicabile, scelta di riservatezza dell’utente.
12. **Giro di critica** · Sì, trovata la collisione con un nome già numerato.
13. **Estensioni ad altri oggetti** · Non applicabile, nessun cambiamento ai dati di gioco.
14. **Prove di area** · Test mirati e controlli di chiusura elencati sopra.
15. **Percorsi del dato** · Sì, ingressi, cambio, pubblicazione, presenza, tiri, coda e doni.
16. **Collisioni e doppioni** · Sì, numero per nome sull’elenco intero. Chiave React e destinatario restano l’uid.

## Da ricontrollare nel browser

Solo con archivio finto, a 1440 e 375 px. Nessun CSS modificato. Letta la lista finale di CSS-MAPPA.

- Con la preparazione di `GMSessionManager.dono.dom.test.tsx` B2004 aprire Sessione → Giocatori → Dai oggetto su Seelah #2. Controllare che la finestra mostri Seelah #2, Giocatore #1 e Giocatore #2 senza tagli, con la sola Seelah #2 selezionata.
- Con i membri di `GMTreasurePanel.test.tsx` B2005 aprire Tesoro e confrontare le caselle delle monete con la tendina dell’oggetto. Attesi Giocatore #2, Kyra #1, Kyra #2 (Anna). Ripetere in inglese con Player #2.
- Con la preparazione di `GMSessionPage.tavolo.dom.test.tsx` B2004 aprire l’iniziativa dal GM e dalla scheda di Kyra anche su telefono. La riga senza nome mostra Giocatore e totale 0. Controllare il registro dopo un tiro del membro.

## Non verificato

Nessun browser, servizio reale, app pubblicata, suite completa, build, controllo completo dei tipi, audit o giro del banco. Le modifiche non cancellano i documenti storici da remoto. Un client già aperto sulla vecchia versione continua a usare il proprio codice fino al ricaricamento.

## Decisioni richieste

Nessuna.

## Candidato strumento

Il riepilogo di `check:delegato` tronca l’uscita dopo le prime 40 righe. Riportare per prime le prove fallite e i file con zero prove raccolte renderebbe visibili i problemi anche con i messaggi di avvio del gioco.
