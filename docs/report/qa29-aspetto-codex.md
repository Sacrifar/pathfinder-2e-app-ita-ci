# QA 29 — Finestre, posizioni e aspetto

## Esito
Ramo `claude/codex-qa29-aspetto`, base `a271be31d`, correttivo su `0b178aa69` senza nuovi commit. Riprodotte e corrette le voci 1–13 del brief, distinte in 15 difetti B1575–B1589. Nessuna voce non riprodotta o rinviata. Il coordinatore può aggiornare `seguiti-in-attesa.md`, lasciato intatto.

### Secondo correttivo B1589 su `8e3d0ece2`
Riprodotti e corretti entrambi i rilievi sul piano. Il riconoscimento dai valori non distingue un suggerimento prioritario o una tabella da un elenco di nomi. Ora `PlanChoice.preserveOptionOrder` protegge la sequenza sia in `recordEnglishNames` durante la localizzazione italiana, sia in `planOptionsForDisplay` prima della ricerca. Le rinunce si spostano comunque in fondo. Il campo vive nella casella e non viene salvato in `Character`.

- `featurePlanChoices` conserva la Sapienza in testa e le altre già ordinate da `getLoreSuggestions`. Academic Scion, Respected Mentor e School Medic propongono Academia Lore. Convocation Scout propone Politics, Ghostwriter Scribing, Night Watch Legal, Party Scholar Alcohol, Star Athlete Games, Waste Walker Mana Wastes e Working Student Labor. Sono dieci background perché anche Respected Mentor e School Medic usano la stessa regola degli otto segnalati.
- Lo stesso produttore conserva i semi di Harrow-Chosen e di entrambe le caselle di Harrow-Led nell’ordine della tabella del d6, da Forza a Carisma. I dodici segni di Zodiac Bound e le tredici costellazioni di Sign Bound seguono rispettivamente `ZODIAC_SIGNS` e `CARAVAN_SIGNS`. Il trucchetto di Harrow-Chosen resta un elenco di nomi.
- `kineticistPlanChoices` conserva le due alternative del portale («a single gate (one element) or dual gate (two elements)») e, dal 5°, della soglia («either expand the portal or fork the path»). Anche qui il testo e il codice concordano. In italiano l’alfabeto metteva «Dirama il percorso» prima di «Espandi il portale».
- Riletto anche `featPlanChoices`. Gli elenchi di nomi, comprese Greater Lesson e Major Lesson, restano alfabetici. Le progressioni già corrette conservano il riconoscimento dai valori. Non ho considerato un ordine di regola il reinserimento di risposte vecchie fuori offerta. Nessuna modifica alle competenze nelle armature.

Altri lettori controllati: `levelSections`, `InlineChoiceSelect` in `LevelSidebar`, `MobileCharacterSheet`, `PlanChoiceModal` (lista descrittiva, tendina e suggerimenti). Invariati i gestori di scelta, gli identificatori e la risoluzione del testo libero. Nessun CSS o testo nuovo.

## File e comportamento

- B1575, voce 1. Il clic fra due elementi ricade sull’antenato comune. In `useEscapeToClose` la cattura della pressione e del clic protegge gli sfondi della pila, inclusi quelli senza classe con `data-modal-overlay`, portali e menu. Restano i clic veri, Esc, comandi e tastiera. In `EquipmentBrowser` un clic diretto sullo sfondo dell’editor figlio non chiude anche il catalogo. Coperti i 21 gemelli del blocco 3, CustomGearModal e le altre finestre sul medesimo sfondo, tra cui FeatBrowser, PlanChoiceModal, HeritageBrowser, HPManageModal, CraftingPanel e gli editor dei compagni. AnimistModal usa DetailModal, protetto dal medesimo meccanismo. Nessun intervento nei file riservati.
- B1576, voce 2. In WeaponsPanel l’editor precedeva il catalogo a parità di profondità. Ora lo segue, così la pila di Esc e l’ordine visivo coincidono.
- B1577, voce 3. Con BP2 a 375 il dettaglio fisso iniziava a y 331 in italiano, la scelta a 477 e il fuoco successivo a 521. Elenco e dettaglio scorrono separatamente.
- B1578, voce 4. In Arco Lungo Composito il DOM riportava le minuscole. Lo stile mostrava «Micidiale D10» e «Parabola 9 M». Tolta la trasformazione anche dai tratti delle rune.
  Nel correttivo ho rimosso la sola voce `.trait-tag` da `MAIUSCOLE_SUI_TRATTI` in `testoItLib.ts`. La prova di ereditarietà usa `.badge.trait` e verifica che su `.trait-tag` uno slug minuscolo venga segnalato. Nessun CSS modificato nel correttivo.
- B1579, voce 5. Con 40 caratteri il nome della Fusione occupava 0 px. La scelta va su una riga propria.
- B1580, voce 6. A puntatore fuori dal pulsante, RGB 45/45/45 sia acceso sia spento. La barra ora usa una spunta, il grassetto e uno sfondo distinto.
- B1581–B1582, voce 7. La verifica della Fusione restituiva solo un booleano. `fusionBlock` restituisce il primo requisito insoddisfatto e `canEnterFusion` ne riusa il risultato. Il motivo compare vicino al pulsante, collegato con aria-describedby, e sulla carta del Monaco. `singleStanceBlock` legge il requisito di armatura dalla descrizione inglese del talento con lo stesso criterio della Fusione. Lo usano anche i comandi di attivazione. Nessuna modifica alla disattivazione, alla pulizia degli effetti o allo stato salvato. I vestiti della categoria senza armatura sono ammessi.
- B1583, voce 8. In inglese la griglia dell’Icona riserva spazio all’icona e manda dettagli e comando a tutta larghezza. Prima l’icona occupava 15 px per un disegno di 36 e il nome 51 per 60.
- B1584–B1586, voci 9 e 10. Minimi sui pulsanti di salvataggio, glossario, scelta dei talenti, equipaggiamento di Difesa e conferma del GM. Nella barra ridotta lo spazio verticale interno passa ai pulsanti.
- B1587, voce 11. La cella di Comando tagliava 240 px di testo in 100. La durata può andare a capo nelle righe, come il danno. Resta il comportamento delle colonne nascoste nelle griglie più strette.
- B1588, voce 12. Il messaggio sopravviveva alla vendita. In `sessionSale` e `GearSellSection` si osserva il blocco del personaggio solo durante l’avviso visibile. La chiusura non cancella altri messaggi. Un tentativo ripetuto può svuotare pendingSale mentre la prima finestra mantiene il blocco.
- B1589, voce 13. Prima «Strigliare il Compagno» precedeva «Adattamento Rapido». Il primo intervento alfabetizzava anche le sequenze di regola nella finestra. Ora `InlineChoiceSelect` di `LevelSidebar` e `PlanChoiceModal` usano `planOptionsForDisplay` in `planOptionOrder.ts` prima del filtro, anche per tendina e suggerimenti. Le voci di rinuncia vanno in fondo, i nomi seguono l’etichetta nella lingua corrente. Per distinguere le progressioni anche con due sole voci uso i valori delle opzioni (gradi, taglie, difese, categorie di competenza, attributi e dadi) e i dadi nelle etichette delle configurazioni. L’ordine della fonte, gli identificatori e la risposta salvata restano intatti. Una nuova famiglia di valori di regola va verificata in questa funzione.

Altri lettori controllati: DetailModal, EquipmentBrowser, CustomGearModal, FeatBrowser, LevelSidebar, FeatsPanel, MobileCharacterSheet, PhoneSheet, MonkModal, monkStances, grantedUnarmedStrikes, stanceState, effectActivation, stanceRequirements, SpellDuration, InnateSpellsTab, SpellRow, StorageErrorNotice, DefensePanel, InitiativeSkillSelector, sessionSale. Nessun campo nuovo di Character.

## Test visti rossi prima del fix
- Secondo correttivo B1589, 8 rossi e 25 verdi sulla base. In `PlanChoiceModal.test.tsx` sono falliti «propone prima la Sapienza del background e poi le altre in ordine alfabetico», «segue gli attributi per i tre semi Harrow e le tabelle per segni e costellazioni» e «segue la descrizione del portale e della soglia del Cineta» in IT ed EN, oltre alla prova sulla sequenza dichiarata con rinuncia. Per tutti e dieci i background la prima voce era «Sapienza (Abisso)» o «Absalom Lore». In `planOptionOrder.test.ts` è fallito «il produttore può conservare una sequenza alfabetica per caso in inglese», con B, C, A anziché A, B, C.
- Correttivo B1589, `PlanChoiceModal.test.tsx` › «mantiene lo stesso ordine di regola nella tendina e nella finestra» IT/EN, «ordina i nomi anche nella tendina, con la rinuncia in fondo» IT/EN e «rispetta la progressione delle taglie e dei gradi anche negli elenchi descrittivi». Cinque rossi e quindici verdi. A 375 in italiano Chromium ha confermato «Percezione» prima di «Tempra», «Due mani» prima di «Una mano» e «Nessuna» prima di «Sacrilego». A 1440 le tendine erano corrette.
- Correttivo B1578, `testoItLib.audit.test.ts` › «ogni voce dell'elenco ha la sua regola nei fogli di stile» (riga 309, 1 rosso su 66). Anche «dentro un elemento con le maiuscole del CSS» è diventato rosso dopo aver adeguato gli elementi di prova. Dopo la rimozione, 66/66 verdi con `vitest.audit.config.ts` (27,57 s).
- useEscapeToClose.dom.test.tsx, scansione degli sfondi, 1 chiusura anziché 0. A 1440 nel browser l’editor perdeva il testo, con lo scudo sparivano entrambe le finestre. A 375 Esc lasciava due finestre aperte.
- PlanChoiceModal.test.tsx, ordine Ambra/Zaffiro. GearSellSection.schede.dom.test.tsx, «B conclude con Riprova e vede chi blocca una vendita nuova», messaggio ancora presente dopo la risposta di A.
- fuseStance.test.ts, Gru entrava in armatura. WeaponsPanelLabels.test.tsx, zero motivi visibili invece di tre. Il primo giro sui cinque file ha dato 5 rossi e 84 verdi. Per i difetti visivi valgono le misure Chromium.
- Al secondo giro, `switchStance` disattivava Gorilla prima di sapere se fosse possibile entrare in Tigre. Un rosso e 38 verdi. Ho lasciato che sia `activateStance` a verificare prima di cambiare. Il test aggiuntivo sui testi per arma e armatura mancanti è di copertura, eseguito a correzione già presente.
- Il primo check:delegato è uscito rosso nel gruppo dei 22 file vicini. Ripetendo le prove di ingresso ho trovato tre rossi in `grantedUnarmedStrikes.test.ts` (Colpi, CA, velocità) e altri due nei lettori a valle, B382 in `__reference__/stacking.test.ts` e B1 in `impulseEffectsL2.test.ts`. I personaggi tentavano di entrare in Gru o Montagna già in armatura. Ora ErTigre si toglie il cuoio prima della prova. Per il cumulo con Gru e la forma con Montagna, la cotta e la corazza si indossano dopo l’ingresso, a posizione mantenuta. Identici numeri e aspettative, nessuna modifica alle fixture condivise.

## Requisiti di ingresso

Player Core 2, pp. 118–119 per Gru, Drago, Montagna e Tigre, p. 126 per la Fusione e i requisiti ereditati. Controllate anche le descrizioni complete degli elementi Foundry. Riassumo il requisito interessato, senza riprodurre i testi. La prova S è il ciclo «con armatura nega solo l’ingresso» in `fuseStance.test.ts`. Verifica anche vestiti, cambio di equipaggiamento a posizione accesa e uscita esplicita.

| Posizione | Requisito letto | Prova |
|---|---|---|
| crane-stance | senza armatura | S |
| dragon-stance | senza armatura | S, barra IT/EN |
| mountain-stance | senza armatura e a terra | S per la sola armatura |
| tiger-stance | senza armatura | S, barra e cambio negato |
| wolf-stance | senza armatura | S |
| rain-of-embers-stance | senza armatura | S |
| reflective-ripple-stance | senza armatura | S |
| rushing-goat-stance | senza armatura | S |
| stoked-flame-stance | senza armatura | S |
| twisting-petal-stance | senza armatura | S |
| ironblood-stance | senza armatura | S, barra IT/EN |
| jellyfish-stance | senza armatura | S |
| kaiju-stance | senza armatura | S |
| tangled-forest-stance | senza armatura | S |
| monastic-archer-stance | senza armatura e arco adatto | S per la singola nel Monaco, Arciere e Lupo in fusione |

Gorilla, Stumbling, Cobra e Flood non richiedono di essere senza armatura, verificati in S. In Fusione restano i controlli esistenti sulle armi (Arciere, Pavone e Danzatore di Proiettili), sullo scudo (Everstand e Cenotaph), sul bastone con parata (Whirlwind) e sull’armatura (Tenacious). Per un conflitto fra due requisiti viene mostrato il primo che impedisce l’ingresso nelle condizioni attuali.

## Misure CSS
Letto docs/CSS-MAPPA.md, inclusa la lista finale. Scatti a 1440 e 375, Chromium con sessione finta su 5191. Le regole dei componenti condivisi sono in desktop.css (barra, righe del catalogo, durata, tratti) e components.css (tratti comuni). La scheda su telefono usa mobile-character-sheet.css per scelte, scudo e iniziativa. Le finestre hanno regole proprie in exemplar-modal.css e plan-choice-modal.css. Avviso e glossario usano storage-error-notice.css e gm-creatures.css, caricati anche fuori dalla scheda.

Misure del rettangolo in px, larghezza × altezza, arrotondate salvo il mezzo pixel della riga. Dati IT salvo indicazione. Le colonne riportano prima → dopo.

| Elemento | 375 × 812 | 1440 × 900 |
|---|---|---|
| BP2, elenco e dettaglio | 375×940 e 375×412 → 375×296 e 375×242 | due pannelli 499×541 invariati |
| Scelta e Tab successivo | 359×44, y 477 e 521 → y 452 e 331. Dettaglio da y 501 | 482×38, dettaglio a fianco |
| Micidiale e Parabola | 84×25 e 82×25 → 83×25 e 81×25 | 84×25 e 82×25 → 83×25 e 81×25 |
| Nome talento con Alba ripetuto 10 volte | 0×410 → 270×20, scelta 327×33. EN 0×195 → 273×20 | 378×20 invariato, EN 447×20 |
| Fusione attiva | 351×66 → 351×66, spunta visibile | 272×34 → 306×34 con spunta |
| Active Ikon EN | 277×172 → 277×214, icona larga 36, nome 201, pulsante 245×44 | 384×148 invariato, IT 384×172 |
| Avviso aperto e ridotto | 343×279 → 343×302, 343×46 → 343×48 | 448×212 e 448×46 invariati |
| Riduci, Riprova a salvare e Riprova | 60×31, 138×39 e 62×30 → altezze 44 | 60×31, 138×39 e 62×30 invariati |
| Glossario, Rigenerazione | 267×41 → 267×44 | 267×43 invariato |
| Scelta talento | Q05 359×41,5 → 359×44 | Guerriero, Carica Improvvisa 475×44 → 482×45, minimo solo mobile |
| Scudo in Difesa e Stato | 173×39 e 177×39 → altezze 44 | Difesa 782×39 invariato |
| Approvazione GM | 311×41 → 311×44 | 215×41 invariato |
| Comando, durata | 159×49 → 159×43 | 100×18 → 100×45, contenuto largo 240 → 100 |

Con la sola separazione dei pannelli la riga toccata arrivava a y 520, ancora parzialmente fuori dall’elenco. Lo scorrimento della selezione dopo il cambio del dettaglio la porta a y 496. Verificati anche l’ultima riga e Maiusc+Tab. Nessuno scorrimento orizzontale della pagina nei 24 casi delle sei configurazioni, a entrambe le larghezze e in entrambe le lingue.

## Comandi eseguiti
### Secondo correttivo B1589
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file pertinenti, 907 prove verdi in 34 file (124,44 s), comprese `importCycles`, `bugRegistryAreas`, `choiceMenusItalian` e le prove delle caselle dei background, del Cineta e della Strega.
- Chromium su 5191 con i sei moduli cloud sostituiti, 24 casi verdi in un unico script. Dodici confronti fra 1440 e 375, sei per lingua. Ho confermato il suggerimento in testa e l’ultima voce delle altre cinque caselle. Dopo ogni ricarica ho confrontato la risposta salvata, la selezione visibile e l’intera sequenza. Nessuna differenza, nessun errore di pagina. Per le Sapienze ho letto l’ordine delle `option` del `datalist`, senza misurare il popup nativo. Server e browser chiusi, cache di prova rimossa, nessun profilo persistente.
- `node --max-old-space-size=6144 <scratch>/types.cjs` con il progetto di `tsconfig.json` e diagnostica sintattica e semantica sugli otto file TS/TSX modificati, zero errori.
- `npm.cmd run check:delegato -- --no-tsc --allow …` sull’intero diff non committato di 11 file, senza audit. `limits.cjs` nello scratchpad impone a Vitest i due fork massimi e disattiva la cache. ESLint senza errori o nuovi avvisi, fixture QA e 11 file di test vicini verdi, inclusa la versione finale delle prove di regressione. Ultima riga integrale `ESITO: VERDE`. `git diff --check` pulito. Nessuna PR prevista, test:guardie completo non eseguito. Suite completa, audit, build e `tsc -b` riservati alla CI.
- Candidato hook per il QA esterno. Verificare che Vite usi la radice del worktree come cartella corrente prima di avviare esbuild. Dallo scratchpad l’accesso è stato negato e l’autorizzazione esterna è stata respinta (`approval request failed`). Il giro completo è riuscito nella sandbox con la radice del worktree, `configLoader: 'runner'` e cache nello scratchpad.

### Correttivo
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --silent` sui file pertinenti. Giro sul piano di 200 prove verdi in 10 file. Dopo aver circoscritto l’ordinamento alla sola visualizzazione ho ripetuto i dieci file e aggiunto le guardie e i componenti vicini. Totale del secondo giro 415 prove verdi in 22 file (125,11 s), inclusi `choiceMenusItalian`, `planOptionOrder`, `importCycles`, `startupClosure`, `bugRegistryAreas` e le letture CSS di `StorageErrorNotice`, `MobileCharacterSheet`, `GlobalDiceDisplay` e `spellshapeAreaCell`.
- `--config vitest.audit.config.ts` su `src/audit/testoItLib.audit.test.ts` intero (66/66) e, separatamente, sul lettore `src/audit/testoItEn.audit.test.ts` (7 verdi, 1 riservata ad AUDIT_FULL, 153,80 s). Il campione inglese ha letto 17.092 testi distinti in 443 montaggi e 535 clic senza errori o cause nuove. Prima esecuzione interrotta da EPERM sul JSON in `audit-out`, richiesta di autorizzazione respinta. Nel secondo giro `destinazione-audit.cjs` ha indirizzato solo quel JSON a `SP/qa-codex/qa29/risultato-testoItEn.json`. Candidato strumento: rendere configurabile `AUDIT_OUT` anche per questo audit.
- `node --max-old-space-size=6144 <scratch>/tipi-progetto.cjs`, zero errori di sintassi o semantica nei sei file TS/TSX del diff. Il primo script ridotto perdeva la dichiarazione di `lingua-regole.mjs` e i tipi di `Object.hasOwn`. Nel giro definitivo ho usato i file di ingresso di tsconfig.json e limitato la diagnostica ai sei file. Nessuna modifica alla configurazione.
- `npm.cmd run check:delegato -- --no-tsc --allow …` sui nove percorsi modificati, senza `--audit`, con `limite-due.cjs` nello scratchpad per i limiti di fork e la cache. ESLint senza errori o nuovi avvisi, lingue allineate, fixture QA e sei file vicini verdi. Ultima riga integrale `ESITO: VERDE`. `git diff --check` pulito. Nessuna PR, nessun giro completo di test:guardie, suite, build o tsc -b.
- Chromium, sessione finta su 5191, `SP/qa-codex/qa29/ordine.mjs`, scatti `primaOrdine*.png` e `dopoOrdine*.png` (16 per serie). Prima cinque differenze, tre in IT e due in EN (Perception e None). Dopo zero differenze su quattro scelte × due lingue tra 1440 e 375. Verificati anche i dieci nomi del Pirata e la conferma con riapertura delle finestre. Server spento per PID. Nessuna nuova cartella temporanea nel percorso del lotto. Le cartelle preesistenti `vite` e `_work` del 28/12 sono rimaste perché la richiesta di pulizia è stata respinta dall’ambiente (`approval request failed`).
- Candidato hook: prima di un confronto dopo un intervento, verificare via HTTP la presenza della nuova funzione. Il primo giro dopo il fix leggeva ancora il vecchio `Intl.Collator` in `PlanChoiceModal`. Riavviato Vite, verificato `planOptionsForDisplay` in tutti e tre i moduli serviti e ripetuto l’intero confronto.
- Altri lettori controllati: `levelSections`, `MobileCharacterSheet`, `DesktopCharacterLayout`, `RogueModal`, `RageToggle`, i tre produttori delle caselle e `scanSchermoEn`. Aggiornata la mappa dei lettori di `PlanChoice.options` in `MAPPA-APP.md`. Nessun nuovo campo o testo dell’interfaccia.
- Vitest senza cache, minForks=1 e maxForks=2 come richiesto nel messaggio di incarico, un comando per volta. Cercati con `rg` i selettori e i fogli modificati da `0b178aa69`, i censimenti di classi e le letture di `text-transform`. Oltre all’audit dei tratti, 420 prove verdi in 46 file (74,31 s), inclusi tutti i test in `src/styles`, classi condivise, bersagli tattili, tastiera, sfondi, finestre, avvisi e tema dell’Esemplare.

### Lotto iniziale
- `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1 --silent` sui file pertinenti. Primo giro verde di 546 test in 54 file (145,64 s). Ripetizione allargata sul codice finale, 981 test in 81 file (191,04 s), tutti verdi. I conteggi dei due giri si sovrappongono.
- Inclusi i 36 file di src/styles, `modalFocus`, `classiCondiviseModali`, `touchTargets`, `keyboardControls`, `qa28Modals`, `useEscapeToClose` con scansione, `useDialogSwipe`, `BrowserTabOrder`, etichette delle armi e del mostro, nomi modali e testi italiani, registro icone, `importCycles`, `bugRegistryAreas` e `situationalToggleCoverage.audit`. Verifiche funzionali su Fusione e singole, vendita, Esemplare, piano, editor e scelte di classe.
- Altri 427 test verdi in 17 file (93,13 s) con gli stessi parametri. Avvisi di salvataggio, glossario vietato, righe del mostro, editor personalizzati, etichette di tratti, rune, danni e scelte, sezione equipaggiamento e abilità di iniziativa.
- Ulteriori 277 test verdi in 14 file (65,23 s) dopo la correzione delle tre preparazioni, inclusi i lettori di setStrikeStance. In tutto 1.685 test verdi in 112 file distinti nei tre gruppi finali, senza sommare le ripetizioni o il controllo di consegna.
- `node --max-old-space-size=6144 <scratch>/types.cjs` con TypeScript e tsconfig del repo. Diagnostica sintattica e semantica ripetuta su tutti i 21 file TS e TSX modificati, zero errori.
- `npm.cmd run check:delegato -- --no-tsc --allow …` senza audit, sui 32 percorsi del worktree, con precaricamento nello scratchpad per imporre un solo fork e disattivare la cache Vitest. TypeScript eseguito separatamente. ESLint senza errori o nuovi avvisi sui 21 file, lingue allineate, fixture QA e 24 file di test vicini verdi. Ultima riga integrale `ESITO: VERDE`.
- `node scripts/qa/scatti.mjs salva --nome prima --solo difesa,attacchi,talenti,incantesimi`, ripetuto con `dopo`, poi `confronta --da prima --a dopo`. Otto scatti su otto per serie, sette identici. Confronto con uscita 1 per 140 pixel (0,011%) a 1440 nella scheda Incantesimi. Ispezionata la differenza, solo i cinque trattini della colonna Durata per l’interlinea. Sondaggi Playwright mirati con getBoundingClientRect, focus, trascinamento e scatti delle finestre. File in `SP/qa-codex/qa29`, risoluzione dei moduli TS e PNG tramite le dipendenze disponibili nello scratchpad. Vite su 5191 fermato per PID.
- `git diff --check` pulito. Applicati anche findResidues e findAppearanceIssues di check-delegato-lib alle righe di `git diff -U0 HEAD`, nessun errore o avviso. Il confronto a tre punti con la base non comprende le righe non committate.
- test:guardie non eseguito per intero, nessuna PR in questo lotto. La scansione nuova è registrata in scripts/test-guardie.mjs ed è stata lanciata direttamente con le guardie pertinenti.

## Checklist
1. **Test rosso prima del fix**. Sì per i difetti funzionali, con misure per quelli grafici. La prova supplementare su Danzatore e Tenace è successiva.
2. **Stringhe in entrambe le lingue**. Sì, chiavi parallele in it.ts ed en.ts, verifica nella barra.
3. **Italiano**. Sì, provati motivi, tratti, dadi e distanze in metri.
4. **Slug e identificatori Foundry**. Sì, `talento` usa rawId, Q05 e la prova con Lupo e Drago usano anche slug. Nessun nuovo registro.
5. **Livello**. Sì, 16 → 15 → 16 nella suite Fusione, scelte conservate.
6. **Pannello situazionale**. Non applicabile, nessuna nuova riga.
7. **Inventario**. Non applicabile, nessun dato derivato aggiunto.
8. **Desktop e mobile**. Sì, barra e finestre condivise, Difesa classica e Stato nella nuova scheda.
9. **Doppia applicazione**. Sì, nessun bonus aggiunto. La suite confronta le carte singole e fuse dopo il ricalcolo.
10. **Riscontro sul codice**. Sì, file, lettori, misure e limiti ricontrollati nel diff e nelle prove.
11. **Manuale**. Sì, riferimenti e sintesi dei requisiti sopra secondo il divieto di copia del brief.
12. **Giro di critica**. Sì, trovati il bordo inferiore dopo il tocco e la perdita di Gorilla al cambio rifiutato.
13. **Estensioni**. Sì, tabella dei requisiti e controlli negativi sopra.
14. **Test dell’area**. Sì per gli ambiti del lotto, inclusi censimenti e test vicini. Nessuna aspettativa preesistente rimossa.
15. **Lettori**. Sì, seguiti barra, classe, ricalcolo, attivazione, carte e visualizzazione, senza cambiare dati di tiro.
16. **Collisioni**. Sì, opzioni ordinate su copia, identificatori dei motivi con useId, messaggio associato al blocco del personaggio. Vendita in due schede senza doppio accredito.

## Da ricontrollare nel browser
### Secondo correttivo B1589
Un solo script `SP/qa-codex/b1589-c2/qa.mjs`, sessione finta sulla porta 5191. A 1440 e 375, IT ed EN, partire da Creazione e livelli. Per i primi quattro casi lo script prepara copie in memoria di `E-cineta-weapon-infusion-L5` con il solo background indicato al posto dell’originale e un ID distinto. A ogni conferma ricaricare la scheda, riaprire la stessa riga e controllare sia la risposta sia l’intero ordine.

1. Academic Scion → Sapienza a tua scelta. La lista italiana di 235 suggerimenti inizia con «Sapienza (Accademia)», «Sapienza (Abisso)», «Sapienza (Absalom)». Le 237 voci inglesi iniziano con «Academia Lore», «Absalom Lore», «Abyssal Lore». Confermare la prima voce, che si salva come `Academia Lore` in entrambe le lingue.
2. Harrow-Chosen → Seme dell’Harrow. Martelli, Chiavi, Scudi, Libri, Stelle, Corone (Hammers, Keys, Shields, Books, Stars, Crowns). Confermare Corone.
3. Zodiac Bound → Segno zodiacale. Dodici voci nell’ordine della descrizione, dal Drago del Sottosuolo alla Spadaccina fino all’Arciere. Confermare l’Arciere (`archer`).
4. Sign Bound → Costellazione. Tredici voci nell’ordine della descrizione, dal Tordo alla Portalanterna fino al Seguace. Confermare il Seguace (`follower`).
5. `E-cineta-weapon-infusion-L5` → Portale cinetico → Scelta. «Portale singolo», «Doppio portale» («Single gate», «Dual gate»). Selezionare il secondo, confermare.
6. `D-strega-famiglio-L5` con il 6° livello e Greater Lesson nel posto di classe del 6° → Lezione Superiore → Scelta. Quindici lezioni in ordine alfabetico nella lingua attiva, in italiano da «Lezione degli Elementi». Scegliere l’ultima voce.

### Lotto iniziale e primo correttivo
Ripetere a 375 e 1440 in IT e EN, su sessione finta. Fixture in `scripts/qa/fixtures`, salvo L3 in `SP/qa-codex/seguiti-l3-fix/L3-fix.json`. Per Q05 portare il Monaco al 16°, scegliere Fusione con Tigre e Drago e chiamarla Alba, ripetuto dieci volte per la versione lunga.

1. **D6**. Q05, Attacco → catalogo Armi → arma personalizzata. Scrivere due righe in Descrizione, selezionare e rilasciare sullo sfondo. Due finestre ancora aperte, testo e selezione conservati. Ripetere da Difesa con scudo e armatura sul Guerriero A con rune incorporate e da Pacchetto personalizzato. Un clic diretto sullo sfondo chiude il solo editor.
2. **D6**. Q05, riaprire l’editor dal catalogo. Il campo del nome è davanti e ha il fuoco, Esc lascia il catalogo, il secondo Esc torna alla scheda.
3. **D7**. BP2 mago, Creazione → Scuola arcana. Toccare la settima scuola, poi Tab, ultima scuola e Maiusc+Tab. Ogni volta riga a fuoco intera, dettaglio leggibile scorrendo nel proprio pannello.
4. **D10 e D11**. BP2, Difesa → Equipaggia scudo → Disco Affilato. Q05, Armi → Arco Lungo Composito. Attesi «Scudo da lancio 6 m», «Parabola 9 m», «Micidiale d10» e «Shield-Throw 20 ft», «Volley 30 ft», «Deadly d10». Controllare anche in Sfoglia.
5. **C3**. Q05 lungo, Talenti → Posizione della Fusione. Nome su una riga, tutte le risposte sotto, senza tagli.
6. **C1**. Q05, Attacco → Alba. Allontanare il puntatore. Una sola posizione con spunta, grassetto e fondo blu. Al secondo tocco torna spenta.
7. **C4 e singole**. Q05 con Armatura di Cuoio. Drago, Tigre, Sangue di Ferro e Alba disabilitati con «Devi essere senza armatura.» o «You must be unarmored.». Inondazione disponibile. Senza armatura entrare in Tigre, indossare il cuoio, uscire col pulsante. Con la dedizione del Danzatore al posto del Drago e Danzatore + Tigre, il solo Bastone dà il motivo relativo all’arma da fuoco. Con Tenace + Tigre manca l’armatura, indossandola la vieta Tigre.
8. **C14**. Q20 Esemplare → Scintilla Divina → Active Ikon. Icona intera, Victor’s Wreath accanto, tipo e oggetto sotto, Shift Spark su una riga propria a 375.
9. **A15 e A16**. In un profilo di prova simulare quota esaurita alla modifica del Guerriero A. Misurare Riduci, Esporta, Riprova e poi Espandi. A 375 almeno 44 px, barra ridotta alta 48. In Archivio creature aprire Troll Risucchiato Incatenato, Rigenerazione 20 alta almeno 44 px. In conflitto tra due schede anche Chiudi deve raggiungere 44.
10. **Fuori lista**. Q05, nuova scheda → Stato → Scudo di Drago, poi Altro → Creazione e livelli → posto libero di talento di classe. Sul Guerriero A, Difesa → scudo e Iniziativa → altra abilità con approvazione GM. A 375 nome scudo, opzioni di talento e intera conferma cliccabili e alte almeno 44 px.
11. **Innati**. L3, Incantesimi → Innati → Comando. A 1440 la cella contiene per intero «fino alla fine del prossimo turno del bersaglio», in EN «until the end of the target’s next turn».
12. **A7**. Q18 Ranger con Merisiel e Kyra collegate in due finestre. Ritardare la risposta in A, vendere un pugnale in Cassa comune. In B riprovare la vendita in sospeso e chiedere una nuova vendita prima che A riceva la risposta. Alla conclusione in A, entro il successivo controllo del blocco (500 ms a scheda attiva) il messaggio sparisce da B senza ricarica. Nessun secondo accredito per la prima vendita.
13. **D12**. L3, Creazione → Animale da Compagnia del Pirata → Incantesimo. Dieci opzioni, da Adattamento Rapido a Strigliare il Compagno, in EN da Familiar’s Resurrection a Watchdog. Scegliere Famiglio in Fase, confermare e riaprire. La risposta rimane la stessa.
    Per il correttivo usare la variante L3 di `SP/qa-codex/qa29/ordine.mjs`, che aggiunge Intelletto Acuto al 3°, Fabbro Mentale al 6° e Mantide Rossa all’8°. In Creazione e livelli leggere le tre tendine a 1440 e aprire le tre righe figlie a 375. Attesi Tempra, Riflessi, Volontà, Percezione (Fortitude, Reflex, Will, Perception), poi per l’arma 1d4, 1d6, 1d8, 1d10 e per la Mantide Sacrilego, Nessuna (Unholy, None). Scegliere la seconda voce di ciascuna lista, anche del Pirata, confermare nelle finestre e riaprirle. La seconda voce rimane selezionata e l’ordine resta invariato.

## Non verificato
Nessun login, cloud vero, dispositivo fisico, build o suite integrale. Chromium ha provato direttamente arma e scudo, la scansione copre le famiglie di sfondi senza montare ogni editor. Verifica delle maiuscole in Chromium sull’arco, delle altre etichette tramite regola condivisa. Glossario montato col componente reale in un contenitore da 267 px, quota simulata sulla scrittura. Il conflitto di vendita è stato riprodotto e verificato in DOM con rete e blocchi simulati, non in due finestre Chromium. Le ricette comprendono anche passaggi per il QA di integrazione. Nessun automatismo nuovo per il terreno o per le armi delle posizioni singole.

## Decisioni richieste
Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento
In questo worktree il caricatore predefinito di Vite tentava di scrivere in .vite-temp delle dipendenze condivise e riceveva EPERM. Usati il caricatore runner e una cache nello scratchpad. Un controllo preliminare del percorso della cache aiuterebbe a individuare questo caso. Per le finestre a due pannelli sarebbe utile una prova del kit che confronti i bordi della riga scelta e di quella a fuoco con l’area visibile dopo l’apertura del dettaglio.
