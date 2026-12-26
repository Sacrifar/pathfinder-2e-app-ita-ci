import { restCustomTempHp } from './customTempHp';
import { getAbilityModifier } from './pf2e-math';
import type { Buff, Character } from '../types/character';
import { getFeatById } from '../data';
import { clearRageTempHpLock } from './rageTempHp';
import { stopRaging } from './barbarianRage';
import { endPsycheOnRest } from './psychicActions';
import { endTimedFormsOnRest } from './druidWildShapeBattleForm';
import { endUntilTurnStartEffects, tickItemToggles } from './turnEffects';
import { endCompanionSupport } from './companionSupportState';
import { setSituationToggle } from './situationalToggles';
import { consumeStratagem } from './investigatorDeviseStratagem';
import { STRIKE_TRAIT_TOGGLES } from './strikeTraitToggles';
import { IMPULSE_STANCE_TOGGLE_ATOMS } from './impulseStanceEffects';
import { applyLongRestToConditions, endWoundedAtFullHP } from './conditionModifiers';
import { classCompanionPets } from './classCompanionPets';
import { calculateCompanionStats, calculateFamiliarStats, isAnimalCompanionPet, isFamiliarPet } from './petStats';
import { mapMinionStates } from './minionStates';

/** Before recalculating the night's healing: some states affect conditions and maximum HP.
 * The Guardian's stored stance and protected ally stay with the selection (CharacterSheetPage.provocazione). */
export function endEncounterStatesOnRest(character: Character): Character {
    let c = endTimedFormsOnRest(clearRageTempHpLock(stopRaging(character)));
    c = endPsycheOnRest(endUntilTurnStartEffects(endCompanionSupport(tickItemToggles(c))));
    if (c.swashbucklerPanache?.hasPanache) c = setSituationToggle(c, 'self:effect:panache', false);
    if (c.magusHybridStudy?.cascadeActive || c.activeMagusStance) c = setSituationToggle(c, 'self:effect:arcane-cascade', false);
    if (c.investigatorDeviseStratagem?.isActive) c = consumeStratagem(c);
    if (c.activeFighterStance) c = { ...c, activeFighterStance: null };
    if (c.activeMonkStance) c = { ...c, activeMonkStance: undefined };
    if (c.shieldState?.raised) c = { ...c, shieldState: { ...c.shieldState, raised: false } };
    if (c.exemplarIkons?.epithetReady) c = { ...c, exemplarIkons: { ...c.exemplarIkons, epithetReady: false } };
    if (c.witchHexCasting) c = { ...c, witchHexCasting: undefined };
    if (c.runesmithData?.traced?.length) c = { ...c, runesmithData: { ...c.runesmithData, traced: [] } };
    if (c.commanderTactics?.drilledReactionsGiven) c = { ...c, commanderTactics: { ...c.commanderTactics, drilledReactionsGiven: 0 } };
    if (c.animistApparitions?.circleOfSpiritsUsed || c.animistApparitions?.relinquishControlActive) {
        c = { ...c, animistApparitions: { ...c.animistApparitions, circleOfSpiritsUsed: false, relinquishControlActive: false } };
    }
    if (c.activeToggles?.length) {
        const kept = c.activeToggles.filter(atom => {
            if (/^(self:)?stance:/.test(atom) || atom === 'deflecting-wave' || Object.values(IMPULSE_STANCE_TOGGLE_ATOMS).some(a => a === atom)) return false;
            if (STRIKE_TRAIT_TOGGLES.some(t => t.singleUse && t.slug === atom)) return false;
            return !getFeatById(atom.replace(/^self:effect:/, ''))?.traits.includes('stance');
        });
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
