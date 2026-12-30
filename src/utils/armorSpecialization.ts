/**
 * Armor specialization granted by Armor Expertise (medium and heavy armor): resistance by armor group
 * (composite: piercing, leather: bludgeoning, plate: slashing, skeletal: precision, chain: critical hits),
 * computed from the equipped armor. The value comes from the Foundry rules of the class feature
 * (`1 + @armor.system.runes.potency`): base for the category plus the potency (ABP defense potency counts).
 * Armor Mastery adds nothing here (it only raises the proficiency rank).
 */

import type { Character } from '../types/character';
import { getClassFeatureByName } from '../data/classFeatures';
import { getReachedClassFeatures } from './activeRules';
import { getEquippedArmorEntry } from './equippedDefense';
import { isArmorSuppressedByForm } from './acSuppression';
import { wearsInnovationArmor } from './classFeatureChoices';
import { getAlteredWornArmor } from './armorAlterations';

export interface ArmorSpecializationResistance {
    type: string;
    value: number;
}

const FEATURE_NAME = 'Armor Expertise';

export function getArmorSpecializationResistances(character: Character): ArmorSpecializationResistance[] {
    if (!character.equippedArmor) return [];
    // Vapor Form / Body of Air: "all other effects and bonuses from armor" are lost, the armor specialization included
    if (isArmorSuppressedByForm(character)) return [];
    const features = getReachedClassFeatures(character);
    // Inventor's Medium Armor Expertise gives the critical specialization effect with the armor innovation only
    const reached = features.some(f => f.name === FEATURE_NAME)
        || (features.some(f => f.name === 'Medium Armor Expertise') && wearsInnovationArmor(character).worn);
    if (!reached) return [];
    // The category the worn items give the armor counts (Armored Skirt: one step heavier, lotto H2)
    const armor = getAlteredWornArmor(character);
    if (!armor) return [];
    const feature = getClassFeatureByName(FEATURE_NAME);
    // `1 + @armor.system.runes.potency`: the rune's potency; with the Automatic Bonus Progression the potency runes are removed
    // (GM Core), so 0 (the AC's ABP defense bonus is not a rune)
    const potency = character.variantRules?.automaticBonusProgression
        ? 0
        : (getEquippedArmorEntry(character)?.runes as { potencyRune?: number } | undefined)?.potencyRune ?? 0;
    const out: ArmorSpecializationResistance[] = [];
    for (const rule of (feature?.rules || []) as Array<Record<string, unknown>>) {
        if (rule.key !== 'Resistance' || !Array.isArray(rule.predicate)) continue;
        const atoms = rule.predicate.map(String);
        if (!atoms.includes(`armor:category:${armor.category}`) || !atoms.includes(`armor:group:${armor.group}`)) continue;
        const base = parseInt(String(rule.value), 10);
        if (!Number.isFinite(base)) continue;
        out.push({ type: String(rule.type), value: base + potency });
    }
    return out;
}
