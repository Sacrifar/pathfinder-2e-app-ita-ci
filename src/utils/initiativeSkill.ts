import type { Character } from '../types/character';
import { getActiveFeats } from './featSlotUsage';
import type { DiceRoll } from '../types/dice';
import { getClassIdByName } from '../data/classMetadata';
import { skills as skillDefinitions } from '../data/skills';
import { getLoreNameFromId, getLoreNameIt, getSkillNameEn } from '../data/translations';
import type { ExistingBonuses } from './optionalRollStore';
import { computeAbpSkillPotency } from './characterChoices';
import { getABPBonuses } from './pf2e-math';
import { NO_CONDITION_PENALTY, calculateConditionPenalties, getConditionSlug, getEffectiveConditions, getPerceptionPenaltyParts, getSkillPenaltyParts } from './conditionModifiers';
import { hasParagonBenefit } from './thaumaturgeImplement';
import { hasAvengerRacket } from './rogueAvenger';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getBackgrounds } from '../data/pf2e-loader';
import { initiativeSelector } from './initiativeStatistic';

export interface InitiativeSkillValue {
    id: string;
    name: string;
    modifier: number;
    proficiency?: string;
    breakdown?: { item: number };
    ability?: Character['skills'][number]['ability'];
}

export interface InitiativeSkillOption {
    id: string;
    source: string;
}

/** Sources that allow their skill with nothing to confirm at the table */
export const INITIATIVE_SOURCES_WITHOUT_REQUIREMENTS = new Set(['initiative.source.soloDancer', 'initiative.source.escapedFromTime']);

const slug = (value: string) => value.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Selected feats above the current builder level are retained, but grant no options. */
export function hasInitiativeFeat(character: Character, id: string, rawId: string): boolean {
    return getActiveFeats(character).some(f => f.level <= character.level && (f.featId === id || f.featId === rawId));
}

export const hasBattlePlanner = (c: Character) => hasInitiativeFeat(c, 'battle-planner', 'qvLcZGsV0HP2O0CG');

function canChooseParagonTome(character: Character): boolean {
    // The class, first or (Dual Class) second: its view holds the first implement
    const thaumaturge = classViewOf(character, 'Thaumaturge');
    // The implement tracker does not store which implement received the paragon benefit.
    // The UI confirmation explicitly includes that choice, as well as holding the tome.
    return !!thaumaturge && hasParagonBenefit(thaumaturge, 'tome');
}

/**
 * Has the Surprise Attack of the first round (Deception or Stealth for initiative: foes that have not acted are off-guard to you)?
 * Rogue: the Surprise Attack CLASS FEATURE (class-features/surprise-attack.json, not a feat), except the Avenger racket, which replaces it with Hunt Prey;
 * Assassin: the archetype FEAT of the same name; Rogue Dedication: "You gain a skill feat and the rogue's Surprise Attack class feature" (only while the
 * Dedication is active: hasInitiativeFeat reads the active feats, so a Dedication in an archetype slot with Free Archetype off does not count).
 */
export function hasSurpriseAttack(character: Character): boolean {
    return (hasClassFeatureOf(character, 'Rogue') && !hasAvengerRacket(character)) ||hasInitiativeFeat(character, 'surprise-attack', 'io6eJGrw701WbmYe')
        || hasInitiativeFeat(character, 'rogue-dedication', 'bCWieNDC1CD35tin');
}

/** Availability is contextual: choosing a source confirms its requirements for this encounter. */
export function getInitiativeSkills(character: Character): InitiativeSkillOption[] {
    const options: InitiativeSkillOption[] = [{ id: 'perception', source: 'initiative.source.default' }];
    const add = (id: string, source: string) => {
        if (!options.some(o => o.id === id)) options.push({ id, source });
    };
    const addLore = (name: string, source: string) => {
        const skill = character.skills.find(s => slug(s.name) === slug(name));
        if (skill) add(slug(skill.name), source);
    };
    // Avoid Notice is available to every character, regardless of class or training.
    add('stealth', 'initiative.source.avoidNotice');
    if (hasSurpriseAttack(character)) {
        add('deception', 'initiative.source.surpriseAttack');
    }
    if (character.initiativeContext === 'duel') {
        add('deception', 'initiative.source.duel');
        add('intimidation', 'initiative.source.duel');
    }
    const commanderId = getClassIdByName('Commander');
    const commander = !!commanderId && (character.classId === commanderId || (character.variantRules?.dualClass && character.secondaryClassId === commanderId));
    // Warfare Expertise is a Commander CLASS FEATURE (level 3, class-features/warfare-expertise.json), never a feat in `feats`
    if (commander && character.level >= 3) {
        addLore('Warfare Lore', 'initiative.source.warfare');
    }
    if (hasBattlePlanner(character)) addLore('Warfare Lore', 'initiative.source.battlePlan');
    if (hasInitiativeFeat(character, 'dueling-acumen', 'Y2Tb87cd2P3WAa5j')) addLore('Dueling Lore', 'initiative.source.duelingLore');
    if (hasInitiativeFeat(character, 'swift-tracker', 'c5ns35FLvvxjimuH')) add('survival', 'initiative.source.tracking');
    if (hasInitiativeFeat(character, 'solo-dancer', '0Rr1uS9pmYa5j9f9')) add('performance', 'initiative.source.soloDancer');
    // Background: «You can always choose to roll Occultism for initiative»
    if (getBackgrounds().find(b => b.id === character.backgroundId)?.name === 'Escaped from Time') add('occultism', 'initiative.source.escapedFromTime');
    if (canChooseParagonTome(character)) addLore('Esoteric Lore', 'initiative.source.tome');
    if (character.initiativeContext === 'gm') {
        for (const skill of skillDefinitions.filter(s => s.id !== 'lore')) add(skill.id, 'initiative.source.gm');
        for (const skill of character.skills.filter(s => /\blore$/i.test(s.name) && slug(s.name) !== 'lore')) add(slug(skill.name), 'initiative.source.gm');
    }
    return options.map(option => {
        if (character.initiativeContext === 'gm') return { ...option, source: 'initiative.source.gm' };
        if (option.id === 'warfare-lore' && character.initiativeUseBattlePlan && hasBattlePlanner(character)) return { ...option, source: 'initiative.source.battlePlan' };
        if (character.initiativeContext === 'duel' && ['deception', 'intimidation'].includes(option.id)) return { ...option, source: 'initiative.source.duel' };
        return option;
    });
}

export function getSelectedInitiativeSkill(character: Character): string {
    const selected = character.initiativeSkill || 'perception';
    return getInitiativeSkills(character).some(o => o.id === selected) ? selected : 'perception';
}

export function getInitiativeReadiness(character: Character, skill: string): { canRoll: boolean; prepared: boolean } {
    const source = getInitiativeSkills(character).find(o => o.id === skill)?.source;
    const prepared = skill === 'warfare-lore' && hasBattlePlanner(character) && character.initiativeUseBattlePlan === true;
    return {
        prepared,
        canRoll: !!source && (skill === 'perception' || INITIATIVE_SOURCES_WITHOUT_REQUIREMENTS.has(source) || character.initiativeRequirementsMet === true)
            && (source !== 'initiative.source.battlePlan' || prepared)
            && (!prepared || Number.isInteger(character.initiativePreparedTotal)),
    };
}

/** A prepared result has no new d20: retain its exact total without applying bonuses a second time. */
export function createManualInitiativeRoll(skill: string, modifier: number, total: number, label: string, identity: { id: string; timestamp: number }, d20?: number, labelParts?: DiceRoll['labelParts']): DiceRoll {
    return {
        ...identity, ...(labelParts ? { labelParts } : {}), kind: 'initiative', initiativeSkill: skill, label, manual: true,
        formula: d20 === undefined ? String(total) : `1d20${modifier >= 0 ? '+' : ''}${modifier}`,
        total, modifier: d20 === undefined ? 0 : modifier,
        rolls: d20 === undefined ? [] : [{ count: 1, sides: 20, results: [d20], total: d20 }],
        isCritSuccess: d20 === 20, isCritFailure: d20 === 1,
    };
}

/** Old session rolls omit the field. Lore names use the same translations as the sheet. */
export function getInitiativeSkillName(id: string | undefined, language: string): string {
    if (!id || id === 'perception') return language === 'it' ? 'Percezione' : 'Perception';
    const definition = skillDefinitions.find(s => s.id === id || s.id === id.toLowerCase());
    if (definition) return language === 'it' ? definition.nameIt : definition.name;
    const name = getLoreNameFromId(id);
    return language === 'it' ? getLoreNameIt(name) ?? name : getSkillNameEn(name);
}

/** Prefixes of the buffs the recalculation derives from a source of the sheet (never the ones added by hand). */
const DERIVED_BUFF_SOURCE = /^(effect|feat|classFeature|equipment|customPack):|^alchemist:physical-mutagen$/;

/**
 * One modifier that names both the statistic and initiative (Daydream Trance: «Perception checks and initiative rolls») becomes one buff per
 * selector and counts once: the initiative one is the twin of a buff of the statistic with the same source, type and number.
 */
const isTwinOf = (initiative: Character['buffs'][number], base: Character['buffs']) => DERIVED_BUFF_SOURCE.test(initiative.source ?? '')
    && base.some(b => b.source === initiative.source && b.type === initiative.type && b.bonus === initiative.bonus);

/**
 * Initiative buffs whose text asks for a Perception initiative. Battlefield Surveyor: «Perception checks for initiative» (a buff only in an old save).
 * Overwatch field: «When you roll Perception for initiative, you and allies within your overwatch field receive a +2 circumstance bonus»; the Foundry
 * effect (library entry and the feat's aura) has no predicate. The other Perception-only bonuses are ticks on the `initiative-perception` selector.
 */
const PERCEPTION_ONLY_INITIATIVE = new Set([
    'classFeature:Battlefield Surveyor', 'feat:Overwatch Dedication', 'feat:Wide Overwatch', 'effect:Overwatch Field',
]);

/** Reuse the sheet's already calculated skill totals (armor, conditions, proficiency and items included). */
export function getInitiativeCheck(character: Character, perception: number, skills: InitiativeSkillValue[], selected = getSelectedInitiativeSkill(character)) {
    const skill = skills.find(s => slug(s.id) === selected || slug(s.name) === selected);
    const id = selected === 'perception' || !skill ? 'perception' : selected;
    const selector = id === 'perception' ? 'perception' : `skill-${id}`;
    const base = id === 'perception' ? perception : skill!.modifier;
    const baseBuffs = (character.buffs || []).filter(b => {
        if (b.condition) return false;
        if (b.selector === selector || (id !== 'perception' && b.selector === `skill-${skill!.id.toLowerCase()}`)) return true;
        if (id === 'perception') return false;
        return b.selector === 'skill-check' || (b.selector === 'lore-skill-check' && id.endsWith('-lore'))
            // Only Untrained Improvisation's "skill-*" buff is restricted to untrained skills (same rule as calculateSkills);
            // any other "skill-*" buff (Heroism) is already inside skill.modifier for every skill
            || (b.selector === 'skill-*' && (b.source !== 'feat:Untrained Improvisation' || skill?.proficiency === 'untrained'));
    });
    const initiativeBuffs = (character.buffs || []).filter(b => (b.selector === 'initiative' || b.selector === initiativeSelector(id)) && !b.condition
        && !(id !== 'perception' && PERCEPTION_ONLY_INITIATIVE.has(b.source ?? ''))
        && !isTwinOf(b, baseBuffs));
    if (id === 'esoteric-lore' && character.initiativeContext !== 'gm' && character.initiativeRequirementsMet && canChooseParagonTome(character)) {
        initiativeBuffs.push({ id: 'initiative:paragon-tome', name: 'Paragon Benefit (Tome)', source: 'initiative:paragon-tome', type: 'circumstance', selector: 'initiative', bonus: 3 });
    }
    // Deafened: «You take a –2 status penalty to Perception checks for initiative» (Player Core): always, so it is in the number and not a tick
    if (id === 'perception' && getEffectiveConditions(character).some(c => getConditionSlug(c.id) === 'deafened')) {
        initiativeBuffs.push({ id: 'initiative:deafened', name: 'Deafened', source: 'initiative:deafened', type: 'status', selector: 'initiative', bonus: -2 });
    }
    const abpItem = character.variantRules?.automaticBonusProgression
        ? id === 'perception' ? getABPBonuses(character.level).perception : computeAbpSkillPotency(character.level, character.abpSkillChoices)[skill!.id.toLowerCase()] ?? 0
        : 0;
    const intrinsicItem = Math.max(abpItem, skill?.breakdown?.item ?? 0);
    const existingBonuses: ExistingBonuses = [...baseBuffs, ...initiativeBuffs].map(b => ({ ...b, selector: 'initiative' }));
    if (intrinsicItem) existingBonuses.push({ type: 'item', bonus: intrinsicItem, selector: 'initiative' });
    let modifier = base;
    const conditions = calculateConditionPenalties(getEffectiveConditions(character));
    // Condition penalty split by type: the status part and a buff's status penalty never add up (worst applies)
    const condition = id === 'perception' ? getPerceptionPenaltyParts(conditions) : skill?.ability ? getSkillPenaltyParts(skill.ability, conditions) : NO_CONDITION_PENALTY;
    if (condition.status < 0) existingBonuses.push({ type: 'status', bonus: condition.status, selector: 'initiative' });
    if (condition.other < 0) existingBonuses.push({ type: 'circumstance', bonus: condition.other, selector: 'initiative' });
    for (const type of ['status', 'circumstance', 'item']) {
        const existing = Math.max(type === 'item' ? intrinsicItem : 0, ...baseBuffs.filter(b => b.type === type && b.bonus > 0).map(b => b.bonus));
        const extra = Math.max(0, ...initiativeBuffs.filter(b => b.type === type && b.bonus > 0).map(b => b.bonus));
        modifier += Math.max(0, extra - existing);
        // Typed penalties from the skill and initiative describe the same check: use the worse one.
        // The base modifier (sheet skill or Perception) already stacks its buffs and the condition per type: worst applies.
        const basePenalties = baseBuffs.filter(b => b.type === type && b.bonus < 0).map(b => b.bonus);
        const basePenalty = Math.min(0, ...basePenalties, type === 'status' ? condition.status : type === 'circumstance' ? condition.other : 0);
        const initPenalty = Math.min(0, ...initiativeBuffs.filter(b => b.type === type && b.bonus < 0).map(b => b.bonus));
        modifier += Math.min(basePenalty, initPenalty) - basePenalty;
    }
    modifier += initiativeBuffs.filter(b => !['status', 'circumstance', 'item'].includes(b.type) && !baseBuffs.includes(b)).reduce((sum, b) => sum + b.bonus, 0);
    return { skill: id, modifier, selectors: ['initiative', initiativeSelector(id), selector], existingBonuses };
}
