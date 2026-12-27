# Seguiti 2 · Home e tavolo del GM

## Esito
Riprodotte e corrette le dieci voci, B1320–B1329. Ramo `claude/codex-seguiti-2`, senza commit, push o PR. Prove Playwright locali sulla porta 5195 con sessione finta. Sonde e PNG in `qa-codex/seguiti2`.

## File e comportamento
- B1320. Il selettore fisso della lingua scavalcava gli ultimi pulsanti. Ora segue il fondo della home che riserva spazio per account e lingua, anche quando deve scorrere.
- B1321. L’arrivo della conferma cambiava margini e spaziatura. Lo spazio è stabile per chi ha effettuato l’accesso. L’avviso con chiusura e doni si trova a fianco dell’account o sotto su telefono. A 812×375 e 1280×600 rimane sopra il titolo. Prima, durante e dopo, le coordinate del pacchetto coincidono nelle 14 combinazioni di lingua e finestra.
- B1322. Il modulo smontato non poteva mostrare il rifiuto. `gmSession.ts` conserva la risposta anche dopo la scadenza del modulo e segnala il rifiuto a `SessionQueueGate` e `SessionQueue`. Una richiesta invalidata non genera avvisi. La conferma e il rifiuto durano otto secondi e si possono chiudere. Testi in `en.ts` e `it.ts`.
- B1323. La ricevuta includeva sempre entrambi i timbri necessari per creare il membro. Ora il client legge anche il proprio membro alla richiesta. Se esiste, la ricevuta omette il timbro di creazione. Se il GM lo cancella prima dell’arrivo della scrittura, il server nega la ricreazione (`firestore.rules`, righe 53–72, invariate). Una nuova richiesta esplicita col codice può entrare. È una protezione per il rientro già avviato, non un divieto permanente. Il client non può distinguere una rimozione anteriore alla prima lettura del membro da un nuovo ingresso.
- B1324. La larghezza minima della riga comprendeva anche casella, numero e icone. Con una condizione i comandi restano accanto al punteggio e le condizioni possono andare sotto. A 1440 IT con Spaventato 1 il nome base passa da 70 a 229 px.
- B1325. I vecchi tiri senza ID riconoscevano solo il nome attuale. `gmSession.ts` conserva nel membro fino a dieci nomi precedenti dello stesso PG anche quando si ricollega. `gmSessionLogic.ts` li usa solo per tiri senza ID. Un altro PG inizia senza questi nomi. Resta il limite dei vecchi tiri fra omonimi.
- B1326. La nota si perdeva in due passaggi. `GMEncounterLibrary` la consegna con PF e CA e `addMonsterCopies` la inserisce in ogni copia. Il commento resta nei dati privati del GM.
- B1327. Nessun lettore mostrava le copie. In `GMMonstersPage` → Editor Bestiario, `GMDamagedCopies` mostra la raccolta, l’eventuale registro delle eliminazioni e la data. Scarica il testo grezzo in .txt senza interpretare il JSON. Conferma la cancellazione di una sola chiave, ricontrollando il proprietario. Nessun comando se non ci sono copie. I dati correnti e gli altri account restano intatti.
- B1328. In `monsterDisplay.ts` i dadi di durata in round restavano nel tiro, due congiunzioni non separavano i termini, una nota di sanguinamento sostituiva un tipo già espresso e la CD senza virgola impediva di riconoscere il persistente. Player Core p. 409, il sanguinamento è persistente. Qui si interpreta testo libero senza modificare la regola. «1d6 (bleed)» rimane persistente, «2d6+3 slashing (bleed)» resta tagliente. Nessun JSON di contenuto coinvolto.
- B1329. La selezione azzerava la bozza. `GMMonstersPage` rilegge l’elenco anche prima della notifica da un’altra scheda e chiede conferma per un altro mostro, Crea mostro e le altre due linguette. «Salva come nuovo» resta disponibile.

Altri lettori controllati: MainMenu, GMSessionPage, SessionLink, SessionQueueGate, SessionQueue, watchMembers, initiativeOrder, clearSessionRolls, addMonsterBatch, splitMonsterStats, CombatantStatsEditor, GMArchiveWarning e accountArchive. Per il danno, GMMonsterStatBlock usa la stessa analisi per tipo, formula iniziale, persistente, spargimento, critico e triplo. Aggiornate le mappe di app e CSS e il registro B1320–B1329. Le voci originali restano in seguiti-in-attesa.md.

## Misure CSS
Letto docs/CSS-MAPPA.md, inclusa la lista finale. In `components.css` vivono home e avvisi globali. In `gm-session.css` vive la tabella comune del GM. Misure dei riquadri in px, con conferma sulla home e Spaventato 1 in tabella.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .hero-minimal EN | 600×315 | 600×315 | 311×556 | 351×480 |
| Pacchetto EN | 182×69 | 182×69 | 311×69 | 320×64 |
| .language-toggle-btn EN | 115×53 | 115×53 | 115×53 | 115×53 |
| .gift-notice EN | 1416×68 | 512×68 | 351×68 | 351×68 |
| .gm-combatant-line IT | 710×44 | 710×75 | 329×171 | 329×171 |
| .gm-combatant-name-base IT | 70×17 | 229×17 | 81×35 | 81×35 |
| .gm-damaged-copy Mostri IT/EN | assente | 1254×59 | assente | 285×95 |
| .gm-damaged-copy registro IT/EN | assente | 1254×59 | assente | 285×119 |

Le righe delle copie sono in `gm-monsters.css`, caricato dall’editor. Contenitore 1288 e 319 px. Download del testo `{bad` identico a 375 in entrambe le lingue, due righe dopo Annulla e una dopo Elimina. Tracker EN a 1440 da 73 a 230 px di nome. A 375 resta 81 px. La sonda ha atteso anche la scadenza naturale della conferma a 375×812 in entrambe le lingue.

## Test visti rossi prima del fix
- Chromium, `probe.mjs prima`. A 375×667 EN il pacchetto finiva a y 644 e la lingua iniziava a 590. A 375×812 EN il pacchetto saltava da 643 a 577. A 812×375 e 1280×600 EN l’avviso iniziava a 219 e 444 contro fondo pulsanti 347 e 458. Tabella come sopra.
- `monsterDisplay.test.ts` › seguiti 2, sei casi rossi, compresa la variante DC in inglese.
- `GMSessionPage.tavolo.dom.test.tsx` › seguiti 2, rifiuto dopo la scadenza senza avviso e rimozione durante il rientro con membro ricreato.
- `GMSessionPage.tavolo.dom.test.tsx` › dopo la rinomina resta il tiro senza id. «Luna 0» anziché «Luna 19». Al giro di critica, altro rosso dopo Disconnetti e rientro. Ora le ricevute condivise conservano anche i nomi.
- `GMSessionPage.incontri.dom.test.tsx` › commento privato su entrambe le copie. Entrambi i campi erano vuoti.
- `GMStrumenti.archivi.dom.test.tsx` › copia illeggibile locale, zero righe invece di una. «Prima di abbandonare la bozza» rosso per ciascuna delle quattro destinazioni, nessuna conferma.

## Da ricontrollare nel browser
Usare solo sessione finta. Le condizioni di rete, le copie danneggiate e i tiri vecchi sono precondizioni della fixture. La rete controllabile è quella delle prove DOM del tavolo, non quella di produzione.

1. Home, `scenaGiocatore` di scripts/qa/sessione-finta.mjs con gm/bestiario.json. Aprire / in EN e IT a 375×667, 360×640, 320×568, 812×375, 375×812, 1280×600 e 1440×900. Scorrere fino alla lingua, aprire Pacchetto personalizzato, chiuderlo, cambiare lingua. Nessuna intersezione con Pacchetto o Pannello GM.
2. Stessa scena, sonda `probe.mjs finale`. Attendere «Sei entrato nella sessione.» e la scadenza a 375×812, usare la × nelle altre finestre. Pacchetto sempre a y 618 a 375×812. Nessun pulsante sotto il riquadro a 812×375 e 1280×600.
3. Fixture `ingressoDalMenu`, PG guerriero pg-io al tavolo finto ABCD1234 con scrittura sospesa. Menu → codice ABCD1234 → Entra → Torna alla home. Al rifiuto compare «Ingresso nella sessione non riuscito.», chiudibile una volta, nessun collegamento.
4. Fixture `openJoin`, Valeros scollegato. Entra nella sessione → ABCD1234 → Entra nella sessione → Home. Mentre la ricevuta è sospesa, il GM sceglie Rimuovi dalla sessione per Valeros e conferma. Alla ripresa, nessun membro e stesso avviso del punto 3. Ripetendo l’ingresso con il codice si legge «PG 0».
5. `scenaGM` della sonda con «Creatura delle profondità del castello incantato 1», Spaventato 1, PF 6/6 e CA 16. Pannello GM → Iniziativa a 375 o tavolo a 1440. A 1440 il nome base ha almeno 229 px. Espandere la riga per leggere il nome intero e il numero.
6. Fixture del test «dopo la rinomina», pg-io Valeros con iniziativa 19 senza ID. Rinominare in Luna → Disconnetti → rientrare con ABCD1234. Il GM sceglie Pulisci tiri. «Luna 19» prima e dopo.
7. Fixture `preparaAgguato` con Orco e Fabbro. Incontri → Agguato → Avvia nella sessione. Espandere Orco 1 e Orco 2, leggere «di guardia» in Commento. Sul Fabbro il campo è vuoto. Il giocatore non vede la nota.
8. Fixture copie di `probe.mjs finale`. Editor Bestiario → Copie illeggibili su questo dispositivo (2) → Mostri → Scarica. File .txt con `{bad`. Elimina → Annulla lascia due righe, Elimina → conferma lascia solo il registro della Libreria oggetti.
9. Guerriero goblin di `scripts/qa/gm/bestiario.json` senza condizioni. Editor Bestiario → Attacchi → primo attacco → Formula danni e tipo → Scrivi a mano. Inserire una formula alla volta e premere Tira danno e, se presente, Danno persistente. Con «1d8+4 tagliente con 1d4 round» si tira 1d8+4. Con «1d8+4 slashing with 1d6 bleed» o «1d8+4 tagliente più 1d6 fuoco (persistente CD 15)» iniziale 1d8+4 e persistente 1d6. Con «1d8+4 tagliente più 1d4 sanguinamento ed altri 1d6» iniziale 1d8+4+1d6 e persistente 1d4. «2d6+3 slashing (bleed)» dà il solo 2d6+3.
10. Editor Bestiario, due finestre con Orco e un secondo mostro. Rinominare il secondo in Bozza e, nell’altra finestra, eliminarlo. Nella prima scegliere Orco, Crea mostro, Archivio creature o Tavolo di Gioco & Combattimento. Annulla conserva «Bozza» e «Salva come nuovo». Conferma cambia selezione.

## Checklist
1. Sì, rossi e misure elencati sopra.
2. Sì, testi IT ed EN.
3. Sì, etichette delle copie localizzate senza chiavi di storage.
4. N.a. per slug e ID Foundry.
5. N.a. per livello.
6. N.a. per pannello situazionale.
7. N.a. per inventario.
8. Sì, home, tavolo ed editor a 1440 e 375. Schede PG escluse.
9. Sì, dadi persistenti e iniziali separati.
10. Sì, verificati file e comportamenti sul diff.
11. Sì, Player Core p. 409 per il sanguinamento. Nessuna modifica alle regole dei critici o alle durate.
12. Sì, rientro dopo rimozione e dopo rinomina, rigetto a coda fredda, annullamento della cancellazione.
13. N.a. per estensioni a oggetti.
14. Test mirati e controlli riportati sotto.
15. Sì, lettori elencati sopra.
16. Sì, controllati identità del personaggio, account, copia numerata e chiavi delle copie.

## Comandi eseguiti
- `QA_PORT=5195 node <scratchpad>/seguiti2/probe.mjs` nelle fasi prima, dopo e finale. Chromium e Vite chiusi in ogni giro. Nessun ascolto residuo su 5195.
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. 513 test verdi in 18 file in 242 s, inclusi i 268 del tavolo, i nove di `importCycles.test.ts`, i controlli del registro e degli stili, le prove di formule, tipo e triplo dello statblock e quelle della libreria incontri. Le prove precedenti sui singoli difetti si sovrappongono a queste e non si sommano.
- `tsc -p <scratchpad>/seguiti2/tsconfig.json --pretty false` sui 14 file TS/TSX, con configurazione del progetto, dichiarazioni e prova del manifest. Verde. Senza la prova del manifest mancavano le dichiarazioni ES2022 usate dalle dipendenze.
- `npm run check:delegato -- --base e7e8a1ef0 --no-tsc --allow …` sui 21 file del lotto, senza audit. Verde, inclusi ESLint sui 14 file TS/TSX, parità IT/EN, fixture QA e 13 file di test collegati. Il precaricamento di `flags.cjs` dallo scratchpad applica anche qui il limite di due processi Vitest e disabilita la cache. TypeScript mirato eseguito separatamente.
- test:guardie non eseguito. Nessuna PR prevista dal brief. Import e controlli mirati eseguiti separatamente.

## Non verificato
Nessun login, backend reale, telefono fisico, build, suite completa, audit o tsc -b completo. Le gare fra scritture sono provate con Firestore finto. Le prove Chromium usano misure e scatti mirati del kit, senza passare dalla scheda del personaggio.

## Decisioni richieste
Nessuna. I dieci nomi limitano la dimensione del documento del membro. Il recupero dei tiri senza ID richiede che la rinomina sia pubblicata dal client aggiornato.

## Candidato strumento
Nel controllo degli avvisi, confrontare anche le coordinate dei pulsanti prima, durante e dopo la scadenza, includendo il formato orizzontale 812×375.
