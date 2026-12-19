import type { Buff } from '../types/character';

/** Prefissi di `Buff.source` dei buff ricostruiti a ogni ricalcolo da un talento, da un oggetto o da un effetto della libreria. */
export const DERIVED_BUFF_SOURCE_PREFIXES = ['feat:', 'equipment:', 'effect:'] as const;

/**
 * True per i buff elencati come «effetti attivi» (desktop `ActiveConditions` e carte mobili di `mobileBuffCards`): quelli derivati da talenti,
 * equipaggiamento ed effetti della libreria non compaiono (è l'effetto stesso a essere elencato). Un'unica funzione per entrambe le liste.
 */
export function isListedBuff(buff: Pick<Buff, 'source'>): boolean {
    const source = buff.source;
    return !source || !DERIVED_BUFF_SOURCE_PREFIXES.some(prefix => source.startsWith(prefix));
}
