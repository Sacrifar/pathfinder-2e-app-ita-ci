import type { Character, CharacterFeat } from '../types';
import { getFeatById } from '../data/pf2e-loader';
import { isArchetypeDedication, linkGrantsForRemoval } from './archetypeDedication';
import { clearableSlotFeats, planGrantedFeatRemoval } from './featSelection';
import { featAliases } from './grantOwnership';
import { getOwnedFeatEntries } from './featSlotUsage';
import { isRepeatableFeat } from './repeatableFeat';

export interface ClearSlotSummary {
    /** Feats stored in slots of the type (the ones the picker shows) */
    count: number;
    /** Distinct levels of those feats, ascending */
    levels: number[];
    /** True when a removed feat (slot feat or bonus feat it granted) is an archetype Dedication */
    hasDedication: boolean;
    /** The slot feats that will be removed, by level (stable order for equal levels) */
    feats: Array<{ featId: string; level: number; retained?: boolean }>;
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
    const slotFeats = character ? clearableSlotFeats(character, slotType) : [];
    const plan = character && slotFeats.length
        ? planGrantedFeatRemoval({ ...character, feats: linkGrantsForRemoval(character, slotFeats) }, slotFeats) : undefined;
    const remaining = character && plan ? getOwnedFeatEntries(character, plan.feats) : [];
    const kept = new Set(remaining.flatMap(f => featAliases(f.featId)));
    const retained = (entry: CharacterFeat) => {
        if (plan?.restored.has(entry)) return true;
        // An earlier grant may already have its own row beside a later manual pick.
        const def = getFeatById(entry.featId);
        return def && !isRepeatableFeat(def) && remaining.some(f =>
            (f.source === 'bonus' || f.grantedBy) && featAliases(f.featId).includes(entry.featId));
    };
    const levels = [...new Set(slotFeats.map(f => f.level))].sort((a, b) => a - b);
    return {
        count: slotFeats.length,
        levels,
        hasDedication: [...slotFeats, ...(plan?.removed ?? [])].some(f => !kept.has(f.featId) && isDedication(f.featId)),
        feats: slotFeats.map(f => ({
            featId: f.featId, level: f.level, ...(retained(f) ? { retained: true } : {}),
        })).sort((a, b) => a.level - b.level),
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
    templates: { one: string; many: string; sharedOne?: string; sharedMany?: string; dedication: string; ask?: string },
    getName: (featId: string) => string = id => id,
): string {
    const levels = summary.levels.map(l => `L${l}`).join(', ');
    const list = summary.feats.map(f => `L${f.level} ${getName(f.featId)}`).join(', ');
    const retained = summary.feats.filter(f => f.retained).map(f => getName(f.featId));
    const one = retained.length ? templates.sharedOne ?? templates.one : templates.one;
    const many = retained.length ? templates.sharedMany ?? templates.many : templates.many;
    const base = (summary.count === 1 ? one : many)
        .replace('{count}', String(summary.count))
        .replace('{levels}', levels)
        .replace('{list}', list)
        .replace('{retained}', retained.join(', '));
    return [base, summary.hasDedication ? templates.dedication : '', templates.ask ?? ''].filter(Boolean).join(' ');
}

/** The slot type the feat picker works on, from its props (archetype picker = class category + archetypeOnly) */
export function pickerSlotType(
    filterCategory: 'ancestry' | 'class' | 'skill' | 'general' | undefined,
    archetypeOnly: boolean | undefined,
): CharacterFeat['slotType'] | undefined {
    return archetypeOnly ? 'archetype' : filterCategory;
}
