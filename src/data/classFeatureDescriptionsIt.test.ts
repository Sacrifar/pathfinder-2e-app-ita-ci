import { describe, expect, it } from 'vitest';
import { getClassFeatureDescriptionIt, CLASS_FEATURE_DESCRIPTIONS_IT } from './classFeatureDescriptionsIt';
import { classFeatureNamesIt } from './classFeatureNamesIt';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from './classSpecializationDescriptionsIt';
import { classes } from './index';
import { getClassFeatureById, getClassFeatureByName } from './classFeatures';
import type { FeatureTestExceptions } from './classFeatureDescriptionsIt/_types';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

describe('descrizioni IT dei privilegi di classe (QA N2-4/N2-5/N2-6)', () => {
    it("Arte Magica dell'Arcimago: descrizione italiana senza inglese e con il nome del talento tradotto", () => {
        const text = getClassFeatureDescriptionIt("Archwizard's Spellcraft")!;
        expect(text).toContain("Potenza dell'Arcimago");
        expect(text).not.toMatch(/\b(you|spell|slot of|the|feat)\b/i);
    });

    it('privilegi senza traduzione restano in inglese (nessuna descrizione IT)', () => {
        expect(getClassFeatureDescriptionIt('Nonexistent Class Feature')).toBeUndefined();
    });

    it('Guerriero Leggendario e furia del Sanguinario: niente inglese nelle stringhe IT', () => {
        const legend = itDict['choice.fighterWarriorOfLegend.desc'];
        expect(legend).toContain('Dedizione del Guerriero Leggendario');
        expect(legend).not.toMatch(/Warrior of Legend|Diehard/);
        expect(itDict['bloodrager.rageTrait']).toContain('tratto furia');
        expect(itDict['bloodrager.rageTrait']).not.toMatch(/\brage\b|concentrate/);
        expect(itDict['bloodrager.rageTraitBadge']).not.toMatch(/\brage\b/);
    });

    it('le chiavi defense.custom.* esistono sia in en che in it', () => {
        const keys = (d: Record<string, string>) => Object.keys(d).filter(k => k.startsWith('defense.custom.')).sort();
        expect(keys(itDict)).toEqual(keys(enDict));
    });
});

/*
 * Test di parita' EN/IT delle descrizioni dei privilegi di classe (F6 4.2).
 *
 * Ogni file di src/data/classFeatureDescriptionsIt/ (un file per classe + _comuni + _concesse) esporta:
 *   <X>_FEATURE_DESCRIPTIONS_IT  traduzioni; <X>_PENDING_IT  nomi ancora da tradurre; <X>_TEST_EXCEPTIONS  eccezioni motivate.
 * Il test e' guidato dai dati: i privilegi attesi in ogni file si calcolano dalle classi, quindi chi traduce tocca SOLO il proprio file.
 * Un solo file:   npm test -- --run src/data/classFeatureDescriptionsIt.test.ts -t "file:alchemist"
 * Tutto tradotto: CF_REQUIRE_COMPLETE=1 rende bloccante una lista PENDING non vuota.
 */

/** Class feature concesse da talenti di altre classi (card `grantedClassFeature-*` in levelSections.ts), chiave = nome Foundry. */
const GRANTED_CLASS_FEATURE_NAMES = [
    'Catharsis Emotion',
    'Deity (Cleric)',
    'Greater Field Discovery (Toxicologist)',
    'Blight Soul Deviant Classification',
    'Dragon Deviant Classification',
    'Flicker Deviant Classification',
    'Leech Deviant Classification',
    'Troll Deviant Classification',
    'Verdant Core Deviant Classification',
    'Wraith Deviant Classification',
];

/**
 * Privilegi degli implementi del Taumaturgo (classfeatures Foundry "Bell", "Initiate Benefit (Bell)"...): non stanno in
 * `classes[].features`, ma le card degli implementi scelti li incorporano (@Embed). Le descrizioni IT stanno in thaumaturge.ts.
 */
const THAUMATURGE_IMPLEMENTS = ['Amulet', 'Bell', 'Censer', 'Chalice', 'Lantern', 'Mirror', 'Regalia', 'Shield', 'Tome', 'Wand', 'Weapon'];
const THAUMATURGE_IMPLEMENT_FEATURE_NAMES = THAUMATURGE_IMPLEMENTS.flatMap(i => [
    i,
    `Initiate Benefit (${i})`,
    `Adept Benefit (${i})`,
    `Paragon Benefit (${i})`,
]);

/**
 * Privilegi che non stanno in `classes[].features` ma compaiono incorporati (@Embed / @UUID) nelle card di altri privilegi o
 * nelle scelte del pianificatore: campi di ricerca, rackets, scuole, gate, modifiche delle innovazioni, vocazioni mitiche...
 * (lotto D1: prima restavano in inglese anche con il nome italiano). Chiave = file di `classFeatureDescriptionsIt/`.
 * Lista chiusa: un privilegio nuovo con la description inglese va aggiunto qui insieme alla sua traduzione.
 */
const EMBEDDED_CLASS_FEATURE_NAMES: Record<string, string[]> = {
    alchemist: [
        "Advanced Alchemy",
        "Bomber",
        "Chirurgeon",
        "Mutagenist",
        "Toxicologist",
        "Perpetual Infusions",
        "Perpetual Perfection",
        "Perpetual Potency",
    ],
    animist: [
        "Lamentation of Sinister Deals",
    ],
    barbarian: [
        "Bloodrager",
    ],
    champion: [
        "Blessed Armament",
        "Blessed Shield",
        "Blessed Swiftness",
        "Champion's Reaction",
    ],
    cleric: [
        "Battle Creed",
    ],
    fighter: [
        "Warrior of Legend",
    ],
    gunslinger: [
        "Way of the Spellshot",
    ],
    investigator: [
        "Palatine Detective",
    ],
    kineticist: [
        "Air Gate",
        "Earth Gate",
        "Fire Gate",
        "Metal Gate",
        "Water Gate",
        "Wood Gate",
    ],
    magus: [
        "Twofold Tine",
        "Volatile Spark",
    ],
    necromancer: [
        "Blood",
        "Bone",
        "Flesh",
        "Puppeteer",
        "Reaper",
        "Spirit",
    ],
    psychic: [
        "The Distant Grasp",
        "The Infinite Eye",
        "The Oscillating Wave",
        "The Silent Whisper",
        "The Tangible Dream",
        "The Unbound Step",
    ],
    ranger: [
        "Vindicator",
    ],
    rogue: [
        "Avenger",
        "Eldritch Trickster",
        "Mastermind",
        "Ruffian",
        "Scoundrel",
        "Thief",
    ],
    sorcerer: [
        "Wellspring Magic",
    ],
    summoner: [
        "Aberrant Eidolon",
        "Ooze Eidolon",
    ],
    thaumaturge: [
        "Censer Implement",
    ],
    witch: [
        "Seneschal",
    ],
    wizard: [
        "Runelord",
        "School of Breathtaking Influence",
        "School of Corentyn Armada",
        "School of Keen Inquiry",
        "School of Nexian Spaces",
        "School of Quantic Control",
        "School of Shadow Veils",
    ],
    _comuni: [
        "Elemental Magic",
        "Flexible Spell Preparation",
    ],
    _concesse: [
        "Acrobat's Calling",
        "Artisan's Calling",
        "Caretaker's Calling",
        "Demagogue's Calling",
        "Guardian's Calling",
        "Handler's Calling",
        "Hunter's Calling",
        "Sage's Calling",
        "Thespian's Calling",
        "Thief's Calling",
        "Order of the Chain",
        "Order of the Gate",
        "Order of the Godclaw",
        "Order of the Nail",
        "Order of the Pyre",
        "Order of the Rack",
        "Order of the Scourge",
    ],
    inventor: [
        "Advanced Design",
        "Advanced Rangefinder",
        "Aerodynamic Construction",
        "Antimagic Plating",
        "Armor Innovation",
        "Attack Refiner",
        "Automated Impediments",
        "Blunt Shot",
        "Camouflage Pigmentation",
        "Complex Simplicity",
        "Construct Innovation",
        "Deadly Strike",
        "Dense Plating",
        "Dynamic Weighting",
        "Energy Barrier",
        "Enhanced Damage",
        "Enhanced Resistance",
        "Entangling Form",
        "Extensible Weapon",
        "Hampering Spikes",
        "Harmonic Oscillator",
        "Heavy Construction",
        "Hefty Composition",
        "Hyper Boosters",
        "Impossible Alloy",
        "Inconspicuous Appearance",
        "Incredible Resistance",
        "Integrated Gauntlet",
        "Layered Mesh",
        "Light Mortar Innovation",
        "Manifold Alloy",
        "Metallic Reactance",
        "Modular Head",
        "Momentum Enhancer",
        "Multisensory Mask",
        "Muscular Exoskeleton",
        "Omnirange Stabilizers",
        "Otherworldly Protection",
        "Pacification Tools",
        "Perfect Fortification",
        "Phlogistonic Regulator",
        "Physical Protections",
        "Razor Prongs",
        "Rope Shot",
        "Rune Capacity",
        "Segmented Frame",
        "Speed Boosters",
        "Subtle Dampeners",
        "Tangle Line",
        "Tensile Absorption",
        "Weapon Innovation",
    ],
};

/**
 * Come sopra, lotto D2: i 293 privilegi (nomi grezzi Foundry con qualificatore o varianti: «Bloodline: Aberrant», «Field Discovery (Bomber)»,
 * «Lesson of Bargains», «Curse of …», «Ikon» dell'Esemplare, scuole e peccati del mago, …) che prima restavano con la description
 * inglese anche con il nome italiano (lotto N2). Chiave = file di `classFeatureDescriptionsIt/`.
 */
const EMBEDDED_CLASS_FEATURE_NAMES_D2: Record<string, string[]> = {
    _comuni: [
        "Focus Spells",
        "Improved Evasion",
        "Iron Will",
    ],
    _concesse: [
        "Bookkeeper's Calling",
        "Doomsayer's Calling",
        "Dreamer's Calling",
        "Echoes of the Scrolls",
        "Echoes of the Spells",
        "Echoes of the Swords",
        "Runelord's Calling",
        "Saga's Calling",
    ],
    alchemist: [
        "Advanced Vials (Bomber)",
        "Advanced Vials (Chirurgeon)",
        "Advanced Vials (Mutagenist)",
        "Advanced Vials (Toxicologist)",
        "Alchemical Alacrity",
        "Alchemist Armor Expertise (Level 13)",
        "Alchemist Armor Mastery (Level 19)",
        "Field Discovery (Bomber)",
        "Field Discovery (Chirurgeon)",
        "Field Discovery (Mutagenist)",
        "Field Discovery (Toxicologist)",
        "Formula Book",
        "Greater Field Discovery",
        "Greater Field Discovery (Bomber)",
        "Greater Field Discovery (Chirurgeon)",
        "Greater Field Discovery (Mutagenist)",
        "Infused Reagents",
        "Perpetual Infusions (Bomber)",
        "Perpetual Infusions (Chirurgeon)",
        "Perpetual Infusions (Mutagenist)",
        "Perpetual Infusions (Toxicologist)",
        "Perpetual Perfection (Bomber)",
        "Perpetual Perfection (Chirurgeon)",
        "Perpetual Perfection (Mutagenist)",
        "Perpetual Perfection (Toxicologist)",
        "Perpetual Potency (Bomber)",
        "Perpetual Potency (Chirurgeon)",
        "Perpetual Potency (Mutagenist)",
        "Perpetual Potency (Toxicologist)",
        "Quick Alchemy",
        "Versatile Vials",
    ],
    animist: [
        "Crafter in the Vault",
        "Echo of Lost Moments",
        "Impostor in Hidden Places",
        "Lurker in Devouring Dark",
        "Monarch of the Fey Courts",
        "Reveler in Lost Glee",
        "Seer",
        "Shepherd of Errant Winds",
        "Speaker in Sibilance",
        "Stalker in Darkened Boughs",
        "Steward of Stone and Fire",
        "Vanguard of Roaring Waters",
        "Witness to Ancient Battles",
    ],
    barbarian: [
        "Animal Instinct",
        "Armor of Fury",
        "Decay Instinct",
        "Dragon Instinct",
        "Elemental Instinct",
        "Fury Instinct",
        "Giant Instinct",
        "Heightened Senses",
        "Ligneous Instinct",
        "Spirit Instinct",
        "Superstition Instinct",
    ],
    bard: [
        "Polymath",
        "Trickster",
        "Warrior",
    ],
    champion: [
        "Champion's Aura",
        "Deific Weapon",
        "Grandeur",
        "Iniquity",
        "Justice",
        "Liberation",
        "Martial Weapon Mastery",
        "Obedience",
        "Redemption",
    ],
    cleric: [
        "Anathema (Cleric)",
        "Cloistered Cleric",
        "Fifth Doctrine (Cloistered Cleric)",
        "Fifth Doctrine (Warpriest)",
        "Final Creed",
        "Final Doctrine (Cloistered Cleric)",
        "Final Doctrine (Warpriest)",
        "First Doctrine (Cloistered Cleric)",
        "First Doctrine (Warpriest)",
        "Fourth Doctrine (Cloistered Cleric)",
        "Fourth Doctrine (Warpriest)",
        "Greater Creed",
        "Initial Creed",
        "Lesser Creed",
        "Major Creed",
        "Moderate Creed",
        "Second Doctrine (Cloistered Cleric)",
        "Second Doctrine (Warpriest)",
        "Third Doctrine (Cloistered Cleric)",
        "Third Doctrine (Warpriest)",
        "True Creed",
    ],
    druid: [
        "Animal Order",
        "Cultivation Order",
        "Druid Weapon Expertise",
        "Flame Order",
        "Leaf Order",
        "Spore Order",
        "Stone Order",
        "Storm Order",
        "Untamed Order",
        "Wave Order",
    ],
    exemplar: [
        "Bands of Imprisonment",
        "Barrow's Edge",
        "Born of the Bones of the Earth",
        "Dancer in the Seasons",
        "Eye-Catching Spot",
        "Fetching Bangles",
        "Gaze Sharp as Steel",
        "Gleaming Blade",
        "Hands of the Wildling",
        "Healer of the World",
        "Horn of Plenty",
        "Mirrored Aegis",
        "Mortal Harvest",
        "Noble Branch",
        "Of Verse Unbroken",
        "Peerless under Heaven",
        "Pelt of the Beast",
        "Plunderer of the Hive's Riches",
        "Restless as the Tide",
        "Scar of the Survivor",
        "Shadow Sheath",
        "Skin Hard as Horn",
        "Skybearer's Belt",
        "Starshot",
        "Teacher of Heroes",
        "The Cunning",
        "The Deft",
        "The Last Ruler",
        "The Proud",
        "The Radiant",
        "Thief of Moonlight",
        "Thousand-League Sandals",
        "Titan's Breaker",
        "Trespasser In Death's Realm",
        "Unfailing Bow",
        "Victor's Wreath",
        "Whose Cry is Thunder",
    ],
    gunslinger: [
        "Evasion",
        "Way of the Drifter",
        "Way of the Pistolero",
        "Way of the Sniper",
        "Way of the Triggerbrand",
        "Way of the Vanguard",
    ],
    investigator: [
        "Alchemical Sciences Methodology",
        "Empiricism Methodology",
        "Forensic Medicine Methodology",
        "Greater Resolve",
        "Interrogation Methodology",
    ],
    kineticist: [
        "All-Consuming Hunger",
        "Encroaching Presence",
        "Fungal Rot",
        "Gate Junction",
        "Life-Draining",
    ],
    magus: [
        "Inexorable Iron",
        "Laughing Shadow",
        "Resurgent Maelstrom",
        "Sparkling Targe",
        "Starlit Span",
        "Twisting Tree",
    ],
    monk: [
        "Ki Spells",
    ],
    oracle: [
        "Ashes",
        "Battle",
        "Blight",
        "Bones",
        "Curse of Ancestral Meddling",
        "Curse of Creeping Ashes",
        "Curse of Engulfing Flames",
        "Curse of Inclement Headwinds",
        "Curse of Inevitable Rot",
        "Curse of Outpouring Life",
        "Curse of Torrential Knowledge",
        "Curse of Turbulent Moments",
        "Curse of the Living Death",
        "Curse of the Mortal Warrior",
        "Curse of the Sky's Call",
        "Flames",
        "Life",
        "Lore",
        "Time",
    ],
    psychic: [
        "Emotional Acceptance",
        "Gathered Lore",
        "Precise Discipline",
        "Psychic Weapon Expertise",
        "Wandering Reverie",
    ],
    ranger: [
        "Flurry",
        "Masterful Hunter (Flurry)",
        "Masterful Hunter (Outwit)",
        "Masterful Hunter (Precision)",
        "Second Skin",
        "Warden Spells",
    ],
    rogue: [
        "Debilitating Strike",
    ],
    sorcerer: [
        "Bloodline: Aberrant",
        "Bloodline: Aesir",
        "Bloodline: Angelic",
        "Bloodline: Demonic",
        "Bloodline: Diabolic",
        "Bloodline: Draconic",
        "Bloodline: Elemental",
        "Bloodline: Fey",
        "Bloodline: Genie",
        "Bloodline: Hag",
        "Bloodline: Harrow",
        "Bloodline: Imperial",
        "Bloodline: Nymph",
        "Bloodline: Phoenix",
        "Bloodline: Psychopomp",
        "Bloodline: Shadow",
        "Bloodline: Undead",
        "Bloodline: Wyrmblessed",
    ],
    summoner: [
        "Anger Phantom Eidolon",
        "Beast Eidolon",
        "Construct Eidolon",
        "Devotion Phantom Eidolon",
        "Dragon Eidolon",
        "Fey Eidolon",
        "Plant Eidolon",
        "Psychopomp Eidolon",
        "Swarm Eidolon",
        "Undead Eidolon",
        "Unlimited Signature Spells",
    ],
    swashbuckler: [
        "Braggart",
        "Weapon Expertise (Swashbuckler)",
        "Wit",
    ],
    witch: [
        "Choir Politic",
        "Devourer of Decay",
        "Hex Spells",
        "Lesson of Bargains",
        "Lesson of Calamity",
        "Lesson of Death",
        "Lesson of Decay",
        "Lesson of Dreams",
        "Lesson of Elements",
        "Lesson of Favors",
        "Lesson of Life",
        "Lesson of Memory",
        "Lesson of Mischief",
        "Lesson of Protection",
        "Lesson of Renewal",
        "Lesson of Shadow",
        "Lesson of Snow",
        "Lesson of Vengeance",
        "Lesson of Vows",
        "Lesson of the Flock",
        "Lesson of the Frozen Queen",
        "Lesson of the Shark",
        "Mosquito Witch",
        "Ripple in the Deep",
        "Silence in Snow",
        "Spinner of Threads",
        "Starless Shadow",
        "The Inscribed One",
        "The Unseen Broker",
        "Whisper of Wings",
        "Wilding Steward",
        "Witch Lessons",
    ],
    wizard: [
        "Elemental School",
        "Envy",
        "Experimental Spellshaping",
        "Gluttony",
        "Greed",
        "Improved Familiar Attunement",
        "Lust",
        "Pride",
        "Red Mantis Magic School",
        "School of Ars Grammatica",
        "School of Battle Magic",
        "School of Civic Wizardry",
        "School of Gates",
        "School of Kalistrade",
        "School of Magical Technologies",
        "School of Mentalism",
        "School of Protean Form",
        "School of Rooted Wisdom",
        "School of Thassilonian Rune Magic",
        "School of Unified Magical Theory",
        "School of the Boundary",
        "School of the Reclamation",
        "Sloth",
        "Spell Blending",
        "Spell Substitution",
        "Staff Nexus",
        "War Magic",
        "Wizard Weapon Expertise",
        "Wrath",
    ],
};

/**
 * Come sopra, lotto D2 (seconda tranche): 25 privilegi che le correzioni del lotto N2 hanno messo in lista dopo la prima consegna
 * (rese già presenti nell'app: epiteti, stili, eidolon, patroni, misteri…). Chiave = file di `classFeatureDescriptionsIt/`.
 */
const EMBEDDED_CLASS_FEATURE_NAMES_D2B: Record<string, string[]> = {
    animist: ['Custodian of Groves and Gardens', 'Liturgist', 'Shaman'],
    // Enigma e Maestro: nome dei manuali italiani dal 2026-12-22 (prima restavano in inglese, e con loro la descrizione)
    bard: ['Zoophonia', 'Enigma', 'Maestro'],
    champion: ['Desecration'],
    cleric: ['Warpriest'],
    exemplar: ['The Brave', 'The Mournful'],
    magus: ['Aloof Firmament', 'Unfurling Brocade'],
    oracle: ['Ancestors', 'Cosmos', 'Tempest'],
    ranger: ['Outwit', 'Precision'],
    summoner: ['Angel Eidolon', 'Demon Eidolon', 'Elemental Eidolon'],
    swashbuckler: ['Battledancer', 'Fencer', 'Gymnast', 'Rascal'],
    witch: ["Faith's Flamekeeper", 'Paradox of Opposites', 'The Resentment', 'Patron Theme'],
    // ultime rese decise dall'utente nel lotto N2 (descrizione da tradurre)
    _comuni: ['Alertness'],
    kineticist: ['Desynchronized Motions', 'Energetic Meltdown', 'Strained Metabolism'],
    wizard: ['Cascade Bearers', 'Emerald Boughs', 'Rain-Scribes', 'Tempest-Sun Mages'],
};

interface FileData {
    key: string;
    descriptions: Record<string, string>;
    pending: readonly string[];
    exceptions: FeatureTestExceptions;
}

const modules = import.meta.glob<Record<string, unknown>>('./classFeatureDescriptionsIt/*.ts', { eager: true });
const files: FileData[] = Object.entries(modules).flatMap(([path, mod]) => {
    const key = path.replace(/^.*\//, '').replace(/\.ts$/, '');
    const find = <T>(suffix: string): T | undefined => {
        const name = Object.keys(mod).find(n => n.endsWith(suffix));
        return name ? (mod[name] as T) : undefined;
    };
    const descriptions = find<Record<string, string>>('_FEATURE_DESCRIPTIONS_IT');
    if (!descriptions || key === 'index') return [];
    return [{
        key,
        descriptions,
        pending: find<readonly string[]>('_PENDING_IT') ?? [],
        exceptions: find<FeatureTestExceptions>('_TEST_EXCEPTIONS') ?? {},
    }];
}).sort((a, b) => a.key.localeCompare(b.key));

/** Nome mostrato -> {nome file Foundry, classi}. I privilegi condivisi e gli alias di nome vivono in `_comuni`. */
function expectedNamesByFile(): Record<string, string[]> {
    const byName = new Map<string, { classes: Set<string>; aliased: boolean }>();
    for (const c of classes) {
        for (const f of c.features) {
            const entry = byName.get(f.name) ?? { classes: new Set<string>(), aliased: false };
            entry.classes.add(c.name);
            if (f.sourceName) entry.aliased = true;
            byName.set(f.name, entry);
        }
    }
    const result: Record<string, string[]> = { _comuni: [], _concesse: [] };
    for (const [name, entry] of byName) {
        if (!sourceDescription(name)) continue; // nessuna descrizione EN da tradurre
        const target = entry.classes.size > 1 || entry.aliased ? '_comuni' : [...entry.classes][0].toLowerCase();
        (result[target] ??= []).push(name);
    }
    for (const name of GRANTED_CLASS_FEATURE_NAMES) {
        if (!byName.has(name)) result._concesse.push(name);
    }
    for (const name of THAUMATURGE_IMPLEMENT_FEATURE_NAMES) {
        if (!byName.has(name) && getClassFeatureByName(name)?.description) (result.thaumaturge ??= []).push(name);
    }
    for (const [file, names] of [...Object.entries(EMBEDDED_CLASS_FEATURE_NAMES), ...Object.entries(EMBEDDED_CLASS_FEATURE_NAMES_D2), ...Object.entries(EMBEDDED_CLASS_FEATURE_NAMES_D2B)]) {
        for (const name of names) {
            if (!byName.has(name) && getClassFeatureByName(name)?.description) (result[file] ??= []).push(name);
        }
    }
    return result;
}

/** Descrizione EN Foundry di un nome mostrato (risolve gli alias tramite sourceName). */
function sourceDescription(name: string): string {
    for (const c of classes) {
        const f = c.features.find(x => x.name === name);
        if (f) return getClassFeatureByName(f.sourceName ?? f.name)?.description ?? '';
    }
    return getClassFeatureByName(name)?.description ?? '';
}

/** Estrae le annotazioni Foundry (anche con parentesi quadre annidate): `@Tag[...]` e `[[/cmd ...]]`. */
function annotations(html: string): string[] {
    const found: string[] = [];
    const tagRe = /@(UUID|Template|Localize|Damage|Check)\[/g;
    let m: RegExpExecArray | null;
    while ((m = tagRe.exec(html))) {
        let depth = 1;
        let i = tagRe.lastIndex;
        while (i < html.length && depth > 0) {
            if (html[i] === '[') depth++;
            else if (html[i] === ']') depth--;
            i++;
        }
        // UUID: conta solo il target (l'etichetta {...} si traduce); gli altri tag: il contenuto intero
        found.push(`@${m[1]}[${html.slice(tagRe.lastIndex, i - 1)}]`);
        tagRe.lastIndex = i;
    }
    for (const r of html.matchAll(/\[\[\/\w+ [^\]]*?(?:\[[^\]]*\][^\]]*?)*\]\]/g)) found.push(r[0]);
    return found.sort();
}

/** Testo puro: niente tag HTML, annotazioni sostituite dalla sola etichetta `{...}` (o rimosse). */
function plainText(html: string, keepLabels: boolean): string {
    let out = html.replace(/@Embed\[[^\]]*\](?:\{[^}]*\})?/g, ' '); // gli id degli embed non sono testo (contengono cifre)
    out = out.replace(/@(?:UUID|Template|Localize|Damage|Check)\[(?:[^[\]]|\[[^\]]*\])*\](?:\{([^}]*)\})?/g, (_m, label?: string) => (keepLabels && label ? label : ' '));
    out = out.replace(/\[\[\/\w+ [^\]]*?(?:\[[^\]]*\][^\]]*?)*\]\](?:\{([^}]*)\})?/g, (_m, label?: string) => (keepLabels && label ? label : ' '));
    out = out.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ');
    return out.replace(/\s+/g, ' ').trim();
}

const BLOCK_TAGS = ['p', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'h1', 'h2', 'h3', 'h4', 'hr'];
function blockTagCounts(html: string): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const tag of BLOCK_TAGS) counts[tag] = (html.match(new RegExp(`<${tag}(?=[\\s>/])`, 'gi')) ?? []).length;
    return counts;
}

/** Token numerici (dadi inclusi) del testo puro senza annotazioni ne' etichette; "10th"/"10°" -> "10". */
function numberTokens(html: string): string[] {
    return (plainText(html, false).match(/\d+(?:d\d+)?/gi) ?? []).map(t => t.toLowerCase()).sort();
}

/** Parole-spia inglesi (esclusi i termini che esistono anche in italiano, come "slot"). */
const ENGLISH_MARKERS = /\b(you|your|the|and|of|spell|spells|feat|feats|rank|ranks|level|levels|when|which|that|this|with|each|any|must|can|also|if|are|is|have|has|from|they|their|its|than|then|into|for|by)\b/i;
const FORBIDDEN_GLOSSARY: Array<[RegExp, string]> = [
    [/\bslot di incantesim/i, "'slot di incantesimo' (usa 'slot incantesimo')"],
    [/\blivell[oi] di incantesim/i, "'livello di incantesimo' (usa 'grado')"],
    [/\bEredit[àa]\b/, "'Eredità' (usa 'Lignaggio' per heritage, 'Retaggio' per lineage)"],
    [/\btiri? di salvezza\b/i, "'tiro di salvezza' (usa 'tiro salvezza')"],
];

const expected = expectedNamesByFile();
const requireComplete = process.env.CF_REQUIRE_COMPLETE === '1';

describe('parita EN/IT delle descrizioni dei privilegi di classe (un file per classe)', () => {
    it('la struttura copre 29 classi + _comuni + _concesse', () => {
        expect(files.map(f => f.key)).toEqual([...classes.map(c => c.name.toLowerCase()), '_comuni', '_concesse'].sort((a, b) => a.localeCompare(b)));
    });

    it('i privilegi degli implementi del Taumaturgo (11 implementi + 33 benefici) sono tutti attesi in thaumaturge.ts', () => {
        expect(THAUMATURGE_IMPLEMENT_FEATURE_NAMES).toHaveLength(44);
        for (const name of THAUMATURGE_IMPLEMENT_FEATURE_NAMES) expect(expected.thaumaturge, name).toContain(name);
    });

    it("gli @Embed dei privilegi degli implementi puntano a privilegi esistenti e restano gli stessi dell'EN (salvo l'id del Paragone dell'Amuleto, che l'EN rimanda per errore all'Adepto)", () => {
        const embedIds = (html: string) => [...html.matchAll(/@Embed\[Compendium\.pf2e\.classfeatures\.Item\.(\w+)/g)].map(m => m[1]);
        const th = files.find(f => f.key === 'thaumaturge')!;
        for (const name of THAUMATURGE_IMPLEMENT_FEATURE_NAMES) {
            const itIds = embedIds(th.descriptions[name] ?? '');
            for (const id of itIds) expect(getClassFeatureById(id), `${name}: ${id}`).toBeTruthy();
            const enIds = embedIds(sourceDescription(name));
            if (name === 'Amulet') {
                expect(itIds).toEqual([enIds[0], enIds[1], 'BdIlZ73jdXg7kQ5G']);
                expect(getClassFeatureById('BdIlZ73jdXg7kQ5G')?.name).toBe('Paragon Benefit (Amulet)');
            } else expect(itIds, name).toEqual(enIds);
        }
    });

    it('nessuna chiave tradotta compare in due file con testo diverso', () => {
        const seen = new Map<string, { key: string; text: string }>();
        const errors: string[] = [];
        for (const f of files) {
            for (const [name, text] of Object.entries(f.descriptions)) {
                const prev = seen.get(name);
                if (prev && prev.text !== text) errors.push(`${name}: testi diversi in ${prev.key} e ${f.key}`);
                seen.set(name, { key: f.key, text });
            }
        }
        expect(errors).toEqual([]);
    });

    it('i nomi dei privilegi concessi da talenti esistono nei dati', () => {
        for (const name of GRANTED_CLASS_FEATURE_NAMES) expect(getClassFeatureByName(name)?.description, name).toBeTruthy();
    });

    it('gli alias di nome (Deity, Hexes, Vigilant Senses, ...) hanno una descrizione EN risolta', () => {
        const aliased = ['(Choice) Greater Field Discovery', 'Deity', 'Greater Weapon Specialization (Level 15)', 'Vigilant Senses', 'Incredible Senses', 'Light Armor Mastery (Level 19)', 'Debilitating Strikes', 'Hexes'];
        for (const name of aliased) expect(sourceDescription(name).length, name).toBeGreaterThan(50);
    });

    // Aveva due rese («Superiore» e «Maggiore») tra nomi dei privilegi, descrizioni e note: docs/GLOSSARIO-IT.md
    it('Greater Field Discovery ha una sola resa italiana: «Scoperta di Campo Superiore»', () => {
        const names = Object.entries(classFeatureNamesIt).filter(([name]) => name.includes('Greater Field Discovery'));
        expect(names.length).toBeGreaterThanOrEqual(6);
        for (const [name, nameIt] of names) expect(nameIt, name).toContain('Scoperta di Campo Superiore');
        const texts = [CLASS_FEATURE_DESCRIPTIONS_IT, FOUNDRY_SPEC_DESCRIPTIONS_IT, itDict as Record<string, string>]
            .flatMap(source => Object.entries(source));
        expect(texts.filter(([, text]) => text.includes('Scoperta di Campo Maggiore')).map(([key]) => key)).toEqual([]);
    });

    it.runIf(requireComplete)('(CF_REQUIRE_COMPLETE) nessun privilegio ancora da tradurre', () => {
        expect(files.flatMap(f => f.pending.map(n => `${f.key}: ${n}`))).toEqual([]);
    });

    for (const { key, descriptions, pending, exceptions } of files) describe(`file:${key}`, () => {
        const expectedNames = expected[key] ?? [];

        it('copertura: ogni privilegio atteso e\' tradotto oppure nella lista PENDING (mai in entrambe, mai in nessuna)', () => {
            const translated = Object.keys(descriptions);
            const missing = expectedNames.filter(n => !translated.includes(n) && !pending.includes(n));
            const both = pending.filter(n => translated.includes(n));
            const unknownPending = pending.filter(n => !expectedNames.includes(n));
            const duplicatedPending = pending.filter((n, i) => pending.indexOf(n) !== i);
            expect({ missing, both, unknownPending, duplicatedPending }).toEqual({ missing: [], both: [], unknownPending: [], duplicatedPending: [] });
        });

        it('chiavi valide: ogni traduzione corrisponde a un privilegio di questo file', () => {
            expect(Object.keys(descriptions).filter(n => !expectedNames.includes(n))).toEqual([]);
        });

        it('le eccezioni dichiarate riguardano privilegi tradotti e hanno una motivazione', () => {
            const errors = Object.entries(exceptions)
                .filter(([name, ex]) => !(name in descriptions) || !ex.reason?.trim())
                .map(([name]) => name);
            expect(errors).toEqual([]);
        });

        for (const [name, text] of Object.entries(descriptions)) {
            it(`${name}: parita' con la descrizione EN`, () => {
                const en = sourceDescription(name) || getClassFeatureByName(name)?.description || '';
                const ex = exceptions[name];
                const errors: string[] = [];

                if (!en) errors.push('descrizione EN assente: chiave non valida');
                if (!text.trim() || text !== text.trim()) errors.push('valore vuoto o con spazi ai bordi');

                const enAnn = annotations(en);
                const itAnn = annotations(text);
                if (ex?.localize) {
                    // il testo EN e' fatto solo di @Localize: l'IT deve averli espansi (nessun segnaposto residuo)
                    if (enAnn.some(a => !a.startsWith('@Localize['))) errors.push(`eccezione localize: l'EN contiene anche annotazioni diverse da @Localize ${JSON.stringify(enAnn)}`);
                    if (itAnn.length) errors.push(`@Localize non espansi: ${JSON.stringify(itAnn)}`);
                } else if (JSON.stringify(enAnn) !== JSON.stringify(itAnn)) errors.push(`annotazioni diverse:\n  EN ${JSON.stringify(enAnn)}\n  IT ${JSON.stringify(itAnn)}`);

                const enTags = blockTagCounts(en);
                const itTags = blockTagCounts(text);
                for (const tag of BLOCK_TAGS) if (enTags[tag] !== itTags[tag]) errors.push(`tag <${tag}>: EN ${enTags[tag]}, IT ${itTags[tag]}`);

                if (!ex?.numbers) {
                    const enNum = numberTokens(en);
                    const itNum = numberTokens(text);
                    if (JSON.stringify(enNum) !== JSON.stringify(itNum)) errors.push(`token numerici diversi:\n  EN ${enNum.join(' ')}\n  IT ${itNum.join(' ')}`);
                }

                const itPlain = plainText(text, false);
                if (!ex?.english) {
                    const spy = itPlain.match(ENGLISH_MARKERS);
                    if (spy) errors.push(`parola inglese residua: "${spy[0]}"`);
                }

                for (const [re, label] of FORBIDDEN_GLOSSARY) if (re.test(itPlain)) errors.push(`glossario: ${label}`);
                if (/\brank\b/i.test(plainText(en, false)) && !/\bgrad[oi]\b/i.test(itPlain)) errors.push("l'EN dice 'rank' ma l'IT non usa 'grado' (incantesimi e competenza)");

                if (!ex?.length) {
                    const ratio = plainText(text, true).length / Math.max(1, plainText(en, true).length);
                    if (ratio < 0.8 || ratio > 1.7) errors.push(`rapporto di lunghezza IT/EN ${ratio.toFixed(2)} fuori da 0.8-1.7`);
                }

                expect(errors, `${key}/${name}`).toEqual([]);
            });
        }
    });
});
