import type { Character } from '../types';
import { syncTemporaryFeats } from './fighterCombatFlexibility';

/**
 * Only for retaining spent resources. Suspended slots and daily picks still belong to the plan, and so do the archetype feats whose
 * Dedication is missing: read as picks of a hand-added slot, the one that needs no Dedication (dedicationRequirements.ts).
 */
export function resourceSourcePlan(character: Character, fullPlan?: Character): Character {
    const source = fullPlan ?? character;
    const plan = {
        ...source, level: 20, spellcasting: character.spellcasting,
        // A paused model still owns its spent Focus Points.
        pausedBuffs: undefined,
        variantRules: { ...source.variantRules, freeArchetype: true, dualClass: true },
        // feats-grezzo: anche le scelte sospese da una Dedizione conservano le spese.
        feats: source.feats?.map(f => ({ ...f, dedicationSlotConflict: undefined, customSlot: true })),
    };
    return plan.fighterFlexibility?.temporaryFeats?.length ? syncTemporaryFeats(plan, 'plan') : plan;
}
