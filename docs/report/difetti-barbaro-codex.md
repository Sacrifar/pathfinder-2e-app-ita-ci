# Difetti del Barbaro dal banco

## Ritocco 2

Base `693cc2742`, ramo `claude/codex-difetti-barbaro`. B1920–B1922 da `revisione-barbaro2.txt`. R2 in forma di drago resta al coordinatore.

### Test visti rossi prima del fix

- **B1920, B2 e R1**. Guerriero 6°, Dedizione al 2°, Instinct Ability al 6°. In `BarbarianDedication.dom.test.tsx` mancavano finestra e selettori. Senza animale la stampa conteneva il solo Pugno. Senza elemento il danno pieno era già +4 del tipo dell’arma. Per Drago non si poteva scegliere Cinder. In `RageTempHpLockNotice.dom.test.tsx` compariva ancora la spunta situazionale. Player Core 2 pp. 74–76 e 176, «You can use the Rage action», «You gain the instinct ability for the instinct you chose for Barbarian Dedication» e «you gain your chosen animal's unarmed attack (or attacks), but you're unable to use weapons». Rage of Elements p. 54 per Elementale, «change its damage type to the one you selected for your element».
- **B1921, B3**. Nello stesso file DOM, con Basic Fury al 4° e Finale Furioso concesso, senza Instinct Ability, la conferma da +10 mancava. Ora il comando compare solo con il talento e in Furia. Dopo il Colpo anche mancato la conferma termina la Furia e applica un solo Affaticato. Controllato con il blocco all’ingresso, perché la condizione è memorizzata per ID Foundry. Player Core 2 pp. 78 e 176, Basic Fury «You gain a 1st- or 2nd-level barbarian feat».
- **B1922, B1**. In `barbarianBanco.test.ts`, Orso 11°, 9 round rimasti. Tre rossi con `1d12+8+9` invece di `1d12+8` dopo chiusura senza danno, cambio arma e ritorno alle Fauci, oppure attacco successivo. Il caso con danni già passava. Player Core 2 p. 78, Furious Finish «Make a Strike» e «After this Strike, your Rage immediately ends». La conferma resta manuale come richiesto.

### Lettori e scelte

- `hasRageControls` verifica la classe, anche seconda, o la Dedizione effettiva. `ClassModalHost` aggiunge una sola finestra Barbaro. `DesktopCharacterLayout` usa lo stesso controllo per Azioni nelle due disposizioni, anche attraverso `SheetTabContent`. `RageToggle` espone le opzioni della singola Furia. La Dedizione usa i selettori di `BarbarianModal`, senza creare uno slot del piano. Le schede di classe, le scelte di resistenza e il talento dell’istinto Furia della classe restano riservati al Barbaro. Le opzioni di capacità dipendono da `getRageInstinct`. Gli anatemi continuano a dipendere dall’istinto scelto.
- `SituationalEffectsPanel` filtra solo la riga duplicata al momento di mostrarla. Il calcolo della penalità di −1 alla CA resta invariato e il testo compare nella finestra. Adeguata la prova del vecchio interruttore, verificando il blocco da Affaticato in Azioni e l’avviso residuo senza Dedizione.
- `isBestialRageActive` aspetta un animale valido prima di escludere le armi, in `strikeData`, stampa e controllo dell’arma favorita in `situationalEffects`. Con Orso tornano Pugno, Fauci e Artiglio. Il selettore conserva la scelta a 6° → 5° → 6°. Per la Dedizione il danno di Elementale e Drago resta quello ordinario finché manca il tipo. In 03 il caso da +4 ora specifica Fuoco. Aggiunti i casi senza elemento e con Aria ancora senza tipo.
- `useDiceRoller` inizia la finestra e termina i Colpi al cambio. `GlobalDiceDisplay` segnala attacco, danno e chiusura. In `optionalRollStore` si cancella solo `barbarian:furious-finish` dell’arma della finestra, alla chiusura o prima del nuovo attacco. Il comando danni passa per `endStrike` prima di leggere la formula, quindi lì la spunta deve sopravvivere. Verificate selezione sulla carta prima dell’apertura, consumo al danno, conservazione della spunta di Furia Possente e nessuna uscita automatica dalla Furia.

### Checklist

- Test mirati individuati per import, nomi, slug e atomi. Passati 3.983 test in 198 file in 260,74 s, escluse le guardie dal conteggio. Le regressioni principali sono state viste rosse prima dei cambi. Dopo il verde ho aggiunto la controprova dell’interruttore in Azioni sul desktop e sui due percorsi mobili in happy-dom.
- Confronto prima e dopo su 10 istinti × livelli 1, 7, 9, 15, 19 × Furia spenta, accesa e potenziata. Identiche 440 righe su 440 e le dieci righe aggiuntive del Pugno. Confrontati ID, attacco con penalità, danno stampato, bonus di tiro, formula, extra per tipo e quota di Furia.
- 300 combinazioni sui livelli 1, 6, 7, 14, 15 e 20 con i dieci istinti. Barbaro da solo, con Stregone Elementale in entrambi gli ordini e Stregone con Dedizione senza e con capacità. Controllati slug e ID, Bloodrager escluso dalla Dedizione, scelte, danno e assenza di Furia Possente e resistenze per la Dedizione. 528 verifiche sui 22 animali per classe primaria, secondaria e i due casi di Dedizione. Inizialmente il confronto dell’intero oggetto del Ragno includeva la CD variabile con il livello. Per il dado della Dedizione confrontati ID, danno e tipo a parità di animale.
- Testi IT ed EN, verifica del testo italiano in DOM, nessuna nuova chiave della scheda né modifica di inventario, dati Foundry, certificazione, CSS o incantesimi. La selezione dell’arma nella finestra dei dadi è solo in memoria.
- test:guardie: esito verde in 491 s, una sola esecuzione con `--skip-audit`. Principale 106 file, 6.368 prove passate e 33 saltate. Isolati 3 file e 15 prove passate.
- Comandi Vitest in serie con `--poolOptions.forks.maxForks=2 --no-cache`, anche nei comandi npm tramite un precaricamento temporaneo nello scratchpad. `git diff --check` pulito.
- `check:delegato --base HEAD --no-tsc --allow` sui 17 file del ritocco, senza audit. Verdi fixture QA e 28 file vicini. ESLint sui 15 file di codice, zero errori e nessun nuovo avviso, tre già sulla base. `NOTA tsc: SALTATO (--no-tsc)`. `ESITO: VERDE`. Sonda di confronto e precaricamento temporaneo eliminati.

### Da ricontrollare nel browser

A 1440 e 375, Guerriero 6° con Pugnale, Dedizione al 2° e Instinct Ability al 6°. In Azioni entrare in Furia e verificare l’avviso Animale, poi scegliere Orso in Barbaro → Furia e confrontare Colpi e stampa. Ripetere con Fuoco e con Cinder accendendo Furia draconica. Con Basic Fury al 4° e Finale Furioso, chiudere il tiro senza danni e riaprirlo, poi confermare un Colpo mancato e controllare Affaticato.

### Non verificato

Nessun browser reale, lancio 3D, stampa fisica o sincronizzazione remota. Esclusi suite completa, build, tsc -b, audit e giri. Nessun commit.

## Ritocco 1

Base `03d5e31cb`, ramo `claude/codex-difetti-barbaro`. Registrate nove voci B1890–B1898 da revisione. Tutti gli otto bloccanti e S5 riprodotti. Nessun intervento su S1, S2, S3, S4 o S6, sugli incantesimi dello Stregone o sul test K9.

### Rossi CI

- Nel solo `src/audit/prerequisites.audit.test.ts` falliva il confronto delle stringhe non riconosciute. Tolte da `prerequisites.baseline.json` solo le quattro righe delle due stirpi, dell’implemento e dell’istinto. Sette prove verdi con la configurazione audit e uscita nello scratchpad.
- Riprodotto TS2322 in `src/certificazione/contratti/stato.ts` alla riga 105. La funzione spendi chiama startRaging. La cura usata deve restare spesa attraverso salvataggio e livello, quindi `rageHealingRounds` è tra gli SPESI accanto a `rageTempHpLock`. Diagnostica sintattica e semantica dell’API TypeScript sul solo stato.ts da un errore a zero. Nessun altro campo di Character aggiunto.

### Test visti rossi prima del fix

Le nove prove principali sono fallite nella stessa esecuzione prima dei cambi al codice dell’app. Seguono i casi e i lettori. I riferimenti ai numeri brevi sono quelli della revisione.

- B1890 e B1891, 03 e 08, `barbarianBanco.test.ts` › 03 e 08. PC2 pp. 74–76, 80 e 176, «You have that instinct for all purposes» e «You gain the instinct ability for the instinct you chose for Barbarian Dedication». La capacità di Furia porta il danno «from 2 to 3». Stregone al 12° con stirpe Elementale o Angelica, prima +6 e +2, ora +3 in entrambi i casi e +2 sotto la capacità. Scouring Rage richiede che l’istinto possa cambiare tipo. Furia e Animale respinti, Drago ammesso in entrambi gli ordini di classe e con la Dedizione. Per i prerequisiti vale anche la scelta senza capacità. I due vecchi test `barbarianRage` e `barbarianRagingResistance` costruivano un PG con solo l’ID di specializzazione. Ho specificato Barbaro nelle fixture senza cambiare i valori attesi.
- B1892, 02, `barbarianBanco.test.ts` › 02. PC2 pp. 74–75 e 176, «you gain your chosen animal's unarmed attack (or attacks), but you're unable to use weapons». Con Dedizione e Instinct Ability si vedono Pugno, Fauci d10 e Artiglio d6 al 6° in scheda e stampa. Al 5° torna il Pugnale, al 19° restano i dadi e il danno iniziali. Entrambe le forme degli identificatori. Il controllo si applica ai 22 animali.
- B1893, 01, `barbarianBanco.test.ts` › 01. PC2 p. 78, «After this Strike, your Rage immediately ends». Con Orso al primo turno dopo l’iniziativa restano le Fauci e il +5. Il +9 di circostanza sui danni è una spunta consumata dal tiro. Dopo il Colpo anche mancato si conferma nel modale per terminare la Furia e diventare Affaticato. Rimane il massimo di 10. Adeguata in `barbarianFeatEffects.test.ts` l’attesa del vecchio bonus di un turno, che permetteva di applicarlo anche ad altri Colpi.
- B1894, 04, `barbarianBanco.test.ts` › 04. PC2 pp. 73 e 77, «You apply the additional damage from Rage to your thrown weapon attacks». In classFeatureStrikes, buildStrikeAtoms comprende anche i tratti numerati. Lancia +7, Pugnale e Martello leggero +3, controllo Giavellotto +7, con slug e ID.
- B1895, 06, `barbarianBanco.test.ts` › 06 e `RageTempHpLockNotice.dom.test.tsx` › Superstizione con 14 o 17 PF temporanei. Player Core p. 410 e PC2 pp. 76–77, «equal to the temporary HP you gained from the Rage action». Con 14 o 17 la scelta è tra tenere la riserva senza cura e sostituirla con 14 arrivando da 5 a 19 su 75, con attesa di 100 round. Il vecchio effetto perde la proprietà della riserva sostituita. Con 12 resta il comportamento automatico. Nessuna domanda a salute piena, in attesa o senza nuovi PF. Il controllo a 12 era già verde. Conferma all’ingresso in RageToggle, BarbarianModal, Secondo Respiro e pannello situazionale per la Dedizione. La conferma è nel gestore del clic, mai nel ricalcolo.
- B1896, 07, `barbarianBanco.test.ts` › 07 e `fistStrike.test.ts` › 07. GM Core, Handwraps of Mighty Blows, «Property runes apply only when they would be applicable to the unarmed attack you're using». Affilata e Ferimento hanno l’uso `etched-onto-piercing-or-slashing-melee-weapon`. Prima la Ragnatela e il Pugno prendevano 19 e sanguinamento, ora solo le Zanne. Provate la vista, i modificatori persistenti, la stampa e la conservazione dei Bendaggi. La regola generale di compatibilità è nel lettore condiviso resolveUnarmedRunes. Il controllo esistente isValidPropertyRune verifica la disponibilità per potenza, senza conoscere il Colpo. Il filtro legge system.usage tramite getGear per tipo di danno, mischia, lancio, tratto monaco e pugnale del clan. Copre i gradi e gli alias. Per le voci prive di uso locale, Bloodbane e versione superiore e Kin-Warding richiedono il pugnale del clan, Serrating il tagliente. Le proprietà sconosciute restano invariate. Le rune fondamentali restano valide e non si mescolano i due paia di guanti. Le rune intrinseche di un oggetto specifico come Bloodknuckles restano sue.
- B1897, 05, `battleFormFeatSources.test.ts` › 05. PC2 p. 73 e Dragon Transformation al 16°, «you apply your extra damage from Rage». Bastava un extra condizionale nella forma, stesso controllo canUseMightyRage del Colpo normale e stessa etichetta. Tipo del soffio, +16 sulle Fauci e +8 sull’Artiglio agile. La scheda della forma toglie la spunta al tiro dei danni. Nessun cambiamento alle altre forme.
- B1898, S5, `defenseTypeLabel.test.ts` › S5. Rage of Elements p. 54, «as well as creatures made of your element» e «attacks, spells, and abilities with your elemental trait». Dopo il primo verde mirato, il controllo dei lettori ha trovato una collisione con Perfect Droplet in `itemSpells.spellheartPassives.test.ts`. La stessa etichetta breve identifica anche l’effetto dell’oggetto. Ho separato i sei testi EN e IT per fonte in localizeDefenseType e passato la fonte da DefensePanel, BarbarianModal e printSheet. Valore, ID e tipo sono rimasti invariati. Il test dell’oggetto è tornato verde senza modifiche. Aggiunta dopo la correzione la controprova di stampa delle due fonti sulla stessa scheda.

### Compatibilità delle rune condivise

Tra le 89 proprietà selezionabili nel catalogo, 85 hanno un uso associato nel catalogo Foundry, quattro hanno solo la descrizione locale. La distinzione comune della regola dei Bendaggi riguarda l’attacco su cui si usa la proprietà. Su 85 usi, 51 sono generici e due riguardano la presenza di altre rune. Gli altri 32 richiedono un controllo sul Colpo.

| Uso Foundry o testo locale | Proprietà e gradi interessati |
|---|---|
| Mischia perforante o tagliente | keen, wounding, bloodthirsty |
| Mischia tagliente | vorpal |
| Perforante o tagliente | cunning |
| Contundente | crushing, crushingGreater, shockwave |
| Lancio | returning, swarming |
| Mischia con tratto monaco | flurrying |
| Mischia | animated, deflecting, extending, extendingGreater, fanged, fangedGreater, fangedMajor, hooked, rooting, rootingGreater, rootingMajor, rootingTrue, shifting, spellReservoir, vitalizingGreater |
| Pugnale del clan | bolkasBlessing, kolssOath, truddsStrength e versioni Greater |
| Descrizione locale «clan dagger» | bloodbane, bloodbaneGreater, kinWarding |
| Descrizione locale «When dealing slashing damage» | serrating |

Le prove di compatibilità riguardano le famiglie di vincoli, senza eseguire le attivazioni di ogni singola runa.

### Lettori dell’istinto

`getRageInstinct` legge la vista Barbaro di classViewOf, poi in sua assenza la scelta della Dedizione attraverso getDedicationInstinct. Tre usi distinguono la scelta posseduta, l’abilità attiva e i privilegi esclusivi della classe.

- Scelta posseduta — prereqValidator per Scouring Rage e gli istinti per nome, activeRules per rageInstinct, barbarianRageBlasts per i talenti, barbarianTotems per le restrizioni.
- Capacità attiva — barbarianRage per danno, tipo, opzione, Tocco Fantasma, Bestial Rage e Superstizione, barbarianAnimalInstinct, barbarianFeatEffects, barbarianFuryFeat, conditionModifiers, bloodragerSpellFeatures, featurePlanChoices, RageToggle e BarbarianModal. La condizione di classe nei lettori del piano resta invariata.
- Privilegi di classe — barbarianRagingResistance, il dado in barbarianAnimalInstinct e il danno specializzato in barbarianRage. La perdita di PF di Decadimento in barbarianFeatEffects conserva il valore iniziale per l’archetipo.
- Altri lettori controllati — getEquippedStrikeItems, getStrikeLine, weaponStrikeView, weaponOptionalModifiers, getStrikeRows, BattleFormTab e getBattleFormDamageRollFormula. Per Superstizione anche setSituationToggle e la provenienza dei PF temporanei.

### Verifiche e limiti del ritocco

Confronto differenziale locale su `03d5e31cb` e stato modificato. Dieci istinti × livelli 1, 7, 9, 15, 19 × spento, acceso, potenziato. Pugno, Spadone e Pugnale oppure gli attacchi dell’Orso in Furia. Zero differenze su 440 righe comuni alla revisione, zero anche su 450 includendo i dieci Pugni dell’Orso. Confrontati ID, attacco e penalità, danno stampato, bonus di tiro, formula ordinaria ed extra per tipo. Ricostruita la matrice dal metodo della revisione perché la sua sonda era già stata eliminata. Nessun confronto con un file esterno di valori attesi.

### Da ricontrollare nel browser

A 1440 e 375 px in IT ed EN, a partire dalle copie delle fixture indicate sopra, provare anche i passaggi seguenti.

- FT7 all’11° con Finale Furioso, Furia, inizio turno. Tirare il danno delle Fauci con +9 spuntato. In Barbaro confermare Colpo risolto, controllare Affaticato e il ritorno delle armi senza +9. Ripetere saltando i danni in caso di mancato.
- FT7 con Ragno al 19°, Bendaggi +2, Affilata e Ferimento. Confrontare Ragnatela, Pugno e Zanne nel tiro e in stampa. Solo le ultime offrono sanguinamento e 19.
- FT8 al 16° con Cinder, Furia draconica e trasformazione, controllare le due spunte alternative sulle Fauci e sull’Artiglio e il consumo sul tiro. Nella scheda normale con Lanciatore Furioso confrontare le quattro armi del caso 04.
- O3S1 all’11° con Superstizione, verificare conferma e annullamento della sostituzione a 14 e 17 PF temporanei. Ripetere con la Dedizione nel pannello situazionale. Con istinto Elementale verificare il testo completo in difesa e stampa.
- Con Stregone Elementale e Dedizione Furia al 12° verificare +3 e il rifiuto di Scouring Rage. Con Guerriero e Dedizione Animale ripetere il cambio 6° → 5° → 6° con Instinct Ability e verificare anche la stampa.

Nessun browser, suite, build, tsc -b, giro o altro audit autonomo. La conferma che si tratti del primo Colpo dopo Collera Rapida resta del giocatore. Nessun commit.

### Comandi del ritocco

- Vitest locale con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Un comando alla volta. Preload nello scratchpad per imporre gli stessi limiti ai figli Vitest dei due script npm.
- Prove cercate per import e nomi dei casi. Primo gruppo di 378 file in 305,85 s, 8.120 prove superate, quattro saltate dai test e una rossa su Perfect Droplet. Dopo la separazione dei testi, 63 file verdi con 1.394 prove in 220,70 s, compreso il rosso precedente. Il secondo gruppo ripete 16 file e ne aggiunge 47. Altri 13 file individuati sono nelle guardie. L’unico audit autonomo è stato quello dei prerequisiti, ripetuto verde anche a codice finito.
- `npm run check:delegato -- --base HEAD --no-tsc --allow "<36 percorsi del diff>"` senza audit. Verdi fixture QA, 45 file vicini, area, parità EN/IT e lint di 33 file, con un avviso già sulla base. Lo script ha saltato `src/certificazione/contratti/stato.cert.test.ts`. Ultima riga integrale `ESITO: VERDE, NON lanciate: 1 del banco`.
- test:guardie: verde in 511 s, un solo `npm run test:guardie -- --skip-audit`. Parte principale con 106 file verdi, 6.368 prove superate e 33 saltate nelle fixture. Tre file isolati verdi, 15 prove superate. Nessuna corsa separata di test:isolated.
- `git diff --check` pulito. Tra audit e certificazione solo quattro righe rimosse dalla baseline e una aggiunta al contratto. Rimossi la sonda delle 440 righe e i file temporanei del ritocco. Nello scratchpad resta la sola cartella vuota `ritocco1-barbaro`. Il controllo automatico ha rifiutato la rimozione anche dopo richiesta di autorizzazione, con `Rejected("approval request failed")` e nessun dettaglio ulteriore.

### Checklist del ritocco

1. **Rosso prima del fix** — Sì, nove difetti, audit e TS2322. Controllo della stampa con le due fonti e verifica del consumo aggiunti anche dopo i fix.
2. **EN e IT** — Sì, chiavi allineate e controlli dei testi italiani.
3. **Nomi e unità** — Sì, nomi italiani del Colpo e della Furia, niente unità nuove.
4. **Slug e ID** — Sì per le nuove prove sulla Dedizione, Instinct Ability, Lanciatore Furioso e Finale Furioso.
5. **Livello** — Sì, 6° → 5° → 19° → 6° per l’Orso da archetipo. La classe non cede la propria specializzazione alla Dedizione.
6. **Righe inerti** — No. Le opzioni di danno entrano nella formula e la chiusura del Colpo applica la condizione.
7. **Valori derivati salvati in inventario** — No. Proprietà filtrate su una copia solo per il Colpo interessato.
8. **Desktop e mobile** — Sì nei percorsi condivisi, non verificati a schermo.
9. **Doppia applicazione** — No nelle prove. Nessun bonus di turno residuo, consumo sul tiro ordinario e rimozione della spunta della forma.
10. **Riscontro del report** — Sì, confronto Git, catalogo, esiti ed esclusioni esplicitati.
11. **Manuali e descrizioni** — Sì, fonti nelle nove voci e vincoli di uso nella tabella delle rune.
12. **Critica** — Sì. Oltre alla collisione delle resistenze, controllati il passaggio della proprietà dei PF con riserve uguali, il cambio di classe e il tipo del danno nella forma.
13. **Estensioni** — Sì, criteri di compatibilità condivisi e catalogo delle proprietà sopra.
14. **Prove di area** — Sì, gruppi trovati per import e nomi dei casi. Prove escluse esplicitate.
15. **Lettori** — Sì, elencati sopra per istinto, danni, PF e testo delle resistenze.
16. **Collisioni e doppioni** — Sì, doppia classe e cuori incantati verificati. Nessun nuovo campo persistente o chiave di memoria.

## Prima consegna

## Esito
Corrette le dieci voci assegnate, con il n. 17 limitato alle fonti del Barbaro. Ramo `claude/codex-difetti-barbaro`, senza commit. Rilievi di 396000114 e aggiunta di d09132d3b. Registro B1880–B1889, fonte banco. Aggiornata anche MAPPA-APP.

## File e comportamento
### B1880 · n. 18
In `prereqValidator.ts` le quattro frasi con articolo del catalogo precedono il confronto dei nomi. Altri lettori controllati: `checkSlotFeatPrerequisites` di FeatBrowser, avvisi in `prerequisiteFixedIt`, scelte di classe e Dedizione.
- Scouring Rage, Player Core 2 p. 80, «an instinct that allows you to change your additional damage from Rage to a different damage type». Quattro su dieci, Drago, Spirito, Decadimento ed Elementale, anche a Furia spenta. Il sanguinamento è aggiuntivo. Senza scelta del Barbaro resta l’avviso previsto da prereqClassFeature.
- Entreat with Forebears, Advanced Player’s Guide [p. 139](https://pathfinder2e.org/browse/feats/e-4.html), «The GM is the final arbiter of which creatures match your bloodline». Avviso sulle creature. Bloodline Mutation (PC2 p. 157), «a bloodline based on a specific type of creature». Nelle 18 linee Imperiale e Harrow non identificano un tipo, Ombra può dipendere da un velstrac o da un viaggio planare e resta da verificare. Nessuna modifica al repertorio.
- Esoteric Reflexes, Dark Archive Remastered p. 46 e strumenti pp. 36–41, «an implement that grants a reaction». Amuleto, campana, arma e scudo (Blocco con lo Scudo), compresi gli implementi successivi quando disponibili. Il vecchio elenco di getImplementReactions in thaumaturgeSimpleFeats non alimenta il selettore ed è rimasto invariato.

### Lettori condivisi
Il selettore usa prereqValidator per le quattro frasi e ignora l’articolo iniziale nel confronto per nome. La modifica alle specializzazioni statiche riguarda solo il Barbaro. In situationalEffects cambiano il filtro dell’arma preferita e il TS contro la magia. La gestione dei Colpi condivide le note preesistenti con quelle degli effetti temporanei. classTrainedSkills e secondClassSkills applicano la sostituzione a Bloodrager. Riposo e avanzamento del turno gestiscono due campi opzionali del personaggio, `rageHealingRounds` e `activeRage.firstTurnEnded`. Nessun intervento su slot, Magia del sangue o dati di certificazione.

Le frasi citate vengono dai JSON, i riferimenti di pagina dal confronto con i manuali dove disponibili. Dedizione e Instinct Ability sono in PC2 p. 176, Unarmed in Player Core p. 283 ed Elemental Evolution in Rage of Elements p. 54.

## Test visti rossi prima del fix
- `prereqArticles.test.ts` › Scouring Rage nel posto di 8° e sui dieci istinti al 6°, le due prove sulle 18 linee e la prova di Esoteric Reflexes. Prima 4 rosse, censimento verde. Dopo 137 verdi con prereqAlternative e prereqClassFeature.

- `barbarianBanco.test.ts` › Furia Possente sul primo Colpo e tipo separato sul critico. Entrambe rosse, poi verdi. B1881, n. 1. PC2 p. 73 «when you use Quick-Tempered, the first Strike you make during your first turn deals additional damage equal to your […] Rage damage». Spunta per Colpo in classFeatureStrikes, importo agile o pieno e tipo del Colpo. Il tiro la consuma. La conferma che sia il primo Colpo, anche con dadi fisici o dopo un mancato, spetta al giocatore. turnEffects chiude l’offerta a fine turno, non all’inizio dopo l’iniziativa. Tutti e dieci gli istinti, solo il Barbaro ha il privilegio.

- `barbarianBanco.test.ts` › Superstizione, quattro prove rosse poi verdi. B1882, n. 2. PC2 pp. 76–77 «While raging, you gain a +2 status bonus to all saves against magic» e «you then can't regain HP in this way again for 10 minutes». Uno su dieci. In barbarianRage la cura è pari ai PF temporanei effettivamente ottenuti, limitata al massimo. Un altro serbatoio più alto resta, senza cura. Attesa salvata per 100 round, azzerabile dopo dieci minuti dal promemoria, con Cura Ferite, Rifocalizzare o riposo lungo. Fine incontro non la azzera. In situationalEffects una spunta di stato per TS, vale il massimo. Dedizione da sola esclusa («you don't gain any of the other abilities it grants»), con Instinct Ability dal 6° sì («You gain the instinct ability»). Provati slug e ID, discesa di livello e riapertura dello stato.

- `barbarianBanco.test.ts` › Bloodrager addestra Medicina, rosso e poi verde. B1883, n. 3. War of Immortals p. 60 «trained in Athletics, Medicine, and a number of additional skills equal to 2 plus your Intelligence modifier». classTrainedSkills e secondClassSkills alimentano ricalcolo, proposte e posti anche della seconda classe. Uno dei due casi di sostituzione del numero iniziale, l’altro è Avenger. Verificato il ritorno delle tre scelte salvate inclusa Medicina.

- `barbarianBanco.test.ts` › Bestial Rage, rosso sui 22 animali controllando l’ID del Pugno (isFist include anche le fauci), poi verde. B1884, n. 9. PC2 pp. 74–75 «you gain your chosen animal's unarmed attack (or attacks), but you're unable to use weapons», Player Core tratto Unarmed. grantedUnarmedStrikes conserva gli attacchi senz’armi, strikeData esclude le armi, situationalEffects controlla l’arma preferita. Aggiornate le attese incompatibili in barbarianAnimalInstinct e strikeData.monkStances. L’Orso conserva il Pugno d4, la Gru resta esclusiva. Verificato Berserker’s Cloak.

- `barbarianBanco.test.ts` › Elementale e Elemental Evolution, rossi poi verdi. B1885, n. 8. Rage of Elements p. 54 «regardless of the damage type» e «attacks, spells, and abilities with your elemental trait». Rimosse 11 righe per tipo nei sei elementi in barbarianRagingResistance. Resta la fonte condizionale in recalcDefenses e BarbarianModal. Corrette le sintesi e l’attesa su contundente in barbarianRagingResistance.test. B1886, n. 15 «Whenever you Rage, you can choose that type instead». getRageDamageType verifica il talento effettivo, come la spunta di RageToggle. Con slug e ID, freddo → fuoco → freddo al ricalcolo.

- `barbarianBanco.test.ts` › Ragnatela, Crystal e Forest, fonti delle quattro specializzazioni, rosse poi verdi. B1887, n. 14. PC2 pp. 74–75 «The spider's web attack deals no damage» e «while they have this penalty, they're instead […] Immobilized». Un animale su 22. In barbarianAnimalInstinct il Colpo ha incremento 4,5 m, senza danni anche dal 7°. In WeaponsPanel e stampa l’effetto, su successo e critico la nota con –3 m alle Velocità per un round, poi Immobilizzato fino a Sfuggire contro la CD di classe se colpito di nuovo dalla stessa Ragnatela. Il GM gestisce il bersaglio. B1888, n. 16. PC2 p. 75 «piercing damage and the damage type of your instinct's dragon breath». Due coincidenze su 50, già accorpate nella difesa ricalcolata ma duplicate nel modale. B1889, n. 17. Quattro fonti su dieci in classSpecializations per ClassSpecializationBrowser. Da system.publication.title, Rage of Elements, War of Immortals e #202 per Decadimento e Ligneo.

## Checklist
1. **Test rosso prima del fix** — Sì per ciascun difetto. Il censimento dei quattro requisiti era già verde. Ho aggiunto dopo il fix il controllo DOM dei dieci minuti e precisato la configurazione aria/elettricità con Evolution nel caso di 8° già visto rosso sull’istinto Elementale.
2. **Stringhe in entrambe le lingue** — Sì. Cinque chiavi in en.ts e it.ts, con barbarianLabels per le quattro etichette necessarie anche nei tiri. Provati i testi italiani del Colpo, dei TS, della Ragnatela e del pulsante.
3. **Nomi inglesi nell’interfaccia italiana** — Sì per i testi introdotti. Distanze in metri e titoli delle pubblicazioni in originale.
4. **Slug e _id** — Sì per Instinct Ability, Barbarian Dedication ed Elemental Evolution. I prerequisiti arrivano dai talenti caricati, nessun nuovo identificatore con apostrofo.
5. **Livello** — Sì. Soglie 10/11, 5/6, 14/15, 2/1/2 e prova di riapertura con scelta inattiva.
6. **Righe inerti nel pannello situazionale** — Sì, escluse. Le due nuove spunte vivono solo sui tiri e cambiano il risultato.
7. **Dati calcolati non salvati nell’inventario** — Sì. Pugno, attacchi, CD, note e danni derivano dalla scheda. Nel salvataggio restano le scelte e i tempi.
8. **Desktop e mobile** — Sì nel codice. DesktopCharacterLayout e SheetTabContent riusano WeaponsPanel, ArchetypeRageNotice e i lettori del tiro. Da vedere alle due larghezze.
9. **Doppia applicazione** — Sì, esclusa nelle prove. getWeaponDamageParts dà il +7 ordinario, classFeatureStrikes aggiunge una sola quota opzionale, optionalRollStore la consuma. Superstizione usa il massimo di stato. Verificati anche i due lettori della resistenza.
10. **Corrispondenza del report** — Sì. Confrontati elenco Git, cataloghi e risultati delle prove.
11. **Regola dal manuale** — Sì con il limite APG indicato sotto. Fonti e frasi nelle singole voci, compresi durata, massimo dei PF, cumulo, esiti e tipo separato.
12. **Giro di critica** — Sì. La prima chiusura del turno cambiava anche una vecchia Furia senza timer. Falliva `turnEffects.test.ts` › legacy rage without a timer does not expire. Anche un vecchio timer di tre round offriva il bonus. Ora si richiede un timer del primo turno e si registra la sua fine. Riprovati entrambi e il caricamento.
13. **Estensione ad altri oggetti** — Sì, le quattro frasi e i relativi nomi sono in B1880 e in prereqArticles. Crystal e Forest condividono la regola sul perforante. Nessun altro talento modificato per analogia.
14. **Test di tutta l’area** — Sì per le prove locali pertinenti. Ricerca per import e nomi, 175 file più tre nelle guardie. Attese corrette nei due test sul Pugno e in quello sulle resistenze, con motivazione nelle voci.
15. **Tutte le strade dello stesso dato** — Sì per i percorsi indicati. Altri lettori controllati includono skillTrainingSlots, skillActions, recalcDefenses, getStrikeLine, weaponStrikeView, printStrikes, RageToggle, BarbarianModal, RestModal e longRest.
16. **Collisioni e doppioni** — Sì. ID distinto per la Ragnatela, un Pugno, una sola riga per fonte e spunte distinte. Nessuna nuova chiave di localStorage.

## Da ricontrollare nel browser
Ripetere a **1440 e 375 px** con copie delle fixture in `scripts/qa/fixtures`, in IT ed EN.

- `FT7-barbaro-orso-animal-rage-L8.json`, prima di attivare la forma, entrare in Furia. In Armi cercare Pugno, Fauci e Artiglio, senza armi utilizzabili. Passare al Ragno e verificare Ragnatela con incremento 4,5 m, senza danni. Su successo e critico leggere –3 m per 1 round e il secondo effetto con CD. Verificare anche la stampa.
- Stessa scheda, scegliere Elementale, aria, elettricità, Evolution tagliente. Nel posto di 8° scegliere Scouring Rage. Passare a 1° e tornare a 8°, verificando la sospensione e il ritorno del tagliente. Al 9° con Cos +3 attendersi una sola resistenza 6 per fonte.
- `O3S1-barbaro-spirito-L12.json`, impostare 11°, istinto Furia, spadone. Con Collera Rapida spuntare Furia Possente sul primo danno, +7 oltre al normale +7. Tirare ancora senza riarmare e verificare il solo +7. A fine turno la spunta sparisce.
- Sulla stessa copia all’11° impostare Superstizione, Cos +3, 5 PF e nessun PF temporaneo. Entrare in Furia, verificare 19 PF e 14 temporanei, +2 sui tre TS se contro magia. Terminare l’incontro, riaprire, verificare il blocco della cura fino ai dieci minuti e il ripristino anche dal riposo.
- Nelle specializzazioni verificare le quattro fonti indicate sopra. A livello 1 con Int +0 scegliere Bloodrager e controllare Atletica, Medicina e due posti, poi Furia con tre posti e ritorno delle scelte.
- `FT8-barbaro-drago-dragon-transformation-L18.json`, senza trasformazione, scegliere Crystal poi Forest. Nel modale in Furia verificare una sola riga perforante.

## Non verificato
Nessun browser, suite completa, build, tsc -b, audit o giro del banco. Per Entreat with Forebears non era disponibile il manuale APG in testo, usata la description Foundry. Il giocatore conferma Collera Rapida e primo Colpo anche in caso di mancato. Il bersaglio della Ragnatela e le corrispondenze delle creature per il GM restano da gestire al tavolo.

## Decisioni richieste
Nessuna. Nessun CSS toccato.

## Comandi eseguiti
- Vitest mirato con `--poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Dopo le riproduzioni, 4.288 prove verdi in 175 file in 200,91 s. Gli altri tre file nelle guardie sono situationalRowNames, backgroundPickedSkills e situationalToggles.orphans.
- Diagnostica sintattica e semantica TypeScript mirata ai 29 file TS/TSX, zero errori. `git diff --check` pulito.
- Per mantenere i due fork e disattivare la cache nei figli Vitest dei comandi npm ho usato un preload temporaneo nello scratchpad. Restano invariati file di prova e configurazioni del progetto.
- `npm run check:delegato -- --base HEAD --no-tsc --allow "<32 percorsi del diff>"` senza audit, verde. ESLint senza errori o nuovi avvisi sui 29 file, chiavi EN/IT allineate, fixture QA e 45 file vicini verdi. Nessuna riga di esclusioni del banco o emulatore prodotta da questa esecuzione. Le ultime due righe integrali sono `NOTA tsc: SALTATO (--no-tsc)` e `ESITO: VERDE`.
- Accesso negato a Win32_Process via CIM. La richiesta di autorizzazione per leggere le righe di comando è fallita con `Rejected(approval request failed)`, senza motivo ulteriore. Prima delle guardie ho atteso con Get-Process fino alla chiusura di tutti i processi Node tranne quello inattivo dal giorno precedente.
- test:guardie: verde in 501 s. Un solo `npm run test:guardie -- --skip-audit`. Nella corsa principale 106 file verdi, 6.368 prove passate e 33 saltate da Vitest. Nei tre file isolati delle guardie altre 15 passate. Il test di piano ha scritto avvisi sul localStorage non disponibile in Node per il pacchetto fittizio, senza errori di prova.
- Rimossi i due script temporanei dello scratchpad. In node_modules/.vite restano solo le directory preesistenti del 20 e del 28 dicembre.
