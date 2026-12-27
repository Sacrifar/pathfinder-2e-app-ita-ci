/** Lettura della stampa degli incantesimi, comune ai numeri e alla scheda. */
import type { PrintPage4, SpellPageLine } from '../../utils/printSpellPage';

/** Le righe di tutte le facciate, in ordine di lettura. */
export const righeMagie = (pagina: PrintPage4 | null): SpellPageLine[] =>
    pagina ? [pagina.columns, ...pagina.additionalPages].flatMap(f => f.columns.flat()) : [];

export interface RigaRepertorio { nome: string; rango: number; distintivo: boolean }

/** Gli incantesimi stampati sotto i gradi della voce di classe. `compatta`: la voce porta la nota «tutto il repertorio è distintivo». */
export function repertorioStampato(righe: SpellPageLine[]) {
    const incantesimi: RigaRepertorio[] = [];
    let dentro = false, rango = 0, compatta = false;
    for (const x of righe) {
        if (x.kind === 'entry') { dentro = x.entryKind === 'class'; rango = 0; }
        else if (x.kind === 'heading') { dentro &&= x.id === 'cantrips'; rango = 0; }
        else if (x.kind === 'rank') rango = x.rank;
        else if (x.kind === 'all-signature') compatta ||= dentro;
        else if (x.kind === 'spell' && dentro && rango && !x.empty) incantesimi.push({ nome: x.name, rango, distintivo: !!x.signature });
    }
    return { compatta, incantesimi };
}

/**
 * Supremo Eclettismo: tutto il repertorio è distintivo, quindi ogni incantesimo si lancia dal suo grado in su (Player Core,
 * Signature Spells). La stampa può scriverlo in due modi: a ogni grado con slot, oppure una volta sola al suo grado, con la nota.
 * In tutti e due deve esserci ogni incantesimo del repertorio, con la stella.
 */
export function repertorioDistintivo(repertorio: { nome: string; rango: number }[], gradi: number[], compatta: boolean): RigaRepertorio[] {
    return gradi.flatMap(rango => repertorio.filter(s => (compatta ? s.rango === rango : s.rango <= rango))
        .map(s => ({ nome: s.nome, rango, distintivo: true })));
}
