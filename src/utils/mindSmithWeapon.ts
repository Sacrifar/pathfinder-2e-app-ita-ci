/**
 * Mind Smith Dedication: the mind weapon. "You gain a single melee weapon of your choosing, called a mind weapon. Your mind weapon is a
 * martial melee weapon" with one of four basic statistics (1d4 agile finesse, 1d6 finesse, 1d8, 1d10 two-handed reach), and each day a damage
 * type with its weapon group (bludgeoning/club, piercing/spear, slashing/sword).
 *
 * The weapon is NOT stored in `equipment`: it is derived from the Dedication's shape ChoiceSet (featSupplementRules.ts, flag `mindWeaponShape`),
 * the daily damage type (a daily pick of the situational panel, `mindWeaponDamage`) and the two weapon traits of Mental Forge (ChoiceSets), which
 * Malleable Mental Forge replaces each day (daily picks); it is added to the attack list like the granted unarmed Strikes (grantedUnarmedStrikes.ts).
 * Being a martial weapon, it uses the character's martial proficiency, Strength (Dexterity with finesse), weapon specialization and group
 * effects through the ordinary weapon pipeline.
 *
 * Not modelled (the source is not in the app): the mind smith's keepsake and its runes ("Any runes inscribed on the keepsake apply to your
 * mind weapon"), so the weapon has no potency, striking or property runes (automatic bonus progression, when on, applies as to any weapon).
 * Level changes never delete the picks (builder-mode invariant): below the Dedication's level the weapon simply is not offered.
 */
import type { Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getFeatById } from '../data/pf2e-loader';
import { getFeatChoiceValue } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';

export const MIND_WEAPON_ID = 'mind-weapon';
export const MIND_SMITH_DEDICATION_SLUG = 'mind-smith-dedication';
const DEDICATION_SLUG = MIND_SMITH_DEDICATION_SLUG;
export const MENTAL_FORGE_SLUG = 'mental-forge';
export const MALLEABLE_FORGE_SLUG = 'malleable-mental-forge';
const SHAPE_FLAG = 'mindWeaponShape';
/** Daily pick of the situational panel (featDailyPicks.ts); characters saved before SR18 have it as the Dedication's second choice (`choices[1]`). */
export const MIND_WEAPON_DAMAGE_FLAG = 'mindWeaponDamage';
const DAMAGE_FLAG = MIND_WEAPON_DAMAGE_FLAG;
/** Mental Forge: the two ChoiceSet flags (featSupplementRules.ts). */
const FORGE_FLAGS = ['mentalForgeTrait1', 'mentalForgeTrait2'] as const;
/** Malleable Mental Forge: the two daily picks that replace them (stored in `choiceMap`). */
export const MALLEABLE_FORGE_FLAGS = ['malleableForgeTrait1', 'malleableForgeTrait2'] as const;

/** Weapon traits Mental Forge offers. `modular` is a single trait (B, P and S are the damage types it switches between). */
export const MIND_FORGE_TRAITS = ['grapple', 'modular', 'nonlethal', 'shove', 'trip'] as const;
export const MIND_FORGE_TRAIT_LABELS: Record<string, { en: string; it: string }> = {
    grapple: { en: 'Grapple', it: 'Lotta' },
    modular: { en: 'Modular', it: 'Modulare' },
    nonlethal: { en: 'Nonlethal', it: 'Non letale' },
    shove: { en: 'Shove', it: 'Spingere' },
    trip: { en: 'Trip', it: 'Sbilanciare' },
};
/** Daily damage type of the Dedication, with the group that goes with it (labels of the situational panel). */
export const MIND_WEAPON_DAMAGE_LABELS: Record<string, { en: string; it: string }> = {
    bludgeoning: { en: 'Bludgeoning (club group)', it: 'Contundente (gruppo randelli)' },
    piercing: { en: 'Piercing (spear group)', it: 'Perforante (gruppo lance)' },
    slashing: { en: 'Slashing (sword group)', it: 'Tagliente (gruppo spade)' },
};

interface MindWeaponShape {
    damage: string;
    hands: 1 | 2;
    traits: string[];
}

const SHAPES: Record<string, MindWeaponShape> = {
    d4: { damage: '1d4', hands: 1, traits: ['agile', 'finesse'] },
    d6: { damage: '1d6', hands: 1, traits: ['finesse'] },
    d8: { damage: '1d8', hands: 1, traits: [] },
    d10: { damage: '1d10', hands: 2, traits: ['reach'] },
};

/** Weapon group that goes with each damage type (Mind Smith Dedication). */
const GROUP_BY_DAMAGE: Record<string, string> = { bludgeoning: 'club', piercing: 'spear', slashing: 'sword' };

type OwnedFeat = Pick<Character, 'feats'>['feats'][number];
/** The part of the character the mind weapon reads (`variantRules` decides which archetype feats are inactive). */
type MindSmithCharacter = Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>;

/** The character's copy of a feat (by slug) that is active at the character's level, with its loaded data. */
function findActiveFeat(character: MindSmithCharacter, slug: string): { owned: OwnedFeat; loaded: NonNullable<ReturnType<typeof getFeatById>> } | undefined {
    for (const owned of getEffectiveFeats(character)) {
        if (owned.level > (character.level || 1)) continue;
        const loaded = getFeatById(owned.featId);
        if (loaded && loaded.id === slug) return { owned, loaded };
    }
    return undefined;
}

/**
 * Damage type of the day (Mind Smith Dedication): the daily pick of the situational panel, else the value an older save has as the
 * Dedication's second choice, else bludgeoning (the pick always has a value). Undefined without the Dedication.
 */
export function getMindWeaponDamageType(character: MindSmithCharacter): string | undefined {
    const found = findActiveFeat(character, DEDICATION_SLUG);
    if (!found) return undefined;
    const stored = (getFeatChoiceValue(found.owned, found.loaded, DAMAGE_FLAG) ?? found.owned.choices?.[1] ?? '').toLowerCase();
    return GROUP_BY_DAMAGE[stored] ? stored : 'bludgeoning';
}

const isForgeTrait = (v: string | undefined): v is string => !!v && (MIND_FORGE_TRAITS as readonly string[]).includes(v);

/** A stored trait pick as a valid trait: older saves (SR18) have `modular-b/-p/-s`, which are the single trait `modular`. */
export function normalizeForgeTrait(value: string | undefined): string | undefined {
    const v = value?.toLowerCase();
    const trait = v && /^modular-[bps]$/.test(v) ? 'modular' : v;
    return isForgeTrait(trait) ? trait : undefined;
}

/**
 * The two weapon-trait slots of the mind weapon (Mental Forge, level 4): the picked traits. Malleable Mental Forge (level 8) replaces them each
 * day with its own two picks, slot by slot (a slot with no daily pick keeps the Mental Forge trait; if that one now repeats the other slot's
 * trait, it takes the other Mental Forge trait instead, so the weapon keeps two traits). Below a feat's level its part is ignored; the picks
 * stay saved (builder-mode invariant). `daily` are the valid stored Malleable picks, `base` the Mental Forge ones.
 */
export function getMindForgeSlots(character: MindSmithCharacter): { slots: [string | undefined, string | undefined]; daily: [string | undefined, string | undefined]; base: [string | undefined, string | undefined] } {
    const forge = findActiveFeat(character, MENTAL_FORGE_SLUG);
    const malleable = findActiveFeat(character, MALLEABLE_FORGE_SLUG);
    const base = FORGE_FLAGS.map(flag => (forge ? normalizeForgeTrait(getFeatChoiceValue(forge.owned, forge.loaded, flag)) : undefined)) as [string | undefined, string | undefined];
    const daily = MALLEABLE_FORGE_FLAGS.map(flag => (malleable ? normalizeForgeTrait(malleable.owned.choiceMap?.[flag]) : undefined)) as [string | undefined, string | undefined];
    const slots: [string | undefined, string | undefined] = [daily[0] ?? base[0], daily[1] ?? base[1]];
    for (const i of [0, 1] as const) {
        const other = slots[1 - i];
        if (slots[i] && slots[i] === other && daily[i] === undefined) slots[i] = base.find(b => b && b !== other);
    }
    return { slots, daily, base };
}

/** Weapon traits Mental Forge / Malleable Mental Forge give the mind weapon (no duplicates). */
export function getMindForgeTraits(character: MindSmithCharacter): string[] {
    return [...new Set(getMindForgeSlots(character).slots.filter((t): t is string => !!t))];
}

export const METALLIC_ENVISIONMENT_SLUG = 'metallic-envisionment';
export const MIND_PROJECTILES_SLUG = 'mind-projectiles';
export const MIND_WEAPON_RANGED_ID = 'mind-weapon-ranged';

/** Metallic Envisionment (level 12): the metal ('cold-iron' or 'silver') all the mind weapon Strikes are treated as; undefined without the feat or the pick. */
export function getMindWeaponMetal(character: MindSmithCharacter): string | undefined {
    const found = findActiveFeat(character, METALLIC_ENVISIONMENT_SLUG);
    if (!found) return undefined;
    const v = (getFeatChoiceValue(found.owned, found.loaded, 'metallicEnvisionmentMaterial') ?? found.owned.choices?.[0] ?? '').toLowerCase();
    return v === 'cold-iron' || v === 'silver' ? v : undefined;
}

/** The mind weapon as a virtual weapon, or null when the Dedication is missing, above the level, or the shape is not picked yet. */
export function getMindWeapon(character: MindSmithCharacter): LoadedWeapon | null {
    const found = findActiveFeat(character, DEDICATION_SLUG);
    if (!found) return null;
    const shape = SHAPES[(getFeatChoiceValue(found.owned, found.loaded, SHAPE_FLAG) ?? '').toLowerCase()];
    const damageType = getMindWeaponDamageType(character) ?? '';
    const group = GROUP_BY_DAMAGE[damageType];
    if (!shape || !group) return null;
    return {
        id: MIND_WEAPON_ID,
        name: 'Mind Weapon',
        nameIt: 'Arma mentale',
        category: 'martial',
        group,
        damage: shape.damage,
        damageType,
        traits: [...new Set([...shape.traits, ...getMindForgeTraits(character)])],
        rarity: 'common',
        hands: shape.hands,
        bulk: 0,
        priceGp: 0,
        range: null,
        reload: '',
        level: 0,
        description: '',
        ...(getMindWeaponMetal(character) ? { materials: [getMindWeaponMetal(character) as string] } : {}),
    };
}

/**
 * Mind Projectiles (level 8): "You can make ranged mind weapon Strikes; these are ranged Strikes with a maximum range of 30 feet that [deal] 1d6 damage of
 * the same type as your mind weapon." A second virtual weapon next to the melee one: same group, damage type, metal; no traits (the shape and Mental Forge
 * traits are those of the melee form). Runes: none modelled (see the header). Null without the feat (or above its level) or without a mind weapon.
 */
export function getMindProjectileWeapon(character: MindSmithCharacter): LoadedWeapon | null {
    const melee = getMindWeapon(character);
    if (!melee || !findActiveFeat(character, MIND_PROJECTILES_SLUG)) return null;
    return {
        ...melee,
        id: MIND_WEAPON_RANGED_ID,
        name: 'Mind Weapon (ranged)',
        nameIt: 'Arma mentale (a distanza)',
        damage: '1d6',
        traits: [],
        hands: 1,
        range: 30,
        // "a maximum range of 30 feet": un massimo senza incrementi (come Foxfire / Sprite's Spark), niente penalita' per incremento
        rangeIsMax: true,
    };
}

export const RUNIC_MIND_SMITHING_SLUG = 'runic-mind-smithing';
export const ADVANCED_RUNIC_MIND_SMITHING_SLUG = 'advanced-runic-mind-smithing';
export const GHOST_BLADE_SLUG = 'ghost-blade';
/** Daily pick of Runic Mind Smithing (and its advanced form): the property rune etched on the mind weapon until the next daily preparations. */
export const MIND_RUNE_FLAG = 'mindWeaponRune';
/** Ghost Blade: choice of the moment (the situational panel), "ghost touch for 1 minute". */
export const GHOST_BLADE_FLAG = 'ghostBladeActive';
export const GHOST_BLADE_ON = 'on';

/** Runic Mind Smithing list (ids of `PROPERTY_RUNES`) and the greater forms plus holy / unholy that Advanced Runic Mind Smithing adds. */
export const MIND_RUNE_BASE = ['corrosive', 'flaming', 'frost', 'shock', 'thundering', 'vitalizing'] as const;
export const MIND_RUNE_ADVANCED = ['corrosiveGreater', 'flamingGreater', 'frostGreater', 'shockGreater', 'thunderingGreater', 'vitalizingGreater', 'holy', 'unholy'] as const;

/** Runes the character can etch on the mind weapon each day: none without Runic Mind Smithing (level 10), the greater forms and holy / unholy with the advanced feat (level 16). */
export function getMindRuneOptions(character: MindSmithCharacter): string[] {
    if (!getMindWeapon(character) || !findActiveFeat(character, RUNIC_MIND_SMITHING_SLUG)) return [];
    return [...MIND_RUNE_BASE, ...(findActiveFeat(character, ADVANCED_RUNIC_MIND_SMITHING_SLUG) ? MIND_RUNE_ADVANCED : [])];
}

/** The rune picked for the day (Runic Mind Smithing), or undefined (no pick, or a pick the feats no longer offer). */
export function getMindWeaponRune(character: MindSmithCharacter): string | undefined {
    const found = findActiveFeat(character, RUNIC_MIND_SMITHING_SLUG);
    const v = found?.owned.choiceMap?.[MIND_RUNE_FLAG];
    return v && getMindRuneOptions(character).includes(v) ? v : undefined;
}

/** Ghost Blade is on (needs the feat at the character's level; the toggle stays saved below it). */
export function isGhostBladeOn(character: MindSmithCharacter): boolean {
    const found = findActiveFeat(character, GHOST_BLADE_SLUG);
    return !!found && found.owned.choiceMap?.[GHOST_BLADE_FLAG] === GHOST_BLADE_ON;
}

/**
 * Property runes of the mind weapon (Runic Mind Smithing: the rune of the day; Ghost Blade: ghost touch for a minute). The runes apply to the melee
 * form and to the Mind Projectiles form alike ("all your mind weapon Strikes"). Undefined when there are none. Potency / striking: none (see the header).
 */
export function getMindWeaponRunes(character: MindSmithCharacter): { propertyRunes: string[] } | undefined {
    const runes = [getMindWeaponRune(character), isGhostBladeOn(character) ? 'ghostTouch' : undefined].filter((r): r is string => !!r);
    return runes.length > 0 ? { propertyRunes: [...new Set(runes)] } : undefined;
}

export function isMindWeapon(weapon: { id?: string }): boolean {
    return weapon.id === MIND_WEAPON_ID || weapon.id === MIND_WEAPON_RANGED_ID;
}
