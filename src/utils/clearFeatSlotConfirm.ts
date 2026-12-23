import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { isArchetypeDedication } from './archetypeDedication';
import { clearableSlotFeats, collectGrantedFeats, planGrantedFeatRemoval } from './featSelection';

export interface ClearSlotSummary {
    /** Feats stored in slots of the type (the ones the picker shows) */
    count: number;
    /** Distinct levels of those feats, ascending */
    levels: number[];
    /** True when a removed feat (slot feat or bonus feat it granted) is an archetype Dedication */
    hasDedication: boolean;
    /** The slot feats that will be removed, by level (stable order for equal levels) */
    feats: Array<{ featId: string; level: number }>;
}

const defaultIsDedication = (featId: string): boolean => {
    const feat = getFeatById(featId);
    return !!feat && isArchetypeDedication(feat);
};

/**
 * What `clearFeatSlotType` (featSelection.ts) is going to remove for `slotType`: same selection rule (`clearableSlotFeats` plus
 * the bonus feats they granted). The count and levels refer to the slot feats only; the Dedication flag also looks at the granted
 * bonus feats (e.g. Multitalented grants a Dedication that goes with it).
 */
export function summarizeClearSlot(
    character: Character | undefined,
    slotType: CharacterFeat['slotType'],
    isDedication: (featId: string) => boolean = defaultIsDedication,
): ClearSlotSummary {
    const feats = character?.feats ?? [];
    const slotFeats = character ? clearableSlotFeats(character, slotType) : [];
    // Same selection as clearFeatSlotType: grants by alias (slug / _id) and chained grants (A → B → C)
    // (minus the ones another feat that stays also grants: B611)
    const bonusFeats = character && slotFeats.length > 0 ? planGrantedFeatRemoval(character, slotFeats).removed : collectGrantedFeats(feats, slotFeats);
    const levels = [...new Set(slotFeats.map(f => f.level))].sort((a, b) => a - b);
    return {
        count: slotFeats.length,
        levels,
        hasDedication: [...slotFeats, ...bonusFeats].some(f => isDedication(f.featId)),
        feats: slotFeats.map(f => ({ featId: f.featId, level: f.level })).sort((a, b) => a.level - b.level),
    };
}

/**
 * Builds the confirmation text of the "Clear" button from the translated templates: `{count}`, `{levels}` ("L2, L4, L6")
 * and `{list}` ("L2 Rogue Dedication, L4 Quick Draw": every feat that will be removed, by name and level) are replaced;
 * the Dedication explanation is appended only when relevant, then the closing question (`ask`, optional).
 * `getName` resolves a stored feat id to its displayed name (falls back to the id).
 */
export function buildClearSlotConfirmMessage(
    summary: ClearSlotSummary,
    templates: { one: string; many: string; dedication: string; ask?: string },
    getName: (featId: string) => string = id => id,
): string {
    const levels = summary.levels.map(l => `L${l}`).join(', ');
    const list = summary.feats.map(f => `L${f.level} ${getName(f.featId)}`).join(', ');
    const base = (summary.count === 1 ? templates.one : templates.many)
        .replace('{count}', String(summary.count))
        .replace('{levels}', levels)
        .replace('{list}', list);
    return [base, summary.hasDedication ? templates.dedication : '', templates.ask ?? ''].filter(Boolean).join(' ');
}

/** The slot type the feat picker works on, from its props (archetype picker = class category + archetypeOnly) */
export function pickerSlotType(
    filterCategory: 'ancestry' | 'class' | 'skill' | 'general' | undefined,
    archetypeOnly: boolean | undefined,
): CharacterFeat['slotType'] | undefined {
    return archetypeOnly ? 'archetype' : filterCategory;
}
