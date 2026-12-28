import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';

/** The loader keeps apostrophes in feat ids, Foundry roll options omit them. */
function stanceSlug(atom: string): string {
    const id = atom.replace(/^(?:self:)?(?:stance|effect):/, '');
    return (getFeatById(id)?.id ?? id).replace(/['’]/g, '');
}

/** Different options can refer to the same stance without granting the same benefits. */
export function isStanceToggle(atom: string): boolean {
    return /^(self:)?stance:|^self:effect:.*-stance$/.test(atom) || atom === 'self:effect:arcane-cascade'
        || !!getFeatById(atom.replace(/^self:effect:/, ''))?.traits.includes('stance');
}

/** Apply the same decision to class states and manual options. Never synthesize a Strike from a secondary effect. */
function filterStances(character: Character, keep: (slug: string) => boolean): Character {
    const { activeMonkStance, activeFighterStance, guardianTaunt, magusHybridStudy } = character;
    const cascade = keep('arcane-cascade');
    return {
        ...character,
        activeToggles: character.activeToggles?.filter(t => !isStanceToggle(t) || keep(stanceSlug(t))),
        activeMonkStance: activeMonkStance?.stanceId && keep(stanceSlug(activeMonkStance.stanceId)) ? activeMonkStance : undefined,
        activeFighterStance: activeFighterStance && keep(stanceSlug(activeFighterStance)) ? activeFighterStance : null,
        activeMagusStance: cascade ? character.activeMagusStance : undefined,
        guardianTaunt: guardianTaunt?.activeStance && !keep(stanceSlug(guardianTaunt.activeStance))
            ? { ...guardianTaunt, activeStance: undefined } : guardianTaunt,
        magusHybridStudy: !cascade && magusHybridStudy?.cascadeActive
            ? { ...magusHybridStudy, cascadeActive: false, cascadeStartedAt: undefined } : magusHybridStudy,
    };
}

export function clearOtherStances(character: Character, stance: string): Character {
    const slug = stanceSlug(stance);
    return filterStances(character, id => id === slug);
}

export function endStance(character: Character, stance: string): Character {
    const slug = stanceSlug(stance);
    return filterStances(character, id => id !== slug);
}

/** Old saves lack a common timestamp. Among usable stances prefer class state, then the last manual option. */
export function reconcileStances(character: Character): Character {
    const { activeMonkStance, activeFighterStance, guardianTaunt } = character;
    const cascade = character.magusHybridStudy?.cascadeActive || character.activeMagusStance;
    const candidates = [
        activeMonkStance?.stanceId, activeFighterStance, cascade && 'arcane-cascade', guardianTaunt?.activeStance,
    ].filter((id): id is string => !!id).map(stanceSlug);
    const toggles = character.activeToggles?.filter(isStanceToggle) ?? [];
    candidates.push(...toggles.reverse().map(stanceSlug));
    if (new Set(candidates).size <= 1) return character;

    const usable = new Set(getEffectiveFeats(character).map(f => stanceSlug(f.featId)));
    usable.add('arcane-cascade'); // Class action, no feat.
    return clearOtherStances(character, candidates.find(id => usable.has(id)) ?? candidates[0]);
}
