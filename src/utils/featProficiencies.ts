/**
 * Armor, weapon and class DC proficiencies granted by feat subfeatures (archetype dedications).
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { getFeatById } from '../data/pf2e-loader';
import { armorStepOrder, compareFeatSlots, getEffectiveFeats } from './featSlotUsage';
import type { Character, AbilityName } from '../types';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';
import { evaluatePredicate, processRollOptions, evaluateEffectValue } from './featPredicates';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';

/**
 * Apply subfeatures proficiencies from feats (armor, weapons, class DC, spellcasting, etc.)
 * Returns updated character with all proficiencies applied
 */
export function applySubfeaturesProficiencies(character: Character): Character {
    console.log(`[applySubfeaturesProficiencies] START - Processing ${character.feats?.length || 0} feats for character at level ${character.level}`);

    const updated = { ...character };
    // Rebuilt from the feats below on every pass (a removed feat must not leave its name behind)
    delete updated.spellcastingFromFeats;

    // Initialize arrays if not present
    if (!updated.weaponProficiencies) {
        updated.weaponProficiencies = [];
    }
    if (!updated.armorProficiencies) {
        updated.armorProficiencies = [];
    }
    if (!updated.classDCs) {
        updated.classDCs = [];
    }

    // Collect all proficiencies from feats
    const ordered = getEffectiveFeats(character).sort((a, b) => (a.level ?? 1) - (b.level ?? 1)
        || armorStepOrder(a) - armorStepOrder(b) || compareFeatSlots(a, b));
    for (const charFeat of ordered) {
        // Only process feats at or below current level
        if (charFeat.level > character.level) {
            continue;
        }

        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;

        // Weapon Proficiency is applied below (its martial rank depends on what the class already has)
        const proficiencies = feat.id === 'weapon-proficiency' ? undefined : feat.subfeatures?.proficiencies;

        // Build choices map from feat's choices array (for class DC ability score selection)
        const choices: Record<string, string> = {};
        if (charFeat.choices && Array.isArray(charFeat.choices)) {
            const featChoices = parseFeatChoices(feat);
            charFeat.choices.forEach((choiceValue: string, index: number) => {
                if (featChoices[index]) {
                    choices[featChoices[index].flag] = choiceValue;
                }
            });
        }

        // Apply subfeatures proficiencies first
        if (proficiencies) {
            // Apply armor proficiencies (light, medium, heavy)
            for (const armorType of ['light', 'medium', 'heavy'] as const) {
                if (proficiencies[armorType]?.rank) {
                    const rank = proficiencyRankFromNumber(proficiencies[armorType].rank!);
                    applyArmorProficiency(updated, armorType, rank);
                }
            }

            // Apply weapon proficiencies (unarmed, simple, martial, advanced: Diverse Weapon Expert, Arcana of Iron)
            for (const weaponType of ['unarmed', 'simple', 'martial', 'advanced'] as const) {
                if (proficiencies[weaponType]?.rank) {
                    const rank = proficiencyRankFromNumber(proficiencies[weaponType].rank!);
                    applyWeaponProficiency(updated, weaponType, rank);
                }
            }

            // Apply class DC proficiencies
            for (const [classType, data] of Object.entries(proficiencies)) {
                // Skip if it's not a class DC (armor/weapon types already handled). Saving throws and Perception are not class DCs either:
                // their rank (Evasiveness, Juggernaut's Fortitude, Resolute, Master Spotter…) is applied by recalculateSavesAndPerception
                // (a feat rule), never as a made-up «reflex»/«perception» class DC.
                if (['light', 'medium', 'heavy', 'unarmed', 'simple', 'martial', 'advanced', 'spellcasting', 'fortitude', 'reflex', 'will', 'perception'].includes(classType)) {
                    continue;
                }

                // Check if this looks like a class DC (has rank property)
                if (data && typeof data === 'object' && 'rank' in data) {
                    const classDCData = data as { rank?: number; attribute?: string };
                    if (classDCData.rank) {
                        const rank = proficiencyRankFromNumber(classDCData.rank);
                        // For archetype dedications, prefer user's choice over hardcoded attribute
                        // This allows players to choose the ability score for archetype Class DCs
                        const abilityScore = choices.attribute || classDCData.attribute;
                        applyClassDCProficiency(updated, classType, rank, abilityScore);
                    }
                }
            }

            // Handle spellcasting proficiency
            if (proficiencies.spellcasting?.rank) {
                // Spellcasting is handled separately in the character sheet
                // This just marks that the character has spellcasting from this archetype
                if (!updated.spellcastingFromFeats) {
                    updated.spellcastingFromFeats = [];
                }
                const sourceFeat = feat.name;
                if (!updated.spellcastingFromFeats.includes(sourceFeat)) {
                    updated.spellcastingFromFeats.push(sourceFeat);
                }
            }

            // Languages granted by subfeatures (Druid Dedication: Wildsong) are NOT pushed here: recalculateLanguages
            // rebuilds them from scratch (languageChoicesFor/featGranted). Pushing into the shared `languages` array
            // mutated the previous Character and added a lowercase duplicate (N2).
        }

        // Also process ActiveEffectLike rules for weapon proficiencies (e.g., alchemical bombs)
        // This handles cases like Alchemist Dedication which grants training in "weapon-base-alchemical-bomb"
        if (feat.rules && Array.isArray(feat.rules)) {
            // Process RollOption rules first (needed for predicates)
            const rollOptions = processRollOptions(updated);

            // Weapon Proficiency: martial weapons, or an advanced weapon of your choice (handled below)
            const isWeaponProficiencyFeat = feat.id === 'weapon-proficiency';
            if (isWeaponProficiencyFeat) applyWeaponProficiencyFeat(updated, charFeat.choices?.[0]);

            for (const rule of feat.rules) {
                if (isWeaponProficiencyFeat) break;
                if (rule.key === 'ActiveEffectLike' && rule.path && rule.mode === 'upgrade') {
                    // Check if this effect has a predicate: sheet predicates (self:level, class, feats) first,
                    // roll-option predicates (defense:…, choice options) when the sheet can't decide
                    if (rule.predicate) {
                        const outcome = evaluateSheetPredicate(rule.predicate, buildSheetFacts(updated));
                        if (outcome === 'fail') continue;
                        if (outcome === 'conditional' && !evaluatePredicate(updated, rule.predicate)) {
                            continue; // Skip this effect if predicate doesn't match
                        }
                    }

                    // Check if this is a weapon proficiency effect
                    const path = rule.path.replace(/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([^}]+)\}/, (_m: string, flag: string) => charFeat.choiceMap?.[flag] || choices[flag] || '');
                    const weaponMatch = path.match(/system\.proficiencies\.attacks\.(.+)\.rank/);
                    if (weaponMatch) {
                        if (weaponMatch[1] === 'weapon-base-') continue;
                        const weaponCategory = weaponMatch[1].replace(/^weapon-base-/, 'weapon:');
                        const value = evaluateEffectValue(rule.value, updated, rollOptions);
                        if (value > 0) {
                            const rank = proficiencyRankFromNumber(value);
                            applyWeaponProficiency(updated, weaponCategory, rank);
                        }
                    }

                    // Check if this is an armor proficiency effect
                    // The category may come from the feat's choice (Armor Proficiency: {item|flags...armorProficiency})
                    const armorMatch = path.match(/system\.proficiencies\.defenses\.(light|medium|heavy|unarmored)\.rank/);
                    if (armorMatch) {
                        const armorCategory = armorMatch[1];
                        // Earlier slots have already been applied. Use the same ChoiceSet predicates as the plan.
                        if (feat.id === 'armor-proficiency') {
                            const step = parseFeatChoices(feat).find(c => c.flag === 'armorProficiency');
                            if (step && !getChoiceOptions(step, updated, choices, charFeat.level).includes(armorCategory)) continue;
                        }
                        const value = evaluateEffectValue(rule.value, updated, rollOptions);
                        if (value > 0) {
                            const rank = proficiencyRankFromNumber(value);
                            applyArmorProficiency(updated, armorCategory as 'light' | 'medium' | 'heavy', rank);
                        }
                    }
                }
            }
        }
    }

    return updated;
}

/**
 * Convert numeric rank (0-4) to proficiency name
 */
function proficiencyRankFromNumber(rank: number): 'untrained' | 'trained' | 'expert' | 'master' | 'legendary' {
    const ranks: Array<'untrained' | 'trained' | 'expert' | 'master' | 'legendary'> =
        ['untrained', 'trained', 'expert', 'master', 'legendary'];
    return ranks[Math.min(Math.max(rank, 0), 4)] || 'untrained';
}

/**
 * Apply or upgrade armor proficiency
 */
function applyArmorProficiency(
    character: Character,
    category: 'light' | 'medium' | 'heavy',
    proficiency: 'untrained' | 'trained' | 'expert' | 'master' | 'legendary'
): void {
    const existing = character.armorProficiencies!.find(p => p.category === category);

    if (existing) {
        // Upgrade if new proficiency is higher
        const order = ['untrained', 'trained', 'expert', 'master', 'legendary'];
        const currentIdx = order.indexOf(existing.proficiency);
        const newIdx = order.indexOf(proficiency);
        if (newIdx > currentIdx) {
            existing.proficiency = proficiency;
        }
    } else {
        // Add new proficiency
        character.armorProficiencies!.push({ category, proficiency });
    }
}

/**
 * Apply or upgrade weapon proficiency
 */
function applyWeaponProficiency(
    character: Character,
    category: string,
    proficiency: 'untrained' | 'trained' | 'expert' | 'master' | 'legendary'
): void {
    const existing = character.weaponProficiencies!.find(p => p.category === category);

    if (existing) {
        // Upgrade if new proficiency is higher
        const order = ['untrained', 'trained', 'expert', 'master', 'legendary'];
        const currentIdx = order.indexOf(existing.proficiency);
        const newIdx = order.indexOf(proficiency);
        if (newIdx > currentIdx) {
            existing.proficiency = proficiency;
        }
    } else {
        // Add new proficiency
        character.weaponProficiencies!.push({ category, proficiency });
    }
}

/**
 * Weapon Proficiency (general feat): trained in all martial weapons; if already trained in all of them,
 * trained in one advanced weapon of your choice. At level 11 you are an expert in the weapons it gave.
 * A chosen advanced weapon is stored as a `weapon:<slug>` row (see weaponFamiliarity.ts).
 */
function applyWeaponProficiencyFeat(character: Character, advancedChoice: string | undefined): void {
    const expert = (character.level || 1) >= 11;
    const martial = character.weaponProficiencies!.find(p => p.category === 'martial');
    if (!martial || martial.proficiency === 'untrained') {
        applyWeaponProficiency(character, 'martial', expert ? 'expert' : 'trained');
    } else if (advancedChoice) {
        const slug = advancedChoice.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        applyWeaponProficiency(character, `weapon:${slug}`, expert ? 'expert' : 'trained');
    }
}

/**
 * Apply or upgrade class DC proficiency
 */
function applyClassDCProficiency(
    character: Character,
    classType: string,
    proficiency: 'untrained' | 'trained' | 'expert' | 'master' | 'legendary',
    attribute?: string
): void {
    console.log(`[applyClassDCProficiency] classType=${classType}, proficiency=${proficiency}, attribute=${attribute}`);

    // Find or create class DC entry
    let classDC = character.classDCs!.find(c => c.classType === classType);

    if (!classDC) {
        // Create new class DC entry
        classDC = {
            classType,
            proficiency,
            ability: attribute as AbilityName || 'cha', // Default to cha if not specified
            dedicated: false
        };
        character.classDCs!.push(classDC);
        console.log(`[applyClassDCProficiency] Created new class DC: ${classType} with ${proficiency} proficiency and ${attribute} ability`);
    } else {
        // Upgrade proficiency if higher
        const order = ['untrained', 'trained', 'expert', 'master', 'legendary'];
        const currentIdx = order.indexOf(classDC.proficiency);
        const newIdx = order.indexOf(proficiency);
        if (newIdx > currentIdx) {
            classDC.proficiency = proficiency;
        }
        // Update attribute if provided
        if (attribute) {
            classDC.ability = attribute as AbilityName;
        }
    }
}
