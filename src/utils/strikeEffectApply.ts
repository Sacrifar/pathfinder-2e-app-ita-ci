import { isValuedCondition, type ConditionOp } from '../services/gmCombatantConditions';

/**
 * F6 L17-9. «Applica a…» dall'esito della manovra di un Colpo (Afferrare, Sgambettare…): la condizione proposta si scrive sulla riga scelta
 * del tracker. Le righe-mostro vanno in `session.monsters[].conditions` (`updateSessionMonsterConditions`), i PG in `session.playerConditions`
 * (`updateSessionPlayerConditions`, L17-10). Niente logica di scrittura qui: i due servizi sono già serializzati, idempotenti (una condizione
 * già presente non si duplica) e non scrivono se la riga o il membro non ci sono più (in quel caso rispondono `false`).
 */

export interface ApplyTargetRow {
    /** Id della riga del tracker (mostro) o uid del membro (PG). */
    id: string;
    label: string;
}

/** `false` = niente scritto perché il bersaglio non c'è più (o non può averla); `true`/nulla = la condizione c'è. */
type WriteResult = Promise<boolean | void> | boolean | void;

export interface StrikeApplyTargets {
    monsters: ApplyTargetRow[];
    players: ApplyTargetRow[];
    onMonsterCondition: (id: string, op: ConditionOp) => WriteResult;
    onPlayerCondition: (uid: string, op: ConditionOp) => WriteResult;
}

export type ApplyTarget = { kind: 'monster' | 'player'; id: string };

/**
 * Le operazioni da scrivere per le condizioni proposte: una `add` per condizione, con valore 1 dove la condizione ne ha uno.
 * Trattenuto sostituisce Afferrato (Monster Core, Afferrare: con il successo critico la creatura è trattenuta, non più afferrata):
 * prima si toglie Afferrato.
 */
export function conditionOpsFor(conditionIds: readonly string[]): ConditionOp[] {
    const ids = [...new Set(conditionIds)];
    const ops: ConditionOp[] = [];
    if (ids.includes('restrained') && !ids.includes('grabbed')) ops.push({ type: 'remove', id: 'grabbed' });
    for (const id of ids) ops.push(isValuedCondition(id) ? { type: 'add', id, value: 1 } : { type: 'add', id });
    return ops;
}

/**
 * Chiave con cui lo statblock monta «Applica a…»: cambia a ogni tiro nuovo (id del tiro) e a ogni esito diverso, così lo stato «applicato»
 * e il menu aperto di un esito non restano sul successivo.
 */
export function strikeApplyKey(rollId: string | undefined, conditionIds: readonly string[]): string {
    return `${rollId ?? ''}:${conditionIds.join(',')}`;
}

/**
 * Scrive le condizioni sul bersaglio scelto, una dopo l'altra (le scritture della stessa sessione sono già accodate dai servizi).
 * Risponde `false` se il bersaglio non c'era più e non è stato scritto nulla.
 */
export async function applyConditionsToTarget(
    handlers: Pick<StrikeApplyTargets, 'onMonsterCondition' | 'onPlayerCondition'>,
    target: ApplyTarget,
    conditionIds: readonly string[],
): Promise<boolean> {
    for (const op of conditionOpsFor(conditionIds)) {
        const result = target.kind === 'monster' ? await handlers.onMonsterCondition(target.id, op) : await handlers.onPlayerCondition(target.id, op);
        if (result === false) return false;
    }
    return true;
}

/**
 * I bersagli del tracker: tutte le righe del tavolo tranne quella a cui appartiene lo statblock (il mostro non applica la presa a se stesso)
 * e, solo in una sessione col GM, i giocatori presenti. Un nome ripetuto si distingue con il numero d'ordine tra TUTTE le righe con quel
 * nome (contate prima di togliere l'attaccante, come nel selettore dello statblock: «Lupo (2)» è la stessa riga nei due elenchi) e ogni riga
 * porta la sua iniziativa («Lupo (2) · 14»).
 */
export function buildStrikeApplyTargets({ rows, excludeRowId, players, gmless }: {
    rows: ReadonlyArray<{ id: string; name: string; total?: number }>;
    excludeRowId?: string;
    players: ReadonlyArray<{ uid: string; characterName: string }>;
    gmless?: boolean;
}): Pick<StrikeApplyTargets, 'monsters' | 'players'> {
    const seen = new Map<string, number>();
    const monsters = rows.flatMap(row => {
        const ordinal = (seen.get(row.name) ?? 0) + 1;
        seen.set(row.name, ordinal);
        if (row.id === excludeRowId) return [];
        const repeated = rows.filter(other => other.name === row.name).length > 1;
        const name = repeated ? `${row.name} (${ordinal})` : row.name;
        return [{ id: row.id, label: typeof row.total === 'number' ? `${name} · ${row.total}` : name }];
    });
    return {
        monsters,
        players: gmless ? [] : players.map(player => ({ id: player.uid, label: player.characterName })),
    };
}
