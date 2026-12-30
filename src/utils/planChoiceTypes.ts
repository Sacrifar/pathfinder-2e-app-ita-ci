import type { Character } from '../types';

export interface PlanChoice {
    id: string;
    parentId: string;
    level: number;
    /** Feat slots only: index of the stored value in the feat entry's `choices` array. */
    choiceIndex?: number;
    label: string;
    prompt: string;
    description?: string;
    value: string;
    options: Array<{ value: string; label: string; description?: string }>;
    /** Keep the producer's sequence in every language (e.g. a roll table or a preferred suggestion). Opt-outs still go last. */
    preserveOptionOrder?: boolean;
    /** Name of a saved `value` that is no longer among the options: shown instead of the raw id */
    valueLabel?: string;
    text?: boolean;
    /** "Up to N" pick (either feat of Spell Trickster Dedication): may stay empty, never shown as "choice required" */
    optional?: boolean;
    /** Name of a saved pick that is no longer valid (spell off the chosen tradition): `value` is empty, the pick stays saved and is shown as a note */
    staleLabel?: string;
    /**
     * Saved pick the heritage or the slot level no longer allows, or the data no longer has: `value` is what the sheet uses instead (empty
     * when it is still to pick), the pick stays saved and `label` names it in the note
     */
    stalePick?: { label: string; reason: 'heritage' | 'level' | 'style' | 'bloodline' | 'chosen' | 'innovation' | 'unavailable' };
    /** Another copy of the same repeatable feat holds this saved value too: kept, and flagged «already chosen» */
    duplicate?: boolean;
    /** The picked value is a feat the parent feat gives (General Training, Natural Ambition), not just one it refers to */
    grantsFeat?: boolean;
    /** Warn on the row, leaving the acquired feat and its effects in place. */
    unmetPrerequisites?: boolean;
    /** Updates exactly this slot, preserving every other entry and future-level choice. */
    select: (character: Character, value: string) => Character;
}

export interface PlanChoiceLabels {
    t: (key: string) => string;
    getName: (entity: { name: string; nameIt?: string }) => string;
    language: 'en' | 'it';
    /** The menus as the data list them, without the sort by shown name (audits that take the first option: the pick must not depend on it) */
    dataOrder?: boolean;
}
