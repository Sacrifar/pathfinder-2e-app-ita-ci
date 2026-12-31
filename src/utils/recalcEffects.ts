/**
 * Recalculation step: FlatModifier rules of the effects switched on from the effect library (`Character.activeEffects`)
 * -> buffs on AC, saves, Perception, skills, attacks, damage. Resistances, weaknesses, Speed and senses of the same
 * effects are read from the rule pipeline by their own steps (getActiveRules kind 'effect').
 * The buffs carry `effect:<name>` as source (hidden from the buff list: the effect itself is listed, with its remove
 * button) and are rebuilt from scratch on every recalculation.
 * A modifier of a single roll (`isSingleRollModifier`) is no buff: it is a tick on its roll (situationalEffects.ts).
 */

import type { BonusSelector, BonusType, Buff, Character } from '../types';
import { type ActiveRule, buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, resolveSelectionRef } from './activeRules';
import { adjustEffectValue, listEffectAdjustments } from './featAdjustModifiers';
import { DEFENSE_DC_SELECTORS, expandAbilityBasedSelector, getRuleSelectors, hasCriticalCondition, mapFlatModifierSelector } from './recalcModifiers';
import { automaticInitiativeStatistic, initiativeSelector } from './initiativeStatistic';
import { getProficiencyBonusForRank, proficiencyLevel } from './proficiencyBonus';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { stanceEffects } from './stanceState';

export const EFFECT_BUFF_PREFIX = 'effect:';

/** Statistics nobody rolls on the sheet: a modifier of one of them stays a number of the sheet, also in an effect of a single roll (Cutting Eye on AC) */
const NEVER_ROLLED = new Set<string>(['ac', 'speed', 'spell-dc', ...DEFENSE_DC_SELECTORS]);

/** Does this FlatModifier of a library effect count for one roll only? `removeAfterRoll` (`true`, `"if-enabled"` or the predicate of the roll that ends it) on statistics that are rolled */
export function isSingleRollRule(rule: { [field: string]: unknown }, selections: NonNullable<ActiveRule['selections']> = {}): boolean {
    if (rule.key !== 'FlatModifier' || !rule.removeAfterRoll) return false;
    const selectors = getRuleSelectors(rule.selector).flatMap(raw => {
        const resolved = resolveSelectionRef(raw, selections);
        if (typeof resolved !== 'string') return [];
        const lowered = resolved.toLowerCase();
        return expandAbilityBasedSelector(lowered) ?? [mapFlatModifierSelector(lowered) ?? ''];
    }).filter(Boolean);
    return selectors.length > 0 && selectors.every(s => !NEVER_ROLLED.has(s));
}

/**
 * A modifier of a SINGLE roll of an effect that is on (Aid, Mythic Allies, Hand Chords...): not a buff but a tick on the roll, and the roll that consumes
 * the tick switches the effect off (spentEffects.ts), like Sure Strike. ONE answer for the two readers that must agree, the buffs below and the ticks of
 * situationalEffects.ts: a modifier left out of both would vanish from the sheet.
 */
export function isSingleRollModifier({ rule, source, selections }: ActiveRule): boolean {
    return source.kind === 'effect' && isSingleRollRule(rule, selections);
}

/**
 * An untyped bonus to melee damage with a damage type of its own (Enter Spirit Trance: «your melee Strikes deal 1 additional spirit damage»):
 * extra damage of that type on every melee Strike (strikeDamageSources.ts), never a number merged into the weapon's own damage
 */
export function isMeleeExtraDamageRule(rule: { [field: string]: unknown }): boolean {
    if (rule.key !== 'FlatModifier' || (rule.type !== undefined && rule.type !== 'untyped')) return false;
    if (typeof rule.damageType !== 'string' || rule.damageType.includes('{')) return false;
    const selectors = getRuleSelectors(rule.selector);
    return selectors.length > 0 && selectors.every(s => s === 'melee-damage');
}

/** The extra damage the effects that are on give to every melee Strike */
export function getEffectMeleeExtraDamage(character: Character): Array<{ id: string; amount: string; damageType: string }> {
    if (!stanceEffects(character).length) return [];
    const facts = buildSheetFacts(character);
    return getActiveRules(character, ['FlatModifier']).flatMap(({ rule, source, selections }, i) => {
        if (source.kind !== 'effect' || !isMeleeExtraDamageRule(rule) || evaluateSheetPredicate(rule.predicate, facts) !== 'pass') return [];
        const value = evaluateRuleNumber(rule.value, character, selections) ?? 0;
        return value > 0 ? [{ id: `effect-melee-${i}`, amount: String(value), damageType: String(rule.damageType) }] : [];
    });
}

export const PROFICIENCY_BUFF_SUFFIX = 'proficiency';

/** True for the buff of an effect's `proficiency` FlatModifier (see processEffectBonuses) */
export const isEffectProficiencyBuff = (b: Buff): boolean => !!b.id?.startsWith(EFFECT_BUFF_PREFIX) && b.id.endsWith(`:${PROFICIENCY_BUFF_SUFFIX}`);

/**
 * A skill the effect makes you trained in (Cognitive Mutagen, errataSystem `cognitiveTrainedSkill`): the trained proficiency bonus of the sheet
 * (level + 2, +2 without level). `undefined` for every other rule, which keeps its own value.
 */
export function trainedProficiencyValue(rule: object, character: Character): number | undefined {
    return (rule as { trainedProficiency?: unknown }).trainedProficiency
        ? getProficiencyBonusForRank('trained', character.level || 1, character.variantRules?.proficiencyWithoutLevel)
        : undefined;
}

/** Keep the effect preview and the applied proficiency in sync. Learn by Watching keeps the fixed part without granting a rank. */
export function effectProficiencyValue(rule: ActiveRule['rule'], character: Character, selections: ActiveRule['selections']): number | undefined {
    if (rule.type !== 'proficiency' || rule.value !== '@actor.level') return trainedProficiencyValue(rule, character);
    const withoutLevel = character.variantRules?.proficiencyWithoutLevel;
    if (rule.slug === 'follow-the-expert-proficiency' && characterHasEffectiveFeatId(character, 'learn-by-watching')) {
        const skill = resolveSelectionRef(rule.selector, selections);
        const skillId = typeof skill === 'string' ? skill.replace(/^skill-/, '') : skill;
        const trained = character.skills.some(s => s.name.toLowerCase() === skillId && s.proficiency !== 'untrained');
        // «you add 2 + your level as your proficiency bonus if you're untrained instead of adding your level alone»
        if (!trained) return getProficiencyBonusForRank('trained', character.level, withoutLevel);
        if (withoutLevel) return 0;
    }
    return proficiencyLevel(character.level, withoutLevel);
}

const BONUS_TYPES: Record<string, BonusType> = { status: 'status', circumstance: 'circumstance', item: 'item', penalty: 'penalty' };

export function processEffectBonuses(character: Character): Character {
    const kept = (character.buffs || []).filter(b => !b.source?.startsWith(EFFECT_BUFF_PREFIX));
    if (!stanceEffects(character).length) return kept.length === (character.buffs || []).length ? character : { ...character, buffs: kept };
    const buffs: Buff[] = [...kept];
    const facts = buildSheetFacts(character);
    const adjustments = listEffectAdjustments(character);
    try {
        for (const activeRule of getActiveRules(character, ['FlatModifier'])) {
            const { rule, source, selections } = activeRule;
            if (source.kind !== 'effect' || isSingleRollModifier(activeRule) || isMeleeExtraDamageRule(rule)) continue;
            // An initiative bonus whose only condition is the statistic rolled (Zerk, stage 1: Perception): on the selector of that statistic (initiativeStatistic.ts)
            const statistic = automaticInitiativeStatistic(activeRule);
            if (statistic && typeof rule.value === 'number') {
                const type: BonusType = BONUS_TYPES[String(rule.type)] ?? 'penalty';
                const selector = initiativeSelector(statistic);
                buffs.push({ id: `${EFFECT_BUFF_PREFIX}${source.id}:${selector}:${type}`, name: source.name, bonus: rule.value, type, selector, source: `${EFFECT_BUFF_PREFIX}${source.name}` });
                continue;
            }
            // Only rules that hold on the sheet now: the ones that depend on the target or the roll are optional roll modifiers (situationalEffects.ts)
            if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
            if (hasCriticalCondition(rule)) continue;
            // The AdjustModifier of the character's feats / items that point at this modifier's slug (Scout Dedication: Scout +1 -> +2) come first
            const value = effectProficiencyValue(rule, character, selections) ?? adjustEffectValue(evaluateRuleNumber(rule.value, character, selections) ?? 0, rule, adjustments);
            if (!value) continue;
            // Untyped modifiers (Stone Body Mutagen's -2 to Reflex) stack like the old 'penalty' kind
            const type: BonusType = BONUS_TYPES[String(rule.type)] ?? 'penalty';
            for (const raw of getRuleSelectors(rule.selector)) {
                const resolved = resolveSelectionRef(raw, selections);
                if (typeof resolved !== 'string') continue;
                const lowered = resolved.toLowerCase();
                // `cha-based`: one buff per skill with that key ability; otherwise the single mapped selector
                const expanded = expandAbilityBasedSelector(lowered);
                const mapped = expanded ?? [mapFlatModifierSelector(lowered)];
                for (const selector of mapped) {
                    // Speed modifiers are read by recalculateSpeed from the same rules (no double count)
                    if (!selector || selector === 'speed') continue;
                    // A proficiency bonus (Theatrical Mutagen: level, untrained skills only) is not a typed bonus: its id ends in
                    // PROFICIENCY_BUFF_SUFFIX so calculateSkills takes the highest of it, Eclectic Skill and Untrained Improvisation
                    const id = `${EFFECT_BUFF_PREFIX}${source.id}:${selector}:${rule.type === 'proficiency' ? PROFICIENCY_BUFF_SUFFIX : type}`;
                    if (buffs.some(b => b.id === id)) continue;
                    // Multiple cards still represent the same raised shield. Keep their instances for the individual descriptions.
                    if (source.slug === 'reflexive-shield' && buffs.some(b => b.source === `${EFFECT_BUFF_PREFIX}${source.name}` && b.selector === selector)) continue;
                    // Same benefit from feat and card (Dueling Parry, Reflexive Shield): attribute it to the active card
                    // but keep the feat's equipment-dependent amount. Other sources still stack by the usual rules.
                    const duplicate = buffs.findIndex(b => b.source === `feat:${source.name}` && b.selector === selector && b.type === type);
                    const bonus = duplicate < 0 ? value : buffs.splice(duplicate, 1)[0].bonus;
                    buffs.push({
                        id, name: source.name, bonus, type, selector: selector as BonusSelector, source: `${EFFECT_BUFF_PREFIX}${source.name}`,
                        ...(expanded ? { skillAbility: lowered.slice(0, 3) as Buff['skillAbility'] } : {}),
                        ...(trainedProficiencyValue(rule, character) !== undefined ? { grantsTrained: true } : {}),
                    });
                }
            }
        }
    } catch (err) {
        console.warn('[recalc] FlatModifier rules of the active effects skipped:', err);
    }
    return { ...character, buffs };
}
