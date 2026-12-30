/**
 * Barbarian feats that are actions with their own numbers (the Foundry data only has the text):
 *  - Dragon's Rage Breath (6, Dragon Instinct): 30-ft cone, level d6 of the dragon's breath type, basic Reflex vs class DC,
 *    once per 10 minutes (manual flag `barbarianBreathUsed`, cleared by the player).
 *  - Elemental Explosion (6, Elemental Instinct): 15-ft emanation, level d8 of the type chosen for elemental rage,
 *    basic Reflex vs class DC, once per Rage (flag `activeRage.explosionUsed`, gone with the Rage).
 *  - Spirit's Wrath (12, Spirit Instinct): wisp melee attack within 120 ft, martial proficiency + Str + 2 item bonus,
 *    4d8 + Con spirit damage (no Rage / specialization damage), critical: double and Frightened 1, shares the MAP.
 * The Strike/save is rolled at the table: the sheet gives damage, DC and attack bonus and tracks the use.
 */
import type { Character } from '../types/character';
import { getAbilityModifier } from './pf2e-math';
import { getProficiencyBonusForRank } from './proficiencyBonus';
import { calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { DRAGON_INSTINCT_DAMAGE, getRageDamageType, getRageInstinct, isRaging } from './barbarianRage';
import { hasBarbarianFeat } from './barbarianFeatEffects';
import { aggregateTypedModifiers, calculateConditionPenalties, getAbilityStatusPenalty, getEffectiveConditions } from './conditionModifiers';

export type RageBlastId = 'dragons-rage-breath' | 'elemental-explosion' | 'spirits-wrath';

export interface RageBlast {
    id: RageBlastId;
    kind: 'save' | 'attack';
    /** Damage expression, e.g. "6d6" or "4d8+3" */
    damage: string;
    damageType: string;
    /** Area text for saves ("30-ft cone"); range text for attacks ("120 ft") */
    area: string;
    areaIt: string;
    /** Class DC for the basic Reflex save */
    dc?: number;
    /** Attack modifier of the wisp */
    attackBonus?: number;
    /** The limited use is spent (always false for Spirit's Wrath) */
    used: boolean;
    /** Available now (Explosion needs an active Rage) */
    available: boolean;
}

/** The Barbarian's class DC, also as the Dual Class second class (classFeatureOf.ts). */
function barbarianClassDC(character: Character): number | undefined {
    return calculateClassDCWithConditions(viewForClass(character, 'Barbarian'), ['str'])?.value;
}

function martialProficiencyBonus(character: Character): number {
    const entry = character.weaponProficiencies?.find(p => p.category === 'martial');
    return getProficiencyBonusForRank(entry?.proficiency, character.level || 1, character.variantRules?.proficiencyWithoutLevel);
}

/**
 * Spirit's Wrath: the wisp "applies the same circumstance and status bonuses and penalties that you have" (attack and damage).
 * Only status and circumstance entries count (the +2 item bonus is fixed; Rage and specialization damage are excluded);
 * for each type the best bonus and the worst penalty apply. Conditional buffs and weapon-filtered ones are not part of it.
 */
function wispBuffEntries(character: Character, selector: 'attack' | 'damage') {
    return (character.buffs ?? [])
        .filter(b => b.selector === selector && !b.condition && !b.weaponTraits?.length && (b.type === 'status' || b.type === 'circumstance'))
        .map(b => ({ type: b.type, value: b.bonus }));
}

/** Attack modifier of the wisp from buffs and conditions: Str-based status penalties (Frightened, Sickened, Enfeebled) and circumstance ones. */
export function getWispAttackModifier(character: Character): number {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const conditionStatus = getAbilityStatusPenalty('str', penalties);
    return aggregateTypedModifiers([
        ...wispBuffEntries(character, 'attack'),
        { type: 'status', value: conditionStatus },
        { type: 'circumstance', value: penalties.attack },
    ]);
}

/** Damage modifier of the wisp from status/circumstance buffs (the damage is Con-based, so Enfeebled does not apply). */
export function getWispDamageModifier(character: Character): number {
    return aggregateTypedModifiers(wispBuffEntries(character, 'damage'));
}

export function getRageBlasts(character: Character): RageBlast[] {
    const instinct = getRageInstinct(character, 'choice');
    const level = Math.max(1, character.level || 1);
    const out: RageBlast[] = [];

    if (instinct === 'dragon' && hasBarbarianFeat(character, 'dragon\'s-rage-breath')) {
        const type = DRAGON_INSTINCT_DAMAGE[character.barbarianInstinctChoice?.dragonType ?? ''] ?? '';
        out.push({
            id: 'dragons-rage-breath', kind: 'save', damage: `${level}d6`, damageType: type, area: '30-ft cone', areaIt: 'cono di 9 m',
            // the feat has the rage trait: it can only be used while raging (Player Core 2, «You must be raging to use abilities with the rage trait»)
            dc: barbarianClassDC(character), used: !!character.barbarianBreathUsed, available: isRaging(character),
        });
    }
    if (instinct === 'elemental' && hasBarbarianFeat(character, 'elemental-explosion')) {
        out.push({
            id: 'elemental-explosion', kind: 'save', damage: `${level}d8`, damageType: getRageDamageType(character, ''), area: '15-ft emanation', areaIt: 'emanazione di 4,5 m',
            dc: barbarianClassDC(character), used: !!character.activeRage?.explosionUsed, available: isRaging(character),
        });
    }
    if (instinct === 'spirit' && hasBarbarianFeat(character, 'spirit\'s-wrath')) {
        const flat = getAbilityModifier(character.abilityScores.con) + getWispDamageModifier(character);
        out.push({
            id: 'spirits-wrath', kind: 'attack', damage: `4d8${flat >= 0 ? '+' : ''}${flat}`, damageType: 'spirit', area: '120 ft', areaIt: '36 m',
            attackBonus: martialProficiencyBonus(character) + getAbilityModifier(character.abilityScores.str) + 2 + getWispAttackModifier(character),
            used: false, available: isRaging(character), // rage trait: only while raging
        });
    }
    return out;
}

/** Spend or restore the use of a limited blast. Pure. */
export function setRageBlastUsed(character: Character, id: RageBlastId, used: boolean): Character {
    const updatedAt = new Date().toISOString();
    if (id === 'dragons-rage-breath') return { ...character, barbarianBreathUsed: used || undefined, updatedAt };
    if (id === 'elemental-explosion' && character.activeRage) {
        return { ...character, activeRage: { ...character.activeRage, explosionUsed: used || undefined }, updatedAt };
    }
    return character;
}
