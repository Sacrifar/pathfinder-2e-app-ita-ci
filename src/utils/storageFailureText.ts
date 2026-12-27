/**
 * Testo dell'avviso «modifiche non salvate» quando falliscono solo chiavi di dati (non i personaggi): dalle chiavi di
 * localStorage fallite (safeStorage.getFailedCustomKeys) ricava le categorie che l'utente rischia di perdere.
 *
 * Le chiavi sono scritte qui come stringhe (senza importare i moduli di storage: porterebbero nel guscio dell'app i dati dei
 * mostri e simili); un test le confronta con le costanti originali, così una chiave rinominata non passa inosservata.
 * Fanno eccezione le chiavi delle code cloud in sospeso: arrivano dalle costanti di characterStorage.ts (leggero: importa solo
 * safeStorage), perché la scansione B608 vieta i letterali di quelle chiavi fuori da characterStorage; qui servono solo come
 * chiave della mappa chiave→categoria, senza alcun accesso allo storage.
 */
import { PENDING_DELETES_KEY, PENDING_SAVES_KEY } from './characterStorage';

export type FailedCategory =
    | 'customGear'
    | 'customPack'
    | 'customPets'
    | 'gmMonsters'
    | 'gmItems'
    | 'gmEncounters'
    | 'characterSaves'
    | 'characterDeletes'
    | 'sessionRolls';

export const FAILED_KEY_CATEGORIES: Readonly<Record<string, FailedCategory>> = {
    'pf2e-custom-gear': 'customGear',
    'pf2e-custom-pack': 'customPack',
    'pf2e-custom-pets': 'customPets',
    'pf2e-gm-monsters': 'gmMonsters',
    'pf2e-gm-monster-tombstones': 'gmMonsters',
    'pf2e-gm-item-library': 'gmItems',
    'pf2e-gm-item-library-tombstones': 'gmItems',
    'pf2e-gm-encounters': 'gmEncounters',
    'pf2e-gm-encounter-tombstones': 'gmEncounters',
    [PENDING_SAVES_KEY]: 'characterSaves',
    [PENDING_DELETES_KEY]: 'characterDeletes',
    'pf2e-pending-delete-times': 'characterDeletes',
    'pf2e-session-roll-outbox': 'sessionRolls',
};

/** Categorie (senza doppioni, nell'ordine di arrivo) delle chiavi fallite; `unknown` = almeno una chiave non in mappa. */
export function failedKeyCategories(keys: readonly string[]): { categories: FailedCategory[]; unknown: boolean } {
    const categories: FailedCategory[] = [];
    let unknown = false;
    for (const key of keys) {
        const category = Object.prototype.hasOwnProperty.call(FAILED_KEY_CATEGORIES, key) ? FAILED_KEY_CATEGORIES[key] : undefined;
        if (!category) unknown = true;
        else if (!categories.includes(category)) categories.push(category);
    }
    return { categories, unknown };
}

/** «a, b e c»: l'ultimo congiunto con la parola della lingua (storageError.listAnd). */
function joinList(items: string[], and: string): string {
    if (items.length <= 1) return items.join('');
    return `${items.slice(0, -1).join(', ')} ${and} ${items[items.length - 1]}`;
}

/** Frase per l'avviso: nomina le categorie fallite; senza chiavi note usa il testo generico. */
export function describeFailedCustomKeys(keys: readonly string[], t: (key: string) => string): string {
    const { categories, unknown } = failedKeyCategories(keys);
    if (categories.length === 0) return t('storageError.customUnsaved');
    const names = categories.map((c) => t(`storageError.cat.${c}`));
    if (unknown) names.push(t('storageError.cat.other'));
    return t('storageError.customUnsavedList').replace('{list}', joinList(names, t('storageError.listAnd')));
}
