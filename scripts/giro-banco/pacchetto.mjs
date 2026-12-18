import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gruppi } from './matrice.mjs';

const { CERT_PROGRESSO: dir, CERT_STRATO: strato, CERT_PUNTA: punta } = process.env;
const parte = Number(process.env.CERT_PARTE);
const parti = Number(process.env.CERT_PARTI);
const gruppo = gruppi[strato];
if (!gruppo || !punta || !dir || !Number.isInteger(parte) || !Number.isInteger(parti) || parte < 0 || parte >= parti)
    throw new Error('Parametri del pacchetto non validi');

// Una cartella nuova evita di includere avanzamenti di un tentativo precedente.
mkdirSync(dir);
const file = [strato];
// Questi tre file coprono prove di supporto, senza un proprio campione.
if (parte === 0 && strato === 'numeri') file.push('situazioni', 'volatili');
if (parte === 0 && strato === 'scelte') file.push('proprieta');
const args = ['node_modules/vitest/vitest.mjs', 'run', '--config', 'vitest.cert.config.ts',
    '--poolOptions.forks.minForks=1', '--poolOptions.forks.maxForks=2', '--disableConsoleIntercept',
    ...file.map(s => 'src/certificazione/strati/' + s + '.cert.test.ts')];

// L8 scrive su stderr i frammenti da confrontare tra parti nel lavoro finale.
const log = join(dir, 'scelte.log');
const fd = strato === 'scelte' ? openSync(log, 'w') : undefined;
const run = spawnSync(process.execPath, args, { stdio: ['ignore', 'inherit', fd ?? 'inherit'] });
if (fd !== undefined) closeSync(fd);
if (run.error) console.error(run.error);
const codice = run.status ?? 1;
const strati = [];
for (const s of gruppo.strati) {
    const suffisso = parti > 1 ? '-' + parte + '-di-' + parti : '';
    try {
        const stato = JSON.parse(readFileSync(join(dir, s + suffisso + '.json'), 'utf8'));
        if (stato.strato !== s || (stato.parte ?? 0) !== parte || (stato.parti ?? 1) !== parti)
            throw new Error('Avanzamento estraneo per ' + s);
        const { eseguiti, fatti, totali, scarti } = stato;
        strati.push({ strato: s, eseguiti, fatti, totali, scarti });
    } catch (e) {
        console.error(e.message);
    }
}
const esito = { punta, strato, parte, parti, codice, strati };
writeFileSync(join(dir, 'esito.json'), JSON.stringify(esito, null, 2));
console.log(JSON.stringify(esito));
if (fd !== undefined) process.stderr.write(readFileSync(log));
process.exitCode = codice || Number(strati.length !== gruppo.strati.length);
