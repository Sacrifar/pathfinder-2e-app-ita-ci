# QA 28 D – ricontrollo della sessione

## Esito

27 dicembre 2026. Correzioni B1261–B1268 su `claude/codex-qa28-d`, base `b10e98d32`. Aggiornati BUG-REGISTRO e MAPPA-APP §2.10. Nessun commit, push o PR.

## File e comportamento

B1261. Nel pacchetto installato di Firestore la lettura senza rete restituisce `unavailable`. La transazione riceve lo stesso codice quando manca la connessione e `deadline-exceeded` alla scadenza della richiesta HTTP. `sessionFeedback.ts` riconosce entrambi insieme al timeout dell'app. Restano distinti i permessi e il codice mancante.

Altri lettori controllati: MainMenu, GMSessionPage, GMSessionManager e DeleteSessionControl. L'eliminazione ha messaggi e stato di ripresa propri.

B1262. `useSessionEntry` ricorda l'azione a cui appartiene l'avviso. `SessionAlert` compare accanto al comando e scorre solo quanto serve per portare il testo in vista. Gli errori delle operazioni a tavolo aperto restano separati. Lo stesso avviso serve nel Menu e in eliminazione.

B1263. La scadenza libera i comandi dopo 20 secondi. La conferma della scrittura è legata alla scelta in `gmSession`, indipendentemente dal timer. Un nuovo ingresso, la disconnessione, il cambio di account e lo scarto del promemoria impediscono l'attivazione tardiva. L'identificativo della registrazione evita che una lettura di un vecchio membro omonimo venga presa per conferma. La conferma valida pulisce anche l'errore nel Menu. Solo il GM può cancellare fisicamente un membro secondo `firestore.rules`, lasciato invariato.

B1264. Il battito di presenza, i tiri in coda e i segnali tattici scrivevano in console prima della verifica o senza farla. Passano da `reportSessionWriteError`. Per gli ascolti il controllo del membro poteva rispondere dalla cache, anche a espulsione avvenuta. `isRemovalFailure` verifica il server e controlla che il destinatario sia ancora al tavolo prima di segnalare. Il diniego a membro presente resta un errore.

B1265. La decisione dell'11 novembre riguarda disconnessione e uscita dall'account. Il GM che rimuove un membro elimina il totale a mano e quello conservato ma i tiri restano nel registro. Nei nuovi tiri di iniziativa di un giocatore `shareSessionRoll` trasmette l'id della scheda. `gmSessionLogic.latestInitiatives` seleziona il tiro di quel personaggio anche se cambia nome. Per i vecchi tiri usa il nome se disponibile. `clearSessionRolls` conserva l'id nella transazione di pulizia. Gli altri lettori sono `SessionPanel`, `SharedInitiativeTable`, `SheetInitiativePanel`, `MobileInitiativePanel`, `SessionQueue`, `SessionSheetSwitch`, `gmRollSecrets` e i due pannelli GM.

B1266–B1268. Aggiunto spazio nei riquadri del Tesoro. In Vendita, quando manca un oggetto con prezzo, la frase può andare a capo e non ci sono comandi disabilitati per aggiungerlo. Nel Menu il pulsante può passare alla riga successiva.

## Test visti rossi prima del fix

- B1261. In `GMSessionPage.tavolo.dom.test.tsx` i quattro casi «senza rete anche al secondo tentativo» e «transazione scaduta dal lato SDK» mostravano il testo tecnico. Stesso errore in `MainMenu.ingresso.dom.test.tsx` nella prova «senza rete dice che non è riuscito». Aggiornato l'atteso per richiedere il testo di connessione del brief anche nel Menu.
- B1262. Nei quattro casi della pagina mancava l'avviso accanto al pulsante, anche dopo la correzione del testo.
- B1263. «registrazione scaduta» lasciava il giocatore fuori alla conferma o il membro in elenco dopo uscita, cambio di tavolo o di account. Nel Menu mancava «Sessione attiva». La controprova con secondo ingresso identico era già verde.
- B1264. «rimosso mentre un suo tiro parte» registrava il diniego in console.
- B1265. «un altro PG dopo la rimozione» mostrava Merisiel 9 anziché 0, anche pulendo il registro dopo il rientro.
- In `gmSessionDeleted.test.ts` erano rossi anche «il membro espulso ancora in cache» e «la presenza rifiutata dopo la rimozione». In `gmSessionLogic.test.ts` la prova fra omonimi dava 22 invece di 14.
- B1266–B1268. Riprodotti in Chromium prima delle modifiche, con misure nella sezione CSS.

## Giro di critica

In `GMSessionPage.tavolo.dom.test.tsx`, «il secondo tentativo identico senza rete conserva la conferma in coda» perdeva la conferma a causa di una seconda lettura. «Un tentativo superato non cancella dal tavolo il PG disconnesso» sostituiva Valeros con PG. Ora la stessa richiesta riusa la scrittura in sospeso. La prima scrittura aggiunge al documento dell'account solo una ricevuta con i tempi del server. La conferma valida pubblica la scheda, cancella le vecchie CD facoltative assenti e il segnale tattico e attiva il tavolo. Nel caso scaduto «cambia PG» e «cambia codice» entravano ancora se il giocatore aveva modificato il modulo senza premere di nuovo il pulsante. La modifica ora annulla la scelta in sospeso.

Nel giro isolato «un giocatore non entra in un tavolo in eliminazione» ha trovato il caso di due identificativi assenti confrontati come uguali. Ora il riuso richiede una registrazione esistente.

## Misure CSS

Letto docs/CSS-MAPPA.md, inclusa la lista «Prima di toccare un CSS». `gm-item-library.css` contiene già le regole del Tesoro. `desktop.css` è caricato anche dal Menu e dai due pannelli GM. Ospita lo spazio di scorrimento degli avvisi, il campo del Menu e le regole di Vendita riusate nel caso vuoto. Nessuna modifica alle regole del fuoco.

Chromium su 127.0.0.1, porta 5194, con `scripts/qa/sessione-finta.mjs`, sei moduli sostituiti su sei, richieste esterne bloccate. Scatti mirati e `getBoundingClientRect()` nello scratchpad a 1440×900 e 375×812. Il set standard di scatti non apre questi moduli. Per provocare gli avvisi, le funzioni simulate di ingresso, creazione ed eliminazione rifiutano con `missing`. Per Vendita, fixture `O3S1-comandante-offerta-L5` con un oggetto personalizzato di prezzo zero.

| Elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Menu, `.main-menu-sidebar` | 320×900 | 320×900 | 320×812 | 320×812 |
| Menu, `.menu-session-entry input` | 164×44 | 295×28 | 162×44 | 295×44 |
| Vendita, `.gear-sell-add` vuoto | 874×49 | 874×18 | 351×101 | 351×18 |
| Tesoro, `.gm-treasure` | 760×1303 | 760×1399 | 319×1612 | 319×1708 |
| Primo fieldset | 760×499 | 760×547 | 319×579 | 319×627 |
| Fieldset annidato | 756×26 | 732×50 | 315×26 | 291×50 |
| Secondo fieldset esterno | 760×273 | 760×297 | 319×280 | 319×304 |
| Terzo fieldset esterno | 760×390 | 760×414 | 319×516 | 319×540 |
| /join, `.gm-session-card` giocatore in errore | 952×529 | 952×626 | 319×727 | 319×760 |
| /join, avviso di ingresso giocatore | 952×24 | 910×21 | 319×24 | 289×21 |
| Pannello GM, `.gm-session-card` in errore di ingresso | 760×353 | 760×382 | 319×552 | 319×505 |
| Pannello GM, avviso di ingresso | 718×24 | 718×21 | 289×48 | 289×21 |
| /join, avviso di eliminazione | 875×107 | 910×21 | 236×41 | 289×42 |
| Pannello GM, avviso di eliminazione | 368×20 | 718×21 | 289×39 | 289×42 |

Il segnaposto misura 191 px, ora ha spazio anche con gli 8 px per lato. Prima la tendina di Vendita a 375 misurava 351×49 per 300 px di testo più 32 px di spazio interno, bordi e freccia. Ora la frase intera occupa una riga e può andare a capo. I quattro riquadri del Tesoro passano da 0 a 12 px di spazio interno, con spazio anche ai lati dei titoli. Nessuno sforamento orizzontale misurato nei riquadri.

A 375, ordinata iniziale e finale degli avvisi in px, senza scorrere a mano dopo il clic. La barra fissa inizia a 740 in /join e a 752 nel pannello GM.

| Operazione | Prima | Dopo |
|---|---|---|
| /join, ingresso giocatore | 1044–1068 | 707–728 |
| /join, creazione senza GM | 672–696 | 474–495 |
| /join, ingresso GM | 672–696 | 524–545 |
| /join, creazione GM | 672–696 | 281–302 |
| /join, eliminazione | 540–581 | 597–639 |
| Pannello GM, ingresso | 816–864 | 707–728 |
| Pannello GM, creazione | 816–864 | 512–533 |
| Pannello GM, eliminazione | 629–668 | 655–697 |
| Menu, ingresso | senza ruolo alert, non misurato | 580–601 |

Nel Menu a 1440 il nuovo avviso misura 295×21 a quota 381–402. A entrambe le larghezze gli avvisi di creazione, ingresso ed eliminazione sono visibili accanto al proprio comando.

## Verifiche

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite di tempo. In questo worktree manca `fast-check`. Configurazioni temporanee per leggere in sola lettura la versione 5.0.1 da `doppio-1-codex`.

- Primo giro di sessione, Menu, Vendita e `importCycles`, 34 file e 732 prove superate in 479 s. Dopo il primo riesame, 54 prove mirate superate su pagina e Menu.
- Con `vitest.isolated.config.ts`, 67 prove superate e un fallimento con un errore asincrono. Dopo la correzione ripetuti `gmSessionDeleted` e `gmSessionRemoved`, 42 su 42. Ultimo esito dei sei file, 68 superate, inclusi `App.gameDataGate`, `gameDataModuleScan`, `useDiceRollerOutcome` e `gmSessionCoinGifts`.
- `gmSessionDelete.emulator.test.ts` con `vitest.emulator.config.ts`, 12 prove superate in 24 s. Emulatore locale, Java 25, progetto demo, regole invariate, emulatore fermato.
- TypeScript mirato con `tsc -p` su 15 file TS e TSX, dipendenze e dichiarazioni (ES2022, DOM, DOM.Iterable). ESLint sugli stessi 15 file. Entrambi puliti.
- Importatori, percorsi collegati, `src/i18n`, `italianLiteralPropsScan`, `src/styles`, `storageWritesScan`, `bugRegistryAreas` e fixture QA. Passati 227 file in 499 s, 5.792 prove superate e 32 saltate da `qaFixtures`. Incluso `AuthContext.app.dom.test.tsx` con 106 prove. Il filtro ha ripetuto `gmSessionCharacter.test.ts` del primo giro.
- Ripetuti sulle ultime modifiche `GMSessionPage.tavolo.dom.test.tsx` (248 prove), `MainMenu.ingresso.dom.test.tsx`, `gmSessionLogic.test.ts`, `gmSession.test.ts` e `importCycles.test.ts`. Tutte le 414 prove superate in 185 s.
- Con `vitest.audit.config.ts` solo le guardie `testoItLib`, `testoIt` e `testoItEn` in modalità normale. Superate 83 prove, quattro saltate in 161 s.

Ultimo esito di ciascun file, senza ripetizioni, **270 file, 6.687 prove superate, 36 saltate, nessun fallimento**. Rimosse le due configurazioni temporanee.

## Checklist

1. Sì, test rossi e misure prima delle correzioni indicati sopra. Il secondo clic identico con rete disponibile è una controprova.
2. Sì, riusate le chiavi italiane e inglesi esistenti. Italiano verificato nel DOM e in Chromium.
3. Sì, gli errori di rete mostrano il testo di connessione. Nessun identificativo tecnico aggiunto.
4. Non applicabile, nessun rilevatore di talenti od oggetti.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna riga situazionale.
7. Sì, in Vendita cambia solo la presentazione del caso vuoto. L'inventario non viene modificato.
8. Sì, scatti a 1440 e 375. Percorsi indicati sotto.
9. Sì, un solo tentativo di registrazione del membro se si riprova con la stessa scheda. Un solo totale per giocatore.
10. Sì, verifiche e ripetizioni distinte, con limiti nella sezione dedicata.
11. Non applicabile, comportamento del tavolo e dell'interfaccia. Nessuna nuova regola di gioco.
12. Sì, secondo tentativo senza rete, cambio di codice o personaggio, ritorno allo stesso account e tavolo in eliminazione.
13. Non applicabile, nessuna estensione del catalogo.
14. Sì, ricerca di moduli e importatori, guardie dei testi, CSS e cicli di importazione. Variazione dell'atteso nel Menu motivata sopra.
15. Sì, lettori di sessione e iniziativa indicati per difetto.
16. Sì, provati omonimi, nuovo tentativo, uscita e cambio di account con scrittura sospesa.

## Da ricontrollare nel browser

Con sessione finta, a 1440 e 375, in italiano e inglese.

- In /join e nel Menu digitare il codice di un tavolo, togliere la rete e premere Entra due volte aspettando lo sblocco. Controllare il messaggio anche nei pannelli GM, in creazione e nell'eliminazione con conferma.
- Con un giocatore disconnesso e il tavolo in cache, ritardare la scrittura oltre i 20 s. Ricollegare e guardare entrambi i lati. Ripetere cambiando codice, scheda o account durante l'attesa. Il vecchio tentativo non deve attivare il tavolo.
- Tirare l'iniziativa, espellere il giocatore mentre parte un tiro, controllare console e avvisi del giocatore. Rientrare con un'altra scheda e svuotare il registro. Il nuovo personaggio parte da zero.
- Nel pannello GM aprire Tesoro, nella scheda aprire il Menu e poi Equipaggiamento → Vendita senza oggetti con prezzo. Controllare riquadri, segnaposto e frase completa.

## Non verificato

Nessun login, backend reale, sito pubblicato o CI. In Chromium verificati posizione e dimensioni in italiano con errori simulati. La sequenza di rete e l'espulsione sono state provate con Firestore finto nei test, senza misurare la durata di singoli fotogrammi. La prova sull'emulatore riguarda le regole del file di test indicato. Nessuna suite completa, build, certificazione, verifica globale dei tipi o audit completo. `test:guardie` e `check:delegato` non eseguiti come script (durata n.a.) per rispettare la selezione mirata e `--no-cache`.

La conferma tardiva vale finché è aperta la pagina che conserva la richiesta. Dopo un ricaricamento è possibile riprovare. La ricevuta senza personaggio resta un documento in `members`, che le regole di accesso riconoscono per esistenza. Il giocatore non può cancellarlo. L'app lo esclude dal tavolo. La pubblicazione della scheda dopo la conferma usa la stessa coda degli aggiornamenti della presenza e ne segnala gli eventuali rifiuti. Per i vecchi tiri senza identificativo non si distinguono gli omonimi. I totali già salvati senza nome e senza identificativo restano associati all'account.

## Decisioni richieste

Nessuna per le modifiche locali. Per revocare anche l'accesso legato all'esistenza della ricevuta servirebbe intervenire sulle regole o farla cancellare dal GM.

## Candidato strumento

Nel banco della sessione, ripetere la stessa sequenza con consegna e conferma della scrittura separate, osservando contemporaneamente la riga del GM e la pagina del giocatore.
