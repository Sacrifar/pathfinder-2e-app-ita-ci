/**
 * Prove a sequenze casuali di gesti (fast-check): seme fisso, pochi casi in CI, racconto leggibile quando falliscono.
 * Giri lunghi: FC_CASI (quanti casi per prova) e FC_SEME (vedi docs/COMANDI.md).
 */
import * as fc from 'fast-check';

function numero(nome: string, normale: number, minimo: number): number {
    const scritto = process.env[nome]?.trim();
    if (!scritto) return normale;
    const valore = Number(scritto);
    if (!Number.isInteger(valore) || valore < minimo) throw new Error(`${nome}=${scritto}: serve un numero intero, almeno ${minimo}`);
    return valore;
}

/**
 * `esegui` riceve i gesti e un diario: ci scrive ogni gesto fatto e lancia un errore al primo che lascia la scheda diversa dal modello.
 * Il fallimento stampa l'errore e il diario della sequenza ridotta, non l'oggetto generato.
 * `inCi`: casi e seme della CI, scelti perché ritrovino i difetti già corretti (docs/report/fast-check.md). `sempre`: sequenze scritte
 * a mano, provate per prime e in più dei casi, con qualunque seme.
 */
export async function provaSequenze<Caso>(sequenze: fc.Arbitrary<Caso>, inCi: { casi: number; seme: number; sempre?: Caso[] },
    esegui: (caso: Caso, diario: string[]) => void | Promise<void>) {
    const sempre = inCi.sempre ?? [];
    const racconto: fc.Plugin<[Caso]> = () => ({
        onAllRunsComplete: esito => {
            if (!esito.failed) return;
            const errore = esito.errorInstance;
            throw new Error(`${errore instanceof Error ? errore.message : String(errore)}\nTrovata al caso ${esito.numRuns}, seme ${esito.seed}`, { cause: errore });
        },
    });
    await fc.assert(fc.asyncProperty(sequenze, async caso => {
        const diario: string[] = [];
        try {
            await esegui(caso, diario);
        } catch (errore) {
            throw new Error(`${errore instanceof Error ? errore.message : String(errore)}\nSequenza: ${diario.join(' → ')}`, { cause: errore });
        }
    }), { seed: numero('FC_SEME', inCi.seme, 0), numRuns: sempre.length + numero('FC_CASI', inCi.casi, 1), examples: sempre.map((caso): [Caso] => [caso]), plugins: [racconto] });
}
