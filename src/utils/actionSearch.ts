import { foldName, foldQuery } from './searchText';
import type { FormerNameFinder } from '../data/formerItalianNames';
import { actionNameTranslations, getContentNameIt } from '../data/translations';

/** Minuscolo e senza accenti: «Esalare» e «esalare», «Perché» e «perche» si equivalgono. */
export const normalizeActionSearch = foldName;

/** Nome mostrato sulla card (stessa regola del pannello Azioni): in italiano la traduzione, poi `nameIt`, poi l'inglese. */
export function getActionDisplayName(
    action: { name: string; nameIt?: string },
    language: string,
): string {
    return language === 'it' ? (actionNameTranslations[action.name] || action.nameIt || action.name) : action.name;
}

/** Tutti i nomi italiani possibili: quello della card e quello dei file di traduzione (le azioni d'avventura stanno solo lì). */
const italianNames = (action: { name: string; nameIt?: string }): string[] =>
    [getActionDisplayName(action, 'it'), action.nameIt, getContentNameIt('action', action.name)].filter((n): n is string => !!n);

/**
 * La ricerca del pannello Azioni trova per nome mostrato E per nome inglese (chi conosce solo
 * l'inglese continua a trovare «Exhale»), per descrizione e per tratti; senza accenti.
 */
export function actionMatchesSearch(
    action: { name: string; nameIt?: string; description: string; traits: string[]; source?: string },
    query: string,
    language: string,
    find?: FormerNameFinder,
): boolean {
    const q = foldQuery(query);
    if (!q) return true;
    return (
        normalizeActionSearch(getActionDisplayName(action, language)).includes(q) ||
        (language === 'it' && italianNames(action).some(n => normalizeActionSearch(n).includes(q))) ||
        normalizeActionSearch(action.name).includes(q) ||
        normalizeActionSearch(action.description).includes(q) ||
        action.traits.some(tr => normalizeActionSearch(tr).includes(q)) ||
        !!find?.('actions', action, q) || (action.source === 'feat' && !!find?.('feats', action, q))
    );
}
