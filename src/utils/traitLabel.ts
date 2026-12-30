import { formatDistance } from './formatDistance';

/**
 * Human-readable label for a trait slug.
 * "deadly-d10" -> "Deadly d10", "versatile-p" -> "Versatile P", "two-hand-d8" -> "Two-Hand d8", "agile" -> "Agile".
 * `translate` (optional) maps a base slug to a localized name; return undefined/empty if unknown.
 * `language` 'it' writes physical damage letters in Italian (bludgeoning C, piercing P, slashing T).
 */
export function formatTraitLabel(slug: string, translate?: (baseSlug: string) => string | undefined, language?: string): string {
    // Integrated weapons have a base damage type and may have a separate versatile type.
    const integrated = /^integrated-(\d+d\d+)-([bps])(?:-versatile-([bps]))?$/.exec(slug);
    if (integrated) {
        const [, dice, type, versatile] = integrated;
        const base = translate?.('integrated') || 'Integrated';
        const extra = versatile ? ` (versatile ${damageLetter(versatile, language)})` : '';
        return `${base} ${dice} ${damageLetter(type, language)}${extra}`;
    }
    const parts = slug.split('-');
    const suffix: string[] = [];
    // Peel trailing parameter tokens: dice (d10), damage letters (p/b/s), numbers
    while (parts.length > 1) {
        const last = parts[parts.length - 1];
        if (/^d\d+$/i.test(last)) suffix.unshift(last.toLowerCase());
        else if (/^[pbs]$/i.test(last)) suffix.unshift(damageLetter(last, parts[0] === 'versatile' ? language : undefined));
        else if (/^\d+$/.test(last)) suffix.unshift(last);
        else break;
        parts.pop();
    }
    const base = parts.join('-');
    const translated = translate?.(base);
    // «versatile-fire» is «Versatile Fire», like «Versatile P»: the damage type is a parameter, not part of a hyphenated name
    const name = translated || parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(parts[0] === 'versatile' ? ' ' : '-');
    return [name, ...suffix].join(' ');
}

/** Italian names for trait slugs (unofficial; see docs/GLOSSARIO-IT.md). */
export const TRAIT_IT: Record<string, string> = {
    // Action / general
    attack: 'Attacco', concentrate: 'Concentrazione', manipulate: 'Maneggiare', move: 'Movimento',
    // Tratto delle regolazioni (Scudo da Lancio…): «Regolazione» (decisione utente 2026-11-20); non è l'«Aggiustamento» élite/debole del GM (gmCheat.col.adjustment)
    adjustment: 'Regolazione',
    // Swashbuckler: bravado is «Spavalderia», as in the translated feat texts; Finisher matches situational.situation.finisher
    bravado: 'Spavalderia', finisher: 'Finalizzatore',
    flourish: 'Ostentazione', open: 'Aperto', press: 'Pressione', stance: 'Posizione', secret: 'Segreto',
    exploration: 'Esplorazione', downtime: 'Pausa', general: 'Generico', skill: 'Abilità',
    auditory: 'Uditivo', visual: 'Visivo', olfactory: 'Olfattivo', linguistic: 'Linguistico',
    emotion: 'Emozione', fear: 'Paura', mental: 'Mentale', incapacitation: 'Incapacitazione',
    rage: 'Furia', fortune: 'Fortuna', misfortune: 'Sfortuna', detection: 'Individuazione',
    illusion: 'Illusione', prediction: 'Predizione', revelation: 'Rivelazione', scrying: 'Scrutare',
    teleportation: 'Teletrasporto', polymorph: 'Metamorfosi', morph: 'Morfosi',
    possession: 'Possessione', curse: 'Maledizione', death: 'Morte', disease: 'Malattia', poison: 'Veleno',
    nonlethal: 'Non letale', sleep: 'Sonno', summon: 'Convocazione', healing: 'Guarigione', necromancy: 'Necromanzia',
    evocation: 'Invocazione', abjuration: 'Abiurazione', conjuration: 'Evocazione', divination: 'Divinazione',
    enchantment: 'Ammaliamento', transmutation: 'Trasmutazione',
    subtle: 'Inavvertibile', spellshape: 'Magimorfico', cantrip: 'Trucchetto', focus: 'Focalizzato', ritual: 'Rituale', spell: 'Incantesimo', cursebound: 'Vincolato alla maledizione',
    // Rarity
    common: 'Comune', uncommon: 'Non comune', rare: 'Raro', unique: 'Unico',
    // Traditions
    arcane: 'Arcano', divine: 'Divino', occult: 'Occulto', primal: 'Primevo',
    // Energy / damage / elements
    fire: 'Fuoco', cold: 'Freddo', acid: 'Acido', electricity: 'Elettricità', sonic: 'Sonoro', force: 'Forza',
    vitality: 'Vitalità', void: 'Vuoto', positive: 'Positivo', negative: 'Negativo', holy: 'Sacro', unholy: 'Sacrilego',
    air: 'Aria', earth: 'Terra', water: 'Acqua', wood: 'Legno', metal: 'Metallo', light: 'Luce', darkness: 'Oscurità',
    // Alignment
    good: 'Buono', evil: 'Malvagio', lawful: 'Legale', chaotic: 'Caotico',
    // Items
    magical: 'Magico', alchemical: 'Alchemico', consumable: 'Monouso', item: 'Oggetto', bomb: 'Bomba',
    splash: 'Spargimento', elixir: 'Elisir', potion: 'Pozione', oil: 'Olio', talisman: 'Talismano', staff: 'Bastone',
    wand: 'Bacchetta', scroll: 'Pergamena', trap: 'Trappola', artifact: 'Artefatto', cursed: 'Maledetto',
    invested: 'Investito', apex: 'Apex', tattoo: 'Tatuaggio', rune: 'Runa', precious: 'Prezioso',
    companion: 'Compagno', clothing: 'Abbigliamento', contract: 'Contratto', intelligent: 'Intelligente',
    // Weapons / armor
    concealable: 'Nascondibile', agile: 'Agile', finesse: 'Accurata', reach: 'Portata', thrown: 'Lancio', versatile: 'Versatile',
    deadly: 'Micidiale', fatal: 'Fatale', forceful: 'Impeto', sweep: 'Spazzare', trip: 'Sbilanciare', disarm: 'Disarmare',
    grapple: 'Lotta', shove: 'Spingere', parry: 'Parata', backswing: 'Recupero', backstabber: 'Vile',
    twin: 'Gemella', volley: 'Parabola', propulsive: 'Propulsivo', ranged: 'A distanza', melee: 'In mischia', venomous: 'Velenoso',
    unarmed: 'Disarmato', monk: 'Monaco', brace: 'Puntellare', capacity: 'Capacità', combination: 'Combinata',
    // Tratti d'arma senza voce nei dati italiani (fix QA L): fonti nel glossario; sentence case come «Mano libera», «A due mani»
    'fatal-aim': 'Mira fatale', 'ranged-trip': 'Sbilanciare a distanza', relic: 'Reliquia', inhaled: 'Inalato', cobbled: 'Raffazzonata', recovery: 'Ripresa',
    'double-barrel': 'Doppia canna', clockwork: 'A orologeria', injection: 'Iniezione', resonant: 'Risonante',
    shadow: 'Ombra', extradimensional: 'Extradimensionale', tech: 'Tecnologico', vehicular: 'Veicolare', climbing: 'Da scalata', training: 'Addestramento', infused: 'Infuso',
    'versatile-force': 'Versatile forza', 'versatile-spirit': 'Versatile spirituale', 'versatile-vitality': 'Versatile vitale',
    // Tratti degli oggetti con una resa già usata nei testi italiani («tratti elisir e ingerito», «tratti infuso e mutageno», «tratti che ricordano il tuo eidolon», «astrale, demone, sogno»)
    mutagen: 'Mutageno', ingested: 'Ingerito', eidolon: 'Eidolon', dream: 'Sogno', fulu: 'Fulu',
    // Tratti degli oggetti (lotto L3, 2026-11-24; docs/GLOSSARIO-IT.md). «snare» è la trappola artigianale, distinta da «trap» = Trappola. Le chiavi con parametri stanno intere.
    spellheart: 'Cuore incantato', catalyst: 'Catalizzatore', gadget: 'Congegno', snare: 'Trappola artigianale', mechanical: 'Meccanico', grimoire: 'Grimorio',
    'harrow-court': "Corte dell'Harrow", injury: 'Ferimento', focused: 'Focalizzante', graft: 'Innesto', whetstone: 'Cote', drug: 'Droga', structure: 'Struttura',
    contact: 'Contatto', coda: 'Coda', expandable: 'Espandibile', processed: 'Lavorato', lozenge: 'Pastiglia', spellgun: 'Pistola incantata', virulent: 'Virulento',
    missive: 'Missiva', 'bottled-breath': 'Respiro in bottiglia', shroud: 'Sudario', 'shield-throw': 'Scudo da lancio', tea: 'Tè', adjusted: 'Adattata',
    aquadynamic: 'Idrodinamica', inscribed: 'Iscritto', figurehead: 'Polena', barding: 'Bardatura', censer: 'Incensiere', 'entrench-melee': 'Trincerarsi in mischia',
    'entrench-ranged': 'Trincerarsi a distanza', integrated: 'Integrato', ponderous: 'Ponderoso',
    additive1: 'Additivo 1', steam: 'Vapore', 'deflecting-physical-ranged': 'Deviante (fisico a distanza)', 'deflecting-bludgeoning': 'Deviante (contundente)',
    'deflecting-slashing': 'Deviante (tagliente)', incorporeal: 'Incorporeo', consecration: 'Consacrazione', 'launching-dart': 'Lancia dardi', foldaway: 'Ripiegabile',
    harnessed: 'Imbracato', hefty: 'Massiccio',
    concussive: 'Concussiva', kickback: 'Contraccolpo', tethered: 'Vincolata', hampering: 'Ostacolante', tearing: 'Lacerante', 'free-hand': 'Mano libera', 'two-hand': 'A due mani', jousting: 'Giostra',
    modular: 'Modulare', razing: 'Demolitrice', reload: 'Ricarica', repeating: 'A ripetizione', scatter: 'Dispersione',
    shield: 'Scudo', attached: 'Unita', 'attached-to-shield': 'Unita allo Scudo',
    'attached-to-a-thrown-weapon': "Unita a un'Arma da Lancio", 'attached-to-crossbow-or-firearm': 'Unita a una Balestra o Arma da Fuoco',
    'attached-to-crossbow-or-firearm-firing-mechanism': 'Unita al Meccanismo di Sparo di una Balestra o Arma da Fuoco',
    'attached-to-crossbow-or-firearm-scope': 'Unita al Mirino di una Balestra o Arma da Fuoco', 'attached-to-firearm': "Unita a un'Arma da Fuoco",
    'attached-to-firearm-scope': "Unita al Mirino di un'Arma da Fuoco", 'attached-to-melee-weapon': "Unita a un'Arma da Mischia",
    'attached-to-ships-bow': 'Unita alla Prua di una Nave', noisy: 'Rumorosa', bulwark: 'Baluardo', comfort: 'Confortevole',
    flexible: 'Flessibile', hindering: 'Ingombrante', laminar: 'Laminare',
    // Class / ancestry / creature
    archetype: 'Archetipo', dedication: 'Dedizione', multiclass: 'Multiclasse', class: 'Classe', ancestry: 'Stirpe',
    heritage: 'Lignaggio', impulse: 'Impulso', infusion: 'Infusione', kineticist: 'Cineticista', overflow: 'Traboccante', gate: 'Portale',
    human: 'Umano', elf: 'Elfo', dwarf: 'Nano', gnome: 'Gnomo', goblin: 'Goblin', halfling: 'Halfling', orc: 'Orco',
    leshy: 'Leshy', lizardfolk: 'Lucertoloide', kobold: 'Coboldo', catfolk: 'Felinide', hobgoblin: 'Hobgoblin',
    ratfolk: 'Rattoide', tengu: 'Tengu', android: 'Androide', automaton: 'Automa', sprite: 'Spiritello',
    fleshwarp: 'Carnedeformato', poppet: 'Bambola', skeleton: 'Scheletro', centaur: 'Centauro', dragonet: 'Draghetto',
    jotunborn: 'Nato dai Jotun', merfolk: 'Marinide', changeling: 'Changeling', minotaur: 'Minotauro', samsaran: 'Samsarano', animal: 'Animale', beast: 'Bestia', dragon: 'Drago', fey: 'Fatato',
    faun: 'Fauno', nymph: 'Ninfa', gremlin: 'Gremlin', fadrim: 'Fadrim', lineage: 'Retaggio',
    fiend: 'Nefando', celestial: 'Celestiale', monitor: 'Osservatore', undead: 'Non morto', construct: 'Costrutto', elemental: 'Elementale',
    plant: 'Vegetale', fungus: 'Fungo', giant: 'Gigante', humanoid: 'Umanoide', spirit: 'Spirito',
    aberration: 'Aberrazione', ooze: 'Melma', swarm: 'Sciame', aquatic: 'Acquatico', amphibious: 'Anfibio',
    // Tratti del servitore del Campione (Forma Celestiale): Arconte (glossario), Angelo («tratto angelo» nei testi), Azata invariato
    archon: 'Arconte', angel: 'Angelo', azata: 'Azata',
    // Tratto dei celestiali empirei (Forma Angelica): «Empireo», la resa già usata per la lingua (languages.ts) e per le creature evocate
    empyrean: 'Empireo',
    // Servitore nefando (Forma Nefanda): rese del glossario, le stesse delle condizioni delle righe situazionali
    devil: 'Diavolo', demon: 'Demone', daemon: 'Dàimon',
    // Misc mechanics
    haunt: 'Infestazione', aura: 'Aura', mythic: 'Mitico', destiny: 'Destino', unstable: 'Instabile', sustain: 'Mantenere', additive: 'Additivo',
    historic: 'Storico', vigilant: 'Vigile',
    // Condizioni usate come tratto di un effetto dai privilegi di stirpe (nomi delle condizioni) e due tratti (docs/GLOSSARIO-IT.md)
    drained: 'Risucchiato', paralyzed: 'Paralizzato', sickened: 'Nauseato', radiation: 'Radiazioni', mindless: 'Privo di intelletto',
    // Classes
    alchemist: 'Alchimista', barbarian: 'Barbaro', bard: 'Bardo', champion: 'Campione', cleric: 'Chierico',
    druid: 'Druido', fighter: 'Guerriero', ranger: 'Ranger', rogue: 'Canaglia', sorcerer: 'Stregone', wizard: 'Mago',
    witch: 'Fattucchiere', oracle: 'Oracolo', swashbuckler: 'Spadaccino', investigator: 'Investigatore',
    summoner: 'Convocatore', psychic: 'Psichico', thaumaturge: 'Taumaturgo', gunslinger: 'Tiratore',
    inventor: 'Inventore', animist: 'Animista', commander: 'Comandante', guardian: 'Guardiano', exemplar: 'Esemplare',
    // Lotto N2 (2026-11-25, approvati dall'utente; docs/report/lotto-n1-proposte.md). Derivati dai nomi di retaggi e classi già tradotti:
    nephilim: 'Nephilim', beastkin: 'Bestiale', undine: 'Ondina', dragonblood: 'Sangue di Drago', runesmith: 'Fabbro delle Rune', duskwalker: 'Camminatore del Crepuscolo',
    reflection: 'Riflesso', necromancer: 'Necromante', sylph: 'Silfo', hungerseed: 'Seme della Fame', impossible: 'Impossibile', contingency: 'Contingenza',
    // Nuovi (thrall = «Schiavo», come il glossario; hex = «Fattura», nome della wiki; ikon invariato come negli Esemplari):
    evolution: 'Evoluzione', 'awakened-animal': 'Animale Risvegliato', modification: 'Modifica', apparition: 'Apparizione', reincarnated: 'Reincarnato',
    invocation: 'Invocazione', 'true-name': 'Nome Vero', ikon: 'Ikon', deviant: 'Deviante', 'pervasive-magic': 'Magia Pervasiva', oath: 'Giuramento',
    psyche: 'Psiche', circus: 'Circo', composite: 'Composito', brandish: 'Brandire', social: 'Sociale', reckless: 'Spericolato', wandering: 'Errante',
    thrall: 'Schiavo', transcendence: 'Trascendenza', composition: 'Composizione', hex: 'Fattura', trial: 'Prova', incarnate: 'Incarnazione',
    // Tratti delle creature evocabili (lotto N1, approvati dall'utente 2026-12-02 in blocco; «boggard» e «xulgath» restano in originale: creatures-original.json)
    dinosaur: 'Dinosauro', minion: 'Servitore', troop: 'Truppa', astral: 'Astrale',
    large: 'Grande', // Boar Form and Tiger Form list their size among the traits.
    // Tratti delle creature di Monster Core 1 (lotto N2, approvati dall'utente 2026-12-03 in blocco; docs/report/creature-n2.md).
    // gnoll, duergar e locathah sono gli slug pre-Remaster di Kholo, Hryngar e Athamaru: si mostra il nome Remaster
    aeon: 'Eone', duergar: 'Hryngar', ethereal: 'Etereo', genie: 'Genio', ghost: 'Fantasma', gnoll: 'Kholo', graveknight: 'Cavaliere Tombale',
    hag: 'Megera', locathah: 'Athamaru', mummy: 'Mummia', mutant: 'Mutante', phantom: 'Fantasmatico', protean: 'Proteano',
    psychopomp: 'Psicopompo', serpentfolk: 'Uomo Serpente', soulbound: "Vincolato all'Anima", vampire: 'Vampiro', werecreature: 'Mannaro',
    zombie: 'Zombie',
    // Tratti delle creature di Monster Core 2 (lotto N3, approvati dall'utente 2026-12-03 in blocco; docs/report/creature-n3.md; gli altri 28 restano in originale)
    summoned: 'Evocato', time: 'Tempo', titan: 'Titano',
    // Tratti delle altre creature evocabili (lotto N5, approvati dall'utente 2026-12-04; docs/report/evocazioni-n5.md; ghul resta in originale)
    inevitable: 'Inevitabile', wraithvine: 'Liana dei Wraith',
    // QA n263: tratti delle azioni (Sfoglia) e dei Colpi o capacità dell'archivio creature rimasti in inglese (docs/report/fix-qa-n263-testi.md)
    tactic: 'Tattica', brutal: 'Brutale', litany: 'Litania', 'critical-fusion': 'Fusione critica', 'certain-kill': 'Uccisione Certa', 'versatile-fire': 'Versatile fuoco',
    // Materiali come tratto di un Colpo: i nomi di `monsterTextIt.ts` (resistenze e debolezze)
    adamantine: 'Adamantio', 'cold-iron': 'Ferro freddo', silver: 'Argento',
    // Invariati in italiano (nomi di classe, archetipo, variante o privilegio già così nel glossario); grippli è lo slug pre-Remaster di Tripkee
    magus: 'Magus', spellshot: 'Spellshot', stamina: 'Stamina', esoterica: 'Esoterica', tandem: 'Tandem', grippli: 'Tripkee', golem: 'Golem',
    // Tratti di creature con il nome italiano già nei nomi delle creature (Caccia Selvaggia, diavolo marino, Araldo, nato dalle spore, piaga)
    'wild-hunt': 'Caccia Selvaggia', 'sea-devil': 'Diavolo Marino', herald: 'Araldo', sporeborn: 'Nato dalle Spore', blight: 'Piaga',
};

/**
 * Italian names shown before the official ones of 2026-12-23 (key = lowercase Italian): a trait typed by hand and saved with one still means the same
 * slug. Only names that no trait has now: «recupero», «retaggio» and «lignaggio» changed trait and are read with their present meaning.
 */
export const FORMER_TRAIT_IT: Readonly<Record<string, string>> = {
    apice: 'apex', comoda: 'comfort', 'da contatto': 'contact', demolizione: 'razing', disarmo: 'disarm', "senz'armi": 'unarmed', fata: 'fey', 'da ferita': 'injury',
    focalizzazione: 'focus', generale: 'general', vigorosa: 'forceful', celato: 'subtle', incarnato: 'incarnate', 'da lancio': 'thrown', plasmaggio: 'spellshape',
    manipolare: 'manipulate', polimorfismo: 'polymorph', letale: 'deadly', consumabile: 'consumable', trasformazione: 'morph', occultabile: 'concealable',
    immondo: 'fiend', sfoggio: 'flourish', intermezzo: 'downtime', primordiale: 'primal', 'privo di mente': 'mindless', propulsiva: 'propulsive',
    'colpo di ritorno': 'backswing', empio: 'unholy', sgambetto: 'trip', 'sgambetto a distanza': 'ranged-trip', scrutamento: 'scrying', tirapiedi: 'minion',
    schizzo: 'splash', spazzata: 'sweep', temerario: 'reckless', spinta: 'shove', attaccato: 'attached', pianta: 'plant', 'pugnalata alle spalle': 'backstabber',
};

const IT_DAMAGE_LETTER: Record<string, string> = { b: 'C', p: 'P', s: 'T' };
function damageLetter(type: string, language?: string): string {
    return language === 'it' ? IT_DAMAGE_LETTER[type.toLowerCase()] : type.toUpperCase();
}

/** Resolve the Italian name of a base trait slug (no parameter suffix), if known. */
export function traitNameIt(base: string): string | undefined {
    return TRAIT_IT[base.toLowerCase()];
}

/**
 * Localized trait label. Italian: dictionary (a `traits.<slug>` t() key wins if present).
 * English: the label of the slug («Concentrate», «Deadly d10»), never the slug itself (C2). Pass `capitalizeEn = false`
 * only where the raw slug is wanted.
 */
export function localizeTrait(
    slug: string,
    language: string,
    t?: (key: string) => string,
    capitalizeEn = true
): string {
    // Range increment of a companion's ranged attack (Ranged Combatant, Throw Rock): the number is in feet, metres in Italian
    const increment = /^range-increment-(\d+)$/.exec(slug);
    if (increment && (language === 'it' || capitalizeEn)) {
        return `${language === 'it' ? 'Incremento di gittata' : 'Range Increment'} ${formatDistance(Number(increment[1]), language === 'it' ? 'it' : 'en')}`;
    }
    if (language !== 'it') return capitalizeEn ? formatTraitLabel(slug) : slug;
    return formatTraitLabel(slug, base => {
        if (t) {
            const key = `traits.${base}`;
            const v = t(key);
            if (v && v !== key) return v;
        }
        return traitNameIt(base);
    }, 'it');
}

/**
 * Trait text for a row that says what a rule gives or takes away from a Strike («perde: Da lancio 6 m»): `localizeTrait` as on the weapon cards, and the
 * distance of reach / thrown / shield-throw / volley / scatter traits in the unit of the language (metres in Italian).
 */
export function strikeTraitText(slug: string, language: string, t?: (key: string) => string, translate?: (baseSlug: string) => string | undefined): string {
    // `translate`: the caller's own base-name lookup (weapon cards: `traits.<base>` key, then the Italian table); without it `localizeTrait`
    const text = (s: string) => (translate ? formatTraitLabel(s, translate, language) : localizeTrait(s, language, t, true));
    const ranged = /^(reach|thrown|shield-throw|volley|scatter)-(\d+)$/.exec(slug);
    if (ranged) return `${text(ranged[1])} ${formatDistance(Number(ranged[2]), language)}`;
    return text(slug);
}
