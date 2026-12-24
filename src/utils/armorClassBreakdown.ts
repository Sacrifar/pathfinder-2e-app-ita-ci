import { getCustomMaxDexCapBonus } from './customEffects';
import type { Character } from '../types';
import type { LoadedArmor } from '../data/pf2e-loader';
import { getShields } from '../data/pf2e-loader';
import { calculateProficiencyBonusWithVariant, getAbilityModifier, getABPBonuses, getAcDexCap, ProficiencyRank } from './pf2e-math';
import { isArmorSuppressedByForm, getUnarmoredDefenseRank } from './acSuppression';
import { applyWornArmorAlterations, getWornArmorAcDelta } from './armorAlterations';
import { getRaisedShieldAcBonus } from './sheetStats';

/** Values of the armor options form that change the AC (everything else is read from the character). */
export interface ArmorClassFormValues {
    potencyRune?: number;
    bonusAC?: number;
    dexCapOverride?: number;
}

export interface ArmorClassBreakdown {
    base: number;
    dexMod: number;
    /** Lowest Dex cap among the armor (or its override) and worn items; 99 = no cap */
    dexCap: number;
    /** Dexterity actually added to AC (modifier limited by the cap) */
    dex: number;
    proficiencyRank: string;
    proficiency: number;
    /** Armor's own AC bonus */
    armorBonus: number;
    /** Item bonus from the potency rune (or the ABP defense potency) */
    itemBonus: number;
    /** Manual "Bonus AC" */
    manualBonus: number;
    /** AC without conditions or shield */
    total: number;
    /** Bonus of the equipped shield when raised (undefined without shield) */
    shieldBonus?: number;
    /** `total` plus the raised shield bonus */
    totalWithShield?: number;
}

const RANKS: Record<string, ProficiencyRank> = {
    trained: ProficiencyRank.Trained,
    expert: ProficiencyRank.Expert,
    master: ProficiencyRank.Master,
    legendary: ProficiencyRank.Legendary,
};

/**
 * Read-only AC breakdown for the armor options modal. Uses the same terms as `calculateACWithABP`
 * (10 + capped Dex + armor bonus + proficiency + potency/ABP item bonus + manual bonus), with the form values
 * previewed instead of the saved ones. Conditions, stances and buffs are not included.
 */
export function getArmorClassBreakdown(character: Character, armor: LoadedArmor, form: ArmorClassFormValues): ArmorClassBreakdown {
    const dexMod = getAbilityModifier(character.abilityScores?.dex ?? 10);
    // Vapor Form / Body of Air: no armor effects (Dex cap, bonus, potency, manual bonus) and the "Unarmored" rank (same rule as calculateACWithABP)
    const formOn = isArmorSuppressedByForm(character);
    // The worn armor carries the change of the worn items (Armored Skirt: lotto H2); a manual cap from the form wins
    const worn = armor.id === character.equippedArmor ? applyWornArmorAlterations(character, armor) ?? armor : armor;
    const baseCap = getAcDexCap(character, form.dexCapOverride ?? worn.dexCap ?? 99);
    const dexCap = baseCap >= 99 ? baseCap : baseCap + getCustomMaxDexCapBonus(character); // Custom Pack: Max Dex Armor Cap effect
    const dex = Math.min(dexMod, dexCap);
    const proficiencyRank = formOn ? getUnarmoredDefenseRank(character) : (character.armorClass?.proficiency || 'untrained');
    const proficiency = calculateProficiencyBonusWithVariant(
        character.level || 1,
        RANKS[proficiencyRank] ?? ProficiencyRank.Untrained,
        character.variantRules?.proficiencyWithoutLevel,
    );
    // Worn armor: the saved value (same as calculateACWithABP), which carries the ItemAlteration of a granted armor
    // (Reinforced Chassis +3/+4/+5). Another armor previewed in the modal keeps its own bonus.
    // Vapor Form / Body of Air: the armor's bonus and the potency are item bonuses, lost while the effect is on (same rule as getAC)
    const noItem = formOn;
    const armorBonus = noItem ? 0 : armor.id === character.equippedArmor && typeof character.armorClass?.acBonus === 'number'
        ? character.armorClass.acBonus + getWornArmorAcDelta(character).acBonus
        : (worn.acBonus || 0);
    const itemBonus = noItem ? 0 : character.variantRules?.automaticBonusProgression
        ? getABPBonuses(character.level || 1).defense
        : (form.potencyRune ?? 0);
    const manualBonus = formOn ? 0 : (form.bonusAC ?? 0);
    const total = 10 + dex + armorBonus + proficiency + itemBonus + manualBonus;

    const shield = character.equippedShield ? getShields().find(s => s.id === character.equippedShield) : undefined;
    const shieldBonus = shield ? getRaisedShieldAcBonus(character, shield) : undefined;

    return {
        base: 10, dexMod, dexCap, dex, proficiencyRank, proficiency, armorBonus, itemBonus, manualBonus, total,
        shieldBonus,
        totalWithShield: shieldBonus === undefined ? undefined : total + shieldBonus,
    };
}
