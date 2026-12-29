import { randomInt } from 'node:crypto';
import { appendFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const separati = { k9: 'src/audit/k9Invariants.audit.test.ts', k10: 'src/audit/k10Matrix.audit.test.ts' };
export const config = { suite: 'vitest.config.ts', audit: 'vitest.audit.config.ts', isolati: 'vitest.isolated.config.ts' };

function parti(gruppo, numero, piano = false) {
    return Array.from({ length: numero }, (_, i) => ({
        id: (piano ? 'piano-' : '') + gruppo + (numero > 1 ? '-' + (i + 1) : ''),
        gruppo, piano, shard: numero > 1 ? (i + 1) + '/' + numero : undefined,
    }));
}

// Raccolta indipendente come prima della matrice: due metà per la suite, audit completo.
export const lavori = [
    ...parti('suite', 2, true), ...parti('audit', 1, true), ...parti('isolati', 1, true),
    ...parti('suite', 4), ...parti('audit', 4), ...parti('isolati', 1),
    ...Object.keys(separati).map(id => ({ id, gruppo: 'audit' })),
];

export function scegliSeme(workflow, input) {
    if (workflow === 'CI') return '';
    if (workflow !== 'Nightly') throw new Error('Workflow inatteso');
    if (!input) return String(randomInt(1, 2 ** 31));
    if (!/^\d+$/.test(input) || !Number.isSafeInteger(Number(input))) throw new Error('Seme non valido');
    return String(Number(input));
}

export function argomenti({ id, gruppo, shard }, seme) {
    const args = ['run', '--config', config[gruppo], '--reporter=default', '--reporter=json', '--outputFile.json=risultati/vitest.json'];
    if (shard) args.push('--shard=' + shard);
    if (gruppo === 'suite' && seme) args.push('--sequence.shuffle.files', '--sequence.seed=' + seme);
    if (separati[id]) args.push('--poolOptions.forks.maxForks=1', separati[id]);
    else if (gruppo === 'audit') {
        args.push('--poolOptions.forks.maxForks=2');
        for (const file of Object.values(separati)) args.push('--exclude', file);
    }
    return args;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const seme = scegliSeme(process.env.GITHUB_WORKFLOW, process.env.INPUT_SEME);
    if (seme) console.log('Seme della suite mescolata:', seme);
    const matrice = { id: lavori.map(l => l.id) };
    appendFileSync(process.env.GITHUB_OUTPUT, 'matrice=' + JSON.stringify(matrice) + '\nseme=' + seme + '\n');
}
