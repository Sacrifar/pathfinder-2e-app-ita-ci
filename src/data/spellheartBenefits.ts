/**
 * Benefici sempre attivi «Armor / Weapon» dei cuori incantati (Treasure Vault, Secrets of Magic, LO:ML): i dati Foundry dei cuori non hanno regole,
 * e i loro effetti di libreria hanno refusi e non coprono tutte le famiglie, quindi la tabella è scritta a mano dal testo di ogni oggetto
 * (itemSpells.spellheartPassives.test.ts la confronta con le description, nei due sensi).
 * I benefici che partono da «Dopo aver lanciato…» non sono qui: li accende l'attivazione e non sono passivi.
 * Quando valgono lo decide utils/spellheartPassives.ts (cuore applicato a un'armatura indossata o a un'arma impugnata).
 */

export type SpellheartPart = 'armor' | 'weapon' | 'melee' | 'ranged';

export interface SpellheartNote {
    outcomes: Array<'success' | 'criticalSuccess'>;
    text: string;
    textIt: string;
}

export interface SpellheartBenefit {
    /** Rule element in forma Foundry: li leggono le stesse funzioni degli oggetti indossati */
    rules?: Array<Record<string, unknown>>;
    /** Runa di proprietà dell'arma ospite (non conta nel limite e non è tra le rune incise) */
    rune?: string;
    /** Effetto sul bersaglio, scritto sotto l'esito del Colpo con quell'arma */
    note?: SpellheartNote;
}

/** 0 base, 1 Superiore, 2 Maggiore */
type Tier = 0 | 1 | 2;
type ByTier = readonly [number, number?, number?];
type Builder = (tier: Tier) => SpellheartBenefit;

type Rules = (tier: Tier) => Array<Record<string, unknown>>;

const resist = (type: string, values: ByTier): Rules => tier => [{ key: 'Resistance', type, value: values[tier] }];
/** Resistenza a una fonte e non a un tipo di danno: resta marcata come condizionata */
const resistFrom = (label: string, values: ByTier): Rules => tier => [{ key: 'Resistance', type: 'custom', label: `PF2E.IWR.Custom.${label}`, value: values[tier] }];
/** Bonus di oggetto ai tiri salvezza contro certi tratti: una casella sul tiro */
const saves = (traits: string[], values: ByTier): Rules => tier => [{
    key: 'FlatModifier', selector: 'saving-throw', type: 'item', value: values[tier],
    predicate: traits.length > 1 ? [{ or: traits.map(t => `item:trait:${t}`) }] : [`item:trait:${traits[0]}`],
}];
const check = (selector: string, values: ByTier, action?: string): Rules => tier => [{
    key: 'FlatModifier', selector, type: 'item', value: values[tier], ...(action ? { predicate: [`action:${action}`] } : {}),
}];
const rules = (...parts: Rules[]): Builder => tier => ({ rules: parts.flatMap(p => p(tier)) });

const FAMILIES: Record<string, Partial<Record<SpellheartPart, Builder>>> = {
    'All-Seeing Eye': { armor: rules(resistFrom('DamageFromIllusionEffects', [2, 4])) },
    'Beastmaster\'s Sigil': {
        armor: rules(saves(['poison'], [1, 1, 2])),
        melee: rules(check('athletics', [1, 1, 2], 'trip')),
    },
    'Cerebral Barbell': { armor: rules(resist('force', [2, 2, 2])) },
    'Cheery Chime': { armor: rules(saves(['emotion'], [1, 2, 3])) },
    'Clay Sphere': { armor: rules(resist('precision', [2, 5, 10]), saves(['morph', 'polymorph'], [1, 2, 3])) },
    'Desolation Locket': {
        armor: rules(saves(['emotion'], [2, 3, 4]), tier => (tier === 2
            ? [{ key: 'AdjustDegreeOfSuccess', selector: 'saving-throw', adjustment: { criticalFailure: 'one-degree-better' }, predicate: ['item:trait:emotion'] }]
            : [])),
    },
    'Devilwing Badge': { armor: rules(resist('fire', [2, 5, 10]), resist('unholy', [2, 5, 10])) },
    'Five-Feather Wreath': { armor: rules(check('acrobatics', [1, 1, 2]), resistFrom('FallDamage', [2, 5, 10])) },
    'Flaming Star': { armor: rules(resist('fire', [2, 5, 10])) },
    'Foxglove Token': { armor: rules(resist('poison', [2, 5, 10])) },
    'Grim Sandglass': { armor: rules(resist('void', [2, 5, 10])) },
    'Heartmoss': { armor: rules(resist('mental', [2, 5, 10]), saves(['emotion'], [1, 1, 1])) },
    'Helping Hand': {
        armor: rules(tier => ['encumberedAfterAddend', 'maxAddend'].map(path => ({ key: 'ActiveEffectLike', mode: 'add', path: `inventory.bulk.${path}`, value: tier + 1 }))),
        weapon: rules(check('skill-check', [1, 2, 2], 'aid')),
    },
    'Hydrating Pinwheel': { armor: rules(resistFrom('PersistentAcidDamage', [3, 3, 3]), resistFrom('PersistentFireDamage', [3, 3, 3])) },
    'Jester\'s Bell': { armor: rules(resist('mental', [2, 5, 10]), saves(['mental'], [1, 1, 1])) },
    'Jolt Coil': { armor: rules(resist('electricity', [2, 3, 5])) },
    'Jyoti\'s Feather': {
        armor: rules(saves(['death', 'void'], [2, 3, 4])),
        weapon: tier => ({ rune: tier === 2 ? 'vitalizingGreater' : 'vitalizing' }),
    },
    'Lightweave Scarf': { armor: rules(saves(['illusion'], [2, 2, 3]), check('deception', [2, 2, 3], 'create-a-diversion')) },
    'Perfect Droplet': { armor: rules(resistFrom('AllDamageFromWaterCreaturesAndAbilitiesWithTheWaterTrait', [2, 5, 10])) },
    'Phantasmal Doorknob': {
        armor: rules(check('thievery', [1, 2, 2], 'pick-a-lock')),
        // Gli stessi testi dell'effetto di libreria «Phantasmal Doorknob - Weapon» (errataSystem): con tutti e due la nota resta una
        weapon: tier => ({
            note: {
                outcomes: ['criticalSuccess'],
                text: tier === 0
                    ? 'Critical hit: the target is dazzled until the end of its next turn.'
                    : 'Critical hit: the target is blinded until the end of its next turn, then is temporarily immune to being blinded this way for 24 hours.',
                textIt: tier === 0
                    ? 'Colpo critico: il bersaglio è Abbagliato fino alla fine del suo prossimo turno.'
                    : 'Colpo critico: il bersaglio è Accecato fino alla fine del suo prossimo turno, poi è temporaneamente immune a questo accecamento per 24 ore.',
            },
        }),
    },
    'Pickled Demon Tongue': { armor: rules(resist('acid', [2, 5, 10]), resistFrom('AllDamageFromDemons', [2, 5, 10])) },
    'Polished Demon Horn': { armor: rules(resist('unholy', [2, 5, 10])) },
    'Resonating Fork': { armor: rules(resist('sonic', [2, 5, 10]), saves(['auditory', 'sonic'], [1, 2, 2])) },
    'Rime Crystal': { armor: rules(resist('cold', [2, 5, 10])) },
    'Sanguine Fang': { armor: rules(resistFrom('PersistentBleed', [3, 5, 10]), saves(['void'], [2, 2, 3])) },
    'Saurian Spike': { armor: rules(tier => [{ key: 'Sense', selector: 'scent', acuity: tier === 2 ? 'precise' : 'imprecise', range: tier === 0 ? 30 : 60 }]) },
    'Silver Tongue': { armor: rules(saves(['auditory', 'linguistic'], [2, 3])) },
    'Spiny Lodestone': { armor: rules(check('athletics', [1, 1, 2]), resistFrom('NonlethalDamage', [2, 5, 10])) },
    'Warding Statuette': {
        armor: rules(resistFrom('RangedWeaponAttacks', [1, 5])),
        weapon: () => ({
            note: {
                outcomes: ['success', 'criticalSuccess'],
                text: 'Choose a creature adjacent to the target: it gains a +1 status bonus to AC until the start of your next turn (one creature per turn)',
                textIt: 'Scegli una creatura adiacente al bersaglio: ha +1 di status alla CA fino all\'inizio del tuo turno successivo (una sola creatura per turno)',
            },
        }),
    },
};

/** Benefici sempre attivi che la scheda non applica da sola, col motivo (famiglia → parte) */
export const SPELLHEART_NOT_APPLIED: Record<string, Partial<Record<SpellheartPart, string>>> = {
    'Beastmaster\'s Sigil': { ranged: 'depends on the target being next to the summoned creature: the library effect of the same name has the switch and rolls the dice' },
    'Brightbloom Posy': { armor: 'speaking with flowers is an ability with no number on the sheet' },
    'Vigilant Eye': {
        armor: 'depends on the level of the creature hidden from you, which the sheet does not know',
        weapon: 'changes the DC of the flat check to target, which the app does not roll',
    },
};

const TIER_SUFFIX = / \((Greater|Major)\)$/;

/** Il beneficio sempre attivo di un cuore (nome inglese del catalogo) per la parte indicata */
export function getSpellheartBenefit(name: string, part: SpellheartPart): SpellheartBenefit | undefined {
    const suffix = TIER_SUFFIX.exec(name);
    const tier: Tier = !suffix ? 0 : suffix[1] === 'Greater' ? 1 : 2;
    return FAMILIES[name.replace(TIER_SUFFIX, '')]?.[part]?.(tier);
}
