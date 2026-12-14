/**
 * Il marcatore «resta in originale»: nomi di creature, Colpi e tratti che in italiano restano com'è per scelta
 * (`src/data/i18n/creatures-original.json`). Distingue una voce «decisa» da una che «manca»: l'audit dei testi italiani (`costruisciLessico`)
 * le conta tra le voci senza resa diversa, quindi un nome lasciato in originale non risulta inglese da tradurre.
 * Il confronto non guarda maiuscole né spazi in più.
 */
import original from '../data/i18n/creatures-original.json';
import { CREATURE_NAME_LOT_FILES } from './creatureNameLots';

export type OriginalKind = 'names' | 'strikes' | 'traits';

const lists: Record<OriginalKind, Set<string>> = {
    names: new Set(),
    strikes: new Set(),
    traits: new Set(),
};
const key = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase();
for (const kind of Object.keys(lists) as OriginalKind[]) for (const en of (original as Record<OriginalKind, string[]>)[kind] ?? []) lists[kind].add(key(en));
// lotti dei nomi delle creature (creature-names/lotto-N.json): nomi e Colpi lasciati in originale da quei lotti
for (const lot of CREATURE_NAME_LOT_FILES) {
    for (const en of lot.original.names) lists.names.add(key(en));
    for (const en of lot.original.strikes) lists.strikes.add(key(en));
}

/** Il nome inglese `en` è stato lasciato in originale per scelta? */
export function isLeftOriginal(kind: OriginalKind, en: string): boolean {
    return lists[kind].has(key(en));
}

/** Tutte le voci lasciate in originale, di ogni genere, come stanno nel file (per l'audit). */
export function allLeftOriginal(): string[] {
    return [
        ...(Object.keys(lists) as OriginalKind[]).flatMap(kind => (original as Record<OriginalKind, string[]>)[kind] ?? []),
        ...CREATURE_NAME_LOT_FILES.flatMap(lot => [...lot.original.names, ...lot.original.strikes]),
    ];
}
