# Difetti Mago e Ranger

## Esito

Ramo `claude/codex-difetti-mago`. Il primo lotto da `b338be03c` è nel commit `d097fdee5` (fonte banco, rapporto `3cb293221`, B1850–B1859). Il ritocco parte da quel commit, senza nuovi commit. Vedi [Ritocco 1](#ritocco-1) per K9 e B1860–B1869. Corentyn Armada è completa.

## File e comportamento

1. Player Core pp. 195, 198. Il libro parte con dieci trucchetti e cinque magie di 1° liberi. La scuola aggiunge una scelta di trucchetto, due distinte di 1° e una per nuovo grado fino al 9°. In `wizard-spellcasting.json` si legge “When you gain spell slots of a new rank, you also add an additional spell from your school's curriculum”. `featurePlanChoices` propone le scelte, `wizardSpellbook` le salva per scuola e posto e `classSpellExtras` ricostruisce le sole voci attive prima della Maestria. `characterSelections` supera l'eventuale scuola storica al cambio. Le risposte oltre il livello restano nel libro salvato. Una vecchia voce senza marca resta anche se ha fonte curriculum, non ha data o appartiene a un'altra scuola. Il grado viene dal catalogo, gli ID ignoti restano intatti. Una scheda vecchia può quindi avere più incantesimi del previsto e caselle di curriculum ancora da compilare.

## Test visti rossi prima del fix

- `wizardCurriculumBook.test.ts` › Magia Bellica e Mentalismo, tre scelte distinte, conserva voci ambigue. Tre rossi, poi tre verdi, inclusa riapertura JSON con migrazione. Verdi anche le 33 prove di Teoria Unificata e Maestria.
- Prima delle altre correzioni, 19 rossi tra `wizardCurriculumBook.test.ts`, `bookCantrips.test.ts` e `rangerPrey.test.ts`.

- N. 2–3. Teoria Unificata dava due ID vuoti. Magia Bellica con entrambi gli ID del talento restava a 1. Ora verdi i tre casi dopo la separazione fra Scuola e Curriculum in `wizardArcaneSchool` e il conteggio in `focusCalculator`. PC pp. 198, 200, 203 e 298. “School Spells … Hand of the Apprentice … Interdisciplinary Incantation” e “You gain the advanced school spell for your arcane school.” Il punto in più segue l'incantesimo, col tetto comune di 3.
- N. 4. Entrambe le scuole erano offerte tra le 21. Il piano principale e secondario controlla la Dedizione effettiva, lasciando leggibile la scelta salvata. Rage of Elements p. 58, “your chosen element's trait”, Rival Academies, Runelord, “only by wizards with the runelord class archetype”. Adeguata la fixture della prova sulla seconda classe con Dedizione, aggiunto il negativo senza. Non implementati i percorsi degli archetipi e delle rune. Dal ritocco 1 il filtro vale anche per la domanda della Dedizione del Mago.

- N. 5. `bookCantrips.test.ts` › quattro stampe e attacchi del Magus. Il primo esempio minimale ereditava il lancio spontaneo dell'oggetto vuoto. Ripetuto con `initializeSpellcastingForClass`. `spellListData` e i controlli condivisi usano `preparedSlots[0]`. Il libro conserva tutti i noti, anche senza una preparazione. Dal ritocco 1, se la preparazione non è mai stata impostata, si usano i noti in ordine fino al limite. Il Mago conserva un posto per un trucchetto curricolare se nessun altro lo soddisfa. In pagina 4 sono separati noti e preparati. Il trucchetto del patrono resta disponibile fuori quota. Aggiornata la fixture di Colpo Magico con le due preparazioni esplicite.
  - Mago, PC pp. 195, 198, `wizard-spellcasting` “five cantrips … as well as one extra curriculum cantrip”.
  - Magus, Impossible Magic p. 10, `magus-spellcasting` “five cantrips each morning from the spells in your spellbook”.
  - Fattucchiere, PC p. 180, `witch-spellcasting` “five cantrips each morning from the spells your familiar knows”.
  - Necromante, Impossible Magic p. 28, `necromancer-spellcasting` “five cantrips each morning from your dirge”. Resta distinta la Dedizione con libro da quattro.

- N. 6–7. `wizardCurriculumBook.test.ts` › Magical Technologies 0/20, Shadow Veils 18/19, Corentyn Armada 19/20. Paragrafi e liste ora passano dal medesimo lettore, anche senza intestazione e con nomi semplici. Pathfinder #215, “1st: Mending, Runic Weapon, Summon Construct”. Cheliax, Infernal Inheritance, “5th: Shadow Blast, Slither”. Slither puntava al pacchetto dei talenti, corretto in `fixKnownClassFeatureDescription`. Ora 20/20 e 19/19. Per Corentyn Armada il confronto iniziale 19/20 riguardava il JSON grezzo. La [lista di Archives of Nethys](https://2e.aonprd.com/ArcaneSchools.aspx) conferma al 3° solo Crashing Wave. Il nome Aquatic Arsenal nel testo Foundry non rappresenta una lacuna del catalogo. La prova verifica che si leggano entrambi i nomi e si offra solo Crashing Wave.

- N. 8. `rangerPrey.test.ts` › Preda Prescelta al 4° con `favored-prey` e `oGu9AtUAx0SpRXy8`. Zero scelte, poi quattro opzioni e sostituzione nel piano. PC p. 159, “When you gain this feat, choose animals, beasts, dragons, or both fungi and plants as your favored prey.” La categoria si salva nelle scelte del talento. L'azione gratuita resta una decisione al tavolo.
- N. 9. `wizardCurriculumBook.test.ts` › Vincolo non richiama il grado 10. Dieci usi al 19°, ora nove prima del beneficio di Superior Bond. PC pp. 197–200, `archwizards-spellcraft` “you can’t use 10th-rank slots with abilities … that let you cast spells without expending spell slots”. `classResources.test.ts` e `ResourcesPanel.usiRicordati.dom.test.tsx` si aspettavano ancora il 10° nel calcolo. Aggiornato il massimo dei due modelli indipendenti, mantenute le verifiche di spesa e ripristino.
- N. 10. `rangerPrey.test.ts` › raggiunge Martial Weapon Mastery al 13°, in quattro classi. Prima tutte leggevano `ejP4jVQkS48uKRFz`, ora `i6563IU7x4L9oRgC`. PC p. 155 per il Ranger. Il riferimento nei quattro JSON di classe porta alla stessa descrizione, “Your proficiency ranks for simple weapons, martial weapons, and unarmed attacks increase to master.” Cambia la fonte di regole, nessun aumento ulteriore.
  - Ranger, `ranger.json`, Weapon Mastery → Martial Weapon Mastery, prova Ranger al 12° e 13°.
  - Campione, `champion.json`, stesso riferimento e grado maestro, prova Champion al 12° e 13°.
  - Investigatore, `investigator.json`, stesso riferimento e grado maestro, prova Investigator al 12° e 13°.
  - Spadaccino, `swashbuckler.json`, stesso riferimento e grado maestro, prova Swashbuckler al 12° e 13°.

## Controlli incrociati

Altri lettori controllati: piano delle due classi, riepilogo del Mago, preparazione per grado, Maestria degli Incantesimi, riserva e lista dei focalizzati, pannello Incantesimi, Azioni, Colpo Magico, tiro dell'Arciere, stampa di pagina 4, contatori del Vincolo, descrizioni EN e IT, scelte del talento e privilegi raggiunti.

- Catalogo letto direttamente nei JSON. 21 scuole, 19 disponibili senza Dedizioni. 19 liste fisse, di cui 17 col tag di scuola arcana e due senza quel tag. Teoria Unificata non ha curriculum ed Elementale lo calcola per tratto. Con i cinque rami di Saggezza Radicata risultano 429 voci effettive, escluso il trattino del 9° della lista base. Delle 429 citazioni grezze, 428 corrispondono al catalogo e l'altra è la citazione in eccesso di Corentyn. Fra i 17 curricula del banco erano effettivamente incompleti Tecnologie Magiche e Shadow Veils.
- Quattro classi da libro provate su stampa e preparazione. Un solo talento di classe con l'elenco di Preda Prescelta. Una scuola con il Vincolo per grado. Quattro conflitti fra nome visualizzato e privilegio esistente puntato dallo UUID nelle classi, tutti relativi alla medesima Maestria.
- Giro di critica. `wizardCurriculumBook.test.ts` › cambio scuola, discesa sotto l'8°, undici più sette nel riepilogo, seconda classe, copia già appresa di Teoria Unificata. Trovati focalizzati inattivi ancora in lista, riepilogo a tre, risposte della seconda classe assenti e cancellazione della copia manuale. Adesso anche `wizardUnifiedTheory` rimuove solo le righe che ha marcato con `schoolGrantId`. Le vecchie righe ambigue rimangono.
- `SpellsPanel.offerte.dom.test.tsx` › Magia Bellica, sei preparati su undici noti anche dopo riapertura. Sulla base zero caselle. La prova passa dal controllo React, ripete la riapertura dopo ogni scelta e confronta la stampa. In `wizardUnifiedTheory.test.ts` la prima scuola diversa da Teoria era quella Elementale, ora vincolata. La prova di rimozione sceglie esplicitamente Magia Bellica. Corretto anche lo UUID italiano di Slither dopo il rosso di parità EN/IT.

## Checklist

1. **Test rosso prima del fix** · Sì per ciascun difetto confermato. Corentyn è una discrepanza della fonte.
2. **Stringhe in entrambe le lingue** · Sì, cinque chiavi EN/IT per la categoria, provate le quattro opzioni italiane. Per il curriculum si riusano le chiavi esistenti.
3. **Nomi inglesi nell'interfaccia italiana** · Verificati i testi del piano e la parità dei riferimenti di scuola. Nessun controllo visivo completo.
4. **Slug e `_id`** · Sì, talento avanzato, Dedizioni e preda, più identificatori storici nel libro.
5. **Livello** · Sì, 5→2→5 per il libro, 8→7→8 per i focalizzati, 12→13 per i privilegi e limite del Vincolo al 19°.
6. **Righe inerti nel pannello situazionale** · N.a., nessuna nuova voce.
7. **Dati calcolati non salvati nell'inventario** · N.a., inventario invariato. Le copie nel libro hanno un'origine esplicita.
8. **Desktop e mobile** · Parziale, prove DOM sul pannello condiviso. Nessun browser.
9. **Doppia applicazione** · Sì, deduplica fra libro e noti, incantesimo già appreso, nessun secondo attacco da grado zero.
10. **Il report dice quello che fa il codice** · Sì, distinti i nomi letti dalle opzioni risolvibili.
11. **Regola dal manuale** · Sì per le regole disponibili, riferimenti e descrizioni sopra.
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

Nessuna. Corentyn Armada non richiede un oggetto personalizzato.

## Comandi eseguiti nel primo lotto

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

## Ritocco 1

Base `d097fdee5`, stesso ramo. Fonte della revisione indipendente, `revisione-mago.txt`. Riprodotti tutti i sette bloccanti e il seguito 1. I seguiti 2–5 sono fuori dal ritocco su indicazione dell'utente. Il registro usa B1860–B1869 con fonte revisione, una riga per ciascuna delle tre Dedizioni del bloccante 4. La regressione provata sul padre del commit è B1860.

### Test visti rossi prima del fix

- **K9**. `src/audit/k9ParityLib.audit.test.ts` › lo stesso ricalcolo fatto in due momenti diversi. Riprodotto il rosso della CI sulla ricerca di una scuola che scrivesse il libro da sola. Ora ogni Mago delle fixture ha le risposte di Magia Bellica compilate tramite `getCurriculumChoices` e `selectCurriculumSpell`. Prima dei due ricalcoli il libro è vuoto. Vengono controllate quantità delle voci, uguaglianza stretta del libro e uscite di pagina 1, pagina 4, Colpi e blocco statistiche. Controprova con `dateAdded: new Date().toISOString()` temporaneo nella creazione della voce. Fallita su B-mago-custom-pack con le date 2020-01-01 e 2030-06-15. Rimosso l'orologio, 13 prove verdi sull'intero file con `--config vitest.audit.config.ts`.
- **B1860, bloccante 1**. `bookCantrips.test.ts` › senza preparazioni conserva i lanci, quattro classi, e prima i noti in ordine. `SpellsPanel.offerte.dom.test.tsx` › il libro senza preparazione mostra subito i due trucchetti lanciabili. Sei rossi. Niente righe di lancio, stampa, Life Block o attacco. Ora Mago, Magus, Fattucchiere e Necromante recuperano i noti in ordine, con i limiti e le fonti della sezione 5. `protect-companion.json` concede “You gain the Life Block reaction”. Verificati Telekinetic Projectile e Protect Companion al 7°, deduplica, posizione vincolata, fattura automatica, modifica di un posto, svuotamento e riapertura. Il grado zero assente o senza posti (`[]`) non è mai stato compilato. La prova precedente sul libro vuoto ora usa un posto con ID nullo, la forma che salva il comando di svuotamento. I trucchetti di vecchie righe curricolari senza contrassegno restano nel libro, esclusi dal riempimento automatico salvo che compaiano anche nei noti.
- **B1861, bloccante 2**. `wizardCurriculumBook.test.ts` › al riposo perde solo la preparazione uscita dal curriculum. Mago 5, Fireball sostituita da Earthbind. Prima tornava pronta il giorno dopo. PC pp. 195, 198, `wizard-spellcasting` “Prepared spells remain available to you until you cast them or until you prepare your spells again.” Resta pronta oggi. Al riposo la scheda verifica le formule ritirate, comprese le alternative, e conserva le copie imparate. Provati cambio di scuola a livello ridotto, 5→2→5, formula riacquisita e copia appresa come slug.
- **B1862, bloccante 5**. `bookCantrips.test.ts` › Fusione, i due trucchetti seguono lo slot realmente scambiato. Prima 8→8→8, ora 8→6→8 anche in stampa. PC pp. 195–196, `spell-blending` “You can also trade any spell slot for two additional cantrips”. La scelta rimane salvata, i due posti dipendono dallo scambio effettivo.
- **B1863, bloccante 6**. `wizardCurriculumBook.test.ts` › Fusione non usa il 10° neppure con scambi salvati. Prima 8→10 dava due slot di 10° e il cambio in trucchetti ne lasciava zero. Ora un solo slot al 19°, due al 20° con Archwizard's Might. PC pp. 197–198, `archwizards-spellcraft` “you can't use 10th-rank slots with abilities that give you more spell slots”, `archwizards-might` “You gain an additional 10th-rank spell slot.” Limite applicato anche nei selettori di Fusione. Corretto nella prova l'identificatore del loader, `archwizard's-might` con apostrofo, verificato anche `tP26mgaFPpr6df1i`.
- **B1864, bloccante 3**. `bookCantrips.test.ts` › Legame col Trucchetto del famiglio. Prima cinque posti, ora sei oltre a Nudge Fate, compresa Read Aura. Provata anche la rimozione e il ripristino dell'abilità. PC p. 214, `cantrip-connection` “You can prepare an additional cantrip”. Il limite interroga `activeFamiliarAbilityIds` per `fam-cantrip-connection`.
- **B1865, bloccante 7**. `dedicationCantrips.test.ts` › il tiro dell'Arciere ignora il trucchetto non preparato. Prima Telekinetic Projectile era offerto con soli Daze e Shield pronti. Ora torna selezionabile solo dopo averlo preparato. Impossible Magic p. 89, `necromancer-dedication` “You can prepare two cantrips each day from your dirge.” `eldritch-shot` richiede “You Cast a Spell that takes 1 or 2 actions to cast and requires a spell attack roll.”
- **B1866–B1868, bloccante 4**. `dedicationCantrips.test.ts` › distingue libro e preparazione dopo ogni riapertura e come fonte principale. Sei rossi, nelle voci separate e principali. Il riuso di `bookCantrips`, dei selettori e del salvataggio già disponibili per la Dedizione del Necromante ha mantenuto la correzione locale. L'assenza di preparazioni di quest'ultima continua a significare zero pronti, perché aveva già i controlli espliciti. Nelle tre voci nuove vale la compatibilità di B1860. Provati anche la rimozione e il limite delle aggiunte dal browser.
  - Mago, `wizard-dedication`, PC p. 223, “a spellbook with four common arcane cantrips” e “You can prepare two cantrips each day from your spellbook.”
  - Magus, `magus-dedication`, Impossible Magic p. 88, “a spellbook with four common arcane cantrips” e “You can prepare two cantrips each day from your spellbook.”
  - Fattucchiere, `witch-dedication`, PC p. 222, “a familiar with two common cantrips” e “You can prepare one cantrip each day from your familiar.”
- **B1869, seguito 1**. `dedicationCantrips.test.ts` › solo scuole accessibili e scelta storica leggibile con `wizard-dedication` e `oQ6EZRFXbHWCx08C`. Prima erano offerte tutte e 21 e si potevano salvare le due scelte precluse. Ora 19 senza archetipi e le due ulteriori solo col rispettivo requisito. PC p. 223, `wizard-dedication` “Select a school” e `arcane-school-spell` “You gain your school's initial school spell.” Verificate scelta storica e Teoria Unificata con un punto. In `featPlanChoices.dedicationLabelsIt.test.ts` la fixture di localizzazione include entrambe le Dedizioni per continuare a verificare tutte le 21 etichette.

### Verifiche del ritocco

Altri lettori controllati: `SpellsPanel`, `ArchetypeSpellEntry`, `characterActions`, `magusSpellstrikeStrike`, `eldritchShotStrike`, `printSpells`, `preparedSlots`, riposo della seconda classe, `WizardThesisPanels`, selettori di classe e talento, uscite di K9. Nessuna nuova stringa, nessuna modifica CSS o ai JSON di gioco. Le 16 verifiche della checklist precedente restano applicabili. Per il controllo a 1440 e 375 px aggiungere il selettore di Fusione al 19° e i libri delle Dedizioni in entrambe le voci. Nessun browser reale o controllo di rete.

Giro di critica. Cancellando dal libro il primo trucchetto di una Dedizione mai preparata, la lista si ricomponeva promuovendo la magia successiva. Tre rossi aggiuntivi sulla rimozione. Il comando ora salva anche i posti rimasti. Per il riposo è stata verificata anche la riacquisizione della formula prima del giorno successivo.

### Comandi del ritocco

Esecuzione locale in serie, Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Per gli script npm con parametri interni ho applicato gli stessi limiti con un precaricamento Node temporaneo, senza cambiare gli script del progetto.

- `node node_modules/vitest/vitest.mjs run --config vitest.audit.config.ts src/audit/k9ParityLib.audit.test.ts` con i limiti indicati, rosso iniziale, rosso con l'orologio e 13/13 dopo il ripristino.
- Prove mirate per caso, poi ricerca degli import e degli usi dei simboli interessati. 211 file in tre gruppi di 90, 90 e 31. Nel primo passaggio 6.122 prove superate, tre rosse, una saltata. Due rossi in `SpellsPanel.offerte.dom.test.tsx` sulla rimozione in R26. Ora il comando materializza i posti impliciti soltanto se rimuove un trucchetto pronto, lasciando intatta l'assenza di preparazioni del Necromante. Il terzo rosso era in `printActions.test.ts`. La vecchia fixture chiedeva Life Block per Protect Companion preparato con libro del Mago vuoto. La prova conserva il caso di preparazione senza libro per la Dedizione del Chierico e controlla sia la presenza sia l'assenza nel libro del Mago.
- Ripetuti integralmente `printActions.test.ts`, `SpellsPanel.offerte.dom.test.tsx`, `bookCantrips.test.ts`, `dedicationCantrips.test.ts` e `spellsPanelState.test.ts`, tutti verdi, 216/216. Contando l'ultimo esito di ciascun file, 6.125 prove superate e una saltata.
- `npm run test:guardie -- --skip-audit` una volta, VERDE in 633 s. Corsa principale 106 file, 6.368 prove superate e 33 saltate. Isolati 3 file, 15 prove superate.
- Diagnostica sintattica e semantica con l'API di TypeScript sui 23 file TS/TSX modificati, zero errori.
- `npm run check:delegato -- --no-tsc --allow "<26 percorsi del ritocco>"` senza audit. Esito riportato sotto. Ripetuto K9 sul codice finale, 13/13 in 28,73 s.

### Non verificato nel ritocco

Nessuna suite completa, build, `tsc -b`, audit generale o giro del banco. Non verificati browser reale, stampa fisica o sincronizzazione remota. Nessuna modifica in `src/certificazione`. Non eseguiti commit.

```text
check:delegato — 26 file cambiati
OK   area: tutti i file cambiati sono nell'area consentita
OK   residui: nessun .skip/.only/debugger/console.log/file sonda
OK   stili: nessun !important nuovo
OK   misure CSS: nessun .css cambiato
OK   sezioni di consegna: «Checklist», «Test visti rossi prima del fix» e test:guardie presenti nel report
OK   @import remoti: nessuno nei .css cambiati
OK   chiavi i18n: en.ts e it.ts allineati
OK   dati: src/data/pf2e/ intatto
OK   eslint: 0 errori e nessun avviso nuovo su 23 file
OK   fixture QA: src/utils/qaFixtures.test.ts verde
OK   test dei file cambiati (config principale): 38 file verdi
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

## Ritocco 2

Base `d1143b66c`, stesso ramo. Fonte `revisione-mago2.txt`. Riprodotti entrambi i bloccanti e il seguito 1. Il seguito 2 sulla fusione tra dispositivi è escluso su richiesta. Nessun campo salvato nuovo.

### Test visti rossi prima del fix

Prima delle modifiche al codice, `wizardCurriculumBook.test.ts` e `dedicationCantrips.test.ts` hanno dato otto rossi e 27 verdi.

- **B1870, bloccante 1**. `wizardCurriculumBook.test.ts` › imparare Scudo non toglie il sesto pronto né il tiro dell’Arciere. Mago di Magia Bellica 7 con Dedizione dell'Arciere al 6°. Dopo l'aggiunta di Scudo, la stampa sostituiva Telekinetic Projectile e il tiro perdeva l'unica opzione. Player Core pp. 195–196, `wizard-spellcasting` “Prepared spells remain available to you until you cast them or until you prepare your spells again.” Ora restano sette formule e gli stessi sei pronti. `keepReadyCantrips` confronta la preparazione prima e dopo il gesto. Finché c'è spazio si possono aggiungere formule senza scrivere posti. Se un pronto uscirebbe dalla lista, conserva i posti mostrati in `preparedSlots[0]` e riempie i liberi con le aggiunte. Il caricamento e il ricalcolo ordinario non chiamano questo passaggio. Le rimozioni esplicite continuano a svuotare il singolo posto con la logica di B1860.
- **B1871, bloccante 2**. `dedicationCantrips.test.ts` › Legame col Trucchetto, Dedizione da sola e prova con tre fonti. Quattro rossi come unica fonte e un quinto in Classe Doppia. Player Core p. 214, `cantrip-connection` “You can prepare an additional cantrip”. Priorità scelta per contare il posto una volta sola, senza aggiungere una domanda al giocatore. Lo riceve la prima classe incantatrice, altrimenti la seconda se incantatrice, altrimenti la Dedizione principale da libro. Provati assegnazione dei posti fino al limite, stampa, riapertura, disattivazione e riattivazione del Legame.
  - Fattucchiere, `witch-dedication` e `y0vdu6DGhKKElmE6`, PC p. 222, “You can prepare one cantrip each day from your familiar.” Con Legame passa da uno a due, libro di due.
  - Mago, `wizard-dedication` e `oQ6EZRFXbHWCx08C`, PC p. 223, “You can prepare two cantrips each day from your spellbook.” Con Legame passa da due a tre, libro di quattro.
  - Magus, `magus-dedication` e `TxKWgxor49xntDlU`, Impossible Magic p. 88, “You can prepare two cantrips each day from your spellbook.” Con Legame passa da due a tre, libro di quattro.
  - Necromante, `necromancer-dedication` e `Tt6WVxyR4YjmvZLO`, Impossible Magic p. 89, “You can prepare two cantrips each day from your dirge.” Con Legame passa da due a tre, libro di quattro. Restano necessarie le scelte esplicite.
  - Magus, Necromante come seconda classe e Dedizione del Fattucchiere. Prima 6, 6, 1. Ora 6, 5, 1.
- **B1872, seguito 1**. `wizardCurriculumBook.test.ts` › cambio del trucchetto del curriculum, con e senza preparazione esplicita. Prima la sostituzione con Scudo nascondeva subito Telekinetic Projectile e impararlo dopo il riposo lo rendeva nuovamente pronto. Si applica la stessa regola di B1861, PC p. 195. Il grado zero ora partecipa al ritiro in `withdrawnCurriculum`. Il trucchetto resta disponibile per oggi senza essere selezionabile. Al riposo il controllo già presente libera il posto se manca la fonte. La copia appresa prima del riposo lo conserva. Con la preparazione implicita e un posto libero, Scudo si aggiunge oggi. Con quella esplicita i posti lasciati liberi restano tali.

### Checklist del ritocco 2

- **Giro di critica**. In `SpellsPanel.offerte.dom.test.tsx` › il posto mostra il trucchetto ritirato, il selettore dava un valore vuoto anche quando la magia risultava pronta. Rosso prima della correzione, verde dopo. Il selettore mostra la voce disabilitata solo nel posto occupato. Non è fra i noti né tra le opzioni degli altri posti. Controllati anche la riacquisizione prima e dopo il riposo, il posto lasciato intenzionalmente vuoto e il cambio della risposta nel libro della seconda classe.
- **Percorsi di modifica e lettura**. Aggiunta da browser, risposte del curriculum, scelta del talento e modifica delle sue risposte. La rimozione dal libro di classe e dalle voci separate già salvava i posti rimasti. Per le scelte di talento ho controllato il passaggio dei noti e le prove dei due selettori. Il caso diretto di espulsione dal sesto posto è riprodotto con il browser degli incantesimi tramite `addBrowserSpellTo`. In lettura, pannello, pagina 4, Azioni, Colpo Magico e tiro dell'Arciere condividono la preparazione giornaliera.
- **Dati e interfaccia**. Nessuna nuova stringa, nessuna modifica a CSS, JSON grezzi, certificazione, sincronizzazione o formato della scheda. Nessuna regressione attribuita al commit di base in assenza della prova che sul suo padre il caso funzionasse.
- **Da ricontrollare nel browser** a 1440 e 375 px, posto ritirato nel selettore e voce di lancio, apprendimento di Scudo, limite della Dedizione con Legame. Nessun browser reale, stampa fisica o prova di rete.

### Comandi del ritocco 2

Un comando alla volta. Vitest con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`, anche nelle chiamate degli script npm grazie a un precaricamento Node temporaneo nello scratchpad.

- `node node_modules/vitest/vitest.mjs run` con i limiti indicati sui file mirati. Dopo i rossi iniziali è passato il caso di Scudo, poi i 26 test dei trucchetti di classe e Dedizione e i 21 del libro del Mago. Il rosso del selettore è stato riprodotto a parte nel pannello.
- Ricerca per import dei sei moduli di produzione in `src/utils`, usi dei simboli e lettori in pannello, attacchi, preparazione e stampa. 220 file in tre gruppi di 75, 75 e 70 file. Rispettivamente 2.222, 1.814 e 1.512 prove superate, totale 5.548 senza salti, comprese le 54 del pannello.
- Controllo sintattico e semantico con l'API di TypeScript sui dieci file TS e TSX del ritocco, zero errori.
- `npm run test:guardie -- --skip-audit` una volta, VERDE in 494 s. Principale 106 file verdi, 6.368 prove superate e 33 saltate. Isolati 3 file verdi e 15 prove superate. Presenti messaggi su `localStorage` assente in Node per `pf2e-custom-pack`, senza test falliti.
- `npm run check:delegato -- --no-tsc --allow "<12 percorsi del ritocco>"` senza audit. Esito integrale sotto. Nessuna suite completa, build, `tsc -b`, audit o giro del banco. Nessun commit.

```text
check:delegato — 12 file cambiati
OK   area: tutti i file cambiati sono nell'area consentita
OK   residui: nessun .skip/.only/debugger/console.log/file sonda
OK   stili: nessun !important nuovo
OK   misure CSS: nessun .css cambiato
OK   sezioni di consegna: «Checklist», «Test visti rossi prima del fix» e test:guardie presenti nel report
OK   @import remoti: nessuno nei .css cambiati
OK   chiavi i18n: en.ts e it.ts allineati
OK   dati: src/data/pf2e/ intatto
OK   eslint: 0 errori e nessun avviso nuovo su 10 file
OK   fixture QA: src/utils/qaFixtures.test.ts verde
OK   test dei file cambiati (config principale): 30 file verdi
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```
