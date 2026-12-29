import { restCustomTempHp } from './customTempHp';
import { getAbilityModifier } from './pf2e-math';
import type { Buff, Character, Pet } from '../types/character';
import { getAnimalCompanionById } from '../data/pets';
import { clearRageTempHpLock } from './rageTempHp';
import { stopRaging } from './barbarianRage';
import { endPsycheOnRest } from './psychicActions';
import { endTimedFormsOnRest } from './druidWildShapeBattleForm';
import { endEncounterClassStates, endUntilTurnStartEffects, tickItemToggles } from './turnEffects';
import { endCompanionSupport } from './companionSupportState';
import { consumeStratagem } from './investigatorDeviseStratagem';
import { endsOnLongRest } from './situationalDuration';
import { applyLongRestToConditions, endWoundedAtFullHP } from './conditionModifiers';
import { classCompanionPets } from './classCompanionPets';
import { calculateCompanionStats, calculateFamiliarStats, isAnimalCompanionPet, isFamiliarPet } from './petStats';
import { mapMinionStates } from './minionStates';
import { healCompanion } from './animalCompanion';
import { healedMinionConditions } from './minionStateUpdate';

/** Before recalculating the night's healing: some states affect conditions and maximum HP. */
export function endEncounterStatesOnRest(character: Character): Character {
    let c = endEncounterClassStates(endTimedFormsOnRest(clearRageTempHpLock(stopRaging(character))));
    c = endPsycheOnRest(endUntilTurnStartEffects(endCompanionSupport(tickItemToggles(c))));
    // Hunt Prey lasts through encounters, until the next daily preparations (including the Avenger's prey).
    if (c.rangerHuntPrey?.prey.length) c = { ...c, rangerHuntPrey: { ...c.rangerHuntPrey, prey: [] } };
    if (c.investigatorDeviseStratagem?.isActive) c = consumeStratagem(c);
    if (c.shieldState?.raised) c = { ...c, shieldState: { ...c.shieldState, raised: false } };
    if (c.exemplarIkons?.epithetReady) c = { ...c, exemplarIkons: { ...c.exemplarIkons, epithetReady: false } };
    if (c.witchHexCasting) c = { ...c, witchHexCasting: undefined };
    if (c.runesmithData?.traced?.length) c = { ...c, runesmithData: { ...c.runesmithData, traced: [] } };
    if (c.commanderTactics?.drilledReactionsGiven) c = { ...c, commanderTactics: { ...c.commanderTactics, drilledReactionsGiven: 0 } };
    if (c.animistApparitions?.circleOfSpiritsUsed || c.animistApparitions?.relinquishControlActive) {
        c = { ...c, animistApparitions: { ...c.animistApparitions, circleOfSpiritsUsed: false, relinquishControlActive: false } };
    }
    if (c.activeToggles?.length) {
        const kept = c.activeToggles.filter(atom => !endsOnLongRest(atom, c.level));
        if (kept.length !== c.activeToggles.length) c = { ...c, activeToggles: kept };
    }
    return c;
}

/** The eidolon shares the master's pool, including the HP just regained. Never substitute that pool for an unknown pet. */
export function restMinionConditions(character: Character): Character {
    if (!character.minionStates) return character;
    const pets = [...classCompanionPets(character), ...(character.pets ?? [])];
    return mapMinionStates(character, (view, id) => {
        const conditions = applyLongRestToConditions(view.conditions);
        const pet = pets.find(p => p.id === id);
        const hp = pet && (isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character)?.hitPoints
            : isFamiliarPet(pet) ? calculateFamiliarStats(pet, character).hitPoints
            : pet.type === 'eidolon' ? character.hitPoints : undefined);
        return { ...view, conditions: hp ? endWoundedAtFullHP(conditions, hp) : conditions };
    });
}

/** Remaster Long Rest: regain Con modifier x level HP (minimum 1 x level). */
export function calculateLongRestHealing(conScore: number, level: number): number {
    const lvl = Math.max(1, level || 1);
    return Math.max(1, getAbilityModifier(conScore)) * lvl;
}

/** HP after a long rest, capped at max. Temporary HP is handled by the caller. */
export function applyLongRestHP(current: number, max: number, conScore: number, level: number, healingMultiplier = 1, healingAddend = 0): number {
    // `healingAddend` (Hillock Halfling: «add your level to the Hit Points regained», ActiveEffectLike `hp.recoveryAddend`) comes after the multiplier
    return Math.min(max, Math.max(0, current) + calculateLongRestHealing(conScore, level) * Math.max(1, healingMultiplier) + Math.max(0, healingAddend));
}

/** Hit points after a long rest. Temporary HP are kept (they last for their own duration). */
export function applyLongRestToHitPoints<T extends { current: number; max: number; temporary?: number; dormantCurrent?: number }>(hp: T, conScore: number, level: number, healingMultiplier = 1, healingAddend = 0) {
    // The HP parked while the level was lower (dormantCurrent) are old damage: a rest heals from the current HP, so they are dropped.
    // So is the damage remembered for hidden Custom Pack temporary HP
    const { dormantCurrent: _parked, ...rest } = restCustomTempHp(hp);
    return {
        ...rest,
        current: applyLongRestHP(hp.current, hp.max, conScore, level, healingMultiplier, healingAddend),
        max: hp.max,
        temporary: hp.temporary ?? 0,
    };
}

/** Buffs with a duration (or lasting until daily preparations) are temporary effects and expire; permanent ones stay. */
export function expireTemporaryBuffs<T extends Pick<Buff, 'duration' | 'expiry'>>(buffs: T[] | undefined): T[] {
    return (buffs || []).filter(b => (b.duration === undefined || b.duration === null) && b.expiry !== 'daily');
}

/** The preview and the saved HP use the same level, current maximum and companion's own Con modifier.
 * The master's Fast Recovery and Hillock Halfling only affect the master. */
export function restCompanions(character: Character) {
    const recoveries: { pet: Pet; before: number; after: number; max: number; typeName?: string; typeNameIt?: string }[] = [];
    const level = Math.max(1, character.level || 1);
    let updated = character;
    for (const pet of [...classCompanionPets(character), ...(character.pets ?? [])]) {
        // Without stored HP the card starts at full health, including on older sheets.
        if (!(isAnimalCompanionPet(pet) || isFamiliarPet(pet)) || !pet.data) continue;
        if (!pet.data.hitPoints && !character.minionStates?.[pet.id]?.conditions?.length) continue;
        const animal = isAnimalCompanionPet(pet) ? calculateCompanionStats(pet, character) : undefined;
        const hp = animal?.hitPoints ?? (isFamiliarPet(pet) ? calculateFamiliarStats(pet, character).hitPoints : undefined);
        if (!hp) continue;
        if (hp.current >= hp.max) {
            updated = { ...updated, ...healedMinionConditions(updated, pet.id, hp.current, hp, true) };
            continue;
        }
        const after = Math.min(hp.max, hp.current + level * Math.max(1, animal?.attributes.con ?? 1));
        const type = isAnimalCompanionPet(pet) ? getAnimalCompanionById(pet.data.companionType) : undefined;
        recoveries.push({ pet, before: hp.current, after, max: hp.max, typeName: type?.name, typeNameIt: type?.nameIt });
        const source = isAnimalCompanionPet(pet) && pet.data.classSource;
        if (source) {
            updated = { ...updated, ...healCompanion(updated, source, after - hp.current, true) };
        } else {
            const hitPoints = { current: after, max: hp.max };
            updated = { ...updated, ...healedMinionConditions(updated, pet.id, hp.current, hitPoints, true),
                pets: updated.pets.map(p => p === pet ? { ...p, data: { ...p.data, hitPoints } } : p) };
        }
    }
    return { updated, recoveries };
}
