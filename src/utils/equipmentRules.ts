/**
 * Rule elements of worn / invested gear that change sheet numbers outside the FlatModifier buffs:
 * Dexterity modifier caps (Bands of Force), language slots (Choker of Elocution), Bulk limits
 * (Lifting Belt) and apex items (Belt of Giant Strength).
 */

import type { AbilityName, Character } from '../types';
import { getArmor, getGear, getWeapons } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, isItemActive, type FoundryRuleElement } from './activeRules';
import { ruleEquipment } from './grantedItemsActive';
import { getWornArmorRunes, isArmorSuppressedByForm } from './armorSuppressionCore';
import { ASSISTING_BULK_BONUS } from '../data/armorRuneEffects';
import { getSpellheartRules } from './spellheartPassives';

/** Rules with `key` of the worn/invested gear whose predicate passes. */
function activeItemRules(character: Character, key: string): FoundryRuleElement[] {
    const equipment = ruleEquipment(character.equipment);
    if (!equipment.length) return [];
    const gearById = new Map(getGear().map(g => [g.id, g]));
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    const out: FoundryRuleElement[] = [];
    for (const item of equipment) {
        const gear = gearById.get(item.id);
        if (!gear?.rules) continue;
        const rules = [...(isItemActive(item, gear.traits) ? gear.rules : []), ...getSpellheartRules(character, item, gear.name)];
        for (const rule of rules as FoundryRuleElement[]) {
            if (rule?.key !== key) continue;
            if (rule.predicate !== undefined) {
                facts ??= buildSheetFacts(character);
                if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
            }
            out.push(rule);
        }
    }
    return out;
}

/**
 * A feat's Dexterity cap that only holds with no armor worn (the scales: Scales of Steel, Scaly Hide, Scales of the Dragon). The other
 * feats with a cap have their own readers, which know when it applies (Animal Skin: getAnimalSkinAc; the Mountain Stance feats: stance.dexCap).
 */
const holdsOnlyUnarmored = (rule: FoundryRuleElement): boolean =>
    Array.isArray(rule.predicate) && rule.predicate.some(p => typeof p === 'object' && p !== null && (p as { not?: unknown }).not === 'self:armored');

/** Lowest `DexterityModifierCap` of the worn gear (Bands of Force, Assassin's Bracers), of the effects that are on (Drakeheart Mutagen) and of the feats that hold with no armor, if any. */
export function getItemDexCap(character: Character): number | undefined {
    let facts: ReturnType<typeof buildSheetFacts> | undefined;
    const others = getActiveRules(character, ['DexterityModifierCap'])
        .filter(({ rule, source }) => source.kind === 'effect'
            || (source.kind === 'feat' && holdsOnlyUnarmored(rule) && evaluateSheetPredicate(rule.predicate, facts ??= buildSheetFacts(character)) === 'pass'))
        .map(r => r.rule);
    const caps = [...activeItemRules(character, 'DexterityModifierCap'), ...others]
        .map(rule => evaluateRuleNumber(rule.value, character))
        .filter((v): v is number => typeof v === 'number');
    return caps.length > 0 ? Math.min(...caps) : undefined;
}

/** Extra language slots from worn gear (`ActiveEffectLike add system.build.languages.max`, Choker of Elocution). */
export function getItemLanguageSlots(character: Character): number {
    return activeItemRules(character, 'ActiveEffectLike')
        .filter(rule => rule.path === 'system.build.languages.max' && rule.mode === 'add')
        .reduce((sum, rule) => sum + (evaluateRuleNumber(rule.value, character) ?? 0), 0);
}

/**
 * Bulk that each worn heavy armor counts as lighter (Armored Regiment Training: 1). From `ActiveEffectLike add
 * inventory.bulk.heavyArmorReduction` rules of the active feats.
 */
export function getHeavyArmorBulkReduction(character: Character): number {
    let total = 0;
    for (const { rule } of getActiveRules(character, ['ActiveEffectLike'])) {
        if (rule.path === 'inventory.bulk.heavyArmorReduction' && rule.mode === 'add') total += evaluateRuleNumber(rule.value, character) ?? 0;
    }
    return total;
}

/**
 * Bulk that the worn armor counts as lighter when it has 2 Bulk or more, never below 1 Bulk (Warpriest's Armor: 1).
 * From `ActiveEffectLike add inventory.bulk.wornArmorReduction` rules of the active feats.
 */
export function getWornArmorBulkReduction(character: Character): number {
    let total = 0;
    for (const { rule } of getActiveRules(character, ['ActiveEffectLike'])) {
        if (rule.path === 'inventory.bulk.wornArmorReduction' && rule.mode === 'add') total += evaluateRuleNumber(rule.value, character) ?? 0;
    }
    return total;
}

/** Bulk limit changes from worn gear (Lifting Belt: encumbered after +1, maximum +1) and feats (Hefty Hauler +2). */
export function getBulkLimitAddends(character: Character): { encumberedAfter: number; max: number } {
    const out = { encumberedAfter: 0, max: 0 };
    // Assisting armor rune: a bonus of the worn armor's rune, not a rule of the data
    if (getWornArmorRunes(character).includes('assisting')) {
        out.encumberedAfter += ASSISTING_BULK_BONUS;
        out.max += ASSISTING_BULK_BONUS;
    }
    for (const rule of activeItemRules(character, 'ActiveEffectLike')) {
        if (rule.mode !== 'add') continue;
        const v = evaluateRuleNumber(rule.value, character) ?? 0;
        if (rule.path === 'inventory.bulk.encumberedAfterAddend') out.encumberedAfter += v;
        else if (rule.path === 'inventory.bulk.maxAddend') out.max += v;
    }
    // Feats (Hefty Hauler: +2 to both); found by slug or Foundry id, only up to the character level
    const facts = buildSheetFacts(character);
    for (const { rule, source } of getActiveRules(character, ['ActiveEffectLike'])) {
        if (source.kind === 'item' || (rule.mode !== 'add' && rule.mode !== 'subtract')) continue;
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        // `subtract`: the drawback of an effect (Cognitive Mutagen: -2 before encumbered, -4 maximum)
        const v = (rule.mode === 'subtract' ? -1 : 1) * (evaluateRuleNumber(rule.value, character) ?? 0);
        if (rule.path === 'inventory.bulk.encumberedAfterAddend') out.encumberedAfter += v;
        else if (rule.path === 'inventory.bulk.maxAddend') out.max += v;
    }
    return out;
}

const APEX_MOD_PATH = /^system\.abilities\.\{item\|system\.apex\.attribute\}\.mod$/;

/**
 * Extra attribute modifier an apex item adds on top of the standard apex raise: the «Heroic» artifacts (Pathfinder #212)
 * keep a Foundry `ActiveEffectLike add system.abilities.{item|system.apex.attribute}.mod +1`, which turns «+1 or to +4»
 * into «+2 or to +5» (their full text, system.description.gm). Read from the item rule, never from a list of names.
 */
export function getApexExtraModifier(rules: Array<Record<string, unknown>> | undefined): number {
    let extra = 0;
    for (const rule of rules ?? []) {
        if (rule?.key !== 'ActiveEffectLike' || rule.mode !== 'add' || typeof rule.path !== 'string' || !APEX_MOD_PATH.test(rule.path)) continue;
        if (typeof rule.value === 'number' && Number.isFinite(rule.value)) extra += rule.value;
    }
    return extra;
}

export interface ApexItemInfo { id: string; name: string; apex: AbilityName; extra: number }

/** Apex data of an item id (worn gear, weapons or armor: Heroic artifacts are all three), undefined if not an apex item. */
export function getApexItemInfo(itemId: string): ApexItemInfo | undefined {
    for (const list of [getGear(), getWeapons(), getArmor()] as Array<Array<{ id: string; name: string; apex?: AbilityName; rules?: Array<Record<string, unknown>> }>>) {
        const g = list.find(x => x.id === itemId);
        if (g?.apex) return { id: g.id, name: g.name, apex: g.apex, extra: getApexExtraModifier(g.rules) };
    }
    return undefined;
}

/**
 * Apex item (Belt of Giant Strength...): the invested apex item raises its attribute modifier by 1, or to +4
 * if that is higher (GM Core p. 270), so the score goes to max(score + 2, 18). A «Heroic» artifact adds its own
 * extra modifier on top (+1: score max(score + 4, 20)) and its attribute can be the one chosen on the entry
 * (`apexChoice`). Only one apex item counts: the first invested one (Treasure Vault), not the one with the biggest gain.
 * The item's `ActiveEffectLike` is read here, not by the rule engine, so it is never applied a second time.
 * Returns the new scores and the item that was used.
 */
export function applyApexItem(
    scores: Record<AbilityName, number>,
    character: Character
): { scores: Record<AbilityName, number>; apexItem?: { id: string; name: string; ability: AbilityName } } {
    const equipment = ruleEquipment(character.equipment);
    if (!equipment.length) return { scores };
    // Treasure Vault: only the FIRST invested apex item counts. Order = `investedAt` (counter set when ticking «Invested»);
    // entries without it (old data) come first, in array order (the sort is stable).
    const ordered = equipment
        .filter(item => item.invested && getApexItemInfo(item.id))
        .sort((a, b) => (a.investedAt ?? 0) - (b.investedAt ?? 0));
    const item = ordered[0];
    if (!item) return { scores };
    // Vapor Form / Body of Air: an apex armor is the worn armor, so its bonus is lost with its other effects.
    // It still is the first invested apex item: the second one does NOT take its place.
    if (item.id === character.equippedArmor && isArmorSuppressedByForm(character) && getArmor().some(a => a.id === item.id)) return { scores };
    const info = getApexItemInfo(item.id)!;
    const ability = info.extra > 0 && item.apexChoice ? item.apexChoice : info.apex;
    const result = Math.max(scores[ability] + 2, 18) + 2 * info.extra;
    return { scores: { ...scores, [ability]: result }, apexItem: { id: info.id, name: info.name, ability } };
}

/** Next investiture-order number: one more than the highest one in the equipment (old entries without it count as 0). */
export function nextInvestedAt(equipment: ReadonlyArray<{ investedAt?: number }>): number {
    return equipment.reduce((max, item) => Math.max(max, item.investedAt ?? 0), 0) + 1;
}
