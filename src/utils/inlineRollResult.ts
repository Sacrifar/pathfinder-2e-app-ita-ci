/**
 * Risultato inline di un tiro (stat block del mostro, prova semplice del promemoria GM): finché i dadi 3D non si sono
 * fermati il totale salvato è PROVVISORIO (generato subito per mostrare il tiro) e verrà sostituito dal risultato fisico.
 * Mostrarlo fa cambiare numero ed esito dopo. Qui si decide cosa mostrare: «…» finché il tiro non è definitivo.
 */
import type { DiceRoll } from '../types/dice';
import { awaitsPhysicalDice } from './rollPublishing';

/**
 * Il tiro `published` è stato pubblicato col suo valore definitivo (dadi 3D fermi, fallback dopo il timeout, libreria 3D non
 * disponibile): lo segna `landed` nell'elenco dei tiri. Restituisce la stessa lista se non c'è nulla da cambiare
 * (tiro già `landed`, senza dadi 3D, o non presente).
 */
export function markRollLanded(rolls: DiceRoll[], published: Pick<DiceRoll, 'id' | 'formula' | 'manual' | 'landed'>): DiceRoll[] {
    if (!published.id || published.landed || !awaitsPhysicalDice(published)) return rolls;
    const index = rolls.findIndex(r => r.id === published.id);
    if (index < 0 || rolls[index].landed) return rolls;
    return rolls.map((r, i) => (i === index ? { ...r, landed: true } : r));
}

/** Il tiro come esce dal dispositivo: `landed` è solo locale e non va nel payload della sessione. */
export function withoutLanded(roll: DiceRoll): DiceRoll {
    if (roll.landed === undefined) return roll;
    const copy = { ...roll };
    delete copy.landed;
    return copy;
}

/** Segnaposto mostrato al posto di totale ed esito mentre i dadi 3D sono ancora in volo. */
export const PENDING_RESULT_MARK = '…';

/** Parte di un tiro che serve a decidere se è definitivo. `landed`: i dadi 3D si sono fermati (o non atterreranno più) e il totale è quello vero. */
export interface InlineRollLike {
    formula: string;
    manual?: boolean;
    landed?: boolean;
    total: number;
}

/** Definitivo: tiro manuale / senza dadi da lanciare, oppure dadi 3D già fermi. Un tiro assente non è definitivo. */
export function isRollFinal(roll: Pick<InlineRollLike, 'formula' | 'manual' | 'landed'> | undefined): boolean {
    if (!roll) return false;
    return !awaitsPhysicalDice(roll) || roll.landed === true;
}

/** Totale da scrivere accanto al tiro: il numero se definitivo, «…» se provvisorio. */
export function inlineTotalText(roll: InlineRollLike): string {
    return isRollFinal(roll) ? String(roll.total) : PENDING_RESULT_MARK;
}

/**
 * d20 per l'esito di una prova tenuta in stato dal componente. `live` è il tiro nel registro dei tiri: se c'è decide `landed`
 * (provvisorio → `undefined`, esito «in attesa»). Se il registro non lo tiene più (svuotato prima che i dadi si fermassero)
 * i dadi non daranno altro risultato: vale l'ultimo d20 definitivo visto, altrimenti il valore pre-tirato (`provisional`).
 */
export function flatNaturalFor<R extends { total: number; rolls: readonly { sides: number; results: readonly number[] }[] }>(
    live: (R & InlineRollLike) | undefined,
    lastSeen: number | undefined,
    provisional: R | undefined,
    naturalD20: (roll: R) => number,
): number | undefined {
    if (live) return isRollFinal(live) ? naturalD20(live) : undefined;
    if (lastSeen !== undefined) return lastSeen;
    return provisional ? naturalD20(provisional) : undefined;
}

/** Valore del d20 su cui calcolare un esito: `undefined` finché il tiro non è definitivo (l'esito mostra «…»). */
export function settledNatural(
    roll: (InlineRollLike & { rolls: readonly { sides: number; results: readonly number[] }[] }) | undefined,
    naturalD20: (roll: { total: number; rolls: readonly { sides: number; results: readonly number[] }[] }) => number,
): number | undefined {
    return roll && isRollFinal(roll) ? naturalD20(roll) : undefined;
}
