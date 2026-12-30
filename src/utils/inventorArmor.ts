/**
 * Inventor armor innovation: Heavy Construction (breakthrough modification, Power Suit only).
 * Foundry ItemAlteration rules on the innovation armor: category heavy, Strength 3, Bulk 3, bulwark + entrench
 * traits, Speed penalty -10 ft (none when the Strength modifier is at least +3). The armor keeps the proficiency
 * of medium armor (MartialProficiency sameAs medium), so proficiency lookups must use the base (medium) category.
 */
import type { Character } from '../types/character';
import type { LoadedArmor } from '../data/pf2e-loader';
import { getArmor, getFeatById, getShields, getSpellById } from '../data/pf2e-loader';
import { getInnovationSuit } from './classFeatureChoices';
import { getActiveWeaponModifications } from './inventorWeapon';
import { getEquippedArmorEntry } from './equippedDefense';
import { hasArmorBreakActive } from './armorBreak';
import { isArmorSuppressedByForm } from './acSuppression';
import { getActiveWildShapeForm, isWildShaped } from './druidWildShape';
import { getActiveBattleForm, isActiveMorph } from './battleFormState';
import { getEffectiveFeats } from './featSlotUsage';
import { allCharacterSpellIds } from './characterSpellIds';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { applyWornArmorAlterations } from './armorAlterations';
import { getArmorPenalties, type ArmorPenaltyOverrides, type ArmorPenaltyResult } from './armorPenalties';
import { getArmorProficiencyRank } from './armorItemProficiency';
import { getAbilityModifier } from './abilityModifier';

const HEAVY_CONSTRUCTION_TRAITS = ['bulwark', 'entrench-melee', 'entrench-ranged'];

/** Heavy Construction is taken (slot reached) and the Power Suit innovation armor is worn. */
export function hasActiveHeavyConstruction(character: Character): boolean {
    if (!character.equippedArmor) return false;
    if (!getActiveWeaponModifications(character).some(n => n.toLowerCase() === 'heavy construction')) return false;
    return getInnovationSuit(character) === 'power';
}

/** The armor with the Heavy Construction alterations applied (unchanged when it does not apply). */
export function applyHeavyConstruction(character: Character, armor: LoadedArmor | undefined): LoadedArmor | undefined {
    if (!armor || armor.id !== character.equippedArmor || !hasActiveHeavyConstruction(character)) return armor;
    return {
        ...armor,
        category: 'heavy',
        strength: 3,
        bulk: 3,
        speedPenalty: -10,
        traits: [...armor.traits, ...HEAVY_CONSTRUCTION_TRAITS.filter(t => !armor.traits.includes(t))],
    };
}

/** Equipped armor data with the alterations applied: of the worn items (Armored Skirt, lotto H2) and of the innovation (Heavy Construction). */
export function getEffectiveEquippedArmor(character: Character): LoadedArmor | undefined {
    const armor = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
    return applyHeavyConstruction(character, applyWornArmorAlterations(character, armor));
}

/** Druid Wild Shape is on in a battle form (every form except Humanoid Form, which is not a battle form). */
function isInWildShapeBattleForm(character: Character): boolean {
    if (!isWildShaped(character)) return false;
    const form = getActiveWildShapeForm(character);
    return form ? form.formType !== 'humanoid' : true;
}

/**
 * The character is in a polymorph battle form: Druid Wild Shape (tracked on the sheet), a form switched on from the Form
 * tab (`Character.battleForm`, utils/battleFormState.ts) or, for sources without data (Avatar, items...), the player's
 * manual "battle form active" switch.
 */
export function isInBattleForm(character: Character): boolean {
    return isInWildShapeBattleForm(character) || (!!getActiveBattleForm(character) && !isActiveMorph(character)) || !!character.manualBattleForm;
}

/** Switch the manual battle form on/off (off drops the field). The caller recalculates the character afterwards. */
export function setManualBattleForm(character: Character, on: boolean): Character {
    if (on) return character.manualBattleForm ? character : { ...character, manualBattleForm: true };
    if (character.manualBattleForm === undefined) return character;
    const { manualBattleForm: _off, ...rest } = character;
    return rest as Character;
}

const textOf = (item: { description?: string; rawDescription?: string }) => `${item.rawDescription ?? ''} ${item.description ?? ''}`.toLowerCase();

/** A polymorph spell or feat that turns the character into a battle form (polymorph trait + "battle form" in its text). */
function grantsBattleForm(item: { traits: string[]; description?: string; rawDescription?: string } | undefined): boolean {
    return !!item && item.traits.some(t => t.toLowerCase() === 'polymorph') && textOf(item).includes('battle form');
}

/** The character has a source of a polymorph battle form: such a spell (known, prepared, innate, focus...) or a feat that grants one. */
export function hasBattleFormSource(character: Character): boolean {
    for (const id of allCharacterSpellIds(character)) {
        if (grantsBattleForm(getSpellById(id))) return true;
    }
    // Con effetto: un talento sopra il livello attuale non apre la riga «forma da battaglia» (invariante del builder)
    return getEffectiveFeats(character).some(f => grantsBattleForm(getFeatById(f.featId)));
}

/**
 * The situational-panel row "battle form active" exists only for a manual battle form: hidden while Wild Shape or the
 * Form tab (`Character.battleForm`) drives the state, shown when the switch is already on (to switch it off), or when the
 * character has a source of a battle form (polymorph spell or feat) AND the worn armor has a check penalty / Speed
 * reduction / noisy trait to ignore.
 */
export function showManualBattleFormToggle(character: Character): boolean {
    if (isInWildShapeBattleForm(character) || (getActiveBattleForm(character) && !isActiveMorph(character))) return false;
    if (character.manualBattleForm) return true;
    if (!hasBattleFormSource(character)) return false;
    const armor = getEffectiveEquippedArmor(character);
    if (!armor) return false;
    const r = getEffectiveArmorPenalties(character, armor);
    return r.checkPenalty !== 0 || r.speedPenalty !== 0 || r.noisy;
}

/** The panel row is shown AND switched on: the only case the row counts as an active situation (badge). */
export function isManualBattleFormRowOn(character: Character): boolean {
    return !!character.manualBattleForm && showManualBattleFormToggle(character);
}

const STEALTH_REDUCTION_BY_RANK: Record<string, number> = { trained: 1, expert: 1, master: 2, legendary: 3 };

/**
 * Feats that change what the worn armor costs (lotto F3, AdjustModifier of the armor penalties):
 * - Unburdened Iron (dwarf): «Ignore the reduction to your Speed from any armor you wear»;
 * - Hellknight Mobility: «When wearing heavy armor, if you meet the Strength requirement, instead of reducing the movement penalty by 5 feet, you reduce the penalty by 10 feet»;
 * - Armored Stealth: «When you wear non-noisy armor with which you are trained, your penalty to Stealth checks is reduced by 1 (to a minimum penalty of 0). If you're a master
 *   in Stealth, reduce the penalty by 2, and if you're legendary, reduce the penalty by 3. If your armor has the noisy trait, instead … you ignore the effects of the noisy trait».
 */
function applyArmorPenaltyFeats(character: Character, armor: LoadedArmor | undefined, result: ArmorPenaltyResult): ArmorPenaltyResult {
    if (!armor) return result;
    let out = result;
    if (characterHasEffectiveFeatId(character, 'unburdened-iron')) out = { ...out, speedPenalty: 0 };
    else if (characterHasEffectiveFeatId(character, 'hellknight-mobility') && armor.category === 'heavy' && out.strengthMet) out = { ...out, speedPenalty: Math.min(0, out.speedPenalty + 5) };
    if (characterHasEffectiveFeatId(character, 'armored-stealth')) {
        // «…non-noisy armor with which you are trained»: trained with this armor, by its category or by a rule that names it (the noisy trait is ignored whatever the training: the feat says so for noisy armor)
        const armorTrained = getArmorProficiencyRank(character, armor) !== 'untrained';
        const rank = character.skills?.find(s => s.name.toLowerCase() === 'stealth')?.proficiency;
        out = out.noisy ? { ...out, noisy: false } : { ...out, stealthReduction: armorTrained ? STEALTH_REDUCTION_BY_RANK[String(rank)] ?? 0 : 0 };
    }
    return out;
}

/** Check / Speed penalties of the equipped armor; Heavy Construction removes the Speed penalty at Str +3. */
export function getEffectiveArmorPenalties(
    character: Character,
    armor: LoadedArmor | undefined,
    overrides?: ArmorPenaltyOverrides,
): ArmorPenaltyResult {
    const strMod = getAbilityModifier(character.abilityScores?.str ?? 10);
    const adjusted = applyHeavyConstruction(character, applyWornArmorAlterations(character, armor));
    // The special material of the worn armor (dawnsilver / duskwood) is read from its inventory entry, so callers need not pass it
    const material = overrides?.material ?? (getEquippedArmorEntry(character)?.customization as { material?: string } | undefined)?.material;
    const result = applyArmorPenaltyFeats(character, adjusted, getArmorPenalties(strMod, adjusted, { ...overrides, material }));
    // Battle form (Player Core, polymorph battle forms): "Ignore your armor's check penalty and Speed reduction" (noisy included)
    if (isInBattleForm(character)) return { ...result, checkPenalty: 0, speedPenalty: 0, noisy: false };
    // Vapor Form / Body of Air: the armor loses "all other effects and bonuses from armor" (check penalty, Speed reduction, noisy)
    // (the base values and the Strength requirement go too, so no Stealth leftover and no penalty line in the Defense panel)
    if (isArmorSuppressedByForm(character)) {
        return { ...result, strengthRequirement: null, strengthMet: true, checkPenalty: 0, speedPenalty: 0, hinderingPenalty: 0, baseCheckPenalty: 0, baseSpeedPenalty: 0, noisy: false };
    }
    if (armor?.id === character.equippedArmor && hasArmorBreakActive(character)) {
        return { ...result, speedPenalty: 0, hinderingPenalty: 0 };
    }
    if (applyHeavyConstruction(character, armor) !== armor && strMod >= 3 && !overrides?.speedPenaltyOverride) return { ...result, speedPenalty: 0 };
    return result;
}

/**
 * Speed penalty of the shield in hand (Tower Shield -5, Fortress Shield -10, custom ones), in feet, <= 0. Player Core p. 274: «A shield's Speed penalty applies whenever
 * your character is holding the shield, whether they have raised it or not», so a broken one counts too, and no Strength threshold reduces it (only armor has one).
 * None in a battle form: the gear is absorbed, nothing is held.
 */
export function getHeldShieldSpeedPenalty(character: Character): number {
    if (!character.equippedShield || isInBattleForm(character)) return 0;
    return Math.min(0, -Math.abs(getShields().find(s => s.id === character.equippedShield)?.speedPenalty ?? 0));
}

/**
 * Penalties of the worn armor as the sheet counts them (skills, Speeds, print, DCs): catalog armor, overrides typed in the armor options, alterations.
 * Single source: pass `getEffectiveArmorPenalties` an armor only to preview another one. An armor that cannot be read gives no penalty.
 */
export function getEquippedArmorPenalties(character: Character): ArmorPenaltyResult {
    try {
        const armor = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : undefined;
        return getEffectiveArmorPenalties(character, armor, getEquippedArmorEntry(character)?.customization as ArmorPenaltyOverrides | undefined);
    } catch {
        return getArmorPenalties(0, null);
    }
}
