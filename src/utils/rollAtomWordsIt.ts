/**
 * Italiano delle condizioni «solo se: …» (lotto 2G, T05): le parole APPROVATE dall'utente in docs/report/proposte-nomi-fix.md, 2c.
 * La chiave è l'atomo INTERO (senza «not:»), mai il solo ultimo pezzo: la stessa parola cambia resa col contesto («ally» come origine
 * è «da un alleato», «dead» con Ricordare Conoscenze è «creatura morta», «shields» e «stars» sono presagi dell'Harrow).
 * Per gli atomi con un'etichetta («action:», «inflicts:», «origin:trait:»…) il valore è il solo nome: l'etichetta resta davanti.
 * Traduzioni non ufficiali. In inglese l'atomo resta reso a parole come prima.
 */

import { SITUATION_ROW_NAMES_IT } from '../data/situationRowNamesIt';
import { SLUG_WORDS } from './rollAtomWordsItSlugs';

/** Più atomi con la stessa resa */
const same = (name: string, ...atoms: string[]): Record<string, string> => Object.fromEntries(atoms.map(a => [a, name]));

/** Parole che l'app aveva già (o approvate prima), solo collegate al loro atomo */
const EXISTING: Record<string, string> = {
    ...same('Iniziativa', 'initiative', 'check:type:initiative', 'check:statistic:initiative'),
    ...same('livello', 'target:level', 'origin:level', 'parent:level', 'parent:origin:level'),
    'forced-movement': 'movimento forzato',
    'item:damage:type:bludgeoning': 'contundente',
    ...Object.fromEntries(['deflecting-wave', 'draconic-benefactor:breath-damage', 'draconic-resistance', 'dragon-breath-damage',
        'elemental-instinct:damage', 'elemental-instinct:evolution', 'offensive-boost', 'weapon-innovation:damage:type'].flatMap(prefix => [
        [`${prefix}:bludgeoning`, 'contundente'], [`${prefix}:piercing`, 'perforante'], [`${prefix}:slashing`, 'tagliente'],
    ])),
    'item:material:abysium': 'Abisio',
    'item:material:dawnsilver': "Argento dell'Alba",
    'item:material:djezet': 'Djezet',
    'item:material:inubrix': 'Inubrix',
    'item:material:noqual': 'Noqual',
    'item:material:keep-stone': 'Pietra della Rocca',
    'item:material:sovereign-steel': 'Acciaio Sovrano',
    'action:battle-medicine': 'Medicina di Combattimento',
    'inflicts:paralysis': 'Paralisi',
    ...same('Psicopompo', 'blood-magic:psychopomp', 'second-blood-magic:psychopomp', 'target:trait:psychopomp'),
    ...same('Megera', 'blood-magic:hag', 'second-blood-magic:hag', 'origin:trait:hag'),
    'harrow-omen:shields': 'Scudi',
    'harrow-omen:stars': 'Stelle',
    ...same('Velocità', 'speed', 'awakening:propulsive-leap:speed', 'awakening:high-speed-regeneration:speed'),
    'target:mark:ride-them-down': 'Lancia del Comandante di Cavalleria',
    'item:slug:sunlight-healing': 'Guarigione alla Luce del Sole',
    'sunlight-healing': 'Guarigione alla Luce del Sole',
    'spell-effect:tongues': 'Lingua Primeva',
    tongues: 'Lingua Primeva',
    ...same('Lupo', 'target:wolf', 'target:tag:wolf', 'animal-instinct:wolf'),
    ...same('Pipistrello', 'target:tag:bat', 'animal-instinct:bat'),
    ...same('Fiuto', 'beastkin-senses:scent', 'natural-senses:scent'),
    ...same('Taglia', 'size', 'origin:size', 'item:area:size'),
    'proficiency:expert': 'esperto',
    'proficiency:master': 'maestro',
    'proficiency:legendary': 'leggendario',
    ...same('Armatura', 'armor', 'item:type:armor'),
    'target:goblin-dog': 'Cane dei Goblin',
    'target:riding-dog': 'Cane da Sella',
    'target:trait:dinosaur': 'Dinosauro',
    'target:trait:demon': 'Demone',
    'origin:trait:demon': 'Demone',
    'target:trait:devil': 'Diavolo',
    'origin:trait:devil': 'Diavolo',
    hazard: 'pericolo',
    ...same('Volontà', 'will', 'check:statistic:will', 'blessing-of-defiance-save:will', 'breath-of-the-dragon:will',
        'self:path-to-perfection:will', 'third-path-to-perfection:will'),
    'check:statistic:base:perception': 'Percezione',
    ...same('pietra', 'target:trait:stone', 'awakening:tectonic-stomp:stone'),
    stonework: 'muratura',
    'unusual-stonework': 'muratura insolita',
    'time:day': 'giorno',
    ...same('terra', 'speed:land', 'animal-swiftness:land'),
    'item:tag:object': 'oggetto',
    'primary-check': 'tiro primario',
    'secondary-check': 'tiro secondario',
    ...same('tiro salvezza', 'check:type:saving-throw', 'guided-by-the-stars:saving-throw'),
    'action:trick-magic-item': 'Ingannare Oggetti Magici',
    'action:reverse-engineer': 'Ingegnerizzare a Ritroso',
    'action:dance-of-intercession': "Danza dell'Intercessione",
    'action:divine-disharmony': 'Disonanza Divina',
    'action:engulf': 'Inglobare',
    'action:bon-mot': 'Battuta Pungente',
    'item:slug:eldritch-nails': 'Unghie occulte',
    'item:tag:witchs-armaments': 'Armamenti del Fattucchiere',
    ...same('visione crepuscolare', 'beastkin-senses:low-light-vision', 'bloodline-mutation-sense:low-light-vision', 'natural-senses:low-light-vision'),
    'target:concealable-tools': 'Attrezzi da Ladro (Nascondibili)',
    'calvarys-commander-lance': 'Lancia del Comandante di Cavalleria',
    'weapon-of-false-illusions': 'Arma delle False Ferite',
};

/** Parole composte da quelle dell'app (approvate) */
const COMPOSED: Record<string, string> = {
    ...same('Resistenza', 'bloodline-mutation-benefit:resistance', 'junction:air:resistance', 'junction:earth:resistance',
        'junction:fire:resistance', 'junction:metal:resistance', 'junction:water:resistance', 'junction:wood:resistance'),
    ...same('innato', 'spellcasting:innate', 'spellcasting:category:innate'),
    ...same('persistente', 'damage:category:persistent', 'potent-nectar:persistent', 'awakening:rotten-slurry:persistent'),
    'beastkin-greater-senses:echo-imprecise': 'ecolocalizzazione imprecisa',
    'beastkin-greater-senses:echo-precise': 'ecolocalizzazione precisa',
    'beastkin-greater-senses:tremor-imprecise': 'percezione tellurica imprecisa',
    'beastkin-greater-senses:tremor-precise': 'percezione tellurica precisa',
    'knights-repair': 'riparazione col Kit di Manutenzione del Cavaliere',
    'hoax-hunter': 'col Kit del Cacciatore di Bufale',
    'activate-the-owl': 'attivi Il Gufo',
    'marked-for-death': 'marchiato per la morte',
    'origin:effect:exalted-reaction-desecrator': 'Reazione Esaltata del dissacratore',
};

/** Frasi nuove (approvate) */
const NEW_PHRASES: Record<string, string> = {
    'identify-celestial-body': 'identificare un corpo celeste',
    'secondary-caster': 'incantatore secondario',
    'notice-falsehoods': 'accorgersi delle menzogne',
    'origin:trait:environmental': 'ambientale',
    // Mutageno Pallestesico
    'using-echolocation': "usi l'ecolocalizzazione",
    'using-tremorsense': 'usi la percezione tellurica',
    'action:retch': 'vomitare',
    'action:lift-heavy-object': 'sollevare un oggetto pesante',
    'origin:ally': 'da un alleato',
    orating: 'orazione',
    'performing-comedy': 'recitando una commedia',
    ...same('afflizione', 'affliction', 'item:type:affliction'),
    'has-sarangay-head-gem': 'Gemma della Fronte',
    'religious-rite': 'rito religioso',
    'contact-in-settlement': "contatto nell'insediamento",
    ...same('luce intensa', 'bright-light', 'lighting:bright-light'),
    'dim-light': 'penombra',
    'same-affiliation': 'stessa affiliazione',
    jewelry: 'gioielleria',
    metalworking: 'lavorazione dei metalli',
    'tiefling-version-of-self': 'la tua versione tiefling',
    'associated-business': 'attività collegata',
    'action:identify': 'identificare',
    'affected-by-mental-spell': "sotto l'effetto di un incantesimo mentale",
    'same-scale-type': 'stesso tipo di scaglie',
    'dead-body': 'cadavere',
    distance: 'da lontano',
    'target:tag:reptile': 'rettile',
    'target:pony': 'pony',
    'target:tag:rat': 'ratto',
    'target:tag:non-sapient-dragon': 'drago non senziente',
    'using-physiology': 'usando la fisiologia',
    'self-activated': 'attivato da te',
    'decipher-writing-contract': 'decifrare un contratto',
    'heroic-scion:ally-servant-of-nemesis': 'alleato di un servitore della nemesi',
    'member-of-your-faith': 'fedele della tua religione',
    'while-squeezing': 'mentre ti infili',
    'impersonate-self': 'impersonare te stesso',
    'impersonate-human-self': 'impersonare la tua versione umana',
    'not-a-half-elf': 'senza spacciarti per mezzelfo',
    // Vie Tradizionali (Traditional Ways): «prove … legate a Kyonin o agli elfi che vi abitano» (feats.it.json); lotto fix-materiali-it
    'kyonin-elves': 'legata a Kyonin o ai suoi elfi',
    'using-stars': 'orientandoti con le stelle',
    'target:contents': 'il contenuto',
    'night-time': 'di notte',
    'can-see-stars': 'vedi le stelle',
    readied: "pronto all'uso",
    'target:dead': 'creatura morta',
    'minute-details': 'dettagli minuti',
    'details-at-a-distance': 'dettagli da lontano',
    'alchemical-vapors': 'vapori alchemici',
    'target:marked-creature': 'creatura segnata',
    'playing-other-than-spurned-lute': 'suoni qualcosa di diverso dal Liuto Rifiutato',
    'designated-offender': 'colpevole designato',
    'missing-person': 'persona scomparsa',
    'second-identity': 'seconda identità',
    'same-language': 'stessa lingua',
    'dongun-ally': 'alleato di Dongun',
    'avoid-disarm': 'contro Disarmare',
    'with-subsist': 'con Sussistere',
    'demoralized-by-you': 'demoralizzato da te',
    'known-liar': 'bugiardo noto',
    'damaging-effect': 'effetto che infligge danni',
    'own-blood': 'il tuo sangue',
    'using-the-chair': 'usando la sedia',
    'target:trait:possessed': 'posseduto',
    'related-to-yig': 'legato a Yig',
    'target:deity:slug:droskar': 'Droskar',
    'enemy-of-taargick': 'nemico di Taargick',
    'ally-of-taargick': 'alleato di Taargick',
    ...same('cibo', 'item:tag:food', 'item:tag:alchemical-food'),
    'item:tag:drink': 'bevanda',
    'accurate-reading': 'lettura accurata',
    'act-against-will': 'agire contro la propria volontà',
    'curved-bolt': 'quadrello curvo',
    ...same('da un nemico', 'origin:enemy', 'destructive-vengeance:enemy'),
    'mystic-strike': 'Colpo Mistico',
    'aqueous-dragonblood:existing-swim-speed': 'hai già una Velocità di nuoto',
    'aqueous-dragonblood:no-swim-speed': 'non hai una Velocità di nuoto',
    'summiting-dragonblood:existing-climb-speed': 'hai già una Velocità di scalata',
    'summiting-dragonblood:no-climb-speed': 'non hai una Velocità di scalata',
    'feature:divine-smite': 'Castigo Divino',
    'climbing-cavern-wall-or-tree': 'scalando una parete di caverna o un albero',
    'target:tag:alghollthu': 'alghollthu',
    alghollthu: 'alghollthu',
    'target:tag:alghollthu-servant': 'servitore degli alghollthu',
    'target:disguised': 'travestito',
    'involves-vigor': 'prova che richiede vigore',
    ...same('unghie', 'witchs-armaments:nails', 'wild-witchs-armaments:nails'),
    'origin:tag:outer-rifts': 'Squarci Esterni',
    // Spiritello Kanchil (QA n264 W F1): le parole della descrizione italiana del retaggio (heritageDescriptionsItParts)
    'to-avoid-danger': 'per evitare un pericolo o una punizione',
};

/** Testi al posto di tre etichette interne dei dati (approvati dall'utente il 2026-11-30, glossario) */
const REWRITTEN: Record<string, string> = {
    // Mutageno Sereno: la penalità alla CD vale per i soli incantesimi offensivi
    'serene-mutagen-dc-penalty': 'incantesimo offensivo',
    // Crudeltà Sgargiante: le azioni del proprio stile che danno panache
    'panache-granting': 'azione che dà panache',
    // Pugni di Diamante: il dado cresce solo per gli attacchi senz'armi che avevano già uno dei due tratti
    ...same("l'attacco aveva già Micidiale d10 o Impeto", 'diamond-fists-dice-upgrade', 'item:tag:diamond-fists-dice-upgrade'),
};

/**
 * Condizioni scritte a mano dei buff dell'immanenza dell'Esemplare (`exemplarImmanence.ts`, `add(…, condition)`): frasi composte solo da
 * termini già nell'app (azioni di translations.ts, «attacchi a distanza / in mischia»), nessun termine nuovo (QA g2 FL-2).
 */
const EXEMPLAR_IMMANENCE: Record<string, string> = {
    'against ranged attacks': 'contro gli attacchi a distanza',
    'against melee attacks (enemies take -1 to melee attack rolls against you)': 'contro gli attacchi in mischia (i nemici hanno −1 ai tiri per colpire in mischia contro di te)',
    'Disarm, Grapple, Shove or Trip (or saves to resist them)': 'Disarmare, Lottare, Spingere o Sbilanciare (o i tiri salvezza per resistervi)',
};

// I nomi approvati delle righe del pannello vincono: un atomo si chiama allo stesso modo nella riga e nella condizione (rollAtomRowNames.test.ts)
const WORDS: Record<string, string> = { ...EXISTING, ...COMPOSED, ...NEW_PHRASES, ...REWRITTEN, ...EXEMPLAR_IMMANENCE, ...SLUG_WORDS, ...SITUATION_ROW_NAMES_IT };

/** La resa approvata di un atomo intero (senza «not:»), `undefined` se non è in tabella */
export function rollAtomWordIt(atom: string): string | undefined {
    return Object.prototype.hasOwnProperty.call(WORDS, atom) ? WORDS[atom] : undefined;
}
