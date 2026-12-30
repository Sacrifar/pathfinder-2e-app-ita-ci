# Difetti Mago e Ranger

## Esito

Parziale per Aquatic Arsenal, punto 7. Ramo `claude/codex-difetti-mago`, base `b338be03c`, nessun commit. Fonte banco, rapporto `3cb293221`. Registro B1850–B1859. Casi minimi eseguiti sui lettori dell'app.

## File e comportamento

1. Player Core pp. 195, 198. Il libro parte con dieci trucchetti e cinque magie di 1° liberi. La scuola aggiunge una scelta di trucchetto, due distinte di 1° e una per nuovo grado fino al 9°. In `wizard-spellcasting.json` si legge “When you gain spell slots of a new rank, you also add an additional spell from your school's curriculum”. `featurePlanChoices` propone le scelte, `wizardSpellbook` le salva per scuola e posto e `classSpellExtras` ricostruisce le sole voci attive prima della Maestria. `characterSelections` supera l'eventuale scuola storica al cambio. Le risposte oltre il livello restano nel libro salvato. Una vecchia voce senza marca resta anche se ha fonte curriculum, non ha data o appartiene a un'altra scuola. Il grado viene dal catalogo, gli ID ignoti restano intatti. Una scheda vecchia può quindi avere più incantesimi del previsto e caselle di curriculum ancora da compilare.

## Test visti rossi prima del fix

- `wizardCurriculumBook.test.ts` › Magia Bellica e Mentalismo, tre scelte distinte, conserva voci ambigue. Tre rossi, poi tre verdi, inclusa riapertura JSON con migrazione. Verdi anche le 33 prove di Teoria Unificata e Maestria.
- Prima delle altre correzioni, 19 rossi tra `wizardCurriculumBook.test.ts`, `bookCantrips.test.ts` e `rangerPrey.test.ts`.

- N. 2–3. Teoria Unificata dava due ID vuoti. Magia Bellica con entrambi gli ID del talento restava a 1. Ora verdi i tre casi dopo la separazione fra Scuola e Curriculum in `wizardArcaneSchool` e il conteggio in `focusCalculator`. PC pp. 198, 200, 203 e 298. “School Spells … Hand of the Apprentice … Interdisciplinary Incantation” e “You gain the advanced school spell for your arcane school.” Il punto in più segue l'incantesimo, col tetto comune di 3.
- N. 4. Entrambe le scuole erano offerte tra le 21. Il piano principale e secondario controlla la Dedizione effettiva, lasciando leggibile la scelta salvata. Rage of Elements p. 58, “your chosen element's trait”, Rival Academies, Runelord, “only by wizards with the runelord class archetype”. Adeguata la fixture della prova sulla seconda classe con Dedizione, aggiunto il negativo senza. Non implementati i percorsi degli archetipi e delle rune. La Dedizione del Mago ha una propria domanda sulle scuole, invariata.

- N. 5. `bookCantrips.test.ts` › quattro stampe e attacchi del Magus. Il primo esempio minimale ereditava il lancio spontaneo dell'oggetto vuoto. Ripetuto con `initializeSpellcastingForClass`. `spellListData` e i controlli condivisi usano `preparedSlots[0]`. Il libro conserva tutti i noti, anche senza una preparazione. Nessuna selezione arbitraria al primo accesso. Il Mago conserva un posto per un trucchetto curricolare se nessun altro lo soddisfa. In pagina 4 sono separati noti e preparati. Il trucchetto del patrono resta disponibile fuori quota. Aggiornata la fixture di Colpo Magico con le due preparazioni esplicite.
  - Mago, PC pp. 195, 198, `wizard-spellcasting` “five cantrips … as well as one extra curriculum cantrip”.
  - Magus, Impossible Magic p. 10, `magus-spellcasting` “five cantrips each morning from the spells in your spellbook”.
  - Fattucchiere, PC p. 180, `witch-spellcasting` “five cantrips each morning from the spells your familiar knows”.
  - Necromante, Impossible Magic p. 28, `necromancer-spellcasting` “five cantrips each morning from your dirge”. Resta distinta la Dedizione con libro da quattro.

- N. 6–7. `wizardCurriculumBook.test.ts` › Magical Technologies 0/20, Shadow Veils 18/19, Corentyn Armada 19/20. Paragrafi e liste ora passano dal medesimo lettore, anche senza intestazione e con nomi semplici. Pathfinder #215, “1st: Mending, Runic Weapon, Summon Construct”. Cheliax, Infernal Inheritance, “5th: Shadow Blast, Slither”. Slither puntava al pacchetto dei talenti, corretto in `fixKnownClassFeatureDescription`. Ora 20/20 e 19/19. Per Corentyn “3rd: aquatic arsenal, Crashing Wave”, il nome viene letto ma restano disponibili 19/20. Nessun incantesimo corrispondente in Foundry o custom-items. Il manuale e la [lista della scuola](https://pathdb.net/class-feature/school-of-corentyn-armada) non danno una scheda completa. Sostituita la prova iniziale da 20 offerte con la verifica dei due nomi letti e della sola offerta reale al 3°. Rosso anche il caso con nomi e senza titolo, poi verde.

- N. 8. `rangerPrey.test.ts` › Preda Prescelta al 4° con `favored-prey` e `oGu9AtUAx0SpRXy8`. Zero scelte, poi quattro opzioni e sostituzione nel piano. PC p. 159, “When you gain this feat, choose animals, beasts, dragons, or both fungi and plants as your favored prey.” La categoria si salva nelle scelte del talento. L'azione gratuita resta una decisione al tavolo.
- N. 9. `wizardCurriculumBook.test.ts` › Vincolo non richiama il grado 10. Dieci usi al 19°, ora nove prima del beneficio di Superior Bond. PC pp. 197–200, `archwizards-spellcraft` “you can’t use 10th-rank slots with abilities … that let you cast spells without expending spell slots”. `classResources.test.ts` e `ResourcesPanel.usiRicordati.dom.test.tsx` si aspettavano ancora il 10° nel calcolo. Aggiornato il massimo dei due modelli indipendenti, mantenute le verifiche di spesa e ripristino.
- N. 10. `rangerPrey.test.ts` › raggiunge Martial Weapon Mastery al 13°, in quattro classi. Prima tutte leggevano `ejP4jVQkS48uKRFz`, ora `i6563IU7x4L9oRgC`. PC p. 155 per il Ranger. Il riferimento nei quattro JSON di classe porta alla stessa descrizione, “Your proficiency ranks for simple weapons, martial weapons, and unarmed attacks increase to master.” Cambia la fonte di regole, nessun aumento ulteriore.
  - Ranger, `ranger.json`, Weapon Mastery → Martial Weapon Mastery, prova Ranger al 12° e 13°.
  - Campione, `champion.json`, stesso riferimento e grado maestro, prova Champion al 12° e 13°.
  - Investigatore, `investigator.json`, stesso riferimento e grado maestro, prova Investigator al 12° e 13°.
  - Spadaccino, `swashbuckler.json`, stesso riferimento e grado maestro, prova Swashbuckler al 12° e 13°.

## Controlli incrociati

Altri lettori controllati: piano delle due classi, riepilogo del Mago, preparazione per grado, Maestria degli Incantesimi, riserva e lista dei focalizzati, pannello Incantesimi, Azioni, Colpo Magico, tiro dell'Arciere, stampa di pagina 4, contatori del Vincolo, descrizioni EN e IT, scelte del talento e privilegi raggiunti.

- Catalogo letto direttamente nei JSON. 21 scuole, 19 disponibili senza Dedizioni. 19 liste fisse, di cui 17 col tag di scuola arcana e due senza quel tag. Teoria Unificata non ha curriculum ed Elementale lo calcola per tratto. Con i cinque rami di Saggezza Radicata risultano 429 voci effettive, escluso il trattino del 9° della lista base. 428 corrispondono per nome e grado al catalogo, una manca. Un curriculum in paragrafi perso per intero e due parziali fra i 17 del banco.
- Quattro classi da libro provate su stampa e preparazione. Un solo talento di classe con l'elenco di Preda Prescelta. Una scuola con il Vincolo per grado. Quattro conflitti fra nome visualizzato e privilegio esistente puntato dallo UUID nelle classi, tutti relativi alla medesima Maestria.
- Giro di critica. `wizardCurriculumBook.test.ts` › cambio scuola, discesa sotto l'8°, undici più sette nel riepilogo, seconda classe, copia già appresa di Teoria Unificata. Trovati focalizzati inattivi ancora in lista, riepilogo a tre, risposte della seconda classe assenti e cancellazione della copia manuale. Adesso anche `wizardUnifiedTheory` rimuove solo le righe che ha marcato con `schoolGrantId`. Le vecchie righe ambigue rimangono.
- `SpellsPanel.offerte.dom.test.tsx` › Magia Bellica, sei preparati su undici noti anche dopo riapertura. Sulla base zero caselle. La prova passa dal controllo React, ripete la riapertura dopo ogni scelta e confronta la stampa. In `wizardUnifiedTheory.test.ts` la prima scuola diversa da Teoria era quella Elementale, ora vincolata. La prova di rimozione sceglie esplicitamente Magia Bellica. Corretto anche lo UUID italiano di Slither dopo il rosso di parità EN/IT.

## Checklist

1. **Test rosso prima del fix** · Sì per ciascun rilievo, con i dettagli e il limite del punto 7 sopra.
2. **Stringhe in entrambe le lingue** · Sì, cinque chiavi EN/IT per la categoria, provate le quattro opzioni italiane. Per il curriculum si riusano le chiavi esistenti.
3. **Nomi inglesi nell'interfaccia italiana** · Verificati i testi del piano e la parità dei riferimenti di scuola. Nessun controllo visivo completo.
4. **Slug e `_id`** · Sì, talento avanzato, Dedizioni e preda, più identificatori storici nel libro.
5. **Livello** · Sì, 5→2→5 per il libro, 8→7→8 per i focalizzati, 12→13 per i privilegi e limite del Vincolo al 19°.
6. **Righe inerti nel pannello situazionale** · N.a., nessuna nuova voce.
7. **Dati calcolati non salvati nell'inventario** · N.a., inventario invariato. Le copie nel libro hanno un'origine esplicita.
8. **Desktop e mobile** · Parziale, prove DOM sul pannello condiviso. Nessun browser.
9. **Doppia applicazione** · Sì, deduplica fra libro e noti, incantesimo già appreso, nessun secondo attacco da grado zero.
10. **Il report dice quello che fa il codice** · Sì, distinti i nomi letti dalle opzioni risolvibili.
11. **Regola dal manuale** · Sì per le regole disponibili, riferimenti e descrizioni sopra. Per Aquatic Arsenal è disponibile solo la citazione nella lista.
12. **Giro di critica** · Sì, riapertura, copia manuale, soglie, seconda classe e prove condivise.
13. **Estensione ad altri oggetti** · Sì, quattro classi da libro e quattro riferimenti alla Maestria elencati sopra.
14. **Test di tutta l'area, non solo i tuoi** · Mirati per import, funzioni, nomi e identificatori. Esclusi i controlli pesanti del brief.
15. **Tutte le strade dello stesso dato** · Parziale, lettori sopra. Nessuna sessione al tavolo o su dispositivo.
16. **Collisioni e doppioni** · Sì, stesso incantesimo da più fonti, due posti distinti di 1°, omonimi fra privilegi e parità delle traduzioni.

## Da ricontrollare nel browser

A 1440 e 375 px, in italiano e inglese, controllare piano, pannello Incantesimi, risorse, riepilogo del Mago e anteprima di pagina 4.

- `Q21-mago-bastone-del-fuoco-L5.json`. Scegliere Magia Bellica, compilare le caselle fino al 3° e preparare cinque trucchetti liberi e uno di scuola. Verificare 6/6, riaprire, scendere al 2° e tornare al 5°. Passare a Mentalismo. Restano le magie manuali.
- `SS2-mago-incantesimi-sacri-L8.json`. Scegliere Teoria Unificata e il talento avanzato. Verificare due focalizzati e due punti. Provare anche Tecnologie Magiche e il filtro dell'ultimo slot.
- `Q10s-mago-blink-charge-L20.json`. Con Teoria Unificata senza Superior Bond controllare nove usi del Vincolo.
- `DCP14-ranger-fitta-lupo-L5.json`. Prendere Preda Prescelta al 4°, scegliere Draghi, riaprire e cambiare in Funghi e piante.

## Non verificato

Nessun CSS toccato. Nessun browser, suite completa, build, `tsc -b`, audit o giro del banco. Nessun intervento in `src/certificazione` o nei JSON grezzi. Nessuna cancellazione automatica delle vecchie voci ambigue, anche se il libro resta sovrabbondante.

## Decisioni richieste

Nessuna per i casi risolti. Per completare Corentyn Armada serve la scheda integrale di Aquatic Arsenal. Senza una fonte sufficiente non è stato creato un oggetto in `src/data/custom-items`.

## Comandi eseguiti

Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Le prove contro la base hanno letto i sorgenti di HEAD in memoria con `git show`. Per gli script npm un precaricamento temporaneo nello scratchpad applica gli stessi limiti alle chiamate Vitest interne. Nessuna modifica agli script del repository.

- Prove su import e nomi dei lettori interessati, fra cui `getReachedClassFeatures`, `getFeaturePlanChoices`, `getBookSpellEntries`, `getSpellPrintData`, scuola, focalizzati e Vincolo. Su 101 file, 97 verdi, quattro rossi descritti sopra. Ripetuti i quattro e altri due con i nuovi casi, sei verdi, 1.194 prove passate e una saltata. Ulteriore ricerca per identificatori e nomi, tre file aggiuntivi, 192 prove verdi incluse la riconferma e la riapertura di Scuola Elementale con Fuoco su telefono e computer.
- Diagnostica TypeScript mirata sui 36 file TS/TSX iniziali, un TS2550 su `replaceAll` in `src/data/errataSystem.ts` per Oscillating Wave. La riga è già identica in HEAD. Il controllo mirato usa le librerie ES2020 del progetto e non equivale a una compilazione completa.
- Prima esecuzione di `npm run check:delegato -- --no-tsc --allow …` senza audit, 76 file verdi, lint senza nuovi avvisi, fixture QA rossa. Rilancio mirato di `qaFixtures.test.ts`, quattro rossi di serializzazione e riapertura nelle sole Q10 e O3S6. Il libro salvava Muro di Forza al 5° mentre il catalogo e PC p. 198 lo danno al 6° (“6th: disintegrate, wall of force”). Allineato solo quel numero in `qaFixturesB.ts` e nei due JSON di prova. Restano tutte e quattro le scelte salvate della Maestria, anche se due hanno lo stesso grado. Il lettore della Maestria consultava già il catalogo.
- `git diff --check` verde. Per `test:guardie` uso la variante `--skip-audit` prescritta dal brief.
- Seconda esecuzione di `npm run check:delegato -- --no-tsc --allow …` senza audit, area esplicita di 42 file nel worktree non committato. Verdi fixture QA e 76 file della configurazione principale. ESLint su 37 file con zero errori e nessun nuovo avviso, uno preesistente. Chiavi EN/IT allineate. Riga finale dello script

```text
ESITO: VERDE
```

- test:guardie: esito ROSSO in 517 s, unica esecuzione di `npm run test:guardie -- --skip-audit`. Principale 105 file verdi su 106, 6.366 prove passate, 33 saltate e due rosse. Isolati tre file e 15 prove verdi. Le due verifiche di `grantedFeatLevels.audit.test.ts` incluse nel gruppo principale segnalavano entrambe `wizardSpellbook.ts` tra i nuovi moduli che scrivono `grantedBy` senza essere nell'elenco dei moduli che concedono talenti.
- Correzione successiva. La provenienza dell'incantesimo extra di scuola ha un campo specifico, `schoolGrantId`. Il talento di Teoria Unificata continua a usare `CharacterFeat.grantedBy`. Confronto in sola lettura dei 28 sorgenti TS e TSX modificati esclusi i test con le rispettive versioni di HEAD, zero differenze nelle righe di scrittura di `grantedBy` e chiamate a `ensureGrantedFeats`, zero occorrenze nel libro. Nessuna modifica alle guardie. Non ripetuti `test:guardie` o il file di audit separato per i limiti del brief.
- Dopo la correzione, nuovo `check:delegato` con gli stessi parametri. Fixture QA e 76 file verdi, zero errori e zero nuovi avvisi ESLint su 37 file. Ripetuta la diagnostica TypeScript mirata su tutti e 37, solo il TS2550 preesistente sopra. Rimossi i temporanei di questa sessione, cache Vitest preesistente invariata.

```text
ESITO: VERDE
```
