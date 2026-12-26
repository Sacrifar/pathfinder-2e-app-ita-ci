/**
 * Identità e usi delle righe innate (`spellcasting.innateSpells`). Una riga è «un incantesimo da una fonte»: due talenti che
 * danno lo stesso incantesimo hanno due righe con usi propri; le righe con lo stesso `usesGroup` («X o Y, scegli a ogni
 * lancio») si dividono un uso solo. Solo tipi in ingresso: nessun import del loader.
 */
import type { CharacterFeat, InnateSpell } from '../types/character';

/** `InnateSpell.formOnly`: la forma è quella del drago scelto con Dragon Disciple Dedication (Shape of the Dragon) */
export const DISCIPLE_DRAGON_FORM = 'disciple-dragon';

/** `InnateSpell.formOnly`: la forma è l'esemplare draconico del retaggio, allargata dai talenti di stirpe (Form of the Dragon) */
export const EXEMPLAR_DRAGON_FORM = 'draconic-exemplar';

export const innateFeatOrigin = (feat: Partial<CharacterFeat>): string =>
    feat.innateOrigin ?? `${feat.level ?? 1}:${feat.slotType ?? feat.source}`;

export const innateFeatSlot = (feat: Partial<CharacterFeat>): string =>
    `${innateFeatOrigin(feat)}:${feat.innateCopy ?? 0}`;

export const innateRowKey = (row: Pick<InnateSpell, 'spellId' | 'source' | 'sourceKey' | 'itemGrantKey' | 'copyKey'>): string =>
    row.itemGrantKey ?? `${row.sourceKey ?? row.source}|${row.spellId}${row.copyKey ? '|' + row.copyKey : ''}`;

/** Custom Pack effects also have a grant key, but only inventory grants keep their uses on the item. */
export const usesOnSheet = (row: InnateSpell): boolean => !row.itemGrantKey || row.sourceType === 'feat';

const spentUses = (row: InnateSpell) => row.maxUses >= 999 ? 0
    : Math.max(0, row.maxUses - row.uses) + (row.spentBeyondMax ?? 0);

/**
 * Riporta gli usi della scheda salvata sulle righe appena ricostruite. Prima le righe della stessa fonte (`sourceKey`, o il
 * nome della fonte nelle schede salvate prima che la chiave esistesse); poi, per le sole righe salvate senza chiave, quelle
 * dello stesso incantesimo rimaste libere (una riga fusa dal vecchio registro con un nome di fonte diverso). Infine le righe
 * di un gruppo prendono tutte l'uso più basso del gruppo.
 */
export function keepInnateUses(rows: readonly InnateSpell[], previous: readonly InnateSpell[], legacyKeys?: ReadonlyMap<string, string>): InnateSpell[] {
    const free = new Set(previous);
    const claim = (match: (old: InnateSpell) => boolean): InnateSpell | undefined => {
        const old = previous.find(p => free.has(p) && match(p));
        if (old) free.delete(old);
        return old;
    };
    // Reserve exact copies first. A pre-copy save can supply each of its counters only once.
    const own = rows.map(row => claim(old => old.spellId === row.spellId && innateRowKey(old) === innateRowKey(row)));
    const legacy = (old: InnateSpell, row: InnateSpell) => {
        if (old.spellId !== row.spellId || old.copyKey) return false;
        if (row.itemGrantKey) return !!old.itemGrantKey && old.itemGrantKey === legacyKeys?.get(row.itemGrantKey);
        return !old.itemGrantKey && (old.sourceKey ? old.sourceKey === row.sourceKey : old.source === row.source);
    };
    rows.forEach((row, i) => {
        const key = row.itemGrantKey;
        // A Custom Pack feat that became repeatable had just one counter. Only one copy can claim it.
        const single = key?.replace(/(@feat:)\d+:[^:]+:\d+$/, '$1');
        if (single && single !== key) {
            own[i] ??= claim(old => old.spellId === row.spellId && old.itemGrantKey === single);
        }
        // Intermediate saves could have a full active slot and a spent dormant slot for ONE feat.
        // Keep the larger expenditure, never sum the two. A specialization has its own spec:N key.
        if (!own[i] && key?.endsWith('@feat:')) {
            for (const old of free) {
                if (old.spellId !== row.spellId || !old.itemGrantKey?.startsWith(key)
                    || !/^\d+:[^:]+:\d+$/.test(old.itemGrantKey.slice(key.length))) continue;
                if (!own[i] || spentUses(old) > spentUses(own[i])) own[i] = old;
                free.delete(old);
            }
        }
        own[i] ??= claim(old => legacy(old, row));
    });
    const spent = rows.map((row, i) => {
        const old = own[i] ?? claim(old => !row.itemGrantKey && !old.itemGrantKey
            && !old.sourceKey && !old.copyKey && old.spellId === row.spellId);
        if (!old || old.maxUses >= 999) return 0;
        // Old hourly counters counted down from 24. A positive remainder still grants today's single use.
        if (row.period && !old.period && old.maxUses === 24) return old.uses > 0 ? 0 : 1;
        return spentUses(old);
    });
    return rows.map((row, i) => {
        if (row.maxUses <= 0 || row.maxUses >= 999) return row;
        const used = row.usesGroup ? Math.max(...spent.filter((_, j) => sharesUse(row, rows[j]))) : spent[i];
        return { ...row, uses: Math.max(0, row.maxUses - used),
            ...(used > row.maxUses ? { spentBeyondMax: used - row.maxUses } : {}) };
    });
}

const sharesUse = (a: InnateSpell, b: InnateSpell) => a === b || (!!a.usesGroup && a.usesGroup === b.usesGroup && a.copyKey === b.copyKey);

function refill({ spentBeyondMax: _spent, ...row }: InnateSpell, uses: number): InnateSpell {
    return { ...row, uses };
}

/** Ridà l'uso a una riga «1 all'ora / ogni 10 minuti» (e al suo gruppo): il tempo lo tiene il tavolo */
export function restoreInnateUse(rows: readonly InnateSpell[], rowKey: string): InnateSpell[] {
    const target = rows.find(row => innateRowKey(row) === rowKey);
    if (!target?.period || target.period === 'week') return [...rows];
    return rows.map(row => (sharesUse(target, row) ? refill(row, row.maxUses) : row));
}

/** Riposo lungo: gli usi tornano al massimo, tranne quelli settimanali finché il giocatore non dice che è passata una settimana */
export function restInnateUses(rows: readonly InnateSpell[], maxOf: (row: InnateSpell) => number, weekPassed: boolean): InnateSpell[] {
    return rows.map(row => (row.period === 'week' && !weekPassed ? row : refill(row, maxOf(row))));
}

/** Gli usi settimanali spesi: la finestra del riposo li conta accanto alla spunta della settimana */
export const countSpentWeeklyInnateUses = (rows: readonly InnateSpell[]): number =>
    rows.reduce((sum, row) => (row.period === 'week' ? sum + Math.max(0, row.maxUses - row.uses) : sum), 0);

/** Spende un uso della riga con quella chiave, e di tutte le righe del suo gruppo. */
export function spendInnateUse(rows: readonly InnateSpell[], rowKey: string): InnateSpell[] {
    const target = rows.find(row => innateRowKey(row) === rowKey);
    if (!target) return [...rows];
    return rows.map(row => (sharesUse(target, row)
        ? { ...row, uses: Math.max(0, row.uses - 1) }
        : row));
}
