import type { Character } from '../types';
import { featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';
import { getSpellByStoredId } from './spellSlug';

// These two feats have a single ChoiceSet. Older plans can have just that pick and no class field.
// An explicit empty class field means the player cleared it in the class panel.
export function planSpell(character: Character, id: 'parallel-breakthrough' | 'diverse-mystery') {
    const entry = getEffectiveFeats(character).find(f => featIdMatches(f.featId, id));
    if (!entry) return undefined;
    const flag = id === 'parallel-breakthrough' ? 'spell' : 'diverseMystery';
    const map = entry.choiceMap;
    const key = map && Object.keys(map).find(k => k.endsWith('_' + flag) || k.endsWith('_' + flag + '_0'));
    return getSpellByStoredId(map?.[flag] ?? (key && map?.[key]) ?? entry.choices?.[0]);
}
