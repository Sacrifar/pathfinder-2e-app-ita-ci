/**
 * Active Foundry rule elements of a character, with their source.
 *
 * Shared reader for the recalculation steps that apply generic rule elements
 * (Sense, BaseSpeed, CreatureSize, FlatModifier speeds; Resistance/Weakness/Immunity
 * and item rules reuse it). It collects the rules of:
 *   - the ancestry, the heritage and the background,
 *   - active feats only (`charFeat.level <= character.level`: builder-mode invariant,
 *     feats above the current level stay in character.feats but give nothing),
 *   - worn or invested gear (items with the invested trait only while invested),
 *   - the equipped armor and shield and the wielded weapons (Hero's Plate, Broadleaf Shield, Frost Brand).
 *     A shield's rules apply while it is equipped; rules that need it raised carry `self:shield:raised`.
 *     Item ChoiceSets (Broadleaf Shield energy, Druid's Crown) are read from `EquippedItem.ruleChoices`.
 *
 * Predicates are evaluated three-valued by `evaluateSheetPredicate`:
 *   'pass'        the rule applies on the sheet (including situational ones whose toggle is on),
 *   'fail'        it does not apply right now (wrong heritage, missing feat, rank too low, a
 *                 situational toggle that is off: rage, a form, a stance),
 *   'conditional' it depends on the target or the roll (action:, target:, traits) or an unmade
 *                 choice. Callers keep these out of the base totals; FlatModifiers become optional
 *                 per-roll modifiers (situationalEffects.ts).
 * Situational toggles (`situationalToggles.ts`) resolve to pass/fail. `buildSheetFacts(c, { collect: true })`
 * makes them 'conditional' instead and records them in `facts.needed`, to list the situations.
 */

import type { Character, CreatureSize, EquippedItem, Proficiency, WeaponRunes } from '../types';
import { ancestries } from '../data';
import { getAncestryFeatures, getArmor, getBackgrounds, getClasses, getFeatById, getGear, getHeritageById, getShields, getWeapons } from '../data/pf2e-loader';
import { getClassFeatureByName } from '../data/classFeatures';
import { compareFeatSlots, getEffectiveFeats } from './featSlotUsage';
import { MANUAL_RULE_PREFIX, manualRuleKey } from './manualRuleKey';
import { getItemSelections, camelFlag } from './itemRuleChoices';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { rollOptionSelections, rollOptionPickValues } from './featDailyPicks';
import { defaultChoiceFlag, parseFeatChoices, getCharacterEnhancementPicks, isUnpickedEnhancement, pickBelowLevel, pickOutOfStyle } from './featChoiceParsing';
import { getWerecreatureType } from './werecreatureArchetype';
import { isDragonTypeOutOfBloodline } from './dragonDisciple';
import { getOwnedClassFeatures } from './fighterWarriorOfLegend';
import { activeChoiceSets } from './activeChoiceSets';
import { SELECTION_REF, isItemActive, gearRulesWhereItIs, evaluateRuleNumber, resolveSelectionRef } from './ruleValues';
import { getSpellheartRules } from './spellheartPassives';
import { ruleEquipment } from './grantedItemsActive';
export { resolveSelectionRef, evaluateRuleNumber, isItemActive } from './ruleValues';
import { getConditionSlug, getEffectiveConditions } from './conditionModifiers';
import { customItemRuleTraits, customItemRules } from './customItems';
import { HEAD_GEM_ATOM } from './auraDefaultOn';
import { classifyAtom, getEffectiveToggles, positivePredicateAtoms, registerDependentToggleResolver, registerRequiredToggleResolver } from './situationalToggles';
import { getClassNameById } from '../data/classMetadata';
import { aquaticPosition, AQUATIC_COMBAT_EFFECT_ID, CROSSBOW_CRACK_SHOT_TOGGLE } from './rangeToggles';
import { heldCrossbows } from './crossbowCrackShot';
import { APPLIED_CLASS_FEATURES, getChosenClassFeatures, getClassChoiceFacts, getClassFeatureSupplementRules, isClassFeatureRuleReplaced, patchClassFeatureRule, adjustClassFeatureRuleValue } from './classFeatureChoices';
import { getThaumaturgeImplements } from './thaumaturgeImplement';
import { getOracleCurseboundApplied } from './oracleCurseEffects';
import { effectRollOptions, instantiateEffect } from './effectInstances';
import { getCustomSize } from './customEffects';
import { hasStanceCard, stanceEffects } from './stanceState';
import { getSuppressedAcBonusTypes, getWornArmorRunes } from './armorSuppressionCore';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { armorRuneRules } from '../data/armorRuneEffects';
import { getEffectById, effectBaseName } from '../data/effectLibrary';
import { deriveAuraSelfRules } from './auraSelfEffects';
import { resolveActorTraits, type ActorTraitsRuleInput } from './actorTraits';
import { getChampionSanctificationTrait, hasSanctifyingDedication } from './sanctificationTrait';
import { getEffectiveSanctification } from './championSanctification';
import { getKineticistDedicationElements } from './kineticistDedicationElements';
import { handsFreeFromToggles } from './handsFree';
import { getRageInstinct, hasBestialRage } from './barbarianRage';
import { foundrySlug } from './foundrySlug';
import { getCasterTraditions, getPrimaryDeitySlug } from './casterFacts';
import { getDeityById } from '../data/deities';
import { classViews } from './classFeatureOf';
import { getEmblazonShieldRules } from './emblazonShield';
import { getRaisedShieldAcBonus, isHeldShieldBroken, isShieldRaised } from './shieldStats';
import { getAbilityModifier } from './abilityModifier';

export interface FoundryRuleElement {
    key?: string;
    selector?: unknown;
    value?: unknown;
    predicate?: unknown;
    [k: string]: unknown;
}

export type RuleSourceKind = 'ancestry' | 'heritage' | 'background' | 'feat' | 'item' | 'classFeature' | 'effect';

export interface RuleSource {
    kind: RuleSourceKind;
    /** Game-data id (feat: the id stored in character.feats, item: the gear id) */
    id: string;
    name: string;
    /** Foundry-style slug of the name ("Scout's Speed" -> "scouts-speed") */
    slug: string;
    /** Feats: the level the feat was taken at */
    level?: number;
    /** Items: which slot the item occupies when it is not plain worn gear */
    slot?: 'armor' | 'shield' | 'weapon';
}

export interface ActiveRule {
    rule: FoundryRuleElement;
    source: RuleSource;
    /** ChoiceSet selections of the source, by flag (feat choices, the ancestry size choice; values may be objects) */
    selections: Record<string, unknown>;
    /**
     * The player confirmed this rule in the situational panel (`activeToggles` holds its `manualRuleKey`): `rule.predicate`
     * was dropped so every consumer applies it, and the original predicate is kept here (the panel still lists the rule).
     */
    confirmedPredicate?: unknown;
    /** The rule comes from an effect of an `Aura` rule of the source, applied to the creature itself (auraSelfEffects.ts): base name of that effect */
    fromAura?: string;
    /**
     * Roll options of THIS feat entry's own ChoiceSet picks (`iruxi-armaments` -> `claw`). The sheet's shared `choiceOptions` holds one value per option, so a
     * feat taken several times (Iruxi Armaments, up to 3) has only its last pick there: a rule that reads its own entry's pick evaluates it with `factsForRule`.
     */
    entryChoiceOptions?: Record<string, string>;
}

/** The sheet facts with this rule's own feat entry picks on top of the shared ones (unchanged when the rule has none). */
export function factsForRule<F extends { choiceOptions: Record<string, string> }>(facts: F, ar: Pick<ActiveRule, 'entryChoiceOptions'>): F {
    if (!ar.entryChoiceOptions || Object.keys(ar.entryChoiceOptions).length === 0) return facts;
    return { ...facts, choiceOptions: { ...facts.choiceOptions, ...ar.entryChoiceOptions } };
}

// The keys of the rules confirmed by hand live in a leaf module (the stored-sheet migration reads them too)
export { MANUAL_RULE_PREFIX, manualRuleKey };

/**
 * Rules the player confirmed by hand: only rules whose predicate is still undecidable on the sheet ('conditional')
 * lose it. A stale key (the rule now fails, or is decided by the sheet) changes nothing. RollOption rules are never
 * confirmed (building the facts reads them).
 */
function applyManualConfirmations(character: Character, rules: ActiveRule[]): ActiveRule[] {
    const confirmed = (character.activeToggles || []).filter(t => t.startsWith(MANUAL_RULE_PREFIX));
    if (confirmed.length === 0) return rules;
    const keys = new Set(confirmed);
    let facts: SheetFacts | undefined;
    return rules.map(ar => {
        if (ar.rule.predicate === undefined || ar.rule.key === 'RollOption' || ar.rule.key === 'ActorTraits' || !keys.has(manualRuleKey(ar.source, ar.rule))) return ar;
        facts ??= buildSheetFacts(character);
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'conditional') return ar;
        const { predicate, ...rule } = ar.rule;
        return { ...ar, rule, confirmedPredicate: predicate };
    });
}

export type PredicateOutcome = 'pass' | 'fail' | 'conditional';

/** Foundry slug convention: lowercase, apostrophes dropped, other non-alphanumerics -> '-' (lives in a leaf module, foundrySlug.ts). */
export { foundrySlug };

const PROFICIENCY_RANK: Record<Proficiency, number> = { untrained: 0, trained: 1, expert: 2, master: 3, legendary: 4 };

/** Object-valued ChoiceSet picks (Clan Lore) are stored as JSON strings: parse them back. */
function parseObjectChoice(value: string): unknown {
    if (!value.startsWith('{')) return value;
    try { return JSON.parse(value); } catch { return value; }
}

/** Natural Skill: skill ChoiceSet flag -> flag of the free-text Lore name (see dedicationAnalyzer.ts) */
export const NATURAL_SKILL_LORE_PICKS = [
    { skillFlag: 'skillOne', loreFlag: 'naturalLoreOne' },
    { skillFlag: 'skillTwo', loreFlag: 'naturalLoreTwo' },
] as const;

/** Flag -> choice of a feat's ChoiceSets (same index mapping as processRollOptions). */
function featSelections(featId: string, choices: unknown, choiceMap?: Record<string, string>, level?: number, slotLevel?: number, enhancementPicks: string[] = []): { selections: Record<string, unknown>; rollOptions: Record<string, string> } {
    const selections: Record<string, unknown> = {};
    const rollOptions: Record<string, string> = {};
    const feat = getFeatById(featId);
    if (!feat) return { selections, rollOptions };
    // Daily picks (RollOption suboptions, e.g. Planar Resilience): the flag is read as rulesSelections.<flag>
    // (`level`: suboptions whose predicate excludes it, such as orichalcum before level 18, are not valid picks: the stored pick is kept but not read)
    Object.assign(selections, rollOptionSelections(feat.rules, choiceMap, level));
    Object.assign(rollOptions, rollOptionPickValues(feat.rules, choiceMap, level));
    if (!Array.isArray(choices) || choices.length === 0) return { selections, rollOptions };
    const parsed = parseFeatChoices(feat);
    const styleAt = parsed.findIndex(c => c.flag === 'swashbucklersStyle');
    const style = styleAt < 0 ? undefined
        : String(choices[styleAt] || Object.entries(choiceMap ?? {}).find(([k]) => k === 'swashbucklersStyle' || k.includes('_swashbucklersStyle_'))?.[1] || '');
    choices.forEach((value, i) => {
        const c = parsed[i];
        if (!c || typeof value !== 'string') return;
        // Precious Alloys: adamantine saved on a slot below 13th level is kept but not read
        if (slotLevel !== undefined && pickBelowLevel(c, value, slotLevel)) return;
        if (pickOutOfStyle(c, value, style)) return;
        selections[c.flag] = parseObjectChoice(value);
        // An empty pick (a hidden sub-choice) keeps its key, but never overwrites a real pick of the same roll option (Greater Augmentation's
        // empty Magical Resistance set must not erase the "all" Lesser Augmentation picked)
        if (c.rollOption && !isUnpickedEnhancement(c.rollOption, enhancementPicks) && (value || !rollOptions[c.rollOption])) rollOptions[c.rollOption] = value;
    });
    if (feat.id === 'natural-skill') {
        // A "Lore" pick plus its free-text name (stored after the two skill picks) is the selection "Lore: <name>"
        const stored = Array.isArray(choices) ? choices : [];
        NATURAL_SKILL_LORE_PICKS.forEach(({ skillFlag, loreFlag }, i) => {
            if (typeof selections[skillFlag] !== 'string' || selections[skillFlag].toLowerCase() !== 'lore') return;
            const text = (stored[parsed.length + i] || Object.entries(choiceMap ?? {}).find(([k]) => k === loreFlag || k.endsWith(`_${loreFlag}_${parsed.length + i}`))?.[1] || '').trim();
            const name = normalizeLoreName(text);
            if (name) selections[skillFlag] = `Lore: ${name}`;
        });
    }
    return { selections, rollOptions };
}

// ---------------------------------------------------------------------------
// Size
// ---------------------------------------------------------------------------

// Player Core p. 329: Enlarge has no effect on a creature already Large or larger.
export const ENLARGE_FEATS: ReadonlySet<string> = new Set(['dire-form', 'dire-growth', 'ceremony-of-growth', 'scion-transformation', 'strength-of-eight-legions']);

const SIZE_ALIASES: Record<string, CreatureSize> = {
    tiny: 'tiny', sm: 'small', small: 'small', med: 'medium', medium: 'medium',
    lg: 'large', large: 'large', huge: 'huge', grg: 'gargantuan', gargantuan: 'gargantuan',
};

/** Normalize a Foundry size value ('sm', 'med', 'lg', ...) to a CreatureSize. */
export function normalizeSize(value: unknown): CreatureSize | undefined {
    return typeof value === 'string' ? SIZE_ALIASES[value.toLowerCase()] : undefined;
}

export interface SizeChoiceOption {
    size: CreatureSize;
    /** The raw ChoiceSet value (a string, or an object like {size, hitPoints} for Awakened Animal) */
    value: unknown;
}

/** The ChoiceSet that a `CreatureSize {item|...rulesSelections.<flag>}` rule reads, with its options. */
export function getSizeChoice(rules: unknown): { flag: string; options: SizeChoiceOption[] } | undefined {
    if (!Array.isArray(rules)) return undefined;
    const sizeRule = (rules as FoundryRuleElement[]).find(r => r.key === 'CreatureSize' && typeof r.value === 'string' && SELECTION_REF.test(r.value));
    const flag = sizeRule ? String(sizeRule.value).match(SELECTION_REF)![1].split('.')[0] : undefined;
    const choiceSet = flag ? (rules as FoundryRuleElement[]).find(r => r.key === 'ChoiceSet' && r.flag === flag) : undefined;
    if (!flag || !choiceSet || !Array.isArray(choiceSet.choices)) return undefined;
    const options: SizeChoiceOption[] = [];
    for (const c of choiceSet.choices as Array<{ value?: unknown }>) {
        const raw = c?.value;
        const size = normalizeSize(raw && typeof raw === 'object' ? (raw as { size?: unknown }).size : raw);
        if (size) options.push({ size, value: raw });
    }
    return options.length > 0 ? { flag, options } : undefined;
}

/** Selections of the ancestry's size ChoiceSet; the ancestry's default size until the player picks one. */
function ancestrySizeSelections(rules: unknown, picked: CreatureSize | undefined, fallback: unknown): Record<string, unknown> {
    const choice = getSizeChoice(rules);
    if (!choice) return {};
    const option = choice.options.find(o => o.size === picked)
        ?? choice.options.find(o => o.size === normalizeSize(fallback))
        ?? choice.options[0];
    return { [choice.flag]: option.value };
}

/**
 * Roll options set by the choices a heritage or a background offers (a list of options with a `rollOption`: «swimming-animal»,
 * «background-variant»). The sheet alone decides the rules that name them: with no pick none of the options holds, so they are never a
 * condition for the player to confirm in the situational panel, and a `not` / `nor` on them passes (Season of Ghosts base feat).
 * A background's `skill` ChoiceSet has its own reader (backgroundSkillFeat.ts) and is left out.
 */
export function originChoiceRollOptions(rules: unknown): string[] {
    if (!Array.isArray(rules)) return [];
    return (rules as FoundryRuleElement[]).flatMap(r => (r?.key === 'ChoiceSet' && r.flag !== 'skill' && typeof r.rollOption === 'string' && Array.isArray(r.choices) ? [r.rollOption] : []));
}

/** A ChoiceSet whose options are a weapon list built by the app (Student of Archery), stored as the weapon's base slug */
export function isWeaponChoiceSet(rule: FoundryRuleElement): boolean {
    const choices = rule.choices as { itemType?: unknown; slugsAsValues?: unknown } | undefined;
    return rule.key === 'ChoiceSet' && choices?.itemType === 'weapon' && choices.slugsAsValues === true;
}

/**
 * Selections of the heritage/background ChoiceSets from a stored flag -> value map
 * (`character.heritageChoices` / `character.backgroundChoices`). Only values the ChoiceSet offers count, and only for the
 * ChoiceSets that apply: the pick of the branch left aside (Season of Ghosts, family -> foundling) stays stored and does nothing.
 * `rollOptions` maps a ChoiceSet `rollOption` to the pick (Warden Human: heritage:warden-human -> hp).
 */
export function storedChoiceSelections(rules: unknown, stored: Record<string, string> | undefined, sourceName = ''): { selections: Record<string, unknown>; rollOptions: Record<string, string> } {
    const selections: Record<string, unknown> = {};
    const rollOptions: Record<string, string> = {};
    if (!stored || !Array.isArray(rules)) return { selections, rollOptions };
    const picks: Record<string, string> = {};
    const sets = (rules as FoundryRuleElement[]).filter(r => r?.key === 'ChoiceSet').map(r => {
        // A ChoiceSet without flag uses the camelCased source slug (Kijimuna Gnome: kijimunaGnome)
        const flag = typeof r.flag === 'string' ? r.flag : defaultChoiceFlag(sourceName);
        const value = flag in stored ? stored[flag] : undefined;
        // Object-valued options ({ feat, skill }: Beast Seeker, Conservator) are stored as their JSON
        const offered = value !== undefined && Array.isArray(r.choices)
            ? (r.choices as Array<{ value?: unknown }>).find(c => c?.value === value || (typeof c?.value === 'object' && JSON.stringify(c.value) === value))
            : value && isWeaponChoiceSet(r) ? { value } : undefined;
        if (offered && value !== undefined) picks[flag] = value;
        return { flag, rollOption: r.rollOption, predicate: r.predicate, offered };
    });
    for (const { flag, rollOption, offered } of activeChoiceSets(sets, picks)) {
        if (!offered) continue;
        selections[flag] = offered.value;
        if (typeof rollOption === 'string') rollOptions[rollOption] = picks[flag];
    }
    return { selections, rollOptions };
}


let gearIndex: { source: ReturnType<typeof getGear>; map: Map<string, ReturnType<typeof getGear>[number]> } | undefined;

/** id -> gear, rebuilt only when the gear list changes (getActiveRules runs many times per recalculation; the list has thousands of items). */
function gearByIdIndex() {
    const source = getGear();
    if (gearIndex?.source !== source) {
        const map = new Map<string, (typeof source)[number]>();
        for (const g of source) if (!map.has(g.id)) map.set(g.id, g); // first match wins, like the find() it replaces
        gearIndex = { source, map };
    }
    return gearIndex.map;
}

let weaponIndex: { source: ReturnType<typeof getWeapons>; map: Map<string, ReturnType<typeof getWeapons>[number]> } | undefined;

/** id -> weapon, rebuilt only when the weapon list changes (like `gearByIdIndex`) */
function weaponByIdIndex() {
    const source = getWeapons();
    if (weaponIndex?.source !== source) {
        const map = new Map<string, (typeof source)[number]>();
        for (const w of source) if (!map.has(w.id)) map.set(w.id, w);
        weaponIndex = { source, map };
    }
    return weaponIndex.map;
}

/**
 * Rule keys read from every ancestry feature of the ancestry's folder (Poppet Flammable, Undead Benefits): only the defensive ones. Of the
 * features the ancestry really grants (`grantedAncestryFeaturesOf`) also Strike, BaseSpeed and `isAncestrySheetRule` are read. The other rules
 * (GrantItem, ChoiceSet...) are applied by dedicated code or not at all, and opening them here would double count.
 */
const ANCESTRY_FEATURE_RULE_KEYS = new Set(['Resistance', 'Weakness', 'Immunity', 'FastHealing']);

const ANCESTRY_FEATURE_UUID = /^Compendium\.pf2e\.ancestryfeatures\.Item\.(.+)$/;

let ancestryFeatureIndex: { source: ReturnType<typeof getAncestryFeatures>; byName: Map<string, ReturnType<typeof getAncestryFeatures>>; byFolder: Map<string, ReturnType<typeof getAncestryFeatures>> } | undefined;

function ancestryFeaturesIndex() {
    const source = getAncestryFeatures();
    if (ancestryFeatureIndex?.source !== source) {
        const byName = new Map<string, typeof source>();
        const byFolder = new Map<string, typeof source>();
        for (const f of source) {
            if (!f.rules?.some(r => ANCESTRY_FEATURE_RULE_KEYS.has(String(r?.key)))) continue;
            byName.set(f.name, [...(byName.get(f.name) ?? []), f]);
            byFolder.set(f.ancestrySlug, [...(byFolder.get(f.ancestrySlug) ?? []), f]);
        }
        ancestryFeatureIndex = { source, byName, byFolder };
    }
    return ancestryFeatureIndex;
}

/**
 * The other rules of a granted ancestry feature that change the sheet (lotto 1H), read by the generic readers of each key: situational and always-on
 * bonuses (Android Constructed, Emotionally Unaware), degrees of success (Merfolk Aquatic Grace), Strike traits (Sprite Magical Strikes) and the
 * Bulk limits (Centaur Robust). No other `ActiveEffectLike` path: the rest is applied by dedicated code.
 */
function isAncestrySheetRule(r: FoundryRuleElement): boolean {
    if (r.key === 'FlatModifier' || r.key === 'AdjustDegreeOfSuccess' || r.key === 'AdjustStrike') return true;
    return r.key === 'ActiveEffectLike' && String(r.path).startsWith('inventory.bulk.');
}

/** A bonus to UNTRAINED skill checks (Samsaran Cryptomnesia): the sheet knows the training, so it is added to those skills, never a tick on the roll */
export function isUntrainedSkillBonus(ar: { rule: FoundryRuleElement; source: RuleSource }): boolean {
    return ar.source.kind === 'ancestry' && ar.rule.key === 'FlatModifier' && ar.rule.selector === 'skill-check'
        && JSON.stringify(ar.rule.predicate) === '["proficiency:untrained"]';
}

/**
 * Ancestry features with a `Strike` rule (Minotaur Horns, Tengu Sharp Beak, Lizardfolk Claws...), a `BaseSpeed` rule (Azarketi Swim) or one of
 * `isAncestrySheetRule`. The unarmed Strike is read by getRuleGrantedStrikes (grantedUnarmedStrikes.ts), the only reader of `Strike` rules.
 * Unlike the defensive rules, which are taken from the whole ancestry folder, these are taken only from what the ancestry really GRANTS: the
 * features its JSON lists (`featureNames`: the item name can lack the suffix the feature has, "Horns" for "Horns (Minotaur)") or that a feat
 * grants by `GrantItem`. Otherwise every Kobold would get the jaws of a feature file no Kobold has.
 */
let ancestryGrantedIndex: { source: ReturnType<typeof getAncestryFeatures>; byName: Map<string, ReturnType<typeof getAncestryFeatures>>; byFolder: Map<string, ReturnType<typeof getAncestryFeatures>> } | undefined;

function ancestryGrantedFeatureIndex() {
    const source = getAncestryFeatures();
    if (ancestryGrantedIndex?.source !== source) {
        const byName = new Map<string, typeof source>();
        const byFolder = new Map<string, typeof source>();
        for (const f of source) {
            if (!f.rules?.some(r => r?.key === 'Strike' || r?.key === 'BaseSpeed' || isAncestrySheetRule(r))) continue;
            byName.set(f.name, [...(byName.get(f.name) ?? []), f]);
            byFolder.set(f.ancestrySlug, [...(byFolder.get(f.ancestrySlug) ?? []), f]);
        }
        ancestryGrantedIndex = { source, byName, byFolder };
    }
    return ancestryGrantedIndex;
}

function grantedAncestryFeaturesOf(character: Character, ancestry: { name: string; featureNames?: string[] } | undefined): Array<ReturnType<typeof getAncestryFeatures>[number]> {
    const { byName, byFolder } = ancestryGrantedFeatureIndex();
    const out = new Map<string, ReturnType<typeof getAncestryFeatures>[number]>();
    const add = (f: ReturnType<typeof getAncestryFeatures>[number]) => { if (f.level <= character.level && !out.has(f.name)) out.set(f.name, f); };
    if (ancestry?.featureNames?.length) {
        const folder = foundrySlug(ancestry.name);
        const listed = (f: { name: string }, n: string) => f.name === n || f.name.startsWith(`${n} (`);
        for (const f of byFolder.get(folder) ?? []) {
            if (ancestry.featureNames.some(n => listed(f, n))) add(f);
        }
        // A listed feature whose file lives in another folder (Skeleton: Basic Undead Benefits, folder undead). Never a file with a Strike or a
        // Speed: names alone cannot identify the ancestry that owns the attack or speed.
        for (const n of ancestry.featureNames) {
            if (getAncestryFeatures().some(f => f.ancestrySlug === folder && listed(f, n))) continue;
            for (const f of byName.get(n) ?? []) if (!f.rules?.some(r => r?.key === 'Strike' || r?.key === 'BaseSpeed')) add(f);
        }
    }
    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;
        for (const rule of getFeatById(cf.featId)?.rules ?? []) {
            if (rule?.key !== 'GrantItem' || typeof rule.uuid !== 'string') continue;
            const name = ANCESTRY_FEATURE_UUID.exec(rule.uuid)?.[1];
            for (const f of (name ? byName.get(name) : undefined) ?? []) add(f);
        }
    }
    for (const f of heritageGrantedStrikeFeatures(character.heritageId)) add(f);
    return [...out.values()];
}

/**
 * Ancestry features with a `Strike` rule that the HERITAGE grants by `GrantItem` (the four Awakened Animal heritages: Animal Attack, whose ChoiceSet
 * picks one of eleven unarmed attacks). Their picks are stored in `character.heritageChoices` under the flag of the feature's own name (`animalAttack`):
 * the heritage's modal and plan boxes offer them (getOriginChoices), and their roll option (`animal-attack:claw`) is a fact of the sheet.
 */
export function heritageGrantedStrikeFeatures(heritageId: string | undefined): Array<ReturnType<typeof getAncestryFeatures>[number]> {
    const rules = heritageId ? getHeritageById(heritageId)?.rules : undefined;
    const names = ((rules ?? []) as FoundryRuleElement[]).flatMap(r => {
        const name = r?.key === 'GrantItem' && typeof r.uuid === 'string' ? ANCESTRY_FEATURE_UUID.exec(r.uuid)?.[1] : undefined;
        return name ? [name] : [];
    });
    if (names.length === 0) return [];
    const { byName } = ancestryGrantedFeatureIndex();
    return names.flatMap(name => (byName.get(name) ?? []).filter(f => f.rules?.some(r => r?.key === 'Strike')));
}

/** Roll options of the picks made in the features the heritage grants (`animal-attack: claw`); «not picked» (`''`) for the others */
function heritageFeatureRollOptions(character: Pick<Character, 'heritageId' | 'heritageChoices'>): Record<string, string> {
    return Object.assign({}, ...heritageGrantedStrikeFeatures(character.heritageId).map(f => ({
        ...Object.fromEntries(originChoiceRollOptions(f.rules).map(option => [option, ''])),
        ...storedChoiceSelections(f.rules, character.heritageChoices, f.name).rollOptions,
    })));
}

/**
 * Ancestry features with defensive rules that the character has: the features of its own ancestry folder
 * (Poppet Flammable) and the ones its ancestry or an active feat grants by name (Skeleton: Basic Undead Benefits;
 * Ghoul/Vampire/... Dedication: Basic, their level-6 feats: Advanced). Each feature once, only while its level is reached.
 */
function ancestryFeaturesOf(character: Character, ancestry: { name: string; featureNames?: string[] } | undefined): Array<ReturnType<typeof getAncestryFeatures>[number]> {
    const { byName, byFolder } = ancestryFeaturesIndex();
    const out = new Map<string, ReturnType<typeof getAncestryFeatures>[number]>();
    const add = (f: ReturnType<typeof getAncestryFeatures>[number]) => { if (f.level <= character.level && !out.has(f.name)) out.set(f.name, f); };
    if (ancestry) {
        for (const f of byFolder.get(foundrySlug(ancestry.name)) ?? []) add(f);
        for (const name of ancestry.featureNames ?? []) for (const f of byName.get(name) ?? []) add(f);
    }
    for (const cf of getEffectiveFeats(character)) {
        if (cf.level > character.level) continue;
        for (const rule of getFeatById(cf.featId)?.rules ?? []) {
            if (rule?.key !== 'GrantItem' || typeof rule.uuid !== 'string') continue;
            const name = ANCESTRY_FEATURE_UUID.exec(rule.uuid)?.[1];
            for (const f of (name ? byName.get(name) : undefined) ?? []) add(f);
        }
    }
    return [...out.values()];
}

/**
 * All active rule elements of the character, optionally filtered by rule key.
 * Order: ancestry, heritage, background, feats (in character.feats order), ancestry features, library effects, items.
 */
export function getActiveRules(character: Character, keys?: string[]): ActiveRule[] {
    const wanted = keys ? new Set(keys) : undefined;
    const out: ActiveRule[] = [];
    const libraryEffects = libraryEffectNames(character);
    const seenAura = new Set<string>();
    const push =(rules: unknown, source: RuleSource, selections: Record<string, unknown> = {}, entryChoiceOptions?: Record<string, string>) => {
        if (!Array.isArray(rules)) return;
        for (const rule of rules as FoundryRuleElement[]) {
            if (!rule || typeof rule !== 'object') continue;
            // An `Aura` rule also reaches its own creature: the rules of its effects, behind the aura's predicate
            if (rule.key === 'Aura') {
                for (const { rule: derived, effect, key } of deriveAuraSelfRules(rule, source, libraryEffects).rules) {
                    // The same aura from two sources (Overwatch Dedication + Wide Overwatch: same slug and effect) is one aura, as in Foundry
                    if (seenAura.has(key)) continue;
                    seenAura.add(key);
                    if (!wanted || wanted.has(String(derived.key))) out.push({ rule: derived, source, selections, fromAura: effectBaseName(effect) });
                }
            }
            if (wanted && !wanted.has(String(rule.key))) continue;
            // Player Core p. 145: both the feat and its library card (including preview) use the
            // shield actually raised now. Never fall back to the card's fixed +2 or a stale raised flag.
            if (source.slug === 'reflexive-shield' && rule.key === 'FlatModifier' && rule.selector === 'reflex') {
                const shield = character.equippedShield && getShields().find(s => s.id === character.equippedShield);
                // A broken shield implement can still be raised for AC, but grants no Reflex bonus.
                if (shield && isShieldRaised(character) && !isHeldShieldBroken(character)) {
                    out.push({ rule: { ...rule, value: getRaisedShieldAcBonus(character, shield) }, source, selections });
                }
                continue;
            }
            out.push({ rule, source, selections, ...(entryChoiceOptions ? { entryChoiceOptions } : {}) });
        }
    };

    const ancestry = character.ancestryId ? ancestries.find(a => a.id === character.ancestryId) : undefined;
    if (ancestry) {
        push(ancestry.rules, { kind: 'ancestry', id: ancestry.id, name: ancestry.name, slug: foundrySlug(ancestry.name) },
            ancestrySizeSelections(ancestry.rules, character.ancestrySize, ancestry.size));
    }

    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    if (heritage) {
        push(heritage.rules, { kind: 'heritage', id: heritage.id, name: heritage.name, slug: foundrySlug(heritage.name) },
            storedChoiceSelections(heritage.rules, character.heritageChoices, heritage.name).selections);
    }

    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    if (background) {
        push(background.rules, { kind: 'background', id: background.id, name: background.name, slug: foundrySlug(background.name) },
            storedChoiceSelections(background.rules, character.backgroundChoices, background.name).selections);
    }

    // Effective at this level, in slot order so reselecting a feat does not reorder its modifiers.
    const inPlay = getEffectiveFeats(character).sort(compareFeatSlots);
    const enhancementPicks = getCharacterEnhancementPicks(inPlay);
    for (const cf of inPlay) {
        const feat = getFeatById(cf.featId);
        if (!feat?.rules) continue;
        // Dragon Disciple: un drago che la stirpe dello stregone non ammette resta salvato e non si legge
        const forbidden = feat.id === 'dragon-disciple-dedication' && isDragonTypeOutOfBloodline(character);
        const { selections, rollOptions } = forbidden ? { selections: {}, rollOptions: {} } : featSelections(cf.featId, cf.choices, cf.choiceMap, character.level, cf.level, enhancementPicks.get(cf));
        let rules = feat.actionType === 'reaction' ? reactionRules(feat.rules, rollOptions) : feat.rules;
        if (ENLARGE_FEATS.has(feat.id)) {
            // Use the size before the shape, never its own CreatureSize. Preserve the feat's switch and independent HP.
            const size = character.ancestrySize ?? normalizeSize(ancestry?.size);
            if (size === 'large' || size === 'huge' || size === 'gargantuan') {
                rules = rules.filter(r => r.key !== 'CreatureSize' && r.selector !== 'melee-strike-damage'
                    && r.uuid !== 'Compendium.pf2e.conditionitems.Item.Clumsy');
            }
        }
        push(rules, { kind: 'feat', id: cf.featId, name: feat.name, slug: foundrySlug(feat.name), level: cf.level }, selections, rollOptions);
    }

    // Ancestry features (own ancestry, or granted by a feat: Undead Benefits): defensive rules only
    for (const f of ancestryFeaturesOf(character, ancestry)) {
        push((f.rules ?? []).filter(r => ANCESTRY_FEATURE_RULE_KEYS.has(String(r?.key))),
            { kind: 'ancestry', id: `ancestry-feature:${foundrySlug(f.name)}`, name: f.name, slug: foundrySlug(f.name), level: f.level });
    }

    // Ancestry features that give an unarmed Strike (Minotaur Horns...): only their `Strike` rules, read by getRuleGrantedStrikes. The other readers of
    // getActiveRules without a key filter skip an unknown key (situationalEffects: EFFECT_KEYS; effectDescribe: effects only)
    const granted = grantedAncestryFeaturesOf(character, ancestry);
    // Advanced Undead Benefits: «your bonus against disease and poison increases to +2», so the +1 of the Basic ones is not a second bonus
    const diseasePoisonBonus = (r: FoundryRuleElement) => r.key === 'FlatModifier' && JSON.stringify(r.predicate) === '[{"or":["disease","poison"]}]';
    const upgraded = granted.some(f => f.name === 'Advanced Undead Benefits' && f.rules?.some(diseasePoisonBonus));
    for (const f of granted) {
        push((f.rules ?? []).filter(r => r?.key === 'BaseSpeed'),
            { kind: 'ancestry', id: `ancestry-feature:${foundrySlug(f.name)}:speed`, name: f.name, slug: foundrySlug(f.name), level: f.level });
        // + the `other-tags` ItemAlteration of the same feature: the tag a Strike carries (Lizardfolk Claws: `lizardfolk-claws`, which Iruxi Armaments
        // names with `item:tag:`), read only by grantedStrikeAlterations.ts
        push((f.rules ?? []).filter(r => r?.key === 'Strike' || (r?.key === 'ItemAlteration' && r.property === 'other-tags')),
            { kind: 'ancestry', id: `ancestry-feature:${foundrySlug(f.name)}:strike`, name: f.name, slug: foundrySlug(f.name), level: f.level });
        push((f.rules ?? []).filter(r => isAncestrySheetRule(r) && !(upgraded && f.name === 'Basic Undead Benefits' && diseasePoisonBonus(r))),
            { kind: 'ancestry', id: `ancestry-feature:${foundrySlug(f.name)}`, name: f.name, slug: foundrySlug(f.name), level: f.level });
    }

    // Effects switched on from the effect library (Resist Energy, Cheetah's Elixir...): id = the instance, so two copies stay apart
    const submerged = aquaticPosition(character) === 'submerged';
    for (const effect of applicableEffects(character)) {
        if (effect.effectId === AQUATIC_COMBAT_EFFECT_ID && !submerged) continue;
        const instance = instantiateEffect(effect, character);
        if (!instance) continue;
        push(instance.rules, { kind: 'effect', id: effect.id, name: instance.def.name, slug: foundrySlug(instance.def.name), level: instance.itemLevel }, instance.selections);
    }
    // Emblazon Antimagic / Emblazon Energy on the raised shield: its bonus on the saves too (the value is the held shield's, so no rule of the data holds it)
    for (const { rules: shieldRules, ...from } of getEmblazonShieldRules(character)) push(shieldRules, { ...from, slug: foundrySlug(from.name) });

    // Aquatic Combat (library effect, rangeToggles.ts): its Resistance (acid and fire 5) comes from the effect's own rule above (errataSystem keeps only that rule);
    // here the Off-Guard (-2 circumstance to AC) unless the character has a swim Speed. The swim Speed is the one of the recalculation in progress
    // (recalculateSpeed runs before processEffectBonuses). A swim Speed that is only conditional (`conditionalSpeeds`: rage, a form, a toggle) gives no automatic Off-Guard
    // (it may or may not be usable now); a battle form that swims is handled in its own view (battleFormView.ts). The range halving, the -2 to
    // bludgeoning / slashing attacks (weaponRange.ts) and fire suppression are evaluated per attack.
    if (submerged) {
        const aquatic: RuleSource = { kind: 'effect', id: 'aquatic-combat', name: 'Aquatic Combat', slug: 'aquatic-combat' };
        // A custom free-text condition is only a reminder, never evidence that the character can swim.
        const conditionalSwim = (character.conditionalSpeeds ?? []).some(s => s.type === 'swim' && !s.condition);
        // Underwater Marauder sets the same unconditional option tested by Aquatic Combat's GrantItem.
        const protectedInWater = inPlay.some(f => getFeatById(f.featId)?.rules?.some(r =>
            r.key === 'RollOption' && r.option === 'aquatic-combat:not-off-guard' && !r.predicate && !r.toggleable));
        if (!protectedInWater && !((character.speed?.swim ?? 0) > 0) && !conditionalSwim) push([{ key: 'FlatModifier', selector: 'ac', type: 'circumstance', value: -2, label: 'Off-Guard' }], aquatic);
    }

    const seenGear = new Set<string>();
    // A granted item whose source is below the level / invalid is kept in the inventory but takes no part in any rule
    // (nor do wayfinders in destructive interference and their stones)
    const equipment = ruleEquipment(character.equipment);
    if (equipment.length) {
        const gearById = gearByIdIndex();
        // A rule that works while only carried is given once, by the copy in use when there is one
        const givenCarried = new Set<object>();
        for (const item of [...equipment].sort((a, b) => carryRank(a) - carryRank(b))) {
            // Homebrew items have no game-data entry: their structured modifiers are synthesized as Foundry rules
            if (item.custom) {
                const customRules = customItemRules(item.custom);
                if (customRules.length && isItemActive(item, customItemRuleTraits(item.custom))) {
                    push(customRules, { kind: 'item', id: item.id, name: item.name, slug: foundrySlug(item.name) });
                }
                continue;
            }
            const gear = gearById.get(item.id);
            if (!gear?.rules) continue;
            // I cuori incantati non hanno regole nei dati: il beneficio dipende dall'oggetto che li ospita (spellheartPassives.ts)
            const rules = [...gearRulesWhereItIs(item, gear).filter(rule => !givenCarried.has(rule)), ...getSpellheartRules(character, item, gear.name)];
            if (rules.length === 0) continue;
            for (const rule of rules) if ((rule as { sheetCarry?: unknown }).sheetCarry === 'carried') givenCarried.add(rule);
            seenGear.add(`${gear.id}`);
            push(rules, { kind: 'item', id: gear.id, name: gear.name, slug: foundrySlug(gear.name) }, getItemSelections(gear.rules, item.ruleChoices));
        }
    }

    // Equipped armor, shield and wielded weapons: not part of the worn-gear list, they live in their own slots
    const entryFor = (id: string) => equipment.find(e => e.id === id);
    const pushSlotItem = (item: { id: string; name: string; rules?: Array<Record<string, unknown>>; traits?: string[] } | undefined, slot: RuleSource['slot']) => {
        if (!item?.rules?.length) return;
        const entry = entryFor(item.id);
        // Magic armor/shields with the invested trait only work while invested
        if ((item.traits || []).some(t => t.toLowerCase() === 'invested') && !entry?.invested) return;
        push(item.rules, { kind: 'item', id: item.id, name: item.name, slug: foundrySlug(item.name), slot }, getItemSelections(item.rules, entry?.ruleChoices));
    };
    // Vapor Form / Body of Air: the worn armor loses "all other effects and bonuses" (its rule elements included). While the
    // suppression is read from the effects' own rules only, so the question never recurses.
    if (character.equippedArmor) {
        const wornArmor = getArmor().find(a => a.id === character.equippedArmor);
        if (wornArmor?.rules?.length && !getSuppressedAcBonusTypes(character).has('item')) pushSlotItem(wornArmor, 'armor');
        // Its property runes: their numbers are rules like the armor's own (armorRuneEffects.ts), named after the rune
        for (const runeId of getWornArmorRunes(character)) {
            const rune = ARMOR_PROPERTY_RUNES[runeId];
            if (rune) push(armorRuneRules(runeId), { kind: 'item', id: `${character.equippedArmor}#rune:${runeId}`, name: rune.name, slug: foundrySlug(rune.name), slot: 'armor' });
        }
    }
    if (character.equippedShield) {
        const shield = getShields().find(s => s.id === character.equippedShield);
        // A broken shield grants nothing; a penalty of its own stays (Sapling Shield expanded: -5 ft Speed), with the switch that drives it
        const penalties = (shield?.rules ?? []).filter(r => r.key === 'FlatModifier' && typeof r.value === 'number' && r.value < 0);
        pushSlotItem(shield && isHeldShieldBroken(character)
            ? { ...shield, rules: penalties.length ? [...(shield.rules ?? []).filter(r => r.key === 'RollOption'), ...penalties] : [] }
            : shield, 'shield');
    }
    if (equipment.length) pushWeaponRules(equipment, seenGear, push);

    return applyManualConfirmations(character, out);
}

/** The copy whose runes and picks are read first: in hand, then worn, then only carried */
const carryRank = (e: EquippedItem): number => (e.wielded ? 0 : e.worn || e.invested ? 1 : 2);

/**
 * Does a rule of a weapon work on this copy? In hand every rule does; worn, those of a weapon made to be worn (handwraps) and those whose
 * text says «wearing» (`sheetCarry: 'worn'`); only carried (stowed included), those whose text asks no more than that (`'carried'`).
 */
function weaponRuleWorks(rule: Record<string, unknown>, entry: EquippedItem, usage: string | undefined): boolean {
    if (rule.sheetCarry === 'carried' || entry.wielded) return true;
    return carryRank(entry) === 1 && (rule.sheetCarry === 'worn' || !!usage?.startsWith('worn'));
}

/** The rules of the weapons on the sheet that work where they are; a weapon with the invested trait only while invested. Two copies give a rule once. */
function pushWeaponRules(equipment: EquippedItem[], seenGear: Set<string>, push: (rules: Array<Record<string, unknown>>, source: RuleSource, selections?: ReturnType<typeof getItemSelections>) => void): void {
    const weaponsById = weaponByIdIndex();
    const given = new Set<Record<string, unknown>>();
    for (const e of [...equipment].sort((a, b) => carryRank(a) - carryRank(b))) {
        const w = weaponsById.get(e.id);
        if (!w?.rules?.length || seenGear.has(w.id)) continue;
        if (w.traits.some(t => t.toLowerCase() === 'invested') && !e.invested) continue;
        const rules = (w.rules as Array<Record<string, unknown>>).filter(r => !given.has(r) && weaponRuleWorks(r, e, w.usage));
        if (rules.length === 0) continue;
        rules.forEach(r => given.add(r));
        push(withWeaponPotency(rules, (e.runes as WeaponRunes | undefined)?.potencyRune ?? w.baseRunes?.potencyRune ?? 0), { kind: 'item', id: w.id, name: w.name, slug: foundrySlug(w.name), slot: 'weapon' }, getItemSelections(w.rules, e.ruleChoices));
    }
}

/** A FlatModifier whose value reads the weapon's own potency rune (Gloaming Arc, Battle Lute, Soulcutter…), with the number written in */
const OWN_POTENCY = /@item\.system\.(?:runes\.potency|potencyRune\.value)/g;
function withWeaponPotency<R extends { key?: unknown; value?: unknown }>(rules: R[], potency: number): R[] {
    return rules.map(rule => (rule.key === 'FlatModifier' && typeof rule.value === 'string' && rule.value.search(OWN_POTENCY) >= 0
        ? { ...rule, value: rule.value.replace(OWN_POTENCY, String(potency)) }
        : rule));
}

const isToggleableOption = (r: FoundryRuleElement): boolean => r.toggleable === true && typeof r.option === 'string';

/** `toggleable: 'totm'` RollOption: a toggle for the target of the moment (Twitchy: `origin:type:hazard`), never a fact of the sheet */
export const isTotmRollOption = (r: FoundryRuleElement): boolean => r.toggleable === 'totm';

/** Tests whether an atom is a toggle: the `option` of a toggleable RollOption, one of its `option:value` suboptions (spellshape:explosive-arrival), or a self:/stance: atom */
function toggleAtomTester(toggleRules: FoundryRuleElement[]): (atom: string) => boolean {
    const names = new Set<string>();
    for (const r of toggleRules) {
        const option = r.option as string;
        names.add(option);
        if (Array.isArray(r.suboptions)) {
            for (const s of r.suboptions as Array<{ value?: unknown }>) if (typeof s?.value === 'string') names.add(`${option}:${s.value}`);
        }
    }
    return atom => names.has(atom) || classifyAtom(atom) === 'toggle';
}

/**
 * The toggles (still off) that the roll option `atom` requires through the predicate of its own toggleable RollOption rules.
 * Several rules with the same `option` (different sources: Ostentatious Arrival / Explosive Arrival both give `arrival-damage`) are
 * alternatives, not a conjunction: a rule with no predicate, or whose toggles are all on, means nothing is required; otherwise only the
 * missing toggles of the rule with the fewest missing ones. When several alternatives are equally close with DIFFERENT missing toggles
 * (Ostentatious vs Explosive Arrival: either spellshape would do) nothing is switched on: the player chooses the source, the sheet does not
 * pick one by the order of the feats.
 */
export function computeRequiredToggleAtoms(rules: FoundryRuleElement[], on: ReadonlySet<string>, atom: string): string[] {
    const toggles = rules.filter(isToggleableOption);
    const group = toggles.filter(r => r.option === atom);
    if (group.length === 0 || group.some(r => r.predicate === undefined)) return [];
    const isToggle = toggleAtomTester(toggles);
    let best: string[] | null = null;
    let ambiguous = false;
    for (const r of group) {
        const missing = [...new Set(positivePredicateAtoms(r.predicate).filter(a => a !== atom && !on.has(a) && isToggle(a)))];
        if (missing.length === 0) return [];
        if (!best || missing.length < best.length) { best = missing; ambiguous = false; }
        else if (missing.length === best.length && !missing.every(a => best!.includes(a))) ambiguous = true;
    }
    return ambiguous ? [] : best ?? [];
}

/** Is any rule of the group (alternatives for the same option) satisfied? No predicate, or every toggle atom of the predicate on (`ignore` counts as off). */
function groupSatisfied(group: FoundryRuleElement[], on: ReadonlySet<string>, isToggle: (atom: string) => boolean, ignore?: string): boolean {
    return group.some(r => r.predicate === undefined
        || positivePredicateAtoms(r.predicate).every(a => a !== ignore && (!isToggle(a) || on.has(a))));
}

/**
 * The toggles that are ON and depend on `atom`, which has just been switched off (Glutton for Flesh: `ghoul-fully-satiated` requires
 * `ghoul-satiated`). A toggle with several rules (alternatives, see above) is switched off only when none of its rules is still satisfied:
 * no predicate, or every toggle atom of the predicate on, with `atom` counting as off.
 */
export function computeDependentToggleAtoms(rules: FoundryRuleElement[], on: ReadonlySet<string>, atom: string): string[] {
    const toggles = rules.filter(isToggleableOption);
    const groups = new Map<string, FoundryRuleElement[]>();
    for (const r of toggles) {
        const option = r.option as string;
        if (option === atom || !on.has(option)) continue;
        groups.set(option, [...(groups.get(option) ?? []), r]);
    }
    if (groups.size === 0) return [];
    const isToggle = toggleAtomTester(toggles);
    const out: string[] = [];
    for (const [option, group] of groups) {
        if (!group.some(r => r.predicate !== undefined && positivePredicateAtoms(r.predicate).includes(atom))) continue;
        if (!groupSatisfied(group, on, isToggle, atom)) out.push(option);
    }
    return out;
}

/**
 * State-based counterpart of the cascade above: of the toggles in `active` (the ones stored in `activeToggles`), those whose rules are
 * no longer satisfied by `on` (every effective toggle). Used when the requirement ended OUTSIDE `setSituationToggle` (the Rage button, the
 * class modal, the end-of-turn expiry, a condition removed from the bar). A toggle with no rule among `rules` (the feat is gone or inactive)
 * is left alone, and so is one with a rule that has no predicate. Removing an orphan can orphan the toggles that needed it: repeated until stable.
 */
export function computeOrphanedToggleAtoms(rules: FoundryRuleElement[], on: ReadonlySet<string>, active: Iterable<string>): string[] {
    const toggles = rules.filter(isToggleableOption);
    if (toggles.length === 0) return [];
    const groups = new Map<string, FoundryRuleElement[]>();
    for (const r of toggles) {
        const option = r.option as string;
        groups.set(option, [...(groups.get(option) ?? []), r]);
    }
    // A condition (`self:condition:frightened`) is a requirement here too: it is on while the character has it (see pruneOrphanedToggles)
    const isToggleAtom = toggleAtomTester(toggles);
    const isToggle = (atom: string): boolean => isToggleAtom(atom) || classifyAtom(atom) === 'condition';
    const alive = new Set(on);
    const orphans: string[] = [];
    const candidates = [...new Set(active)].filter(a => groups.has(a));
    for (let changed = true; changed;) {
        changed = false;
        for (const option of candidates) {
            if (alive.has(option) && !groupSatisfied(groups.get(option)!, alive, isToggle)) {
                alive.delete(option);
                orphans.push(option);
                changed = true;
            }
        }
    }
    return orphans;
}

const activeToggleRules = (character: Character): FoundryRuleElement[] => getActiveRules(character, ['RollOption']).map(a => a.rule);

export function requiredToggleAtoms(character: Character, atom: string): string[] {
    return computeRequiredToggleAtoms(activeToggleRules(character), getEffectiveToggles(character), atom);
}
// setSituationToggle (situationalToggles.ts) cannot import this module without a cycle: it asks the registered resolver
registerRequiredToggleResolver(requiredToggleAtoms);

export function dependentToggleAtoms(character: Character, atom: string): string[] {
    return computeDependentToggleAtoms(activeToggleRules(character), getEffectiveToggles(character), atom);
}
registerDependentToggleResolver(dependentToggleAtoms);

/**
 * Reconciliation of the stored toggles with their requirements (single point, run by `recalculateCharacter`, which every sheet update goes
 * through): the rage can end from the Rage button, the Barbarian modal, the end-of-turn expiry or Furious Finish, a condition from the
 * conditions bar, Panache from its modal; none of those goes through `setSituationToggle`, so a toggle that needed it (Guard's Fury
 * `guards-fury-adjacent` needs `self:effect:rage`) would stay in `activeToggles` and come back on at the next rage. Returns the same object when
 * nothing changes. `rules` is for tests (default: the RollOption rules the character has).
 */
export function pruneOrphanedToggles(character: Character, rules?: FoundryRuleElement[]): Character {
    if (character.activeToggles?.includes(CROSSBOW_CRACK_SHOT_TOGGLE)) {
        const held = heldCrossbows(character);
        const key = character.crackShotInstanceId ?? held[0]?.key;
        if (!held.some(w => w.key === key)) {
            character = { ...character, crackShotInstanceId: undefined, activeToggles: character.activeToggles.filter(t => t !== CROSSBOW_CRACK_SHOT_TOGGLE) };
        } else if (!character.crackShotInstanceId) character = { ...character, crackShotInstanceId: key };
    } else if (character.crackShotInstanceId) character = { ...character, crackShotInstanceId: undefined };
    const stored = character.activeToggles;
    if (!stored?.length) return character;
    const on = getEffectiveToggles(character);
    for (const c of character.conditions ?? []) on.add(`self:condition:${getConditionSlug(c.id)}`);
    const orphans = computeOrphanedToggleAtoms(rules ?? activeToggleRules(character), on, stored);
    return orphans.length === 0 ? character : { ...character, activeToggles: stored.filter(t => !orphans.includes(t)) };
}

/**
 * Rules of the class features the character has reached: the class JSON `items` at or below the character level
 * (e.g. Barbarian Furious Footfalls) and the features chosen through the class (kineticist gates, hunter's edge,
 * hybrid study, inventor modifications: classFeatureChoices.ts), plus the supplement rules and predicate patches of
 * classFeatureChoices. Kept apart from getActiveRules because many class-feature rules (proficiencies, GrantItem,
 * Weapon Specialization, Sneak Attack...) are already applied by dedicated code; callers opt in for the rule keys
 * that are not, or use getAppliedClassFeatureRules.
 * With Dual Class the features of both classes (Gamemastery Guide p. 192, «add everything from each class [...] class features»): each
 * class's features are read on its own view (classFeatureOf.ts: its specialization and choices patch its rules), the first class's
 * first; a feature both classes have (Reflex Expertise of the Wizard and of the Sorcerer) counts once.
 */
export function getClassFeatureRules(character: Character, keys?: string[]): ActiveRule[] {
    const wanted = keys ? new Set(keys) : undefined;
    const out: ActiveRule[] = [];
    const libraryEffects = libraryEffectNames(character);
    const seenAura = new Set<string>();
    for (const { source, view, archetypeFeat } of reachedWithView(character)) {
        const feature = getClassFeatureByName(source.name);
        if (!feature) continue;
        const slug = source.slug;
        const own = ((feature.rules || []) as unknown as FoundryRuleElement[]).filter(r => !isClassFeatureRuleReplaced(slug, r, view));
        const rules = [...own, ...(getClassFeatureSupplementRules(slug, view) as FoundryRuleElement[])];
        for (const rule of rules) {
            if (!rule || typeof rule !== 'object') continue;
            // An `Aura` rule also reaches its own creature (kinetic aura junctions, Commander's banner...): see auraSelfEffects.ts
            if (rule.key === 'Aura') {
                for (const { rule: derived, effect, key } of deriveAuraSelfRules(rule, source, libraryEffects).rules) {
                    if (seenAura.has(key)) continue;
                    seenAura.add(key);
                    if (!wanted || wanted.has(String(derived.key))) out.push({ rule: derived, source, selections: {}, fromAura: effectBaseName(effect) });
                }
            }
            if (wanted && !wanted.has(String(rule.key))) continue;
            if (archetypeFeat) {
                // PC2 p. 182: no class upgrades. Finishing Precision sets the same flag
                // as Precise Strike, but to a constant instead of the class progression.
                const override = rule.key === 'ActiveEffectLike' && rule.path
                    ? getFeatById(archetypeFeat)?.rules?.find(r => r.key === rule.key && r.path === rule.path) : undefined;
                out.push({ rule: override ?? rule, source, selections: {} });
            } else {
                out.push({ rule: adjustClassFeatureRuleValue(slug, patchClassFeatureRule(slug, rule, view), view), source, selections: {} });
            }
        }
    }
    return applyManualConfirmations(character, out);
}

/** The class features of one class (the character as that class sees it) at or below the level, once each. */
function reachedOfClass(view: Character): RuleSource[] {
    const cls = view.classId ? getClasses().find(c => c.id === view.classId) : undefined;
    if (!cls) return [];
    const out: RuleSource[] = [];
    const seen = new Set<string>();
    for (const { name, level, sourceName } of getOwnedClassFeatures(view, [...cls.classFeatures, ...getChosenClassFeatures(view)] as Array<{ name: string; level: number; sourceName?: string }>)) {
        if (level > view.level) continue;
        // The UUID names the definition. A shorter plan label can name a different feature.
        // Which of its rules run in the generic pipeline remains controlled by APPLIED_CLASS_FEATURES.
        const feature = (sourceName ? getClassFeatureByName(sourceName) : undefined) ?? getClassFeatureByName(name);
        if (!feature || seen.has(feature.id)) continue;
        seen.add(feature.id);
        out.push({ kind: 'classFeature', id: feature.id, name: feature.name, slug: foundrySlug(feature.name), level });
    }
    return out;
}

/** Every reached class feature with the view of the class it comes from: the first class's, then the second class's not already there. */
function reachedWithView(character: Character) {
    const out: { source: RuleSource; view: Character; archetypeFeat?: string }[] = [];
    const seen = new Set<string>();
    for (const view of classViews(character)) {
        for (const source of reachedOfClass(view)) {
            if (seen.has(source.id)) continue;
            seen.add(source.id);
            out.push({ source, view });
        }
    }
    // Only the explicit class-feature grants of the Swashbuckler archetype.
    // A style choice is not a class grant. A full class feature always wins.
    for (const entry of getEffectiveFeats(character)) {
        const feat = getFeatById(entry.featId);
        if (feat?.id !== 'swashbuckler-dedication' && feat?.id !== 'finishing-precision') continue;
        const prefix = 'Compendium.pf2e.classfeatures.Item.';
        for (const rule of feat.rules ?? []) {
            if (rule.key !== 'GrantItem' || typeof rule.uuid !== 'string' || !rule.uuid.startsWith(prefix)) continue;
            const feature = getClassFeatureByName(rule.uuid.slice(prefix.length));
            if (!feature || seen.has(feature.id)) continue;
            seen.add(feature.id);
            const source: RuleSource = { kind: 'classFeature', id: feature.id, name: feature.name, slug: foundrySlug(feature.name), level: entry.level };
            out.push({ source, view: character, archetypeFeat: feat.id });
        }
    }
    return out;
}

/**
 * Class features (class items and chosen ones) at or below the character level, once each. With Dual Class those of both classes
 * (each read on its own view: classFeatureOf.ts).
 */
export function getReachedClassFeatures(character: Character): RuleSource[] {
    return reachedWithView(character).map(r => r.source);
}

/** Class-feature rules the generic pipeline applies (APPLIED_CLASS_FEATURES): Strike damage, buffs, resistances, panel. */
export function getAppliedClassFeatureRules(character: Character, keys?: string[]): ActiveRule[] {
    return getClassFeatureRules(character, keys).filter(r => r.fromAura || APPLIED_CLASS_FEATURES.has(r.source.slug));
}

/**
 * Character size: the ancestry size (or the player's pick for ancestries with a size
 * ChoiceSet: Automaton, Fleshwarp, Awakened Animal), then `CreatureSize` rules of the
 * heritage (Towering Bugbear, Toy Poppet, ...) and active feats (Enlarged Chassis,
 * Jotun's Heart). Situational ones (Dire Form, Ceremony of Growth) are ignored.
 * A numeric value («you grow one size larger», Applereed Mutagen) is that many steps on top; `ignoreSizeSteps` leaves them out, for the
 * reach (the larger size «does not have any additional effects beyond the potential change in space»).
 */
export function getCharacterSize(character: Character, { ignoreSizeSteps = false, beforeMantle = false }: { ignoreSizeSteps?: boolean; beforeMantle?: boolean } = {}): CreatureSize {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    let size: CreatureSize = normalizeSize(ancestry?.size) ?? 'medium';
    let steps = 0;
    const facts = buildSheetFacts(character);
    for (const ar of getActiveRules(character, ['CreatureSize'])) {
        if (evaluateSheetPredicate(ar.rule.predicate, facts) !== 'pass') continue;
        const raw = resolveSelectionRef(ar.rule.value, ar.selections);
        if (typeof raw === 'number') { steps += raw; continue; }
        const v = normalizeSize(raw);
        if (v) size = v;
    }
    size = getCustomSize(character) ?? size; // Custom Pack: Size Change effect
    if (!ignoreSizeSteps && steps) size = SIZE_STEPS[Math.max(0, Math.min(SIZE_STEPS.length - 1, SIZE_STEPS.indexOf(size) + steps))];
    if (!beforeMantle && hasStanceCard(character, 'assume-earths-mantle') && SIZE_STEPS.indexOf(size) < SIZE_STEPS.indexOf('large')) return 'large';
    return size;
}

const SIZE_STEPS: readonly CreatureSize[] = ['tiny', 'small', 'medium', 'large', 'huge', 'gargantuan'];

// Player Core p. 329. Read the actual size without any copy of Enlarge, so
// neither the size rule nor another copy can suppress the spell itself.
// Keep the original instances (and choices) on the sheet.
function applicableEffects(character: Character) {
    const effects = stanceEffects(character);
    const enlarge = effects.filter(e => e.choices?.enlarge && getEffectById(e.effectId)?.name === 'Enlarge');
    if (!enlarge.length) return effects;
    const size = getCharacterSize({ ...character, activeEffects: character.activeEffects?.filter(e => !enlarge.includes(e)) });
    const target = enlarge.some(e => e.choices?.enlarge === 'huge') ? 'huge' : 'large';
    const blocked = SIZE_STEPS.indexOf(size) >= SIZE_STEPS.indexOf(target);
    return effects.filter(e => !enlarge.includes(e) || (!blocked && e.choices?.enlarge === target));
}

/** Base names of the effects switched on from the effect library: an aura effect already on the sheet is not applied twice */
function libraryEffectNames(character: Character): Set<string> {
    const names = new Set<string>();
    for (const effect of stanceEffects(character)) {
        const def = getEffectById(effect.effectId);
        if (def) names.add(def.name);
    }
    return names;
}

// ---------------------------------------------------------------------------
// Predicates
// ---------------------------------------------------------------------------

/** Whether one of the character's classes (the class or, with Dual Class, the second class) has this slug. */
export function hasClassSlug(facts: Pick<SheetFacts, 'classSlug' | 'classSlugs'>, slug: string): boolean {
    return facts.classSlugs ? facts.classSlugs.has(slug) : facts.classSlug === slug;
}

/** Facts about the character that static predicates can be checked against. */
export interface SheetFacts {
    ancestrySlug?: string;
    /** Traits of the creature: the ancestry's plus those added (minus those removed) by `ActorTraits` rules (actorTraits.ts) */
    ancestryTraits: Set<string>;
    ancestryLowLight: boolean;
    /** The instinct of a Barbarian who has picked one (`animal`, `dragon`, `fury`...): decides `feature:<instinct>-instinct` both ways (a pick not made leaves the atom undecided) */
    rageInstinct?: string;
    /** The sheet has the Bestial Rage instinct ability: an animal instinct of the Barbarian, or of the Barbarian Dedication with Instinct Ability (decides `feature:bestial-rage`) */
    bestialRage?: boolean;
    heritageSlug?: string;
    /** Spellcasting traditions of the character's entries (`self:caster:tradition:<tradition>`, casterFacts.ts) */
    casterTraditions?: Set<string>;
    /** Slug of the character's deity (`deity:primary:<slug>`) */
    deitySlug?: string;
    backgroundSlug?: string;
    featSlugs: Set<string>;
    skillRanks: Record<string, number>;
    /** `skill:x:rank:N` means exactly N (the menu that offers one skill at two ranks), not «at least N» */
    exactSkillRank?: boolean;
    level: number;
    /** `hp-percent`: current Hit Points as a whole percent of the maximum (Petrified Skin: below 50); undefined until the maximum is known */
    hpPercent?: number;
    /** Slugs of the conditions on the sheet (self:condition:drained) */
    conditions: Set<string>;
    /** Value of each condition on the sheet (a condition without a value counts 1): `self:condition:doomed:2`, `gte self:condition:drained 2` */
    conditionValues?: Record<string, number>;
    /** Ability modifiers of the sheet (`attribute:str:mod`) */
    abilityMods?: Record<string, number>;
    /** Oracle Cursebound value in force (`self:condition:cursebound` in numeric predicates); 0 when none */
    cursebound?: number;
    /** `<rollOption>` -> chosen value, from the ChoiceSets of active feats and the heritage/background picks */
    choiceOptions: Record<string, string>;
    /** Roll options of the fixed-list ChoiceSets of the active feats: while no pick (and no other source) decides `<option>:<value>`, the rule waits for the box */
    featChoiceOptions?: Set<string>;
    /** Automaton Enhancements the character chose (Lesser / Greater Augmentation picks, slugs): `enhancement:<slug>` is true only for these, never conditional */
    enhancements?: Set<string>;
    /** Roll options that are on: derived from the sheet (rage, stances, armor, shield) plus `activeToggles` */
    toggles: Set<string>;
    /** Class slug (class:barbarian) */
    classSlug?: string;
    /** Slugs of every class of the character: the class and, with Dual Class, the second class (`class:<slug>` is true for either) */
    classSlugs?: Set<string>;
    /** Thaumaturge implements owned (implement:<name>:equipped needs the one and the held toggle) */
    implements?: string[];
    /** Options set by active `RollOption` rules without a toggle and whose predicate passes (usable by other predicates) */
    rollOptions: Set<string>;
    /** Options of `toggleable` `RollOption` rules: a situational toggle the player switches (stored in `activeToggles`) */
    toggleableOptions: Set<string>;
    /** Options a rule switched off (class-feature RollOption whose `disabledIf` holds: Precision without Hunt Prey) */
    offOptions: Set<string>;
    /** `disabledIf` predicate of each class-feature option that has one, on or off (collect mode lists the toggles that drive it) */
    offOptionRules?: Map<string, unknown>;
    /**
     * Strike context: the `item:*` roll options of the weapon (item:melee, item:trait:agile...). Set, every `item:`
     * atom is known (absent = false); action options such as `finisher` are false while `strikeActionsOff`.
     */
    strike?: Set<string>;
    /** Proficiency rank (0..4) of the Strike's weapon, when known (`item:proficiency:rank`) */
    strikeRank?: number;
    strikeActionsOff?: boolean;
    /** Collect mode: toggle atoms are 'conditional' and added to `needed` (to list situational effects) */
    collect?: boolean;
    needed: Set<string>;
}

/** Roll-option prefixes the sheet knows completely: an atom that is not set is false (junction:air:skill not chosen). */
const CLOSED_PREFIXES = ['junction:'];
/** `kinetic-gate:air|earth|fire|metal|water|wood` (not `initial` / `first-element` / `second-element`, which are choice values) */
const KINETIC_GATE_ELEMENT_ATOM = /^kinetic-gate:(air|earth|fire|metal|water|wood)$/;
/**
 * Roll options of a heritage ChoiceSet that exists only for that heritage: without the heritage (or its pick) they are
 * false, not a roll context (Poppet Flammable: no weakness for the Tsukumogami Poppet's electricity/cold pick).
 * Checked after the stored picks (`choiceOptions`).
 */
// `potent-nectar:` (Ardande, Potent Nectar «Select one of the following benefits»: splash or persistent): without the pick neither holds, never both (lotto H, fix QA giro H part C)
const CLOSED_CHOICE_PREFIXES = ['tsukumogami-poppet:', 'enhancement:', 'potent-nectar:']; // enhancement:<feat>:<pick> (Automaton Enhancement sub-choice): not picked = false
/** Options of the action used with a Strike (a finisher): false on a plain Strike. */
const STRIKE_ACTIONS = new Set(['finisher']);

/** `rollOption` of the ChoiceSets with a fixed list of options: the ones whose box the sheet can always answer */
function fixedChoiceRollOptions(rules: unknown): string[] {
    if (!Array.isArray(rules)) return [];
    return (rules as FoundryRuleElement[]).flatMap(r => (r?.key === 'ChoiceSet' && typeof r.rollOption === 'string' && Array.isArray(r.choices) ? [r.rollOption] : []));
}

/**
 * `<option>:<value>` of a feat's box that is still empty, while nothing else decides the option (with a deity's `sanctification:holy`,
 * `sanctification:none` is not waiting for the Mortal Herald box). The boxes themselves are asked with facts without `featChoiceOptions`.
 */
function awaitsFeatChoice(atom: string, facts: SheetFacts): boolean {
    const sep = atom.lastIndexOf(':');
    // A closed choice is simply false until picked, negations included (`not enhancement:magical-resistance:all` holds)
    if (sep <= 0 || CLOSED_CHOICE_PREFIXES.some(p => atom.startsWith(p))) return false;
    const option = atom.slice(0, sep);
    if (!facts.featChoiceOptions?.has(option) || facts.choiceOptions[option]) return false;
    for (const known of facts.rollOptions) if (known.startsWith(`${option}:`)) return false;
    return true;
}

const namesAwaitedChoice = (predicate: unknown, facts: SheetFacts): boolean => (typeof predicate === 'string'
    ? awaitsFeatChoice(predicate, facts)
    : !!predicate && typeof predicate === 'object' && Object.values(predicate).some(part => namesAwaitedChoice(part, facts)));

export function buildSheetFacts(character: Character, opts: { collect?: boolean } = {}): SheetFacts {
    const ancestry = character.ancestryId ? ancestries.find(a => a.id === character.ancestryId) : undefined;
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    const vision = (ancestry?.vision || '').toLowerCase().replace(/[\s_]/g, '-');

    const featSlugs = new Set<string>();
    const enhancements = new Set<string>();
    const choiceOptions: Record<string, string> = {
        // first every option of the heritage's and background's own choices as «not picked», then the picks
        ...Object.fromEntries([...originChoiceRollOptions(heritage?.rules), ...originChoiceRollOptions(background?.rules)].map(option => [option, ''])),
        ...storedChoiceSelections(heritage?.rules, character.heritageChoices, heritage?.name).rollOptions,
        ...storedChoiceSelections(background?.rules, character.backgroundChoices, background?.name).rollOptions,
        ...heritageFeatureRollOptions(character),
    };
    const featChoiceOptions = new Set<string>();
    // Grand Metamorphosis can be taken again and again («gaining a new evolution each time»): every pick holds, not only the last one
    const evolutions: string[] = [];
    const inPlay = getEffectiveFeats(character);
    const enhancementPicks = getCharacterEnhancementPicks(inPlay);
    for (const cf of inPlay) {
        const feat = getFeatById(cf.featId);
        if (!feat) continue;
        featSlugs.add(foundrySlug(feat.name));
        for (const option of fixedChoiceRollOptions(feat.rules)) featChoiceOptions.add(option);
        for (const [option, picked] of Object.entries(featSelections(cf.featId, cf.choices, cf.choiceMap, character.level, undefined, enhancementPicks.get(cf)).rollOptions)) {
            if (picked || !choiceOptions[option]) choiceOptions[option] = picked; // an empty pick of another feat never erases a real one
            if (option === 'evolution' && picked) evolutions.push(`evolution:${picked}`);
        }
        for (const slug of enhancementPicks.get(cf) ?? []) enhancements.add(slug);
    }

    // Werecreature Dedication: the type is picked in its slot, so its rules (the Speeds of each type) are never conditions the player
    // confirms in the panel: with no type ('') none of them applies
    if (featSlugs.has('werecreature-dedication')) choiceOptions.werecreature = getWerecreatureType(character) ?? '';
    // A previous deity's answer remains saved but cannot grant a forbidden or opposite trait.
    if (featSlugs.has('mortal-herald-dedication')) {
        const rule = getDeityById(character.deityId ?? '')?.sanctification;
        choiceOptions.sanctification = getChampionSanctificationTrait(character)
            ?? rule?.what.find(t => t === choiceOptions.sanctification) ?? '';
    }

    // The choices of each class (Dual Class: the second class's on its view, classFeatureOf.ts)
    const views = classViews(character);
    const classChoices = views.map(getClassChoiceFacts).reduce((all, c) => ({
        choiceOptions: { ...all.choiceOptions, ...Object.fromEntries(Object.entries(c.choiceOptions).filter(([option]) => !(option in all.choiceOptions))) },
        rollOptions: [...all.rollOptions, ...c.rollOptions],
    }));
    Object.assign(choiceOptions, classChoices.choiceOptions);
    const effects = applicableEffects(character);
    Object.assign(choiceOptions, effectRollOptions(effects));

    const skillRanks: Record<string, number> = {};
    for (const s of character.skills || []) skillRanks[foundrySlug(s.name)] = PROFICIENCY_RANK[s.proficiency] ?? 0;

    const effectiveConditions = getEffectiveConditions(character);
    const facts: SheetFacts = {
        ancestrySlug: ancestry ? foundrySlug(ancestry.name) : undefined,
        ancestryTraits: new Set((ancestry?.traits || []).map(t => t.toLowerCase())),
        ancestryLowLight: vision === 'low-light-vision' || vision === 'lowlightvision',
        // a Barbarian's own pick, or the one of the Barbarian Dedication («you have that instinct for all purposes»)
        bestialRage: hasBestialRage(character),
        ...((i) => (i ? { rageInstinct: i } : {}))(getRageInstinct(character, 'choice')),
        heritageSlug: heritage ? foundrySlug(heritage.name) : undefined,
        casterTraditions: getCasterTraditions(character),
        deitySlug: getPrimaryDeitySlug(character),
        backgroundSlug: background ? foundrySlug(background.name) : undefined,
        featSlugs,
        skillRanks,
        level: character.level,
        hpPercent: character.hitPoints?.max > 0 ? Math.floor((Math.max(0, character.hitPoints.current ?? 0) / character.hitPoints.max) * 100) : undefined,
        // The effective conditions (the rest of the sheet reads these): the Oracle's curse, Giant Instinct, a Large weapon and Encumbered by Bulk count too
        conditions: new Set(effectiveConditions.map(c => getConditionSlug(c.id))),
        abilityMods: Object.fromEntries((['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(a => [a, getAbilityModifier(character.abilityScores?.[a] ?? 10)])),
        conditionValues: Object.fromEntries(effectiveConditions.map(c => [getConditionSlug(c.id), c.value ?? 1])),
        cursebound: getOracleCurseboundApplied(character),
        choiceOptions,
        featChoiceOptions,
        enhancements,
        toggles: getEffectiveToggles(character),
        classSlug: character.classId ? foundrySlug(getClassNameById(character.classId) || '') || undefined : undefined,
        classSlugs: new Set(views.flatMap(v => (v.classId ? [foundrySlug(getClassNameById(v.classId) || '')] : [])).filter(Boolean)),
        rollOptions: new Set([
            ...classChoices.rollOptions,
            // sanctification:holy|unholy|none from the deity (the source of the Champion's strike trait): Mortal Herald Dedication reads it
            ...((s) => (s ? [`sanctification:${s}`] : []))(getEffectiveSanctification(character)),
            ...evolutions,
            // feature:<slug> only when the feature is known to be there; otherwise the atom stays conditional
            ...getReachedClassFeatures(character).map(f => `feature:${f.slug}`),
            // Kineticist Dedication: the gate element it picked (the class's own gates set theirs through their RollOption)
            ...getKineticistDedicationElements(character).map(e => `kinetic-gate:${e}`),
        ]),
        implements: character.classId && getClassNameById(character.classId) === 'Thaumaturge' ? getThaumaturgeImplements(character) : [],
        // A sarangay's head gem is a switch even without the item in the inventory (auraDefaultOn.ts: on until suspended)
        toggleableOptions: new Set(ancestry?.name === 'Sarangay' ? [HEAD_GEM_ATOM] : []),
        offOptions: new Set(),
        collect: opts.collect,
        needed: new Set(),
    };
    // One pass over the sources for both rule keys (a second getActiveRules costs ~50% more per recalculation).
    // Traits first: a RollOption whose predicate reads `self:trait:<x>` must see the traits the sheet grants.
    const rules = getActiveRules(character, ['RollOption', 'ActorTraits']);
    applyActorTraitRules(character, facts, rules.filter(r => r.rule.key === 'ActorTraits'));
    applyRollOptionRules(character, facts, rules.filter(r => r.rule.key === 'RollOption'));
    // A library effect's question that reads a roll option the sheet sets by itself (Parry's `weapon-parry`, from Defensive Armaments) is only known to be
    // asked now: the picks of those questions (`parry-bonus-upgrade: yes`) join the ones read above, which could not see the sheet's options yet
    Object.assign(facts.choiceOptions, effectRollOptions(effects, facts.rollOptions));
    return facts;
}

/** Roll options an item's ChoiceSets set from the player's pick (`rollOption`: faith-tattoo -> holy), for the item's own rules */
function itemChoiceRollOptions(itemRules: unknown, selections: Record<string, unknown>): Record<string, string> | undefined {
    if (!Array.isArray(itemRules)) return undefined;
    let out: Record<string, string> | undefined;
    for (const r of itemRules as Array<Record<string, unknown>>) {
        if (r?.key !== 'ChoiceSet' || typeof r.rollOption !== 'string' || typeof r.flag !== 'string') continue;
        const picked = selections[r.flag];
        if (typeof picked === 'string') (out ??= {})[r.rollOption] = picked;
    }
    return out;
}

/**
 * `ActorTraits` rules of active feats, heritage, effects and items: the traits they add (and remove) join the ancestry
 * traits, so `self:trait:<x>` sees them (Ghost Dedication -> undead). A rule counts only while its own predicate passes
 * (checked on the facts built so far, before the RollOptions and without other traits: one level, no recursion, so an
 * ActorTraits predicate that needs a RollOption is not decided here). Feats above the character level are never in
 * `getActiveRules`, so going back down drops their traits.
 * Sanctification (Remaster holy/unholy) is a trait of Champions and Clerics: it comes from the deity source the Champion
 * already uses (championSanctification.ts), added once even if a feat (Sanctified Soul) also grants it.
 */
function applyActorTraitRules(character: Character, facts: SheetFacts, rules: ActiveRule[]): void {
    const base = { ...facts, collect: false, needed: new Set<string>() };
    const passing: ActorTraitsRuleInput[] = rules.filter(r => {
        if (r.rule.predicate === undefined) return true;
        // The pick of an item ChoiceSet with a `rollOption` (Faith Tattoo: faith-tattoo:holy) is a roll option for its own rules
        const pickedOptions = r.source.kind === 'item' ? itemChoiceRollOptions(gearByIdIndex().get(r.source.id)?.rules, r.selections) : undefined;
        const ctx = pickedOptions ? { ...base, choiceOptions: { ...base.choiceOptions, ...pickedOptions } } : base;
        return evaluateSheetPredicate(r.rule.predicate, ctx) === 'pass';
    });
    // ActorTraits: the creature's own trait (Champion and Cleric, class or dedication; Divine Castigation / Rebuttal read self:trait:holy). Not the Strike
    // rule, which is the Champion's alone: see getStrikeSanctificationTrait
    const sanctification = hasClassSlug(facts, 'champion') || hasClassSlug(facts, 'cleric') || hasSanctifyingDedication(character)
        ? getChampionSanctificationTrait(character) : null;
    if (sanctification) passing.push({ rule: { add: [sanctification] }, selections: {} });
    if (passing.length === 0) return;
    facts.ancestryTraits = resolveActorTraits(facts.ancestryTraits, passing);
}

/**
 * `RollOption` rules: a rule sets a roll option other predicates refer to. Toggleable ones become a situational toggle
 * (on while the option is in the effective toggles); plain ones are on when their own predicate passes. Rules with
 * `suboptions` are daily picks (featDailyPicks.ts) and options with `{...}` placeholders are not resolved here.
 * The predicate of a RollOption is checked without other RollOptions (one level, no recursion).
 */
/**
 * Toggleable options with `suboptions` that are ALSO a situational toggle: the pick (featDailyPicks.ts) says how much, the toggle says
 * whether it applies now (United Assault: the Strike is on when the player turns it on, the pick is the number of allies, 1-4).
 */
export const TOGGLE_WITH_PICK_OPTIONS: ReadonlySet<string> = new Set(['united-assault', 'draining-strike', 'death-from-above']);

/** A reaction's suboption describes the trigger, never its activation. Without a choice even
 * a fixed resistance (Dodging Roll) must be absent, rather than two conditional defenses. */
function reactionRules(rules: FoundryRuleElement[], picks: Record<string, string>): FoundryRuleElement[] {
    const option = rules.find(r => isToggleableOption(r) && Array.isArray(r.suboptions))?.option;
    if (typeof option !== 'string') return rules;
    return rules.flatMap(rule => {
        const ac = rule.key === 'FlatModifier' && [rule.selector].flat().includes('ac');
        if (rule.key !== 'Resistance' && !ac) return [rule];
        if (!picks[option]) return [];
        const predicate = Array.isArray(rule.predicate) ? rule.predicate : [];
        return [predicate.includes(option) ? rule : { ...rule, predicate: [option, ...predicate] }];
    });
}

function applyRollOptionRules(character: Character, facts: SheetFacts, rules: ActiveRule[]): void {
    const classRules = getAppliedClassFeatureRules(character, ['RollOption']);
    if (rules.length === 0 && classRules.length === 0) return;
    const base = { ...facts, collect: false, needed: new Set<string>() };
    // Class-feature toggles with `disabledIf` (Precision: on while hunting prey): the toggle only marks the
    // once-per-round use, which the per-roll modifier leaves to the player, so the option follows `disabledIf`.
    for (const { rule } of classRules) {
        const option = rule.option;
        if (typeof option !== 'string' || option.includes('{') || rule.disabledIf === undefined) continue;
        (facts.offOptionRules ??= new Map()).set(option, rule.disabledIf);
        if (evaluateSheetPredicate(rule.disabledIf, base) === 'fail') facts.rollOptions.add(option);
        else facts.offOptions.add(option);
    }
    // Item modes (Pharasmin Visor, Shawl of Seasons, Chimera's Claw): the pick stored on the inventory entry sets "<option>" to
    // the chosen value, so `option:value` predicates resolve; no pick = no mode.
    for (const { rule, source, selections } of rules) {
        const option = rule.option;
        if (source.kind !== 'item' || typeof option !== 'string' || option.includes('{') || !Array.isArray(rule.suboptions)) continue;
        const picked = selections[camelFlag(option)];
        if (typeof picked === 'string') facts.choiceOptions[option] = picked;
    }
    for (const { rule, source, selections } of [...rules, ...classRules]) {
        // An option that is the pick of the rule's own ChoiceSet (`{item|flags.system.rulesSelections.dynamo}`: Sterling Dynamo Dedication, whose pick is
        // the whole `feature:dynamo:<type>`) is that pick; an unmade choice stays unresolved (skipped below)
        const option = typeof rule.option === 'string' && rule.option.includes('{') && rule.toggleable === undefined && rule.suboptions === undefined && rule.disabledIf === undefined
            ? (() => { const picked = resolveSelectionRef(rule.option, selections); return typeof picked === 'string' && picked !== '' ? picked : rule.option; })()
            : rule.option;
        // Item toggle that exists only once a mode is picked (Shawl of Seasons: +1 Fortitude in the current season)
        if (source.kind === 'item' && typeof option === 'string' && rule.toggleable === true && Array.isArray(rule.disabledIf)
            && rule.disabledIf.length > 0 && rule.disabledIf.every(d => typeof (d as { not?: unknown })?.not === 'string' && (d as { not: string }).not in facts.choiceOptions)) {
            facts.toggleableOptions.add(option);
            continue;
        }
        if (typeof option !== 'string' || option.includes('{') || rule.disabledIf !== undefined) continue;
        if (Array.isArray(rule.suboptions) && !TOGGLE_WITH_PICK_OPTIONS.has(option)
            && !(source.kind === 'feat' && getFeatById(source.id)?.actionType === 'reaction')) continue;
        // `toggleable: 'totm'` (target of the moment: origin:type:hazard, target:...) is a fact about the target of the roll, which the sheet does
        // not know: never on by default. The atom stays a roll-context ('conditional') atom, so the modifiers that read it are optional per roll.
        if (isTotmRollOption(rule)) continue;
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, base) !== 'pass') continue;
        if (rule.toggleable === true) facts.toggleableOptions.add(option);
        else facts.rollOptions.add(option);
    }
}

function atomOutcome(atom: string, facts: SheetFacts): PredicateOutcome {
    const yes = (b: boolean): PredicateOutcome => (b ? 'pass' : 'fail');
    if (facts.rollOptions.has(atom)) {
        // Collect mode: keep listing the toggle that drives the option (Hunt Prey) so it can be switched off again
        const driver = facts.offOptionRules?.get(atom);
        if (facts.collect && driver !== undefined) evaluateSheetPredicate(driver, { ...facts, rollOptions: new Set() });
        return 'pass';
    }
    if (facts.offOptions.has(atom)) {
        // Collect mode: the option is off only until the toggles of its `disabledIf` are on (Precision <- Hunt Prey)
        const disabledIf = facts.offOptionRules?.get(atom);
        if (facts.collect && disabledIf !== undefined) {
            evaluateSheetPredicate(disabledIf, { ...facts, offOptions: new Set() });
            return 'conditional';
        }
        return 'fail';
    }
    if (facts.strike) {
        if (atom.startsWith('item:')) return yes(facts.strike.has(atom));
        if (facts.strikeActionsOff && STRIKE_ACTIONS.has(atom)) return 'fail';
    }
    if (CLOSED_PREFIXES.some(p => atom.startsWith(p))) return 'fail';
    // kinetic-gate:<element>: the sheet knows the gates the Kineticist picked (their own RollOption sets it); not picked = false
    if (KINETIC_GATE_ELEMENT_ATOM.test(atom)) return 'fail';
    if (facts.toggleableOptions.has(atom)) {
        if (facts.collect) facts.needed.add(atom);
        if (facts.collect && !facts.toggles.has(atom)) return 'conditional';
        return yes(facts.toggles.has(atom));
    }
    // implement:<name>:equipped (Thaumaturge): that implement is owned and held (the situational "holding an implement" toggle)
    const implementAtom = atom.match(/^implement:([a-z]+):equipped$/);
    if (implementAtom) {
        if (!(facts.implements ?? []).includes(implementAtom[1])) return 'fail';
        if (facts.collect) facts.needed.add('implement-held');
        if (facts.collect && !facts.toggles.has('implement-held')) return 'conditional';
        return yes(facts.toggles.has('implement-held'));
    }
    if (atom === 'self:low-light-vision:from-ancestry') return yes(facts.ancestryLowLight);
    // The tradition of one of the character's spellcasting entries / its primary deity (Robe of the Archmagi, Shadowpiercer): decided by the sheet, never conditional
    const traditionAtom = atom.match(/^self:caster:tradition:([a-z]+)$/);
    if (traditionAtom) return yes(facts.casterTraditions?.has(traditionAtom[1]) ?? false);
    const deityAtom = atom.match(/^deity:primary:([a-z0-9'-]+)$/);
    if (deityAtom) return yes(facts.deitySlug === deityAtom[1]);
    // Automaton Enhancement ("enhancement:magical-resistance"): on only when Lesser / Greater Augmentation picked it
    const enhancementAtom = atom.match(/^enhancement:([^:]+)$/);
    if (enhancementAtom) return yes(facts.enhancements?.has(enhancementAtom[1]) ?? false);
    // ChoiceSet roll options first: "<option>:<value>" (a heritage option like heritage:warden-human:hp
    // would otherwise be read as a heritage slug)
    const sep = atom.lastIndexOf(':');
    if (sep > 0) {
        const option = atom.slice(0, sep);
        if (option in facts.choiceOptions) return yes(facts.choiceOptions[option] === atom.slice(sep + 1));
    }
    if (CLOSED_CHOICE_PREFIXES.some(p => atom.startsWith(p))) return 'fail';
    let m: RegExpMatchArray | null;
    if ((m = atom.match(/^(?:self:)?heritage:(.+)$/))) return yes(facts.heritageSlug === m[1]);
    if ((m = atom.match(/^(?:self:)?ancestry:(.+)$/))) return yes(facts.ancestrySlug === m[1]);
    if ((m = atom.match(/^background:([^:]+)$/))) return yes(facts.backgroundSlug === m[1]);
    if ((m = atom.match(/^feat:(.+)$/))) return yes(facts.featSlugs.has(m[1]));
    if ((m = atom.match(/^self:trait:(.+)$/))) return yes(facts.ancestryTraits.has(m[1]));
    // Persistent damage of a KIND (`self:condition:persistent-damage:fire`: Scalding Spit): the sheet's conditions carry no damage type, so this one is a
    // confirmation by hand (the toggle of the same name), never read from `character.conditions`
    if (/^self:condition:persistent-damage:[a-z-]+$/.test(atom)) {
        if (facts.collect) facts.needed.add(atom);
        if (facts.collect && !facts.toggles.has(atom)) return 'conditional';
        return yes(facts.toggles.has(atom));
    }
    // A condition with EXACTLY value N (`self:condition:doomed:2`: Lifeblood's Call; Foundry roll option `self:condition:<slug>:<value>`): decided by the value of the
    // condition on the sheet (Cursebound: the value in force)
    if ((m = atom.match(/^self:condition:([a-z-]+):(\d+)$/))) {
        const current = m[1] === 'cursebound' ? (facts.cursebound ?? 0) : (facts.conditionValues?.[m[1]] ?? 0);
        const reached = current === Number(m[2]);
        if (facts.collect) facts.needed.add(atom);
        if (facts.collect && !reached) return 'conditional';
        return yes(reached);
    }
    if ((m = atom.match(/^self:condition:([a-z-]+)$/))) {
        if (facts.collect) facts.needed.add(atom);
        if (facts.collect && !facts.conditions.has(m[1])) return 'conditional';
        return yes(facts.conditions.has(m[1]));
    }
    if ((m = atom.match(/^class:(.+)$/))) return yes(hasClassSlug(facts, m[1]));
    // «At least» rank N: the rules written by hand count on it (`not skill:x:rank:1` = untrained). The roll option of Foundry is the
    // exact rank, which the two-rank menus need (`exactSkillRank`)
    if ((m = atom.match(/^skill:([^:]+):rank:(\d)$/))) {
        const current = facts.skillRanks[m[1]] ?? 0;
        return yes(facts.exactSkillRank ? current === Number(m[2]) : current >= Number(m[2]));
    }
    // The Barbarian's instinct is a pick the sheet holds: `feature:animal-instinct` is true for that instinct and FALSE for the others (the ones of the other instincts stay inactive,
    // e.g. the jaws of the Berserker's Cloak for a Barbarian who is not an animal one); with no pick made the atom stays undecided
    // Bestial Rage (the animal instinct's ability): the sheet knows whether it has it (Berserker's Cloak: fixKnownRuleTypos in errataSystem.ts)
    if (atom === 'feature:bestial-rage') return yes(!!facts.bestialRage);
    if (facts.rageInstinct && (m = atom.match(/^feature:([a-z]+)-instinct$/))) return yes(facts.rageInstinct === m[1]);
    const kind = classifyAtom(atom);
    if (kind === 'gear') return yes(facts.toggles.has(atom));
    if (kind === 'toggle') {
        if (facts.collect) facts.needed.add(atom);
        if (facts.collect && !facts.toggles.has(atom)) return 'conditional';
        return yes(facts.toggles.has(atom));
    }
    // A feat's box still empty: the rule waits for the pick, it is no condition to confirm at the table
    if (awaitsFeatChoice(atom, facts)) return 'fail';
    // Target/roll context (action:, target:, traits), other unmade choices
    return 'conditional';
}

function numericOperand(v: unknown, facts: SheetFacts): number | undefined {
    if (typeof v === 'number') return v;
    if (v === 'self:level') return facts.level;
    if (v === 'self:condition:cursebound') return facts.cursebound;
    if (v === 'hp-percent') return facts.hpPercent;
    // Ability modifier of the sheet (`gte attribute:str:mod 5`: Intimidating Prowess)
    const ability = typeof v === 'string' ? v.match(/^attribute:(str|dex|con|int|wis|cha):mod$/) : null;
    if (ability) return facts.abilityMods?.[ability[1]];
    // Value of a condition on the sheet (`gte self:condition:drained 2`: the Blood Magic of the Bloodrager); 0 without it
    const condition = typeof v === 'string' ? v.match(/^self:condition:([a-z-]+)$/) : null;
    if (condition) return facts.conditionValues?.[condition[1]] ?? 0;
    // Free hands (Dueling Parry: `gte hands-free 1`): from the weapons and the shield held, minus one for the "object in hand" toggle (handsFree.ts,
    // situationalToggles.getDerivedToggles). `but-really` also counts the Free-Hand weapons as held (Laughing Shadow)
    if (v === 'hands-free') return handsFreeFromToggles(facts.toggles);
    if (v === 'hands-free:but-really') return handsFreeFromToggles(facts.toggles, true);
    // `skill:crafting:rank` -> proficiency rank (0 untrained .. 4 legendary)
    const rank = typeof v === 'string' ? v.match(/^skill:([^:]+):rank$/) : null;
    if (rank) return facts.skillRanks[rank[1]] ?? 0;
    // Proficiency rank of the weapon of the Strike (Masterful Hunter: master with the weapon)
    if (v === 'item:proficiency:rank') return facts.strikeRank;
    return undefined;
}

/**
 * Evaluate a Foundry predicate against what the sheet knows. An array means all
 * entries must hold; `or`/`and`/`not`/`nor` and numeric `gte`/`gt`/`lte`/`lt` on
 * `self:level` are supported. Anything else is 'conditional'.
 */
export function evaluateSheetPredicate(predicate: unknown, facts: SheetFacts): PredicateOutcome {
    if (predicate === undefined || predicate === null) return 'pass';
    const all = (list: unknown[]): PredicateOutcome => {
        let out: PredicateOutcome = 'pass';
        for (const p of list) {
            const r = evaluateSheetPredicate(p, facts);
            if (r === 'fail') return 'fail';
            if (r === 'conditional') out = 'conditional';
        }
        return out;
    };
    const any = (list: unknown[]): PredicateOutcome => {
        let out: PredicateOutcome = 'fail';
        for (const p of list) {
            const r = evaluateSheetPredicate(p, facts);
            if (r === 'pass') return 'pass';
            if (r === 'conditional') out = 'conditional';
        }
        return out;
    };
    const negate = (r: PredicateOutcome): PredicateOutcome => (r === 'pass' ? 'fail' : r === 'fail' ? 'pass' : 'conditional');
    const asList = (v: unknown): unknown[] => (Array.isArray(v) ? v : [v]);

    if (Array.isArray(predicate)) return all(predicate);
    if (typeof predicate === 'string') return atomOutcome(predicate, facts);
    if (typeof predicate !== 'object') return 'conditional';

    const p = predicate as Record<string, unknown>;
    if ('or' in p) return any(asList(p.or));
    if ('and' in p) return all(asList(p.and));
    // A negation of a choice not made yet does not hold either («not acid» before choosing the type): the rule waits for the pick
    if (('not' in p || 'nor' in p) && namesAwaitedChoice(p.not ?? p.nor, facts)) return 'fail';
    if ('not' in p) return negate(Array.isArray(p.not) ? any(p.not) : evaluateSheetPredicate(p.not, facts));
    if ('nor' in p) return negate(any(asList(p.nor)));
    for (const op of ['gte', 'gt', 'lte', 'lt'] as const) {
        if (!(op in p) || !Array.isArray(p[op])) continue;
        const [a, b] = p[op] as unknown[];
        const x = numericOperand(a, facts);
        const y = numericOperand(b, facts);
        if (x === undefined || y === undefined) return 'conditional';
        const ok = op === 'gte' ? x >= y : op === 'gt' ? x > y : op === 'lte' ? x <= y : x < y;
        return ok ? 'pass' : 'fail';
    }
    return 'conditional';
}

// ---------------------------------------------------------------------------
// Values
// ---------------------------------------------------------------------------

// `SELECTION_REF`, `resolveSelectionRef`, `evaluateRuleNumber` and `isItemActive` live in ruleValues.ts (leaf module, see there);
// re-exported at the top of this file so existing imports from './activeRules' keep working.

/**
 * Numeric actor flags set by active `ActiveEffectLike flags.system.*` rules, for formulas like
 * `@actor.flags.system.stoneBrawlerArchetype.featCount` (each archetype feat adds 1). Returned as
 * `{ system: { stoneBrawlerArchetype: { featCount: 3 } } }`; add sums, upgrade keeps the max, override sets.
 */
export function buildRuleFlags(
    character: Character,
    rules: ActiveRule[] = getActiveRules(character, ['ActiveEffectLike']),
    /** When given, predicated rules count when their predicate passes (Precise Strike: `class:swashbuckler`) */
    facts?: SheetFacts,
): Record<string, unknown> {
    const flags: Record<string, unknown> = {};
    for (const { rule, selections } of rules) {
        if (rule.key !== 'ActiveEffectLike' || typeof rule.path !== 'string' || !rule.path.startsWith('flags.system.')) continue;
        if (rule.predicate !== undefined && (!facts || evaluateSheetPredicate(rule.predicate, facts) !== 'pass')) continue;
        const value = typeof rule.value === 'number' || typeof rule.value === 'string' ? evaluateRuleNumber(rule.value, character, selections) : undefined;
        if (value === undefined) continue;
        const keys = rule.path.slice('flags.'.length).split('.');
        let node = flags;
        for (const k of keys.slice(0, -1)) {
            if (!node[k] || typeof node[k] !== 'object') node[k] = {};
            node = node[k] as Record<string, unknown>;
        }
        const last = keys[keys.length - 1];
        const cur = typeof node[last] === 'number' ? (node[last] as number) : undefined;
        if (rule.mode === 'add') node[last] = (cur ?? 0) + value;
        else if (rule.mode === 'upgrade') node[last] = Math.max(cur ?? value, value);
        else if (rule.mode === 'override') node[last] = value;
    }
    return flags;
}
