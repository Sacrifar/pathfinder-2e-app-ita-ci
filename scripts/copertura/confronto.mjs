// Confronto fra le prove eseguite con la strumentazione e quelle della CI normale. Funzioni pure, provate in confronto.test.mjs.
import { relative } from 'node:path';

// Limiti delle configurazioni normali (vitest.config.ts, vitest.isolated.config.ts, predefinito di Vitest per gli audit).
export const limiti = { suite: 20_000, isolati: 30_000, audit: 5_000 };

export function elencaProve(rapporto, root) {
    return rapporto.testResults.flatMap(f => {
        const file = relative(root, f.name).replaceAll('\\', '/');
        const prove = f.assertionResults.map(a => ({
            file, titolo: [...a.ancestorTitles, a.title].join(' > '), stato: a.status, ms: a.duration ?? 0,
            errore: (a.failureMessages ?? []).join('\n').split('\n')[0],
        }));
        // Un file che non si carica non ha prove: non deve sparire dal conto.
        return prove.length ? prove : [{ file, titolo: '(file senza prove)', stato: 'failed', ms: 0, errore: (f.message ?? '').split('\n')[0] }];
    });
}

// Conta anche i titoli ripetuti, che nei test parametrizzati sono leciti.
function conta(prove) {
    const m = new Map();
    for (const p of prove) {
        const k = p.file + ' > ' + p.titolo;
        m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
}

export function confronta(gruppo, qui, normali) {
    const eseguite = l => l.filter(p => p.stato === 'passed' || p.stato === 'failed');
    const a = conta(eseguite(qui)), b = conta(eseguite(normali));
    const meno = (x, y) => [...x].filter(([k, n]) => n > (y.get(k) ?? 0)).map(([k]) => k);
    return {
        gruppo, eseguite: eseguite(qui).length, normali: eseguite(normali).length,
        saltate: qui.length - eseguite(qui).length, saltateNormali: normali.length - eseguite(normali).length,
        mancanti: meno(b, a), inattese: meno(a, b),
        rosse: qui.filter(p => p.stato === 'failed').map(p => ({ prova: p.file + ' > ' + p.titolo, errore: p.errore,
            tempoScaduto: /timed out|timeout/i.test(p.errore) })),
        lente: qui.filter(p => p.stato === 'passed' && p.ms > limiti[gruppo]).map(p => ({ prova: p.file + ' > ' + p.titolo, secondi: Math.round(p.ms / 1000) })),
    };
}
