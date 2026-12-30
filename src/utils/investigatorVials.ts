/**
 * Investigator: versatile vials (Alchemical Sciences), formulary allowance and Athletic Strategist.
 * Pure functions; the state is Character.investigatorVials (vials spent since the last long rest).
 */
import type { Character } from '../types/character';
import { armorCheckPenaltyForSkill } from './armorPenalties';
import { armorAttackLabels, armorWaterLabels } from '../i18n/armorAttackLabels';
import { getEquippedArmorPenalties } from './inventorArmor';
import { abilityImprovement, getAbilityModifier, rollModifiers } from './pf2e-math';
import { calculateConditionPenalties, getEffectiveConditions, getSkillPenaltyParts } from './conditionModifiers';
import { getCharacterAbpSkillPotency } from './sheetSkillDefinitions';
import { getVersatileVialsCount, hasAlchemicalSciences } from './investigatorMethodology';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';
import { addDailyItem } from './alchemistQuickAlchemy';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { hasClassFeatureOf } from './classFeatureOf';
import { ruleEquipment } from './grantedItemsActive';
import { isItemInUse } from './itemInUse';
import { skillProficiency } from './skillProficiency';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

/** Vials spent since the last long rest, never above the daily maximum. */
export function getVersatileVialsUsed(character: Character): number {
    if (!hasAlchemicalSciences(character)) return 0;
    const used = Math.max(0, Math.floor(character.investigatorVials?.used ?? 0));
    return Math.min(used, getVersatileVialsCount(character));
}

export function getVersatileVialsRemaining(character: Character): number {
    return Math.max(0, getVersatileVialsCount(character) - getVersatileVialsUsed(character));
}

/** Quick Tincture: turns one vial into an elixir/tool you know the formula of. No-op without a vial left. */
export function spendVersatileVial(character: Character): Character {
    if (getVersatileVialsRemaining(character) <= 0) return character;
    return { ...character, investigatorVials: { used: getVersatileVialsUsed(character) + 1 } };
}

/** Manual correction (mistaken tap) or partial recovery. */
export function restoreVersatileVial(character: Character): Character {
    const used = getVersatileVialsUsed(character);
    if (used <= 0) return character;
    return { ...character, investigatorVials: { used: used - 1 } };
}

/** Daily preparations: the vials are created again. */
export function resetVersatileVials(character: Character): Character {
    if (!character.investigatorVials) return character;
    return { ...character, investigatorVials: { used: 0 } };
}

export function hasAlchemicalDiscoveries(character: Character): boolean {
    return hasEffectiveFeat(character, 'alchemical-discoveries');
}

/**
 * Formulas granted by Alchemical Sciences: 2 common 1st-level elixirs/tools at level 1,
 * then 1 per level gained (2 with Alchemical Discoveries). Alchemical Crafting formulas are separate.
 */
export function getInvestigatorFormulaAllowance(character: Character): number {
    if (!hasAlchemicalSciences(character)) return 0;
    const gained = Math.max(0, (character.level || 1) - 1);
    return 2 + gained * (hasAlchemicalDiscoveries(character) ? 2 : 1);
}

/**
 * Athletic Strategist: when the Devise a Stratagem roll replaces the Athletics check (Disarm, Grapple,
 * Reposition, Shove, Trip) you use Intelligence instead of Strength. Returns the extra bonus over the
 * Athletics modifier already computed with Strength. Proficiency is unchanged.
 */
export function getAthleticStrategistBonus(character: Character): number {
    return athleticStrategistSubstitution(character)?.bonus ?? 0;
}

export function athleticStrategistSubstitution(character: Character) {
    if (!hasEffectiveFeat(character, 'athletic-strategist') || !hasClassFeatureOf(character, 'Investigator')) return;
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const armor = getEquippedArmorPenalties(character);
    const potency = getCharacterAbpSkillPotency(character).athletics ?? 0;
    const contribution = (ability: 'str' | 'int') => {
        // An ability-based effect has one copy per original skill. Count the source once on the new check.
        const effects = new Map((character.buffs ?? []).filter(b => b.skillAbility === ability)
            .map(b => [`${b.source}:${b.type}`, { ...b, selector: 'skill-athletics' as const }]));
        const buffs = [...(character.buffs ?? []).filter(b => !b.skillAbility), ...effects.values()];
        const { bonus, existing } = rollModifiers('skill-athletics', buffs, [],
            ['skill-athletics', 'skill-*', 'skill-check'], getSkillPenaltyParts(ability, penalties), potency);
        // The ordinary Athletics row already includes its armor penalty. Re-evaluate it for each ability.
        const check = armorCheckPenaltyForSkill(ability, armor, 'athletics');
        return { total: getAbilityModifier(character.abilityScores[ability]) + bonus + check, existing };
    };
    const str = contribution('str'), int = contribution('int');
    const bonus = abilityImprovement(str, int);
    if (bonus > 0) return { bonus, replacementSkillBonuses: int.existing, exclusiveGroup: 'athletics-attack' };
}

/** Only offer the armor exception when the character has an attack that can use Thievery. */
function hasThieveryAttack(character: Character): boolean {
    if (hasEffectiveFeat(character, 'dirty-trick', 'sly-disarm')) return true;
    return ruleEquipment(character.equipment).some(item => {
        if (item.id === 'APZJC0A469gBozf1' || item.id === 'blade-of-the-rabbit-prince') {
            return isItemInUse(character, item); // Trip or Disarm with the held blade
        }
        if ((item.id === 'y1vxwZhnvjBz9HRn' || item.id === 'the-crows') && item.invested) {
            // Disarm is a passive benefit, independent of the card's daily activation.
            const rank = character.skills.find(s => s.name.toLowerCase() === 'thievery')?.proficiency ?? 'untrained';
            return skillProficiency(character, rank, 'thievery', 'thievery').rank !== 'untrained';
        }
        return false;
    });
}

/**
 * Optional roll modifiers / reminders of Investigator feats that depend on the target or the situation
 * (ticked by the player per roll, never always on):
 * - Takedown Expert: any Strike may be nonlethal without the usual -2 circumstance penalty.
 * - Just One More Thing: rerolling a failed Feint/Request/Demoralize doubles the Pursue a Lead investigation bonus
 *   when the target is part of an active investigation (the reroll already gets the bonus once from the toggle; this is the extra).
 */
export function getInvestigatorSituationalModifiers(character: Character): Array<{
    id: string; name: string; bonus: number; bonusType: string; selectors: string[]; conditions: string[]; source: string; sourceIt?: string;
    degreeNote?: string; degreeNoteIt?: string;
    exclusiveGroup?: string; excludeSelectors?: string[];
}> {
    const out = [];
    // Player Core pp. 271, 416. Escape allows both Athletics and Acrobatics for everyone.
    // Athletic Strategist already replaces the entire Strength contribution, including armor.
    const armor = getEquippedArmorPenalties(character);
    for (const skill of ['athletics', 'acrobatics', 'thievery'] as const) {
        const check = armorCheckPenaltyForSkill(skill === 'athletics' ? 'str' : 'dex', armor, skill);
        if (check >= 0) continue;
        if (skill === 'thievery' && !hasThieveryAttack(character)) continue;
        // Attack and aquadynamic can exempt the same check, but the row only lost the penalty once.
        const exemption = (reason: string, label: { en: string; it: string }) => ({
            id: `armor:${skill}-${reason}`, name: label.en, source: label.en, sourceIt: label.it,
            bonus: -check, bonusType: 'untyped', selectors: [`skill-${skill}`], conditions: [],
            excludeSelectors: ['initiative'], exclusiveGroup: `${skill}-attack`,
        });
        out.push(exemption('attack', armorAttackLabels[skill]));
        if (armor.aquadynamic && skill !== 'thievery') out.push(exemption('water', armorWaterLabels[skill]));
    }
    if (hasEffectiveFeat(character, 'takedown-expert')) {
        out.push({
            id: 'investigator:takedown-expert:nonlethal', name: 'Takedown Expert', bonus: 0, bonusType: 'untyped',
            selectors: ['attack'], conditions: [], source: 'Takedown Expert', sourceIt: 'Esperto di Atterramento',
            degreeNote: 'nonlethal Strike without the -2 circumstance penalty', degreeNoteIt: 'Colpo non letale senza la penalità di circostanza di -2',
        });
    }
    if (hasEffectiveFeat(character, 'just-one-more-thing')) {
        // Investigator Expertise is a 9th-level class feature, not a feat (Player Core 2): the level is the whole rule.
        const bonus = (character.level || 1) >= 9 ? 2 : 1;
        out.push({
            id: 'investigator:just-one-more-thing', name: 'Just One More Thing', bonus, bonusType: 'untyped',
            selectors: ['skill-deception', 'skill-diplomacy', 'skill-intimidation'],
            conditions: ['reroll of a failed Feint, Request or Demoralize; target involved in an active investigation (doubles the Pursue a Lead bonus)'],
            source: 'Just One More Thing', sourceIt: "Un'Ultima Cosa",
        });
    }
    return out;
}

type GearLike = ReturnType<typeof getCraftingFormulaItems>[number];

/**
 * Alchemical elixirs and tools only (what Alchemical Sciences formulas and Quick Tincture allow): no bombs, poisons,
 * drugs, mutagens, potions or alchemical food. Foundry files tools as consumable category "other".
 */
export function isAlchemicalElixirOrTool(item: GearLike): boolean {
    if (!item.traits.includes('alchemical') || !item.traits.includes('consumable')) return false;
    if (!('category' in item) || item.category !== 'consumable') return false;
    if (['bomb', 'poison', 'drug', 'mutagen', 'potion'].some(t => item.traits.includes(t))) return false;
    if ('otherTags' in item && item.otherTags?.includes('alchemical-food')) return false;
    const cat = 'consumableCategory' in item ? item.consumableCategory : undefined;
    return item.traits.includes('elixir') || cat === 'elixir' || cat === 'other';
}

/** Formulas picked with Alchemical Sciences (also copied into Character.formulas, the shared formula book). */
export function getInvestigatorFormulas(character: Character): string[] {
    return hasAlchemicalSciences(character) ? (character.investigatorFormulas || []) : [];
}

/**
 * Options for the next granted formula: common alchemical elixirs/tools; the first two are 1st level,
 * later ones any level up to the character's level. Already known formulas are excluded.
 */
export function getInvestigatorFormulaOptions(character: Character) {
    if (!hasAlchemicalSciences(character)) return [];
    const picked = getInvestigatorFormulas(character);
    const known = new Set([...(character.formulas || []), ...picked]);
    const first = picked.length < 2;
    return getCraftingFormulaItems().filter(item => isAlchemicalElixirOrTool(item) && item.rarity === 'common'
        && !known.has(item.id) && (first ? item.level === 1 : item.level <= (character.level || 1)));
}

export function addInvestigatorFormula(character: Character, itemId: string): Character {
    const picked = getInvestigatorFormulas(character);
    if (picked.length >= getInvestigatorFormulaAllowance(character)) return character;
    if (!getInvestigatorFormulaOptions(character).some(item => item.id === itemId)) return character;
    return { ...character, investigatorFormulas: [...picked, itemId], formulas: [...(character.formulas || []), itemId] };
}

export function removeInvestigatorFormula(character: Character, itemId: string): Character {
    const picked = getInvestigatorFormulas(character);
    if (!picked.includes(itemId)) return character;
    return { ...character, investigatorFormulas: picked.filter(id => id !== itemId), formulas: (character.formulas || []).filter(id => id !== itemId) };
}

/** Quick Tincture: known formulas (any source) of alchemical elixirs/tools a vial can become, up to the character's level. */
export function getQuickTinctureOptions(character: Character) {
    const known = new Set(character.formulas || []);
    return getCraftingFormulaItems().filter(item => known.has(item.id) && isAlchemicalElixirOrTool(item) && item.level <= (character.level || 1));
}

/** Spends one vial and adds the chosen item to the daily items. No-op without a vial or without that formula. */
export function applyQuickTincture(character: Character, itemId: string): Character {
    if (getVersatileVialsRemaining(character) <= 0) return character;
    if (!getQuickTinctureOptions(character).some(item => item.id === itemId)) return character;
    return addDailyItem(spendVersatileVial(character), itemId, 1);
}
