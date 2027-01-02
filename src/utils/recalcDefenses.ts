/**
 * Recalculation steps: HP, class DC, spellcasting proficiency, saves, perception, armor and weapon proficiencies.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { battleActive, synchronizedMedium } from './animistEffects';
import { canSavePreparedCharacter, isCustomId } from './customPack';
import { missingCustomGear } from './customGear';
import { getCustomMaxHpBonus } from './customEffects';
import { getRagingResistanceEntries } from './barbarianRagingResistance';
import { getEquippedArmorEntry } from './equippedDefense';
import { getWornArmorRunes } from './armorSuppressionCore';
import { ARMOR_RUNE_EFFECTS, ENERGY_RUNES, RUNE_ENERGY_TYPES } from '../data/armorRuneEffects';
import { getToxicologistPoisonResistance } from './alchemistResearchField';
import { getMutantPhysiqueResistance } from './alchemistMutagens';
import { fieldVialResistance } from './mutagenRules';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { Character, Resistance, Immunity, Weakness, FastHealingEntry, RegenerationEntry, DefenseEntrySource } from '../types';
import { ancestries, classes } from '../data';
import { getArmor, getHeritageById, getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { energyWardResistance } from './energyWard';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { ancestryTranslations, ancestryFeatureTranslations, heritageTranslations } from '../data/translations';
import { resolveHeritageWeaponRanks, rankToProficiency, maxProficiency, type FoundryRule } from './ancestryBackgroundEffects';
import { getActiveRules, getAppliedClassFeatureRules, buildSheetFacts, buildRuleFlags, evaluateSheetPredicate, evaluateRuleNumber, resolveSelectionRef, type ActiveRule, type SheetFacts } from './activeRules';
import { applyPsychicMindKeyAbility } from './characterChoices';
import { getArmorProficiencyAtLevel, getSavingThrowAtLevel, getPerceptionAtLevel, getHitPointsPerLevel, proficiencyLevelToName, getSpellcastingProficiencyAtLevel, getMonkPathToPerfectionRank, DEFAULT_MONK_PATH_TO_PERFECTION } from '../data/classProgressions';
import { buildClassWeaponProficiencies, getCharacterClassDCRank, normalizeKeyAbilityOptions, resolveClassKeyAbility } from './classProficiency';
import { getDrainedMaxHpReduction, withDerivedConditions } from './conditionModifiers';
import { settleHitPoints } from './drainedHitPoints';
import { withValidFeats } from './ignoredFeats';
import { getArmorSpecializationResistances } from './armorSpecialization';
import { isArmorSuppressedByForm } from './acSuppression';
import { getExemplarImmanenceResistances } from './exemplarImmanence';
import { getGunslingerWay } from './gunslingerWay';
import { getClassIdByName } from '../data/classMetadata';
import { effectNameIt, getEffectByName } from '../data/effectLibrary';
import { getCharacterWarriorOfLegendType, getWarriorOfLegendType } from './fighterWarriorOfLegend';
import { getDragonDiscipleResistanceType } from './dragonDisciple';
import { hasQiSpells, hasWardenSpells } from './archetypeSpellFeats';
import { applyWornArmorAlterations } from './armorAlterations';
import { getArmorRuleProficiency, highestProficiency } from './armorItemProficiency';
import { getActiveSecondaryClassId } from './secondaryClassView';
import { hasStealDeathRider, stealDeathFastHealing } from './companionStage';
import { getAbilityModifier } from './abilityModifier';

/**
 * Ranks a heritage upgrades on a save or on an armor category (Warden Human: «You become an expert in Fortitude saving throws» / «trained in
 * medium armor»), each only when its predicate holds on the sheet (here the pick of the heritage's ChoiceSet). `rank` is Foundry's 1-4.
 */
function heritageDefenseRanks(character: Character, path: RegExp): Array<{ key: string; rank: number }> {
    const rules = (character.heritageId ? getHeritageById(character.heritageId)?.rules : undefined) as FoundryRule[] | undefined;
    const out: Array<{ key: string; rank: number }> = [];
    let facts: SheetFacts | undefined;
    for (const rule of rules ?? []) {
        if (rule.key !== 'ActiveEffectLike' || rule.mode !== 'upgrade' || typeof rule.path !== 'string' || typeof rule.value !== 'number') continue;
        const key = rule.path.match(path)?.[1];
        if (key && evaluateSheetPredicate(rule.predicate, (facts ??= buildSheetFacts(character))) === 'pass') out.push({ key, rank: rule.value });
    }
    return out;
}

/** Default ActiveEffectLike priorities by mode (Foundry pf2e): lower runs first */
const AE_MODE_PRIORITY: Record<string, number> = { multiply: 10, add: 20, subtract: 20, remove: 20, downgrade: 30, upgrade: 40, override: 50 };

/**
 * Ancestry Hit Points: the ancestry value, then every `ActiveEffectLike system.attributes.ancestryhp` rule of the
 * ancestry (Awakened Animal: by the size choice), heritage (Unbreakable Goblin: 10) and active feats
 * (Unbreakable-er Goblin: upgrade to 20, priority 51 so it runs after the heritage override), in priority order.
 */
export function resolveAncestryHitPoints(character: Character, rules: ActiveRule[] = getActiveRules(character, ['ActiveEffectLike'])): number {
    const ancestryData = ancestries.find((a) => a.id === character.ancestryId);
    let hp = ancestryData?.hitPoints || 0;
    const facts = buildSheetFacts(character);
    const changes = rules
        .filter(({ rule }) => rule.key === 'ActiveEffectLike' && rule.path === 'system.attributes.ancestryhp')
        .map((r, order) => ({ ...r, order, priority: typeof r.rule.priority === 'number' ? r.rule.priority : AE_MODE_PRIORITY[String(r.rule.mode)] ?? 50 }))
        .sort((a, b) => a.priority - b.priority || a.order - b.order);
    for (const { rule, selections } of changes) {
        if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const value = evaluateRuleNumber(rule.value, character, selections);
        if (value === undefined) continue;
        if (rule.mode === 'override') hp = value;
        else if (rule.mode === 'upgrade') hp = Math.max(hp, value);
        else if (rule.mode === 'downgrade') hp = Math.min(hp, value);
        else if (rule.mode === 'add') hp += value;
    }
    return hp;
}

/**
 * `FlatModifier hp` rules of the active sources, as the sheet would have them with Drained at a value (0: without it). Untyped ones add up,
 * typed ones (item, status...) keep the highest per type. Fighter/Barbarian Resiliency read archetype feat counters from actor flags;
 * Ghostly Resistance is negative; Sanguine Tenacity / Svetocher hold only while Drained, so they are no part of the maximum without it.
 */
function hitPointRules(character: Character, rules: ActiveRule[]): (drained: number) => number {
    const hpRules = rules.filter(({ rule }) => rule.key === 'FlatModifier' && rule.selector === 'hp');
    const facts = buildSheetFacts(character);
    const flags = buildRuleFlags(character, rules);
    return drained => {
        const conditions = new Set(facts.conditions);
        if (drained > 0) conditions.add('drained');
        else conditions.delete('drained');
        const asDrained: SheetFacts = { ...facts, conditions, conditionValues: { ...facts.conditionValues, drained } };
        let untyped = 0;
        const typedBonus: Record<string, number> = {};
        const typedPenalty: Record<string, number> = {};
        for (const { rule, selections } of hpRules) {
            if (evaluateSheetPredicate(rule.predicate, asDrained) !== 'pass') continue;
            const hpBonus = evaluateRuleNumber(rule.value, character, selections, { flags });
            if (!hpBonus) continue;
            const type = typeof rule.type === 'string' && rule.type !== 'untyped' ? rule.type : undefined;
            if (!type) untyped += hpBonus;
            else if (hpBonus > 0) typedBonus[type] = Math.max(typedBonus[type] ?? 0, hpBonus);
            else typedPenalty[type] = Math.min(typedPenalty[type] ?? 0, hpBonus);
        }
        return [...Object.values(typedBonus), ...Object.values(typedPenalty)].reduce((a, b) => a + b, untyped);
    };
}

/** HP that Drained takes at a value: level x value, less what the rules that hold only while Drained give back (never a gain) */
const hitPointsLostToDrained = (value: number, level: number, hpRules: (drained: number) => number) =>
    (value > 0 ? Math.max(0, Math.max(1, level) * value - hpRules(value) + hpRules(0)) : 0);

/**
 * Maximum HP before Drained: the sheet's max plus what Drained cuts, counting the Drained an item or a feat imposes (derived conditions, lotto F3), not only the stored one.
 * The «base max HP» field of the mobile sheet shows and edits this number: the override is the max before Drained, which recalculateHP then reduces once.
 */
export function getMaxHpBeforeDrained(character: Character): number {
    const drained = getDrainedMaxHpReduction(withDerivedConditions(character, character.conditions || []), character.level) / Math.max(1, character.level);
    if (!drained) return character.hitPoints.max;
    return character.hitPoints.max + hitPointsLostToDrained(drained, character.level, hitPointRules(character, getActiveRules(character, ['ActiveEffectLike', 'FlatModifier'])));
}

/**
 * A sheet saved when a manual maximum ignored the feats that lower what Drained takes (Sanguine Tenacity, Svetocher): only the saved maximum
 * is put right, the current HP stay as they are. Only when a stored sheet is opened, before any recalculation: there the level is the one it was
 * saved at. After a change of level the right maximum of the old level can equal the wrong one of the new level (Drained 2, 12 → 6).
 */
export function fixStoredManualMaxHp(character: Character): Character {
    const { maxOverride, drainedValue: paid = 0, max } = character.hitPoints;
    if (!paid || typeof maxOverride !== 'number' || !Number.isFinite(maxOverride)) return character;
    const baseMax = Math.max(1, Math.trunc(maxOverride));
    const valid = withValidFeats(character); // the feats the recalculation counts
    const lost = hitPointsLostToDrained(paid, character.level, hitPointRules(valid, getActiveRules(valid, ['ActiveEffectLike', 'FlatModifier'])));
    const full = Math.max(1, character.level) * paid;
    if (full === lost || max !== Math.max(1, baseMax - full)) return character;
    return { ...character, hitPoints: { ...character.hitPoints, max: Math.max(1, baseMax - lost) } };
}

/**
 * Recalculate HP: ancestry HP (once) + (class HP + CON mod) x level, plus `FlatModifier hp` rules of every
 * active source (Toughness, Stonebound Dedication, Belt of Good Health, Warden Human's HP choice).
 * The caller settles temporary HP with the full plan. Rank calculations must not import resource planning.
 */
export function recalculateHP(character: Character, settleTemporary: (updated: Character) => Character): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);
    const override = character.hitPoints?.maxOverride;
    if (!classData && !isCustomId(character.classId) && !(typeof override === 'number' && Number.isFinite(override))) return updated;

    // Calculate CON modifier
    const conMod = getAbilityModifier(updated.abilityScores.con);

    const rules = getActiveRules(character, ['ActiveEffectLike', 'FlatModifier']);
    const ancestryHP = resolveAncestryHitPoints(character, rules);

    // Calculate base HP per level from class progression data. Dual Class (GMG p. 192): «Use only the higher Hit Points per level
    // from the two classes» (only while the variant is on)
    const secondClassId = getActiveSecondaryClassId(character);
    const hpPerLevel = Math.max(classData ? getHitPointsPerLevel(classData.id) : 0, secondClassId ? getHitPointsPerLevel(secondClassId) : 0);

    // Total HP = Ancestry HP (once) + (Class HP + CON mod) × Level
    let maxHP = ancestryHP + (hpPerLevel + conMod) * character.level;

    const hpRules = hitPointRules(character, rules);
    maxHP += hpRules(0);

    maxHP += getCustomMaxHpBonus(character); // Custom Pack: max HP bonus effects

    // Drained: maximum and current HP drop by level x drained value (settleHitPoints), less what a feat gives back
    const reduction = getDrainedMaxHpReduction(withDerivedConditions(character, character.conditions || []), character.level);
    const drained = reduction / Math.max(1, character.level);
    const lostAt = (value: number) => hitPointsLostToDrained(value, character.level, hpRules);
    const prevHP = updated.hitPoints;
    const calculatedMax = maxHP;
    if (typeof override === 'number' && Number.isFinite(override)) maxHP = Math.max(1, Math.trunc(override));
    // Only the matching incomplete sheet uses this view. A restored definition
    // (even one with a changed bonus) must start from the full pool instead.
    const view = prevHP?.dormantView;
    const pool = view && view.fullCurrent === prevHP.current && view.fullMax === prevHP.max
        && view.max === Math.max(1, maxHP - lostAt(drained)) && !canSavePreparedCharacter(character) ? view : prevHP;
    updated.hitPoints = {
        ...prevHP,
        ...settleHitPoints(pool, { baseMax: maxHP, level: character.level, drained, lostAt }),
        temporary: prevHP?.temporary || 0,
    };
    if (view) delete updated.hitPoints.dormantView;
    if (Number.isFinite(override)) updated.hitPoints.calculatedMax = calculatedMax;
    else delete updated.hitPoints.calculatedMax;

    return settleTemporary(updated);
}

// ---------------------------------------------------------------------------
// Resistances, weaknesses, immunities, fast healing
// ---------------------------------------------------------------------------

/** Readable text of a Foundry i18n label key ("PF2E.IWR.Custom.InhaledPoisons" -> "inhaled poisons"). */
function customLabelText(label: unknown): string | undefined {
    // `{item|name}` (Warrior of Legend, Scholarly Defense) names the source item, it is no text: the rule `definition` describes the target
    if (typeof label !== 'string' || !label || label.includes('{')) return undefined;
    const last = label.split('.').pop() || '';
    const text = last.replace(/Label$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2').toLowerCase().trim();
    return text || undefined;
}

/** Damage/effect types of a rule: string or array, `{item|…rulesSelections…}` resolved. Unresolvable ones are dropped. */
export function ruleTypes(type: unknown, selections: Record<string, unknown>, label?: unknown, actorFlags: Record<string, string> = {}, definition?: unknown): string[] {
    const list = Array.isArray(type) ? type : [type];
    const out: string[] = [];
    for (const t of list) {
        let v = resolveSelectionRef(t, selections);
        // `{actor|flags.system.x.y}`: string flag set by an active `ActiveEffectLike flags.system.x.y` rule (Scales of the Dragon: energyType)
        if (typeof v === 'string') {
            const m = ACTOR_FLAG_REF.exec(v);
            if (m) v = actorFlags[m[1]];
        }
        // 'custom' types only carry a Foundry label (PF2E.IWR.Custom.InhaledPoisons -> "inhaled poisons"): shown as text
        if (v === 'custom') {
            const text = customLabelText(label) ?? definitionText(definition, actorFlags);
            if (text) out.push(text);
            continue;
        }
        if (typeof v !== 'string' || !v || v.includes('{')) continue;
        out.push(v.toLowerCase());
    }
    return out;
}

const ACTOR_FLAG_REF = /^\{actor\|flags\.([\w.-]+)\}$/;

/** Flags whose value names the trait of the effects resisted, not a damage type (Perfect Resistance: fire/water/air/earth) */
const TRAIT_FLAGS = new Set(['system.houseOfPerfection.element']);

/** Readable text of a custom resistance `definition` predicate ("spirit/void damage from haunt/spirit/undead") */
export function definitionText(definition: unknown, actorFlags: Record<string, string> = {}): string | undefined {
    const types = new Set<string>();
    const origins = new Set<string>();
    const excluded = new Set<string>();
    let weapon = false;
    const walk = (node: unknown, negated = false): void => {
        if (typeof node === 'string') {
            const flagged = /^damage:type:\{actor\|flags\.([\w.-]+)\}$/.exec(node);
            const dmg = /^damage:type:([\w-]+)$/.exec(node);
            const cat = /^damage:category:([\w-]+)$/.exec(node);
            const org = /^origin:trait:([\w-]+)$/.exec(node);
            if (flagged) {
                const v = actorFlags[flagged[1]];
                if (v && negated) excluded.add(v.toLowerCase());
            } else if (dmg) (negated ? excluded : types).add(dmg[1]);
            else if (cat && !negated) types.add(cat[1]);
            if (org && !negated) origins.add(org[1]);
            if (node === 'item:type:weapon' || node === 'item:type:melee') weapon = true;
        } else if (Array.isArray(node)) node.forEach(n => walk(n, negated));
        else if (node && typeof node === 'object') {
            for (const [k, v] of Object.entries(node)) walk(v, k === 'not' ? !negated : negated);
        }
    };
    walk(definition);
    // "every weapon attack that is not of the cursed type" (Only My Doom May Claim Me)
    if (weapon && excluded.size > 0 && types.size === 0 && origins.size === 0) return `weapon damage other than ${[...excluded].join('/')}`;
    if (types.size === 0 && origins.size === 0) return undefined;
    const dmg = types.size ? `${[...types].join('/')} damage` : 'damage';
    return origins.size ? `${dmg} from ${[...origins].join('/')}` : dmg;
}

/** String actor flags (`ActiveEffectLike override flags.system.*` whose value is a choice), keyed without the `flags.` prefix */
function buildStringActorFlags(rules: Array<{ rule: Record<string, unknown>; selections: Record<string, unknown> }>, facts: SheetFacts): Record<string, string> {
    const out: Record<string, string> = {};
    for (const { rule, selections } of rules) {
        if (rule.key !== 'ActiveEffectLike' || typeof rule.path !== 'string' || !rule.path.startsWith('flags.system.')) continue;
        if (rule.mode !== 'override' && rule.mode !== 'upgrade') continue;
        if (rule.predicate !== undefined && evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        const v = resolveSelectionRef(rule.value, selections);
        if (typeof v === 'string' && v && !v.includes('{')) out[rule.path.slice('flags.'.length)] = v;
    }
    return out;
}

function ruleExceptions(exceptions: unknown): string[] | undefined {
    if (!Array.isArray(exceptions)) return undefined;
    const out = exceptions.filter((e): e is string => typeof e === 'string');
    return out.length > 0 ? out : undefined;
}

function defenseSource(kind: DefenseEntrySource['kind'], name: string, nameIt?: string): DefenseEntrySource {
    // The bulk dictionaries may be absent on an English start. Resolve those names only at display time.
    const it = nameIt
        ?? (kind === 'ancestry' ? (ancestryTranslations[name]?.nameIt ?? ancestryFeatureTranslations[name]?.nameIt)
            : kind === 'heritage' ? heritageTranslations[name]?.nameIt
                : kind === 'effect' ? (() => { const def = getEffectByName(name); return def ? effectNameIt(def) : undefined; })() : undefined);
    return it ? { kind, name, nameIt: it } : { kind, name };
}

/** Same type: only the highest applies. Situational entries are kept only when they beat the always-on one. */
function highestPerType<T extends { type: string; value: number; conditional?: boolean; doubleVs?: string[] }>(entries: T[]): T[] {
    const best = new Map<string, T>();
    for (const e of entries) {
        if (e.conditional) continue;
        const cur = best.get(e.type);
        if (!cur || e.value > cur.value) best.set(e.type, e);
    }
    // «The highest applies» to each damage: a lower resistance that doubles above the highest one is the one that counts against that damage, so it stays
    const doubled: T[] = [];
    for (const e of entries) {
        const top = best.get(e.type);
        if (e.conditional || !e.doubleVs || !top || e === top) continue;
        const topAgainstIt = e.doubleVs.every(kind => top.doubleVs?.includes(kind)) ? top.value * 2 : top.value;
        if (e.value * 2 > topAgainstIt && !doubled.some(d => d.type === e.type && d.value >= e.value)) doubled.push(e);
    }
    const situational = new Map<string, T>();
    for (const e of entries) {
        if (!e.conditional || e.value <= (best.get(e.type)?.value ?? 0)) continue;
        const key = `${e.type}|${e.value}`;
        if (!situational.has(key)) situational.set(key, e);
    }
    return [...best.values(), ...doubled, ...situational.values()];
}

/** Does a predicate name an `armor:group:*`, `armor:slug:*` or `armor:trait:*` atom anywhere (nested `or`/`and`/`not` included)? */
function predicateReadsArmorSpecifics(predicate: unknown): boolean {
    if (typeof predicate === 'string') return /^armor:(?:group|slug|trait):/.test(predicate);
    if (Array.isArray(predicate)) return predicate.some(predicateReadsArmorSpecifics);
    if (predicate && typeof predicate === 'object') return Object.values(predicate as Record<string, unknown>).some(predicateReadsArmorSpecifics);
    return false;
}

/**
 * Resistances, weaknesses, immunities and fast healing from rule elements: ancestry, heritage, background
 * (ChoiceSet in `backgroundChoices`), active feats, worn/invested items, plus the resistance property runes of the
 * equipped armor. Values are formulas (`max(1,floor(@actor.level/2))`). Predicates that fail drop the rule; ones the
 * sheet can't decide (rage, stance, form) give `conditional` entries. Rebuilt from scratch: manual entries
 * (DefensePanel, origin 'manual' or no origin) are kept as they are.
 */
export function recalculateResistances(character: Character): Character {
    const facts = buildSheetFacts(character);
    const resistances: Resistance[] = [];
    const weaknesses: Weakness[] = [];
    if (synchronizedMedium(character)) {
        const source = defenseSource('feat', 'Invocation of Synchronization', 'Invocazione di Sincronizzazione');
        resistances.push({ id: 'derived:medium:physical', type: 'physical', value: Math.floor(character.level / 2), origin: 'derived', source });
        weaknesses.push({ id: 'derived:medium:spirit', type: 'spirit', value: character.level, origin: 'derived', source });
    }
    const immunities: Immunity[] = [];
    const fastHealing: FastHealingEntry[] = [];
    const regeneration: RegenerationEntry[] = [];
    const flags = buildRuleFlags(character); // archetype feat counters (Stoney Skin, Fortified Flesh)
    const armorFormOn = isArmorSuppressedByForm(character);

    const defenseKeys = ['Resistance', 'Weakness', 'Immunity', 'FastHealing'];
    const actorFlags = buildStringActorFlags(getActiveRules(character, ['ActiveEffectLike']) as never, facts);
    // Warrior of Legend: the cursed weakness type lives on the character (class feature choice), not in a rule element
    const cursedType = getCharacterWarriorOfLegendType(character);
    if (cursedType) actorFlags['system.warriorOfLegendCursedWeakness'] = cursedType;
    // Dragon Disciple: damage type of the chosen dragon (Claws of the Dragon resistance)
    const dragonType = getDragonDiscipleResistanceType(character);
    if (dragonType) actorFlags['system.dragonBloodline.damageType'] = dragonType;
    // Class features applied by the rule pipeline (kineticist gates in the kinetic aura, inventor armor modifications)
    for (const { rule, source, selections } of [...getActiveRules(character, defenseKeys), ...getAppliedClassFeatureRules(character, defenseKeys)]) {
        const outcome = evaluateSheetPredicate(rule.predicate, facts);
        if (outcome === 'fail') continue;
        // Vapor Form / Body of Air: a Resistance that reads the armor's group, slug or trait is an armor specialization (Armor
        // Specialist, Unshaken in Iron, Hellknight Preferment): lost with the armor's effects. `armor:category` ones (Guardian's
        // Armor) and the feats' other "while wearing" bonuses stay.
        if (rule.key === 'Resistance' && armorFormOn && predicateReadsArmorSpecifics(rule.predicate)) continue;
        const base = {
            origin: 'derived' as const,
            source: defenseSource(source.kind === 'classFeature' ? 'feat' : source.kind, source.name, source.kind === 'classFeature' ? getClassFeatureNameIt(source.name) : undefined),
            ...(outcome === 'conditional' ? { conditional: true } : {}),
        };
        const idPrefix = `derived:${source.kind}:${source.id}:${rule.key}`;

        if (rule.key === 'FastHealing') {
            const value = evaluateRuleNumber(rule.value, character, selections, { flags });
            if (!value || value <= 0) continue;
            if (rule.type === 'regeneration') {
                const deactivatedBy = ruleExceptions(rule.deactivatedBy);
                regeneration.push({ id: `${idPrefix}:${regeneration.length}`, value, ...(deactivatedBy ? { deactivatedBy } : {}), ...base });
            } else {
                fastHealing.push({ id: `${idPrefix}:${fastHealing.length}`, value, ...base });
            }
            continue;
        }
        if (rule.key === 'Immunity') {
            for (const type of ruleTypes(rule.type, selections, rule.label)) immunities.push({ id: `${idPrefix}:${type}`, type, ...base });
            continue;
        }
        const value = evaluateRuleNumber(rule.value, character, selections, { flags });
        if (!value || value <= 0) continue;
        const exceptions = ruleExceptions(rule.exceptions);
        // Resistance only: what it is doubled against (the same shape as `exceptions`: a list of damage kinds)
        const doubleVs = rule.key === 'Resistance' ? ruleExceptions(rule.doubleVs) : undefined;
        const flagRef = typeof rule.type === 'string' ? ACTOR_FLAG_REF.exec(rule.type)?.[1] : undefined;
        const traitFlag = !!flagRef && TRAIT_FLAGS.has(flagRef);
        const types = traitFlag
            ? ruleTypes(rule.type, selections, rule.label, actorFlags).map(el => `damage from ${el} effects`)
            : ruleTypes(rule.type, selections, rule.label, actorFlags, rule.definition);
        for (const type of types) {
            // A custom resistance (vs. inhaled poisons, vs. Harm spells) only applies to that source: never always-on
            const custom = rule.type === 'custom' || traitFlag;
            const entry = { id: `${idPrefix}:${type}`, type, value, ...(exceptions ? { exceptions } : {}), ...(doubleVs ? { doubleVs } : {}), ...base, ...(custom ? { conditional: true } : {}) };
            (rule.key === 'Weakness' ? weaknesses : resistances).push(entry);
        }
    }

    const wardFeat = getEffectiveFeats(character).find(f => f.choiceMap?.wardEnergy && getFeatById(f.featId)?.id === 'energy-ward');
    const ward = wardFeat && energyWardResistance(wardFeat);
    if (ward) resistances.push({ ...ward, id: 'derived:feat:energy-ward', origin: 'derived', source: defenseSource('feat', 'Energy Ward') });

    // Steal Death while it runs: one more source of fast healing for the rider; like the others, only the highest applies
    const stolen = hasStealDeathRider(character) ? stealDeathFastHealing(character) : 0;
    if (stolen) fastHealing.push({ id: 'derived:feat:steal-death', value: stolen, origin: 'derived', source: defenseSource('feat', 'Steal Death') });

    // Armor specialization of Armor Expertise (resistance by armor group, from the equipped armor)
    for (const r of getArmorSpecializationResistances(character)) {
        resistances.push({ id: `derived:classFeature:armor-specialization:${r.type}`, type: r.type, value: r.value, origin: 'derived', source: defenseSource('feat', 'Armor Expertise', getClassFeatureNameIt('Armor Expertise')) });
    }

    // Exemplar: resistenze dell'immanenza dell'ikon con la scintilla (mezzo livello)
    for (const r of getExemplarImmanenceResistances(character)) {
        resistances.push({ id: r.id, type: r.type, value: r.value, ...(r.exceptions ? { exceptions: r.exceptions } : {}), origin: 'derived', source: defenseSource('feat', `${r.sourceName} (immanence)`, r.sourceNameIt ? `${r.sourceNameIt} (immanenza)` : undefined) });
    }

    // Barbarian Raging Resistance (3 + Con while raging, by instinct): hand-built, the Foundry class feature has no rules
    const ragingResistance = getRagingResistanceEntries(character);
    resistances.push(...ragingResistance.resistances);
    weaknesses.push(...ragingResistance.weaknesses);

    // Toxicologist Field Discovery (level 5): poison resistance equal to half the level
    const toxicologistResistance = getToxicologistPoisonResistance(character);
    if (toxicologistResistance > 0 && character.level >= 5) {
        resistances.push({ id: 'derived:classFeature:toxicologist-field-discovery:poison', type: 'poison', value: toxicologistResistance, origin: 'derived', source: defenseSource('feat', 'Field Discovery (Toxicologist)', 'Scoperta di Campo (Tossicologo)') });
    }

    // Alchemist Mutant Physique (Juggernaut Mutagen toggle): physical resistance equal to half the level
    const physiqueResistance = getMutantPhysiqueResistance(character);
    if (physiqueResistance > 0) {
        resistances.push({ id: 'derived:feat:mutant-physique:physical', type: 'physical', value: physiqueResistance, origin: 'derived', source: defenseSource('feat', 'Mutant Physique', 'Fisico Mutante') });
    }

    // Alchemist Advanced Vials (Mutagenist): physical resistance while a field vial lasts
    const vialResistance = fieldVialResistance(character);
    if (vialResistance > 0) {
        resistances.push({ id: 'derived:classFeature:advanced-vials:physical', type: 'physical', value: vialResistance, origin: 'derived', source: defenseSource('feat', 'Advanced Vials (Mutagenist)', 'Fiale Avanzate (Mutagenista)') });
    }

    // Temporary resistances given by buffs (selector 'resistance': Psychic Inertial Barrier amp, ...)
    for (const b of character.buffs || []) {
        if (b.selector !== 'resistance' || !b.resistanceType || !(b.bonus > 0)) continue;
        const type = b.resistanceType === 'all' ? 'all-damage' : b.resistanceType;
        resistances.push({ id: `derived:buff:${b.id}:${b.resistanceType}`, type, value: b.bonus, origin: 'derived', source: defenseSource('feat', b.name) });
    }

    // Property runes of the equipped armor: the resistances of their data, the one of a chosen energy type and Self-Sealing's
    const energyTypes = (getEquippedArmorEntry(character)?.runes as { energyTypes?: Record<string, string> } | undefined)?.energyTypes;
    for (const runeId of getWornArmorRunes(character)) {
        const rune = ARMOR_PROPERTY_RUNES[runeId];
        if (!rune) continue;
        const add = (type: string, value: number, conditional?: boolean) =>
            resistances.push({ id: `derived:rune:${runeId}:${type}`, type, value, origin: 'derived', source: defenseSource('rune', rune.name, rune.nameIt), ...(conditional ? { conditional } : {}) });
        for (const r of rune.resistances || []) add(r.type, r.value);
        const chosen = energyTypes?.[runeId];
        if (ENERGY_RUNES[runeId] && chosen && RUNE_ENERGY_TYPES.includes(chosen)) add(chosen, ENERGY_RUNES[runeId]);
        // Only while the armor is sealed (when the environment calls for it): the sheet cannot know, so it is a situational entry
        if (runeId === 'selfSealing') add('environmental', ARMOR_RUNE_EFFECTS.selfSealing.value, true);
    }

    const immunityTypes = new Set<string>();
    const dedupedImmunities = immunities.filter(i => {
        const key = `${i.type}|${i.conditional ? 1 : 0}`;
        if (immunityTypes.has(key) || (i.conditional && immunityTypes.has(`${i.type}|0`))) return false;
        immunityTypes.add(key);
        return true;
    });
    // At equal value the sort keeps the order: a source of the sheet stays before Steal Death
    const bestFastHealing = fastHealing.filter(f => !f.conditional).sort((a, b) => b.value - a.value).slice(0, 1);
    const bestRegeneration = regeneration.filter(f => !f.conditional).sort((a, b) => b.value - a.value).slice(0, 1);

    return {
        ...character,
        resistances: [...(character.resistances || []).filter(r => r.origin !== 'derived'), ...highestPerType(resistances)],
        immunities: [...(character.immunities || []).filter(i => i.origin !== 'derived'), ...dedupedImmunities],
        weaknesses: highestPerType(weaknesses),
        fastHealing: [...bestFastHealing, ...fastHealing.filter(f => f.conditional)],
        regeneration: [...bestRegeneration, ...regeneration.filter(f => f.conditional)],
    };
}

/**
 * Class DC: rank from the class progression (e.g. Fighter expert 11 / master 19, Kineticist 7/15/19)
 * and key attribute = the class key boost the player chose (best modifier when it is not one of the options).
 * Stored on the character so every consumer (sheet, modals) agrees. No class => untrained, no key attribute.
 */
export function recalculateClassDC(character: Character): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);

    if (!classData) {
        updated.classDCProficiency = 'untrained';
        updated.classKeyAbility = undefined;
        return updated;
    }

    updated.classDCProficiency = getCharacterClassDCRank(character);
    updated.classKeyAbility = resolveClassKeyAbility(character, normalizeKeyAbilityOptions(classData.keyAbility));
    // Way of the Spellshot (class archetype): Intelligence replaces Dexterity for the class DC
    if (character.classId === getClassIdByName('Gunslinger') && getGunslingerWay(character)?.id === 'spellshot') {
        updated.classKeyAbility = 'int';
    }
    return applyPsychicMindKeyAbility(updated);
}

/**
 * The Monk raises its spell attack/DC rank only "if you have qi spells" (PC2 Monk Expertise / Graceful Legend / Qi Spells).
 * Not the Champion (Champion Expertise raises the spell rank unconditionally and a Champion always has a devotion spell
 * by class, the deity/cause is only still unchosen): it keeps the class rank. The Ranger needs warden spells (SR8c, below).
 */
function isMonk(classId: string): boolean {
    return getClassIdByName('Monk') === classId;
}

function isRanger(classId: string): boolean {
    return getClassIdByName('Ranger') === classId;
}

/** True when the spellcasting entry holds any spell, slot, ritual or caster-archetype entry (the placeholder entry holds none). */
function hasAnySpellSource(sc: NonNullable<Character['spellcasting']>): boolean {
    return (sc.focusSpells?.length ?? 0) > 0
        || (sc.knownSpells?.length ?? 0) > 0
        || (sc.itemGrantedSpells?.length ?? 0) > 0
        || (sc.innateSpells?.length ?? 0) > 0
        || (sc.rituals?.length ?? 0) > 0
        || Object.keys(sc.spellSlots ?? {}).length > 0
        || !!sc.archetypeCasting || !!sc.archetypeEntry || (sc.archetypeEntries?.length ?? 0) > 0 || !!sc.apparitionEntry;
}

/**
 * Spell attack / spell DC rank of the class's own spellcasting (full casters expert 7 / master 15 / legendary 19,
 * Magus & Summoner expert 9 / master 17, Cleric by doctrine, Champion 9 / 17). Computed from scratch so lowering
 * the level lowers it again. Only touches spellcasting that exists (slots/cantrips are owned by the spell code).
 */
export function recalculateSpellcastingProficiency(character: Character, beforeSources = false): Character {
    if (!character.spellcasting || !character.classId) return character;
    const rank = getSpellcastingProficiencyAtLevel(
        character.classId,
        character.level || 1,
        character.classSpecializationId as string | undefined
    );
    if (rank === undefined) return character;
    // B376 / B417: the engine keeps a placeholder entry for every character. The Monk progression (expert 9 / master 17) applies
    // only with qi spells. A Monk without qi spells never inherits a rank from the stored sheet (computed from scratch):
    // - beforeSources (first call, the spell-source steps have not run yet): reset to the neutral base, trained when the stored
    //   block still holds a source (the source steps then set their own rank: dedication, innate...), untrained when it holds none;
    // - final call: no spell source at all -> untrained; a source that set no rank of its own (devotion dedication, ritual,
    //   item spell...) -> trained, the base of any spell source; a rank a source did set (dedication, innate) is left alone.
    // SR8c (a): the Ranger is the same: Ranger Expertise raises the rank "if you have warden spells" (ranger-expertise), so without
    // one the class rank never reaches the block (a Ranger 9 + Blessed One would otherwise read expert for Lay on Hands and its innates).
    if ((isMonk(character.classId) && !hasQiSpells(character)) || (isRanger(character.classId) && !hasWardenSpells(character))) {
        const sc = character.spellcasting;
        const hasSource = hasAnySpellSource(sc);
        // The Ranger's base rank is trained even with no source at all (focusOnlyCastingRank: "Ranger keeps the class rank (trained)")
        const noSource = isRanger(character.classId) ? 'trained' : 'untrained';
        const target = beforeSources ? (hasSource ? 'trained' : noSource)
            : !hasSource ? noSource : sc.proficiency === 'untrained' ? 'trained' : sc.proficiency;
        if (sc.proficiency === target) return character;
        return { ...character, spellcasting: { ...sc, proficiency: target } };
    }
    const proficiency = proficiencyLevelToName(rank);
    if (character.spellcasting.proficiency === proficiency) return character;
    return { ...character, spellcasting: { ...character.spellcasting, proficiency } };
}

/**
 * Recalculate saving throws and perception from class base proficiencies and feats
 * This handles feats like Canny Acumen that improve saves/perception
 */
export function recalculateSavesAndPerception(character: Character): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);

    if (!classData) {
        // No class yet: nothing is trained (the class grants the base Perception/save ranks)
        updated.saves = { fortitude: 'untrained', reflex: 'untrained', will: 'untrained' };
        updated.perception = 'untrained';
        return updated;
    }

    // Helper to convert proficiency level number (0-4) to rank number (0, 2, 4, 6, 8)
    // Mapping: 0(untrained)=0, 1(trained)=2, 2(expert)=4, 3(master)=6, 4(legendary)=8
    const profLevelToRank = (level: number): number => level * 2;

    const rankToProf = (rank: number): 'untrained' | 'trained' | 'expert' | 'master' | 'legendary' => {
        switch (rank) {
            case 0: return 'untrained';
            case 2: return 'trained';
            case 4: return 'expert';
            case 6: return 'master';
            case 8: return 'legendary';
            default: return 'untrained';
        }
    };

    // Get base proficiencies from class progression data
    const classId = classData.id;
    const level = character.level || 1;

    // Get saving throw proficiencies from class progression data (returns 0-4)
    const specId = character.classSpecializationId as string | undefined;
    let fortProfLevel: number = getSavingThrowAtLevel(classId, 'fortitude', level, specId);
    let reflexProfLevel: number = getSavingThrowAtLevel(classId, 'reflex', level, specId);
    let willProfLevel: number = getSavingThrowAtLevel(classId, 'will', level, specId);
    const perceptionProfLevel = getPerceptionAtLevel(classId, level, specId);

    // Monk Path to Perfection: chosen saves rise to master (7, 11) / legendary (15) on top of the expert base
    if (classData.name?.toLowerCase() === 'monk') {
        const choices = character.monkPathToPerfection?.length ? character.monkPathToPerfection : DEFAULT_MONK_PATH_TO_PERFECTION;
        fortProfLevel = getMonkPathToPerfectionRank(level, 'fortitude', choices);
        reflexProfLevel = getMonkPathToPerfectionRank(level, 'reflex', choices);
        willProfLevel = getMonkPathToPerfectionRank(level, 'will', choices);
    }

    // Convert to rank numbers (0, 2, 4, 6, 8) for compatibility with feat calculations
    let fortitudeRank = profLevelToRank(fortProfLevel);
    let reflexRank = profLevelToRank(reflexProfLevel);
    let willRank = profLevelToRank(willProfLevel);
    let perceptionRank = profLevelToRank(perceptionProfLevel);

    // Now apply feat effects (like Canny Acumen)
    const activeFeats = getEffectiveFeats(character);
    if (activeFeats.length > 0) {

        for (const charFeat of activeFeats) {
            // Only count feats at or below current level
            if (charFeat.level > character.level) continue;

            // Look up by both id and rawId (UUID)
            const feat = getFeatById(charFeat.featId);

            if (!feat) {
                continue;
            }

            // Rank granted by the feat's subfeatures («Your proficiency rank in Fortitude saves increases to master»: Juggernaut's Fortitude,
            // Ironclad Fortitude, Evasiveness, Resolute, Eagle Eye, Master Spotter…). Scale 1-4 = trained..legendary, so rank = value * 2.
            // Read BEFORE the `rules` checks below: most of these feats have no rules at all. Always an upgrade (max), never a downgrade.
            const granted = feat.subfeatures?.proficiencies as Record<string, { rank?: number } | undefined> | undefined;
            if (granted) {
                const rankOf = (key: string): number => {
                    const r = granted[key]?.rank;
                    return typeof r === 'number' && r > 0 ? Math.min(r, 4) * 2 : 0;
                };
                fortitudeRank = Math.max(fortitudeRank, rankOf('fortitude'));
                reflexRank = Math.max(reflexRank, rankOf('reflex'));
                willRank = Math.max(willRank, rankOf('will'));
                perceptionRank = Math.max(perceptionRank, rankOf('perception'));
            }

            if (!feat.rules) {
                continue;
            }

            if (!Array.isArray(feat.rules)) {
                continue;
            }

            for (const rule of feat.rules) {
                // Check for ActiveEffectLike rules that affect saves/perception rank
                if (rule.key === 'ActiveEffectLike' && rule.mode === 'upgrade') {
                    // The path could be:
                    // - "system.saves.fortitude.rank"
                    // - "system.saves.reflex.rank"
                    // - "system.saves.will.rank"
                    // - "system.perception.rank"
                    // - Or dynamic: "{item|flags.pf2e.rulesSelections.cannyAcumen}"

                    let targetPath = rule.path;

                    // Resolve dynamic path if present
                    if (targetPath && /\{item\|flags\.(?:pf2e|system)\.rulesSelections\./.test(targetPath)) {
                        // Get the choice value from character feats
                        if (charFeat.choices && Array.isArray(charFeat.choices)) {
                            // For Canny Acumen, choices[0] should be the selected path
                            const choiceValue = charFeat.choices[0];
                            if (choiceValue && typeof choiceValue === 'string') {
                                // Extract the path part (e.g., "system.saves.fortitude.rank" from full value)
                                if (choiceValue.includes('system.saves.') || choiceValue.includes('system.perception.')) {
                                    targetPath = choiceValue;
                                }
                            }
                        }
                    }

                    // Perfection's Path: `system.saves.{item|flags.system.rulesSelections.save}.rank`, the choice is the save itself (lotto F3)
                    if (targetPath && /^system\.saves\.\{item\|[^}]+\}\.rank$/.test(targetPath)) {
                        const picked = typeof charFeat.choices?.[0] === 'string' ? (charFeat.choices[0] as string).toLowerCase().match(/(fortitude|reflex|will)/)?.[1] : undefined;
                        if (!picked) continue;
                        targetPath = `system.saves.${picked}.rank`;
                    }

                    if (!targetPath) {
                        continue;
                    }

                    // Parse the value (could be "ternary(gte(@actor.level,17),3,2)" or just a number)
                    // Foundry uses different rank values: 2=Expert, 3=Master, 4=Legendary
                    // We need to convert to PF2e standard: 4=Expert, 6=Master, 8=Legendary
                    let targetRank = 4; // Default to expert (PF2e value)
                    if (typeof rule.value === 'number') {
                        // Convert Foundry rank to PF2e rank
                        const foundryRank = rule.value;
                        if (foundryRank === 2) targetRank = 4; // Expert
                        else if (foundryRank === 3) targetRank = 6; // Master
                        else if (foundryRank === 4) targetRank = 8; // Legendary
                        else targetRank = foundryRank;
                    } else if (typeof rule.value === 'string') {
                        // Handle ternary expression: "ternary(gte(@actor.level,17),3,2)"
                        // Foundry values: 3=Master, 2=Expert → PF2e: 6=Master, 4=Expert
                        if (rule.value.includes('gte(@actor.level,17)')) {
                            if (character.level >= 17) {
                                targetRank = 6; // Master
                            } else {
                                targetRank = 4; // Expert
                            }
                        } else {
                            const parsed = parseInt(rule.value);
                            if (!isNaN(parsed)) {
                                // Convert Foundry rank to PF2e rank
                                if (parsed === 2) targetRank = 4; // Expert
                                else if (parsed === 3) targetRank = 6; // Master
                                else if (parsed === 4) targetRank = 8; // Legendary
                                else targetRank = parsed;
                            }
                        }
                    }

                    // Apply to the appropriate save/perception
                    if (targetPath.includes('saves.fortitude.rank')) {
                        fortitudeRank = Math.max(fortitudeRank, targetRank);
                    }
                    if (targetPath.includes('saves.reflex.rank')) {
                        reflexRank = Math.max(reflexRank, targetRank);
                    }
                    if (targetPath.includes('saves.will.rank')) {
                        willRank = Math.max(willRank, targetRank);
                    }
                    if (targetPath.includes('perception.rank')) {
                        perceptionRank = Math.max(perceptionRank, targetRank);
                    }
                }
            }
        }
    }

    // Heritage save training (Warden Human)
    for (const { key, rank } of heritageDefenseRanks(character, /^system\.saves\.(fortitude|reflex|will)\.rank$/)) {
        if (key === 'fortitude') fortitudeRank = Math.max(fortitudeRank, profLevelToRank(rank));
        if (key === 'reflex') reflexRank = Math.max(reflexRank, profLevelToRank(rank));
        if (key === 'will') willRank = Math.max(willRank, profLevelToRank(rank));
    }

    // Update character with final proficiencies
    updated.saves = {
        fortitude: rankToProf(fortitudeRank),
        reflex: rankToProf(reflexRank),
        will: rankToProf(willRank),
    };

    updated.perception = rankToProf(perceptionRank);

    return updated;
}

/**
 * Initialize base class armor proficiencies
 * Uses class progression data to determine armor proficiency at each level
 * This sets the armorClass.proficiency field based on equipped armor or unarmored
 */
export function initializeArmorProficiency(character: Character): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);

    if (!classData) {
        // No class: no armor training at all (rebuilt from scratch, nothing stale survives)
        updated.armorProficiencies = [];
        if (isCustomId(character.classId)) updated.armorClass = { ...character.armorClass, proficiency: 'untrained' };
        return updated;
    }

    // Rebuild from scratch (builder invariant: lowering the level must lower the ranks again).
    // Feat-granted ranks are re-applied afterwards by applySubfeaturesProficiencies.
    updated.armorProficiencies = [];

    const classId = classData.id;
    const level = character.level || 1;
    const specId = character.classSpecializationId as string | undefined;

    // Helper to add the class armor proficiency
    const updateArmorProficiency = (
        category: 'light' | 'medium' | 'heavy' | 'unarmored'
    ) => {
        const profLevel = getArmorProficiencyAtLevel(classId, category, level, specId);
        if (profLevel > 0) {
            updated.armorProficiencies!.push({ category, proficiency: proficiencyLevelToName(profLevel) });
        }
    };

    // Update all armor categories from class progression
    updateArmorProficiency('light');
    updateArmorProficiency('medium');
    updateArmorProficiency('heavy');
    updateArmorProficiency('unarmored');
    // Warrior of Legend: not trained in heavy armor (Armor Expertise / Mastery only raise light, medium and unarmored)
    if (getWarriorOfLegendType(character)) updated.armorProficiencies = updated.armorProficiencies!.filter(p => p.category !== 'heavy');
    // Heritage armor training (Warden Human): never lowers the class rank
    for (const { key, rank } of heritageDefenseRanks(character, /^system\.proficiencies\.defenses\.(light|medium|heavy|unarmored)\.rank$/)) {
        const proficiency = proficiencyLevelToName(rank as Parameters<typeof proficiencyLevelToName>[0]);
        const existing = updated.armorProficiencies!.find(p => p.category === key);
        if (existing) existing.proficiency = maxProficiency(existing.proficiency, proficiency);
        else updated.armorProficiencies!.push({ category: key as 'light' | 'medium' | 'heavy' | 'unarmored', proficiency });
    }

    // Determine the appropriate armorClass.proficiency based on equipped armor
    if (updated.equippedArmor && !missingCustomGear(updated.equippedArmor, 'armors')) {
        // Character has armor equipped - use the best applicable armor proficiency
        // For now, we'll use light armor proficiency for light armor
        const lightArmorProf = updated.armorProficiencies.find(p => p.category === 'light');
        const mediumArmorProf = updated.armorProficiencies.find(p => p.category === 'medium');
        const heavyArmorProf = updated.armorProficiencies.find(p => p.category === 'heavy');

        // Find the equipped armor to determine its category
        const armors = getArmor();
        // The category the worn items give the armor counts (Armored Skirt: one step heavier, and the proficiency of that category is used: lotto H2)
        const equippedArmorData = applyWornArmorAlterations(updated, armors.find((a) => a.id === updated.equippedArmor));

        if (equippedArmorData) {
            const armorCategory = equippedArmorData.category;
            let bestProficiency: 'untrained' | 'trained' | 'expert' | 'master' | 'legendary' = 'untrained';

            // Ogni categoria usa il SUO grado: senza competenza nella categoria resta non addestrato
            // (niente ripiego sulla leggera). Le armature di categoria "unarmored" (abiti da esploratore,
            // scroll-robes, swarmsuit) contano come "senza armatura": grado della difesa senza armatura.
            if (armorCategory === 'heavy') {
                bestProficiency = heavyArmorProf?.proficiency ?? 'untrained';
            } else if (armorCategory === 'medium') {
                bestProficiency = mediumArmorProf?.proficiency ?? 'untrained';
            } else if (armorCategory === 'unarmored') {
                bestProficiency = updated.armorProficiencies.find(p => p.category === 'unarmored')?.proficiency ?? 'trained';
            } else {
                bestProficiency = lightArmorProf?.proficiency ?? 'untrained';
            }

            updated.armorClass = {
                ...updated.armorClass,
                proficiency: bestProficiency
            };
        }
    } else {
        // No armor equipped - use unarmored defense proficiency
        const unarmoredProf = updated.armorProficiencies.find(p => p.category === 'unarmored');
        updated.armorClass = {
            ...updated.armorClass,
            proficiency: unarmoredProf?.proficiency || 'trained'
        };
    }

    return updated;
}

const PROFICIENCY_ORDER = ['untrained', 'trained', 'expert', 'master', 'legendary'] as const;

/**
 * Riallinea `armorClass.proficiency` ai gradi di armatura FINALI (classe + dediche/talenti/effetti custom).
 * `initializeArmorProficiency` la fissa dalla sola progressione di classe, prima di `applySubfeaturesProficiencies`
 * (che aggiunge i gradi concessi solo a `armorProficiencies`): qui si prende il grado migliore fra quello gia' calcolato,
 * quello della categoria dell'armatura indossata (o "senza armatura") e quello che una regola da' per QUELL'armatura
 * (armorItemProficiency.ts: le armature Hellknight di Armiger's Protection), senza mai abbassarlo. La formula di quella
 * regola legge i gradi per categoria, quindi qui sono gia' tutti calcolati.
 */
export function syncArmorClassProficiency(character: Character): Character {
    const list = character.armorProficiencies ?? [];

    let category: 'light' | 'medium' | 'heavy' | 'unarmored' | undefined;
    let ofThisArmor: ReturnType<typeof getArmorRuleProficiency> = 'untrained';
    if (character.equippedArmor && !missingCustomGear(character.equippedArmor, 'armors')) {
        const armorData = applyWornArmorAlterations(character, getArmor().find((a) => a.id === character.equippedArmor));
        if (armorData) {
            category = armorData.category === 'heavy' ? 'heavy'
                : armorData.category === 'medium' ? 'medium'
                : armorData.category === 'unarmored' ? 'unarmored'
                : 'light';
            ofThisArmor = getArmorRuleProficiency(character, armorData);
        }
    } else {
        category = 'unarmored';
    }
    if (!category) return character;

    const ofCategory = list.find((p) => p.category === category)?.proficiency;
    const granted = highestProficiency(ofCategory ?? 'untrained', ofThisArmor);
    const current = character.armorClass?.proficiency || 'untrained';
    if (PROFICIENCY_ORDER.indexOf(granted) <= PROFICIENCY_ORDER.indexOf(current)) return character;
    return { ...character, armorClass: { ...character.armorClass, proficiency: granted } };
}

/**
 * Initialize base class weapon proficiencies
 * Uses class progression data to determine weapon proficiency at each level
 */
export function initializeWeaponProficiency(character: Character): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);

    if (!classData) {
        updated.weaponProficiencies = [];
        return updated;
    }

    // Rebuild from scratch (class progression, then feats/heritage below) so that proficiencies
    // from a removed feat/heritage do not linger
    const level = character.level || 1;

    // Class progression: simple/martial/unarmed/advanced categories + weapon-group ranks
    // (firearms, crossbows, bombs, Fighter Weapon Mastery/Legend group). See classProficiency.ts.
    updated.weaponProficiencies = buildClassWeaponProficiencies(character);

    // Heritage weapon training (e.g. Warrior Android: simple and martial weapons)
    const heritageRules = (character.heritageId ? getHeritageById(character.heritageId)?.rules : undefined) as FoundryRule[] | undefined;
    for (const { category, rank } of resolveHeritageWeaponRanks(heritageRules, level)) {
        const profName = rankToProficiency(rank);
        const existing = updated.weaponProficiencies!.find(p => p.category === category);
        if (existing) existing.proficiency = maxProficiency(existing.proficiency, profName);
        else if (rank > 0) updated.weaponProficiencies!.push({ category, proficiency: profName });
    }
    const simple = updated.weaponProficiencies.find(p => p.category === 'simple');
    if (simple && battleActive(character)) {
        const martial = updated.weaponProficiencies.find(p => p.category === 'martial');
        if (martial) martial.proficiency = maxProficiency(martial.proficiency, simple.proficiency);
        else updated.weaponProficiencies.push({ category: 'martial', proficiency: simple.proficiency });
    }

    return updated;
}
