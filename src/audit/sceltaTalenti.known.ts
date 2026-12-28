/**
 * Difetti noti dell'audit delle scelte dei talenti (G10: C20, C21, C22; docs/report/audit-scelte-talenti.md). Codice dell'app non
 * toccato. Una chiave in più, in meno o con casi diversi fa diventare rosso l'audit.
 */
export interface TalentBug {
    id: string;
    severity: 'alta' | 'media' | 'bassa';
    title: string;
    /** chiave del risultato → casi */
    keys: Record<string, number>;
}

export const KNOWN_BUGS: TalentBug[] = [
    {
        id: 'ST-08', severity: 'media',
        title: 'Incantesimi qi esauriti: il selettore offre ancora il talento (in lista e selezionabile) anche se la copia nuova non ha più incantesimi da scegliere; atteso: non offerto, cioè assente o disattivato',
        keys: {
            'qi:offerto-senza-incantesimi:qi-spells': 1, 'qi:offerto-senza-incantesimi:advanced-qi-spells': 1,
            'qi:offerto-senza-incantesimi:master-qi-spells': 1, 'qi:offerto-senza-incantesimi:grandmaster-qi-spells': 1,
        },
    },
];

export const EXCEPTIONS: Array<{ reason: string; keys: Record<string, number> }> = [];

/** C21: talento → quante coppie origine / talento lo concedono senza che il piano avvisi (nel completo; nel normale una) */
export const KNOWN_SILENT: Record<string, number> = {};

/** ST-09, una riga per forma (la specie dell'origine che resta senza il suo talento) con le coppie contate, per modalità */
export const KNOWN_BLOCKED: Record<'normale' | 'completa', Record<string, number>> = {
    normale: {},
    completa: {},
};

/**
 * Quanto vede C20, a cricchetto (giro completo): i talenti con regole che aspettano la scelta, e tra loro quelli in cui, fatta la
 * scelta, almeno una di quelle regole si vede sulla scheda di prova. Negli altri «prima della scelta non agisce niente» è vero a
 * vuoto. Un talento provato in più o in meno, o un talento in più con regole che aspettano, fa diventare rosso l'audit.
 * Mortal Possibility e Sprite's Spark non sono fra i provati: sulla scheda di prova (umano senza abilità da maestro) la loro casella
 * non offre niente, e senza scelta le loro regole non agiscono. featChoicePending.test.ts prova a scelta fatta il Colpo di
 * Sprite's Spark e, per Mortal Possibility, il grado leggendario e il ritorno della riga (il bersaglio della riga resta il modello
 * `{item|…}-check`: difetto che c'era già, il pannello non risolve i bersagli dei talenti).
 */
// 256: Dandy Dedication non ha più la scelta del grado (errata, il grado lo dà la concessione curata): non ha regole che aspettano
export const KNOWN_WAITING = 256;
// Non sono qui bright-lion, lion-blade, magic-warrior e student-of-perfection (Dedizioni): da 1da65c5d8 la concessione curata
// (`up('@ownSkill')`, data/featSkillGrants.ts) addestra l'abilità scelta, quindi togliere la loro ActiveEffectLike non cambia niente.
// Effetto della scelta, e niente prima di farla: utils/dedizioniLoreFisse.test.ts
export const KNOWN_PROVEN: string[] = [
    'advanced-arcana', 'advanced-blood-potency', 'advanced-breakthrough', 'advanced-concoction', 'advanced-deduction', 'advanced-defender', 'advanced-devotion',
    'advanced-dogma', 'advanced-element-control', 'advanced-field-training', 'advanced-flair', 'advanced-fury', 'advanced-general-training', 'advanced-glory',
    'advanced-hunter\'s-trick', 'advanced-kata', 'advanced-maneuver', 'advanced-martial-magic', 'advanced-muse\'s-whispers', 'advanced-mysteries',
    'advanced-rune-magic', 'advanced-shooting', 'advanced-synergy', 'advanced-thaumaturgy', 'advanced-thoughtform', 'advanced-trickery', 'advanced-wilding',
    'advanced-witchcraft', 'aldori-duelist-dedication', 'ancestral-paragon', 'animal-senses', 'animal-swiftness', 'animist\'s-power', 'aqueous-dragonblood',
    'arcane-locomotion', 'archfiend-dedication', 'automaton-armament', 'basic-arcana', 'basic-blood-potency', 'basic-breakthrough', 'basic-concoction',
    'basic-death-dealing', 'basic-deduction', 'basic-defender', 'basic-devotion', 'basic-dogma', 'basic-field-training', 'basic-flair', 'basic-fury', 'basic-glory',
    'basic-hunter\'s-trick', 'basic-kata', 'basic-maneuver', 'basic-martial-magic', 'basic-muse\'s-whispers', 'basic-mysteries', 'basic-rune-magic',
    'basic-shooting', 'basic-synergy', 'basic-thaumaturgy', 'basic-thoughtform', 'basic-trickery', 'basic-wilding', 'basic-witchcraft', 'battle-harbinger-dedication',
    'beast-trainer', 'benefactor\'s-resistance', 'bestial-manifestation', 'bloodline-mutation', 'bloodrager-dedication', 'branched-tree-of-pain',
    'captain-dedication', 'captivator-dedication', 'ceremony-of-the-evened-hand', 'clan-lore', 'draconic-aspect', 'draconic-resistance',
    'dragonscaled-lore', 'dualborn', 'eldritch-researcher-dedication', 'elemental-existence', 'elemental-lore', 'elemental-wrath', 'eternity-incinerating-blaze',
    'eyes-of-night-midnight-illusionist', 'fighter-dedication', 'first-world-armaments', 'foxfire', 'general-training', 'gildedsoul', 'greater-animal-senses',
    'guerrilla-dedication', 'hardened-chassis', 'hellknight-signifer-preferment', 'hold-mark', 'infinite-blades-celestial-arrow', 'jalmeri-heavenseeker-dedication',
    'learn-by-watching', 'living-weapon', 'made-for-combat', 'magical-resistance','marshal-dedication',
    'mated-birds-in-paired-flight', 'metal-veined-strikes', 'molten-wit', 'monk-dedication', 'mortification', 'multifarious-muse',
    'natural-ambition', 'natural-senses', 'natural-skill', 'nephilim-lore', 'nephilim-resistance', 'officer\'s-education', 'pactbinder-dedication',
    'parallel-breakthrough', 'past-life', 'pirate-combat-training', 'pitborn', 'potent-nectar', 'precious-alloys', 'reinforced-skeleton', 'rogue-dedication',
    'runtsage', 'scion-of-many-planes', 'signature-synergy', 'signature-weapon', 'sister-of-the-golden-erinys-dedication', 'skill-training', 'social-purview',
    'specialty-crafting', 'spellmaster\'s-resilience', 'spiritual-awakening', 'sterling-dynamo-dedication',
    'sublime-mobility', 'summiting-dragonblood', 'swashbuckler-dedication', 'terrain-expertise', 'thaumaturge-dedication', 'tooth-and-claw', 'virtuosic-performer',
    'war-conditioning', 'weight-of-experience', 'werecreature-dedication', 'wisdom-from-another-life', 'witch\'s-armaments', 'wormskin',
];

/** Casi di C20 e C21 per modalità, confrontati con `!==`: nessuno (ST-07 e ST-09 chiusi dal lotto 1J) */
export const KNOWN_CASES = { normale: 0, completa: 0 };

/** Casi di C22 (selettore dei talenti): uguali nelle due modalità */
export const KNOWN_QI_CASES = 4;
