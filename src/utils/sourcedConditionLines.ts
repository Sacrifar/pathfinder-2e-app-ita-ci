/**
 * Righe in sola lettura «Maldestro 1 (da Giant Catch Pole)» delle condizioni che un oggetto, un talento o un effetto impongono al personaggio
 * (condizioni derivate con la fonte, grantedConditions.ts): le stesse nell'elenco desktop (ActiveConditions) e in quello mobile.
 */
import { formatMessage } from './formatMessage';
import type { Character } from '../types/character';
import { getConditions } from '../data/pf2e-loader';
import { getConditionNameIt } from '../data/translations';
import { getConditionSlug, getEffectiveConditions } from './conditionModifiers';

export function getSourcedConditionLines(character: Character, t: (key: string) => string, language: string): { id: string; text: string }[] {
    const all = getConditions();
    const label = (slug: string) => (language === 'it' && getConditionNameIt(slug)) || all.find(c => getConditionSlug(c.id) === slug)?.name || slug;
    // Only the derived ones: a stored condition can carry its own `source` (Bloodrager's Drained: «bloodrager») and is already listed as the player's condition
    const stored = (character.conditions ?? []) as Array<{ id: string; source?: string }>;
    const isStored = (c: { id: string; source?: string }) => stored.some(s => getConditionSlug(s.id) === getConditionSlug(c.id) && s.source === c.source);
    return getEffectiveConditions(character).filter(c => c.source && !isStored(c)).map(c => {
        const slug = getConditionSlug(c.id);
        const valued = all.find(ac => getConditionSlug(ac.id) === slug)?.isValued;
        const name = `${label(slug)}${valued ? ` ${c.value ?? 1}` : ''}`;
        return { id: `${slug}-${c.source}`, text: formatMessage(t('condition.grantedBy'), { name, source: (language === 'it' && c.sourceIt) || c.source! }) };
    });
}
