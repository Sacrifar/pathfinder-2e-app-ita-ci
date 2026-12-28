import type { LoadedAction } from '../data/pf2e-loader';

// Foundry encodes these activities as passive. Their times are in the descriptions,
// not in actions.value (the loader's fallback of 1 is not an encounter cost).
const SKILL_TIMES: Readonly<Record<string, string>> = {
    'Borrow an Arcane Spell': 'activity.preparation',
    'Coerce': 'activity.atLeastMinute',
    'Cover Tracks': 'activity.track',
    'Craft': 'activity.craft',
    'Create Forgery': 'activity.forgery',
    'Decipher Writing': 'activity.decipher',
    'Deconstruct': 'activity.day',
    'Earn Income': 'activity.income',
    'Fortify Camp': 'activity.camp',
    'Gather Information': 'activity.gather',
    'Identify Alchemy': 'activity.tenMinutes',
    'Identify Magic': 'activity.tenMinutes',
    'Impersonate': 'activity.tenMinutes',
    'Learn a Spell': 'activity.learn',
    'Lie': 'activity.lie',
    'Make an Impression': 'activity.atLeastMinute',
    'Psychometric Assessment': 'activity.minute',
    'Repair': 'activity.tenMinutes',
    'Sense Direction': 'activity.direction',
    'Squeeze': 'activity.squeeze',
    'Subsist': 'activity.subsist',
    'Track': 'activity.track',
    'Treat Disease': 'activity.disease',
    'Treat Wounds': 'activity.wounds',
};

export function skillActivityKey(action: Pick<LoadedAction, 'name' | 'passive' | 'filePath'> | { activityName?: string }): string | undefined {
    if (!('filePath' in action)) return action.activityName ? SKILL_TIMES[action.activityName] : undefined;
    return action.passive && action.filePath.includes('/actions/skill/') ? SKILL_TIMES[action.name] : undefined;
}
