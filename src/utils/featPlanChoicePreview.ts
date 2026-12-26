import { createEmptyCharacter, type Character } from '../types';
import { getFeatById } from '../data';
import { getFeatPlanChoices } from './featPlanChoices';
import { isInactiveSecondClassGrant } from './featSlotUsage';
import { getFeaturePlanChoices } from './featurePlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

/** Preview the same child slots the plan will create when this feat is selected. */
export function featHasPlanChildren(featId: string, character: Character | undefined, labels: PlanChoiceLabels): boolean {
    const feat = getFeatById(featId);
    if (!feat) return false;
    const current = character || createEmptyCharacter();
    const ownedIndex = current.feats.findIndex(entry => !isInactiveSecondClassGrant(current, entry) && getFeatById(entry.featId)?.id === feat.id);
    const index = ownedIndex >= 0 ? ownedIndex : current.feats.length;
    const preview = ownedIndex >= 0 ? current : { ...current, feats: [...current.feats, {
        featId: feat.id, level: feat.level, source: 'bonus' as const,
    }] };
    const parentId = `feat-${index}`;
    return getFeatPlanChoices(preview, labels, index).some(slot => slot.parentId === parentId)
        || getFeaturePlanChoices(preview, labels).some(slot => slot.parentId === parentId);
}
