# QA 28, gruppo A

## Secondo giro sul ramo claude/codex-qa28-a

- B1122. Quattro prove rosse nei tre file HomePage.pacchetto*. La ricerca in tutto il repo (scripts/qa compreso) ha trovato soltanto quei tre selettori. Ora esigono un alert figlio della barra, con gli stessi testi e controlli su Salva. La seconda esecuzione ha scoperto che CustomGearModal mostrava ancora l'errore fuori barra (nome e Volume). Portato anche lì nella barra esistente, senza CSS.
- B1123. K16, rosso riprodotto. Il controllo della scelta introdotto da B1102 spiega il cambiamento. B1121 riguarda la formula Aldori. Con createRunner e createCounterProof su tutte le 35 concessioni di azioni con scelta e base «atteso» ho visto ogni volta presenza con scelta e assenza senza. Incrocio con la vecchia lettura per cartella e con [il censimento originale](audit-k16-occorrenze.md). Dei 56 casi ne escono i 21 ikon, Campana, Calice, Specchio, Bacchetta e Arma, Thoughtful Reload e Consume Thrall. L'Incensiere era già filtrato. Rimangono 27 gradi e Domain Initiate. Invariati inventario (2584), base e criteri. Il gruppo scende a 28 e il totale da classificare da 600 a 572.
- B1124. Canaglia di 5° con Robustezza italiana sospesa e Toughness già presente. Rosso a 50 PF, verde a 45 PF e una voce in stampa, anche con due copie già normalizzate. Solo concessioni del medesimo background personale e talento non ripetibile, preferendo la copia con risposte. Restano la scelta manuale e le due Sapienze distinte (la migrazione aggiunge la mappa delle risposte). Player Core p. 263, Toughness, «Increase your maximum Hit Points by your level».
- B1125. EquipmentBrowser usa la voce di getEquippedShieldEntry, i PF di shieldState al braccio e quelli salvati o massimi delle altre copie. Player Core p. 269, danni agli oggetti, soglia inclusa. Prova DOM rossa a 18 PF, verde a 10 PF Indossato Rotto, 20 PF nuova proposta, 0 PF Distrutto.
- B1126. EsotericPolymathModal rispetta isTouchDevice. Rossi e poi verdi il fuoco su touch e la scelta dello scudo. Invariata la prova da tastiera.
- Punto 10. War of Immortals p. 67, «Additional Fighter Feats», dichiara esplicitamente che Spear Dancer e Needle in the Gods' Eyes sono adatti anche agli altri Guerrieri. I JSON hanno correttamente il tratto fighter senza prerequisito. «You are wielding a weapon from the spear or polearm group» è un requisito d'uso di Spear Dancer. Nessuna errata da inserire.

### Azioni in scheda e stampa

B1127, B1129 e B1130. Ho cercato riferimenti diretti, annidati e dinamici, azioni incorporate per ID, descrizioni delle azioni che rimandano al talento e formule di concessione nel testo. Base del controllo nel bundle locale di Foundry, 2.008 talenti di classe, 2.413 d'archetipo e 2.036 incantesimi. Ho riletto le descrizioni delle voci aggiunte. In `featGrantedActions` le concessioni testuali si sommano ai GrantItem, quelle annidate leggono solo i privilegi identificati. La scelta in `featChoiceParsing` e `featPlanChoices` limita la Dedizione dell'Esemplare a una delle 21 icone. I dati della Via e dell'implemento sul talento precedono i campi delle vecchie schede.

Ogni riga è un caso di `printActions.test.ts` identificato dal nome della fonte. La prova conta le azioni nel pannello e in stampa. I talenti sono provati con slug e ID, alla soglia e sotto. Per le concessioni con scelta verifica anche l'assenza senza scelta o senza talento aggiuntivo. Le condizioni d'uso appartengono alla descrizione. La presenza in elenco non attiva forme, posizioni o effetti.

| Fonte e riferimento | Passo determinante e azione |
| --- | --- |
| Mated Birds in Paired Flight, War of Immortals p. 39 | «Transcendence—Rejoin in Flight», azione incorporata per ID |
| Barbarian Dedication, Player Core 2 p. 176 | «You can use the Rage action», privilegio Rage |
| Investigator Dedication, Player Core 2 p. 178 | On the Case, «Pursue a Lead» e «Clue In» |
| Exemplar Dedication, War of Immortals p. 57 | «You gain one ikon» e «Shift Immanence», provata Crash Against Me |
| Necromancer Dedication, Impossible Magic p. 89 | «Command a Thrall» |
| Champion's Reaction, Player Core 2 p. 177 | «associated with your cause», Iron Command per Obedience |
| Initial Eidolon Ability, Impossible Magic p. 91 | «initial ability», per drago e sciame. Escluse simbiosi e trascendenza anche al 20° |
| Implement Initiate, Dark Archive Remastered p. 49 | «your implement's initiate benefit», Swing the Censer per l'Incensiere, esclusa la vecchia Campana |
| Practiced Reloads, Guns & Gears Remastered p. 127 | «the slinger's reload for the way you selected», Covered Reload |
| Slinger's Readiness, stesso manuale p. 127 | «the initial deed for the way you selected», One Shot, One Kill |
| Kineticist Dedication, Rage of Elements p. 57 | «You gain the Elemental Blast action», senza assegnare tutti gli impulsi |
| Scrounger Dedication, Player Core 2 p. 214 | «You gain the Cobble Together activity» |
| Venture-Gossip Dedication, Foolish Housekeeping and Other Articles | «You gain the following action», Tell Me More |
| Curse Maelstrom Dedication, Dark Archive Remastered p. 168 | «You gain the Expel Maelstrom action» |
| Mammoth Lord Dedication, Burning Tundra | «You gain the Call Companion action» |
| Undead Master Dedication, Book of the Dead p. 41 | «more than one undead companion», Call Companion con Additional Companion, escluso al 3° |
| Soulforger Dedication, Impossible Magic pp. 98–101 | «You can Manifest Soulforged Armament», Cleanse Soul Path per la corruzione del vincolo |
| Captain Dedication, Battlecry! pp. 76 e 82 | «assistance of a dedicated follower», Direct Follower |
| Additional Follower, Battlecry! pp. 82–83 | «Another follower joins you», Call Follower dal secondo |
| Infernal Magic, Cheliax, Infernal Inheritance | «You also gain the Invoke Infernal Potency action» |
| Crescent Cross Training, Battlecry! p. 56 | «You gain the Crescent Spray action» |
| Winged Leap, Draconic Codex p. 220 | «Your dragon companion gains the Winged Leap action» |
| Phoenix's Flight, Tian Xia Character Guide | «While transformed», Blazing Conflagration |
| Defy Hell, Hellbreakers | «As long as you're in this stance», Hellbreaker Strike |
| Cruel Piercing, Hellfire Dispatches | «When you're in Golden Erinys Stance», Puncture Flesh |
| Talon's Mark, Hellfire Dispatches | «Twist Design and Adopt Persona abilities» |
| Pack of the Beast Lord, War of Immortals p. 115 | «While in this form», Amassed Assault del compagno |
| Mature Trained Companion, Legacy of the Lost God | «Mesmerizing Performance», manovra avanzata già in `pets.ts` |
| Crimson Shroud, Prey for Death | «swirling it around you», Swirl Crimson Shroud mentre il velo è attivo |
| Spellshield, Battlecry! p. 69 | «Arcane Bond class feature and the Drain Bonded Item action» |
| Improved Familiar Attunement, Player Core p. 195, B1221 | «Drain Familiar free action instead of Drain Bonded Item», stessa frequenza e costo. Provati piano, Azioni e stampa, anche Mago come seconda classe |

B1128. `characterActions` usa il repertorio effettivo (incluso il libro del Bardo per la preparazione giornaliera), gli incantesimi focalizzati, concessi, preparati e gli slot disponibili per grado, anche d'archetipo e della seconda classe. Un incantesimo preparato resta nella lista se il suo slot è stato consumato. Sono escluse l'ultima preparazione salvata e le preparazioni oltre il massimo attuale. Le azioni descrivono ciò che è disponibile dopo il lancio, senza applicare al PG un effetto permanente.

| Incantesimo in printActions.test.ts | Regola e azione |
| --- | --- |
| Summoner's Precaution, Impossible Magic p. 165 | «You gain the Sever Conduit reaction», l'uso termina l'incantesimo |
| Life Connection, stesso manuale p. 150 | «you gain the Defend Life reaction» al lancio |
| Protect Companion, p. 158 | «You gain the Life Block reaction» fino all'uso o alla fine dell'effetto |
| Lucky Number, p. 152 | «You gain the That's My Number reaction» per il numero tirato |
| Mind of Menace, p. 153 | «you gain the Fight with Fear reaction», una volta |
| Thundering Dominance, p. 167 | «it can take the Thundering Roar action», una volta per il bersaglio |
| Instant Armor, Rage of Elements, anche Secrets of Magic p. 112 | «You then gain the Armor Up! action» fino al richiamo dell'armatura |
| Ocular Overload, Secrets of Magic p. 118 | «you gain the Overload Vision reaction», una volta |
| Divine Dragon's Watch, Draconic Codex p. 224 | «you gain the Dragon's Protection reaction», una volta |
| Foresight, Player Core p. 332 | «you gain the following reaction», Foresight |
| Bone Flense, Prey for Death | «You can use the Erupting Spurs reaction» |
| Embodiment of Battle, War of Immortals p. 21 | «you gain the Reactive Strike reaction» per la durata |
| Revel in Retribution, Player Core 2 p. 259 | «You gain the Reactive Strike ability», la reazione in più non crea una seconda riga |

### Test visti rossi prima del fix del secondo giro

Oltre a B1122–B1126 sopra, 43 rossi iniziali in `printActions.test.ts` per le concessioni dei talenti e degli incantesimi, le scelte, la Doppia Classe e la tesi. Al secondo passaggio altri sei rossi per Capitano, secondo seguace, secondo compagno non morto, purificazione, implemento precedente e Colpo Reattivo duplicato fra talento e incantesimo. Infine il piano mostrava ancora Drain Bonded Item. La prova del punto 10 era verde già sulla regola corretta ed è una protezione da una restrizione indebita.

Durante le verifiche ho evitato un ciclo segnalato da `importCycles` leggendo le icone dal catalogo dei privilegi dentro la funzione. Ho limitato la controprova senza Dedizione ai talenti d'archetipo che possono essere sospesi per questo motivo. Il controllo dei requisiti di una Dedizione e quello del destino mitico seguono altre regole. Ho corretto anche la prova con incantesimi focalizzati, che nella Doppia Classe sono condivisi in `spellcasting`, mentre il repertorio della seconda classe sta in `secondarySpellcasting`.

Altri lettori controllati. `ActionsPanel` e `getPrintActions` partono da `getCharacterActions`. `levelSections` legge `getGrantedActionRows` per il piano, con la stessa sostituzione del famiglio. `printLevels` riconosce le copie proprie del background. Per lo scudo il selettore segue il medesimo slot di `defenseEquip`. La scelta dello scudo e la correzione del fuoco sono nei modali condivisi. Nessun cambiamento a dadi, formule, consumo di azioni o applicazione di condizioni.

### Verifiche del secondo giro

Ho lanciato un comando per volta, Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e limite di tempo per invocazione. I gruppi si sovrappongono, i numeri non vanno sommati.

- File degli importatori e dell'area, 203 file senza DOM con 4.780 prove verdi e 54 file DOM con 965 verdi. Il primo gruppo ha segnalato il limite a 300 s, ma il processo è arrivato all'esito completo con codice 0 a 342 s. Le modifiche successive alle azioni e al selettore hanno avuto un nuovo giro mirato.
- Ricerca di nomi e slug negli altri test, 52 file con 2.110 prove verdi e una condizionale esclusa in `classFeatureDescriptionsIt`. Esclusi gli audit generali, il banco e il caricamento isolato dell'intero bestiario.
- 18 file rilevanti rieseguiti, 567 prove verdi. Includono le 51 di HomePage.pacchettoArchivio, Compagni e Definizioni, i modali, le azioni, le etichette delle scelte, i background, gli archetipi e il registro.
- `test:guardie` in selezione mirata sui testi, parità, import, avvio e fixture, 64 file con 4.301 prove verdi, incluse le 9 di `importCycles`, e 32 escluse dalle condizioni di `qaFixtures`. Nessun lancio dello script completo che rigenera i dati. Controlli di `check:delegato` eseguiti separatamente per rispettare cache disattivata e limite di due processi.
- Ultime controprove rosse, ID senza apostrofo di Summoner's Precaution e Divine Dragon's Watch e copia con materiale personale mancante mostrata a 20 PF invece di 27. Il lettore ora prova anche `getSpellBySlug` e rispetta la stessa eccezione di `defenseEquip` per il materiale mancante.
- Dopo queste ultime modifiche, 202 prove verdi in 7 file, compresi pannello e pagina, stampa, modali, equipaggiamento e `importCycles`.

- K16 con `vitest.audit.config.ts`, parte 1, 7 prove verdi in 52 s. Campione di 173 occorrenze su 2.584 e confronto dei conteggi. La verifica puntuale delle 35 azioni è aggiuntiva.
- TypeScript tramite API del compilatore, con opzioni di tsconfig e diagnostica limitata ai 16 file TS e TSX modificati. Zero diagnostiche. ESLint sugli stessi 16 file e `git diff --check` verdi.

### Checklist del secondo giro

1. **Rossi**. Sì per ciascuna correzione. Il punto 10 tutela il comportamento confermato dal manuale.
2. **EN e IT**. Sì, etichette esistenti, testi bilingui per il famiglio, verifiche in italiano per PF e stampa.
3. **Nomi a schermo**. Sì, prompt dell'icona associato a `exemplar.ikons` e nome da `getIkonById`.
4. **Identificatori**. Sì, prove parametrizzate su slug e ID, comprese le scelte e i nomi con apostrofo.
5. **Livello**. Sì, sotto soglia e alla risalita con le scelte conservate.
6. **Pannello situazionale**. Non applicabile.
7. **Inventario**. Sì, la lista legge PF e soglia senza scrivere valori derivati.
8. **Desktop e mobile**. Parziale, prove DOM e moduli condivisi. Restano le misure visive.
9. **Doppia applicazione**. Sì, ricalcolo ripetuto e conteggio in scheda e stampa per Investigatore, Mago e Colpo Reattivo.
10. **Riscontro del report**. Sì, confronto con moduli, diff e risultati di Vitest.
11. **Manuali**. Parziale, pagine dove identificabili, altrimenti pubblicazione e descrizione Foundry. Il filtro tratta il possesso, senza simulare la durata.
12. **Giro di critica**. Sì, ha trovato gli errori degli oggetti, il piano del Mago, il cambio di implemento e la reazione doppia.
13. **Estensioni**. Sì, tabelle per fonte sopra.
14. **Area**. Sì per i test mirati e degli importatori, niente suite completa.
15. **Lettori**. Sì, indicati sopra. Nessun tiro cambiato.
16. **Collisioni**. Sì, scelta attuale e precedente, risposte e copie, stessa azione da più fonti.

### Da ricontrollare nel browser a 1440 e 375

- In `Q20-esemplare-ikon-L10.json` prendere Mated Birds in Paired Flight al 10°, confrontare Azioni e stampa a 10, 9 e di nuovo 10. Su un'altra classe scegliere l'icona nella Dedizione e cambiarla.
- In `O3S3-guerriero-rune-armatura-scudo-L8.json` aggiungere due scudi uguali, danneggiare quello al braccio e controllare la lista in Difesa. Riaprire con una copia rotta.
- In `Q12-bardo-composizioni-L20.json` con Cultore dell'Esoterismo aprire Aggiungi nel libro con mouse e in emulazione touch. Controllare fuoco e tastiera virtuale.
- In Home, aprire gli editor del pacchetto con un campo non valido e scorrere fino in fondo. Verificare che l'avviso resti vicino a Salva.

**Non verificato nel secondo giro**. Nessun browser, CSS, pubblicazione, banco, build, suite completa, isolati, audit generale o `tsc -b`. Il censimento riguarda le azioni identificabili nel catalogo o nelle manovre già modellate. Restano fuori le attività descritte solo all'interno di un effetto senza scheda d'azione autonoma, le azioni di creature evocate e gli attacchi delle forme già trattati dai relativi pannelli. Nessuna certificazione di tutte le combinazioni di gioco. Nessun commit, push o PR.

---

## Esito del primo giro
Corretti i 18 punti sul branch `claude/codex-qa28-a`, senza commit. Registro B1101–B1121. Tre punti comprendevano due difetti ciascuno. Restano le misure visive elencate sotto.

## File e comportamento
1. B1101. Il selettore usava solo il conteggio per la regola dei due talenti. In `featAvailability` e `featOffers` anche le Dedizioni automatiche presenti nel piano aprono le offerte ordinarie e aggiuntive dal livello della concessione. Il conteggio resta invariato. Provati i nove archetipi selezionabili ai livelli 1–20 nei posti ordinari e gratuiti.

11. B1102. `getActionsByClass` trattava il percorso del file come prova di possesso. Ora distingue le azioni di base della classe. `featGrantedActions` legge i privilegi raggiunti e le scelte, compresa la seconda classe. Il Ladro riceve «You gain the … Debilitating Strike … free action» al 9° e Master Strike al 19° (Player Core, progressione della Canaglia). «Using the … Inspired Stratagem … reaction» richiede il talento di 8°. Il problema c'era anche per le scelte di causa, via, mente, studio, implemento, icona, eidolon, costrutto e per azioni concesse dai talenti. Mighty Rage del Remaster è passivo. Nudging Whisper è dell'eredità Palace Echoes Kitsune.

2. B1103. `druidGaps` risolve i talenti attivi del Druido col loader prima di cercare i sette promemoria. L'elenco analogo del Chierico confronta già entrambi gli identificatori.

3. B1104. `FEAT_DESCRIPTION_FIXES` corregge «the target takes @Damage[1d6[bleed]] damage» aggiungendo persistent. Player Core, Pristine Weapon, talento del 10°, critico su un bersaglio debole a ferro freddo o argento. Nessuna modifica ai dadi.

4. B1105–B1106. La ricerca di `EsotericPolymathModal` era un pannello interno privo di gestione della tastiera. Ora l'input prende il fuoco, Freccia giù raggiunge il primo risultato, Tab passa tra le voci e Invio o Spazio aggiungono. Il primo Esc chiude la ricerca e riporta il fuoco su Aggiungi, il secondo chiude il libro. `useEscapeToClose` riconosce l'overlay interno. Tra i selettori cercati non ho trovato un'altra ricerca con la stessa struttura. Sulla riga della pergamena ho portato la spaziatura verticale già presente da 8 a 10 px per lato, partendo dai 40 px misurati dal QA.

5. B1107. `customPackLoaded` risolve prima gli identificatori, poi i nomi EN e IT. `CustomPackModal` attende i nomi e mostra un avviso bilingue non bloccante in caso di refuso. `gameDataLoader` richiede il file dei talenti anche all'avvio EN se nel pacchetto salvato c'è un background con talento. `data/i18n/index` ne usa solo i nomi. `backgroundItemFeats` recupera la copia bonus salvata con il nome italiano. In `customEffects.test.ts` Robustezza dà 10 PF in più al 10° anche al secondo ricalcolo, come Toughness e l'ID Foundry.

6. B1108. `printLevels` ometteva le copie bonus prive di posto e di grantedBy. Ora riconosce la copia del background con `isBackgroundOwnEntry` nello stesso filtro delle altre righe. `customEffects.test.ts` conta una sola Robustezza e un solo Student of the Canon per Acolyte.

7. B1109. `SkillActionsModal` accettava solo nomi prefissati. Player Core p. 227, tabella delle abilità, ammette Ricordare Conoscenze senza addestramento per Arcano, Artigianato, Medicina, Natura, Occultismo, Religione, Sapienza e Società. Aggiunti Medicina e il suffisso Lore, conservati gli alias già supportati. Il nome libero resta un valore letterale anche con `$&` e graffe.

8. B1110. In `CustomPackModal` e nei cinque editor dedicati (stirpe, classe, compagni, materiali, incantesimi) l'errore scorreva fuori dalla vista. Il motivo che disabilita Salva, conflitto fra schede compreso, è ora un avviso nella stessa barra fissa.

9. B1111. In `CustomPetEditor` la classe `cpe-editor` avvolge solo i campi. Così la regola di `custom-pet-editor.css` con spaziatura laterale zero non raggiunge la barra. Vale quella comune di `custom-pack-modal.css` con 1 rem per lato.

10. B1112. Riprodotto il suffisso italiano «Attacco Furtivo (spell)» nel percorso di `applyArmedModifiers`. `rogueSneakAttack` traduceva solo la fonte del modificatore, ora traduce anche il nome usato dal titolo.

12. B1113. `DegreeOfSuccessText` riconosceva «.Successo Il» e perdeva «. Successo Il» dopo la pulizia del markup. Il riconoscimento del titolo ammette anche spazi orizzontali. In Mentire i due esiti hanno etichetta e due punti.

13. B1114. In `SpellRow` la condizione sulla musa nascondeva anche Lancia. Player Core p. 97, la musa aggiunge al repertorio un incantesimo, da lanciare con i normali slot. Enigma indica «Muse Spell … Sure Strike». Il test in `SpellsPanel.offerte.dom.test.tsx` esegue il lancio, verifica uno slot usato e l'assenza del tasto di rimozione.

14. B1115. `EquipmentBrowser` trasmetteva solo il modello. In Difesa, se ci sono più copie attive, si può scegliere per numero, nome e PF registrati. `DefensePanel` passa la chiave della copia all'equipaggiamento. La prova imbraccia la seconda copia con 15 PF anziché la prima con 10.

15. B1116–B1117. `WeaponsPanel` ricostruiva il nome senza rune. Ora usa `strikeDisplayName` in `strikeData` come la carta, comprese le rune oltre quelle intrinseche. `GlobalDiceDisplay` omette i suggerimenti di danno senza formula, preservando l'eventuale danno sul fallimento. Provati pugnale +1 poderoso e bomba senza danni.

16. B1118–B1119. `CharacterListPage` sceglie la nuova chiave singolare per una sola scheda. `HeritageBrowser` usa la classe esistente `badge-nocase` per conservare la grafia del tratto già tradotto («Sangue di Drago»). Traduzioni UI in `en.ts` e `it.ts`.

17. B1120. In `GMMonstersPage` la bozza aperta poteva essere senza nome mentre l'elenco aveva già ricevuto «Orco» da un'altra scheda. La conferma usa la voce aggiornata individuata per ID.

18. B1121. La Dedizione del Duellante Aldori propone Acrobazia o Atletica e il grado dipende dalla competenza precedente. `generalFeatEffects` valutava anche `@item.flags.system.rulesSelections.skill.rank` senza quella scelta. Ora calcola solo le formule delle statistiche che gestisce. Il grado resta a `featSkillEffects`. Provata la scelta ancora aperta e mantenute le verifiche sulle opzioni.

### Verifica incrociata delle azioni

Il controllo ha confrontato le cartelle delle azioni con le progressioni delle classi e i GrantItem, poi ha verificato i casi in cui il testo è la sola fonte. Per la Canaglia, Player Core pp. 168–169 e 173. Per Arma Incontaminata, Player Core p. 133. Per il Taumaturgo resta il controllo dell'implemento posseduto, come in `getSwingTheCenserInfo`. Il beneficio iniziale è collegato all'Incensiere anche se il file isolato riporta livello 7. La prova della seconda classe al 5° resta invariata.

| Fonte | Concessione che determina la presenza in Azioni | Prova |
|---|---|---|
| Demolition Charge | «Fire in the Hole», reazione della carica | printActions |
| Primal Howl | «It gains the … Primal Howl … advanced maneuver» | printActions |
| Patron's Claim | «Your familiar gains the … Patron's Claim … activity» | printActions |
| Patron's Presence | «Your familiar gains the … Patron's Presence … activity» | printActions |
| Spirit Familiar (Witch) | «Your familiar gains the … Shed Spirit … activity» | printActions, secondClassPanels |
| Stitched Familiar | «Stitching Strike», attacco del famiglio | printActions |
| Palace Echoes Kitsune | «You gain the … Nudging Whisper … action» | secondClassPanels |
| Puppeteer | «You gain the … Consume Thrall … action» | printActions |
| Swarm Form | «When condensed … Haunting Visage», «While dispersed … Swarming Assault» | printActions |
| Sudden Shift | «your eidolon gains the … Redistribute … reaction» al 7° | printActions |
| Sickening Form | «your eidolon gains the … Sickening Assault … action» al 17° | printActions |
| Safe Elements | «you gain the … Pacifying Infusion … action» | printActions |
| Extract Element | «You gain the … Extract Element … action», Rage of Elements p. 17, dal 3° | printActions |
| Double Spellstrike | «You gain the … Double Spellstrike … activity», Impossible Magic p. 16, dal 19° | printActions |

Due esempi della vecchia matrice `secondClassPanels.dom.test.tsx` davano Nudging Whisper a ogni Oracolo e Shed Spirit a ogni Strega del 5°. Entrambi sono risultati rossi al primo giro. Ora verificano assenza e presenza a parità di classe primaria e secondaria, fornendo rispettivamente l'eredità e il talento di 8° indicati nelle descrizioni. La terza regressione rilevata in quel giro era l'Incensiere. Ho corretto il lettore.

Altri lettori controllati: `getSlotFeats`, prerequisiti e tracciamento delle Dedizioni, promemoria del Chierico, `getCharacterActions` e `getPrintActions`, `isBackgroundOwnEntry`, `getFeatsByLevel`, caricamento dei pacchetti, gestione del fuoco nelle finestre, `applyArmedModifiers`, carte e stampa dei Colpi, tiri persistenti, lettore dei gradi e calcolo delle statistiche generali. Percorsi aggiunti a `MAPPA-APP.md`.

## Test visti rossi prima del fix
- `printActions.test.ts` › azioni e stampa della Canaglia, più 15 casi di altre classi. `druidGaps.test.ts` › tutti i promemoria e Pristine Weapon. Tutti rossi prima della modifica. Ora verdi anche le concessioni e i cicli di importazione (103 prove).
- `classArchetypeDedication.test.ts` › offre i talenti di ogni Dedizione automatica (prima mancava Twin Takedown al 4°).
- `qa28Modals.dom.test.tsx` › libro, tastiera e fuoco, avviso per talento ignoto, Ricordare Conoscenze in entrambe le lingue, Mentire, titolo del danno di Combustione, seconda copia dello scudo e classe del tratto. Per l'altezza della pergamena, il conflitto da evento storage e la barra dei compagni ho anche ripristinato temporaneamente la struttura precedente e osservato i fallimenti. Sono prove del DOM. Non misurano il rettangolo nel browser.
- `customEffects.test.ts` › Robustezza e Accolito. Per isolare i 10 PF del talento il confronto usa lo stesso background senza talento. `gameDataTranslationsStart.test.ts` › avvio EN con archivio salvato. Il caso con archivio corrotto protegge l'avvio.
- `SpellsPanel.offerte.dom.test.tsx` › Colpo Sicuro della musa. `WeaponsPanel.zerkDamageTick.dom.test.tsx` › nome con rune. `GlobalDiceDisplay.triplo.dom.test.tsx` › bomba senza danni.
- `CharacterListPage.deleteName.dom.test.tsx` › singolare. `GMMonstersPage.bestiario.dom.test.tsx` › conferma con bozza aperta. `featPlanChoices.aldoriRanks.test.ts` › scelta ancora aperta, in origine la traccia dell'avviso risaliva a `computeGeneralFeatStats`.
- Le verifiche positive aggiuntive per le altre classi sono nate nella revisione del filtro. Il Burattinaio e le tre fasi dello Sciame sono risultati rossi in revisione. Per le altre voci già verdi sono prove di conservazione.

## Comandi eseguiti
Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --testTimeout=30000 --hookTimeout=60000`. Un gruppo alla volta. I conteggi dei giri si sovrappongono.

- Dedizioni, disponibilità e offerte, 122 prove iniziali superate. Il giro finale comprende anche identificatori Foundry, seconda classe spenta e posti abilità.
- Modali, editor, pagine GM ed elenco, lanci e statistiche, 161 prove su 11 file. Dadi, armi, difese e finestre, 549 prove su 62 file.
- Lettori e componenti collegati, 179 file verdi su 180. Un solo file rosso, `printActions`, per Extract Element offerto già al 1° e Double Spellstrike assente al 19°. Corretto l'elenco dei privilegi e ripetuti i test interessati, 461 prove verdi su 30 file, compresi i 56 casi di `printActions`, i 100 di `classArchetypeDedication`, `importCycles` e la seconda classe.
- `qaFixtures.test.ts` ha superato 3479 prove, con 32 saltate dal file stesso. `git diff --check` pulito.
- Avvio con modulo nuovo, solo `data/i18n/index.test.ts`, `gameDataModuleScan.test.ts` e `gameDataStore.loader.test.ts`, 6 prove verdi. Ultimo giro su loader, pacchetti, promemoria, stampa e ricalcolo, 127 prove verdi in 11 file.
- TypeScript tramite API del compilatore, con il tsconfig del progetto e diagnostica sintattica e semantica limitata ai 48 file TS/TSX modificati, zero errori. ESLint sugli stessi file, zero errori e sette avvisi su righe preesistenti (tre di Fast Refresh in GlobalDiceDisplay, un parametro inutilizzato in errataSystem e tre any in pf2e-loader).
- Controlli statici di `check-delegato-lib` per residui, aspetto e sezioni di consegna superati. Nessun file CSS, dato Foundry o file di certificazione nel diff.
- test:guardie: selezione delle guardie sui testi, parità, import e avvio, 443 prove verdi su 37 file in 134 s. Lo script completo con audit non è stato eseguito. Ho eseguito separatamente i controlli pertinenti di `check:delegato` perché lo script imposta tre fork e non disabilita la cache.

## Da ricontrollare nel browser
Q16-druido-forme-ordini-L12 → al 10° Arma Verdeggiante, al 12° Arma Incontaminata → Druido → Talenti, verificare Arma Incontaminata prima della ricarica. Nel dettaglio EN «1d6 persistent bleed damage».

QLV-18-ladro-magical-trickster-L3 al 4° → Azioni e Stampa, assenti Colpo Debilitante, Colpo Magistrale e Stratagemma Ispirato.
A 1440 e 375, Q19b-investigatore-L9 → posto di classe del 4° → Tutti → cercare Lancio Esoterico di Incantesimi. Deve comparire.

Su entrambe le larghezze (1440 e 375 px), in IT e EN, ripetere anche questi percorsi.

- Bardo → Libro → Aggiungi. Misurare la riga della pergamena (almeno 44 px), controllare fuoco, Freccia giù, Tab, Invio, Spazio e due Esc. Nel repertorio lanciare l'incantesimo della musa e controllare il contatore.
- Pacchetto → editor di talenti, background, incantesimi, stirpi, classi, materiali e compagni. Con la stessa voce aperta in due schede, salvare la seconda. Nella prima il motivo del blocco deve restare leggibile accanto a Salva senza scorrere. Nei compagni controllare il margine destro con il modulo valido.
- Background → Robustezza, refuso e Accolito. Controllare avviso, PF e una sola riga attiva in stampa, anche dopo la riapertura in inglese.
- Abilità → Medicina e Sapienza (A $& {B}). Aprire Ricordare Conoscenze e controllare il nome. In Inganno → Mentire leggere i due esiti.
- Ladro → danni di Combustione con il modificatore di Attacco Furtivo, controllare il suffisso in italiano.
- Difesa → Equipaggia scudo, scegliere la seconda copia con PF diversi. Armi → Colpo con rune e bomba senza danni, confrontare carta, titolo e suggerimenti.
- Elenco con una sola scheda, poi lignaggio Sangue di Drago. Verificare singolare e minuscole.
- Bestiario del GM con bozza aperta in due schede, aggiornare il nome nell'altra e controllare la conferma prima di annullare.
- Piano → Dedizione del Duellante Aldori, lasciare aperta la scelta e verificare la console.

## Checklist

1. **Test rosso prima del fix**. Sì per le riproduzioni, con le eccezioni e le controprove indicate sopra.
2. **Stringhe in entrambe le lingue**. Sì, chiavi allineate e casi DOM IT ed EN.
3. **Nomi inglesi nell'interfaccia italiana**. Sì, verificati il suffisso e il tratto segnalati.
4. **Slug e ID**. Sì per i rilevatori di talenti interessati, comprese le voci con apostrofo.
5. **Livello**. Sì, piano 1–20 e saliscendi della Canaglia.
6. **Righe inerti nel pannello situazionale**. Non applicabile, nessuna aggiunta.
7. **Dati calcolati nell'inventario**. Sì, il titolo delle rune è calcolato in lettura.
8. **Desktop e mobile**. Parziale, componenti comuni e prove DOM. Restano le misure alle due larghezze.
9. **Doppia applicazione**. Sì, ricalcolo ripetuto e conteggio in stampa, azioni presenti una volta.
10. **Corrispondenza del report**. Sì, verificati diff e nomi dei test.
11. **Regola dal manuale**. Sì per le regole discusse, citazioni brevi e rimandi sopra. Il sanguinamento è una correzione del testo.
12. **Giro di critica**. Sì, riapertura EN, seconda classe, privilegi avanzati e forme dello Sciame.
13. **Estensioni**. Sì, tabella delle concessioni testuali e verifica delle progressioni.
14. **Test di tutta l'area**. Parziale, file e lettori pertinenti. Suite completa riservata alla CI.
15. **Lettori dello stesso dato**. Sì per i percorsi indicati nella verifica incrociata.
16. **Collisioni e doppioni**. Sì, copie dello scudo, ricalcolo, cambio in altra scheda e singola riga di stampa.

## Non verificato

Nessun browser, misura grafica o prova sul sito pubblicato. Nessun CSS toccato. Nessun giro del banco, build, audit, suite completa o tsc -b. La verifica delle altre classi copre il catalogo delle azioni di classe, le progressioni e una selezione di scelte positive e negative. Non costituisce una certificazione di ogni combinazione di talenti, archetipi e varianti.

## Decisioni richieste

Nessuna. Il brief esclude modifiche al banco e operazioni di pubblicazione.
