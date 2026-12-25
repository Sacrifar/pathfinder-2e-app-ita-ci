import { getFeatById } from '../data/pf2e-loader';
/**
 * Dragon Disciple Archetype Utilities
 *
 * This module handles the mechanics for the Dragon Disciple archetype,
 * which allows characters to gain dragon-like abilities through
 * dedication and training.
 *
 * Key Features:
 * - Dragon type selection (20+ types with damage types)
 * - Energy resistance based on dragon type
 * - Dragon Breath focus spell
 * - Claws unarmed attack
 * - Dragon Form innate spell
 */

import type { Character, CharacterFeat } from '../types';
import { getEffectiveFeats, getFeatsInPlay } from './featSlotUsage';
import { filesNamed, getClassFeatureFiles } from '../data/classFeatureFiles';
import { getSorcererBloodline } from './sorcererBloodline';
import { getClassExemplarTradition } from './bloodlineSkills';

/**
 * Dragon types available for Dragon Disciple
 * Maps dragon type to damage type for resistance and breath weapon
 */
export const DRAGON_TYPES: Record<string, DragonType> = {
    black: { name: 'Black', nameIt: 'Nero', damageType: 'acid', breathDamageType: 'acid' },
    blue: { name: 'Blue', nameIt: 'Blu', damageType: 'electricity', breathDamageType: 'electricity' },
    brass: { name: 'Brass', nameIt: 'Ottone', damageType: 'fire', breathDamageType: 'fire' },
    bronze: { name: 'Bronze', nameIt: 'Bronzo', damageType: 'electricity', breathDamageType: 'electricity' },
    cloud: { name: 'Cloud', nameIt: 'Nuvole', damageType: 'electricity', breathDamageType: 'electricity' },
    copper: { name: 'Copper', nameIt: 'Rame', damageType: 'acid', breathDamageType: 'acid' },
    gold: { name: 'Gold', nameIt: 'Oro', damageType: 'fire', breathDamageType: 'fire' },
    green: { name: 'Green', nameIt: 'Verde', damageType: 'poison', breathDamageType: 'poison' },
    red: { name: 'Red', nameIt: 'Rosso', damageType: 'fire', breathDamageType: 'fire' },
    silver: { name: 'Silver', nameIt: 'Argento', damageType: 'cold', breathDamageType: 'cold' },
    white: { name: 'White', nameIt: 'Bianco', damageType: 'cold', breathDamageType: 'cold' },
    // Additional dragon types from expanded sources
    brine: { name: 'Brine', nameIt: 'Salamoia', damageType: 'acid', breathDamageType: 'acid' },
    crystal: { name: 'Crystal', nameIt: 'Cristallo', damageType: 'piercing', breathDamageType: 'piercing' },
    forest: { name: 'Forest', nameIt: 'Foresta', damageType: 'piercing', breathDamageType: 'piercing' },
    magma: { name: 'Magma', nameIt: 'Magma', damageType: 'fire', breathDamageType: 'fire' },
    sea: { name: 'Sea', nameIt: 'Mare', damageType: 'bludgeoning', breathDamageType: 'bludgeoning' },
    sky: { name: 'Sky', nameIt: 'Cielo', damageType: 'electricity', breathDamageType: 'electricity' },
    sovereign: { name: 'Sovereign', nameIt: 'Sovrano', damageType: 'mental', breathDamageType: 'mental' },
    umbral: { name: 'Umbral', nameIt: 'Umbrale', damageType: 'void', breathDamageType: 'void' },
    underworld: { name: 'Underworld', nameIt: 'Sottosuolo', damageType: 'fire', breathDamageType: 'fire' },
    // Remaster dragons listed by the Dedication's ChoiceSet (damage type = the option value)
    adamantine: { name: 'Adamantine', nameIt: 'Adamantino', damageType: 'bludgeoning', breathDamageType: 'bludgeoning' },
    barrage: { name: 'Barrage', nameIt: 'Raffica', damageType: 'force', breathDamageType: 'force' },
    bog: { name: 'Bog', nameIt: 'Palude', damageType: 'acid', breathDamageType: 'acid' },
    cinder: { name: 'Cinder', nameIt: 'Cenere', damageType: 'fire', breathDamageType: 'fire' },
    conspirator: { name: 'Conspirator', nameIt: 'Cospiratore', damageType: 'poison', breathDamageType: 'poison' },
    coral: { name: 'Coral', nameIt: 'Corallo', damageType: 'bludgeoning', breathDamageType: 'bludgeoning' },
    delight: { name: 'Delight', nameIt: 'Gioia', damageType: 'spirit', breathDamageType: 'spirit' },
    despair: { name: 'Despair', nameIt: 'Disperazione', damageType: 'sonic', breathDamageType: 'sonic' },
    diabolic: { name: 'Diabolic', nameIt: 'Diabolico', damageType: 'fire', breathDamageType: 'fire' },
    empyreal: { name: 'Empyreal', nameIt: 'Empireo', damageType: 'spirit', breathDamageType: 'spirit' },
    executor: { name: 'Executor', nameIt: 'Esecutore', damageType: 'sonic', breathDamageType: 'sonic' },
    fortune: { name: 'Fortune', nameIt: 'Fortuna', damageType: 'force', breathDamageType: 'force' },
    horned: { name: 'Horned', nameIt: 'Cornuto', damageType: 'poison', breathDamageType: 'poison' },
    mirage: { name: 'Mirage', nameIt: 'Miraggio', damageType: 'mental', breathDamageType: 'mental' },
    mocking: { name: 'Mocking', nameIt: 'Beffardo', damageType: 'bludgeoning', breathDamageType: 'bludgeoning' },
    oath: { name: 'Oath', nameIt: 'Giuramento', damageType: 'spirit', breathDamageType: 'spirit' },
    omen: { name: 'Omen', nameIt: 'Presagio', damageType: 'mental', breathDamageType: 'mental' },
    phase: { name: 'Phase', nameIt: 'Fase', damageType: 'force', breathDamageType: 'force' },
    requiem: { name: 'Requiem', nameIt: 'Requiem', damageType: 'spirit', breathDamageType: 'spirit' },
    resurrection: { name: 'Resurrection', nameIt: 'Resurrezione', damageType: 'void', breathDamageType: 'void' },
    rime: { name: 'Rime', nameIt: 'Brina', damageType: 'cold', breathDamageType: 'cold' },
    rune: { name: 'Rune', nameIt: 'Runico', damageType: 'fire', breathDamageType: 'fire' },
    sage: { name: 'Sage', nameIt: 'Saggio', damageType: 'mental', breathDamageType: 'mental' },
    stormcrown: { name: 'Stormcrown', nameIt: 'Corona di Tempesta', damageType: 'electricity', breathDamageType: 'electricity' },
    time: { name: 'Time', nameIt: 'Tempo', damageType: 'force', breathDamageType: 'force' },
    vizier: { name: 'Vizier', nameIt: 'Visir', damageType: 'fire', breathDamageType: 'fire' },
    vorpal: { name: 'Vorpal', nameIt: 'Vorpal', damageType: 'void', breathDamageType: 'void' },
    wailing: { name: 'Wailing', nameIt: 'Gemente', damageType: 'sonic', breathDamageType: 'sonic' },
    whisper: { name: 'Whisper', nameIt: 'Sussurro', damageType: 'mental', breathDamageType: 'mental' },
    wish: { name: 'Wish', nameIt: 'Desiderio', damageType: 'mental', breathDamageType: 'mental' },
};

/**
 * Dragon type information
 */
export interface DragonType {
    id?: string;           // Dragon type identifier (key in DRAGON_TYPES record)
    name: string;           // English name
    nameIt: string;         // Italian name
    damageType: DamageType; // Damage type for resistance
    breathDamageType: DamageType; // Damage type for breath weapon
}

/**
 * Damage types in Pathfinder 2e
 */
export type DamageType =
    | 'acid' | 'bleed' | 'bludgeoning' | 'chaotic' | 'cold' | 'electricity'
    | 'evil' | 'fear' | 'fire' | 'force' | 'good' | 'lawful' | 'mental'
    | 'negative' | 'piercing' | 'poison' | 'slashing' | 'sonic' | 'spirit' | 'void';

/**
 * Dragon Disciple specific character data
 */
export interface DragonDiscipleData {
    dragonType?: string;    // Selected dragon type
    breathWeaponCharged?: boolean; // Whether breath weapon is charged
}

/**
 * Check if character has Dragon Disciple Dedication feat
 */
export function hasDragonDiscipleDedication(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'dragon-disciple-dedication' || getFeatById(feat.featId)?.id === 'dragon-disciple-dedication') &&
        feat.level <= character.level
    );
}

/**
 * Get the Dragon Disciple dedication feat
 */
export function getDragonDiscipleDedication(character: Character): CharacterFeat | undefined {
    return getEffectiveFeats(character).find(feat =>
        (feat.featId === 'dragon-disciple-dedication' || getFeatById(feat.featId)?.id === 'dragon-disciple-dedication') &&
        feat.level <= character.level
    );
}

/**
 * «if you are a sorcerer with the draconic bloodline, this must be the same type as your bloodline»: i draghi ammessi dalla stirpe
 * dello stregone (prima o seconda classe); `undefined` = nessun limite. La scheda salva dell'esemplare draconico la tradizione
 * (`sorcererExemplar`) e il dato dice la tradizione di ogni drago; il Benedetto dal Wyrm ha il suo elenco.
 */
export function getBloodlineDragonTypes(character: Character): Set<string> | undefined {
    const ids = [character.classSpecializationId, character.secondaryClassId ? character.secondaryClassSpecializationId : undefined].flat();
    const bloodline = getSorcererBloodline({ ...character, classSpecializationId: ids.filter((id): id is string => !!id) });
    const wyrmblessed = bloodline === 'wyrmblessed';
    // Lo stesso campo conserva l'elemento o il genio delle altre stirpi: limita solo se è una tradizione
    const exemplar = getClassExemplarTradition(character);
    const tradition = bloodline === 'draconic' && ['arcane', 'divine', 'occult', 'primal'].includes(exemplar ?? '') ? exemplar : undefined;
    if (!wyrmblessed && !tradition) return undefined;
    type Rules = Array<{ flag?: string; choices?: Array<{ value: { slug: string; tradition?: string } }> }>;
    const file = wyrmblessed ? 'bloodline-wyrmblessed.json' : 'bloodline-draconic.json';
    const rules = Object.values(getClassFeatureFiles<{ system: { rules: Rules } }>('getBloodlineDragonTypes', filesNamed(file), file))[0]?.default.system.rules;
    const choices = rules?.find(r => r.flag === 'dragonBloodline')?.choices ?? [];
    return new Set(choices.filter(c => wyrmblessed || c.value.tradition === tradition).map(c => c.value.slug));
}

/**
 * The saved dragon type, whether or not the bloodline allows it
 * Choices are stored as strings in the format "key:value"
 */
export function getSavedDragonType(character: Character): string | undefined {
    // Duplicate dedication entries (raw id + slug) may exist: use the first one that carries the pick.
    for (const feat of getFeatsInPlay(character)) {
        if (feat.level > character.level) continue;
        if (feat.featId !== 'dragon-disciple-dedication' && getFeatById(feat.featId)?.id !== 'dragon-disciple-dedication') continue;
        const dragonTypeChoice = feat.choices?.find(c => c.startsWith('dragonType:'));
        const type = feat.choiceMap?.dragonType || dragonTypeChoice?.slice('dragonType:'.length);
        if (type) return type;
    }
    return undefined;
}

/** Il tipo salvato non è quello della stirpe (cambiata dopo la scelta): resta salvato e non vale */
export function isDragonTypeOutOfBloodline(character: Character): boolean {
    const saved = getSavedDragonType(character);
    const allowed = saved ? getBloodlineDragonTypes(character) : undefined;
    return !!allowed && !allowed.has(saved!);
}

/** The dragon type in play: the saved one, unless the bloodline forbids it */
export function getDragonDiscipleType(character: Character): string | undefined {
    return isDragonTypeOutOfBloodline(character) ? undefined : getSavedDragonType(character);
}

/**
 * Get dragon type information
 */
export function getDragonTypeInfo(dragonType: string): DragonType | undefined {
    return DRAGON_TYPES[dragonType];
}

/**
 * Calculate resistance value based on character level
 * Resistance = half level (rounding down)
 */
export function getDragonDiscipleResistance(character: Character): number {
    return Math.floor(character.level / 2);
}

/**
 * Get the damage type for resistance based on selected dragon type
 */
export function getDragonDiscipleResistanceType(character: Character): DamageType | undefined {
    const dragonType = getDragonDiscipleType(character);
    if (dragonType && DRAGON_TYPES[dragonType]) return DRAGON_TYPES[dragonType].damageType;
    if (isDragonTypeOutOfBloodline(character)) return undefined;
    // Fallback: il tipo di danno scelto sul dedication (choiceMap.damageType) quando dragonType manca
    const damageType = getDragonDiscipleDedication(character)?.choiceMap?.damageType;
    return damageType ? (damageType as DamageType) : undefined;
}

/** Rule-element reference to the dragon's damage type (Claws of the Dragon resistance, Breath of the Dragon) */
export const DRAGON_BLOODLINE_TYPE_REF = '{actor|flags.system.dragonBloodline.damageType}';

const isBreathSlug = (id?: string) => id === 'breath-of-the-dragon-dragon-disciple' || id === 'breath-of-the-dragon';

/**
 * Check if character has Breath of the Dragon feat
 */
export function hasBreathOfTheDragon(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (isBreathSlug(feat.featId) || isBreathSlug(getFeatById(feat.featId)?.id)) &&
        feat.level <= character.level
    );
}

/**
 * Check if character has Claws of the Dragon feat
 */
export function hasClawsOfTheDragon(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'claws-of-the-dragon' || getFeatById(feat.featId)?.id === 'claws-of-the-dragon') &&
        feat.level <= character.level
    );
}

/**
 * Check if character has Shape of the Dragon feat
 */
export function hasShapeOfTheDragon(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        (feat.featId === 'shape-of-the-dragon' || getFeatById(feat.featId)?.id === 'shape-of-the-dragon') &&
        feat.level <= character.level
    );
}

/**
 * Get Dragon Form spell rank based on character level
 * - Level 14+: 7th rank
 * - Level 16+: 8th rank
 * - Level 18+: 9th rank
 */
export function getDragonFormRank(character: Character): number {
    if (character.level >= 18) return 9;
    if (character.level >= 16) return 8;
    return 7;
}

/**
 * Get all Dragon Disciple feats for a character
 */
export function getDragonDiscipleFeats(character: Character): CharacterFeat[] {
    return getEffectiveFeats(character).filter(feat =>
        feat.featId.includes('dragon') &&
        feat.level <= character.level
    );
}

/**
 * Get Dragon Disciple summary for display
 */
export function getDragonDiscipleSummary(character: Character): {
    hasDedication: boolean;
    dragonType?: string;
    dragonTypeName?: string;
    resistance?: number;
    resistanceType?: DamageType;
    hasBreathWeapon: boolean;
    hasClaws: boolean;
    hasDragonForm: boolean;
    dragonFormRank?: number;
} {
    const dragonType = getDragonDiscipleType(character);
    const dragonTypeInfo = dragonType ? DRAGON_TYPES[dragonType] : undefined;

    return {
        hasDedication: hasDragonDiscipleDedication(character),
        dragonType,
        dragonTypeName: dragonTypeInfo?.name,
        resistance: hasDragonDiscipleDedication(character) ? getDragonDiscipleResistance(character) : undefined,
        resistanceType: getDragonDiscipleResistanceType(character),
        hasBreathWeapon: hasBreathOfTheDragon(character),
        hasClaws: hasClawsOfTheDragon(character),
        hasDragonForm: hasShapeOfTheDragon(character),
        dragonFormRank: hasShapeOfTheDragon(character) ? getDragonFormRank(character) : undefined,
    };
}

/**
 * Dragon Disciple feat IDs for reference
 */
export const DRAGON_DISCIPLE_FEAT_IDS = {
    DEDICATION: 'dragon-disciple-dedication',
    BREATH_OF_THE_DRAGON: 'breath-of-the-dragon-dragon-disciple',
    CLAWS_OF_THE_DRAGON: 'claws-of-the-dragon',
    SHAPE_OF_THE_DRAGON: 'shape-of-the-dragon',
    MIGHTY_DRAGON_SHAPE: 'mighty-dragon-shape',
    WINGS_OF_THE_DRAGON: 'wings-of-the-dragon',
    SCALES_OF_THE_DRAGON: 'scales-of-the-dragon',
    DRACONIC_SCENT: 'draconic-scent-dragon-disciple',
    DRAGON_ARCANA: 'dragon-arcana',
    SHAPE_OF_THE_CLOUD_DRAGON: 'shape-of-the-cloud-dragon',
} as const;
