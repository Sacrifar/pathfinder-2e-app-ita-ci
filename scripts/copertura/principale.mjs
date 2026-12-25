// Parte del fornitore che gira nel processo principale di Vitest: unisce i contatori dei processi e li riporta ai sorgenti TypeScript.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import modulo from '@vitest/coverage-istanbul';
import libCoverage from 'istanbul-lib-coverage';
import libSourceMaps from 'istanbul-lib-source-maps';
import { contaEseguite } from './confronto.mjs';

const somma = (a, b) => a.map((n, i) => n + b[i]);

export function leggiGrezzi(dir) {
    const nomi = readdirSync(dir);
    const processi = nomi.filter(n => n.startsWith('mappe-')).map(n => n.slice('mappe-'.length, -'.jsonl'.length));
    if (!processi.length) throw new Error('Nessun processo ha scritto la copertura');
    const unici = new Map();
    for (const id of processi) {
        const contatori = JSON.parse(readFileSync(join(dir, 'contatori-' + id + '.json'), 'utf8'));
        const righe = readFileSync(join(dir, 'mappe-' + id + '.jsonl'), 'utf8').split('\n').filter(Boolean);
        if (righe.length !== contatori.length) throw new Error('Processo ' + id + ': mappe e contatori non corrispondono');
        for (const [i, riga] of righe.entries()) {
            const mappe = JSON.parse(riga);
            const chiave = mappe.path + '\0' + mappe.hash;
            const [s, f, b] = contatori[i];
            const voce = unici.get(chiave);
            if (!voce) unici.set(chiave, { mappe, s, f, b });
            else {
                voce.s = somma(voce.s, s);
                voce.f = somma(voce.f, f);
                voce.b = voce.b.map((rami, j) => somma(rami, b[j]));
            }
        }
    }
    return { processi: processi.length, voci: [...unici.values()] };
}

const conChiavi = (mappa, valori) => Object.fromEntries(Object.keys(mappa).map((k, i) => [k, valori[i]]));

async function aiSorgenti(mappa) {
    return libCoverage.createCoverageMap(await libSourceMaps.createSourceMapStore().transformCoverage(mappa));
}

export async function creaFornitore() {
    const fornitore = await (modulo.default ?? modulo).getProvider();
    const opzioni = fornitore.resolveOptions.bind(fornitore);
    // Vitest passa ai processi le opzioni risolte: senza questo caricherebbero il modulo istanbul originale.
    fornitore.resolveOptions = () => ({ ...opzioni(), provider: 'custom', customProviderModule: process.env.COPERTURA_FORNITORE });

    // I moduli strumentati li vede questo processo: è un conto indipendente da ciò che i processi delle prove riescono a scrivere.
    const strumentati = new Set();
    const strumenta = fornitore.onFileTransform.bind(fornitore);
    fornitore.onFileTransform = (codice, id, contesto) => {
        const esito = strumenta(codice, id, contesto);
        if (esito) strumentati.add(id.replace(/\?.*$/, ''));
        return esito;
    };

    fornitore.generateCoverage = async () => {
        const trasformati = [...strumentati]; // prima dei file mai importati, che si strumentano più sotto
        const { processi, voci } = leggiGrezzi(process.env.COPERTURA_GREZZI);
        // Una mappa per ogni versione trasformata dello stesso file: si uniscono solo dopo il ritorno ai sorgenti.
        const versioni = [];
        const viste = new Map();
        for (const { mappe, s, f, b } of voci) {
            const n = viste.get(mappe.path) ?? 0;
            viste.set(mappe.path, n + 1);
            versioni[n] ??= libCoverage.createCoverageMap({});
            versioni[n].addFileCoverage({ ...mappe, s: conChiavi(mappe.statementMap, s), f: conChiavi(mappe.fnMap, f),
                b: conChiavi(mappe.branchMap, b) });
        }
        const totale = libCoverage.createCoverageMap({});
        for (const v of versioni) totale.merge(await aiSorgenti(v));

        const radice = fornitore.ctx.config.root;
        const corto = p => relative(radice, p).replaceAll('\\', '/');
        // Un solo lavoro aggiunge i file che non ha importato, con conteggi a zero.
        let istruzioni;
        if (process.env.COPERTURA_TUTTI === '1') {
            const vuoti = await fornitore.getCoverageMapForUncoveredFiles([...viste.keys()]);
            istruzioni = {};
            for (const { mappe } of voci) istruzioni[corto(mappe.path)] = Object.keys(mappe.statementMap).length;
            for (const p of vuoti.files()) istruzioni[corto(p)] = Object.keys(vuoti.fileCoverageFor(p).statementMap).length;
            totale.merge(await aiSorgenti(vuoti));
        }
        const eseguiti = new Set([...viste.keys()].map(p => p.replace(/\?.*$/, '')));
        const senzaContatori = trasformati.filter(p => !eseguiti.has(p)).map(corto);
        const file = totale.files().length, eseguite = contaEseguite(totale.toJSON());
        writeFileSync(process.env.COPERTURA_PARTE, JSON.stringify({ processi, moduli: viste.size, trasformati: trasformati.length, senzaContatori,
            file, eseguite, piuVersioni: [...viste].filter(([, n]) => n > 1).map(([p]) => corto(p)), istruzioni }));
        console.log('Copertura:', processi, 'processi,', viste.size, 'moduli eseguiti su', trasformati.length, 'strumentati,', file, 'file nel rapporto,',
            eseguite, 'istruzioni eseguite; senza contatori:', senzaContatori.slice(0, 20));
        return totale;
    };
    return fornitore;
}
