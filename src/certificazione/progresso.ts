import fs from 'node:fs';
import { join } from 'node:path';
import type { ClasseAttesa as Classe } from './atteso.schema';

type Strato = 'numeri' | 'situazioni' | 'scelte' | 'proprieta' | 'scheda' | 'comandi' | 'pannelli' | 'salvataggio' | 'browser'
    | 'rimozione' | 'scenari' | 'stato' | 'offerta' | 'apertura' | 'copie' | 'oggetti';

export function nomeAvanzamento(strato: Strato, parte: number, parti: number) {
    // browser-N-di-M.json è riservato al copione, anche se le cartelle coincidono.
    const nome = strato === 'browser' ? 'progresso-browser' : strato;
    const suffisso = parti > 1 ? `-${parte}-di-${parti}` : '';
    return nome + suffisso + '.json';
}

/** Il file con i rilievi incontrati da una parte: solo il passo finale, che li ha tutti, sa quali voci di eccezioni.json sono superate. */
export const nomeVoci = (strato: Strato, parte: number, parti: number) => 'voci-' + nomeAvanzamento(strato, parte, parti);

function scrivi(file: string, dati: unknown) {
    const temporaneo = file + '.' + process.pid + '.tmp';
    fs.writeFileSync(temporaneo, JSON.stringify(dati) + '\n');
    fs.renameSync(temporaneo, file);
}

/**
 * Raccoglie i rilievi di tutto il file di prova. `da` è il PG, o un'altra provenienza dichiarata in matrice.mjs (il catalogo dei dati).
 * Si registra anche un elenco vuoto: chi non registra niente non può passare per chi non ha incontrato niente.
 */
export function registroVoci(strato: Strato) {
    const dir = process.env.CERT_PROGRESSO;
    const parti = Number(process.env.CERT_PARTI ?? 1);
    const parte = Number(process.env.CERT_PARTE ?? 0);
    const elenchi: { da: string; classe: Classe; voci: string[] }[] = [];
    return {
        registra(da: string, classe: Classe, voci: Iterable<string>) {
            elenchi.push({ da, classe, voci: [...new Set(voci)] });
            if (!dir) return;
            fs.mkdirSync(dir, { recursive: true });
            scrivi(join(dir, nomeVoci(strato, parte, parti)), { strato, parte, parti, elenchi });
        },
        viste: (classe: Classe) => [...new Set(elenchi.filter(e => e.classe === classe).flatMap(e => e.voci))],
    };
}

function avvia(strato: Strato, totali: number) {
    const dir = process.env.CERT_PROGRESSO;
    if (!dir) return () => {};

    const parti = Number(process.env.CERT_PARTI ?? 1);
    const parte = Number(process.env.CERT_PARTE ?? 0);
    const file = join(dir, nomeAvanzamento(strato, parte, parti));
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
        scrivi(file, stato);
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
