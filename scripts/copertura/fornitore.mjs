// Fornitore di copertura per vitest.copertura.config.ts: strumenta come @vitest/coverage-istanbul, ma raccoglie i contatori in modo diverso.
//
// Perché: @vitest/coverage-istanbul 2.1.9 a fine di OGNI file di prova sostituisce globalThis.__VITEST_COVERAGE__ con un oggetto vuoto.
// Con `isolate: false` i moduli già in cache continuano a contare sull'oggetto vecchio, che nessuno legge più: tutto ciò che è eseguito
// dal secondo file in poi andrebbe perso. Qui l'oggetto vive quanto il processo. A fine file si riscrivono su disco i soli contatori,
// cumulativi (~1 MB); le mappe del codice, pesanti, si scrivono una volta per modulo. Niente passa dal canale fra processi.
import { randomUUID } from 'node:crypto';
import { appendFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const CHIAVE = '__VITEST_COVERAGE__';
const STATO = Symbol.for('pf2e.copertura');

function stato() {
    return globalThis[STATO] ??= { id: process.pid + '-' + randomUUID(), oggetti: [], scritti: 0 };
}

export default {
    startCoverage() {
        if (globalThis[STATO]) return;
        const { oggetti } = stato();
        // Lo stesso file può essere trasformato in due modi (web e ssr): se il codice cambia, istanbul sostituisce l'oggetto del file.
        // Teniamo tutti gli oggetti assegnati, così i conteggi del precedente restano.
        const mappa = new Proxy({}, {
            set(t, k, v) {
                t[k] = v;
                oggetti.push(v);
                return true;
            },
        });
        // Non riscrivibile: se qualcosa lo sostituisse la misura sarebbe falsa in silenzio.
        Object.defineProperty(globalThis, CHIAVE, { value: mappa, writable: false, configurable: false });
    },

    takeCoverage() {
        return null;
    },

    stopCoverage() {
        const s = stato();
        const dir = process.env.COPERTURA_GREZZI;
        const nuovi = s.oggetti.slice(s.scritti);
        if (nuovi.length) {
            appendFileSync(join(dir, 'mappe-' + s.id + '.jsonl'), nuovi.map(o => {
                const { s: _s, f: _f, b: _b, ...mappe } = o;
                return JSON.stringify(mappe) + '\n';
            }).join(''));
            s.scritti = s.oggetti.length;
        }
        // Le chiavi dei contatori sono quelle delle mappe, nello stesso ordine numerico.
        const contatori = s.oggetti.map(o => [Object.values(o.s), Object.values(o.f), Object.values(o.b)]);
        const file = join(dir, 'contatori-' + s.id + '.json');
        // Scrittura e poi rinomina: un processo ucciso a metà non lascia un file tronco.
        writeFileSync(file + '.tmp', JSON.stringify(contatori));
        renameSync(file + '.tmp', file);
    },

    async getProvider() {
        const { creaFornitore } = await import('./principale.mjs');
        return creaFornitore();
    },
};
