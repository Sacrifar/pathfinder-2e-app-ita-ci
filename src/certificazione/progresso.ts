import fs from 'node:fs';
import { join } from 'node:path';

type Strato = 'numeri' | 'situazioni' | 'scelte' | 'proprieta' | 'scheda' | 'comandi' | 'pannelli' | 'salvataggio' | 'browser';

export function nomeAvanzamento(strato: Strato, parte: number, parti: number) {
    // browser-N-di-M.json è riservato al copione, anche se le cartelle coincidono.
    const nome = strato === 'browser' ? 'progresso-browser' : strato;
    const suffisso = parti > 1 ? `-${parte}-di-${parti}` : '';
    return nome + suffisso + '.json';
}

function avvia(strato: Strato, totali: number) {
    const dir = process.env.CERT_PROGRESSO;
    if (!dir) return () => {};

    const parti = Number(process.env.CERT_PARTI ?? 1);
    const parte = Number(process.env.CERT_PARTE ?? 0);
    const file = join(dir, nomeAvanzamento(strato, parte, parti));
    const temporaneo = file + '.' + process.pid + '.tmp';
    const inizio = Date.now();
    const eseguiti: { id: string; scarti: number; gesti?: string[] }[] = [];
    let scarti = 0;

    function pubblica(ultimo: string | null, nuovi = 0, inCostruzione?: string, gesti?: string[]) {
        const ora = Date.now();
        if (ultimo !== null) eseguiti.push({ id: ultimo, scarti: nuovi, gesti });
        scarti += nuovi;
        const fatti = eseguiti.length;
        const stato = {
            strato, ...(parti > 1 && { parte, parti }),
            ...(inCostruzione && { fase: 'costruzione', inCostruzione }),
            fatti, totali, percentuale: Math.round(100 * fatti / totali), ultimo, scarti, eseguiti,
            inizio: new Date(inizio).toISOString(),
            aggiornamento: new Date(ora).toISOString(),
            fineStimata: fatti ? new Date(inizio + Math.round((ora - inizio) * totali / fatti)).toISOString() : null,
        };
        fs.writeFileSync(temporaneo, JSON.stringify(stato) + '\n');
        fs.renameSync(temporaneo, file);
    }

    fs.mkdirSync(dir, { recursive: true });
    pubblica(null);
    return pubblica;
}

/** La verifica riparte con il proprio cronometro, anche quando riusa un campione già pronto. */
export function preparaCampione<T>(strato: Strato, totali: number, genera: (segnala: (id: string) => void) => Iterable<T>): T[] {
    const pubblica = avvia(strato, totali);
    const casi = [...genera(id => pubblica(null, 0, id))];
    pubblica(null);
    return casi;
}

/** Un contatore per giro. Passare solo gli scarti del personaggio appena concluso. */
export function progresso(strato: Strato, totali: number) {
    const pubblica = avvia(strato, totali);
    return (id: string, scarti: number, gesti?: string[]) => pubblica(id, scarti, undefined, gesti);
}
