import type { Language } from '../hooks/useLanguage';

/** Copia della lista ordinata per il nome mostrato, con le regole di confronto della lingua corrente (accenti, maiuscole). */
export function sortByLocalizedName<T>(items: readonly T[], nameOf: (item: T) => string, language: Language): T[] {
    return [...items].sort((a, b) => nameOf(a).localeCompare(nameOf(b), language, { sensitivity: 'base' }));
}
