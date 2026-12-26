# Difetti 4c · Risposte e fonti rimosse

## Esito

Primo lotto e correttivo di revisione sul ramo `claude/codex-4c`, correttivo a partire da `6ddd55e4c`. Nessun commit, push o PR per il correttivo. Il primo lotto aveva portato il registro da 27 a 15 voci. Il correttivo lo lascia invariato.

## Correttivo dopo la revisione

1. **Classe Doppia.** Il Ladro come seconda classe perdeva la Dedizione del Truffatore Mistico prima della pulizia delle risposte. In `rogueEldritchTrickster.ts` la voce già concessa prende il prefisso `second-class:` quando si spegne la variante e ritrova il contrassegno ordinario alla riattivazione. È un bonus, non occupa posti. La voce sospesa non dà addestramento, magia o accesso all'archetipo. Cambiare seconda classe, racket o archetipo elimina la vecchia concessione anche a variante spenta. Eldritch Trickster (JSON legacy) «You gain that archetype's dedication feat as a bonus feat». Oltre alla mente e al trucchetto del Sensitivo, la stessa prova copre l'ordine del Druido («Choose a druidic order»), la stirpe dello Stregone («Choose a … Bloodline») e il patrono del Fattucchiere («Choose a … Patron», Player Core p. 222).
2. **Provocazione di gruppo.** Il cambio di bersaglio avveniva senza preavviso. Battlecry! p. 45, «you can choose which enemies remain taunted». Nel modale l'avviso IT/EN vicino al pulsante nomina chi uscirà, anche a campo vuoto, e spiega come togliere prima un altro bersaglio. Si nasconde per un rinnovo (ID senza spazi esterni), se c'è posto o se il limite è uno. `oldestOtherTaunt` sceglie sia per l'avviso sia per `addTaunt`.
3. **Campione.** `focusOnlyClassView` riconosce il Campione anche prima che abbia un incantesimo di devozione. In `recalcSpells.ts` la base di soli innati si aggiorna anche in quel caso. Dopo Minor Magic al 12° torna `arcane/cha/trained` già prima di riaprire, anche in seconda classe. Con divinità e causa la base resta divina. Nessun cambiamento ai calcoli della competenza attiva.
4. **Arma Verdeggiante.** La rimozione dell'arma generata lasciava la risposta. Player Core p. 128, «You can have only one verdant seed at a time». `ensureVerdantSeed` in `druidGaps.ts` riceve da `characterRecalculator.ts` anche il piano completo. Con l'ultima copia del talento se ne va `druidVerdantWeapon`. Una copia futura o inattiva conserva la risposta. Come prima, senza copie attive l'arma generata (`druid:verdant-weapon`) esce dall'inventario con le sue eventuali rune. Il bastone comprato separatamente rimane con le proprie rune. Al ritorno di una copia sospesa l'arma viene ricreata dal seme, mentre riprendere il talento rimosso lascia il seme da scegliere.
5. **Sostituzioni.** Il piano reinseriva nel menu l'abilità salvata anche se esclusa dalla concessione. In `featPlanChoices.ts` la casella resta vuota con la nota di risposta non valida. Restano salvati posizione e valore. Cambiando di nuovo ordine si ritrova la scelta. Le sette concessioni e i testi di riferimento sono al punto 1 del primo lotto. Per Summoner e Campfire Chronicler il requisito esplicito su tutte le concessioni con `excludeGranted` supera la vecchia attesa delle quattro prove 8b di `concessioniPreesistenti.test.ts`. Ora richiedono valore vuoto, risposta visibile come non valida, esclusione dal menu e sostituzione efficace.
6. **Banco.** Rimossi `talentoPerMusa` e `baseSuperata`, commenti e usi da `contratti/copie.ts` e `contratti/apertura.ts`. Ogni differenza arriva direttamente al controllo con il proprio percorso. Nessun altro file del banco modificato. Fuori dal banco, nel test di inventario `src/utils/featLevelReaders.audit.test.ts`, ho tolto la riga della Musa che autorizzava la chiamata a `getActiveFeats` rimossa da `classGrantedSpells.ts` con `6ddd55e4c`. Reintrodurre la chiamata ora farebbe fallire il controllo.

Altri lettori controllati: `getEffectiveFeats`, `occupiesFeatSlot`, `reconcileDedicationTracking`, `secondaryClassGrantedFeats`, `characterWithoutEntry`, `migrateFeatPlanChoices`, `prepareStoredCharacter`, `spellcastingInitializer`, `championDevotion`, `ensureVerdantWeapon`, `legacyVerdantPick`, `featChoiceDisplay`, `PlanChoiceSummary`, `levelSections`, `LevelSidebar` e `MobileSheetControls`.

## Test visti rossi prima del fix

1. `featPlanChoices.banco.test.ts` › «Classe Doppia sospende la Dedizione del racket». Sparivano la voce e le risposte per ciascuna delle quattro Dedizioni, con slug e ID, anche dopo riapertura.
2. `lotto2jDettaglio.dom.test.tsx` › «avvisa quale bersaglio uscirà». Mancava l'avviso in entrambe le lingue.
3. `featPlanChoices.banco.test.ts` › «Campione prima o seconda classe». Prima di riaprire restava `primal/cha/expert` al posto di `arcane/cha/trained`. Al 20° il caso iniziale aveva già magia divina, quindi ho usato il 12° per isolare la base dei soli innati.
4. `verdantSeed.test.ts` › «solo l’ultima copia porta via la risposta». Riprendendo il talento tornavano sia la risposta sia l'arma.
5. `featPlanChoices.banco.test.ts` › «una sostituzione non apre una seconda casella» e «la sostituzione sospesa da Leaf». La risposta continuava a essere selezionata e offerta. In una seconda controprova senza la correzione, rosse anche le quattro prove 8b aggiornate e `levelSections.test.ts` › «la sostitutiva già data da Leaf», che contava 0 anziché 1.
6. Pulizia di codice senza cambio del risultato atteso. Controllo negativo con `rg` rosso prima della rimozione (sei righe). Nessun nuovo test nel banco, come richiesto. Rosso anche `featLevelReaders.audit.test.ts` › «nessuna riga di READERS è vecchia» per la voce della Musa rimasta nel primo lotto.

## Verifiche del correttivo

- Vitest dell'area con due fork al massimo, selezione per percorsi e riferimenti a ID, slug e lettori. Inclusi i test della seconda classe, Ladro, racket, Dedizioni, abilità concesse, innati, Druido, Guardiano, tutti quelli in `src/i18n/`, `archetypeLabels` e `qaFixtures`. Primo passaggio in 386,88 s, 272 file verdi su 273, 9.743 prove superate e un rosso per la riga della Musa. Dopo la sua rimozione ho ripetuto il file interessato, 9/9 in 11,70 s. Bilancio senza doppio conteggio di 9.744 prove verdi su 273 file. Le 35 saltate sono i controlli condizionali di `qaFixtures` (32), `druidSimpleFeats.featId` (2 senza ID distinto) e `classFeatureDescriptionsIt` (1 con `CF_REQUIRE_COMPLETE`).
- Superati tra gli altri `featPlanChoices.banco` (48), `levelSections` (42), `concessioniPreesistenti` (170), `verdantSeed` (31), `lotto2jDettaglio.dom` (22), `guardianTaunt` (6), `i18nParity` (4) e `archetypeLabels` (25).
- `eccezioni.test.ts` con un fork, 170/170 in 12,93 s.
- `vitest.cert.config.ts` con un fork e filtro `^(?!.*ogni PG)`. In 471,52 s superate 66 prove su 66 eseguite, 25 di rimozione, 22 di copie e 19 di apertura. Esclusi solo i tre giri sui PG. Verificata anche l'assenza dei due nomi e delle relative etichette nei due contratti.
- `npx tsc -b`, ESLint sui 17 file TS e TSX modificati e `git diff --check` superati. Nessun comando pesante in parallelo.

## Primo lotto

### File e comportamento

1. **Abilità sostitutive.** In `featSkillGrantWalk.ts` la prima sostituzione poteva far risultare già addestrata la seconda abilità. Con `excludeGranted` il ricalcolo ora esclude dalle sostituzioni le stesse abilità già escluse dal menu. Due concessioni fisse di Religione continuano a dare una sostituzione (Turvu). La risposta sospesa resta nel piano. La prova copre livello 2 → 1 → 2 e Natura del Ranger come seconda classe.
   - Druid e Sorcerer Dedication, Player Core p. 218 e Player Core 2 p. 181, «for each of these skills in which you were already trained».
   - Summoner, Impossible Magic p. 91, «For each of those skills that you're already trained in».
   - Cleric e Champion, Player Core p. 217 e Player Core 2 p. 177, «Religion and your deity's associated skill». Per divinità con due alternative il lettore usava già i gradi precedenti.
   - Oracle, Player Core 2 p. 180, «Religion and the mystery's skill».
   - Campfire Chronicler, Rival Academies p. 34, «for either of these skills in which you were already trained». Anche qui una prima risposta salvata può coincidere con la seconda abilità, Survival. Witch dà una sola abilità. Magus e Bard usano il conteggio separato di `offeredPickCount`.
2. **Natural Skill.** «Two skills of your choice» (Player Core p. 64). In `featPlanChoices.ts` i nomi delle Sapienze erano aggiunti dopo le scelte lette dai dati e sfuggivano alla pulizia. Si azzerano solo la posizione e gli alias della risposta dipendente. Altre domande create dal codice, lasciate invariate, sono `eidolonTradition`, `domainInitiate`, `quahLore`, `apparitionAttunement`, `crossoverLore`, `psiCantrip`, le sostituzioni e le selezioni di innati secondo tradizione o gruppo. Hanno già una gestione esplicita Multifarious Muse, Skill Mastery e Magical Knowledge. `draconicExemplar` e `mysteryLore` conservano la risposta per R3.
3. **Stato dei vecchi modali.** `migrateFeatPlanChoices` importava di nuovo i campi rimasti senza fonte. Dopo la ricostruzione delle concessioni, `characterRecalculator.ts` chiama `dropRemovedDedicationChoices` di `featChoiceMigration.ts` sull'intero piano. Una copia futura o inattiva presente nel piano conserva i campi. Solo dal correttivo questo vale anche per la concessione del racket a Classe Doppia spenta. Mutaforma ha già una pulizia dedicata.
   - Psychic, Dark Archive Remastered p. 48, «Choose a conscious mind» e «one standard psi cantrip of your choice». Il racket concede la Dedizione come talento bonus. Lo Psichico di classe usa `psychicConsciousMind` e `psychicSubconsciousMind`.
   - Gunslinger, Guns & Gears Remastered p. 127, «Choose a gunslinger way». Swashbuckler, Player Core 2 p. 182, «Choose a swashbuckler's style». Thaumaturge, Dark Archive Remastered p. 49, «Choose an implement». Stessa causa per tutti e tre. La classe usa la specializzazione e, per gli ulteriori strumenti, `thaumaturgeImplements`.
4. **Musa.** `classGrantedSpells.ts` deduceva la musa da Zoophonic Communication (solo ID) o Bamboozling Performance (anche slug). Eliminato il ripiego intero, inclusi i quattro ID senza corrispondenza. Player Core pp. 97, 101 e 216, «your 1st-level muse … adds a spell to your repertoire», «You don't gain any of the other effects» e per Bard Dedication «you don't gain the starting feat, spell». La prova del posto spento conserva il controllo e ora verifica anche il posto acceso e la musa vera.
5. **Base della Dedizione incantatrice.** In `recalcSpells.ts`, `underlyingCasting` ricava tradizione, tipo, caratteristica e grado della scheda senza Dedizioni incantatrici al livello corrente. Riusa le righe attive e i calcoli di innati, devozione, classe e contenuti personalizzati. Sostituisce anche le basi in sosta. Nessuna scelta dipende dalla base salvata.
   - Revisione 4c9. `focusOnlyCasting` in `spellSources.ts` dà tradizione e caratteristica a `neutralCastingEntry`, `underlyingCasting`, `processDevotionSpells` e alla fonte di classe accanto alla Dedizione. Vale anche per la seconda classe. Player Core 2 pp. 89 e 119 (Campione «Your spellcasting attribute is Charisma», Monaco con scelta qi e Saggezza), Player Core p. 155 (Ranger «Your warden spells are primal spells»), War of Immortals p. 64 (Giustiziere «as divine spells instead of primal spells»).
   - Visti rossi prima del fix in `recalcSpells.baseline.test.ts` la matrice al 9°, il Monaco riaperto (+13 e CD 23), il Giustiziere con Blessed One, la sosta con anello, Light e Guidance con Primeval Mistletoe e Detect Magic condiviso con l’anello. `buildDedicationEntries` separa il libro dalle concessioni degli oggetti anche al cambio di fonte. In `featPlanChoices.banco.test.ts` verificati separatamente l’innato primevo e il blocco divino del Campione anche senza divinità (rosso prima).
   - Verifiche 4c9 con un fork. 800 combinazioni con slug e `_id`, tre stati della Dedizione e tre letture per stato (+17, CD 27 per Monaco e Ranger). Nei 576 passi casuali resta il confronto da capo e si aggiunge la tabella indipendente. Dopo aver spostato Minor Magic all’8° nella prova (il Giustiziere occupa il 2°) e ripetuto i 61 test del file, 8.625 superati e 32 salti condizionali in 327 file. Banco `rogue-09` 63/63. ESLint e `git diff --check` puliti, `tsc --noEmit` con i cinque errori noti per `fast-check` assente. Altri lettori controllati: `prepareStoredCharacter`, `getFocusSpellStats`, `FocusSpellsTab`, `buildSpellRollData`, `printSpells` e `dormantSlots`.
   - Revisione 4c8. Con una devozione il blocco poteva conservare i valori iniziali dopo la rimozione. Ora riceve gli stessi quattro campi della base anche sotto il livello della Dedizione e sulle vecchie schede. Solo `getCustomItemInnateSpells` fornisce la tradizione iniziale degli oggetti, perché anche il pacchetto usa `itemGrantKey`. Risolto insieme il caso preesistente del Guerriero con Bardo in seconda classe che restava divino tolto l’anello, senza Dedizioni.
   - Nessun lettore richiede una sosta vuota. `buildDedicationEntries` conserva incantesimi, ranghi scelti, preparazioni e spese. Ripristina la preparazione anche senza libro. Visti rossi in `recalcSpells.baseline.test.ts` Monaco con Blessed One, innato del pacchetto, anello tolto, sosta del Druido e ritorno della sola preparazione. Adeguata e vista rossa in `archetypeDedication.removal.test.ts` la vecchia attesa di una voce vuota, verificando la permanenza del talento e il ritorno della base.
   - Verifiche 4c8 con un fork. Confrontate 15 fonti di devozione e 576 passi riproducibili, anche dopo ricalcolo e riapertura. La fixture `O3S1-cineta-esplosione-L5` ereditava dal file di partenza primevo ed esperto con i soli incantesimi degli oggetti. Aggiornati solo quei due campi ad arcano e addestrato. Dopo aver ripetuto fixture e regressioni, 7.685 prove superate e 32 salti condizionali in 245 file. Banco `rogue-09` 63/63 (stato, scelte, apertura). ESLint e `git diff --check` puliti, `tsc --noEmit` con i cinque errori noti per `fast-check` assente.
   - Verifiche precedenti. Visti rossi prima del fix in `recalcSpells.baseline.test.ts` il ritorno del Campione, Blessed One con Minor Magic, il grado delle tre classi con focalizzazione e il Ladro con base preparata. Rosse anche le prove della sosta con oggetto, dei percorsi casuali e, al giro di critica, del Bardo come seconda classe. Ora la base si calcola dopo il focus condiviso. I test confrontano anche secondo ricalcolo e riapertura.
   - La scheda senza Dedizione prevale sulle precedenti attese del grado al livello di acquisizione e del Campione senza innati né divinità. Aggiornata solo la tradizione della base nelle schede QA DD2 e IA4. Altri lettori controllati: `prepareStoredCharacter`, `spellcastingInitializer`, `secondaryClassView`, `spellSources`, `dormantSlots` e i contratti di stato, scelte e apertura.
   - Con un fork, 63/63 nel banco per ciascuno di `rogue-09` e `rogue-17`. Nei 127 file mirati, dopo la ripetizione di `qaFixtures`, 5.714 prove superate e 32 salti condizionali. ESLint e `git diff --check` puliti. Solo i cinque errori noti di `fast-check` assente con `tsc --noEmit`.
6. **Provocazione.** `guardianTaunt.ts` rimuoveva la prima riga prima di cercare il bersaglio e scriveva sull'originale. Ora il rinnovo aggiorna solo la data, la nuova provocazione conserva il bersaglio e scarta i più vecchi fino al limite, a parità il primo. Battlecry! pp. 38 e 45, «only one Taunt in effect at a time» e «up to three taunted enemies at a time». La precedenza per data segue il brief. `GuardianModal.tsx` bloccava il pulsante al limite e mostrava il vecchio massimo. Ora legge il limite attuale e consente il rinnovo e il cambio di bersaglio. Gli altri aggiornamenti del file copiano lo stato e non scrivono nelle righe condivise.

Ho seguito anche questi lettori e passaggi del ricalcolo — `dedicationAnalyzer`, `featSkillEffects`, `skillActions`, `activeRules`, `prepareStoredCharacter`, `rogueEldritchTrickster`, i quattro modali delle Dedizioni, `deepLore`, `spellListData`, `spellHeightening`, `SpellRow`, `spellcastingInitializer`, `GuardianModal`.

### Test visti rossi prima del fix nel primo lotto

- `featPlanChoices.banco.test.ts` per i punti 1, 2, 3 e 5, rispettivamente «una sostituzione non apre una seconda casella», «Natural Skill cancella solo la Sapienza», «le risposte esterne restano fino all’ultima copia», «Minor Magic rimossa». Riprodotti anche nei quattro file dei contratti, 6 prove rosse.
- `archetypeActiveReaders2.test.ts` per il punto 4, «il talento nel posto spento o acceso». `guardianTaunt.test.ts` per il punto 6, rinnovo immutabile, ordine di uscita e calo di livello, tutti rossi sia con slug sia con ID.
- Al secondo giro erano rossi anche «Natural Skill riaperta» e il cambio da primordiale a divina nella prova di Minor Magic, oltre a «Provoca Bersaglio resta disponibile» in `lotto2jDettaglio.dom.test.tsx`.

### Comandi eseguiti nel primo lotto

- `eccezioni.test.ts` 170/170. Rimosse le due seconde sostituzioni, mente e trucchetto, quattro casi Natural Skill, tre della musa e la base di Minor Magic. In `rimozione` eliminato anche il filtro del difetto sui controlli di Sorcerer e Summoner. Le prove con difetti simulati conservano le proprie asserzioni.
- Vitest dell'area con due fork, 191 file superati, 7.638 prove verdi. Le 32 saltate sono i controlli condizionali di `qaFixtures.test.ts`. Inclusi `FeatBrowser.offerte.dom` (22), `lotto2jDettaglio.dom` (21), `dedizioniGiaAddestrate` (58, anche Witch e Magus) e `concessioniPreesistenti` (170, compreso R3).
- `vitest.audit.config.ts`, un fork. Prerequisiti 7/7 e matrice archetipi 12/12. Nessun rilievo su 2.211 talenti di 237 archetipi.
- `vitest.cert.config.ts`, un fork. Senza il giro sui PG, 84/84 tra rimozione (25), scenari (18), apertura (19) e copie (22). Dopo le correzioni per Turvu e Campione ho ripetuto le 6 prove inizialmente rosse e 2 controlli sui dati conservati e sulla base, 8/8.
- Con `CERT_PARTI=57`, una parte alla volta, entrambi i contratti sono passati senza rilievi nuovi. Rimozione sul Ladro `rogue-14` con Druid Dedication (parte 13), 159 rimozioni, 44 svuotamenti, 20 cambi di sottoclasse, 2.852 scelte, 6 condizionali e 232 controlli per ognuno dei tre stati di spesa. Apertura su `bard-01` Enigma (parte 37), 697 passi e 20 salvataggi minimi.
- `npx tsc -b`, ESLint sui 17 file TypeScript e TSX e `git diff --check` superati. Il primo controllo dei tipi aveva segnalato due accessi alla lista facoltativa nel test del Guardiano, ora corretti.

## Checklist

1. **Test rosso prima del fix** — Sì per ciascun difetto. Aggiunti poi controlli di copertura sul cambio di classe e di stirpe.
2. **Stringhe in entrambe le lingue** — Sì. Il correttivo aggiunge `guardian.tauntReplacement` in EN e IT, provato nel DOM in entrambe le lingue.
3. **Nomi inglesi in italiano** — Sì. Il nome del bersaglio è quello scritto dal giocatore, con ripiego sull'ID come nell'elenco.
4. **Slug e `_id`** — Sì, prove con entrambi per i talenti interessati.
5. **Livello** — Sì, discesa, risalita e permanenza delle scelte.
6. **Pannello situazionale** — N.a. Nessuna voce aggiunta.
7. **Dati calcolati in inventario** — Sì. Il correttivo non cambia la generazione dell'arma-seme e non aggiunge informazioni alle altre armi.
8. **Desktop e mobile** — Parziale. Ricalcolo comune, interazione verificata nel DOM del modale desktop.
9. **Doppia applicazione** — Sì, piano e ricalcolo condividono il conteggio. Provate due copie della Dedizione.
10. **Corrispondenza col codice** — Sì, confronto con il diff e gli esiti dei test.
11. **Manuale** — Riferimenti sopra. Per Minor Magic ho usato la descrizione legacy di Foundry.
12. **Giro di critica** — Il primo lotto aveva corretto Turvu e il Campione con Dedizione del Chierico senza cambiare `dedizioniAbilita.test.ts` o DD2. Nel correttivo ho provato anche riapertura a variante spenta con Archetipo Gratuito acceso, cambio di fonte mentre la voce è sospesa, ripristino dell'ordine iniziale dopo riapertura, rinnovo con spazi e un secondo bastone nello zaino. Il conflitto con le vecchie attese 8b è descritto al punto 5.
13. **Estensioni** — Sì, elencate ai punti 1 e 3 con le rispettive prove.
14. **Test dell'area** — Selezione per file, nomi, ID e lettori. Prove aggiornate ai punti 1–5.
15. **Lettori** — Sì, elenco sopra. Nessun cambiamento alle formule di tiro.
16. **Collisioni e doppioni** — Sì, alias delle Sapienze, copie del talento e rinnovo dello stesso bersaglio.

## Da ricontrollare nel browser

A 1440 e 375 px, con `scripts/qa/fixtures/QLV-01-guardiano-L4.json`, aprire dove disponibile Guardiano → Provocazione. Usare «Provoca Bersaglio» prima per orco, poi per lupo. Deve restare solo lupo, 1/1, senza avviso.

Con `scripts/qa/fixtures/QLV-07-guardiano-L19.json`, a 1440 e 375 px, scegliere nel piano «Talento di classe» dell'8° → «Provocazione di Gruppo». Aprire Guardiano → Provocazione. Inserire nei due campi nome e ID, premendo ogni volta «Provoca Bersaglio», nell'ordine Orco/a, Lupo/b, Troll/c. A 3/3 l'avviso sotto il pulsante nomina Orco. Scrivere b nel campo ID, controllare che sparisca l'avviso, poi sostituire b con d. Deve ricomparire Orco. Rimuovere Lupo prima di confermare d. Restano Orco, Troll e d. Controllare che l'avviso sia leggibile senza tagli in IT ed EN.

## Non verificato

Rilievi del primo lotto, non riprovati nel correttivo. Sul Ladro il banco segnala una casella condizionale che nessun comando chiude. Sul Bardo la UI impedisce 80 tentativi di riprendere una voce già acquisita. Nel salvataggio minimo restano i due rilievi già registrati per Fast Recovery e Well-Versed (`k3-retaggio-bard` e `k3-talento-bard`), fuori dal lotto.

Nessuna prova manuale nel browser. Il brief esclude `test:guardie`, suite completa, giro integrale del banco e CI. Ho eseguito i controlli richiesti separatamente perché `check:delegato` imposta tre fork. Letta la lista di `CSS-MAPPA.md`. Nessun CSS toccato, il nuovo paragrafo di stato è nella sezione esistente `.add-taunt-section` di `GuardianModal.tsx`, fuori dalla riga flessibile dei campi.

## Decisioni richieste

Nessuna. L'avviso di Group Taunt indica come usare la rimozione manuale già disponibile.

## Secondo e terzo correttivo

Il secondo correttivo esclude dal possesso nel selettore le concessioni sospese e preserva le risposte delle vecchie schede senza riga del racket.

Il terzo corregge Multitalented, «Sfoglia» e gli altri lettori del piano. Il personaggio è obbligatorio per `getOwnedFeatIds`. L'[integrazione al report](difetti-4c4-codex.md) contiene i verdetti per lettore, i test di regressione e le verifiche.
