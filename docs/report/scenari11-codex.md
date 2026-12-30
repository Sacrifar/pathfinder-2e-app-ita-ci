# Undici errori dei nuovi scenari

## Esito

Completati gli undici punti e «fulcro telecinetico» sul ramo `claude/codex-scenari`, senza commit. Registro B1763–B1774. Tutti i casi della tabella «Dove il giro in CI sarà rosso» sono verdi. Nessun valore numerico dell’oracolo cambiato. Due precisazioni nelle note e rimozione delle eccezioni ai difetti corretti.

## File e comportamento

- **11 · B1763**. Player Core pp. 271–274. «Leather Armor» ha `strength: 0` e `checkPenalty: -1`. Il confronto è inclusivo. Se manca la soglia conserviamo il comportamento precedente. `pf2e-loader`, `customGear`, `CustomGearModal` e i tipi mantengono il vuoto distinto da +0 anche nei pacchetti. `armorPenalties`, `armorAlterations` e `inventorArmor` non creano soglie assenti. Lo sconto alla Velocità dell'armatura vale 1,5 m. Lo scudo in mano mantiene tutta la penalità. Controllati anche Leaf Weave, Leather Lamellar, Rattan Armor, i materiali e gli override. Nessuna migrazione. Uno zero già memorizzato è una soglia esplicita, anche se in passato l'editor lo proponeva come default.
- Altri lettori controllati per 11 — `ArmorOptionsModal`, `DefensePanel`, `EquipmentBrowser`, `sheetStats`, `recalcMovementSenses`, `customGearLoaded`, `getHeldShieldSpeedPenalty`.

- **1 · B1764**. In `errataSystem.ts` completo le alternative delle sole regole MartialProficiency e CriticalSpecialization interessate. Conservati categoria, livello e tratto. Rilette le 58 schede di talento con atomi `item:base:` e le due descrizioni degli archi. Il Player Core pp. 282–283 estende alle varianti composite le capacità riservate al corrispondente arco ordinario salvo eccezioni. Il JSON del composito dice «it also applies to composite shortbows unless otherwise stated». Ogni riga sotto è verificata con nome del talento in `grantedCritSpec.test.ts` › attacco e specializzazione sulle armi nominate, sul Colpo ai livelli 4 e 5, slug e ID.
  - Elven Weapon Familiarity, `composite-longbow` e `composite-shortbow`, «Longbows, Composite Longbows, Rapiers, Shortbows, and Composite Shortbows». PC r. 4131. Competenza e critico.
  - Centaur Weapon Familiarity, entrambi, «lance, longbow, longspear, shortbow, and spear» (Howl of the Wild r. 2015). Competenza e critico.
  - Warrior Fadrim, entrambi, «longbows, composite longbows, rapiers, shortbows, composite shortbows». Feybound r. 9336. Competenza.
  - Monastic Archer Stance, entrambi, «you become trained in the longbow, shortbow, and any simple and martial bows with the monk trait» (PC2 r. 7354). Competenza.
  - Conrasu Weapon Understanding, `composite-shortbow`, «critically hit using a Composite Shortbow». Mwangi Expanse r. 7139. Critico.
  - Wayang Weapon Familiarity, `kris`, «Fighting Fan, Kris, Longspear». Tian Xia Character Guide r. 5251. Competenza e critico.
  - Tengu Weapon Familiarity, `khakkhara`, «katana, khakkara, temple sword, and wakizashi». PC2 r. 2211. Corretto l’atomo con la grafia del catalogo, mantenuta anche la correzione di `wakizashi`. Competenza e critico.
- **7 · B1765**. Il Piano usava il testo inglese anche quando il titolo era italiano. `ancestryFeatureDescriptionsIt.ts` copre le 55 descrizioni del loader, comprese le 50 associate al Piano. `data/index.ts` espone `descriptionIt` anche per le capacità personali. `levelSections.ts` sceglie la lingua per Piano e dettaglio. `printLevels` e `printLayoutPages` stampano i titoli localizzati, senza corpo descrittivo. Verificati anche i richiami e le tabelle.
- **6 · B1766**. «deals the type of damage you chose instead of acid damage» (Lost Omens Character Guide r. 1791). `withElementalWrath` tratta già tratti e danno del trucchetto, inclusi potenziamento e persistente. `situationalEffects.ts` esclude la seconda riga da Difesa e risolve i riferimenti di DamageAlteration prima di mostrarli.
- **3 · B1767**. «You must have low-light vision before you can gain darkvision with this feat» (Ancestry Guide r. 5447). `featChoiceOptions` e `featPlanChoices` controllano la scheda senza la copia in questione al livello della scelta. `recalcMovementSenses` distingue le copie e verifica il senso permanente prima dell’avanzamento. La vecchia scelta resta salvata e torna efficace quando rispetta il requisito. Una copia futura non sana retroattivamente una scelta precedente.
- **4 · B1768**. «When you roll a success on a Fortitude save affected by this bonus» (PC r. 4683). In `errataSystem` restringo il cambio del grado a Tempra. Il +2 di circostanza sui TS mantiene il predicato di ingestione.
- **5 · B1769**. «twice the sum of your wounded and doomed conditions» (Ancestry Guide r. 3496). Il +2 per punto in mischia, massimo +8, legge i valori reali. `situationalEffects` non genera spunte dagli atomi numerici di AdjustModifier. Restano le spunte operative e il limite al cumulo.
- **9 · B1770**. `grantedFlagLabel` risolve i riferimenti equipment-srd tramite `resolveGrantedEquipment` anche per ID, poi usa il catalogo. `FeatBrowser` usa il titolo «Oggetti concessi» / «Granted Equipment» per gli elenchi di solo equipaggiamento (`i18n/it.ts` e `en.ts`). I 12 riferimenti fissi trovati nei JSON dei talenti sono Pilgrim's Token → Segno del Pellegrino, Tough Skin → Pelle Dura, Clan Pistol → Pistola del Clan, Reinforced Chassis → Telaio Rinforzato, Orc Warmask → Maschera da Guerra Orchesca, Lucky Keepsake → Ricordino Fortunato, Tengu Feather Fan → Ventaglio di Piume Tengu, Contract Blade → Lama del Contratto, Signifer's Mask → Maschera del Signifero, Razmiri Mask → Maschera di Razmiri, Spectral Dagger → Pugnale Spettrale, Storied Skin → Pelle Istoriata.
- **10 · B1771**. I 27 rimandi a creature senza etichetta negli incantesimi passavano dal nome grezzo. Ora `pf2eAnnotationParser` e `pf2e-loader.stripHtml` usano `creatureNameIt`. Vince l’etichetta esplicita, l’inglese rimane invariato. In `spells.it.json` accordati gli articoli di Ombra e Ombra Superiore. Il ventottesimo Actor è un pericolo e ora ha l’etichetta «Runa del Chiavistello Elettrico».
- **8 · B1772**. In `backgrounds.it.json` «her magical bow Wintershot» diventa «il suo arco magico Colpo d'Inverno», come in catalogo.
- **2 · B1773**. «You get one … of your clan for free» (PC p. 43), «This replaces your clan dagger» (Guns & Gears Remastered r. 13974). La concessione è annidata nel privilegio. Solo il cambio esplicito in Nano in `characterSelections` chiama `grantClanDagger`. `grantedItems` usa il registro e l’ID di istanza esistenti. Se hai già il pugnale non ne aggiunge un altro. Con Clan Pistol la stessa copia rimane inattiva per il ritorno di livello. La vendita della pistola non riattiva il pugnale mentre il talento è attivo. Uscendo da Nano, si rimuove solo la copia intatta, le copie modificate perdono il vincolo e restano al giocatore. La vendita del pugnale resta registrata anche dopo un cambio di stirpe. Nessuna migrazione o aggiunta alle vecchie schede.
- **B1774**. Un solo «focus telecinetico» nei dati italiani, in `spells.it.json`. Sostituito con «fulcro telecinetico» come richiesto.

Altri lettori controllati: regole attive, rango dell’arma e riga del Colpo, specializzazione critica, concessioni di inventario e loro etichette, preparazione dei salvataggi, difese e modificatori situazionali, scheda dei sensi, scelte del Piano e dettaglio laterale, stampa, descrizioni semplici e ricche, browser di talenti e attrezzatura. Aggiornata la mappa.

### Titoli delle descrizioni tradotte

Ripresi i nomi già usati dalla scheda. Le descrizioni sono nuove.

- Innate Venom → Veleno Innato
- Prehensile Tail → Coda Prensile
- Sunlight → Luce del Sole
- Revulsion → Repulsione
- Basic Undead Benefits → Benefici Base dei Non Morti
- Advanced Undead Benefits → Benefici Avanzati dei Non Morti
- Natural Climber → Scalatore Naturale
- Change Shape → Cambiare Forma
- Glowing Horn → Corno Luminoso
- Sharp Beak → Becco Aguzzo
- Empathic Sense → Senso Empatico
- Magiphage → Magiofago
- Wings → Ali
- Constructed Body → Corpo Costruito
- Flammable → Infiammabile
- Automaton Core → Nucleo dell'Automa
- Constructed (Poppet) → Costruito (Bambola)
- Robust → Robusto
- Mount → Cavalcatura
- Draconic Exemplar → Esemplare Draconico
- Draconic Benefactor → Benefattore Draconico
- Bite → Morso
- Horns (Minotaur) → Corna (Minotauro)
- Unusual Anatomy → Anatomia Insolita
- Swim → Nuotare
- Hydration → Idratazione
- Claws → Artigli
- Aquatic Adaptation → Adattamento Acquatico
- Iivlar Weaving → Tessitura Iivlar
- Land on Your Feet → Atterrare in Piedi
- Plant Nourishment → Nutrimento Vegetale
- Fangs (Nagaji) → Zanne (Nagaji)
- Hydration (Merfolk) → Idratazione (Marinide)
- Aquatic Grace → Grazia Acquatica
- Emotionally Unaware → Ignaro delle Emozioni
- Constructed → Costruito
- Fangs → Zanne
- Animal Attack → Attacco Animale
- Awakened Form → Forma Risvegliata
- Awakened Mind → Mente Risvegliata
- Magical Strikes → Colpi Magici
- Clan Dagger → Pugnale del Clan
- Greater Darkvision → Scurovisione Superiore
- Blunt Snout → Muso Tozzo
- Wanderer's Soul → Anima Errante
- Cryptomnesia → Criptomnesia
- Sunlight Healing → Guarigione alla Luce del Sole
- Photosynthesis → Fotosintesi
- Wings (Dragonet) → Ali (Draghetto)
- Big Sharp Teeth → Grossi Denti Aguzzi
- Horns (Sarangay) → Corna (Sarangay)
- Head Gem → Gemma della Fronte
- Sharp Teeth → Denti Aguzzi
- Eyes in Back → Occhi Dietro la Testa
- Keen Eyes → Occhi Acuti

## Valori attesi ricontrollati

Ho confrontato le 70 voci di `src/certificazione/oracolo/origine.ts` con le descrizioni integrali dei JSON e, per i valori non scritti nel testo, con i campi e le regole. PC indica `PF 2e - Player Core 1.txt`. I numeri di riga rimandano agli estratti dei manuali locali. Nella tabella, le Velocità e le gittate sono in piedi.

| PG e origine | Verifica e fonti |
|---|---|
| rogue-38 · Leshy, Aiuvarin, Animal Whisperer | 8 PF, 25, Piccola, visione crepuscolare già presente. Aiuvarin non la trasforma in scurovisione. Train Animal. PC rr. 5560–5607, 6748, 6884, 6930. |
| rogue-39 · Dwarf, Strong-Blooded, Acolyte | 10 PF, 20, Media, scurovisione. Pugnale fino alla pistola. Resistenza al veleno metà livello arrotondata per difetto, minimo 1. Student of the Canon. PC rr. 3713–3769, 6903–6914. |
| rogue-40 · Orc, Battle-Ready, Artisan | 10 PF, 25, Media, scurovisione. Intimidating Glare e Specialty Crafting. PC rr. 5863–5901, 6886–6896. |
| rogue-41 · Tanuki, Beastkin, Curse-Marked | 10 PF, 25, Piccola, vista normale, Cambiare Forma. Il +2 riguarda il caso senza maledizione. Con maledizione non di classe passa a −2. Tian Xia Character Guide rr. 4600–4653, Ancestry Guide pp. 78–80, [Bastion of Blasphemies, guida p. 10](https://downloads.paizo.com/BastionOfBlasphemies_PlayersGuide.pdf#page=10). |
| bard-21 · Goblin, Irongut, Martial Disciple | 6 PF, 25, Piccola, scurovisione. +2 e grado su Tempra come al punto 4. Cat Fall con Acrobazia, Quick Jump con Atletica. PC rr. 4640–4686, 7154. |
| bard-22 · Elf, Seer, Acrobat | 6 PF, 30, Media, visione crepuscolare. Detect Magic arcano a volontà, +1 alle due azioni relative alla magia. Steady Balance. PC rr. 4023–4071, 6917–6927. |
| bard-23 · Gnome, Sensate, Artist | 8 PF, 25, Piccola, visione crepuscolare. Fiuto impreciso 30 e +2 per localizzare entro portata. Specialty Crafting. PC rr. 4332–4384, 6899–6907. |
| bard-24 · Awakened Animal, Swimming Animal, Student of Archery | Media dà 8 PF, vista normale, attacco animale al posto del pugno. Nuotare 30 se acquatico, altrimenti 20 con Velocità a terra 20 se si muove a terra. Il 15 nell’oracolo è un incremento ai 5 del dato base. Terrain Stalker e familiarità con l’arma scelta, critico dal 5°. Howl of the Wild rr. 1374–1388, 1470–1491, 1691–1702 e [Spore War, guida pp. 14–15](https://downloads.paizo.com/SporeWar_PlayersGuide.pdf#page=15). |

### Talenti e privilegi

| Gruppo | Riscontro con le voci provate |
|---|---|
| Leshy | Seedpod 1d4 contundente a distanza, Grasping Reach azione di cambio impugnatura, Thorned Seedpod 1d4 perforante persistente sul critico. Anchoring Roots dà Steady Balance e Anchor. Steady Balance migliora il successo in Equilibrio. Solar Rejuvenation richiede 10 minuti di riposo con ambiente adatto. PC rr. 5642–5678, 5707, 5758–5778, 20279. |
| Nano | Rock Runner su terra o pietra. Sheltering Slab limita il fiancheggiamento. Clan Pistol sostituisce il pugnale e conferisce +1 nelle interazioni previste. Mountain’s Stoutness aumenta i PF del livello e porta la base della CD a 9, a 6 con Robustezza. Blast Resistance dà 3 a fuoco e sonoro. Heroes’ Call dà Heroism occulto di 3° una volta al giorno. PC rr. 3840, 3888–3900, Guns & Gears Remastered rr. 13953–13984, 13998, Lost Omens Character Guide rr. 1436–1444 e [Sheltering Slab, APG](https://pf2e.fyi/feat/sheltering-slab). |
| Orco | Iron Fists sostituisce non letale con spingere. Orc Ferocity è una reazione, Bloody Blows aggiunge 1d4 di sanguinamento persistente su critico senz’armi letale. Scar-Thick Skin porta le CD a 10/5. Lifeblood’s Call come sopra. Athletic Might su Scalare e Nuotare. Intimidating Glare modifica Demoralizzare e non dà un bonus numerico permanente. PC rr. 5960–6004, 6027–6037, 19811, Ancestry Guide r. 3496. |
| Ferino | Animal Senses come al punto 3. Animalistic Resistance +2 contro malattie e veleni. Animal Magic dà Animal Messenger, Calm (solo animali) e Speak with Animals primevi di 2°, una volta al giorno ciascuno. Dire Form applica Enlarge nella forma ibrida. Animal Swiftness +5, oppure +10 senza altro tipo di movimento disponibile. Ancestry Guide rr. 5447, 5486, 5510–5519, 5537, 5581. Calm Emotions nel manuale precedente al Remaster corrisponde a Calm. |
| Goblin | Goblin Weapon Familiarity per tratto con critico dal 5°. Burn It! dà almeno +1 e un quarto del livello dell’oggetto alchemico. Cave Climber 10. Twitchy +1 contro pericoli e all’iniziativa, +4 totale nel caso speciale, quindi incremento di 3. City Scavenger +2 con Irongut. PC rr. 4719–4747, 4843 e [Advanced Player’s Guide, Twitchy](https://pf2e.fyi/feat/twitchy). |
| Elfo | Elemental Wrath e Elven Weapon Familiarity come sopra. Martial Experience dà il livello alle armi non addestrate, addestramento dall’11°. Elven Instincts +2 a Percezione per l’iniziativa. Demonbane Warrior usa il numero di dadi dell’arma o dell’attacco senz’armi. Ageless Patience +2 a prove di abilità e Percezione impiegando il doppio del tempo. PC rr. 4116–4165, Lost Omens Character Guide rr. 1791, 1863, Mwangi Expanse r. 3691. |
| Gnomo | Animal Elocutionist +1 per Impressionare animali. Project Persona e Life Leap sono azioni. Vivacious Conduit cura dopo 10 minuti di riposo. Fey Fellowship +2 a Percezione e TS contro i fatati. PC rr. 4430–4448, 4466, 4520, 4544. |
| Animale risvegliato | Learn by Watching addestra e migliora Seguire l’Esperto. Wild Stride permette due movimenti, Awakened Stride li porta a tre. Awakened Magic dà un trucchetto primevo a volontà. Natural Senses prevede ecolocalizzazione precisa 10, fiuto o percezione tellurica imprecisi 30 e i due sensi visivi. Sharpened Senses permette Cercare. Howl of the Wild rr. 1520, 1558, 1574, 1663, 1723, 1733. |

### Altri valori e limiti del confronto

- PC pp. 433 e 442, rr. 25326–25342, 33319 e 33912. La scurovisione copre la luce fioca. Goffo 1 da Ingrandire impone −1 di status alle prove e CD basate su Destrezza, incluse CA e Riflessi. Ingrandire dà +2 di status ai danni da Colpo in mischia. Confermati i JSON Clumsy ed Enlarge.
- GM Core rr. 12735, 12830–12857 e 14061–14065, PC rr. 30779 e 31221. Confermate le descrizioni di Weapon Potency e Armor Potency +1/+2, Striking e Greater Striking (2 e 3 dadi totali) e Resilient +1 ai TS. Tra bonus dello stesso tipo prevale il maggiore.
- GM Core rr. 16704–16718. Il bastone riparte dalle cariche dello slot più alto. **Solo un preparato** può aggiungere il rango di uno slot preparando il bastone. Il Bardo spontaneo usa invece una carica e uno slot per il lancio. `sequenzeOggetti.ts` lo fa già. Librarian Staff ha Read Aura, Share Lore e Timely Tutor ai ranghi attesi. La frase sui bastoni del report di partenza andava circoscritta.
- GM Core rr. 15580 e 17076–17084. La pergamena viene distrutta al lancio. Il JSON Scroll of 1st-rank Spell non esplicita da solo il consumo. Magic Wand (1st-Rank Spell) ha un uso al giorno più sovraccarico. Dopo il secondo lancio, prova semplice CD 10, rotta se riesce, distrutta altrimenti.
- Nessun valore numerico cambiato. Corrette in `oracolo/origine.ts` due note `soloTesto`. Heroes’ Call include esattamente metà PF («half or fewer Hit Points») e dà il doppio del livello. Sheltering Slab richiede terra e parete verticale alta almeno quanto il PG e protegge dal solo fiancheggiamento («as a result of being flanked»). In `strati/origine.cert.test.ts` eliminati i tre errori noti e l’esenzione di Animal Senses. La vecchia attesa «sensi» di rogue-41 era rossa sul confronto corretto. Ora si richiede zero scarti e si verifica che togliere la fonte venga rilevato.
- Le voci dell’oracolo misurano le situazioni del copione. Non coprono ogni effetto dei talenti, ad esempio gli stadi del veleno, il grado di Blast Resistance, gli altri movimenti in forma ibrida o tutte le armi alternative. I .txt di Advanced Player’s Guide e delle due guide alle avventure non erano presenti. Per quei quattro casi ho affiancato le fonti collegate alle descrizioni JSON. Non ho trovato una discordanza numerica tra testo del manuale e descrizione JSON da sciogliere con Archives of Nethys. Le ricerche su quel sito non hanno restituito le quattro schede mancanti.

## Test visti rossi prima del fix

- 11 — `armorPenalties.test.ts` › Leather Armor richiede +0 anche con Forza 8, solo una soglia scritta limita lo sconto di Velocità. `customGear.test.ts` › armature personali e importate distinguono soglia assente e +0. La prova conservativa degli scudi era già verde.

- 1 — `grantedCritSpec.test.ts` › attacco e specializzazione sulle armi nominate, sette casi rossi.
- 7 — `ancestryFeaturesIt.test.ts` › tutte le descrizioni delle stirpi hanno un testo italiano, Piano e dettaglio mostrano il testo nella lingua scelta e la stampa ne riporta il titolo.
- 6 — `r3K16.test.ts` › l’elemento scelto si applica al trucchetto senza conferme in Difesa.
- 3 — `animalSenses.test.ts` › senza visione crepuscolare il Piano non offre né accetta scurovisione, risposta salvata inattiva, copia precedente e sostituzione. Aggiunta poi anche la prova della copia futura e la riapertura con `prepareStoredCharacter`.
- 4 e 5 — `adjustModifierRules.test.ts` › Irongut Goblin migliora il successo solo su Tempra, nessuna spunta per i valori delle condizioni già letti dalla scheda. Nella prima prova ho corretto l’atteso del selettore del +2 in `all-saves` prima di verificare il rosso del grado.
- 9 — `FeatPrereqLine.dom.test.tsx` › Pistola del Clan concede un oggetto, e `grantedFlagLabel.test.ts` › ogni oggetto fisso concesso usa il nome del catalogo.
- 10, 8 e B1774 — `pf2eAnnotationParser.test.ts` › ogni Actor senza etichetta, Student of Archery e Trasporto Telecinetico. La scansione iniziale si fermava al primo Actor, il pericolo. Verificati poi tutti i collegamenti a creature nelle due lingue.
- 2 — `grantedItems.test.ts` › pugnale del clan alla scelta del Nano, quattro prove rosse. Al secondo giro restava rosso il cambio di stirpe dopo l’importazione, che inizializza a undefined i campi delle rune e delle personalizzazioni. Ora solo i valori presenti rendono modificata la copia.

## Comandi eseguiti

- Generazione dati invariata. Test mirati armature, editor, oggetti personali, Inventore e gonna corazzata, 163 verdi.
- Vitest con massimo due fork. Nei gruppi mirati 29 prove sui critici, 23 sui privilegi e sulla stampa, 19 su Elemental Wrath e l’area vicina, 46 su regole attive, scelte di senso e modificatori. Le prove sono parzialmente sovrapposte ai gruppi successivi.
- Ricerca dei file pertinenti per nome e slug, poi `vitest run … Scan.test.ts` con 79 file, incluse 18 scansioni ordinarie. 1.968 verdi su 1.969 nel primo giro. Unico rosso la vecchia attesa +0 di `armorFormEffects.test.ts` descritta nella checklist. Le due scansioni con configurazione isolata sono in test:guardie.
- Banco con `vitest.cert.config.ts`, `CERT_PARTI=65`, una parte alla volta, un solo fork. In `numeri` prova «misura tutti i livelli» comprese le situazioni, verdi rogue-39, rogue-41, bard-21, bard-22 e rogue-40. Un avvio di rogue-40 durante la modifica della funzione di concessione non vedeva ancora l’esportazione. Il rilancio a modifica completata è verde. In `oggetti` bard-23 verde, 32 prove. In `origine` quattro prove di rimozione eseguite singolarmente e verdi per rogue-39, rogue-41, bard-21, bard-22.
- `comandi.cert.test.ts` › «apre e richiude i comandi», livelli 1–20 in due ordini. 61.156 comandi in 640 viste, 0 rossi. rogue-38 (6628), rogue-39 (6764), bard-21 (8592), bard-22 (7964), bard-24 (7768), bard-06 (8500), bard-14 (7756), bard-20 (7184).
- Rilancio ordinario finale con i casi di andata e ritorno del pacchetto e dei livelli, le quattro armature con soglia +0, le forme e i tiri tattici. 2.034 prove verdi in 83 file (192,78 s).
- `vitest run --config vitest.audit.config.ts` con i soli file `testoIt`, `testoItEn`, `equipment`, `ancestry`, `backgroundHeritage`, `backgroundHeritageParte2`, `ruleFields`, `ruleCoverage`, `loader.fidelity`, `situational`, `suboptions`, `textchoices`, `featSlugUnknown`, `featSlugOnly`, `featSlugConstants` in modalità ordinaria. 109 prove verdi e 4 escluse dalla modalità scelta. Il primo giro ha dato 14 file verdi e un EPERM prima delle asserzioni di `testoItEn`. Per il rilancio ho reso temporaneamente configurabile solo il percorso del risultato con `AUDIT_OUT` nello scratchpad. 7 verdi, una esclusa, modifica del percorso annullata e diff verificato vuoto.

- test:guardie: verde in 499 s con `npm.cmd run test:guardie -- --skip-audit`. 105 file principali (6.307 prove verdi, 33 escluse) e 3 isolati (15 verdi), compresi `gameDataModuleScan` e `monsterRowsItScan`. Con le 18 scansioni ordinarie risultano provati tutti i 20 file `*Scan.test.ts`. Il primo giro, 607 s, aveva le stesse prove verdi ma è uscito in errore per EPERM durante la scrittura di results.json in node_modules. La sandbox ha negato anche Get-CimInstance, quindi prima di partire ho controllato i processi con Get-Process. Era presente solo un Node inattivo dall’inizio della giornata.
- `npm.cmd run check:delegato -- --base HEAD --allow "<elenco esplicito>"` senza `--audit` e senza `--cert`. 0 errori di tipi e lint, nessun avviso nuovo (6 preesistenti), fixture QA e 56 file vicini verdi. L’avviso riguarda `src/certificazione/strati/origine.cert.test.ts`, eseguito separatamente nei quattro casi citati. Riga finale integrale

```text
ESITO: VERDE, NON lanciate: 1 del banco
```

Per evitare le scritture bloccate dalla sandbox, durante il controllo di chiusura ho disattivato la cache nelle due configurazioni Vitest e messo il file incrementale TypeScript nello scratchpad. L’elenco di controllo comprendeva i 47 file consegnati e queste tre configurazioni temporanee. Al termine ho ripristinato le configurazioni (per il formato senza newline finale di `tsconfig.json` ho usato la scrittura diretta del contenuto originale tramite API di file, senza shell), verificato che non compaiano in `git status` ed eliminato gli output temporanei e la cache generati per questo incarico. Le cache preesistenti in node_modules non sono state eliminate. `git diff --check` pulito.

## Checklist

1. **Test rosso prima del fix** — sì, vedasi i casi elencati sopra. Le prove conservative già verdi sono indicate a parte.
2. **Stringhe nelle due lingue** — sì, titolo degli oggetti in entrambi i dizionari. Per i contenuti restano i testi inglesi dei dati.
3. **Inglese visibile** — controllati i nomi degli oggetti, i collegamenti negli incantesimi e le descrizioni del Piano. Mantenuti i nomi propri secondo il dizionario delle creature.
4. **Slug e ID** — sì, verifica delle armi e di Animal Senses nelle due forme, Clan Pistol con ID e dopo normalizzazione. Gli oggetti vengono risolti per nome o ID.
5. **Livello** — sì, provati abbassamento e risalita. Nessuna rimozione di risposte o talenti al cambio di livello.
6. **Righe inerti** — tolte quelle di Elemental Wrath e delle condizioni numeriche. Restano le opzioni che modificano i tiri.
7. **Dati calcolati salvati** — nessun campo nuovo. Il pugnale usa lo stesso registro persistente delle altre concessioni.
8. **Desktop e mobile** — stesso dato per entrambi, comandi del banco sulle due viste. Nessuna ispezione grafica.
9. **Doppia applicazione** — ricalcolo, importazione, vendita, presenza di copia manuale e cambio della fonte. Il pugnale si sospende quando vale la pistola.
10. **Riscontro del report** — esiti dalle prove e conteggi dai file del ramo.
11. **Manuali** — estremi e clausole nelle sezioni precedenti. Quattro voci senza manuale locale hanno una seconda fonte esterna.
12. **Giro di critica** — l’importazione di un’arma senza rune introduce campi vuoti. Corretto il riconoscimento della copia intatta. Una prova di forma da battaglia confondeva una soglia assente con +0. Ora richiede null, con valori espliciti +3/+4 sul pettorale e +4/+5 sull’armatura completa per Fortificazione. Allineati anche i valori senza armatura in `battleFormView` e `tacticRolls`.
13. **Estensioni** — sette talenti di armi elencati al punto 1. La scansione dei rimandi alle creature e quella degli oggetti concessi coprono il catalogo.
14. **Test dell’area** — ricercati per nome, slug e lettore, compresi casi di stampa, difese, inventario e finestre. Esiti in «Comandi eseguiti».
15. **Lettori** — seguiti fino al totale dell’abilità, al Colpo, al tiro opzionale, al trucchetto e al testo localizzato. Elenco in «File e comportamento».
16. **Collisioni e doppioni** — una copia manuale conserva l’identità. Una scelta di senso non convalida sé stessa. Le alternative aggiunte alle regole delle armi sono un insieme senza duplicati.

## Misure CSS

Nessun CSS toccato.

## Da ricontrollare nel browser

- A 1440 e 375 px, bard-23 al 4°, Difesa → armatura e catalogo. Con Forza 8 e armatura di cuoio si vede +0 e Acrobazia vale 8. Nell’editor personale salvare prima il campo vuoto, poi 0 e riaprire.
- A 1440 e 375 px, bard-24 al 1°, Piano → dettaglio di Attacco Animale, Forma Risvegliata e Mente Risvegliata. Leggere il testo, verificare la tabella e il cambio lingua. In stampa controllare i titoli. Nel background cercare Colpo d’Inverno.
- A 1440 e 375 px, rogue-39 dal 6° al 7°, Armi e dettaglio di Pistola del Clan. Verificare che il pugnale diventi inattivo, che la pistola compaia una volta e che l’etichetta sia «Oggetti concessi». Dopo una vendita e un ricaricamento non deve ricomparire l’arma venduta.
- A 1440 e 375 px, rogue-41 al 1°, Piano → Sensi Animali senza visione crepuscolare. Una vecchia risposta non disponibile resta salvata. Nel dettaglio di un nuovo talento manca l’opzione Scurovisione.
- A 1440 e 375 px, bard-21 al 7°, Dono del Crepuscolo e tiri ingeriti su Volontà e Tempra. Controllare «un’Ombra Superiore» e l’avanzamento del grado solo su Tempra. Su bard-14 aprire Trasporto Telecinetico e cercare «fulcro telecinetico».
- A 1440 e 375 px, bard-22 all’11°, Colpo con arco corto composito e Difesa. Controllare specializzazione e assenza di riferimenti tecnici. Su rogue-40 al 13° attivare Ferito 2, verificare +4 e nessuna riga per il valore.

## Non verificato

Come richiesto, nessun giro completo del banco, build o suite completa. Nessun browser, emulatore, sincronizzazione cloud o prova di stampa fisica. Il passaggio JSON è provato con la funzione di riapertura. Per le armature personali precedenti alla correzione non si può distinguere uno zero inserito volontariamente dallo zero che l’editor proponeva, se il file contiene già 0.

## Decisioni richieste

Nessuna. Il termine «fulcro telecinetico» segue la decisione del coordinatore.

## Candidato strumento

Il testo delle armi può elencare più basi di quelle presenti nelle regole. Un confronto automatico fra i riferimenti alle armi nel testo e le alternative di competenza e specializzazione segnalerebbe le omissioni per una revisione manuale.

## Ritocco 1

Revisione del 29 dicembre 2026 su `b65e43dfd`, base di lavoro `a64c6ac6f`. Confermati i cinque bloccanti e i rilievi S1, S3, S4, S5 e S6. Nessun rilievo da respingere. Restano separati S2 (scelta della stessa stirpe su due dispositivi prima della sincronizzazione) e S7 (zero intenzionale o implicito nei vecchi salvataggi). Nessun intervento su questi due casi.

### Correzioni e fonti

- **B1775 · B1.** Player Core p. 43, rr. 3769–3773, «You get one clan dagger for free». Guns & Gears Remastered rr. 13953–13956 e 13974–13981, `clan-pistol`, «This replaces your clan dagger». Il pugnale resta visibile come inattivo. `GearPanel`, `inventoryData` e `weaponInventory` escludono la copia sospesa da conteggi, posizioni e impugnatura. `GearSellSection` e `sellItems` verificano l’istanza nel menu, nel preventivo e al saldo. Una vendita divisa ha un importo fisso, quindi `sessionSale` blocca l’intera operazione prima di inviare quote, anche al nuovo tentativo. Restano possibili la riattivazione e l’annullamento manuale dopo la verifica con i compagni. `gmSession` e `sessionGift` controllano anche invio e ricezione dei doni.
- **B1776 · B2.** Player Core 2 p. 112, r. 7354, `monastic-archer-stance`, «If you gain the expert strikes class feature» e «if you gain the master strikes class feature». `weaponFamiliarity` verifica i privilegi raggiunti. Il Mago ottiene Weapon Expertise (Player Core r. 15261). Ai livelli 10, 11, 13 e di nuovo 10 resta addestrato. Il Monaco è addestrato al 4°, esperto al 5° e maestro al 13°. Prova su arco corto, lungo e i due compositi, che seguono la base (Player Core rr. 21802 e 21857–21864). Ricerca in tutti i JSON dei talenti per «If you gain the … class feature». L’unico altro risultato è `monastic-weaponry`, che cita Colpi Esperti come esempio per il critico. Per la competenza dice «When your proficiency for unarmed attacks increases to expert or master» (PC2 rr. 7359–7362). Corretta la progressione che già seguiva il grado senz’armi.
- **B1777 · B3.** Treasure Vault Remastered p. 8, rr. 381–385. Il tratto `aquadynamic` esenta dalle penalità alle prove di Atletica e Acrobazia in acqua o liquidi simili. Il tratto viene dal JSON dell’armatura. `armorPenalties` lo espone e `investigatorVials` offre le spunte sul tiro con etichette EN e IT in `armorAttackLabels`. L’esenzione condivide il gruppo con quella per l’attacco. Nessuna spunta se la penalità effettiva è zero, su Iniziativa o su Furtività.
  - Rattan Armor (`rattan-armor`, War of Immortals rr. 6338 e 6353) con Forza 8 recupera 1. Atletica passa da −2 a −1, Acrobazia da −1 a 0.
  - Coral Armor (`coral-armor`, stesso tratto) recupera 2 con la stessa regola. La prova verifica anche il risultato a terra e un’armatura senza il tratto.
- **B1778 · B4 e S1, B1779 · B5.** Il cambiamento è contenuto in `grantedItems.ts`. Il registro esistente ricorda l’istanza anche quando la copia personalizzata diventa del giocatore. La concessione può riprenderla e sospenderla, senza toccare la copia acquistata. Rilevati nome, personalizzazione compreso il materiale, rune rispetto alla base, contenitore e fissaggi anche in senso inverso. Potency Crystal ha `usage: affixed-to-weapon` e richiede «an attack with the affixed weapon». Si conserva il riferimento anche sull’arma mai impugnata. Rimossa davvero la concessione della pistola con runa +1, la pistola resta del giocatore. Un oggetto intatto si ritira come prima. Nessun nuovo campo persistito.
- **B1780 · S3 e S4.** Moonlit Chain, GM Core r. 13325, «You can see in moonlight as though you had low-light vision». Animal Senses, Ancestry Guide p. 80, rr. 5450–5456, «You must have low-light vision before you can gain darkvision with this feat». `recalcMovementSenses` applica la visione data dalla cotta dopo il controllo del requisito e `featChoiceOptions` esclude la stessa fonte nel Piano. Nell’oracolo `origine` la prima copia del talento può soddisfare il requisito di quella successiva. Lo strato legge i talenti per livello su una copia ordinata. Provati i due ordini, senza autorizzare retroattivamente una scelta.
- **S5 e S6.** In `ancestryFeatureDescriptionsIt` allineati Empathic Sense («privo di intelletto»), Aquatic Adaptation («talento generico») e Wanderer’s Soul («incantatore principale») al glossario, rr. 548, 43 e 530. Book of the Dead, Repulsione p. 59 rr. 3872–3886, «within 10 feet» include esattamente 3 m. Benefici Base dei Non Morti p. 44 rr. 2783–2790, «automatically killed» e «dying value automatically increase» escludono i due automatismi e lasciano possibili i danni.

Altri lettori controllati: Volume e carico dei contenitori in `encumbrance`, investitura e regole attive in `grantedItemsActive`, posizioni delle armi, fissaggi in `spellheartAffix`, riapertura JSON, vendita locale e condivisa, privilegi in `buildSheetFacts`, competenza e critico, tiri opzionali e scelte del Piano.

### Test visti rossi prima del fix

- `grantedItems.test.ts` ha mostrato il pugnale vendibile per 100 mr anche dopo il cambio, il talismano orfano, la copia personale attiva al ritorno e la pistola con runa eliminata.
- `grantedCritSpec.test.ts` ha dato 4 invece di 2 al Mago su tutti e quattro gli archi all’11° e al 13°. `investigatorVials.test.ts` non trovava l’esenzione su Rattan e Coral.
- `animalSenses.test.ts` ha convalidato la scelta col chiaro di luna. `oracolo/origine.test.ts` ha previsto soltanto visione crepuscolare con le due copie in ordine valido sul Tanuki.
- `ancestryFeaturesIt.test.ts` ha rilevato le cinque differenze. Prima di correggere i testi ho ristretto il confronto per «volontariamente», che altrimenti trovava anche «involontariamente».
- Prove aggiuntive di integrazione e di controllo positivo dopo i primi rossi, fra cui il menu di vendita, le quote in sessione simulata, Umano, Elfo, Jolt Coil, maschera rinominata e materiale della pistola. Nel primo giro due vecchie prove sui sacchi hanno segnalato una regressione. Ho distinto la chiave breve del vecchio registro dal riferimento Foundry e mantenuto il comportamento dei contenitori rimossi e dei loro contenuti.

### Verifiche del banco

Un comando e un PG alla volta, un fork, `vitest.cert.config.ts`, `CERT_PARTI=65`. In `origine.cert` verdi entrambe le rimozioni delle fonti. In `numeri` verde «misura tutti i livelli» per rogue-39 (parte 38, N=5017 R=0 M=5) e rogue-41 (parte 40, N=5127 R=0 M=1). Restano gli avvisi di attesi mancanti del banco, fra cui Poison Weapon per entrambi e Prescient Planner, Prescient Consumable e i figli di Predictive Purchase per rogue-39. In `oggetti` verde «certifica armature e armi equipaggiate» per bard-23 (parte 63), 80 prove di armature e 80 di armi, zero errori. Le altre prove dei tre file sono state filtrate.

### Controlli di chiusura

- Vitest con `--no-cache` e un fork. 1.373 prove ordinarie verdi in 49 file distinti, di cui 321 in 22 file per regole, registro, inventario e oracolo, 151 in 10 file per pannelli, vendite e doni, 901 in 17 file individuati cercando i nomi e gli slug coinvolti.
- `npm run test:guardie -- --skip-audit` verde in 650 s. Prima corsa di 105 file con 6.307 prove verdi e 33 escluse, poi 3 file isolati con 15 prove verdi.
- `npm run check:delegato -- --base HEAD --allow "<elenco esplicito>"` senza `--audit` o `--cert`. Area, parità EN e IT, fixture QA e 17 file vicini verdi. Zero errori TypeScript e lint, due avvisi preesistenti. Il file segnalato è `strati/origine.cert.test.ts`, eseguito separatamente sui due PG richiesti. Riga finale integrale

```text
ESITO: VERDE, NON lanciate: 1 del banco
```

Per evitare di scrivere sulle cache preesistenti, ho disabilitato la cache di Vitest nei due config durante i controlli e indirizzato il file incrementale TypeScript allo scratchpad. L’elenco comprendeva i 30 file della consegna e le tre configurazioni temporanee. Ho ripristinato queste ultime, per `tsconfig.json` senza newline finale con scrittura diretta dei byte originali tramite API di file, senza shell. Verificati il ripristino, l’eliminazione della cache temporanea e `git diff --check`. Nessun commit.

### Checklist

1. **Rossi iniziali.** Sì per ciascun difetto, con le integrazioni successive indicate sopra.
2. **EN e IT.** Sì per le spunte e l’avviso di vendita. Parità delle chiavi verificata. I cinque testi corretti sono traduzioni di contenuti inglesi esistenti.
3. **Lessico.** Verificati i tre termini del glossario e la distanza in metri.
4. **Identificatori.** Prove esistenti su slug, ID Foundry e migrazione. Le copie di inventario sono individuate per istanza.
5. **Livello.** Sì, incluse le soglie del Monaco, il ritorno al livello inferiore e la sospensione delle armi.
6. **Spunte.** I modificatori facoltativi cambiano il risultato del tiro. Nessuna riga aggiunta al pannello situazionale.
7. **Dati salvati.** Rimangono le modifiche personali e il riferimento alla copia nel registro esistente. Nessun bonus derivato scritto nell’oggetto.
8. **Desktop e mobile.** Componenti condivisi e prove DOM. Verifica visiva ancora da fare.
9. **Doppia applicazione.** Provata l’esclusione reciproca fra attacco e acqua, anche quando si selezionano entrambe in sequenza.
10. **Riscontro.** Controllati i messaggi finali dei comandi e i file del diff, incluso il nuovo test dell’oracolo.
11. **Regole.** Fonti e casi limite indicati sopra. Per i manuali con colonne intercalate sono riportate le righe del testo locale.
12. **Giro di critica.** Controllati sacchi, vendita su scheda superata, vendita già preparata, seconda copia, ripristino dal JSON e senso valido dell’Elfo.
13. **Estensioni.** Riscontro sui due talenti monastici e prova con entrambe le armature elencate sopra. La conservazione si applica al percorso comune delle concessioni.
14. **Area.** Ricerca per nome e slug nelle prove ordinarie, poi guardie e controlli mirati del banco.
15. **Lettori.** Elenco sopra, dalla concessione al preventivo e al saldo, dalla regola alla riga del tiro e dalla fonte del senso al Piano.
16. **Collisioni.** Provate copie dello stesso oggetto, tentativi ripetuti e lettura della scheda aggiornata. S2 resta fuori da questo ritocco.

### Da ricontrollare nel browser

- A 1440 e 375 px, Nano con pugnale riposto, aprire Inventario e preparare una vendita prima di scegliere Pistola del Clan. Verificare che il pugnale diventi inattivo, esca dal menu e dai conteggi e non produca monete. Con vendita divisa già in sospeso controllare l’avviso e l’annullamento.
- A 1440 e 375 px, Forza 8 con Rattan o Coral. Aprire Atletica e Acrobazia, selezionare acqua dopo attacco e verificare una sola esenzione, anche cambiando lingua.
- A 1440 e 375 px, Piano di un Ferino Umano con la cotta investita. Attivare Chiaro di luna e verificare che la scelta salvata di scurovisione resti indisponibile. Controllare i cinque testi italiani nel dettaglio delle relative voci.

### Non verificato

Nessun browser reale, emulatore, Firebase reale o prova su due dispositivi. Nessun audit, giro completo del banco, suite completa, build o CI. Le verifiche di sessione usano un archivio e una rete simulati.

## Ritocco 2

La regola del 29 dicembre sostituisce quella del Ritocco 1 per B1778 e B1779. Una copia personalizzata rimane **concessa e sospesa** quando perde la fonte. La copia intatta si ritira, anche se impugnata o riposta. Una copia aggiunta dal giocatore rimane indipendente.

### Correzioni e fonti

- **N1 · B1781.** In `grantedItems.ts` la fine della concessione e la sospensione temporanea ora usano la stessa funzione. La copia modificata conserva `grantedBy`, chiave del registro e identificativo. Esce dallo slot. Se c’è un’altra copia attiva dello stesso oggetto, Difesa estrae quella dal contenitore. Il ritorno dell’armatura concessa non scalza una sostituta già indossata.
  - Pelle Coriacea (`tough-skin`), Impossible Lands rr. 2950–2955. L’oggetto specifica «Tough Skin ancestry feat only» e il talento «You can etch armor runes onto your hide». Senza il talento cessano il bonus dell’armatura e il limite di Destrezza.
  - Telaio Rinforzato (`reinforced-chassis`), Guns & Gears Remastered rr. 2744–2751. «You can etch armor runes onto your chassis». Il telaio e gli incrementi del bonus ai livelli 5 e 10 dipendono dal talento.
- **N2 · B1782.** Pistola del Clan (`clan-pistol`), Guns & Gears Remastered rr. 13974–13981 e Player Core p. 43. «You get one clan pistol of your clan for free» e «This replaces your clan dagger». Tolto il talento, riporre l’arma prima della rimozione non dà diritto a venderla. La posizione, l’impugnatura e l’uso come oggetto indossato non cambiano la proprietà. Restano protetti nome, materiale, rune, scelte e fissaggi anche quando il riferimento è sul talismano o sullo spellheart.
- **N3 · B1783.** Lo spadone richiede due mani («This immense two-handed sword», Player Core rr. 21398 e 21884), la pistola una (Guns & Gears Remastered r. 10568). La presa memorizzata sulla voce inattiva vale solo come richiesta di ripristino. La verifica delle mani avviene al ritorno della concessione, dopo il rilascio degli altri slot.
- **N4 · B1784.** GM Core rr. 17083–17084, «On a success, the wand is broken. On a failure, the wand is destroyed». La Magic Wand di 1° rango consente «once per day, plus overcharge». In `sequenzeOggetti.ts` e `sequenze.ts` il banco verifica al passo 6 e dopo la notte sia l’assenza del lancio sia lo stato della stessa copia nell’inventario, con il pulsante di ripristino abilitato. `WandConfig.tsx` espone l’identificativo già disponibile in un attributo del DOM. Nessun cambiamento grafico o alla regola del lancio. Prova registrata fra i difetti in `scripts/giro-banco/prove.json`.

Altri lettori controllati: inventario e contenitori, Volume, mani, Colpi, Difesa, investitura, vendita locale e divisa, doni, salvataggio e riapertura, pannello degli incantesimi e dettaglio della bacchetta.

### Test visti rossi prima del fix

- `grantedItems.test.ts`, Guerriero di 10° con runa +1. Togliendo prima il talento rimanevano CA 27 per il Kashrishi e 26 per l’Automa. Ora si torna a 22 in entrambi gli ordini di rimozione del talento e cambio di stirpe, subito e dopo il passaggio JSON. Al ritorno si riattiva la stessa armatura.
- Nello stesso file, due cicli di ritiro, vendita e nuova scelta della pistola riposta rendevano 250 mr ciascuno, da 15 a 20 mo. Ora il preventivo vale zero e rimangono 15 mo. Con la pistola modificata e lo spadone, prima comparivano entrambe le armi nei Colpi e il Volume era 2,1. Ora conta solo lo spadone, Volume 2, e la pistola torna senza impugnatura se le mani sono occupate.
- `defenseEquip.test.ts` sceglieva ancora `copy-a` in entrambi i casi. Nell’atteso della prova CI, `copy-b` rimane obbligatoria fuori dal baule e nello slot. Nome e runa di `copy-a` impongono di conservarla sospesa. La prova gemella con A intatta richiede che rimanga soltanto B. Aggiornate anche le aspettative del Ritocco 1 in `grantedItems.test.ts` che prevedevano la conversione in proprietà personale, superata dal nuovo brief.
- `sequenze.cert.test.ts` non rilevava alcuno scarto sostituendo un successo con un fallimento né eliminando la bacchetta al successo. Ciascun guasto ora richiede esattamente un successo intercettato e lo scarto specifico al passo 6. Nella verifica del caso integro il selettore `:enabled` in happy-dom non trovava il pulsante. Ora si leggono direttamente etichetta e proprietà `disabled`.

### Verifiche del Ritocco 2

- **Regressioni.** Verificati entrambi gli ordini di rimozione e cambio di stirpe per le due armature, riapertura JSON, due cicli di vendita, mani piene, ritorno della stessa istanza, fissaggio inverso, copia manuale e subentro dal baule. I cinque file mirati su concessioni, Difesa, scudi e contenitori hanno superato 96 prove.
- **Copertura.** Ricerca in `*.test.ts` e `*.test.tsx` per import, simboli, identificativi e nomi dei file. Inclusi i lettori di `grantedItems`, `defenseEquip`, `equippedDefense`, i moduli dell’inventario, copie, contenitori, mani, Volume, vendita locale e in sessione, doni di oggetti e monete, libreria del GM e interfaccia. Nei tre gruppi sono passati 133 file ordinari (6.092 prove superate e 33 escluse), 2 isolati (`gmItemLibraryCloud` e `gmSessionCoinGifts`, 25 prove superate) e 67 dell’interfaccia (1.455 prove superate nel rilancio completo dopo l’interruzione). Totale di 202 file e 7.572 prove verdi, senza sommare di nuovo i cinque file mirati.
- **Banco.** Un solo processo e un personaggio alla volta. Su `rogue-39` (parte 38 su 65, indice da zero) passano la rimozione di ogni fonte dell’origine e i numeri a tutti i livelli. Numeri N=5017, R=0, M=5. Situazioni N=10043, R=0, M=53. Gli attesi mancanti restano fuori dal giudizio.
- **Sequenze.** Su `bard-23` all’8° in italiano passano 24 scenari, 153 passi, 478 comandi, zero errori. Rimangono 12 voci non giudicate, sei sul Bastone del Bibliotecario e sei sulle abilità. Passano anche la prova sui consumi degli oggetti e i due guasti N4. Verificata la registrazione della nuova prova con tre controlli di `scripts/giro-banco/finale.test.mjs`.
- **Altri lettori del banco.** Verdi le sei prove in `volatili.cert.test.ts` e il contratto di `oggetti.cert.test.ts` su `bard-23` (parte 63 su 65, indice da zero), 80 armature e 80 armi senza errori.
- **Interfaccia.** Nessun CSS o testo utente modificato. Per la verifica manuale a 1440 e 375 px controllare la copia sospesa nell’inventario, il subentro della sostituta in Difesa, i menu di vendita e dono e il dettaglio della bacchetta dopo il riposo. I controlli locali dell’interfaccia usano happy-dom.
- **test:guardie: verde in 409 s** con `npm.cmd run test:guardie -- --skip-audit`. 105 file principali (6.307 prove verdi, 33 escluse) e 3 isolati (15 verdi). La sandbox ha negato `Get-CimInstance`. Prima del lancio, `Get-Process` mostrava solo il processo Node inattivo delle 02:56.
- **Chiusura.** `npm.cmd run check:delegato -- --base HEAD --allow "<elenco esplicito>"` senza `--audit` e senza `--cert`. Il primo giro ha rilevato TS2339 nella prova N3. Alcuni Colpi non hanno `instanceId`, quindi ora il test verifica l’esistenza della proprietà prima di leggere la chiave. Al rilancio, zero errori di tipi e lint, nessun avviso nuovo, fixture QA e i due file vicini verdi. L’unico file del banco indicato è `sequenze.cert.test.ts`, eseguito separatamente come descritto sopra. Riga finale integrale

```text
ESITO: VERDE, NON lanciate: 1 del banco
```

Per le prove mirate ho usato Vitest con cache disattivata, al massimo due fork e un comando alla volta. Per le guardie e la chiusura ho disattivato temporaneamente la cache nelle due configurazioni Vitest e per TypeScript ho indirizzato il file incrementale nello scratchpad. I tre file di configurazione sono inclusi nell’elenco del controllo d’area e ripristinati senza differenze. Cache temporanea eliminata. Restano dieci file modificati su `claude/codex-scenari`, base `717458e32`, senza commit.

### Checklist del Ritocco 2

1. **Test rossi, sì.** N1–N4 e la sostituzione nel baule sono descritti sopra con gli scarti osservati.
2. **Stringhe, non applicabile.** Il banco riusa le traduzioni dello stato e del pulsante di ripristino.
3. **Nomi inglesi, non applicabile.** L’identificativo della bacchetta è un attributo invisibile.
4. **Slug e ID, sì.** Inclusi i test di migrazione delle chiavi del registro e della fonte.
5. **Livello, sì.** Provata la discesa e risalita con identità e modifiche conservate.
6. **Pannello situazionale, non applicabile.** Nessuna nuova voce.
7. **Dati calcolati, sì.** Il ripristino legge le personalizzazioni conservate e ricalcola CA e mani disponibili.
8. **Desktop e mobile, parziale.** Logica condivisa e prove DOM, incluso `PhoneSheet`. Verifiche visive indicate sopra.
9. **Doppia applicazione, sì.** `syncGrantedItems` coordina il subentro con `replaceRemovedDefenseCopies`. Una sola copia nello slot e nessun Colpo con l’arma sospesa.
10. **Riscontro del report, sì.** Controllati il diff, i risultati dei singoli gruppi e gli scarti del banco.
11. **Regole, sì.** Fonti e descrizioni riportate sopra. Conservare la copia sospesa è la scelta del brief.
12. **Ricontrollo, sì.** Verificati la prova CI, i guasti separati della bacchetta, il selettore del pulsante e i tipi dei Colpi.
13. **Estensioni, non applicabile.** La regola comune riguarda la persistenza delle concessioni. Nessuna nuova concessione o regola speciale.
14. **Area, sì per i test locali.** Ricerca per import e contenuto oltre ai nomi. Indicate sopra le attese superate del Ritocco 1.
15. **Lettori, sì.** Dallo stato di inventario ai pannelli e ai conteggi indicati in «Correzioni e fonti».
16. **Collisioni, sì.** Verificate le copie A e B, la seconda copia manuale e la ripresa della stessa chiave dopo riapertura.

### Non verificato e decisioni

Restano alla CI i sei file di audit trovati nella ricerca (`k9Invariants`, `k9Typed`, `k9Names`, `k9Shield`, `k9Strikes`, `tabelleMano`) e `gmSessionDelete.emulator.test.ts`. Nessun giro completo del banco, suite completa, build, browser reale, Firebase reale o verifica tra dispositivi. S2 e S7 invariati. Nessuna decisione richiesta.
### Banco · Varianti delle scelte aperte
- Il registro di bancoscen3 era rosso su tre chiavi con una sola risposta aperta dai background, anche se il piano aveva altre risposte fisse. Ora il banco rigioca la scelta sullo stesso PG, rilegge l’archivio e ripristina l’originale. Verificati `alchemy` e `artistry` su rogue-40 e bard-23, `rubble` e `snow` su bard-24 e due valori anche per le sei scelte di origine prima escluse.
- Il difetto sintetico intercetta la seconda risposta persa. Verdi 31 prove di scelte per ciascuno di rogue-40, rogue-41, bard-22, bard-23 e bard-24, uno alla volta. Aggregazione verde con le risposte dei cinque PG rigenerate nelle parti 2, 3 e 4 e le altre di bancoscen3, 744 risposte su 141 chiavi. `check:delegato` senza audit, `ESITO: VERDE, NON lanciate: 2 del banco` (eseguite a parte le prove di scelte e cinque mirate di sessione).
