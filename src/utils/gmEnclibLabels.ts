/** Etichette della libreria incontri del GM (F6 QF3): plurali corretti e pulsanti di importazione. Funzioni pure. */

/** Forma di plurale per en e it: 1 -> `one`, ogni altro numero (anche 0) -> `other`. */
export function pluralForm(count: number): 'one' | 'other' {
    return count === 1 ? 'one' : 'other';
}

/**
 * Testo con un numero e la forma giusta: `baseKey.one` per 1, `baseKey.other` negli altri casi.
 * Sostituisce `{count}` e gli eventuali `vars` (es. `{max}`).
 */
export function countLabel(
    t: (key: string) => string,
    baseKey: string,
    count: number,
    vars: Record<string, string | number> = {},
): string {
    let text = t(`${baseKey}.${pluralForm(count)}`).replace('{count}', String(count));
    for (const [name, value] of Object.entries(vars)) text = text.replace(`{${name}}`, String(value));
    return text;
}

/** Quali pulsanti mostrare nell'anteprima di importazione: «solo i nuovi» solo se ce ne sono, «sovrascrivi» solo se ci sono diversi. */
export function importButtons(added: number, conflicts: number): { importNew: boolean; overwrite: boolean } {
    return { importNew: added > 0, overwrite: conflicts > 0 };
}
