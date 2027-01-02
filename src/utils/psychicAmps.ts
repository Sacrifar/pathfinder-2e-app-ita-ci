/**
 * Psychic psi cantrips and amps.
 * - the 3 psi cantrips of the conscious mind and the granted spells (by rank) join the repertoire (see classSpellExtras);
 * - an amp costs 1 Focus Point as a free action (Strain Mind: 4 x rank Hit Points with 0 Focus Points, once per hour);
 * - alternate amps from feats replace the standard amp entry of a cantrip;
 * - Unleash Psyche gives a status bonus to spell damage of double the spell rank.
 * The amp is "prepared" in character.psychicAmpTracking.activeAmp until the cantrip is cast.
 */

import type { Character, Buff, RestrictedSlot } from '../types/character';
import { addBuffToCharacter } from './customBuff';
import { getSpells, getFeats } from '../data';
import { getClassNameById } from '../data/classSpecializations';
import { getPsychicConsciousMind, getPsiCantrips } from './psychicConsciousMind';
import { getEffectiveFeats } from './featSlotUsage';
import { classViewOf, hasClassFeatureOf } from './classFeatureOf';
import { getArchetypePsiCantrips, hasPsiDevelopment, hasPsychicDedication } from './psychicArchetype';
import { isPsycheUnleashed } from './psychicUnleashPsyche';
import { getAutoHeightenRank } from './spellRanks';
import {
    ALTERNATE_AMPS, getAlternateAmp, getStandardAmp,
    type AlternateAmp, type AlternateAmpId, type AmpNumeric, type StandardAmp,
} from './psychicAmpData';

export type AmpKind = 'standard' | AlternateAmpId | 'strain-mind';

export const STRAIN_MIND_COOLDOWN_MS = 60 * 60 * 1000;

export function isPsychic(character: Character): boolean {
    return !!character.classId && getClassNameById(character.classId) === 'Psychic';
}

/** Rank of a psi cantrip (automatic heightening: half the level rounded up). */
export function getPsiCantripRank(character: Character): number {
    return getAutoHeightenRank(character.level);
}

let nameToSpell: Map<string, ReturnType<typeof getSpells>[number]> | null = null;
function spellByName(name: string) {
    if (!nameToSpell) {
        nameToSpell = new Map();
        for (const sp of getSpells()) {
            const k = sp.name.toLowerCase();
            if (!sp.isRitual && !nameToSpell.has(k)) nameToSpell.set(k, sp);
        }
    }
    return nameToSpell.get(name.toLowerCase());
}

export function slugifySpellName(name: string): string {
    return name.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** Whether the character has a feat (slug or Foundry _id) at or below the current level. */
export function hasPsychicFeat(character: Character, slug: string): boolean {
    const raw = getFeats().find(f => f.id === slug)?.rawId;
    return getEffectiveFeats(character).some(f => f.featId === slug || (!!raw && f.featId === raw));
}

// ============================================
// Repertoire
// ============================================

export interface PsiCantripInfo {
    name: string;
    slug: string;
    spellId?: string;
    amp?: StandardAmp;
}

/** The class gets its mind's progression. The dedication gets only the selected cantrips. */
export function getPsiCantripInfos(character: Character): PsiCantripInfo[] {
    const psychic = classViewOf(character, 'Psychic');
    const names = psychic ? getPsiCantrips(psychic) : getArchetypePsiCantrips(character);
    return names.map(name => {
        const slug = slugifySpellName(name);
        return { name, slug, spellId: spellByName(name)?.id, amp: getStandardAmp(slug) };
    });
}

/** Spell ids of the psi cantrips (cantrips of the conscious mind). */
export function getPsiCantripSpellIds(character: Character): string[] {
    return getPsiCantripInfos(character).map(c => c.spellId).filter((id): id is string => !!id);
}

/** Conscious mind granted spells up to the highest rank the character can cast. */
export function getConsciousMindGrantedSpells(character: Character): Array<{ spellId: string; rank: number; name: string }> {
    const mind = isPsychic(character) ? getPsychicConsciousMind(character) : null;
    if (!mind) return [];
    const maxRank = getAutoHeightenRank(character.level);
    const out: Array<{ spellId: string; rank: number; name: string }> = [];
    Object.values(mind.grantedSpells).forEach((name, i) => {
        const rank = i + 1;
        if (rank > maxRank) return;
        const sp = spellByName(name);
        if (sp) out.push({ spellId: sp.id, rank, name });
    });
    return out;
}

// ============================================
// Amps
// ============================================

function canAmp(character: Character): boolean {
    return hasClassFeatureOf(character, 'Psychic') || (hasPsychicDedication(character) && hasPsiDevelopment(character));
}

export function getAvailableAlternateAmps(character: Character): AlternateAmp[] {
    if (!canAmp(character)) return [];
    return ALTERNATE_AMPS.filter(a => hasPsychicFeat(character, a.featSlug));
}

function castActions(castTime: string | undefined): number {
    const m = /^(\d)/.exec(castTime || '');
    return m ? Number(m[1]) : 0;
}

/** Whether an alternate amp can be used on the cantrip, as far as the spell data tells (actions, range). */
export function isAlternateAmpApplicable(amp: AlternateAmp, cantripName: string): boolean {
    const sp = spellByName(cantripName);
    if (!sp) return true;
    if (amp.minActions && castActions(sp.castTime) < amp.minActions) return false;
    if (amp.needsRange && !(sp.range || '').trim()) return false;
    return true;
}

export function getFocusPointsCurrent(character: Character): number {
    return character.spellcasting?.focusPool?.current ?? 0;
}

/**
 * Focus Points regained by Refocus (10 minutes). Psychic: 2 if the points were spent only on amps / psychic abilities
 * (otherwise 1); Amp Focus: all of them. Other classes: 1.
 */
export function getRefocusGain(character: Character, spentOnlyOnPsychic: boolean): number {
    const pool = character.spellcasting?.focusPool;
    if (!pool) return 0;
    const missing = Math.max(0, pool.max - pool.current);
    // the Psychic may be the first or (Dual Class) the second class; with several sources of Refocus the largest wins (RestModal)
    if (!hasClassFeatureOf(character, 'Psychic')) return Math.min(1, missing);
    if (hasPsychicFeat(character, 'amp-focus')) return missing;
    return Math.min(spentOnlyOnPsychic ? 2 : 1, missing);
}

export function getStrainMindHpCost(rank: number): number {
    return 4 * rank;
}

export function canUseStrainMind(character: Character, now: number = Date.now()): boolean {
    if (!hasPsychicFeat(character, 'strain-mind')) return false;
    if (getFocusPointsCurrent(character) > 0) return false;
    const last = character.psychicAmpTracking?.strainMindAt;
    if (last) {
        const t = Date.parse(last);
        if (Number.isFinite(t) && now - t < STRAIN_MIND_COOLDOWN_MS) return false;
    }
    return true;
}

export function getActiveAmp(character: Character) {
    return character.psychicAmpTracking?.activeAmp;
}

export type AmpFailure = 'not-psychic' | 'no-cantrip' | 'no-focus' | 'strain-unavailable' | 'no-feat' | 'not-applicable' | 'already-amped';

export interface AmpResult { character: Character; error?: AmpFailure }

/**
 * Prepare an amp on a psi cantrip. Standard / alternate amps spend 1 Focus Point; Strain Mind (needs 0 Focus
 * Points, once per hour) spends 4 x rank Hit Points instead, for the selected amp.
 * Only one amp applies to a cantrip at a time.
 */
export function applyAmp(character: Character, cantripSlug: string, kind: AmpKind, now: number = Date.now(), strainChoice: Exclude<AmpKind, 'strain-mind'> = 'standard'): AmpResult {
    if (!canAmp(character)) return { character, error: 'not-psychic' };
    const info = getPsiCantripInfos(character).find(c => c.slug === cantripSlug);
    if (!info) return { character, error: 'no-cantrip' };
    if (getActiveAmp(character)) return { character, error: 'already-amped' };
    const rank = getPsiCantripRank(character);
    const tracking = character.psychicAmpTracking || { focusPointsSpent: 0 };
    const stamp = new Date(now).toISOString();

    const selected = kind === 'strain-mind' ? strainChoice : kind;
    if (selected !== 'standard') {
        const alt = getAlternateAmp(selected);
        if (!alt || !hasPsychicFeat(character, alt.featSlug)) return { character, error: 'no-feat' };
        if (!isAlternateAmpApplicable(alt, info.name)) return { character, error: 'not-applicable' };
    }
    if (kind === 'strain-mind') {
        if (!hasPsychicFeat(character, 'strain-mind')) return { character, error: 'no-feat' };
        if (!canUseStrainMind(character, now)) return { character, error: 'strain-unavailable' };
        const cost = getStrainMindHpCost(rank);
        const hp = character.hitPoints;
        return {
            character: {
                ...character,
                hitPoints: { ...hp, current: Math.max(0, hp.current - cost) },
                psychicAmpTracking: {
                    ...tracking,
                    lastAmpCast: stamp,
                    strainMindAt: stamp,
                    activeAmp: { cantrip: cantripSlug, kind: selected, rank, hpLost: cost },
                },
            },
        };
    }


    const sc = character.spellcasting;
    if (!sc?.focusPool || sc.focusPool.current < 1) return { character, error: 'no-focus' };
    return {
        character: {
            ...character,
            spellcasting: { ...sc, focusPool: { ...sc.focusPool, current: sc.focusPool.current - 1 } },
            psychicAmpTracking: {
                ...tracking,
                focusPointsSpent: (tracking.focusPointsSpent || 0) + 1,
                lastAmpCast: stamp,
                activeAmp: { cantrip: cantripSlug, kind, rank },
            },
        },
    };
}

/** Clear the prepared amp (after the cast, or to cancel: the spent Focus Point / HP are not refunded). */
export function clearActiveAmp(character: Character): Character {
    const t = character.psychicAmpTracking;
    if (!t?.activeAmp) return character;
    const { activeAmp: _drop, ...rest } = t;
    void _drop;
    return { ...character, psychicAmpTracking: rest };
}

/** Numeric effects of an amp at a rank (standard amp of the cantrip or an alternate amp). */
export function getAmpNumerics(cantripSlug: string, kind: AmpKind | string, rank: number): Array<{ numeric: AmpNumeric; value: string }> {
    let list: AmpNumeric[] | undefined;
    if (kind === 'standard' || kind === 'strain-mind') list = getStandardAmp(cantripSlug)?.numeric;
    else list = getAlternateAmp(kind)?.numeric;
    return (list || []).map(numeric => ({ numeric, value: numeric.value(rank) }));
}

// ============================================
// Amp buffs on yourself (Mental Balm, Detect Magic)
// ============================================

const AMP_BUFF_SOURCE = 'psychic:amp';

/** Buffs the prepared amp can give to the Psychic (the target of the amp may also be an ally: the player chooses). */
export function getActiveAmpSelfBuffs(character: Character): Buff[] {
    const amp = getActiveAmp(character);
    if (!amp) return [];
    if (amp.kind === 'mental-balm') {
        return [{ id: `${AMP_BUFF_SOURCE}:mental-balm`, name: 'Mental Balm', bonus: 2, type: 'status', selector: 'will',
            duration: 10, source: AMP_BUFF_SOURCE, condition: 'against emotion effects' }];
    }
    if (amp.kind === 'inertial-barrier') {
        // Resistance to physical damage 2 + spell rank until the start of your next turn
        return [{ id: `${AMP_BUFF_SOURCE}:inertial-barrier`, name: 'Inertial Barrier', bonus: 2 + amp.rank, type: 'status',
            selector: 'resistance', resistanceType: 'physical', duration: 1, source: AMP_BUFF_SOURCE }];
    }
    if (amp.kind === 'standard' && amp.cantrip === 'detect-magic') {
        return [{ id: `${AMP_BUFF_SOURCE}:detect-magic`, name: 'Detect Magic (amp)', bonus: amp.rank >= 7 ? 2 : 1, type: 'status',
            selector: 'all-saves', duration: 3, source: AMP_BUFF_SOURCE, condition: 'against magic of enemies/hazards detected' }];
    }
    return [];
}

/** Put the buffs of the prepared amp on the sheet (optional roll modifiers); the caller recalculates. */
export function applyActiveAmpToSelf(character: Character): Character {
    const buffs = getActiveAmpSelfBuffs(character);
    if (buffs.length === 0) return character;
    return buffs.reduce(addBuffToCharacter, character);
}

export function hasAmpSelfBuffsOnSheet(character: Character): boolean {
    return (character.buffs || []).some(b => b.source === AMP_BUFF_SOURCE);
}

export function removeAmpSelfBuffs(character: Character): Character {
    return { ...character, buffs: (character.buffs || []).filter(b => b.source !== AMP_BUFF_SOURCE) };
}

// ============================================
// The Oscillating Wave: Conservation of Energy
// ============================================

export type EnergyPolarity = 'add' | 'remove';

export function hasConservationOfEnergy(character: Character): boolean {
    return isPsychic(character) && getPsychicConsciousMind(character)?.id === 'the-oscillating-wave';
}

/** Energy choices allowed for the next granted spell / standard psi cantrip: free after Refocus, otherwise the opposite. */
export function getAllowedEnergyChoices(character: Character): EnergyPolarity[] {
    const last = character.psychicAmpTracking?.energyPolarity;
    if (!last) return ['add', 'remove'];
    return [last === 'add' ? 'remove' : 'add'];
}

/** Record the energy of a cast (add = fire trait/damage, remove = cold). Returns null if not allowed. */
export function castWithEnergy(character: Character, choice: EnergyPolarity): Character | null {
    if (!hasConservationOfEnergy(character) || !getAllowedEnergyChoices(character).includes(choice)) return null;
    const tracking = character.psychicAmpTracking || { focusPointsSpent: 0 };
    return { ...character, psychicAmpTracking: { ...tracking, energyPolarity: choice } };
}

/** Refocus (or a new encounter) returns to the neutral state. */
export function resetEnergyPolarity(character: Character): Character {
    const t = character.psychicAmpTracking;
    if (!t?.energyPolarity) return character;
    const { energyPolarity: _drop, ...rest } = t;
    void _drop;
    return { ...character, psychicAmpTracking: rest };
}

// ============================================
// Unleash Psyche spell damage
// ============================================

/**
 * Status bonus to the initial damage of a damaging spell cast with psychic spellcasting while the Psyche is
 * unleashed: double the spell rank. Only the initial damage, once per creature per spell.
 */
export function getUnleashPsycheSpellDamageBonus(character: Character, spellRank: number): number {
    if (!isPsychic(character) || !isPsycheUnleashed(character)) return 0;
    return 2 * Math.max(1, spellRank);
}

// ============================================
// Conscious Spell Specialization
// ============================================

/**
 * Extra slots of rank 1-4 (5 as well from level 18) that can only hold a spell granted by the conscious mind.
 * One entry per rank; the used count is kept across recalculations.
 */
export function getConsciousSpecializationSlots(character: Character, previous: RestrictedSlot[] | undefined): RestrictedSlot[] {
    if (!isPsychic(character) || !hasPsychicFeat(character, 'conscious-spell-specialization')) return [];
    const mind = getPsychicConsciousMind(character);
    if (!mind) return [];
    const allowed = Object.values(mind.grantedSpells).map(slugifySpellName);
    const top = (character.level || 1) >= 18 ? 5 : 4;
    const out: RestrictedSlot[] = [];
    for (let rank = 1; rank <= top; rank++) {
        const used = previous?.find(p => p.source === 'conscious-spell-specialization' && p.rank === rank)?.used ?? 0;
        out.push({ source: 'conscious-spell-specialization', rank, max: 1, used: Math.min(used, 1), allowed: [...allowed] });
    }
    return out;
}
