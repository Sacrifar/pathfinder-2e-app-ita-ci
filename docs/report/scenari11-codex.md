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
