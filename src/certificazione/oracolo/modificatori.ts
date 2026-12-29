/**
 * Bonus e penalità (Player Core p. 400-401, «Bonuses» e «Penalties»): dello stesso tipo conta solo il bonus più alto e la
 * penalità peggiore; bonus e penalità dello stesso tipo si applicano entrambi; le penalità senza tipo si sommano tutte.
 * I bonus senza tipo non esistono nel Player Core: qui si sommano come le penalità (caso di riserva, mai usato dalle condizioni).
 */

export type TipoModificatore = 'status' | 'circumstance' | 'item' | 'untyped';

export interface Modificatore {
    tipo: TipoModificatore;
    valore: number;
    fonte: string;
}

export function totale(mods: readonly Modificatore[]): number {
    let somma = 0;
    for (const tipo of ['status', 'circumstance', 'item'] as const) {
        const dello = mods.filter(m => m.tipo === tipo);
        const bonus = dello.filter(m => m.valore > 0).map(m => m.valore);
        const penalita = dello.filter(m => m.valore < 0).map(m => m.valore);
        if (bonus.length) somma += Math.max(...bonus);
        if (penalita.length) somma += Math.min(...penalita);
    }
    for (const m of mods) if (m.tipo === 'untyped') somma += m.valore;
    return somma;
}
