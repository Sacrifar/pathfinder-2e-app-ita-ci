import type { CharacterFeat } from '../types';

/** Identity of the feat entry shown in the read-only detail: two copies of the same feat (e.g. Assurance with different skills) differ by choices, source, level or slot. */
export interface DetailKey {
    index: number;
    featId: string;
    source: CharacterFeat['source'];
    level: number;
    slotType?: CharacterFeat['slotType'];
    planChoiceId?: string;
    choices: string[];
    secretSociety?: string;
}

const societyOf = (feat: CharacterFeat) => typeof feat.choiceMap?.secretSociety === 'string' ? feat.choiceMap.secretSociety : undefined;

export function makeDetailKey(feat: CharacterFeat, index: number): DetailKey {
    return { index, featId: feat.featId, source: feat.source, level: feat.level, slotType: feat.slotType,
        planChoiceId: feat.planChoiceId, choices: [...(feat.choices ?? [])], secretSociety: societyOf(feat) };
}

/**
 * Finds the entry of `feats` the open detail refers to: the entry at the stored index if it is the same one (feat, source, level, slot
 * and choices), else any entry identical to the snapshot (indexes shifted). Otherwise null and the detail closes: the entry is gone
 * (or changed), and showing another copy of the same feat (e.g. the first Assurance) would be the wrong one.
 */
export function resolveDetailFeat(feats: CharacterFeat[], key: DetailKey): CharacterFeat | null {
    const sameSlot = (f: CharacterFeat | undefined): f is CharacterFeat => !!f && f.featId === key.featId && f.source === key.source && f.level === key.level
        && f.slotType === key.slotType && f.planChoiceId === key.planChoiceId;
    const sameChoices = (f: CharacterFeat) => {
        const choices = f.choices ?? [];
        return societyOf(f) === key.secretSociety && choices.length === key.choices.length && choices.every((choice, i) => choice === key.choices[i]);
    };
    const atIndex = feats[key.index];
    if (sameSlot(atIndex) && sameChoices(atIndex)) return atIndex;
    return feats.find(f => sameSlot(f) && sameChoices(f)) ?? null;
}
