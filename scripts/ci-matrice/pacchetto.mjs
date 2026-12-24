import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { argomenti, config, lavori } from './matrice.mjs';

// Stessa scoperta di "vitest list --filesOnly", poi raccolta senza eseguire le prove.
// Il JSON di "list" omette gli skip. Qui distinguiamo gli skip previsti dai test persi.
export async function raccogli({ gruppo, shard }, seme, filtri = []) {
    const { createVitest } = await import('vitest/node');
    const { getTests, getSuites } = await import('@vitest/runner/utils');
    const ctx = await createVitest('test', {
        // collect() non inizializza il reporter di console di run().
        config: config[gruppo], watch: false, run: true, shard, reporters: [{}],
        poolOptions: { forks: { minForks: 1, maxForks: 2 } },
        sequence: gruppo === 'suite' && seme ? { shuffle: { files: true }, seed: Number(seme) } : {},
    });
    const percorso = f => relative(ctx.config.root, f).replaceAll('\\', '/');
    try {
        const file = (await ctx.listFiles(filtri)).map(s => percorso(s.moduleId));
        const { tests, errors } = await ctx.collect(filtri);
        if (errors.length) throw new AggregateError(errors, 'Errori di raccolta');
        const stati = { run: 'passed', skip: 'skipped', todo: 'todo' };
        const raccolta = tests.map(f => {
            const suite = getSuites(f);
            const prove = getTests(f).map(t => {
                // Come ancestorTitles del reporter JSON, anche per gruppi senza nome.
                const titoli = [t.name];
                for (let s = t.suite; s; s = s.suite) titoli.unshift(s.name);
                return [titoli, stati[t.mode]];
            });
            return { file: percorso(f.filepath), prove, suite: suite.length,
                suiteTodo: suite.filter(s => s.mode === 'todo').length };
        });
        console.log(gruppo, shard ?? '', 'raccolti', raccolta.length, 'file su', file.length);
        return { file, raccolta };
    } finally {
        await ctx.close();
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const { GITHUB_SHA: sha, GITHUB_RUN_ATTEMPT: tentativo, CI_SEME: seme, CI_ID: id } = process.env;
    const lavoro = lavori.find(l => l.id === id);
    if (!lavoro || tentativo !== '1') throw new Error('Pacchetto o tentativo non valido');
    const esito = { id, sha, tentativo, seme, root: process.cwd(), codice: 1 };
    mkdirSync('risultati');
    try {
        if (lavoro.piano) {
            Object.assign(esito, await raccogli(lavoro, seme));
            esito.codice = Number(process.exitCode ?? 0);
        } else {
            const args = argomenti(lavoro, seme);
            console.log('vitest', ...args);
            const r = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', ...args], { stdio: 'inherit' });
            if (r.error) throw r.error;
            esito.codice = r.status ?? 1;
        }
    } finally {
        writeFileSync('risultati/esito.json', JSON.stringify(esito));
        process.exitCode = esito.codice;
    }
}
