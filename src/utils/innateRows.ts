/**
 * Identità e usi delle righe innate (`spellcasting.innateSpells`). Una riga è «un incantesimo da una fonte»: due talenti che
 * danno lo stesso incantesimo hanno due righe con usi propri; le righe con lo stesso `usesGroup` («X o Y, scegli a ogni
 * lancio») si dividono un uso solo. Solo tipi in ingresso: nessun import del loader.
 */
import type { InnateSpell } from '../types/character';

/** `InnateSpell.formOnly`: la forma è quella del drago scelto con Dragon Disciple Dedication (Shape of the Dragon) */
export const DISCIPLE_DRAGON_FORM = 'disciple-dragon';

/** `InnateSpell.formOnly`: la forma è l'esemplare draconico del retaggio, allargata dai talenti di stirpe (Form of the Dragon) */
export const EXEMPLAR_DRAGON_FORM = 'draconic-exemplar';

export const innateRowKey =(row: Pick<InnateSpell, 'spellId' | 'source' | 'sourceKey' | 'itemGrantKey'>): string =>
    row.itemGrantKey ?? `${row.sourceKey ?? row.source}|${row.spellId}`;

/**
 * Riporta gli usi della scheda salvata sulle righe appena ricostruite. Prima le righe della stessa fonte (`sourceKey`, o il
 * nome della fonte nelle schede salvate prima che la chiave esistesse); poi, per le sole righe salvate senza chiave, quelle
 * dello stesso incantesimo rimaste libere (una riga fusa dal vecchio registro con un nome di fonte diverso). Infine le righe
 * di un gruppo prendono tutte l'uso più basso del gruppo.
 */
export function keepInnateUses(rows: readonly InnateSpell[], previous: readonly InnateSpell[]): InnateSpell[] {
    const free = new Set(previous);
    const claim = (match: (old: InnateSpell) => boolean): InnateSpell | undefined => {
        const old = previous.find(p => free.has(p) && match(p));
        if (old) free.delete(old);
        return old;
    };
    const own = rows.map(row => claim(old => old.spellId === row.spellId
        && (old.sourceKey ? old.sourceKey === row.sourceKey : old.source === row.source)));
    const uses = rows.map((row, i) => (own[i] ?? claim(old => !old.sourceKey && old.spellId === row.spellId))?.uses ?? row.uses);
    return rows.map((row, i) => {
        const kept = row.usesGroup ? Math.min(...uses.filter((_, j) => rows[j].usesGroup === row.usesGroup)) : uses[i];
        // le righe orarie salvate col vecchio contatore (24 usi) tornano al loro uso
        return { ...row, uses: row.period ? Math.min(kept, row.maxUses) : kept };
    });
}

/** Ridà l'uso a una riga «1 all'ora / ogni 10 minuti» (e al suo gruppo): il tempo lo tiene il tavolo */
export function restoreInnateUse(rows: readonly InnateSpell[], rowKey: string): InnateSpell[] {
    const target = rows.find(row => innateRowKey(row) === rowKey);
    if (!target?.period || target.period === 'week') return [...rows];
    return rows.map(row => (row === target || (target.usesGroup && row.usesGroup === target.usesGroup) ? { ...row, uses: row.maxUses } : row));
}

/** Riposo lungo: gli usi tornano al massimo, tranne quelli settimanali finché il giocatore non dice che è passata una settimana */
export function restInnateUses(rows: readonly InnateSpell[], maxOf: (row: InnateSpell) => number, weekPassed: boolean): InnateSpell[] {
    return rows.map(row => (row.period === 'week' && !weekPassed ? row : { ...row, uses: maxOf(row) }));
}

/** Gli usi settimanali spesi: la finestra del riposo li conta accanto alla spunta della settimana */
export const countSpentWeeklyInnateUses = (rows: readonly InnateSpell[]): number =>
    rows.reduce((sum, row) => (row.period === 'week' ? sum + Math.max(0, row.maxUses - row.uses) : sum), 0);

/** Spende un uso della riga con quella chiave, e di tutte le righe del suo gruppo. */
export function spendInnateUse(rows: readonly InnateSpell[], rowKey: string): InnateSpell[] {
    const target = rows.find(row => innateRowKey(row) === rowKey);
    if (!target) return [...rows];
    return rows.map(row => (row === target || (target.usesGroup && row.usesGroup === target.usesGroup)
        ? { ...row, uses: Math.max(0, row.uses - 1) }
        : row));
}
