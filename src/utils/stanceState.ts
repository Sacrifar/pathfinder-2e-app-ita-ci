import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';

/** Arcane Cascade is an action, not a feat. Older sheets can store it as a toggle. */
export function isStanceToggle(atom: string): boolean {
    return /^(self:)?stance:|^self:effect:.*-stance$/.test(atom) || atom === 'self:effect:arcane-cascade'
        || !!getFeatById(atom.replace(/^self:effect:/, ''))?.traits.includes('stance');
}

/** End all stances. Keep the study, the Guardian's targets and unrelated toggles intact. */
export function clearStances(character: Character): Character {
    const { guardianTaunt, magusHybridStudy } = character;
    return {
        ...character,
        activeToggles: character.activeToggles?.filter(t => !isStanceToggle(t)),
        activeMonkStance: undefined,
        activeFighterStance: null,
        activeMagusStance: undefined,
        guardianTaunt: guardianTaunt?.activeStance ? { ...guardianTaunt, activeStance: undefined } : guardianTaunt,
        magusHybridStudy: magusHybridStudy?.cascadeActive
            ? { ...magusHybridStudy, cascadeActive: false, cascadeStartedAt: undefined } : magusHybridStudy,
    };
}

/** Old saves lack a common timestamp. Prefer an explicit class stance over stray manual toggles. */
export function reconcileStances(character: Character): Character {
    const toggles = character.activeToggles?.filter(isStanceToggle) ?? [];
    const cascade = character.magusHybridStudy?.cascadeActive || character.activeMagusStance;
    const { activeMonkStance, activeFighterStance, guardianTaunt } = character;
    if (toggles.length + [cascade, activeMonkStance, activeFighterStance, guardianTaunt?.activeStance].filter(Boolean).length <= 1) {
        return character;
    }
    const cleared = clearStances(character);
    // The class modal and the weapon bar can represent the same stance.
    // Both readers must still work when the feat goes below level and comes back.
    const slug = activeMonkStance?.stanceId || activeFighterStance || (cascade && 'arcane-cascade') || guardianTaunt?.activeStance;
    if (!slug) return { ...cleared, activeToggles: [...(cleared.activeToggles ?? []), toggles[toggles.length - 1]] };
    const activeToggles = character.activeToggles?.filter(t => {
        if (!isStanceToggle(t)) return true;
        const id = t.replace(/^(?:self:)?(?:stance|effect):/, '');
        return (getFeatById(id)?.id ?? id) === slug;
    });
    if (activeMonkStance) return { ...cleared, activeToggles, activeMonkStance };
    if (activeFighterStance) return { ...cleared, activeToggles, activeFighterStance };
    if (cascade) return { ...cleared, activeToggles, magusHybridStudy: character.magusHybridStudy, activeMagusStance: character.activeMagusStance };
    return { ...cleared, activeToggles, guardianTaunt };
}
