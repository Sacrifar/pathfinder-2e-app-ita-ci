import type { CombatantStats } from './gmCombatantStats';
import { addMonsterCopies, clampMonsterCopies, type InitiativeEntry } from './gmSessionLogic';

/**
 * Avvio di un incontro preparato (F6 L11, correzioni): tutte le creature entrano nella tabella con UNA sola scrittura, cosi' l'avvio e'
 * tutto o niente. Questo file e' la parte pura; la scrittura serializzata sta in `gmSession.ts` (`addSessionMonsterBatch`).
 */
export interface MonsterBatchItem {
    monster: { name: string; monsterId?: string; dex: number; stats?: CombatantStats; isNpc?: boolean };
    count: number;
}

/** Errore di `addSessionMonsterBatch` quando il documento della sessione non esiste: nulla e' stato aggiunto. */
export const SESSION_MISSING = 'session-missing';

/** Quante copie entrano davvero (ogni voce e' limitata come in `addMonsterCopies`). */
export function batchCopyCount(items: readonly MonsterBatchItem[]): number {
    return items.reduce((sum, item) => sum + clampMonsterCopies(item.count), 0);
}

/**
 * Le copie di tutte le voci, nell'ordine dell'elenco, dopo i combattenti gia' in tabella. La numerazione dei gemelli e' quella di L1
 * (`appendCombatant`): un secondo gruppo dello stesso nome continua la numerazione del primo. L'ordine di tabella (`order`) cresce
 * lungo tutto l'elenco, cosi' le voci successive non finiscono prima delle precedenti.
 */
export function addMonsterBatch(
    monsters: InitiativeEntry[], items: readonly MonsterBatchItem[], makeId: () => string, baseOrder: number,
): InitiativeEntry[] {
    let next = monsters;
    let added = 0;
    for (const item of items) {
        next = addMonsterCopies(next, item.monster, item.count, makeId, baseOrder + added / 1000);
        added += clampMonsterCopies(item.count);
    }
    return next;
}
