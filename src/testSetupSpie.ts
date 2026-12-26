import { mocks } from '@vitest/spy';
import { vi } from 'vitest';

const TIMER = [
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate', 'requestAnimationFrame', 'cancelAnimationFrame',
] as const;

/**
 * Da chiamare prima di un file di test (src/testSetup.ts); la funzione che restituisce va chiamata alla fine del file. Spegne i tempi finti,
 * ripristina le spie e le toglie dall'elenco di vitest, toglie gli stub globali e rimette i timer che c'erano prima del file.
 *
 * Perche': `vi.restoreAllMocks()` di vitest 2 rimette a posto TUTTE le spie mai create nel processo, anche quelle gia' ripristinate, e non svuota
 * mai l'elenco. Con isolate:false la chiamata di un file riscrive quindi i globali spiati da un file gia' finito. AuthContext.app fa
 * `vi.spyOn(window, 'setTimeout')` sopra lo stub di schedaVeraTestUtils; dopo di lui, nello stesso processo:
 * - `restoreAllMocks` con i tempi finti accesi (criticalDeckTable.mazzoTavolo) rimetteva quello stub al posto del timer finto, e `useRealTimers`,
 *   non riconoscendolo, lo cancellava: «setTimeout is not defined»;
 * - gli altri file partivano con lo stub, in cui certe attese non scadono mai. Per questo non basta svuotare l'elenco: ripristinare una spia
 *   fatta sopra uno stub gia' tolto lo rimette, e solo i timer ricordati prima del file sono quelli veri.
 */
export function primaDelFile(): () => void {
    const veri = TIMER.map(nome => [nome, Object.getOwnPropertyDescriptor(globalThis, nome)] as const);
    return () => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        mocks.clear();
        vi.unstubAllGlobals();
        for (const [nome, descrittore] of veri) {
            if (descrittore) Object.defineProperty(globalThis, nome, descrittore);
            else Reflect.deleteProperty(globalThis, nome);
        }
    };
}
