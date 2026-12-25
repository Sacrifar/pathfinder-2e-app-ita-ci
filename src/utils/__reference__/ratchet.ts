/**
 * Confronto scheda / oracolo / àncora con il ratchet delle divergenze note (`spec.known`), per OGNI campo:
 * numeri di scheda, abilità, modificatori, gradi di competenza, grado e caratteristica degli incantesimi.
 * Sta in un modulo a parte (non dentro il test) così lo prova `ratchet.test.ts` e i lotti futuri non toccano file condivisi.
 */
import { expect } from 'vitest';
import type { Calc } from './oracle';
import type { KnownDiff, KnownField } from './referenceSpec';

export interface RatchetContext {
    /** Id della spec, per i messaggi */
    specId: string;
    level: number;
    known: readonly KnownDiff[] | undefined;
}

type Value = number | string | undefined;

/**
 * - con una `known` per (livello, campo): la scheda DEVE mostrare ancora il valore sbagliato dichiarato e DEVE essere ≠ oracolo
 *   (se il bug è chiuso o la voce è superflua, il test diventa rosso: va tolta);
 * - senza `known`: scheda = oracolo.
 * Se c'è un'àncora scritta a mano, l'oracolo deve coincidere con essa (sempre, anche con una `known`).
 */
export function checkField(ctx: RatchetContext, field: KnownField, sheetValue: Value, oracle: Calc | Value, anchor?: Value): void {
    const where = `${ctx.specId} L${ctx.level} ${field}`;
    const oracleValue = typeof oracle === 'object' ? oracle.value : oracle;
    const why = typeof oracle === 'object' ? ` (${oracle.why})` : '';
    if (anchor !== undefined) expect(oracleValue, `${where}: l'oracolo non coincide con l'àncora scritta a mano`).toBe(anchor);
    const known = (ctx.known ?? []).find(k => k.level === ctx.level && k.field === field);
    if (known) {
        expect(sheetValue, `${where}: la scheda non mostra più il valore noto ${known.sheet} (${known.bug}): chiuso il bug? togli la voce da known`).toBe(known.sheet);
        expect(sheetValue, `${where}: divergenza dichiarata (${known.bug}) ma scheda = oracolo: togli la voce da known`).not.toBe(oracleValue);
        return;
    }
    expect(sheetValue, `${where}: atteso ${oracleValue}${why}, scheda ${sheetValue}`).toBe(oracleValue);
}
