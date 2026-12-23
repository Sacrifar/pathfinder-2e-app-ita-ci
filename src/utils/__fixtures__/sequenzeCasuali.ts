/**
 * Prove a sequenze casuali di gesti (fast-check): seme fisso, pochi casi in CI, racconto leggibile quando falliscono.
 * Giri lunghi: FC_CASI (quanti casi per prova) e FC_SEME (vedi docs/COMANDI.md).
 */
import * as fc from 'fast-check';

const numero = (nome: string, normale: number) => Number(process.env[nome]) || normale;

/**
 * `esegui` riceve i gesti e un diario: ci scrive ogni gesto fatto e lancia un errore al primo che lascia la scheda diversa dal modello.
 * Il fallimento stampa l'errore e il diario della sequenza ridotta, non l'oggetto generato.
 * `inCi`: casi e seme della CI, scelti perché ritrovino i difetti già corretti (docs/report/fast-check.md).
 */
export async function provaSequenze<Caso>(sequenze: fc.Arbitrary<Caso>, inCi: { casi: number; seme: number }, esegui: (caso: Caso, diario: string[]) => void | Promise<void>) {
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
    }), { seed: numero('FC_SEME', inCi.seme), numRuns: numero('FC_CASI', inCi.casi), plugins: [racconto] });
}
