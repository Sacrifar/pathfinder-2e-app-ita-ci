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

export const contaEseguite = copertura => Object.values(copertura).reduce((n, { s }) => n + Object.values(s).filter(Boolean).length, 0);

// Un import lasciato a metà alla fine di un file di prova può strumentare un modulo che poi non gira: pochi sono leciti.
const senzaContatoriLeciti = 0.05;

/** `parte` è ciò che dichiara il processo che ha misurato (principale.mjs), `copertura` il rapporto letto: senza accordo la parte è rossa */
export function controllaParte(id, parte, copertura) {
    const errori = [];
    const file = Object.keys(copertura).length, eseguite = contaEseguite(copertura);
    if (!parte.processi || !parte.moduli || !file) errori.push('copertura vuota');
    if (!eseguite) errori.push('nessuna istruzione eseguita');
    if (file !== parte.file) errori.push(file + ' file letti, ' + parte.file + ' dichiarati');
    if (eseguite !== parte.eseguite) errori.push(eseguite + ' istruzioni eseguite, ' + parte.eseguite + ' dichiarate');
    const persi = parte.senzaContatori?.length;
    if (!(persi <= parte.trasformati * senzaContatoriLeciti)) {
        errori.push(persi + ' moduli strumentati su ' + parte.trasformati + ' senza contatori, es. ' + parte.senzaContatori?.slice(0, 5).join(' | '));
    }
    return errori.map(e => id + ': ' + e);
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
