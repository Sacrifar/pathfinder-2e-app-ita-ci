import type { Character } from '../types';
import { syncTemporaryFeats } from './fighterCombatFlexibility';

/** Only for retaining spent resources. Suspended slots and daily picks still belong to the plan. */
export function resourceSourcePlan(character: Character, fullPlan?: Character): Character {
    const source = fullPlan ?? character;
    const plan = {
        ...source, level: 20, spellcasting: character.spellcasting,
        variantRules: { ...source.variantRules, freeArchetype: true, dualClass: true },
        // feats-grezzo: anche le scelte sospese da una Dedizione conservano le spese.
        feats: fullPlan?.feats?.map(f => f.dedicationSlotConflict ? { ...f, dedicationSlotConflict: undefined } : f) ?? character.feats,
    };
    return plan.fighterFlexibility?.temporaryFeats?.length ? syncTemporaryFeats(plan, 'plan') : plan;
}
