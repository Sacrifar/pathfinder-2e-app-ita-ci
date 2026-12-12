/**
 * Nomi leggibili (e localizzati) per gli slug usati nei modali Spadaccino/Pistolero:
 * azioni con Bravado e talenti gratuiti degli stili.
 */
import { getContentNameIt } from '../data/translations';
import { getFeatDisplayName } from './featDisplayName';

const SMALL_WORDS = new Set(['a', 'an', 'the', 'of', 'to', 'in', 'on']);

function titleFromSlug(slug: string): string {
    return slug
        .split(/[-\s]+/)
        .filter(Boolean)
        .map((w, i) => (i > 0 && SMALL_WORDS.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
        .join(' ');
}

/** Nome di un'azione (Bravado) a partire da slug o nome inglese. */
export function getActionDisplayName(slugOrName: string, language: 'en' | 'it' = 'en'): string {
    const name = titleFromSlug(slugOrName);
    if (language !== 'it') return name;
    return getContentNameIt('action', name) || getContentNameIt('feat', name) || name;
}

/** Nome di un'azione Bravado che può coincidere con un talento (es. Bon Mot). */
export function getBravadoOrFeatName(slug: string, language: 'en' | 'it' = 'en'): string {
    const action = getActionDisplayName(slug, language);
    if (language === 'it' && action === titleFromSlug(slug)) return getFeatDisplayName(slug, language);
    return action;
}
