// @vitest-environment happy-dom
// (vitest raggruppa i file per ambiente: cosi' gira nello stesso processo delle prove sull'app intera, che spiano i globali)
import { setTimeout as nativo } from 'node:timers';
import { mocks } from '@vitest/spy';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { primaDelFile } from './testSetupSpie';

// Letti prima di ogni test: quello che i file precedenti dello stesso processo hanno lasciato (isolate:false)
const spieAllInizio = mocks.size;
const timerAllInizio = globalThis.setTimeout;

afterEach(() => { globalThis.setTimeout = timerAllInizio; });

/** Un file che spia `setTimeout` sopra uno stub, come AuthContext.app con la scheda vera. */
function filePrecedente() {
    vi.stubGlobal('setTimeout', () => 0);
    vi.spyOn(globalThis, 'setTimeout');
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
}
/** Il file dopo: `restoreAllMocks` con i tempi finti ancora accesi. */
function fileDopo() {
    vi.useFakeTimers();
    vi.restoreAllMocks();
    vi.useRealTimers();
}

describe('spie e timer fra un file di test e l\'altro', () => {
    it('un file parte senza spie in elenco e col setTimeout vero (src/testSetup.ts)', () => {
        expect(spieAllInizio).toBe(0);
        expect(timerAllInizio).toBe(nativo);
    });

    it('chiuso il file che spia, quello dopo trova e tiene il setTimeout vero', () => {
        const fineDelFile = primaDelFile();
        filePrecedente();
        fineDelFile();
        expect(globalThis.setTimeout).toBe(nativo);
        fileDopo();
        expect(globalThis.setTimeout).toBe(nativo);
    });

    it('i tempi finti lasciati accesi si spengono alla fine del file', () => {
        const fineDelFile = primaDelFile();
        vi.useFakeTimers();
        fineDelFile();
        expect(vi.isFakeTimers()).toBe(false);
        expect(globalThis.setTimeout).toBe(nativo);
    });

    // Se questa diventa rossa con una versione nuova di vitest, svuotare l'elenco delle spie non serve piu'
    it('senza chiudere il file, setTimeout sparisce', () => {
        const fineDelFile = primaDelFile();
        filePrecedente();
        fileDopo();
        expect(globalThis.setTimeout).toBeUndefined();
        fineDelFile();
    });
});
