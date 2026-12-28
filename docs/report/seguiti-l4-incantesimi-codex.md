# Seguiti L4 — incantesimi, libri e finestre di classe

## Correttivo dopo la revisione

Ramo `claude/codex-seguiti-l4-fix`, base `2f6a3a2c0`. Corretti i rilievi 1, 3, 4, 5, 6 e 7, le quattro prove CI e B1392. Nessun rilievo non riprodotto. Nessun commit, push o PR. Il rilievo 2 sulla Classe Doppia è escluso dal brief. Le sezioni sul primo lotto più sotto documentano lo stato alla base.

- Rilievo 3, B1387. Prima, una Paura imparata anche al 3° lasciava 2/3 e spazio a penna. Ora `entryLines` usa i posti occupati di `mainSpellRepertoire.placesAt` tramite `knownCount`. La deduplica riguarda i nomi. Per il dato incoerente della vecchia prova (4 posti su 3) resta il ripiego sulle righe compatte. `PrintPage4.pagination.dom.test.tsx` ha mostrato 2/3 prima, poi 3/3 e due nomi seguiti subito dal grado successivo. Player Core p. 107, Supremo Eclettismo rende distintivo l'intero repertorio.
- Quattro rossi CI riprodotti. `cambioClasse` ora assegna Evoluzione Arcana dopo aver imparato Freccia Acida, stesse attese sui gradi 2 e 3. `libroBardoConfini` conserva le tre voci del libro e attende solo Lenire e Servitore Fantasma in preparazione. `PrintPage4.pagination` verifica la ripresa esatta del titolo o grado, senza contatori, davanti a una riga di contenuto. La controprova rifiuta incantesimo ripetuto, titolo doppio e contatore ripetuto. `prerequisites.baseline.json` perde solo la riga 216, unico scarto confermato da `prerequisites.audit.test.ts`.
- Vitest senza cache, un fork. 77 prove verdi nei tre file DOM e `printSpellPage.test.ts`, più 7 nella singola prova dei prerequisiti con `AUDIT_OUT` nello scratchpad dopo il blocco di scrittura nella cartella standard.

- Rilievo 1, B1380. In `magusSpellstrikeStrike.test.ts` Paura e Colpo Tonante della stessa Dedizione al 1° erano offerti insieme con un solo slot libero. Anche due Paure consumavano un solo slot e segnavano l'uso giornaliero del Doppio Colpo. `getSpellstrikeOptions` ora riserva il primo lancio su una copia per il secondo menu di `SpellstrikeRow` e per la selezione salvata. Due slot permettono entrambi i lanci. Altro grado, altra fonte e trucchetti conservano la propria disponibilità. Il limite totale di grado 10 e l'uso giornaliero restano quelli di Impossible Magic p. 16, azione Double Spellstrike del Magus al 19°.
- Rilievo 4, B1389. `seguitiL4.test.ts` ha mostrato entrambe le posizioni accese in entrambi gli ordini e dopo il caricamento. `stanceState.ts` centralizza il riconoscimento e lo spegnimento da Guardiano, Monaco, Guerriero, barra dei Colpi, pannello situazionale e Cascata. Comprende lo stato precedente del Magus. Le altre spunte restano accese. Player Core p. 139 e Impossible Magic p. 12, la nuova posizione termina la precedente. La descrizione di Cascata e il tratto dell'azione la identificano come posizione.
- Rilievo 5, B1381. Le azioni di scambio erano adiacenti e la riga di preparazione era esclusa da Tab (`lotto2jDettaglio.dom.test.tsx`, −1). La riga in `EsotericPolymathModal` espone ruolo e stato, inoltra Invio e Spazio al clic e ignora la ripetizione del tasto. Il test conta una chiamata per gesto. Lo scambio e la selezione restano comandi distinti.
- Rilievo 6, B1391. La ricerca nelle classi dei componenti non trova più utenti di `relinquish-overview`, `relinquish-status` o `relinquish-section`. Rimossi i cinque selettori compresi attivo e inattivo, lasciando quelli condivisi del famiglio e della guida eterna. In `types/character.ts` il campo è documentato come stato precedente da migrare. La prova `classiCondiviseModali` ha rilevato la diminuzione da 83 a 78, ora fissata come nuovo massimo.
- Rilievo 7, B1382. Prima `libroBardoConfini` mostrava solo Servitore Fantasma e `esotericPolymath.test.ts` perdeva la scelta e la riga in stampa. Preparazione, lettura, ricalcolo e finestra ora escludono solo il trucchetto già nel repertorio. La prova del libro di un solo trucchetto in `lotto2jDettaglio` ora fornisce esplicitamente Frastornare fra i noti, mantenendo le attese 1 e 0. La prova complementare verifica libro vecchio, scelta, chiusura, riapertura, stampa e riposo. Player Core pp. 101 e 230, Cultore dell'Esoterismo permette una formula del libro anche se manca dal repertorio, fino ai preparativi successivi. Imparare un Incantesimo comprende i trucchetti. Nessuna modifica al catalogo Aggiungi.

### Giro di critica e prove rosse

- B1392. Nel percorso delle preparazioni del Magus una Palla di Fuoco salvata come `fireball` dava due modificatori e nessuna spesa. Con slug e ID, una sola delle due preparazioni risultava spesa. Il nuovo test di `magusSpellstrikeStrike` copre le due sequenze. Ora scelta e spesa risolvono entrambe le forme tramite `getSpellByStoredId`.
- `sf2Qa2R2` ha rilevato la perdita della Posizione del Drago al ritorno al livello 14. `CharacterSheetPage.seguitiG4` ha rilevato la perdita della posizione di classe prima di Fine incontro. Nelle schede vecchie manca un orario comune. Al conflitto si conserva una posizione in ordine Monaco, Guerriero, Cascata, Guardiano, ultima spunta manuale. Se barra e modale rappresentano la stessa posizione si conservano entrambi. Nel gioco corrente prevale sempre la nuova attivazione.

Altri lettori controllati: `getSpellstrikeSelections`, `getSpellstrikeStrikeModifiers`, `spendSpellstrike`, `getActiveStrikeStance`, `getDerivedToggles`, `situationalDuration`, `prepareStoredCharacter`, `getSpellPrintData`, `layoutSpellPage`, `polymathPreparation`, `restPolymathBook`. Percorsi aggiornati in MAPPA-APP.

## Misure CSS

Letto CSS-MAPPA, inclusa la lista finale. In `esoteric-polymath.css` le regole del modale gestiscono lo spazio di `.esoteric-swap-actions`, il bersaglio sul telefono e il focus della riga. In `animist-modal.css` sola rimozione degli stili dismessi. Chromium con sessione finta su localhost 5194, IT ed EN, zero errori di pagina e zero eccedenza orizzontale nei modali. Misure in pixel.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Pulsanti IT | 134×37, 175×37 | invariati | 148×44, 195×44 | entrambi 285×44 |
| Pulsanti EN | 112×37, 116×37 | invariati | 123×44, 128×44 | entrambi 285×44 |
| Spazio fra pulsanti IT ed EN | 0 | 8 | 0 | 8 |
| Riquadro IT | 466×101 | 466×101 | 319×169 | 319×177 |
| Riquadro EN | 466×101 | 466×101 | 319×125 | 319×177 |
| Prima riga IT ed EN | 466×179 | 466×179 | 319×223 IT, 319×199 EN | invariata |
| Animista, selettori eliminati | assenti | assenti | assenti | assenti |

Le quattro coppie di immagini di Pratica Animica hanno gli stessi hash prima e dopo. A 375 in entrambe le lingue, Tab dopo l'ultimo pulsante raggiunge Paura. Invio, Tab e Spazio sulla seconda riga, clic sulla terza portano il totale degli aggiornamenti a 1, 2 e 3.

### QA del correttivo

Sonde, personaggi e scatti in `scratchpad/qa-codex/seguiti-l4-fix`. Dal worktree, `node "<cartella QA>/server.mjs" dopo` avvia il server locale e lo chiude con il browser. Le sonde montano i componenti dell'app. Le ricette seguenti partono dalla scheda aperta.

| Voci | Personaggio e passi | Atteso |
|---|---|---|
| 1 | `magus.json`, Armi → Doppio Colpo Magico attivo → Paura del Mago al 1° nel primo menu. Aprire il secondo. | Volontà CD 40. Nel secondo menu nessuna Paura né Colpo Tonante del Mago. Rimane il trucchetto Frastornare al 10°, soggetto al limite di grado totale. |
| 3 | `bard20.json`, stampa → Incantesimi → grado 3. | 3/3, Lentezza e Velocità, poi direttamente il grado 4. Paura stampata una volta al 1°. |
| 4 | `magus.json`, attivare Cascata Arcana dal pannello situazionale, poi Posizione della Gru in Armi. Riaccendere Cascata Arcana, salvare e riaprire. | Con Ala della Gru la Cascata è spenta. Alla riattivazione della Cascata il Colpo della Gru scompare e resta assente dopo la riapertura. Per la posizione del Guardiano usare anche la prova di ricalcolo L4.10. |
| 5, 7 | `bard.json`, Incantesimi → Cultore dell'Esoterismo → Preparazione giornaliera. Tab dopo Sostituisci Benedizione, Invio, Tab, Spazio. Clic su Frastornare, chiudere e riaprire. | Due pulsanti distanti 8 px. Prima Paura, poi Benedizione, infine Frastornare selezionato anche alla riapertura. Il riquadro di scambio sparisce alla prima scelta. |
| 6 | `animist.json`, Animista → Pratica Animica. | Zero pulsanti Cedere il Controllo nel modale. Per la migrazione ripetere L4.12 sotto. |

### Verifiche del correttivo

- `npm.cmd run check:delegato -- --base 2f6a3a2c0 --no-tsc --allow "<29 percorsi del correttivo>"` verde. ESLint su 23 file senza problemi, fixture QA e 18 file di test vicini verdi. `one.cjs` nello scratchpad impone anche alle chiamate interne un solo fork e nessuna cache. Nessun audit generale. `git diff --check` pulito.
- Tipi separati sui 23 file modificati con il compilatore TypeScript e `types.mjs`. Con le librerie ES2020 del progetto restano quattro TS2550 per `.at()` in `classiCondiviseModali.test.ts` alle righe 323, 449, 502 e 546, tutte invariate rispetto a HEAD. L'unico cambio in quel file è il tetto alla riga 158. Con `--es2022` nella sola sonda, zero errori. Nessun cambio al tsconfig.
- `node "<cartella QA>/server.mjs" dopo magus` ha confermato il secondo menu IT ed EN, a 1440 e 375, e il blocco di stampa 3/3 senza righe vuote. Totale 22 scatti incluse le prove del Bardo e dell'Animista. Server e browser chiusi.

- 141 prove verdi su nove file nel gruppo Colpi, posizioni, effetti di turno e cicli d'importazione. Il giro sui lettori vicini ha eseguito 1.071 prove, di cui cinque rosse in quattro file. Oltre al caso dello slug e al tetto CSS, sono i tre scenari di posizione descritti nel giro di critica.
- Descrizioni Foundry lette per Colpo Magico, Doppio Colpo Magico, Cascata, Gru, posizioni del Guardiano, i tre talenti del libro ed Evoluzione Arcana. Per il Magus il testo aggiornato di Impossible Magic coincide con Foundry. Il vecchio privilegio omonimo di Secrets of Magic p. 41 ha un effetto diverso.
- Dopo le correzioni, 257 prove verdi in nove file, inclusi i quattro sopra, i cicli d'importazione, il registro, Colpo Mistico, i confini del libro e `seguitiL4`. I conteggi dei giri si sovrappongono.
- Il kit ha bloccato le richieste esterne. In console restano una risorsa non caricata e l'avviso sul metadato mobile, sia prima sia dopo. Nessuna eccezione JavaScript.

### Checklist del correttivo

1. Rosso iniziale sì, compresi i casi del giro di critica. Per la rimozione CSS verifica dei riferimenti e confronto degli scatti.
2. IT ed EN sì, nessuna nuova stringa.
3. Nomi localizzati sì, riquadro di scambio in entrambe le lingue.
4. Slug e ID sì, incantesimo preparato in entrambe le forme. Nessun nuovo rilevatore di talenti.
5. Livello sì, ritorno della posizione del Monaco e soglia del Doppio Colpo.
6. Interruttori situazionali sì, verificati Eroismo, Raise Haft e terreno insieme al cambio di posizione.
7. Inventario non applicabile.
8. Desktop e mobile sì, modali a 1440 e 375.
9. Doppia applicazione sì, unico slot e due rappresentazioni di una posizione.
10. Conteggi per giro separati.
11. Manuali e dati sì, riferimenti sopra. Nessun cambio a critici o durate.
12. Giro di critica sì, regressioni descritte e riprovate.
13. Estensioni a oggetti non applicabile.
14. Test di area sì, ricerca dei lettori di posizioni, libro e Colpo Magico.
15. Percorsi sì, menu, salvataggio, modificatori, ricalcolo e stampa.
16. Doppioni sì, controprova sulla seconda facciata, due preparazioni e identificatori misti.

### Limiti del correttivo

Nessuna PR prevista. `test:guardie`, suite completa, build, `tsc -b` completo e audit generale non eseguiti. Le sonde usano i componenti condivisi in Chromium. Nessuna stampa su carta, esportazione PDF o verifica separata della nuova vista telefono. La Classe Doppia e L4.13 restano escluse.

## Lotto iniziale (storico prima del correttivo)

## Esito

Corrette tutte le voci L4.1–L4.12, registrate come B1380–B1391. Nessuna voce non riprodotta o sospesa. Ramo `claude/codex-seguiti-l4`, senza commit, push o PR. Il coordinatore può rimuovere queste dodici voci dalla lista di attesa. L4.13 resta esclusa.

## File e comportamento

- L4.1 · B1380. In `magusSpellstrikeStrike` la chiave nome/grado confondeva le fonti e la ricerca si fermava al blocco principale. `SpellstrikeRow` distingue la Dedizione, con la sua CD e il suo contatore. Il trucchetto non spende slot. Spellstrike, Secrets of Magic, privilegio del Magus e azione aggiornata di Foundry «You cast a spell that takes 1 or 2 actions to cast and requires either a spell attack roll or a saving throw».
- L4.2 · B1381. `restUses` scartava il prestito. `esotericPolymath` ricorda fino alla prossima scelta il prestito occulto del giorno precedente. In Preparazione giornaliera si scambia con una scelta libera dello stesso grado. Un distintivo passa al sostituto. Entrambe le formule restano nel libro. Player Core pp. 99, 101, 105, 107, «another spell of the same rank» e «you can't retain any spells from another tradition». Il brief e DECISIONI-UTENTE del 25/12 descrivono diversamente la composizione del libro. Ho mantenuto il comportamento preesistente del libro come richiesto, compresi musa e talenti previsti dai test, escludendoli dallo scambio.
- L4.3 · B1382. Il modale usava la stessa lista per libro e preparazione. I trucchetti rimangono nel libro, esclusi dalla scelta giornaliera e dal salvataggio della preparazione. Player Core p. 101, «an additional signature spell».
- L4.4 · B1383. `sorcererEvolutions` decideva la stella dalla sola scelta. Con `featurePlanChoices` si sceglie il grado di un prestito, distinto da una formula già nota. Player Core 2 p. 153, «at the spell rank of your choice instead of making it a signature spell». Corretto il test preesistente in `sorcererGaps` che contraddiceva la descrizione.

## Test visti rossi prima del fix

1. `magusSpellstrikeStrike.test.ts` L4.1, una sola Paura anziché due.
2. `esotericPolymath.test.ts` L4.2, prestito assente dopo il riposo.
3. Stesso file L4.3, Daze selezionato.
4. `sorcererGaps.test.ts` L4.4, stella indebita prima e dopo l'aggiunta.
5. `seguitiL4.test.ts` L4.5, Maker of Miracles risultava disponibile.
6. Stesso file L4.6, cave-worm e sea-serpent senza talento.
7. `printSpellPage.test.ts` L4.7, la seconda facciata iniziava con Incantesimo 151.
8. Stesso file L4.8, 4/3 per una sola formula visibile.
9. `SpellsPanel.spellModification.dom.test.tsx` › Toppling Tentacles su Slither, descrizione con TS e veleno in EN e IT.
10. `seguitiL4.test.ts` › L4.10, restava la Gru e nel verso opposto restava Posizione Protettiva.
11. `lotto2jDettaglio.dom.test.tsx` › L4.11, zero titoli su nove.
12. Stesso file L4.12, pulsante ancora in Pratica. `seguitiL4.test.ts` › L4.12, zero bonus col solo stato precedente.

Le prove 1–8 erano documentate nella sessione interrotta. Per 9–12 ho rieseguito i test sui sorgenti originali letti da HEAD nella sonda `prima.mjs`, senza ripristinare file. Ho riprodotto anche un difetto introdotto dalla prima modifica di L4.3, libro con il solo Daze erroneamente vuoto. La nuova prova DOM ha fallito prima della seconda correzione. La sequenza aggiuntiva L4.4 sul piano è una verifica di tenuta già verde al primo giro.

### Privilegi, forme e stampa

- L4.5 · B1384. `getOwnedClassFeatures` in `fighterWarriorOfLegend` non escludeva i privilegi sostituiti. Il Credo della Battaglia rimuove Miraculous Spell e Resolute Faith anche nel piano e in stampa. `prereqValidator` tratta il requisito assente come vincolante. Divine Mysteries p. 273 «You don't gain the […] Miraculous Spell […] class feature», Player Core p. 121, Maker of Miracles «You gain an additional 10th-rank spell slot».
- L4.6 · B1385. `battleFormTab` filtrava solo il grado. Ora verifica anche il talento effettivo e la sintonia attiva con Lurker in Devouring Dark. War of Immortals pp. 19, 27, «add the cave worm and sea serpent forms […] heightened to 8th rank». Lo squalo resta disponibile.
- L4.7 · B1386. In `flowSpellColumns` mancava il riferimento alla sezione in corso. Ripetuto soltanto il titolo, scalando i suoi millimetri dalla prima colonna di ogni nuova facciata. Adeguata la prova di conservazione delle righe, che ora verifica anche il titolo in più.
- L4.8 · B1387. In `printSpellPage` il conteggio precedeva la deduplica. Righe, numeratore e spazi a penna usano ora lo stesso elenco compatto. La versione estesa mantiene il conteggio dei posti.

### Dettagli e posizioni

- L4.9 · B1388. `SpellsPanel` aggiungeva al testo di Tentacoli Abbattenti l'intera descrizione di Serpeggiare. La modifica sostituisce gli effetti normali, quindi resta il suo testo con attacco contro la CD di Riflessi e danni contundenti. Togliendo la modifica torna il TS. Grand Bazaar p. 125, Toppling Tentacles. L'associazione con Serpeggiare è già presente in `spellModifications`.
- L4.10 · B1389. `guardianTaunt` cambiava solo lo stato locale. Entrando in posizione termina quella del Monaco, del Guerriero o della barra dei Colpi. Al ricalcolo si chiude quella del Guardiano se è entrata una concorrente. Eroismo e Raise Haft restano attivi. Player Core p. 139, durata fino alla nuova azione con tratto posizione.
- L4.11 · B1390. `getGuardianFeatsByLevel` completa la tabella locale con i talenti di classe col tratto guardian, usando lo stesso identificatore normalizzato di `GuardianModal`. Il test confronta Reactive Shield, Reactive Strike, Defensive Advance, Aggressive Block, Paragon's Guard, Opening Stance, Reflexive Shield, Improved Reflexive Shield e Boundless Reprisals per entrambi i formati di ID. Nessun effetto dei talenti è cambiato.
- L4.12 · B1391. Tolti il comando di Pratica e l'indicatore indipendente di `AnimistModal`. Il ricalcolo consuma il vecchio flag e lo unisce alla spunta situazionale senza duplicarla. Il bonus di status +4 contro il controllo si spegne dalla stessa spunta anche dopo il caricamento. War of Immortals p. 22, Relinquish Control. La durata prevista è fino all'inizio del prossimo turno. Il lotto conserva il comportamento manuale del pannello.

Altri lettori controllati: `getArchetypeEntryView`, `getSelectedSpellstrike`, `getSpellcastingStats`, `prepareStoredCharacter`, `repertoireSpellRanks`, `SpellRow`, `getSpellsKnownLimits`, `getSpellPrintData`, `getOwnedClassFeatures`, `getActiveApparitions`, `getActiveStrikeStance`, `getDerivedToggles`, `getActiveStanceDetails`. Aggiornati i percorsi nella mappa.

## Comandi eseguiti

- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, primo giro 9 file, 207 prove verdi inclusi i cicli d'importazione.
- Verifica finale sugli altri lettori con gli stessi limiti, 392 prove verdi in 17 file (73,05 s). `importCycles`, `bugRegistryAreas`, `animistAudit`, `animistSimpleFeats.id`, `battleFormFeatCoverage`, `choiceMenusItalian`, `classFeatureGrantedFeats`, `clericDomains`, `incantatori.activeFeats`, `longRest`, `prereqSpellWeapon`, `sf2Qa2R2`, `spellModificationNumbers`, `spellModifications`, `classSimpleFeats.activeFeats.e`, `recalcSpells.items`, `sorcererCrossblood`. I conteggi dei diversi giri si sovrappongono.
- QA con sessione finta su porta 5194, server chiuso. 32 scatti prima e 32 dopo. Sullo stesso esempio di stampa, prima 4/3 e inizio diretto con Ritual 142. Dopo 1/3 e titolo Rituali / Rituals prima di Ritual 142. Verificato alle due larghezze in entrambe le lingue.
- `node types.mjs` nello scratchpad usa il compilatore TypeScript con il tsconfig del repo e i file modificati. Dopo aver corretto una virgola nel dizionario IT, 31 file, zero errori.
- Primo `check:delegato` senza filtro area. ESLint e fixture verdi. La nuova prova DOM L4.4 ha trovato ancora la croce per eliminare il prestito. Il ricalcolo lo avrebbe ripristinato dal talento. Ho tolto la croce dalla sola riga del prestito e ripetuto i controlli con l'elenco completo dei file.
- `npm.cmd run check:delegato -- --no-tsc --allow "<34 percorsi del lotto>"` verde. Area, residui, sezioni, chiavi IT/EN, ESLint su 31 file, `qaFixtures.test.ts` e 56 file di test vicini. La sonda `one.cjs` caricata con NODE_OPTIONS imposta `minForks=1`, `maxForks=1` e `--no-cache` anche nelle invocazioni interne di Vitest. Nessun audit. Tipi verificati separatamente sui file toccati.
- `git diff --check` verde. `test:guardie` non eseguito. Nessuna PR prevista dal brief e impossibile accertare via CIM l'assenza di altri processi pesanti sul PC. Nessuna suite completa, build o `tsc -b` completo in locale.

## Checklist

1. Rosso iniziale sì, con distinzione fra le due sessioni sopra.
2. IT ed EN sì, testi e schermate.
3. Nomi localizzati sì, verificati negli scatti.
4. Slug e ID sì, inclusi i nove condivisi e i talenti dei prestiti.
5. Livello sì, abbassamento e risalita per il prestito arcano, soglia per le forme e lo scambio.
6. Comandi situazionali sì, un solo stato per Cedere il Controllo.
7. Inventario non applicabile.
8. Desktop e mobile sì per i componenti condivisi, vedi limiti sotto.
9. Doppia applicazione sì, i due stati dell'Animista danno un solo +4.
10. Report e conteggi verificati per singola prova.
11. Regole sì, riferimenti sopra. Nessuna modifica alle risoluzioni dei critici.
12. Giro di critica sì, solo trucchetti, riapertura, scelta sostituita, abbassamento e risalita, spegnimento dopo migrazione.
13. Estensioni ad altri oggetti non applicabile.
14. Test di area elencati nei comandi.
15. Lettori controllati sopra.
16. Collisioni sì, chiave per fonte, deduplica di stampa e talenti, vecchia e nuova spunta.

## Misure CSS

Letta la lista finale di CSS-MAPPA. Nessun CSS toccato. Riutilizzate le classi del libro.

A 1440 e 375 px in IT ed EN le sonde misurano zero pixel di eccedenza orizzontale sul contenitore controllato dei sei componenti. Per la riga dello Stregone ho ripetuto il rilievo col contenitore mobile della scheda e il suo CSS. La prima sonda desktop ristretta dava 503 px di eccedenza. Il libro passa da quattro a tre voci nella preparazione. Dopo lo scambio resta zero pulsanti di sostituzione. Sul Magus compare la fonte Mago / Wizard. Per Palla di Fuoco si passa da grado 3 con stella e 6d6 a grado 4 senza stella e 8d6. La stampa usa l'anteprima A4 scorrevole, separata da queste misure.

## Da ricontrollare nel browser

Sessione finta su localhost, porta 5194. Sonde, otto fixture JSON e cartella `shots` in `scratchpad/qa-codex/seguiti-l4`. Le fixture sono personaggi di prova per il kit locale, generati con `personaggio` nella modalità `fixtures` della sonda. Si parte dalla scheda aperta. Per ripetere gli scatti dei componenti dal worktree, eseguire `node "<cartella QA>/server.mjs" dopo sorc,magus,bard,guardian,animist,slither,print`. Lo script avvia e chiude il proprio server. Il confronto con la base usa la modalità `prima` per Magus, Stregone e stampa. Gli altri scatti iniziali sono della sessione interrotta.

| Voce | Fixture e passi | Atteso |
|---|---|---|
| L4.1 | `L4-magus.json`, Armi → Colpo Magico → Paura (grado 1, Mago). Verificare la CD. Passare in EN, scegliere Thunderstrike (rank 1, Wizard) e tirare il danno di un Colpo in mischia includendo il modificatore di Spellstrike. | Paura mostra Volontà CD 34. Il tiro con Thunderstrike consuma la carica e uno slot della Dedizione di grado 1. Paura e Thunderstrike spariscono dal selettore. La sola casella Carico regola la carica, senza spendere lo slot. |
| L4.2 | `L4-bard.json`, riposo lungo → Cultore dell'Esoterismo → Preparazione giornaliera → Sostituisci Paura. Chiudere e riaprire. | Lenire entra nel repertorio di grado 1, Paura esce. Entrambe restano nel libro. Il pulsante scompare. |
| L4.3 | Stesso Bardo, confrontare Libro incantesimi e Preparazione giornaliera. | 4 voci nel libro, 3 ai preparativi. Il trucchetto Daze compare solo nel libro. |
| L4.4 | `L4-sorc.json`, Incantesimi → grado 4 → Palla di Fuoco. Nel piano cambiare il grado di Evoluzione Arcana a 3. | Grado 4 con 8d6, senza stella, casella distintivo o croce. Dopo il cambio compare solo al grado 3 con 6d6. |
| L4.5 | `L4-cleric.json`, EN, piano → talento di classe di 20° → cercare Maker of Miracles e aprire i requisiti. | Miraculous Spell mancante. Il piano non elenca Miraculous Spell né Resolute Faith. |
| L4.6 | `L4-animist.json`, EN, Forma → Devouring Dark Form, grado 8. Rimuovere Monstrous Inclinations dal piano, riaprire Forma. | Cave Worm e Sea Serpent passano da presenti ad assenti. Shark resta. |
| L4.7 | Sonda `print`, fixture di stampa con 170 rituali numerati, scorrere fino alla seconda facciata di Incantesimi. | Rituali / Rituals prima di Ritual 142. Nessuna casella di risorsa ripetuta. |
| L4.8 | Stessa anteprima, tornare alla prima facciata → grado 2. | 1/3 per Invisibilità. Paura, già al grado 1, non conta di nuovo. |
| L4.9 | `L4-slither.json`, Incantesimi → grado 5 → Serpeggiare → Tentacoli Abbattenti → clic sul nome. Ripetere con Normale. | 3d6 contundenti, attacco contro CD di Riflessi, nessun TS e nessun veleno. Con Normale tornano TS e veleno. |
| L4.10 | `L4-guardian.json`, Armi → verificare Ala della Gru. Guardiano → Egida → attivare Posizione Protettiva. Tornare ad Armi e riattivare la Gru. | Ala della Gru scompare e poi ritorna. In Egida la Posizione Protettiva si spegne. Le spunte estranee restano invariate. |
| L4.11 | Stesso Guardiano → Talenti. | Una riga Reagire con lo Scudo di livello 1 e una Colpo Reattivo di livello 6. Le altre sette voci sono nella prova DOM a nove talenti. |
| L4.12 | `L4-old.json`, Animista → Pratica Animica, poi pannello situazionale → Cedere il Controllo. Spegnere e riaprire. | Nessun interruttore in Pratica. Una spunta attiva nel pannello, un solo +4 di status ai TS pertinenti. Dopo lo spegnimento zero bonus dalla fonte. |

## Non verificato

Le sonde montano i componenti dell'app con personaggi di prova, senza accesso a servizi esterni. Non ho percorso a mano ogni passaggio delle ricette, stampato su carta o controllato un PDF. La spesa dello slot del Magus, il requisito del Chierico, le opzioni delle forme, il cambio di posizione e la migrazione dello stato dell'Animista sono verificati da test. Le varianti e L4.13 sono fuori dal brief.

## Decisioni richieste

Nessuna per chiudere il lotto. Resta la differenza di formulazione sul libro del Bardo indicata in L4.2.

## Candidato strumento

Un controllo DOM che per ogni prestito confronti grado, stella e pulsanti col risultato dopo ricalcolo avrebbe intercettato anche la rimozione inerte di L4.4.
