import fs from 'node:fs';
import { join } from 'node:path';

type Strato = 'numeri' | 'situazioni' | 'scelte' | 'proprieta' | 'scheda' | 'comandi' | 'pannelli';

/** Un contatore per giro. Passare solo gli scarti del personaggio appena concluso. */
export function progresso(strato: Strato, totali: number): (id: string, scarti: number) => void {
    const dir = process.env.CERT_PROGRESSO;
    if (!dir) return () => {};

    const parti = Number(process.env.CERT_PARTI ?? 1);
    const parte = Number(process.env.CERT_PARTE ?? 0);
    const suffisso = parti > 1 ? `-${parte}-di-${parti}` : '';
    const file = join(dir, strato + suffisso + '.json');
    const temporaneo = file + '.' + process.pid + '.tmp';
    const inizio = Date.now();
    let fatti = 0;
    let scarti = 0;

    function pubblica(ultimo: string | null) {
        const ora = Date.now();
        const stato = {
            strato, ...(parti > 1 && { parte, parti }),
            fatti, totali, percentuale: Math.round(100 * fatti / totali), ultimo, scarti,
            inizio: new Date(inizio).toISOString(),
            aggiornamento: new Date(ora).toISOString(),
            fineStimata: fatti ? new Date(inizio + Math.round((ora - inizio) * totali / fatti)).toISOString() : null,
        };
        fs.writeFileSync(temporaneo, JSON.stringify(stato) + '\n');
        fs.renameSync(temporaneo, file);
    }

    fs.mkdirSync(dir, { recursive: true });
    pubblica(null);
    return (id, nuovi) => {
        fatti++;
        scarti += nuovi;
        pubblica(id);
    };
}
