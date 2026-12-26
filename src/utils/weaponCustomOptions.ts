/**
 * Custom weapon options (weapon options modal, "custom weapon" workflow).
 * Pure helpers: the sheet derives an effective weapon from the stored customization
 * and every attack/damage path (Strike line, breakdown, dice box) reads that one weapon.
 */

import type { WeaponCustomization, WeaponExtraDamage, WeaponProficiencyOverride } from '../types';
import { customTraitId } from './customTerms';

export const DAMAGE_DIE_STEPS = [4, 6, 8, 10, 12];
export const MAX_INCREASE_DICE_STEPS = 3;

/** Ranks offered by the Proficiency Override select (no Untrained; "None" = computed rank, stored as undefined). */
export const PROFICIENCY_OVERRIDE_ORDER: WeaponProficiencyOverride[] = ['trained', 'expert', 'master', 'legendary'];

/**
 * Damage types of the extra damage select (alphabetical; lowercase English values are stored): the real damage types plus precision.
 * Precision adds to the Strike's own type but stays a separate row, for the creatures immune to it (Player Core p. 409). Holy, unholy
 * and nonlethal are traits and physical is a category: they and the pre-Remaster ones (evil, good, negative, positive) are no longer
 * offered; a row saved with one keeps it and still shows its label.
 */
export const EXTRA_DAMAGE_TYPES = [
    'acid', 'bludgeoning', 'cold', 'electricity', 'fire', 'force', 'mental',
    'piercing', 'poison', 'precision', 'slashing', 'sonic', 'spirit', 'vitality', 'void',
];
export const DEFAULT_EXTRA_DAMAGE_TYPE = 'acid';

/** Kinds of the extra damage select: a typed flat bonus or N dice of one size. */
export const EXTRA_DAMAGE_KINDS = ['bonus', 'd4', 'd6', 'd8', 'd10', 'd12'] as const;
export type ExtraDamageKind = typeof EXTRA_DAMAGE_KINDS[number];

/** Stored amount of an extra damage row: quantity 2 + "d6" -> "2d6", quantity 3 + "bonus" -> "3". Null when unusable. */
export function buildExtraDamageAmount(quantity: number, kind: ExtraDamageKind): string | null {
    if (!Number.isFinite(quantity)) return null;
    const count = Math.round(quantity);
    if (kind === 'bonus') return count !== 0 ? String(count) : null;
    return count > 0 && count <= 99 ? `${count}${kind}` : null;
}

export type ParsedAmount =
    | { kind: 'dice'; count: number; size: number }
    | { kind: 'flat'; value: number };

/** "2d6" -> dice, "3" / "-1" -> flat; anything else is invalid (null). */
export function parseDamageAmount(raw: string | undefined | null): ParsedAmount | null {
    const text = (raw ?? '').trim().toLowerCase().replace(/\s+/g, '');
    const dice = text.match(/^(\d{1,2})d(\d{1,3})$/);
    if (dice) {
        const count = parseInt(dice[1], 10);
        const size = parseInt(dice[2], 10);
        return count > 0 && size > 1 ? { kind: 'dice', count, size } : null;
    }
    const flat = text.match(/^[+-]?\d{1,4}$/);
    if (flat) {
        const value = parseInt(text, 10);
        return value !== 0 ? { kind: 'flat', value } : null;
    }
    return null;
}

/** Moves a die size up (positive) or down (negative) along d4..d12; sizes outside the ladder are kept. */
export function stepDieSize(size: number, steps: number): number {
    const index = DAMAGE_DIE_STEPS.indexOf(size);
    if (index < 0 || steps === 0) return size;
    return DAMAGE_DIE_STEPS[Math.max(0, Math.min(DAMAGE_DIE_STEPS.length - 1, index + steps))];
}

export function clampIncreaseDiceSteps(value: number | undefined): number {
    if (!Number.isFinite(value as number)) return 0;
    return Math.max(0, Math.min(MAX_INCREASE_DICE_STEPS, Math.round(value as number)));
}

/**
 * Extra damage entries with a usable amount (invalid ones are ignored, never thrown): the player's own (`customization.extraDamage`) then the extra damage a RULE of the
 * weapon or Strike gives to every Strike (`ruleExtraDamage`, a field of the Strike item that strikeData.ts derives from the rules: Godsbreath Bow's 1d6, Core Cannon's 3d6
 * force). The rule's damage is never part of `customization`, so it is never saved with the weapon's options and the player cannot edit it.
 */
export function getValidExtraDamage(customization?: WeaponCustomization, ruleExtraDamage?: ReadonlyArray<WeaponExtraDamage>): Array<WeaponExtraDamage & { parsed: ParsedAmount }> {
    const own = customization?.extraDamage;
    const list = [...(Array.isArray(own) ? own : []), ...(Array.isArray(ruleExtraDamage) ? ruleExtraDamage : [])];
    if (list.length === 0) return [];
    const result: Array<WeaponExtraDamage & { parsed: ParsedAmount }> = [];
    for (const entry of list) {
        if (!entry || typeof entry.damageType !== 'string' || !entry.damageType) continue;
        const parsed = parseDamageAmount(entry.amount);
        if (parsed) result.push({ ...entry, parsed });
    }
    return result;
}

/** Dice extras ("2d6" + type) and flat extras (+3 + type), already validated. */
export function splitExtraDamage(customization?: WeaponCustomization, ruleExtraDamage?: ReadonlyArray<WeaponExtraDamage>): {
    dice: Array<{ dice: string; damageType: string }>;
    flat: Array<{ value: number; damageType: string }>;
} {
    const dice: Array<{ dice: string; damageType: string }> = [];
    const flat: Array<{ value: number; damageType: string }> = [];
    for (const entry of getValidExtraDamage(customization, ruleExtraDamage)) {
        if (entry.parsed.kind === 'dice') dice.push({ dice: `${entry.parsed.count}d${entry.parsed.size}`, damageType: entry.damageType });
        else flat.push({ value: entry.parsed.value, damageType: entry.damageType });
    }
    return { dice, flat };
}

/**
 * The flat extras (`splitExtraDamage().flat`) split by damage type: those of the Strike's own type (and precision, a category of the Strike's own damage) join its total; those of
 * another type stay apart, one value per type (Player Core, «Damage Rolls»: immunities, weaknesses and resistances are applied to each type of damage separately).
 */
export function partitionExtraFlat(flat: ReadonlyArray<{ value: number; damageType: string }>, weaponDamageType: string): {
    same: Array<{ value: number; damageType: string }>;
    other: Array<{ damageType: string; value: number }>;
} {
    const same: Array<{ value: number; damageType: string }> = [];
    const byType = new Map<string, number>();
    // `physical` is the category of bludgeoning / piercing / slashing, not a type of its own: on a physical Strike it is the Strike's own damage
    const physicalStrike = ['bludgeoning', 'piercing', 'slashing'].includes(weaponDamageType);
    for (const f of flat) {
        if (!f.damageType || f.damageType === weaponDamageType || f.damageType === 'precision' || (f.damageType === 'physical' && physicalStrike)) same.push(f);
        else byType.set(f.damageType, (byType.get(f.damageType) ?? 0) + f.value);
    }
    return { same, other: [...byType].filter(([, v]) => v !== 0).map(([damageType, value]) => ({ damageType, value })) };
}

/** "(Enchanting Shot) ◇◇, Deadly d10" -> one verbatim entry per comma-separated piece (trimmed, empty ones dropped). */
export function splitFreeTraitText(raw: string): string[] {
    return raw.split(',').map(piece => piece.trim()).filter(Boolean);
}

/**
 * Free trait text -> known trait slug ("Deadly d10" -> "deadly-d10"), or undefined when it is not a trait the
 * game data knows: only those reach the calculations (agile, reach...). Free labels can match explicit pack filters.
 */
export const knownTraitSlug = customTraitId;

/** Only explicit pack filters can use a free label. Never add it to the weapon's rules (e.g. agile-5). */
export function weaponFilterTraits(weapon: { traits: string[]; customTraitLabels?: string[] }): string[] {
    return weapon.customTraitLabels?.length ? [...weapon.traits, ...weapon.customTraitLabels] : weapon.traits;
}

/** Verbatim texts of the weapon's extra traits (what the card shows as its first chips). */
export function getCustomTraitLabels(customization?: WeaponCustomization): string[] {
    const list = customization?.extraTraits;
    if (!Array.isArray(list)) return [];
    return Array.from(new Set(list.filter((text): text is string => typeof text === 'string').map(text => text.trim()).filter(Boolean)));
}

/** Proficiency rank index 1-4 (trained..legendary) of the override; undefined = use the computed rank. */
export function proficiencyOverrideIndex(value: WeaponProficiencyOverride | undefined): number | undefined {
    if (!value) return undefined;
    const index = PROFICIENCY_OVERRIDE_ORDER.indexOf(value);
    return index >= 0 ? index + 1 : undefined;
}

export function hasCustomWeaponOptions(customization?: WeaponCustomization): boolean {
    if (!customization) return false;
    return !!(customization.increaseDiceSteps || getValidExtraDamage(customization).length
        || proficiencyOverrideIndex(customization.proficiencyOverride) !== undefined
        || getCustomTraitLabels(customization).length);
}

interface WeaponShape {
    customTraitLabels?: string[];
    damage: string;
    traits: string[];
}

/**
 * Weapon as the sheet must use it: die stepped, known extra traits added and the proficiency override attached.
 * `customTraitLabels` are the free texts to show verbatim as the first chips; `customTraitSlugs` are the weapon's
 * own traits those texts stand for (the card hides them to avoid showing the same trait twice).
 * Returns the same object when nothing is customised.
 */
export function applyWeaponCustomOptions<T extends WeaponShape>(
    weapon: T,
    customization?: WeaponCustomization
): T & { proficiencyIndexOverride?: number; customTraitLabels?: string[]; customTraitSlugs?: string[] } {
    if (!customization || !hasCustomWeaponOptions(customization)) return weapon;

    let damage = weapon.damage;
    let traits = weapon.traits;
    const steps = clampIncreaseDiceSteps(customization.increaseDiceSteps);

    const base = damage.match(/^(\d+)d(\d+)$/);
    if (base && steps > 0) {
        damage = `${base[1]}d${stepDieSize(parseInt(base[2], 10), steps)}`;
        traits = traits.map(trait => {
            const twoHand = trait.match(/^two-hand-d(\d+)$/i);
            if (twoHand) return `two-hand-d${stepDieSize(parseInt(twoHand[1], 10), steps)}`;
            // The jousting die is the die of the one-handed grip: it follows the stepped die like the two-hand die does
            const jousting = trait.match(/^jousting-d(\d+)$/i);
            return jousting ? `jousting-d${stepDieSize(parseInt(jousting[1], 10), steps)}` : trait;
        });
    }

    const labels = getCustomTraitLabels(customization);
    const slugs = Array.from(new Set(labels.map(knownTraitSlug).filter((slug): slug is string => !!slug)));
    const known = new Set(traits.map(trait => trait.toLowerCase()));
    const added = slugs.filter(slug => !known.has(slug));
    if (added.length > 0) traits = [...traits, ...added];

    const profIndex = proficiencyOverrideIndex(customization.proficiencyOverride);
    return {
        ...weapon,
        damage,
        traits,
        ...(profIndex !== undefined ? { proficiencyIndexOverride: profIndex } : {}),
        ...(labels.length > 0 ? { customTraitLabels: [...new Set([...(weapon.customTraitLabels ?? []), ...labels])], customTraitSlugs: slugs } : {}),
    };
}

// ===== Large weapon (Player Core, "Items and Sizes") =====
// A Large weapon costs x2 and has Bulk x2 (Light becomes 1 Bulk); its damage dice do NOT change.
// A Small/Medium creature wielding it is clumsy 1 (the bigger size gives no advantage).

/** Sheet toggle (character.activeToggles): the player switched the Large weapon clumsy 1 off. */
export const LARGE_WEAPON_NO_CLUMSY_TOGGLE = 'large-weapon:no-clumsy';

/** Bulk of the Large version: Negligible -> Light, Light -> 1, otherwise doubled (0.1 = Light). */
export function getLargeWeaponBulk(bulk: number): number {
    const light = Math.round((bulk || 0) * 10);
    if (light <= 0) return 0.1;
    if (light === 1) return 1;
    return (light * 2) / 10;
}

export function getLargeWeaponPriceMultiplier(): number {
    return 2;
}

/** A Large weapon only gives clumsy 1 to creatures that are not Large or bigger. */
export function isLargeWeaponClumsy(creatureSize?: string): boolean {
    const size = (creatureSize ?? 'medium').toLowerCase();
    return !['large', 'huge', 'gargantuan'].includes(size);
}

/** True when the character wields a Large weapon and the player has not switched the clumsy off. */
export function hasLargeWeaponClumsy(character: {
    equipment?: Array<{ wielded?: unknown; customization?: unknown; grantedInactive?: boolean }>;
    activeToggles?: string[];
}): boolean {
    if (character.activeToggles?.includes(LARGE_WEAPON_NO_CLUMSY_TOGGLE)) return false;
    // an inactive granted weapon (source below the level) keeps `wielded` but is out of every rule
    return !!character.equipment?.some(item => !item.grantedInactive && item.wielded && (item.customization as WeaponCustomization | undefined)?.isLarge);
}
