/**
 * Armor check/speed penalties and Strength requirement (Remaster rules).
 *
 * - Strength requirement is a Strength MODIFIER in the data (chain mail = 3, i.e. Str 16).
 * - If your Str modifier meets the requirement: no check penalty, and the speed penalty is reduced by 5 ft.
 * - Otherwise the full check penalty (Str/Dex-based skill checks without the attack trait) and speed penalty apply.
 */

export interface ArmorPenaltyInput {
    checkPenalty?: number | null;   // negative number (e.g. -2)
    speedPenalty?: number | null;   // negative feet (e.g. -5)
    strength?: number | null;       // Str modifier requirement
    traits?: string[] | null;       // armor traits (Foundry slugs: "noisy", "flexible")
    group?: string | null;          // armor group (Foundry slug: "wood" for wooden armor)
}

export interface ArmorPenaltyOverrides {
    checkPenaltyOverride?: number;
    speedPenaltyOverride?: number;
    /** Special material of the worn armor (ArmorCustomization.material): dawnsilver / duskwood armor is easier to wear */
    material?: string;
}

/**
 * Dawnsilver and duskwood armor (GM Core, Precious Material Armor): "reducing the Strength score necessary to ignore its
 * check penalty by 2 and reducing its Speed penalty by 5 feet". The requirement here is a Strength MODIFIER, so −2 on the
 * score is −1 on the modifier.
 * Duskwood armor exists only as wooden armor (GM Core: "make wooden armor out of duskwood"; Treasure Vault, wood group):
 * on armor of any other group it has no effect (user decision 2026-11-15). Dawnsilver applies to any armor.
 */
export function isEasyToWearMaterial(material: string | null | undefined, armorGroup?: string | null): boolean {
    const id = canonicalMaterialId(material);
    if (id === 'dawnsilver') return true;
    return id === 'duskwood' && isWoodArmorGroup(armorGroup);
}

/** Wooden armor: the only armor duskwood can be made into. */
export function isWoodArmorGroup(armorGroup: string | null | undefined): boolean {
    return armorGroup === 'wood';
}

/**
 * Whether a special material may be newly picked for an armor of the given group: duskwood (and its legacy id darkwood)
 * only for wooden armor. A material already saved on the item stays selectable (builder invariant: nothing is dropped).
 */
export function isArmorMaterialOffered(materialId: string, armorGroup: string | null | undefined): boolean {
    return canonicalMaterialId(materialId) !== 'duskwood' || isWoodArmorGroup(armorGroup);
}

/**
 * Pre-Remaster material ids still present in saved characters (mithral → dawnsilver, darkwood → duskwood).
 * Rules checks go through this alias. Saved mithral is left untouched; saved darkwood is rewritten to duskwood by
 * `migrateCharacter` (fix-materiali-it), the alias stays for data that has not passed through it.
 */
const LEGACY_MATERIAL_ALIASES: Record<string, string> = {
    mithral: 'dawnsilver',
    darkwood: 'duskwood',
};

export function canonicalMaterialId(material: string | null | undefined): string | undefined {
    if (!material) return undefined;
    return LEGACY_MATERIAL_ALIASES[material] ?? material;
}

export interface ArmorPenaltyResult {
    strengthRequirement: number | null; // +0 is a threshold too
    strengthMet: boolean;
    checkPenalty: number;            // applied penalty, <= 0
    speedPenalty: number;            // applied penalty in feet, <= 0
    hinderingPenalty?: number;       // separate from the reducible Speed penalty (Treasure Vault p. 8)
    baseCheckPenalty: number;
    baseSpeedPenalty: number;
    /** Armor has the noisy trait: its (base) check penalty applies to Stealth even when the Strength requirement is met */
    noisy: boolean;
    /** Armor has the flexible trait: its check penalty does not apply to Acrobatics or Athletics */
    flexible: boolean;
    /** In water the player can ignore the penalty to Acrobatics and Athletics on that roll. */
    aquadynamic?: boolean;
    /** Armored Stealth: how much the armor's penalty to Stealth checks is reduced (to a minimum penalty of 0), ≥ 0 */
    stealthReduction?: number;
}

export function getArmorPenalties(
    strMod: number,
    armor: ArmorPenaltyInput | null | undefined,
    overrides?: ArmorPenaltyOverrides
): ArmorPenaltyResult {
    if (!armor) {
        return { strengthRequirement: null, strengthMet: true, checkPenalty: 0, speedPenalty: 0, baseCheckPenalty: 0, baseSpeedPenalty: 0, noisy: false, flexible: false };
    }
    const traits = (armor.traits ?? []).map(t => t.toLowerCase());
    const easy = isEasyToWearMaterial(overrides?.material, armor.group);
    const requirement = armor.strength == null ? null : armor.strength - (easy ? 1 : 0);
    // «0 −» and not «−»: an armor without penalty gives 0, never -0
    const baseCheck = 0 - Math.abs(overrides?.checkPenaltyOverride ?? armor.checkPenalty ?? 0);
    // A manual Speed override is the final value the player typed: the material reduction applies only to the armor's own penalty
    const baseSpeed = overrides?.speedPenaltyOverride !== undefined
        ? 0 - Math.abs(overrides.speedPenaltyOverride)
        : Math.min(0, -Math.abs(armor.speedPenalty ?? 0) + (easy ? 5 : 0));
    const strengthMet = requirement === null || strMod >= requirement;

    const checkPenalty = strengthMet ? 0 : baseCheck;
    const speedPenalty = strengthMet ? Math.min(0, baseSpeed + 5) : baseSpeed;

    return {
        strengthRequirement: requirement,
        strengthMet,
        checkPenalty,
        speedPenalty,
        ...(traits.includes('hindering') ? { hinderingPenalty: -5 } : {}),
        baseCheckPenalty: baseCheck,
        baseSpeedPenalty: baseSpeed,
        noisy: traits.includes('noisy'),
        flexible: traits.includes('flexible'),
        ...(traits.includes('aquadynamic') ? { aquadynamic: true } : {}),
    };
}

/**
 * Skills keyed to Str or Dex are affected by the armor check penalty (unless they have the attack trait).
 * Pass the full ArmorPenaltyResult plus the skill id to apply the armor traits (Player Core, Armor Traits):
 * - flexible: the check penalty does not apply to Acrobatics or Athletics;
 * - noisy: the check penalty applies to Stealth even with the required Strength modifier.
 * A plain number keeps the old behavior (Str/Dex only).
 */
export function armorCheckPenaltyForSkill(
    ability: string,
    penalty: number | ArmorPenaltyResult,
    skillId?: string,
): number {
    if (ability !== 'str' && ability !== 'dex') return 0;
    if (typeof penalty === 'number') return penalty;
    const id = skillId?.toLowerCase();
    if (penalty.flexible && (id === 'acrobatics' || id === 'athletics')) return 0;
    if (penalty.noisy && id === 'stealth') return Math.min(0, penalty.baseCheckPenalty + (penalty.stealthReduction ?? 0));
    if (id === 'stealth') return Math.min(0, penalty.checkPenalty + (penalty.stealthReduction ?? 0));
    return penalty.checkPenalty;
}

/**
 * Check penalty that stays on Stealth although the armor's general check penalty is 0 (noisy armor with the Strength
 * requirement met). 0 when the general penalty already covers it, or when there is nothing left to show.
 */
export function remainingStealthPenalty(penalty: ArmorPenaltyResult): number {
    const stealth = armorCheckPenaltyForSkill('dex', penalty, 'stealth');
    return stealth !== penalty.checkPenalty ? stealth : 0;
}

/** A shield is broken when HP is at or below its break threshold (default half max HP). */
export function isShieldBroken(currentHp: number | undefined, breakThreshold: number | undefined, maxHp?: number): boolean {
    if (currentHp === undefined) return false;
    const bt = breakThreshold ?? (maxHp !== undefined ? Math.floor(maxHp / 2) : 0);
    return currentHp <= bt;
}
