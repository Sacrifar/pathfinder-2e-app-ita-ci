# Seguiti L5, caselle e concessioni
## Secondo ritocco su 6b81fa048
Ramo `claude/codex-seguiti-l5-fix`, rilievo 1 del ricontrollo. Aggiornate B1400 e B1401. Il rilievo 2 era già chiuso.

### Causa ed esito
Rilievo 1 chiuso per B1400 e B1401. Nessuna voce del ritocco rimasta aperta.

La migrazione dava precedenza al segnaposto di Foundry in `choiceMap` anche quando `choices` conteneva Natura. In `featChoiceMigration.ts` la pulizia precede la lettura delle due forme. Le chiavi estranee restano intatte. In assenza di una scelta precisa del padre, una risposta vera di Garanzia rimane modificabile. Il solo `lore` generico può essere stato scelto dal giocatore. Rimane salvato, ma piano e Talenti non lo presentano come abilità già scelta sulla copia concessa. La Garanzia personale resta indipendente.

Altri lettori controllati: `featPlanChoices` alimenta `levelSections` e la finestra della scelta su desktop e telefono. `featChoiceDisplay` ricavava anche un'etichetta dalle posizioni salvate senza casella, usata da `FeatsPanel` nella riga e nel dettaglio. `featSkillEffects` applica Garanzia dalla prima posizione dopo la migrazione. Fra le preselezioni dei talenti Foundry, solo Peso dell'Esperienza indicava un valore `{item|…}` per Garanzia.

### Test visti rossi prima del fix
In `featPlanChoices.seguiti.test.ts` quattro rossi iniziali. «L5 prima del lotto, nessuna risposta apparente di Garanzia» per Peso e Gnomo, «L5 Peso con Lore senza materia» e «L5 il modello in un solo campo». Riprodotti il testo grezzo, le etichette Sapienza e Lore e la perdita di Natura. Dopo la prima correzione, 67 prove verdi tra seguiti, etichette e le due suite di migrazione.

Il giro di critica ha dato un quinto rosso, «L5 un modello al posto della materia non sostituisce la Garanzia salvata». Inserito al posto della materia, il segnaposto diventava il nome di una Sapienza fittizia che sostituiva Natura. Ora la migrazione pulisce anche Peso dell'Esperienza e la Sapienza Aggiuntiva concessa da Ossessione Gnomesca prima di sincronizzare la Garanzia, indipendentemente dall'ordine delle voci. Tutti e cinque i casi sono verdi.

### Verifiche del secondo ritocco
- `matrix.mjs` nello scratchpad, 624 combinazioni sulle due schede precedenti al lotto. ID Foundry e slug, solo posizione, solo mappa e ambedue. Risposte assenti, vuote, abilità, categoria Lore e materia precisa, più il segnaposto su Garanzia. Tre aperture al 10°, discesa al 4° e risalita al 10°. Risposta attesa e stabile in ogni caso. La scelta precisa della fonte continua a prevalere. Controllati anche i menu IT ed EN.
- Chromium in sessione finta, 28 schermate in `SP/qa-codex/seguiti-l5-fix3/shots`, con sonde e letture del piano nella cartella superiore. Entrambe le schede riprodotte e ricontrollate a 1440 e 375 in IT ed EN. Nessun segnaposto o scorrimento orizzontale dopo la correzione. A 1440 verificati anche Talenti, la scelta della materia e la riapertura. Con la sola categoria in Peso, Garanzia indica «Non selezionato» o «Not Selected». Dopo Sailing, una sola Garanzia attiva su Sailing Lore. Nessun errore di pagina. In console, richiesta a Google Fonts bloccata dalla sonda e avviso sul meta tag mobile, presenti anche prima.
- Vitest senza cache, un solo fork e un comando alla volta. `qaFixtures` verde con 3.479 prove superate e 32 già saltate, `prepareStoredCharacter.stability` 1/1, `grantedFeatLevels.audit` 204/204 e `importCycles` 9/9. Compilatore TypeScript del repo con `types.mjs` sui quattro file TS modificati, zero errori.
- `area.mjs` ha eseguito 42 file in 236,87 s, 1.165 prove superate, inclusi i cinque casi nuovi, la stampa, il piano, il pannello Talenti, le copie e le viste mobili. Per `copieConcessioni` la sonda usa `fast-check` 5.0.1 già installato in `doppio-1-codex`, stessa versione dichiarata qui. Nessuna dipendenza aggiunta.
- `npm run check:delegato -- --base HEAD --no-tsc --allow <sei file del diff>` verde senza audit, con `one.cjs` per limitare Vitest a un fork senza cache. ESLint sui quattro file TS, fixture QA e 22 file vicini verdi. Ripetuti anche stabilità e livelli delle concessioni dopo la quinta prova. `git diff --check` pulito. Risultati in `SP/qa-codex/seguiti-l5-fix3/esiti.txt`.
- Nessun CSS o testo nuovo. Nessun intervento sulle varianti, sui dati Foundry o sul rilievo 2. `test:guardie` generale non eseguito, nessuna PR prevista. Esclusi suite completa, build, `tsc -b` completo e CI.

### Da ricontrollare nel browser
Usare le schede in `SP/qa-codex/seguiti-l5/` nella sessione finta sulla porta 5196, a 1440 e 375 px in IT ed EN. Sul telefono aprire Altro → Creazione.

- `L5-weight-prima.json`. Al 5° leggere Peso dell'Esperienza con abilità vuota. Nessuna riga Garanzia — Abilità. Scegliere Sapienza e lasciare la sottocategoria vuota. Nessun valore o opzione `{item|…}`. Inserire Sailing nella sottocategoria, confermare e riaprire. In Abilità, Sapienza (Navigazione) ha Garanzia.
- `L5-gnome-prima.json`. Al 1° Sapienza Aggiuntiva chiede la sottocategoria. Nessuna riga Garanzia — Abilità e nessuna etichetta Sapienza accanto alla Garanzia in Talenti. Scrivere Sailing e confermare. Alla riapertura Garanzia vale su Sapienza (Navigazione), in EN Sailing Lore.

## Correttivo su 9446aa816
Ramo `claude/codex-seguiti-l5-fix`, senza commit, push o PR. Le sezioni da «Esito» in poi descrivono il lotto originario.

**Esito del correttivo** ‒ Chiusi i quattro rilievi della revisione e le due aggiunte. Tutti riprodotti. Aggiornate B1400, B1401, B1404, B1407, B1414 e B1415, aggiunta B1416. L5.3 e L5.7 restano fuori da questo correttivo. Il rosso di Q22j riportato nel lotto originario è risolto.

- Rilievo 3, K16 parte 1. Dopo un errore di scrittura in audit-out, usato AUDIT_OUT nello scratchpad. Riprodotti esattamente il passaggio da atteso-assente ad atteso di Aquatic Adaptation e il calo da 1 a 0 del relativo caso noto. Spostata la sola occorrenza e tolta la chiave da KNOWN_CASES.
- Ritocco B1407 su `eb463c8dc`. Rimosso da `GROUPS` il solo difetto `concessione:breath-control` e tolti entrambi i richiami da [Seguiti in attesa](seguiti-in-attesa.md). In K16 resta un solo difetto, Energized Spark (7 regole). Riprodotto il rosso di Obsidian, poi 76/76 prove verdi in sequenza con `maxForks=1` (Obsidian 61, K16 parti 1–4 sul campione ordinario 13, elenchi noti 2). Verdi anche `tsc` mirato, ESLint e `check:delegato --no-tsc` con le fixture QA.
- Sette prove rosse in featPlanChoices.seguiti sulla base. Due aperture con risposta mancante, due casi con Sapienza, ordine di Capacità 3 in entrambe le lingue e nomi di Breaker Surki.
- Rilievo 3, C22. Riprodotti i due rossi di sceltaTalentiSelettore alle righe 121 e 132. Tolto dai casi noti solo qi-spells, totale da 4 a 3.
- Rilievo 3, concessioni. Riprodotti i due rossi di grantedFeatLevels alle righe 554 e 576. Registrata la scrittura in featChoiceMigration. La stirpe concede il bonus al 1° fisso e conserva la propria copia anche con una personale al 1°. ensureGrantedFeats in quel caso ometterebbe il bonus.
- Rilievo 3, Q22j. Rossi i due confronti in qaFixtures e la stabilità in prepareStoredCharacter.stability. Allineato il JSON alla copia generata con buildQaFixture. Il confronto con la base mostra solo la concessione di Breath Control.

### Scelte del correttivo
- Rilievi 1 e 2, B1400 e B1401. La migrazione sovrascriveva la risposta di Garanzia con la stringa vuota o con la categoria. Ora `assuranceLink` verifica la fonte e la risposta. Con la sola categoria Sapienza, la casella della Garanzia resta modificabile. Con un talento senza risposta si conserva la Garanzia già compilata. La scelta precisa del talento governa la copia bonus e blocca anche i vecchi menu aperti. Se il giocatore svuota esplicitamente la materia, si svuota la sola risposta che ne derivava. Per lo Gnomo la fonte è Sapienza Aggiuntiva concessa dalla stessa copia di Ossessione Gnomesca (Player Core p. 52).
- Aggiunta 2, B1416. La descrizione completa di Weight of Experience nel JSON di Season of Ghosts concede addestramento e Garanzia nella medesima abilità. Player Core p. 240 distingue le singole materie di Sapienza. Il volume di Season of Ghosts non è fra i txt disponibili. Il piano riusa la casella di sottocategoria di Sapienza Aggiuntiva. Per le vecchie schede resta vuota, senza dedurla dalla Garanzia. `getFeatChoiceTrainings` crea la riga al livello della scelta prima dell'applicazione di Garanzia. Si ottiene addestramento senza gli aumenti di Sapienza Aggiuntiva. Cambiare abilità nasconde la casella e toglie l'addestramento dato da quella fonte.
- Rilievo 4, B1404. Pirate’s Pet (High Seas pp. 92–93) offre le dieci capacità ordinarie più sei da famiglio. L'ordine alfabetico inglese della lista completa consente a `planOptionOrder` di riordinarla anche per nome italiano come le prime due. Gli identificatori sono invariati.
- Aggiunta 1, B1415. Per il Surki Distruttore le due etichette mancavano nei dizionari. Riprese dalla descrizione italiana del retaggio (Howl of the Wild p. 48), Cuneo da Scavo e Speroni di Ancoraggio. Nel glossario sono provvisorie come le altre sei.
- Altri lettori controllati: getFeatPlanChoices, setFeatPlanChoice, featChoiceDisplay, getChoiceOptions, grantOwnership, recalcAbilitiesSkills, featSkillEffects, LevelSidebar, PlanChoiceModal e MobileCharacterSheet. Aggiornata la mappa. Nessuna modifica al CSS.
- Dopo il fix, 95/95 verdi in featPlanChoices.seguiti, featPlanChoices e importCycles, inclusi i sette rossi. Nelle prove l'apertura passa per prepareStoredCharacter dopo serializzazione JSON.

### Verifiche del correttivo
- Chromium in sessione finta, IT ed EN, desktop 1440 e mobile 375. Prima e dopo sui cinque personaggi. Nessuno scorrimento orizzontale nelle misure del documento e delle righe esaminate. Nell'ambiente con richieste esterne bloccate la console riporta in entrambi i giri una risorsa non caricata e l'avviso sul metadato Apple. Nessuna eccezione di pagina.
- In italiano, prima del fix, alla prima apertura Sailing Lore diventava Lore e Natura diventava una stringa vuota in entrambe le schede incomplete. Dopo il fix, due riaperture e discesa e risalita con i pulsanti del piano preservano tutte e tre le risposte. Scrivendo Baking al 5° in Peso dell’Esperienza e confermando, anche dopo due ricariche complete la riga di Panificazione è addestrata con Garanzia. Al 4° la risposta rimane salvata e non dà effetti, al 5° torna attiva. I due menu del Surki e del pirata sono stati aperti anche a 375 in entrambe le lingue.
- `fixture.mjs` ha rigenerato Q22j nello scratchpad con `buildQaFixture`. Una sola copia e nessuna differenza rispetto al file aggiornato, anche al successivo ricalcolo dei talenti. `git diff --no-index` senza differenze.
- Vitest senza cache, minForks e maxForks a 1. `grantedFeatLevels.audit.test.ts`, `qaFixtures.test.ts` e `prepareStoredCharacter.stability.test.ts` verdi in 190,62 s, 3684 superati e 32 già saltati. I cinque test prima rossi passano.
- Con `vitest.audit.config.ts`, `sceltaTalentiSelettore.audit.test.ts` e `k16Occorrenze.audit.test.ts` verdi, 13/13 in 150,38 s. K16 parte 1 ha provato il campione ordinario di 173 occorrenze su 2584. Nessun altro atteso cambiato. Tutti i nove rossi del rilievo 3 risultano risolti nelle prove locali.
- `types.mjs`, compilatore TypeScript del repo con tsconfig.json, diagnostica sintattica e semantica dei 10 file TS cambiati, zero errori. `git diff --check` pulito.
- Giro esteso, 380/380 in 18 file in 172,01 s. Include importCycles, rawFeatsReads, i18nParity, FeatBrowser.seguiti, copieCatalogo, repeatableGrantsOnOpen e grantOwnership.fissate. Alcune prove sono ripetute fra i giri.
- `npm run check:delegato -- --base 9446aa816 --no-tsc --allow <16 file del diff>` verde senza audit. Area, residui, sezioni, parità, ESLint sui 10 file TS, fixture e 23 file vicini verdi. `one.cjs` precaricato per imporre un solo fork senza cache anche a Vitest avviato dallo script. Log in `check.log`, `area.log`, `types.log`, `b1.log`, `b2.log` e `fixture.log` nello scratchpad.
- Giro di critica. Menu di Garanzia già aperto prima di specificare la materia e casella della materia aperta prima di passare a Natura, entrambi respinti dopo il cambio. In Chromium, in entrambe le lingue, compilate anche le due schede con Natura salvata. Alla riapertura compare Garanzia su Arcano per Peso dell’Esperienza e su Sapienza (Navigazione) per Ossessione Gnomesca. Gli stati salvati confermano una sola Garanzia attiva. Le sonde usano il kit del repo e la sessione finta. Nessun login.
- Limiti del correttivo. Nessuna CI, suite integrale, build, `tsc -b` completo o `test:guardie` generale, come da perimetro dei controlli locali senza PR. Fra gli audit eseguiti solo quelli mirati, senza rigenerazione globale delle basi. Nessun intervento su varianti, certificazione o dati Foundry.

### Ricette del correttivo
Sessione finta su localhost, porta 5196. File di partenza, sonde, stati e immagini in `SP/qa-codex/seguiti-l5-fix` (sottocartella `shots` per le immagini). Sul telefono il piano si apre da Altro → Creazione e livelli. Confrontare in IT ed EN a 1440 e 375 px.

| File | Passi e atteso |
|---|---|
| lore.json | Al 5° leggere Peso dell’Esperienza con Sapienza e campo di sottocategoria vuoto. La Garanzia è ancora modificabile su Sapienza (Navigazione), già addestrata al 2°. Riaprire due volte, scendere al 4° e risalire al 5°. Scrivere Baking nella sottocategoria del 5° e confermare. Riaprire due volte e ripetere il cambio di livello. Al 4° manca Baking Lore, al 5° ritorna addestrata con Garanzia, senza una seconda domanda. |
| empty.json | Al 5° lasciare vuota l'abilità di Peso dell’Esperienza. Riaprire due volte, scendere al 4° e tornare al 5°. Garanzia resta su Natura. Scegliere Arcano per il talento. Garanzia passa ad Arcano. |
| gnome.json | Lasciare Sapienza Aggiuntiva vuota. Riaprire due volte e fare 2 → 1 → 2. Garanzia resta su Natura. Compilare la sottocategoria con Sailing. Garanzia passa a Sapienza (Navigazione). |
| pirate.json | Al 4° aprire Capacità 3 dell’Animale Domestico. Le 16 opzioni vanno da Accompagnatore a Volante in italiano e da Accompanist a Valet in inglese. |
| surki.json | Al 9° aprire Grande Metamorfosi, leggere Cuneo da Scavo e Speroni di Ancoraggio. In inglese Digging Wedge e Claw Spikes. |
| scripts/qa/fixtures/Q22j-lucertoloide-L5.json | Aprire Talenti e verificare una sola concessione di Controllo del Respiro al 1°. Per C22 usare la ricetta D1 del lotto originario. |

## Esito
Ramo `claude/codex-seguiti-l5`, senza commit, push o PR.

- Corrette 14 voci. L5.1, L5.2, L5.4–6, L5.8–14, D1 e D10.
- L5.3 non riprodotta, casella già presente sulla base. Da chiudere separatamente dopo la verifica del coordinatore.
- L5.7 riprodotta e aperta (B1406). Servono modifiche anche fuori dal lotto.
- Registro B1400–B1415, B1402 libero. Elenco in attesa lasciato al coordinatore.
- D10, proposte inserite in GLOSSARIO-IT come provvisorie. Ali Luminose, Membrane Risonanti, Carapace Rinforzato, Campo Smorzante, Raggio della Lanterna e Strobo della Lanterna.

## File e comportamento
- L5.1 e L5.2. In featChoiceMigration e featPlanChoices la copia bonus di Assurance segue l'abilità di Weight of Experience (Season of Ghosts, JSON) o la Sapienza di Additional Lore di Gnome Obsession (Player Core p. 52). Prima conservava rispettivamente il modello Foundry o «lore». Una sola risposta governa la concessione.
- L5.3 non riprodotta. La casella testuale obbligatoria di Additional Lore era già presente, vuota e non facoltativa alla riapertura. Il rosso dello stesso test riguardava solo la seconda domanda di Assurance (L5.2).
- L5.11. Le due preselezioni di Seasong e Web Weaver arrivavano solo alla presa o in presenza di copie concorrenti. Alla riapertura la migrazione legge il GrantItem per canto e tessitura solo sulle copie concesse senza risposta. Lascio le risposte personali. Howl of the Wild p. 36, The Mwangi Expanse p. 104.

## Test visti rossi prima del fix
- featPlanChoices.seguiti.test.ts, L5.1, L5.2, L5.11 (entrambi i casi). Con grantOwnership.fissate 38/38 verdi.
- Il controllo esteso ha poi trovato altre due regressioni su Weight of Experience. copieCatalogo e repeatableGrantsOnOpen mostravano che, ricreando una copia, il modello Foundry tornava al posto della risposta. Una prova con Garanzia personale e Ossessione Gnomesca ha mostrato lo stesso problema con «lore». featSupplementRules esclude ora le due preselezioni simboliche prima della ricostruzione delle copie. Due prove con chiave indicizzata vuota hanno mostrato che poteva nascondere la risposta di Seasong e Web Weaver. featChoiceMigration pulisce gli alias della sola risposta mancante.
- featPlanChoices.seguiti.test.ts, L5.4–6 e L5.14. Prima risultavano solo l'ambiente acquatico e due capacità, mancava la Velocità e la seconda casella offriva alchimia. Ora featPlanChoices e featChoiceDisplay mostrano le due capacità fisse oltre alle scelte, la terza del pirata (10 ordinarie e 6 da famiglio), la Velocità da 7,5 m portata a 12 m e specialità distinte anche a menu aperto. Le risposte non più applicabili restano salvate. High Seas pp. 18–19 e 92–93, Player Core p. 259, Character Guide r. 1253. Aggiornata l'aspettativa di quattro caselle in featPlanChoices.test.ts per le due concessioni speciali, mantenute le due scelte ordinarie. 72/72 verdi.
- featPlanChoices.seguiti.test.ts, L5.8, L5.9, L5.12. Nessun Breath Control, copia vuota vincente e Society invece di Religion. Ora featChoiceMigration sincronizza il bonus della capacità della stirpe (Player Core 2 r. 1651), redundantFeatCopies privilegia una risposta fra le copie in gioco e featSkillGrantWalk usa la tradizione (Player Core p. 222). Le prove di sovrapposizione in featPlanChoices.banco e SkillTrainingModal.positions.dom usano ora Religione. La classe Strega resta su Società, verificata in witchSpells.test.ts.
- FeatsPanel.seguiti.test.tsx, L5.13 IT/EN. Prima due copie contavano due. FeatsPanel usa il medesimo insieme del piano e conserva la riga con la nota anche nel dettaglio. Ho separato l'etichetta dalla classe CSS dei talenti di variante inattivi dopo il controllo FeatsPanel.archetype. Divine Mysteries p. 274, Player Core p. 263. Le sei suite del gruppo hanno dato 94/94 verdi.
- FeatBrowser.seguiti.test.tsx, D1. Terza copia offerta dopo entrambe le magie. FeatBrowser usa le opzioni del piano meno le scelte delle altre copie, anche future, escludendo il posto aperto. Provati sostituzione, doppione e ID misti. Nessun incantesimo aggiunto (Player Core 2 r. 7402).
- featPlanChoices.seguiti.test.ts, D10. Tutti e tre i retaggi mostravano identificatori trasformati in nomi inglesi. Le sei etichette del menu sono bilingui, i dati salvati restano gli stessi. Le due della Lanterna riprendono i nomi delle azioni. Glossario provvisorio. Howl of the Wild, r. 3302–3320.
- dedicationRequirements.seguiti.test.ts, L5.10. La catena di 150 candidati più il ricontrollo rileggeva il piano a ogni chiamata. Ora una lettura a parità di scheda immutabile, catalogo, risolutore e livello. Il calcolo incrementale delle Dedizioni mantiene la lettura aggiornata. Prova sul numero di letture, senza soglia di tempo dipendente dal PC.
- L5.7 riprodotta, fermata per confine di lotto. La sonda Chromium sulla base, PG L5-splinter-prima, Chierico 10 di Sarenrae, restituisce solo `feat-0-domainInitiate`, nessuna scelta per Splinter Faith. Divine Mysteries p. 9 richiede quattro domini, uno al massimo esterno e non anatema, passaggio dei primari esclusi ad alternativi, perdita degli effetti incompatibili e intensificazione ridotta di un rango per il dominio esterno. `classSpellExtras.ts` e `archetypeSpellFeats.ts` passano solo l'ID dell'incantesimo. `spellHeightening.ts`, `spellRollModifiers.ts` e `spellVariants.ts` calcolano il rango ordinario senza la scelta. Anche `printSpellPage.ts` (L4) usa il solo livello. Non ho introdotto una selezione che produrrebbe il rango errato. Serve un lotto coordinato con lettori di scheda, tiro e stampa.

## Da ricontrollare nel browser
Le fixture JSON di partenza sono in `SP/qa-codex/seguiti-l5/L5-<nome>-prima.json`. Le genera la sonda qa.mjs dalla base con i dati dell'app. Aprire il PG in sessione finta. Su telefono aprire Altro e poi Creazione e livelli oppure Talenti. Su desktop il piano è a sinistra. Provare a 1440 e 375 px in italiano e inglese.

| Voce e fixture | Passi e atteso |
| --- | --- |
| L5.1 weight | Al 5° scegliere Arcano in Weight of Experience. Garanzia indica Arcano. Passare a Natura, scendere al 4° e risalire al 5°. Garanzia ricompare solo su Natura. |
| L5.2–3 gnome | Al 1° aprire Sapienza Aggiuntiva, scrivere Sailing e confermare. Un solo campo obbligatorio per la Sapienza, Garanzia sulla stessa Sapienza. Sostituire con Baking e riaprire la scheda. |
| L5.4 sea | Nel piano al 1° vedere Acquatico, Scurovisione e Resistente già indicati. Entrambe le scelte libere escludono le due capacità fisse. |
| L5.5 pirate | Al 4° aprire Capacità 3, scegliere Valletto. Non compare tra le prime due. Scendere al 3° e risalire, Valletto resta. |
| L5.6 sea | Scegliere Movimento Rapido e Volante, poi Volo nella Velocità da 12 m. Sostituire Volante con Scavatore. Resta disponibile Nuoto. Ripristinare Volante, torna Volo. |
| L5.7 splinter | Al 1° controllare Splinter Faith. Mancano ancora le quattro scelte. |
| L5.8 lizard | Talenti, verificare una sola copia bonus di Breath Control. In Creazione cambiare stirpe in Umano, il bonus sparisce. |
| L5.9 pet | Talenti, confrontare le copie del 3° e del 7°. Per provare il confronto senza eredità delle risposte usare il test L5.9. Il ricalcolo completo può già aver trasferito la risposta Uccello alla prima. |
| L5.10 pirate | Aprire il posto di classe del 4°, poi cambiare filtro di archetipo e riaprire il posto. Pirate's Pet resta disponibile per la Dedizione al Pirata. La prova strumentale in dedicationRequirements.seguiti.test.ts misura una lettura del piano su 150 voci. |
| L5.11 seasong e weaver | Aprire Talenti sui due salvataggi con concessione vuota. Leggere rispettivamente canto per Virtuosic Performer e tessitura per Specialty Crafting, anche dopo la riapertura. |
| L5.12 witch | Dalla Dedizione al 2° scegliere Coro Politico. Religione addestrata, Società non addestrata. |
| L5.13 copy | Talenti, due Robustezza, quella del 3° con «Copia senza effetto», totale 2 inclusa la Dedizione. Prima erano 3. |
| L5.14 dwarf | Prima specialità Alchimia, aprire la seconda. Alchimia assente. Scegliere Tessitura e riaprire la prima, Tessitura assente. |
| D1 monk | Aprire il posto di classe del 4°, cercare Qi Spells. Assente. Riaprire invece il posto occupato al 2°, la scelta è disponibile. |
| D10 surki | Al 9° aprire Grande Metamorfosi, verificare Ali Luminose e Membrane Risonanti. Cambiare lignaggio in Hardshell e poi Lantern, confrontare le altre due coppie col glossario. |

## Checklist
1. Sì, prove rosse sopra. L5.3 verde fin dalla base sulla domanda di Sapienza.
2. Sì, dizionari IT ed EN.
3. Sì, etichette Surki e famiglio verificate sul piano.
4. Sì, ID e slug nelle concessioni, apostrofo del pirata incluso.
5. Sì, discesa e risalita con caselle conservate.
6. N.a., nessun nuovo interruttore situazionale.
7. N.a., nessun dato di inventario.
8. Pannello e piano comuni a desktop e telefono.
9. Sì, il bonus Breath Control e Robustezza contano una volta sola.
10. Esiti e limiti per voce riportati sopra.
11. Manuali e description letti per i comportamenti interessati. Per Weight of Experience disponibile il JSON, non il volume tra i txt. Nessun estratto copiato nel repo come da brief.
12. Riapertura, rimozione della fonte, selezione a finestra già aperta, risposte vecchie e livelli futuri.
13. N.a., nessuna estensione ad altri talenti.
14. Test mirati, ricerca per nomi e identificatori. Aspettative aggiornate per Pet e addestramento della Dedizione come sopra.
15. Altri lettori controllati: featSkillEffects, recalcAbilitiesSkills, grantOwnership, levelSections, featSlotUsage, featChoiceDisplay, FeatsPanel, featChoiceOptions, repeatableChoiceCopies e lettori del rango per L5.7.
16. Sì, risposte duplicate importate, fratelli della stessa concessione, ricalcolo ripetuto e conteggio tra gruppi.
## Comandi eseguiti
- Vitest locale in serie, `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. I gruppi includono le quattro nuove suite seguiti, i test di piano, concessioni, pannelli, addestramento e cicli d'importazione. Alcuni test si ripetono tra gruppi.
- `node area.mjs` nello scratchpad, ricerca delle suite correlate per nome e ID nei file di test. Al primo giro 43 suite verdi, due rosse come descritto sopra, un test già saltato in classFeatureDescriptionsIt. archetypeMembership richiede fast-check, assente nel node_modules di questo worktree. Dopo il primo errore di caricamento ho risolto il modulo nella sonda con un alias in sola lettura al worktree doppio-1-codex (versioni del lockfile). Nessuna installazione o modifica delle dipendenze.
- Rilancio mirato finale di featPlanChoices.seguiti, repeatableGrantsOnOpen, copieCatalogo, grantOwnership.fissate e importCycles. 69/69 verdi, comprese entrambe le suite prima rosse.
- `node types.mjs` con il compilatore TypeScript del repo e tsconfig.json, diagnostica sintattica e semantica dei 18 file TS/TSX cambiati, zero errori. In SkillTrainingModal.positions.dom.test.tsx sostituito anche un uso preesistente di `.at(-1)` incompatibile con la libreria configurata.
- `npm run check:delegato -- --base HEAD --no-tsc --allow <21 file modificati>` senza audit, con precaricamento di one.cjs per imporre un solo fork e disattivare la cache. Area, controlli statici, IT/EN, ESLint sui 18 file e 35 file di test vicini verdi. `git diff --check` pulito.
- **Unico controllo rosso**, qaFixtures.test.ts. Due confronti su Q22j-lucertoloide-L5, 3477 test passati e 32 saltati. La fixture del repo è fuori dall'elenco del brief. La sonda separata `fixture.mjs` genera solo il nuovo JSON nello scratchpad, usando buildQaFixture e la specifica di Q22j. Il confronto con il file del repo, anche con `git diff --no-index`, conferma che cambia solo l'aggiunta del bonus Breath Control al 1° livello. La sonda conferma che i talenti restano identici al ricalcolo successivo. Per l'integrazione serve riallineare `scripts/qa/fixtures/Q22j-lucertoloide-L5.json` e rilanciare il controllo.

## Prove in Chromium
Sessione finta su localhost:5196, profilo isolato e risorse esterne bloccate. Sonde server.mjs e qa.mjs, salvataggi e screenshot in `SP/qa-codex/seguiti-l5` (immagini in `shots`). Per la base il server carica da HEAD i moduli modificati. I primi tentativi interrotti per caricamento lento e per il selettore del vecchio menu mobile sono stati ripetuti sul menu Altro.

- Prima e dopo, 1440×900 e 375×812, italiano e inglese. In copy il totale passa da 3 a 2. Robustezza al 3° resta leggibile con la nota in entrambe le lingue, quella al 2° è attiva. In sea compaiono le due capacità concesse, entrambe escluse dai due menu liberi. Nessuno scorrimento orizzontale nelle schermate misurate.
- In gnome la domanda obbligatoria di Sapienza è presente sulla base, visibile in `prima-gnome-1440-it.png`. Dopo il fix sparisce la seconda domanda di Garanzia. La sonda sul piano conferma anche Breath Control sul Lucertoloide e la terza capacità del pirata.
- Seconda serie dopo la correzione, stesse larghezze e lingue. In pirate la terza casella obbligatoria ha 16 opzioni e le prime due ne hanno 10. In surki la scelta del retaggio Elytron mostra Ali Luminose e Membrane Risonanti, Glowing Wings e Resonating Membranes in inglese. A 375 px controllato anche il selettore aperto.
- Le altre ricette restano per il QA manuale. Le fixture importate che richiedono ricalcolo si possono aggiornare scendendo e risalendo di livello o con una nuova apertura tramite importazione.

## Non verificato
Nessun CSS modificato. test:guardie non eseguito, nessuna PR nel brief. Niente build, suite completa, audit, tsc -b completo o CI. Nessun cambiamento a certificazione o varianti.
## Decisioni richieste
Coordinare L5.7 con L4. I sei nomi del Surki restano provvisori.
## Candidato strumento
Controllare le concessioni di Assurance che conservano una categoria generica o un riferimento Foundry al posto dell'abilità effettiva.
