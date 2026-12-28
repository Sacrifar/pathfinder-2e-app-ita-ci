# Seguiti L4 — incantesimi, libri e finestre di classe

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
