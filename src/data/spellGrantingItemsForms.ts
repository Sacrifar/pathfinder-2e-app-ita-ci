import type { ItemFormLimit, ItemSpellChoice, SpellGrantingItem } from './spellGrantingItems';

/**
 * Items that cast a polymorph spell of the battle-form catalog on whoever uses them (fix-oggetti-forme). The spell is a row of
 * the item (Innate tab, utils/itemGrantedSpellList.ts) and the Form tab offers its family under the 'item' source, only at the
 * item's rank and within its limit (utils/itemBattleForms.ts). It is never added to the known spells (`listOnly`).
 *
 * Rank: the one the description states; with none, the form's lowest rank (GM Core: «If no rank is listed … at its lowest rank»).
 * Carrying: invested items need the investiture; held items and consumables only need to be in the inventory, like wands and staves.
 * The other spells of the same items are listed with them (`also`). Spellhearts are read from their descriptions (spellhearts.ts).
 *
 * Staves, wands and scrolls are not here: their form spells are read from the item itself (utils/itemBattleForms.ts).
 * Items that name a form but do not cast it on the wielder are listed with their reason in spellGrantingItemsForms.census.test.ts.
 */

// Spell ids (Foundry _id, comment = slug)
const ANIMAL = 'wp09USMB3GIW1qbp'; // animal-form
const PEST = 'gfPjmG6Fe6D3MFjl'; // pest-form
const ELEMENTAL = '1K6AYGisvo9gqdhs'; // elemental-form
const PLANT = 'zCcfPS4y5SrZzU2x'; // plant-form
const DINOSAUR = 'KhM8MhoUgoUjBMIz'; // dinosaur-form (Pistol of Wonder)
const DRAGON = '5c692cCcTDXjSEzk'; // dragon-form
const SUMMON_ANIMAL = '4YnON9JHYqtLzccu'; // summon-animal
const SUMMON_ELEMENTAL = 'lpT6LotUaQPfinjj'; // summon-elemental
const SUMMON_PLANT = 'jSRAyd57kd4WZ4yE'; // summon-plant-or-fungus
const DRAGON_WINGS = 'HWJODX2zPg5cg34F'; // dragon-wings
const LOST_TIME = 'B3eLlbaPxOYHcs1o'; // curse-of-lost-time
const FERROUS = '89Hj5QuqvcwVXcqj'; // ferrous-form
const BLINDNESS = 'VosLNn2M8S7JH67D'; // blindness

const ELEMENT_FLAG = 'spellEffectElementalForm';
const element = (...elements: string[]): ItemFormLimit => ({ choices: { [ELEMENT_FLAG]: elements } });

const ELEMENTS = [['air', 'Air', 'Aria'], ['earth', 'Earth', 'Terra'], ['fire', 'Fire', 'Fuoco'], ['metal', 'Metal', 'Metallo'], ['water', 'Water', 'Acqua'], ['wood', 'Wood', 'Legno']] as const;
/** The animals of the Tooth and Claw Tattoo and of the Bloodhammer Reserve table (names of the catalog variants) */
const ANIMALS = [['ape', 'Ape', 'Scimmia'], ['bear', 'Bear', 'Orso'], ['bull', 'Bull', 'Toro'], ['canine', 'Canine', 'Canide'], ['cat', 'Cat', 'Gatto'], ['deer', 'Deer', 'Cervo'], ['frog', 'Frog', 'Rana'], ['shark', 'Shark', 'Squalo'], ['snake', 'Snake', 'Serpente']] as const;

interface FormItemDef {
    id: string;
    name: string;
    spellId: string;
    rank: number;
    /** The rank is half the level rounded down, at least this one (The Tyrant) */
    rankFromHalfLevel?: boolean;
    frequency?: SpellGrantingItem['frequency'];
    invested?: boolean;
    consumed?: boolean;
    /** The other spells the item casts, each with its rank (the one stated, or the spell's own) */
    also?: ReadonlyArray<readonly [string, number]>;
    /** «It casts X, Y, or Z»: one activation, one use for all of them */
    shared?: boolean;
    form?: ItemFormLimit;
    note: string;
    noteIt: string;
}

function single(d: FormItemDef): SpellGrantingItem {
    return build(d, 'Spell', 'Incantesimo', [{ value: 'fixed', label: 'Granted spell', labelIt: 'Incantesimo concesso', form: d.form }]);
}

/** One choice per option of the item (the element of a fragment, the animal of a tattoo) */
function chosen(d: FormItemDef, choiceLabel: string, choiceLabelIt: string, options: ReadonlyArray<readonly [string, string, string]>, limit: (value: string, name: string) => ItemFormLimit): SpellGrantingItem {
    return build(d, choiceLabel, choiceLabelIt, options.map(([value, label, labelIt]) => ({ value, label, labelIt, form: limit(value, label) })));
}

function build(d: FormItemDef, choiceLabel: string, choiceLabelIt: string, options: Array<Pick<ItemSpellChoice, 'value' | 'label' | 'labelIt' | 'form'>>): SpellGrantingItem {
    return {
        id: d.id,
        name: d.name,
        choiceLabel,
        choiceLabelIt,
        frequency: d.frequency ?? 'unlimited',
        requiresInvestment: !!d.invested,
        listOnly: true,
        ...(d.consumed ? { consumed: true } : {}),
        choices: options.map(o => ({
            ...o,
            spellId: d.spellId,
            spellRank: d.rank,
            ...(d.also ? { extraSpellIds: d.also.map(a => a[0]), spellRanks: Object.fromEntries(d.also) } : {}),
            ...(d.also && d.shared ? { spellUses: Object.fromEntries(d.also.map(a => [a[0], { useKey: d.spellId }])) } : {}),
            ...(d.rankFromHalfLevel ? { rankFromHalfLevel: true } : {}),
            noLegacyCleanup: true,
            description: d.note,
            descriptionIt: d.noteIt,
        })),
    };
}

const animalLimit = (_value: string, name: string): ItemFormLimit => ({ variants: [name] });
const elementLimit = (value: string): ItemFormLimit => element(value);

const tattoo = (id: string, name: string, rank: number): SpellGrantingItem => chosen(
    { id, name, spellId: ANIMAL, rank, invested: true, note: `Activate: rank ${rank} Animal Form, only the animal of the tattoo`, noteIt: `Attivazione: Forma Animale di rango ${rank}, solo l'animale del tatuaggio` },
    'Animal', 'Animale', ANIMALS, animalLimit);

const fragment = (id: string, name: string, rank: number): SpellGrantingItem => chosen(
    { id, name, spellId: ELEMENTAL, rank, consumed: true, also: [[SUMMON_ELEMENTAL, rank]], note: `Consumable: ${rank}th-rank Elemental Form or Summon Elemental, of the fragment's element`, noteIt: `Consumabile: Forma Elementale o Evoca Elementale di rango ${rank}, dell'elemento del frammento` },
    'Element', 'Elemento', ELEMENTS, elementLimit);

const bulb = (id: string, name: string, rank: number): SpellGrantingItem => single(
    { id, name, spellId: PLANT, rank, consumed: true, also: [[SUMMON_PLANT, rank]], note: `Consumable: eaten, ${rank}th-rank Plant Form; planted, ${rank}th-rank Summon Plant or Fungus`, noteIt: `Consumabile: mangiato, Forma Vegetale di rango ${rank}; piantato, Evoca Pianta o Fungo di rango ${rank}` });

// Two activations, each once per day: Dragon Wings and (from the greater tattoo) Dragon Form
const wingspan = (id: string, name: string, rank: number): SpellGrantingItem => single(
    { id, name, spellId: DRAGON, rank, frequency: 'daily', invested: true, also: [[DRAGON_WINGS, 5]], note: 'Activate, each once per day: Dragon Wings; Dragon Form, as the dragon of the tattoo', noteIt: 'Attivazioni, ognuna una volta al giorno: Ali di Drago; Forma di Drago, del drago raffigurato nel tatuaggio' });

const DEFS: SpellGrantingItem[] = [
    // ── Invested ─────────────────────────────────────────────────────────────
    // The wings are an effect of the library, not a spell (effect-library.json): the daily use is the same one
    single({ id: 'dipcMOtBFxtmsjkS', name: 'Cloak of the Bat', spellId: PEST, rank: 4, frequency: 'daily', invested: true, note: 'Activate, once per day: 4th-rank Pest Form, as a bat, or the wings (switch the effect on; same daily use)', noteIt: 'Attivazione, una volta al giorno: Forma di Parassita di rango 4, da pipistrello, oppure le ali (accendi l\'effetto; è lo stesso uso giornaliero)' }),
    single({ id: 'ifAp8wHKBZltgHG0', name: 'Cloak of the Bat (Greater)', spellId: PEST, rank: 4, invested: true, note: 'Activate, any number of times per day: 4th-rank Pest Form, as a bat, or the wings (switch the effect on)', noteIt: 'Attivazione, senza limite: Forma di Parassita di rango 4, da pipistrello, oppure le ali (accendi l\'effetto)' }),
    single({ id: 'k17YXdpqoVycF57F', name: 'Curious Teardrop', spellId: ELEMENTAL, rank: 7, frequency: 'daily', invested: true, form: element('metal'), also: [[LOST_TIME, 3], [FERROUS, 8]], shared: true, note: 'Activate, once per day, one of: 7th-rank Elemental Form (metal only), Curse of Lost Time, Ferrous Form', noteIt: 'Attivazione, una volta al giorno, a scelta: Forma Elementale di rango 7 (solo metallo), Maledizione del Tempo Perduto, Forma Ferrosa' }),
    single({ id: 'OUC64caWaH6xayl1', name: 'Robe of Stone', spellId: ELEMENTAL, rank: 5, frequency: 'daily', invested: true, form: element('earth'), note: 'Activate, once per day: Elemental Form, earth only; you burrow through rock and your tremorsense reaches 30 feet', noteIt: 'Attivazione, una volta al giorno: Forma Elementale, solo terra; scavi anche nella roccia e la tua percezione tellurica arriva a 9 m' }),
    single({ id: 'b8bVEp4qOorBDsAF', name: 'Scarab Cuirass', spellId: PEST, rank: 1, invested: true, note: 'Activate: 1st-rank Pest Form, a scarab beetle only', noteIt: 'Attivazione: Forma di Parassita di rango 1, solo uno scarabeo' }),
    single({ id: 'IVGLVPxVorpTM8GL', name: 'The Tyrant', spellId: DRAGON, rank: 6, rankFromHalfLevel: true, frequency: 'daily', invested: true, note: 'Activate, once per day: Dragon Form at half your level (rounded down, at least 6th)', noteIt: 'Attivazione, una volta al giorno: Forma di Drago a metà del tuo livello (per difetto, almeno 6)' }),
    single({ id: 'WgW14gY5SPxQuf78', name: "Wyrm's Wingspan", spellId: DRAGON_WINGS, rank: 5, frequency: 'daily', invested: true, note: 'Activate, once per day: Dragon Wings', noteIt: 'Attivazione, una volta al giorno: Ali di Drago' }),
    wingspan('eBUWprW319xzAh5B', "Wyrm's Wingspan (Greater)", 6),
    wingspan('ngUqDJjNCbzS3rxX', "Wyrm's Wingspan (Major)", 8),
    tattoo('LM5zag6Ogv1fF5zz', 'Tooth and Claw Tattoo', 3),
    tattoo('Ck2nuiQXkoURspvy', 'Tooth and Claw Tattoo (Greater)', 4),
    tattoo('NYehHw93LSgGG9vD', 'Tooth and Claw Tattoo (Major)', 5),

    // ── Held ─────────────────────────────────────────────────────────────────
    single({ id: 'kJSB09q2KTAcWZy9', name: 'Bag of Cats', spellId: ANIMAL, rank: 3, frequency: 'daily', form: { variants: ['Cat'] }, also: [[SUMMON_ANIMAL, 3]], note: 'Activations, each once per day: 3rd-rank Animal Form (the cat battle form only); 3rd-rank Summon Animal (a leopard)', noteIt: 'Attivazioni, ognuna una volta al giorno: Forma Animale di rango 3 (solo la forma da gatto); Evoca Animale di rango 3 (un leopardo)' }),
    // Two activations, each once per day: Elemental Form, and Blindness on the creature you critically hit (DC 34)
    {
        ...single({ id: 'dIUmjoLjlcrKgXbH', name: 'Golden Blade of Mzali', spellId: ELEMENTAL, rank: 7, frequency: 'daily', form: element('fire'), also: [[BLINDNESS, 7]], note: 'Activations, each once per day: 7th-rank Elemental Form, fire only (the spear loses its extra fire damage until your next daily preparations); on a critical hit, 7th-rank Blindness on the creature, DC 34 (or it surrenders)', noteIt: 'Attivazioni, ognuna una volta al giorno: Forma Elementale di rango 7, solo fuoco (la lancia perde il danno da fuoco extra fino alle prossime preparazioni); con un colpo critico, Cecità di rango 7 sulla creatura, CD 34 (oppure si arrende)' }),
        printedStats: { dc: { [BLINDNESS]: 34 } },
    },
    single({ id: '3SjF539wVL6NK9qq', name: 'Pistol of Wonder', spellId: DINOSAUR, rank: 4, form: { variants: ['Triceratops'] }, note: 'Wonder Shot, only on a 58 of the d%: Dinosaur Form, triceratops', noteIt: 'Colpo della Meraviglia, solo con 58 sul d%: Forma di Dinosauro, triceratopo' }),

    // ── Consumables ──────────────────────────────────────────────────────────
    fragment('BiFzQ1MlxK7F7jkE', 'Elemental Fragment', 5),
    fragment('1iIb8vL2WQHOqN46', 'Elemental Fragment (Greater)', 6),
    fragment('2iWD3YHmsQ9uicIF', 'Elemental Fragment (Major)', 7),
    bulb('AeL8qd4hqaNN5MxP', 'Spirit Bulb', 5),
    bulb('w492F18MtpqNu2X7', 'Spirit Bulb (Greater)', 6),
    bulb('p7kWhbRrUCbMzd7A', 'Spirit Bulb (Major)', 7),
    single({ id: 'CrIolPhNv3W9lJns', name: 'Bloodhammer Reserve', spellId: ANIMAL, rank: 2, consumed: true, form: { variants: ANIMALS.map(a => a[1]), roll: '1d10' }, note: "Drink: Animal Form at random, can't Dismiss. 1d10: 1 ape, 2 bear, 3 bull, 4 canine, 5 cat, 6 deer, 7 frog, 8 shark, 9 snake, 10 reroll", noteIt: 'Da bere: Forma Animale a caso, non si può interrompere. 1d10: 1 scimmia, 2 orso, 3 toro, 4 canide, 5 gatto, 6 cervo, 7 rana, 8 squalo, 9 serpente, 10 ritira' }),
    single({ id: 'U6wnudbnHP2RMKpN', name: 'Bloodhammer Reserve Select', spellId: ANIMAL, rank: 2, consumed: true, form: { tempHp: 10 }, note: "Drink: Animal Form of your choice, 10 temporary Hit Points, can't Dismiss", noteIt: 'Da bere: Forma Animale a scelta, 10 Punti Ferita temporanei, non si può interrompere' }),
    single({ id: '3viqxerOKUlf7mV0', name: 'Bloodhammer Reserve Black Label', spellId: ANIMAL, rank: 4, consumed: true, form: { tempHp: 20 }, note: "Drink: 4th-rank Animal Form of your choice, 20 temporary Hit Points, can't Dismiss", noteIt: 'Da bere: Forma Animale di rango 4 a scelta, 20 Punti Ferita temporanei, non si può interrompere' }),
    single({ id: 'oKK7oaXTXmFZuzBL', name: 'Tea Fancies', spellId: PEST, rank: 1, consumed: true, note: "Eat: Pest Form for 10 minutes as a well-dressed Tiny animal; you can talk, can't Dismiss", noteIt: 'Da mangiare: Forma di Parassita per 10 minuti, da animale Minuscolo ben vestito; puoi parlare, non si può interrompere' }),
];

export const FORM_SPELL_GRANTING_ITEMS: Record<string, SpellGrantingItem> = Object.fromEntries(DEFS.map(d => [d.id, d]));
