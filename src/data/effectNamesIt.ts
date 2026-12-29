/**
 * Nomi italiani scritti a mano degli effetti (oggetti-effetto di Foundry) che non hanno una traduzione propria.
 * UNICA mappa: la libreria Effetti (effectLibrary.ts, `effectNameIt`) e i rimandi «Effetto: <nome>» dei testi (pf2eAnnotationParser.ts,
 * `parseUUIDAnnotation`) la leggono entrambi, così dicono lo stesso nome. Solo dati, nessun import: il parser fa parte del bundle d'avvio
 * (gameDataModuleScan) e non deve trascinarsi dietro effect-library.json.
 */
export const EFFECT_NAME_IT_OVERRIDES: Record<string, string> = {
    'Root in Place': 'Radicare sul Posto (leshy)',
    '+2 circumstance bonus to AC': 'Bonus di circostanza +2 alla CA',
    // Effetti sull'arma scelta (weaponChoiceEffects.ts) senza una voce propria nelle traduzioni
    '-2 circumstance penalty to attack rolls with this weapon': "Penalità di circostanza -2 ai tiri per colpire con quest'arma",
    '-2 circumstance penalty to attack rolls made with this attack until healed': 'Penalità di circostanza -2 ai tiri per colpire con questo attacco finché non guarisci',
    // Incantesimi spirituali (custom-items/effects): nomi degli incantesimi, qui perché servono anche senza i dizionari di gioco
    'Spiritual Armament': 'Armamento Spirituale',
    'Spiritual Guardian': 'Guardiano Spirituale',
    'Spiritual Weapon': 'Arma Spirituale',
    'Conduct Energy': "Condurre l'Energia",
    'Disarm (Success)': 'Disarmare (Successo)',
    'Lightning Armillary': 'Armilla di Fulmini',
    'Tail Toxin': 'Tossina della Coda',
    'Aid': 'Aiutare',
    'Treat Poison': 'Curare Veleno',
    "Marshal's Aura": 'Aura del Maresciallo',
    // Condividi Cacciatore (allyBuffCatalog.ts): «Vantaggio del Cacciatore» come la scheda del Ranger (ranger.edge.tab)
    // Effetto d'ambiente della spunta del pannello situazionale (rangeToggles.ts), non della libreria; nome approvato dall'utente
    'Aquatic Combat': 'Combattimento Acquatico',
    "Share Hunter's Edge (Flurry)": 'Vantaggio del Cacciatore condiviso (Raffica)',
    "Share Hunter's Edge (Outwit)": 'Vantaggio del Cacciatore condiviso (Astuzia Superiore)',
    "Share Hunter's Edge (Precision)": 'Vantaggio del Cacciatore condiviso (Precisione)',
    "Share Hunter's Edge (Vindication)": 'Vantaggio del Cacciatore condiviso (Giustiziere)',
    // Effetti generici delle azioni (L-E3): il nome è quello dell'azione (Andare in Copertura dà la copertura); «Scout» come «Scout Location» (Esplorare la Posizione)
    'Cover': 'Copertura',
    // Le manette del catalogo hanno il grado nel nome («Manette Normali», lotto 5 dei nomi): il nome base non si ricava togliendo una parentesi
    'Manacles': 'Manette',
    'Avert Gaze': 'Evitare lo Sguardo',
    'Scout': 'Esplorare',
    'Follow The Expert': "Seguire l'Esperto",
    // --- Tranche 2, lotti l58-l60 (avventure): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    'Matting Paint': 'Vernice Infeltrente',
    'Share Defenses': 'Condividere le Difese',
    'Hydra Heads': "Teste dell'Idra",
    "Naiad Queen's Inspiration": 'Ispirazione della Regina delle Naiadi',
    'Lost Red Cap': 'Berretto Rosso Perduto',
    'Active Mutagen': 'Mutageno Attivo',
    'Prey Mutagen': 'Mutageno della Preda (Superiore o Maggiore)',
    // --- fine tranche 2 l58-l60 ---
    // --- Tranche 2, lotti l49-l51 (avventure): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    "Devil's Cursed Breath": 'Soffio Maledetto del Diavolo',
    'Unsettled Aura': 'Aura Inquieta',
    "Graveknight's Curse": 'Maledizione del Cavaliere Tombale',
    'Absorb Shock': 'Assorbire la Scossa',
    'Aggravating Aura': 'Aura Esasperante',
    'Scream of Despair': 'Urlo di Disperazione',
    'Clinging Smoke': 'Fumo Aderente',
    'Emotion Vulnerability': 'Vulnerabilità alle Emozioni',
    // --- fine tranche 2 l49-l51 ---
    // --- Tranche 2, lotti l73-l76 (Pathfinder Society): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    'Tail Lash': 'Frustata di Coda',
    'Chthonic Mucus': 'Muco Ctonio',
    'Resonance': 'Risonanza',
    'Create Opening': "Creare un'Apertura",
    "Winter's Bite": "Morso dell'Inverno",
    'Icy Protection': 'Protezione Gelida',
    'Shackling Cold': 'Freddo Incatenante',
    "Bosun's Command": 'Comando del Nostromo',
    'No Quarter!': 'Nessuna Pietà!',
    'Fan Bolt': 'Dardo a Ventaglio',
    'Break Legs!': 'Spezzare le Gambe!',
    "Posse's Edge": 'Vantaggio della Squadra',
    'Brutal Rally': 'Raduno Brutale',
    'Damned Restoration': 'Ristoro Dannato',
    'Pompous Rage': 'Furia Pomposa',
    'Take Them Down!': 'Abbatteteli!',
    // --- fine tranche 2 l73-l76 ---
    // La Parata del tratto parry (+1 circostanza alla CA): «Parata» come il tratto (traitLabel.ts)
    'Parry': 'Parata',
    'Treat Disease': 'Curare Malattia',
    // Mazzo dei Punti Eroe (L-K16-3b-3): come «Vicious Swing» (Colpo Violento)
    'Desperate Swing': 'Colpo Disperato',
    // --- Tranche 2, lotti l40-l42 (avventure): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    "Nymph Queen's Inspiration": 'Ispirazione della Regina delle Ninfe',
    'Vomit Tar': 'Vomitare Catrame',
    'Despair': 'Disperazione',
    'Runic Resistance': 'Resistenza Runica',
    'Electricity Absorption': 'Assorbimento di Elettricità',
    'Lightning Powered': 'Alimentato dal Fulmine',
    'Chug': 'Tracannare',
    'Manipulate Luck - Drusilla (Good)': 'Manipolare la Fortuna - Drusilla (Buona)',
    'Manipulate Luck (Bad)': 'Manipolare la Fortuna (Cattiva)',
    // --- fine tranche 2 l40-l42 ---
    // Incantesimi con più varianti (L-E1): il nome dell'incantesimo è tradotto, la variante in parentesi no
    'Darkvision (24 hours)': 'Scurovisione (24 ore)',
    'Adapt Self (Darkvision)': 'Adattare Sé Stessi (Scurovisione)',
    'Adapt Self (Swim)': 'Adattare Sé Stessi (Nuotare)',
    // Tonico Lenitivo (L-E2a): la voce unica non ha un oggetto con lo stesso nome (le qualità sì: «Tonico Lenitivo (Inferiore)»)
    'Soothing Tonic': 'Tonico Lenitivo',
    "Guardian's Deflection": 'Deviazione del Guardiano',
    // --- Tranche 2, lotti l34-l36 (avventure): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    'Blood Magic': 'Magia del Sangue',
    'Bloodline Magic': 'Magia della Linea di Sangue',
    'Blade Barrage': 'Sbarramento di Lame',
    // --- fine tranche 2 l34-l36 ---
    // Effetti di fonti non comuni/rare (L-E5) senza traduzione propria: il nome della fonte già tradotta (feats/equipment.it.json) o, per
    // i termini nuovi, quelli del GLOSSARIO-IT (sezione «Effetti di libreria L-E5»)
    // Effetti subiti (L-E5b-1): il nome dell'oggetto base c'è solo con la qualità, qui è la voce unica
    'Sulfur Bomb': 'Bomba di Zolfo',
    'Hyperfocus': 'Iperconcentrazione',
    'Ascended Celestial Nimbus': 'Nimbo del Celeste Asceso',
    'Blessed Swiftness': 'Rapidità Benedetta',
    'High-Speed Regeneration Speed Boost': 'Rigenerazione ad Alta Velocità (Velocità Aumentata)',
    'Monarch Wings': 'Ali di Monarca',
    // --- Tranche 2, lotti l61-l63 (avventure): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    'Commanding Shout': 'Grido di Comando',
    'Inspired Recitation': 'Recitazione Ispirata',
    'Compelled Performance': 'Esibizione Obbligata',
    // Non «Colpo Alchemico»: è già il talento Alchemical Shot (il manovale alchemico carica i suoi pugni con una bomba)
    'Alchemical Strike': 'Pugno Alchemico',
    // --- fine tranche 2 l61-l63 ---
    // Effetti di fortuna e sfortuna: azioni senza voce tra i talenti, stesso nome di actions.it.json (nessun termine nuovo)
    'Bless Ally': 'Benedire un Alleato',
    'Tap the Past': 'Attingere al Passato',
    'Wish for Luck': 'Desiderare Fortuna',
    // Effetti di volo (L3): azioni senza voce tra i talenti, stesso nome di actions.it.json
    'Blizzard Evasion': 'Evasione dalla Bufera',
    'Race the Skies': 'Gareggiare con i Cieli',
    'Overwatch Field': 'Campo di Sorveglianza',
    'Terrain Attunement (Gravelands)': 'Sintonia con il Terreno (Terre Tombali)',
    "You're an Embarrassment": 'Sei una Vergogna!',
    'Aeon Stone Resonance (Amplifying)': "Pietra degli Eoni (Amplificante)",
    'Aeon Stone Resonance (Pearly White Spindle)': "Pietra degli Eoni (Fuso Bianco Perlaceo)",
    // Lotto D1: effetti citati nelle descrizioni nuove; stesso nome della pietra (equipment.it.json) e, per «Devil's Work», dell'attivazione di Abilità Sacrilega
    'Aeon Stone Resonance (Vital Amplification)': "Pietra degli Eoni (Amplificazione Vitale)",
    'Aeon Stone Resonance (Black Disc)': "Pietra degli Eoni (Disco Nero)",
    "Devil's Work": 'Opera del Diavolo',
    'Defense of Liberty': 'Difesa della Libertà',
    'Euryale (Curse) Card': 'Mazzo di Mille Cose (Euriale, maledizione)',
    'Throne Card': 'Mazzo di Mille Cose (Trono)',
    'Hand Chords': 'Zampogna a Mantice',
    'Iron Wine Weakness': 'Vino di Ferro (Debolezza)',
    'Rainbow Vinegar Weakness': 'Aceto Arcobaleno (Debolezza)',
    'Overconfident Facade': 'Piuma della Baldanza Infondata',
    'Rally the Troops': 'Vittoria Radiante',
    'Ride Them Down!': 'Lancia del Comandante di Cavalleria',
    'Rolling Flight': 'Volo Rotolante',
    'Watery Form': 'Forma Acquosa',
    // --- Tranche 2, lotti l70-l72 (Pathfinder Society): nomi delle capacità già nei testi; senza queste voci il parser li lasciava in inglese ---
    'Pinpoint Weakness': 'Individuare la Debolezza',
    'Bloodline Magic (+1 deception)': 'Magia della Linea di Sangue (+1 Inganno)',
    'Barbed Net': 'Rete Uncinata',
    "Bully's Rage": 'Rabbia del Prepotente',
    'Heart Break': 'Spezzacuori',
    'Imperial Blood Magic': 'Magia del Sangue Imperiale',
    "Leader's Command": 'Comando del Capo',
    'Enraging Whistle': 'Fischio Infuriante',
    // --- fine tranche 2 l70-l72 ---
    // Giunzioni d'aura del Cineticista offerte agli alleati (fase 7, L7c): stessi nomi dei promemoria (kineticistReminder.auraJunction*)
    'Aura Junction (Air)': "Giunzione dell'aria (aura)",
    'Aura Junction (Water)': "Giunzione dell'acqua (aura)",
    'Aura Junction (Wood)': 'Giunzione del legno (aura)',
    // Geomante: "sintonia con il terreno" come nella descrizione italiana della Dedizione; i terreni come in ranger.terrain.*
    'Terrain Attunement (Aquatic)': 'Sintonia con il Terreno (Acquatico)',
    'Terrain Attunement (Mountain)': 'Sintonia con il Terreno (Montagna)',
    'Terrain Attunement (Plains)': 'Sintonia con il Terreno (Pianura)',
    'Terrain Attunement (Underground)': 'Sintonia con il Terreno (Sotterraneo)',
    ...Object.fromEntries(['Courage', 'Defense', 'Strength'].flatMap(opt => [2, 3].map(n => [
        `Inspire Heroics (${opt}, +${n})`,
        `Ispirare Eroismo (${{ Courage: 'Coraggio', Defense: 'Difesa', Strength: 'Forza' }[opt]}, +${n})`,
    ]))),
    // Già tradotti altrove (testi dei bestiari, talenti con grafia diversa): lotto J1, nessun termine nuovo
    'Sepulchral Drain': 'Drenaggio Sepolcrale',
    'Dragon Chill': 'Brivido del Drago',
    'Luminous Lure': 'Esca Luminosa',
    'Phenom Verve': 'Slancio del Prodigio',
    'Emotional Fervor': 'Fervore Emotivo',
    // Lotto L1: nomi già usati dai testi italiani delle creature (creatures-bestiary-texts / creatures-summon-texts / capacità evocabili);
    // senza queste voci il ripiego del parser dava «Corda» e «Sciamante».
    'Rope Snare': 'Laccio di Corda',
    'Swarming Bites': 'Morsi dello Sciame',
    'Show Off': 'Mostrarsi',
    'Deck of Destiny': 'Il Mazzo del Destino', // equipment.it.json "The Deck of Destiny" (l'effetto non ha l'articolo)
    // Lotto J1 (approvato dall'utente): derivati da un nome già tradotto + qualificatore (forma «Nome (Qualificatore)», docs/report/lotto-j1-proposte.md, sezioni A e B)
    'Qat (Stage 1)': 'Qat (Stadio 1)',
    'Rage Temporary Hit Points Immunity': 'Furia (Immunità ai Punti Ferita Temporanei)',
    'Guidance Immunity': 'Guida (Immunità)',
    'Shield Immunity': 'Scudo (Immunità)',
    'Brass Dwarf Weakness': "Il Nano d'Ottone (Debolezza)",
    'Horned Lion Amulet Recovery': 'Amuleto del Leone Cornuto (Recupero)',
    'Weapon Siphon Bomb Fitted': "Sifone d'Arma (Bomba Inserita)",
    'Prepared Camouflage Suit': 'Tuta Mimetica (Preparata)',
    'Energizing Rune': 'Runa Energizzante',
    // --- Tranche 2, lotti l25-l27 (avventure): nomi delle capacità già in uso; senza queste voci il parser li lasciava in inglese
    // o traduceva solo una parte («Parata Gemella (Parry Trait)») ---
    'Aura of Disquietude': 'Aura di Inquietudine',
    'Consume Memories': 'Consumare i Ricordi',
    'Twin Parry (Parry Trait)': 'Parata Gemella (tratto Parata)',
    'Xulgath Stench': 'Fetore',
    'Ghast Stench': 'Fetore',
    'Sting of the Lash': 'Morso della Frusta',
    // --- fine tranche 2 l25-l27 ---
    'Fanged Rune Animal Form': 'Runa Zannata (Forma di Animale)',
    "God's Palm (Temporary Hit Points)": 'Palmo degli Dei (Punti Ferita Temporanei)',
    'Dedication of the Five': 'Dedizione ai Cinque',
    'Curse Maelstrom State': 'Vortice della Maledizione (Stato)',
    'Expel Maelstrom (Success)': 'Espellere il Vortice (Successo)',
    'Expel Maelstrom (Failure or Critical Failure)': 'Espellere il Vortice (Fallimento o Fallimento critico)',
    'Expel Maelstrom (Misfortune)': 'Espellere il Vortice (Sfortuna)',
    'Game Hunter (Failure)': 'Cacciatore di Selvaggina (Fallimento)',
    'Game Hunter (Critical Failure)': 'Cacciatore di Selvaggina (Fallimento critico)',
    'Panache (Temporary)': 'Panache (Temporaneo)',
    'Harrow Omen': "Presagio dell'Harrow",
    'Stench': 'Fetore',
    // Lotto J1: nomi senza nessuna fonte tradotta (sezione C, approvata dall'utente; «Bolster» = «Rafforzare» come «Rafforzare l'Alleato»)
    'Adverse Subsist Situation': 'Situazione Avversa per Sostentarsi',
    "Champion's Resistance": 'Resistenza del Campione',
    "Champion's Extra Damage": 'Danni Extra del Campione',
    'Bickering Family': 'Famiglia Litigiosa',
    "Ugly Cute's Favor": 'Favore di Ugly Cute',
    'Stubborn Skin': 'Pelle Ostinata',
    'Shift Scales': 'Scaglie Mutevoli',
    'Caustic Jabs': 'Fendenti Caustici',
    'Misty Chill': 'Freddo Nebbioso',
    'Thunder Dance': 'Danza Tonante', // non «Danza del Tuono»: è il talento Dance of Thunder (utente)
    'Fuming Cloak': 'Mantello Fumante',
    'Song of Soothing': 'Canzone Lenitiva', // non «Canto Lenitivo»: è il talento Soothing Song (utente)
    'Transformative Polish': 'Lucidatura Trasformativa',
    "Whisker's Sense": 'Senso dei Baffi',
    'Full of Life': 'Pieno di Vita',
    'Look at Me!': 'Guardami!',
    'Ghost Blocking Tiger': 'Tigre che Blocca i Fantasmi',
    'Suit of Armoire Frustration': "Frustrazione dell'Armatura dell'Armadio",
    'Bolstering Croak': 'Gracidio Rafforzante',
    'Your Attacks Are but Raindrops': 'I Tuoi Attacchi Sono Solo Gocce di Pioggia',
    'Twist the Skeins of Fate': 'Torcere le Matasse del Fato',
    "Lion's Bite": 'Morso del Leone',
    'Call Upon the Ancient Life': "Invocare l'Antica Vita",
    'Sip of Justice': 'Sorso di Giustizia',
    'Command Bravery': 'Comandare il Coraggio',
    'Spined Shield Spines': 'Aculei dello Scudo di Spine',
    'Bolster Flesh': 'Rafforzare la Carne',
    // --- Tranche 2, lotti l10-l12 (PR #496) ---
    // Fleshwarper (l12): come il nome della capacità (abilityNameIt «Mutazione della Carne»); senza questa voce il parser
    // conosceva solo «Effect: Flesh» e il rimando usciva «Effetto: Carne»
    'Flesh Mutation': 'Mutazione della Carne',
    // Guide (l12, revisione #496 B1): il parser traduceva il nome ma lasciava «(Guide)» in inglese
    'Guiding Words (Guide)': 'Parole Guida (Guida)',
    // --- fine tranche 2 l10-l12 ---
    'Bolster Life': 'Rafforzare la Vita',
    'Remaining Air': 'Aria Residua',
    'Focus on the Doomed': 'Concentrarsi sul Condannato',
    'Focus on the Doomed (Fear Penalty)': 'Concentrarsi sul Condannato (Penalità di Paura)',
    'Embolden': 'Infondere Coraggio',
    'Strength Through Pain': 'Forza Attraverso il Dolore',
    'Voice of Oceans': 'Voce degli Oceani',
    'Strum of Thunder': 'Pizzico del Tuono',
    "Call Upon Razmir's Benevolence": 'Invocare la Benevolenza di Razmir',
    'Eternal Renewal': 'Rinnovamento Eterno',
    'Embody the Storm': 'Incarnare la Tempesta',
    "It Can't Hurt You": 'Non Può Farti Male',
    'Assisted Flight': 'Volo Assistito',
    'Release Lantern': 'Liberare la Lanterna',
    'Release Umbrella': "Liberare l'Ombrello",
    'Flutter Net': 'Rete Svolazzante',
    'Bragging Rights (Success or Better)': 'Diritto di Vanto (Successo o Meglio)',
    'Bragging Rights (Failure or Worse)': 'Diritto di Vanto (Fallimento o Peggio)',
    'Swagger': 'Spavalderia',
    'Extra Warming': 'Calore Extra',
    'Do No Harm': 'Non Fare Danni',
    'Enact Justice (Failure)': 'Attuare la Giustizia (Fallimento)',
    'Sooth Serpents (Speed Penalty)': 'Calmare i Serpenti (Penalità alla Velocità)',
    'The Hammer of Hooves': 'Il Martello degli Zoccoli',
    'The Hammer of Hooves (Mount Speed)': 'Il Martello degli Zoccoli (Velocità della Cavalcatura)',
    'Heads Up!': 'Attenzione!',
    'Forward March!': 'Avanti, Marsch!',
    'Inspirational Salute': 'Saluto Ispirante',
    "Ghost Slayer's Caress": "Carezza dell'Ammazzafantasmi",
    'Shield Thoughts': 'Proteggere i Pensieri',
    'Root Walk': 'Camminata delle Radici',
    'Be the Band': 'Sii la Banda',
    'Be the Band (Sustain)': 'Sii la Banda (Mantenuta)',
    'Shed Cinders': 'Spargere Cenere',
    'A Night of Melancholic Dreams': 'Una Notte di Sogni Malinconici',
    'Poetic Spellcasting': 'Lancio di Incantesimi Poetico',
    'Fight On': 'Combatti Ancora',
    "Aurochs' Endurance": "Resistenza dell'Uro",
    'Season of Grit': 'Stagione di Grinta',
    'Gasp for Air': "Boccheggiare in Cerca d'Aria",
    'Release the Demon': 'Liberare il Demone',
    "Merchant's Bludgeon": 'Randello del Mercante',
    'Raise Jar': 'Alzare il Barattolo',
    'Proclaim Resilience': 'Proclamare la Resilienza',
    'Convert Arrows': 'Convertire le Frecce',
    'Smoky Protections': 'Protezioni Fumose',
    'Seek the Unholy': "Cercare il Sacrilego",
    'Commanding Draw': 'Estrazione Autorevole',
    'Temper Armament': "Temprare l'Armamento",
    // The action's name (the effect names look only at spells, equipment and feats)
    'Starlit Transformation': 'Trasformazione Stellare',
    'Consume Energy (Augment Strike)': 'Consumare Energia (Colpo potenziato)',
    "On Angel's Wings": "Sulle Ali dell'Angelo",
    'Sword Practice': 'Pratica di Spada',
    'Blessed Armament': 'Armamento Benedetto',
    'Under Control': 'Sotto Controllo',
    'Thematic Action (Ally)': 'Azione Tematica (Alleato)',
    'Armor Tampered With (Critical Success)': 'Armatura Manomessa (Successo critico)',
    'Weapon Tampered With (Critical Success)': 'Arma Manomessa (Successo critico)',
    'Armor Tampered With (Success)': 'Armatura Manomessa (Successo)',
    'Weapon Tampered With (Success)': 'Arma Manomessa (Successo)',
    // Pugwampi (lotto T1 delle creature): come il nome della capacità (abilityNameIt «Unluck Aura»), così il rimando e il testo tradotto coincidono
    'Unluck Aura': 'Aura di Sfortuna',
    // Redcap (lotto T5 delle creature): come il nome della capacità (bestiario, «Inzuppare di Sangue»); senza questa voce il parser
    // conosceva solo «Effect: Blood» e il rimando del testo usciva «Effetto: Sangue»
    'Blood Soak': 'Inzuppare di Sangue',
    // Evocazioni E3: come i nomi delle capacità; senza queste voci il parser prendeva un pezzo del nome
    // («Effect: Blood Siphon (Critical Failure)» → «Effetto: Sangue», «Effect: Feed» → «Effetto: Razione»)
    'Blood Siphon (Critical Failure)': 'Sifone di Sangue (Fallimento critico)',
    'Feed': 'Nutrirsi',
    // Come il testo tradotto della capacità («Effetto: Forma di Turbine»): senza questa voce il parser prendeva solo «Whirlwind»
    // e il rimando usciva «Effetto: Turbine» (giro completo del coordinatore su 19073861b, creatureTextEffettiIt)
    'Whirlwind Form': 'Forma di Turbine',
    // Drain Life delle creature (QA n240): come il nome della capacità (actions.it.json, «Prosciugare la Vita»); senza questa voce il
    // parser prendeva il nome dell'incantesimo di focalizzazione omonimo («Risucchio Vitale», spells.it.json, che resta com'è)
    'Drain Life': 'Prosciugare la Vita',
    // A Brandelli dello Scourge of Woodsedge (QA n240, nome approvato dall'utente 2026-12-05): come il testo della capacità
    'To Shreds (AC Penalty)': 'A Brandelli (penalità alla CA)',
    // Bone Ship (tranche 2, lotto l04): come il nome della capacità (abilityNameIt «Scia di Sangue»); senza questa voce il parser
    // conosceva solo «Effect: Blood» e il rimando usciva «Effetto: Sangue»
    'Blood Wake': 'Scia di Sangue',
    // Android Infiltrator (tranche 2, l04; revisione #493): senza questa voce il parser dava il talento più «(Glow)» in inglese.
    // Nanites = «Naniti» ovunque (decisione dell'utente, riferita dal coordinatore)
    'Nanite Surge (Glow)': 'Ondata di Naniti (Bagliore)',
    // Tranche 2 delle creature (l07, l08): come i nomi delle capacità; senza queste voci il parser prendeva un pezzo del nome
    // («Effect: Parry Dance» → «Effetto: Parata», «Effect: Shadow Rapier» → «Effetto: Ombra», «Effect: Paired Spikes» → «Effetto: Accoppiato»)
    'Parry Dance': 'Danza della Parata',
    'Shadow Rapier': "Stocco d'Ombra",
    'Paired Spikes': 'Spuntoni Accoppiati',
    // Presa degli Abissi del Custode degli Oceani e dei Fiumi (l09, revisione #494): l'effetto della creatura (bestiary-effects) e non
    // l'incantesimo omonimo (Presa delle Profondità, spells.it.json, senza Spell Effect); effectLibrary non legge bestiary-effects
    'Grasp of the Deep': 'Presa degli Abissi',
    // Harrow Doll (tranche 2, l29): come il nome della capacità; senza questa voce il parser prendeva solo «Harrowing» («Effetto: Strazio»)
    'Harrowing Misfortune': 'Sventura Straziante',
    // Tranche 2 delle creature (l19, Viking Guard): come il nome della capacità; senza questa voce il parser prendeva solo «Guard»
    // e il rimando usciva «Effetto: Guardia». «Protetto della Guardia» (revisione #506): charge qui è l'alleato protetto, non una carica
    'Guard Charge': 'Protetto della Guardia',
    // l21 (Charau-ka Butcher): senza questa voce il parser conosceva solo «Effect: Blood» e il rimando usciva «Effetto: Sangue»
    'Blood Fury': 'Furia di Sangue',
    // Tranche 2 delle creature (l52, l53): come i nomi delle capacità; senza queste voci il parser non dava una resa o lasciava
    // il qualificatore in inglese («Effetto: Prosciugare la Vita (Wight Spell Sniper)»)
    'Bloodletting': 'Salasso',
    'Aura of Disquietude Frightful Presence': 'Aura di Inquietudine (Presenza Spaventosa)',
    'Biggest Fan!': 'Il Fan Numero Uno!',
    'Bark Orders (Hold Sergeant)': 'Abbaiare Ordini (Sergente della Roccaforte)',
    'Mutilating Bite': 'Morso Mutilante',
    'Drain Life (Wight Spell Sniper)': 'Prosciugare la Vita (Cecchino Magico Wight)',
    // Tranche 2 delle creature (l64-l66): come i nomi delle capacità; senza queste voci il parser lasciava il nome inglese
    'Hypnotic Stare': 'Sguardo Ipnotico',
    'Siphon Will': 'Risucchiare la Volontà',
    'Belief Fortification (Mark)': 'Fortificazione della Fede (Marchio)',
    'Raise Defenses': 'Alzare le Difese',
    'Cloud of Allergens': 'Nube di Allergeni',
    'Technology Control': 'Controllo della Tecnologia',
    'Daydream Trance': 'Trance dei Sogni a Occhi Aperti',
    'Enter Spirit Trance': 'Entrare in Trance Spirituale',
};
