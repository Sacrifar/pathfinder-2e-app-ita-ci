/**
 * Applies the effects of Custom Pack definitions (custom feats, specials, heritage, background) to a character.
 * Everything is derived from scratch on every recalculation: an effect disappears with its source (feat removed,
 * level lowered below the feat's level) and comes back with it; no character data is ever deleted.
 *
 * Phases (called from characterRecalculator.ts at the point of the pipeline where the stat they change is derived):
 *   applyCustomAbilityModifiers  - right after the ability scores
 *   applyCustomProficiencies     - after class/feat proficiencies
 *   getCustomMaxHpBonus / getCustomTempHp - read by recalculateHP (the second through customTempHp.ts)
 *   applyCustomBuffs             - typed bonuses as Buffs (conditional ones are optional roll modifiers, never always-on)
 *   applyCustomDefenseAndSenses  - resistances, weaknesses, senses, languages
 *   getCustomPackInnateSpells / getCustomFocusPoints / applyCustomSpellEffects - innate rows, pool and focus spells
 *   getCustomSize / getCustomMaxDexCapBonus - read where size / armor Dex cap are computed
 */

import type { Buff, BonusSelector, BonusType, Character, CreatureSize, DefenseEntrySource, Immunity, InnateSpell, Proficiency, Resistance, SenseDetail } from '../types';
import type { CustomBonusEffect, CustomEffect, CustomValue } from '../types/customPack';
import { getEffectiveFeats, isRepeatableFeatId } from './featSlotUsage';
import { innateFeatSlot } from './innateRows';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import type { OptionalRollModifier } from './situationalEffects';
import { weaponTraitsMatch } from './conditionModifiers';
import { customSenseId, customTrait } from './customTerms';
import { getCustomAncestryById, getCustomClassById, getCustomBackgroundById, getCustomFeatById, getCustomHeritageById, getCustomSpecialById, isCustomId } from './customPack';
import { evaluateRuleNumber, isItemActive } from './ruleValues'; // leaf module: keeps customEffects out of the activeRules import cycle (BF9)
import { customItemRuleTraits } from './customItems';
import { getCustomGearById } from './customGear';
import { inactiveCustomCondition } from './customEffectCondition';
import { getCustomMaterialEntryBlock, getCustomMaterialsInUse } from './customMaterials';

export const CUSTOM_BUFF_SOURCE_PREFIX = 'customPack:';
const CUSTOM_INNATE_KEY_PREFIX = 'customPack:';

export interface CustomEffectSource {
    id: string;
    name: string;
    nameIt?: string;
    kind: 'feat' | 'heritage' | 'background' | 'item' | 'buff' | 'ancestry' | 'class';
    effects: CustomEffect[];
    copy?: string;
}

const PROFICIENCIES: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const rank = (p: Proficiency | undefined) => PROFICIENCIES.indexOf(p ?? 'untrained');

/**
 * Custom definitions currently active on the character, with the effects that already apply at its level:
 * feats/specials taken at or below the level, the heritage, the background, chosen custom subclass specials.
 */
export function getCustomEffectSources(character: Character): CustomEffectSource[] {
    return collectSources(character, 'active');
}

/** Only these Custom Pack entries need a persistent slot when a grant moves or slots collide. */
export function hasRepeatableCustomInnate(id: string): boolean {
    if (!isCustomId(id) || !isRepeatableFeatId(id)) return false;
    const def = getCustomFeatById(id) ?? getCustomSpecialById(id);
    return !!def?.effects.some(e => e.kind === 'innate-spell');
}

// Innates need the original effect positions. The plan also includes items still owned but put away.
function collectSources(character: Character, mode: 'active' | 'innate' | 'plan'): CustomEffectSource[] {
    const out: CustomEffectSource[] = [];
    const level = character.level || 1;
    const push = (id: string, name: string, nameIt: string | undefined, kind: CustomEffectSource['kind'], effects: CustomEffect[], copy?: string) => {
        const active = mode === 'active' ? effects.filter(e => (e.minLevel ?? 1) <= level && !inactiveCustomCondition(e)) : effects;
        if (active.length) out.push({ id, name, nameIt, kind, effects: active, copy });
    };
    for (const cf of getEffectiveFeats(character)) {
        if (!isCustomId(cf.featId) || cf.level > level) continue;
        const def = getCustomFeatById(cf.featId) ?? getCustomSpecialById(cf.featId);
        if (!def) continue;
        // A grant can take over from a manual pick. Only repeatable feats own a counter per slot.
        const copy = mode !== 'active' && isRepeatableFeatId(def.id) ? innateFeatSlot(cf) : undefined;
        push(def.id, def.name, def.nameIt, 'feat', def.effects, copy);
    }
    const heritage = isCustomId(character.heritageId) ? getCustomHeritageById(character.heritageId) : undefined;
    if (heritage) push(heritage.id, heritage.name, heritage.nameIt, 'heritage', heritage.effects);
    // Custom ancestry: its own effects, plus the effects of the specials it grants (always active)
    const ancestry = isCustomId(character.ancestryId) ? getCustomAncestryById(character.ancestryId) : undefined;
    if (ancestry) {
        push(ancestry.id, ancestry.name, ancestry.nameIt, 'ancestry', ancestry.effects);
        for (const [i, specialId] of ancestry.specialIds.entries()) {
            const s = getCustomSpecialById(specialId);
            if (s && s.level <= level) push(s.id, s.name, s.nameIt, 'ancestry', s.effects, `special:${i}`);
        }
    }
    // Custom class: class effects, each class feature (effects start at the feature's level), specials assigned to a level
    const customClass = isCustomId(character.classId) ? getCustomClassById(character.classId) : undefined;
    if (customClass) {
        push(customClass.id, customClass.name, customClass.nameIt, 'class', customClass.effects);
        for (const [i, feature] of customClass.features.entries()) {
            if (feature.level > level) continue;
            push(`${customClass.id}#${feature.name}`, feature.name, feature.nameIt, 'class',
                feature.effects.map(e => ({ ...e, minLevel: Math.max(e.minLevel ?? 1, feature.level) })), `feature:${i}`);
        }
        for (const [i, grant] of customClass.specials.entries()) {
            const s = getCustomSpecialById(grant.specialId);
            if (s && grant.level <= level) push(s.id, s.name, s.nameIt, 'class', s.effects.map(e => ({ ...e, minLevel: Math.max(e.minLevel ?? 1, grant.level) })), `special:${i}`);
        }
    }
    const background = isCustomId(character.backgroundId) ? getCustomBackgroundById(character.backgroundId) : undefined;
    if (background) push(background.id, background.name, background.nameIt, 'background', background.effects);
    for (const [i, specId] of [character.classSpecializationId].flat().entries()) {
        if (!isCustomId(specId)) continue;
        const spec = getCustomSpecialById(specId);
        if (spec && spec.level <= level) push(spec.id, spec.name, spec.nameIt, 'feat', spec.effects, `spec:${i}`);
    }
    // Homebrew armor / shield / wielded weapons (utils/customGear.ts): their effects work only while equipped
    const equipment = character.equipment ?? [];
    const armor = character.equippedArmor && getEquippedArmorEntry(character);
    const shield = character.equippedShield && getEquippedShieldEntry(character);
    const gearItems = mode === 'plan' ? equipment : [
        armor || { id: character.equippedArmor, instanceId: character.equippedArmorInstanceId },
        shield || { id: character.equippedShield, instanceId: character.equippedShieldInstanceId },
        ...equipment.filter(e => e.wielded),
    ];
    for (const item of gearItems) {
        if (!item || !isCustomId(item.id)) continue;
        const gear = getCustomGearById(item.id);
        if (gear) push(gear.def.id, gear.def.name, gear.def.nameIt, 'item', gear.def.effects, `gear:${item.instanceId ?? item.id}`);
    }
    // Homebrew materials (utils/customMaterials.ts) of the armor / shield worn and the weapons wielded
    const materials = mode === 'active' ? getCustomMaterialsInUse(character)
        : equipment.flatMap(item => (['armor', 'shield', 'weapon'] as const)
            .filter(kind => mode === 'plan' || (kind === 'armor' ? item === armor : kind === 'shield' ? item === shield : item.wielded))
            .map(kind => getCustomMaterialEntryBlock(item, kind)));
    for (const u of materials) {
        if (u) push(`${u.def.id}#${u.item.instanceId ?? u.item.id}`, u.def.name, u.def.nameIt, 'item', u.block.effects, u.kind);
    }
    // Homebrew inventory items (CustomItemModal): their effects work while worn / invested, like their modifiers
    for (const item of character.equipment ?? []) {
        if (!item.custom?.effects?.length) continue;
        if (mode !== 'plan' && !isItemActive(item, customItemRuleTraits(item.custom))) continue;
        push(item.id, item.name, undefined, 'item', item.custom.effects, `item:${item.instanceId ?? item.id}`);
    }
    // Applied custom buffs (snapshot on the character): one source each, effects honour minLevel
    for (const buff of character.customBuffs ?? []) {
        // Keep the plan intact so a pause never refunds spent HP or innate uses.
        if (mode !== 'plan' && isCustomBuffPaused(character, buff)) continue;
        const id = `buff:${buff.id}`;
        const effects = buff.effects ?? [];
        // Speed also reads the source directly, before the sheet rows are rebuilt.
        const enabled = mode === 'active' && character.pausedBuffs?.length
            ? effects.filter((_, i) => !isPausedRow(character, buff.id, i))
            : effects;
        push(id, buff.name, buff.nameIt, 'buff', enabled);
    }
    return out;
}

function resolveValue(v: CustomValue, character: Character): number {
    if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
    const t = v.trim().toLowerCase();
    if (t === 'level') return character.level || 1;
    if (t === 'half-level') return Math.floor((character.level || 1) / 2);
    return evaluateRuleNumber(v, character) ?? 0;
}

const slug = (name: string) => name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function forEachEffect<K extends CustomEffect['kind']>(character: Character, kind: K, fn: (e: Extract<CustomEffect, { kind: K }>, src: CustomEffectSource, index: number) => void): void {
    for (const src of getCustomEffectSources(character)) {
        src.effects.forEach((e, i) => { if (e.kind === kind) fn(e as Extract<CustomEffect, { kind: K }>, src, i); });
    }
}

// ---------------------------------------------------------------------------
// Abilities, proficiencies
// ---------------------------------------------------------------------------

/** Ability Modifier effect: +N to the modifier = +2N to the score (Pathbuilder semantics). */
export function applyCustomAbilityModifiers(character: Character): Character {
    let scores = character.abilityScores;
    forEachEffect(character, 'ability-modifier', e => {
        scores = { ...scores, [e.ability]: scores[e.ability] + 2 * e.value };
    });
    return scores === character.abilityScores ? character : { ...character, abilityScores: scores };
}

/** Set Proficiency / trained skill: raises the rank (never lowers it). */
export function applyCustomProficiencies(character: Character): Character {
    let updated = character;
    const raise = (current: Proficiency | undefined, to: Proficiency): Proficiency => (rank(to) > rank(current) ? to : (current ?? 'untrained'));
    const setSkill = (name: string, to: Proficiency) => {
        const skills = [...(updated.skills ?? [])];
        const i = skills.findIndex(s => s.name.toLowerCase() === name);
        if (i >= 0) skills[i] = { ...skills[i], proficiency: raise(skills[i].proficiency, to) };
        else skills.push({ name: name.charAt(0).toUpperCase() + name.slice(1), ability: 'int', proficiency: to });
        updated = { ...updated, skills };
    };
    forEachEffect(character, 'trained-skill', e => setSkill(e.skill, 'trained'));
    forEachEffect(character, 'set-proficiency', e => {
        const name = (e.name ?? '').toLowerCase();
        if (e.category === 'skill' && name) setSkill(name, e.rank);
        else if (e.category === 'perception') updated = { ...updated, perception: raise(updated.perception, e.rank) };
        else if (e.category === 'save' && (name === 'fortitude' || name === 'reflex' || name === 'will')) {
            updated = { ...updated, saves: { ...updated.saves, [name]: raise(updated.saves[name], e.rank) } };
        } else if ((e.category === 'weapon' || e.category === 'armor') && name) {
            const key = e.category === 'weapon' ? 'weaponProficiencies' : 'armorProficiencies';
            const list = [...updated[key]];
            const i = list.findIndex(p => p.category.toLowerCase() === name);
            if (i >= 0) list[i] = { ...list[i], proficiency: raise(list[i].proficiency, e.rank) };
            else list.push({ category: name, proficiency: e.rank });
            updated = { ...updated, [key]: list };
        }
    });
    return updated;
}

type CustomSpellTradition = 'arcane' | 'divine' | 'occult' | 'primal';
/** A spell-attack / spell-DC effect names a tradition in its `name` ("occult"): it then raises only the sources of that tradition. */
function customSpellTradition(name: string | undefined): CustomSpellTradition | undefined {
    const n = (name ?? '').toLowerCase();
    return n === 'arcane' || n === 'divine' || n === 'occult' || n === 'primal' ? n : undefined;
}

/**
 * Best rank set by the Custom Pack for the spell attack / DC of one tradition (effects that name that tradition), or undefined.
 * Effects with no tradition are not here: they raise the single block (applyCustomSpellProficiency), as before.
 */
export function getCustomSpellRankForTradition(character: Character, tradition: CustomSpellTradition): Proficiency | undefined {
    let best: Proficiency | undefined;
    forEachEffect(character, 'set-proficiency', e => {
        if ((e.category === 'spell-attack' || e.category === 'spell-dc') && customSpellTradition(e.name) === tradition && rank(e.rank) > rank(best)) best = e.rank;
    });
    return best;
}

/**
 * Set Proficiency for spell attack / spell DC. The sheet keeps ONE spellcasting proficiency for both, so either effect
 * raises both. Runs after the step that rebuilds `spellcasting.proficiency` from the class progression.
 * An effect that names a tradition (SR19) acts on that tradition's sources instead of the block (see below).
 */
export function applyCustomSpellProficiency(character: Character): Character {
    let rankTo: Proficiency | undefined;
    const byTradition: Partial<Record<CustomSpellTradition, Proficiency>> = {};
    forEachEffect(character, 'set-proficiency', e => {
        if (e.category !== 'spell-attack' && e.category !== 'spell-dc') return;
        const tradition = customSpellTradition(e.name);
        if (tradition) { if (rank(e.rank) > rank(byTradition[tradition])) byTradition[tradition] = e.rank; return; }
        if (rank(e.rank) > rank(rankTo)) rankTo = e.rank;
    });
    // SR19: an effect with a tradition acts on the sources of that tradition (getSpellSources / innate stats read it through
    // getCustomSpellRankForTradition); the single block is raised too only when it is a real slot source of that tradition
    // (class caster or caster dedication), never the neutral placeholder block of a character with another spell source.
    const own = character.spellcasting;
    if (own && Object.keys(own.spellSlots ?? {}).length > 0) {
        const forBlock = byTradition[own.tradition];
        if (forBlock && rank(forBlock) > rank(rankTo)) rankTo = forBlock;
    }
    if (!rankTo) return character;
    const sc = character.spellcasting ?? {
        tradition: 'arcane' as const, spellcastingType: 'spontaneous' as const, keyAbility: 'int' as const,
        proficiency: 'untrained' as const, spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 },
    };
    if (rank(sc.proficiency) >= rank(rankTo)) return character;
    return { ...character, spellcasting: { ...sc, proficiency: rankTo } };
}

// ---------------------------------------------------------------------------
// HP
// ---------------------------------------------------------------------------

/** Max HP bonus: untyped add up, typed ones keep the highest per type. */
export function getCustomMaxHpBonus(character: Character): number {
    let untyped = 0;
    const typed: Record<string, number> = {};
    forEachEffect(character, 'bonus', e => {
        if (e.target !== 'max-hp') return;
        const v = resolveValue(e.value, character);
        if (e.bonusType === 'untyped') untyped += v;
        else typed[e.bonusType] = v > 0 ? Math.max(typed[e.bonusType] ?? 0, v) : Math.min(typed[e.bonusType] ?? 0, v);
    });
    return untyped + Object.values(typed).reduce((a, b) => a + b, 0);
}

/** Temporary HP each source grants, by source id (customTempHp.ts); `planned`: every source of the sheet, also those that give nothing yet. */
export function getCustomTempHp(character: Character, planned = false): Map<string, number> {
    const bySource = new Map<string, number>();
    for (const { id, effects } of planned ? collectSources(character, 'plan') : getCustomEffectSources(character)) {
        for (const e of effects) {
            const value = e.kind === 'temp-hp' ? resolveValue(e.value, character) : undefined;
            if (value !== undefined && (planned || value > 0)) bySource.set(id, Math.max(bySource.get(id) ?? 0, value));
        }
    }
    return bySource;
}

// ---------------------------------------------------------------------------
// Bonuses -> buffs
// ---------------------------------------------------------------------------

function bonusSelector(e: CustomBonusEffect): BonusSelector | null {
    switch (e.target) {
        case 'skill': return !e.skill || e.skill === 'all' ? 'skill-*' : (`skill-${slug(e.skill)}` as BonusSelector);
        case 'ability': return !e.ability || e.ability === 'all' ? 'ability-*' : (`ability-${e.ability}` as BonusSelector);
        case 'save': return !e.save || e.save === 'all' ? 'all-saves' : e.save;
        case 'perception': case 'ac': case 'initiative': case 'speed': case 'attack': case 'damage': return e.target;
        case 'spell-attack': case 'spell-dc': return e.target;
        default: return null; // max-hp is handled by recalculateHP
    }
}

const isPausedRow = (character: Character, id: string, index: number) =>
    character.pausedBuffs?.some(b => b.id === `${CUSTOM_BUFF_SOURCE_PREFIX}buff:${id}:${index}`);

/** Rebuild the same rows as applyCustomBuffs: the stored list can still be from a different level. */
export function isCustomBuffPaused(character: Character, model: NonNullable<Character['customBuffs']>[number]): boolean {
    if (!character.pausedBuffs?.length) return false;
    let hasCard = false;
    for (const [i, e] of (model.effects ?? []).entries()) {
        if (e.kind !== 'bonus' || inactiveCustomCondition(e) || (e.minLevel ?? 1) > (character.level || 1) || !bonusSelector(e) || !resolveValue(e.value, character)) continue;
        if (!isPausedRow(character, model.id, i)) return false;
        hasCard = true;
    }
    return hasCard;
}

/** A class feature has no id of its own. Use its slot for ticks only, leaving innate spells and other saved keys alone. */
function tickSourceId(src: CustomEffectSource): string {
    return src.kind === 'class' && src.copy?.startsWith('feature:')
        ? src.id.slice(0, -src.name.length) + src.copy : src.id;
}

/** Typed bonuses of custom effects as Buffs (`source` = customPack:<name>), replacing the ones of the previous pass. */
export function applyCustomBuffs(character: Character): Character {
    const buffs = (character.buffs ?? []).filter(b => !b.source?.startsWith(CUSTOM_BUFF_SOURCE_PREFIX));
    // Keep a pause across level changes. Drop it with its instance and follow its one shared clock.
    const pausedBuffs = character.pausedBuffs?.flatMap(b => {
        if (!b.id.startsWith('customPack:buff:')) return [b];
        const model = character.customBuffs?.find(m => b.id.startsWith(`customPack:buff:${m.id}:`));
        if (!model) return [];
        return [{ ...b, duration: model.duration, ownTurnEnded: model.ownTurnEnded, seenTurn: model.seenTurn }];
    });
    forEachEffect(character, 'bonus', (e, src, i) => {
        const selector = bonusSelector(e);
        if (!selector) return;
        const value = resolveValue(e.value, character);
        if (!value) return;
        // A weapon trait filter is a real filter (Buff.weaponTraits: the weapon of the Strike decides), not a note
        const traits = e.target === 'attack' || e.target === 'damage' ? weaponFilter(e.weaponTraits) : undefined;
        const condition = e.condition;
        const type: BonusType = e.bonusType === 'untyped' ? 'penalty' : e.bonusType; // 'penalty' is the stacking (untyped) kind
        const applied = src.kind === 'buff' ? character.customBuffs?.find(b => src.id === `buff:${b.id}`) : undefined;
        // Keep the original position even when a lower level hides a preceding effect.
        const id = `${CUSTOM_BUFF_SOURCE_PREFIX}${condition ? tickSourceId(src) : src.id}:${applied ? applied.effects.indexOf(e) : i}`;
        buffs.push({
            id,
            name: src.name,
            bonus: value,
            type,
            selector,
            source: `${CUSTOM_BUFF_SOURCE_PREFIX}${src.name}`,
            ...(applied?.duration !== undefined && {
                duration: applied.duration, initialDuration: applied.initialDuration,
                ownTurnEnded: applied.ownTurnEnded, seenTurn: applied.seenTurn,
            }),
            ...(condition ? { condition, nameIt: src.nameIt || src.name } : {}),
            ...(traits ? { weaponTraits: traits } : {}),
        } as Buff);
    });
    return { ...character, buffs, ...(pausedBuffs && { pausedBuffs }) };
}

// ---------------------------------------------------------------------------
// Defenses, senses, languages, size, Dex cap
// ---------------------------------------------------------------------------

// Keep the author's name even when an official source with the same name has an Italian translation.
function customDefenseSource(src: CustomEffectSource): DefenseEntrySource {
    return {
        kind: src.kind === 'buff' ? 'effect' : src.kind === 'class' ? 'feat' : src.kind,
        name: src.name,
        nameIt: src.nameIt || src.name,
    };
}

/** Resistances/weaknesses and senses of custom effects; run after the steps that rebuild them. */
export function applyCustomDefenseAndSenses(character: Character): Character {
    let updated = character;
    const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
    const situational = (condition?: string) => condition ? { conditional: true, condition } : {};

    const addDefense = (kind: 'resistance' | 'weakness') => {
        const list: Resistance[] = [];
        forEachEffect(character, kind, (e, src, i) => {
            const value = resolveValue(e.value, character);
            if (value <= 0) return;
            list.push({
                id: `derived:custom:${src.id}:${kind}:${i}`,
                type: kind === 'resistance' && e.damageType.toLowerCase() === 'all' ? 'all-damage' : cap(e.damageType), value, origin: 'derived',
                ...situational(e.condition),
                source: customDefenseSource(src),
            });
        });
        if (!list.length) return;
        if (kind === 'resistance') updated = { ...updated, resistances: [...(updated.resistances ?? []), ...list] };
        else updated = { ...updated, weaknesses: [...(updated.weaknesses ?? []), ...list] };
    };
    addDefense('resistance');
    addDefense('weakness');

    const immunities: Immunity[] = [];
    forEachEffect(character, 'immunity', (e, src, i) => {
        immunities.push({
            id: `derived:custom:${src.id}:immunity:${i}`, type: cap(e.immunityType), origin: 'derived',
            ...situational(e.condition),
            source: customDefenseSource(src),
        });
    });
    if (immunities.length) updated = { ...updated, immunities: [...(updated.immunities ?? []), ...immunities] };

    const senses: SenseDetail[] = [];
    forEachEffect(character, 'sense', (e, src) => {
        senses.push({ type: customSenseId(e.sense) ?? e.sense, acuity: e.acuity, range: e.range, source: src.name,
            ...(e.condition && { sourceIt: src.nameIt || src.name }), ...situational(e.condition) });
    });
    if (senses.length) {
        const details = [...(updated.senseDetails ?? [])];
        for (const s of senses) if (!details.some(d => d.type === s.type && !d.conditional === !s.conditional && d.condition === s.condition)) details.push(s);
        updated = { ...updated, senseDetails: details, senses: Array.from(new Set([...(updated.senses ?? []), ...details.filter(d => !d.conditional).map(d => d.type)])) };
    }

    return updated;
}

/** Languages given by custom effects: automatic like the ones of the ancestry (getLanguageChoices), so they take no slot */
export function getCustomLanguages(character: Character): string[] {
    const languages: string[] = [];
    forEachEffect(character, 'language', e => { languages.push(e.language); });
    return languages;
}

/** Size set by a custom effect (the last one wins), or undefined. */
export function getCustomSize(character: Character): CreatureSize | undefined {
    let size: CreatureSize | undefined;
    forEachEffect(character, 'size', e => { size = e.size; });
    return size;
}

/** Sum of the Max Dex Armor Cap effects (added to the equipped armor's cap). */
export function getCustomMaxDexCapBonus(character: Character): number {
    let total = 0;
    forEachEffect(character, 'max-dex-cap', e => { total += e.value; });
    return total;
}

// ---------------------------------------------------------------------------
// Spells
// ---------------------------------------------------------------------------

/** Let the shared pool project the final maximum once, including custom feats. */
export function getCustomFocusPoints(character: Character): number {
    let points = 0;
    forEachEffect(character, 'focus-point', e => { points += e.value; });
    return points;
}

/** Rebuilt with the other innate rows so their uses follow the same level and rest rules. */
export function getCustomPackInnateSpells(character: Character, legacyKeys?: Map<string, string>, plan = false): InnateSpell[] {
    const innate: InnateSpell[] = [];
    for (const src of collectSources(character, plan ? 'plan' : 'innate')) {
        let visible = 0;
        for (const [i, e] of src.effects.entries()) {
            if ((e.minLevel ?? 1) > (character.level || 1)) continue;
            const oldIndex = visible++;
            if (e.kind !== 'innate-spell' || (!plan && inactiveCustomCondition(e))) continue;
            const prefix = CUSTOM_INNATE_KEY_PREFIX + src.id + ':';
            const key = `${prefix}${i}@${src.kind}:${src.copy ?? ''}`;
            if (legacyKeys && !legacyKeys.has(key)) legacyKeys.set(key, prefix + oldIndex);
            const max = e.uses ?? 1;
            innate.push({
                spellId: e.spellId, maxUses: max, uses: max,
                source: src.name, sourceType: 'feat', itemGrantKey: key, tradition: e.tradition,
                ...(e.heightenedRank ? { heightenedRank: e.heightenedRank } : {}),
                ...(e.keyAbility ? { keyAbility: e.keyAbility } : {}),
            });
        }
    }
    return innate;
}

export function applyCustomSpellEffects(character: Character, previous: Character): Character {
    const prevFocus = previous.spellcasting?.customFocusSpells ?? [];
    const focusSpells: string[] = [];
    forEachEffect(character, 'focus-spell', e => { if (!focusSpells.includes(e.spellId)) focusSpells.push(e.spellId); });
    if (!focusSpells.length && !prevFocus.length) return character;

    const sc = character.spellcasting ?? {
        tradition: 'arcane' as const, spellcastingType: 'spontaneous' as const, keyAbility: 'int' as const,
        proficiency: 'untrained' as const, spellSlots: {}, knownSpells: [], focusPool: { current: 0, max: 0 },
    };
    let focus = (sc.focusSpells ?? []).filter(id => !prevFocus.includes(id) || focusSpells.includes(id));
    for (const id of focusSpells) if (!focus.includes(id)) focus = [...focus, id];
    return {
        ...character,
        spellcasting: {
            ...sc,
            focusSpells: focus,
            customFocusSpells: focusSpells,
        },
    };
}

// ---------------------------------------------------------------------------
// Speed
// ---------------------------------------------------------------------------

type OtherMove = 'swim' | 'fly' | 'climb' | 'burrow';

/** Always-on Speed bonuses (land), typed for stacking ('untyped' adds up). */
export function getCustomSpeedModifiers(character: Character): Array<{ type: string; value: number }> {
    const out: Array<{ type: string; value: number }> = [];
    forEachEffect(character, 'bonus', e => {
        if (e.target !== 'speed' || e.condition) return;
        const value = resolveValue(e.value, character);
        if (value) out.push({ type: e.bonusType, value });
    });
    return out;
}

/** Keep free-text grants separate from the candidates for each permanent Speed. */
export function getCustomSpeedGrants(character: Character) {
    const grants: Array<{ type: OtherMove; value: number | 'land'; source: string; sourceIt: string; condition?: string }> = [];
    forEachEffect(character, 'speed', (e, src) => {
        grants.push({ type: e.move, value: e.value, source: src.name, sourceIt: src.nameIt || src.name, condition: e.condition });
    });
    return grants;
}

// ---------------------------------------------------------------------------
// Extra weapon damage
// ---------------------------------------------------------------------------

/** Free text is a literal restriction, never a wildcard or a Foundry predicate. */
function weaponFilter(names?: string[]): string[] | undefined {
    return names?.length ? names.map(customTrait) : undefined;
}

/** Always-on extra damage dice for a Strike whose weapon has `weaponTraits` (entries with a trait filter need the weapon). */
export function getCustomExtraDamageDice(character: Character, weaponTraits?: string[]): Array<{ name: string; dice: string; damageType: string }> {
    const out: Array<{ name: string; dice: string; damageType: string }> = [];
    forEachEffect(character, 'extra-damage', (e, src) => {
        if (e.condition) return;
        const traits = weaponFilter(e.weaponTraits);
        if (!weaponTraitsMatch(traits, weaponTraits)) return;
        out.push({ name: src.name, dice: `${e.diceNumber}d${e.die}`, damageType: e.damageType });
    });
    return out;
}

/** The weapon card checks the same filter as for always-on dice. */
export function getCustomOptionalModifiers(character: Character): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    forEachEffect(character, 'extra-damage', (e, src, i) => {
        if (!e.condition) return;
        const traits = weaponFilter(e.weaponTraits);
        out.push({
            id: `customPack:${tickSourceId(src)}:${i}`, name: src.name, bonus: 0, dice: `${e.diceNumber}d${e.die}`, diceType: e.damageType,
            bonusType: 'untyped', selectors: ['damage'], conditions: [e.condition], source: src.name, sourceIt: src.nameIt || src.name,
            ...(traits ? { weaponTraits: traits } : {}),
        });
    });
    return out;
}
