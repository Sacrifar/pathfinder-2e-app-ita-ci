import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { fileDelPacchetto, gruppi, matrice, nome } from './matrice.mjs';
import { leggiRevisione } from './revisione.mjs';

const piano = Array.from({ length: 57 }, (_, i) => 'pg-' + i);
// I processi nella cartella temporanea leggono lo stesso checkout del lavoro piano.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const trailer = key => git('log', '-1', '--format=%(trailers:key=Banco-' + key + ',valueonly)');
const githubSha = git('rev-parse', 'HEAD');
const punta = trailer('Punta') || githubSha;
const revisione = { punta, githubSha, ciBase: trailer('Base') || githubSha,
    progressoInnestato: trailer('Progresso') === 'innestato', tentativo: 1, giro: '456' };
const ambiente = { ...process.env, GIT_DIR: git('rev-parse', '--absolute-git-dir'),
    GITHUB_SHA: githubSha, GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: revisione.giro, CERT_PUNTA: punta };
const cartella = 'src/certificazione/strati';
const fileReali = readdirSync(cartella).filter(f => f.endsWith('.cert.test.ts'));

// Il lavoro piano esegue queste prove prima di npm ci, senza un parser YAML installato.
const workflow = readFileSync('.github/workflows/giro-banco.yml', 'utf8').replaceAll('\r\n', '\n');
const lavori = workflow.split('\njobs:\n')[1].split(/^  (?=\S)/m);
for (const nomeLavoro of ['piano', 'pacchetto', 'salvataggio', 'browser', 'finale']) {
    test(nomeLavoro + ' blocca i rilanci prima di usare gli script della punta', () => {
        const lavoro = lavori.find(blocco => blocco.startsWith(nomeLavoro + ':\n'));
        assert.ok(lavoro, 'Lavoro mancante: ' + nomeLavoro);
        const [, primo, ...altri] = lavoro.split(/^      - /m);
        assert.match(primo, /^        if: github\.run_attempt != '1'$/m);
        assert.match(primo, /^        run: \|\n          echo .*avviare un nuovo giro.*\n          exit 1$/m);
        for (const passo of altri) {
            if (passo.includes('always()'))
                assert.match(passo, /^        if: always\(\) && github\.run_attempt == '1'$/m);
        }
    });
}

test('il commit pubblico identifica separatamente punta, CI_BASE e innesto', () => {
    const sorgente = 'a'.repeat(40);
    const base = 'b'.repeat(40);
    const log = [githubSha, 'Banco-Punta: ' + sorgente, 'Banco-Base: ' + base, 'Banco-Progresso: innestato'];
    const env = { ...ambiente, CERT_PUNTA: sorgente };
    const errori = [];
    assert.deepEqual(leggiRevisione(log.join('\n'), env, errori),
        { githubSha, punta: sorgente, ciBase: base, progressoInnestato: true, tentativo: 1, giro: revisione.giro });
    assert.deepEqual(errori, []);
    leggiRevisione(log.slice(0, -1).join('\n'), env, errori);
    assert.deepEqual(errori, ['Revisione del banco non valida']);
});

function preparaFile(cwd, file) {
    mkdirSync(join(cwd, cartella), { recursive: true });
    for (const f of file) writeFileSync(join(cwd, cartella, f), '');
}

for (const [caso, file, motivo] of [
    ['nuovo', [...fileReali, 'nuovo.cert.test.ts'], /nuovo\.cert\.test\.ts/],
    ['rimosso', fileReali.filter(f => f !== 'proprieta.cert.test.ts'), /proprieta\.cert\.test\.ts/],
]) {
    test('la matrice blocca un file ' + caso, () => {
        const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
        try {
            preparaFile(cwd, file);
            const run = spawnSync(process.execPath, [fileURLToPath(new URL('./matrice.mjs', import.meta.url))],
                { cwd, encoding: 'utf8' });
            assert.equal(run.status, 1);
            assert.match(run.stderr, motivo);
        } finally {
            rmSync(cwd, { recursive: true, force: true });
        }
    });
}

// Sostituisce solo il processo Vitest. Il produttore legge davvero progresso e report da disco.
function pacchetto({ codice = 0, manca, salta, ometti, env = {} } = {}) {
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        preparaFile(cwd, fileReali.filter(f => f !== manca));
        mkdirSync(join(cwd, 'node_modules/vitest'), { recursive: true });
        writeFileSync(join(cwd, 'node_modules/vitest/vitest.mjs'), `
            import { writeFileSync } from 'node:fs';
            import { resolve } from 'node:path';
            const eseguiti = ${JSON.stringify(piano.filter((_, i) => i % 2 === 0).map(id => ({ id, scarti: 0 })))};
            for (const strato of ['numeri', 'situazioni']) {
                writeFileSync('avanzamento/' + strato + '-0-di-2.json', JSON.stringify({
                    strato, parte: 0, parti: 2, eseguiti, fatti: eseguiti.length, totali: eseguiti.length, scarti: 0,
                }));
            }
            const testResults = process.argv.filter(f => f.endsWith('.cert.test.ts') && !f.endsWith(process.env.OMETTI))
                .map(f => ({ name: resolve(f), assertionResults: [
                    { status: f.endsWith(process.env.SALTA) ? 'skipped' : 'passed' },
                ] }));
            const output = process.argv.find(a => a.startsWith('--outputFile.json='));
            if (output && process.argv.includes('--reporter=json'))
                writeFileSync(output.slice('--outputFile.json='.length), JSON.stringify({ testResults }));
            process.exitCode = ${codice};
        `);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_STRATO: 'numeri', CERT_PARTE: '0',
                CERT_PARTI: '2', CERT_PROGRESSO: 'avanzamento', SALTA: salta, OMETTI: ometti, ...env },
        });
        return { run, esito: JSON.parse(readFileSync(join(cwd, 'avanzamento/esito.json'), 'utf8')) };
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
}

for (const codice of [0, 7]) {
    test('con avanzamenti completi il pacchetto conserva e restituisce il codice Vitest ' + codice, () => {
        const { run, esito } = pacchetto({ codice });
        assert.equal(run.status, codice, run.stderr);
        assert.equal(esito.codice, codice);
        assert.equal(esito.strati.length, 2);
        for (const s of esito.strati) {
            assert.equal(s.fatti, 29);
            assert.equal(s.totali, 29);
            assert.equal(s.scarti, 0);
            assert.deepEqual(s.eseguiti, piano.filter((_, i) => i % 2 === 0).map(id => ({ id, scarti: 0 })));
        }
    });
}

for (const opzioni of [
    { manca: 'volatili.cert.test.ts' }, { salta: 'situazioni.cert.test.ts' }, { ometti: 'volatili.cert.test.ts' },
]) {
    test('pacchetto rosso per file di supporto ' + JSON.stringify(opzioni), () => {
        const { run } = pacchetto(opzioni);
        assert.equal(run.status, 1);
        assert.ok(run.stderr.includes(Object.values(opzioni)[0]), run.stderr);
    });
}

test('il piano distribuisce tutti i pacchetti e abbina ciascun browser a un salvataggio', () => {
    const righe = execFileSync(process.execPath, ['scripts/giro-banco/matrice.mjs', '--github'], { encoding: 'utf8' });
    const lavori = Object.fromEntries(righe.trim().split(/\r?\n/).map(r => {
        const [id, dati] = r.split('=');
        return [id, JSON.parse(dati).include];
    }));
    assert.deepEqual(Object.values(lavori).flat().map(nome).sort(), matrice.map(nome).sort());
    assert.ok(lavori.browser.length > 1);
    assert.deepEqual(lavori.browser, lavori.salvataggio.map(j => ({ ...j, strato: 'browser' })));
});

for (const [caso, alterazione] of Object.entries({
    conforme: {}, punta: { punta: '0'.repeat(40) }, altroGiro: { giro: '123' }, indice: { parte: 1 },
    rilancio: { tentativo: 2 }, rosso: { codice: 1 },
})) {
    test('pacchetto browser con salvataggio ' + caso, t => {
        const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
        t.after(() => rmSync(cwd, { recursive: true, force: true }));
        const parti = gruppi.salvataggio.parti;
        const dati = { ...revisione, strato: 'salvataggio', parte: 0, parti, codice: 0, ...alterazione };
        mkdirSync(join(cwd, 'copioni'));
        writeFileSync(join(cwd, 'copioni/esito.json'), JSON.stringify(dati));
        mkdirSync(join(cwd, 'scripts/qa'), { recursive: true });
        writeFileSync(join(cwd, 'scripts/qa/certificazione.mjs'), `
            import assert from 'node:assert/strict';
            import { avviaProgressoBrowser, ripetiParte } from '${new URL('../qa/certificazione.mjs', import.meta.url)}';
            const casi = ['a', 'b'].map(id => ({ id, comandi: [] }));
            const browser = { newContext: () => ({ newPage: () => ({ on() {} }), close() {} }) };
            const codice = await ripetiParte(browser, 'base', casi, avviaProgressoBrowser(2), async (page, base, caso) => {
                if (caso.id === 'b') throw new Error('gesto fallito');
            });
            assert.equal(codice, 1);
            // Un codice distinto da 1 verifica la propagazione esatta dal processo figlio.
            process.exitCode = 7;
        `);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8', env: { ...ambiente, CERT_STRATO: 'browser', CERT_PARTE: '0',
                CERT_PARTI: String(parti), CERT_PROGRESSO: 'avanzamento', CERT_BROWSER: 'copioni' },
        });
        assert.equal(run.status, caso === 'conforme' ? 7 : 1, run.stderr);
        const esito = JSON.parse(readFileSync(join(cwd, 'avanzamento/esito.json'), 'utf8'));
        if (caso === 'conforme') {
            const file = join(cwd, 'avanzamento', 'progresso-browser-0-di-' + parti + '.json');
            const avanzamento = JSON.parse(readFileSync(file, 'utf8'));
            assert.equal(esito.codice, 7);
            assert.deepEqual(esito.strati[0].eseguiti, [{ id: 'a', scarti: 0 }, { id: 'b', scarti: 1 }]);
            assert.deepEqual(esito.strati[0].eseguiti, avanzamento.eseguiti);
            const finale = prova(a => { a['parte-browser-0'] = esito; }, { pianoRicevuto: null });
            assert.deepEqual(finale.risultati.browser.slice(0, 2), avanzamento.eseguiti);
            assert.ok(finale.errori.includes('parte-browser-0 browser b scarti 1'));
        } else {
            assert.match(run.stderr, /Salvataggio/);
            assert.equal(esito.codice, null);
        }
    });
}

test('il pacchetto ricava la punta dal checkout anche se il piano ne indica un’altra', () => {
    const { run, esito } = pacchetto({ env: { CERT_PUNTA: '0'.repeat(40) } });
    assert.equal(esito.punta, punta);
    assert.equal(run.status, 1);
    assert.match(run.stderr, /punta diversa/i);
});

test('il pacchetto registra e respinge un secondo tentativo', () => {
    const { run, esito } = pacchetto({ env: { GITHUB_RUN_ATTEMPT: '2' } });
    assert.equal(esito.tentativo, 2);
    assert.equal(run.status, 1);
});

test('il pacchetto salva il codice anche se Vitest non arriva al primo PG', () => {
    // Manca node_modules, quindi il processo Node termina prima di caricare Vitest.
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        preparaFile(cwd, ['scheda.cert.test.ts']);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_STRATO: 'scheda',
                CERT_PARTE: '1', CERT_PARTI: '2', CERT_PROGRESSO: 'avanzamento' },
        });
        assert.equal(run.status, 1);
        assert.deepEqual(JSON.parse(readFileSync(join(cwd, 'avanzamento', 'esito.json'), 'utf8')),
            { ...revisione, strato: 'scheda', parte: 1, parti: 2, codice: 1, strati: [], fileSuperati: [] });
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
});

// Esegue il codice del workflow fra lo scaricamento e la raccolta dei log, prima di finale.mjs.
function preparaRaccolta(cwd) {
    const finale = lavori.find(blocco => blocco.startsWith('finale:\n'));
    const scarica = finale.indexOf('actions/download-artifact@');
    const raccolta = finale.match(/cat (\S+) > "\$CERT_L8_RISPOSTE"/);
    assert.ok(scarica >= 0 && raccolta?.index > scarica);
    const passo = finale.slice(scarica, raccolta.index).match(/node <<'NODE'\n([\s\S]*?)\n          NODE\n/);
    assert.ok(passo, 'Normalizzazione assente prima della raccolta L8');
    execFileSync(process.execPath, ['-'], { cwd, input: passo[1] });
    return globSync(raccolta[1], { cwd }).map(file => readFileSync(join(cwd, file), 'utf8')).sort();
}

const titoloL8 = 'aggrega i valori effettivi di tutte le parti del piano';
const gesti = [
    ['nuovo', 'stirpe', 'background', 'classe', 'retaggio', 'talento retaggio', 'specializzazione',
        'aumenti iniziali', 'aumenti', 'addestramento', 'abilità', 'talento', 'concessione', 'sostituzioni', 'racket'],
    ['scelta', 'intelligenza', 'lingue', 'repertorio', 'livello', 'salva', 'firma', 'incantesimo', 'divinità', 'compagno', 'formula'],
];
function prova(modifica = () => {}, { pianoRicevuto = piano, env = {}, l8 = {}, unico } = {}) {
    const artefatti = {};
    for (const job of matrice) {
        const { strato, parte, parti } = job;
        const eseguiti = piano.filter((_, i) => i % parti === parte).map(id => ({ id, scarti: 0 }));
        if (strato === 'salvataggio') for (const pg of eseguiti) pg.gesti = gesti[parte % gesti.length];
        const strati = gruppi[strato].strati.map(s => ({
            strato: s, eseguiti: structuredClone(eseguiti), scarti: 0, fatti: eseguiti.length, totali: eseguiti.length,
        }));
        artefatti[nome(job)] = { ...job, ...revisione, codice: 0, strati, fileSuperati: fileDelPacchetto(job) };
    }
    const a = artefatti['parte-comandi-0'];
    modifica(artefatti, a, a.strati[1]);
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        if (pianoRicevuto !== null) writeFileSync(join(cwd, 'piano.json'), JSON.stringify(pianoRicevuto));
        writeFileSync(join(cwd, 'l8.json'), JSON.stringify({
            numPassedTests: l8.numero ?? 1,
            testResults: [{
                name: join(cwd, 'src/certificazione/strati', l8.file ?? 'scelte.cert.test.ts'),
                assertionResults: [{ title: l8.titolo ?? titoloL8, status: l8.stato ?? 'passed' }],
            }],
        }));
        for (const [id, dati] of Object.entries(artefatti)) {
            if (unico && id !== unico) continue;
            const dir = join(cwd, 'pacchetti', unico ? '' : id);
            mkdirSync(dir, { recursive: true });
            if (dati) writeFileSync(join(dir, 'esito.json'), JSON.stringify(dati));
            if (dati?.strato === 'scelte') writeFileSync(join(dir, 'scelte.log'), 'log ' + id);
        }
        const log = preparaRaccolta(cwd);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./finale.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_PIANO: 'piano.json',
                CERT_MATRICE: 'success', CERT_SALVATAGGIO: 'success', CERT_CHROMIUM: 'success',
                CERT_PREPARAZIONE: 'success', ...env },
        });
        const esito = JSON.parse(readFileSync(join(cwd, 'esito.json'), 'utf8'));
        const atteso = esito.errori.length ? 'ROSSO' : 'VERDE';
        assert.equal(run.status, Number(atteso === 'ROSSO'), run.stderr);
        assert.equal(esito.colore, atteso);
        const testo = readFileSync(join(cwd, 'riepilogo.txt'), 'utf8');
        assert.ok(testo.includes(atteso));
        return { ...esito, testo, log };
    } finally {
        rmSync(cwd, { recursive: true, force: true });
    }
}

for (const gesto of ['firma', 'racket', 'divinità', 'compagno', 'formula', 'sostituzioni']) {
    test('rosso se manca il comando ' + gesto + ' nell’unione delle parti', () => {
        const esito = prova(a => {
            for (const { strato, strati } of Object.values(a)) {
                if (strato !== 'salvataggio') continue;
                for (const pg of strati[0].eseguiti) pg.gesti = pg.gesti.filter(g => g !== gesto);
            }
        });
        assert.ok(esito.errori.includes('salvataggio comando mancante ' + gesto));
    });
}

test('verde solo con tutti i PG su ciascuno degli otto strati e nel browser', () => {
    const esito = prova(a => { a['parte-browser-0'].durataMs = 12345; });
    assert.match(esito.testo, /parte-browser-0 esecuzione 12\.345 s/);
    assert.deepEqual(esito.errori, []);
    assert.deepEqual(esito.log, ['log parte-scelte-0', 'log parte-scelte-1', 'log parte-scelte-2']);
    for (const [k, v] of Object.entries(revisione)) assert.equal(esito[k], v);
    assert.ok(esito.testo.includes('GITHUB_SHA ' + githubSha + ' CI_BASE ' + revisione.ciBase));
    assert.ok(esito.testo.includes('progresso.ts ' + (revisione.progressoInnestato ? 'innestato' : 'originale')));
    assert.equal(esito.righe.length, 9);
    assert.match(esito.testo, /browser 57\/57 PG distinti, scarti 0/);
    for (const r of esito.righe) assert.match(r, /57\/57/);
});

for (const [motivo, cambia] of [
    ['browser PG mancante pg-0', (a, pg) => pg.shift()],
    ['browser pg-0 scarti 1', (a, pg) => { pg[0].scarti = 1; }],
    ['browser PG doppio pg-0', (a, pg) => { pg[1].id = pg[0].id; }],
    ['browser PG nella parte sbagliata pg-1', (a, pg) => { pg[0].id = 'pg-1'; }],
    ['parte-browser-0 punta diversa', a => { a.punta = '0'.repeat(40); }],
    ['parte-browser-0 giro diverso', a => { a.giro = '123'; }],
    ['parte-browser-0 codice 1', a => { a.codice = 1; }],
]) {
    test('rosso nel browser — ' + motivo, () => {
        const esito = prova(artefatti => {
            const a = artefatti['parte-browser-0'];
            if (a) cambia(a, a.strati[0].eseguiti);
        });
        assert.equal(esito.colore, 'ROSSO');
        assert.ok(esito.errori.some(e => e.includes(motivo)), esito.testo);
    });
}

test('un solo artefatto estratto in pacchetti/ conserva PG, scarti e log L8 nel giro rosso', () => {
    const unico = 'parte-scelte-0';
    const esito = prova(a => {
        const s = a[unico].strati.find(v => v.strato === 'proprieta');
        s.scarti = 1;
        s.eseguiti[0].scarti = 1;
    }, { unico, env: { CERT_MATRICE: 'failure' }, l8: { numero: 0 } });
    assert.equal(esito.colore, 'ROSSO');
    assert.match(esito.testo, /proprieta 19\/57 PG distinti, scarti 1/);
    assert.match(esito.testo, /scelte 19\/57 PG distinti, scarti 0/);
    assert.match(esito.testo, /parte-scelte-0 proprieta pg-0 scarti 1/);
    assert.doesNotMatch(esito.testo, /parte-scelte-0 pacchetto mancante|pacchetto inatteso/);
    assert.equal(esito.errori.filter(e => e.endsWith('pacchetto mancante')).length, matrice.length - 1);
    assert.deepEqual(esito.log, ['log parte-scelte-0']);
});

test('un finale rilanciato resta rosso anche con tutti i pacchetti del primo tentativo', () => {
    const esito = prova(undefined, { env: { GITHUB_RUN_ATTEMPT: '2' } });
    assert.equal(esito.colore, 'ROSSO');
    assert.equal(esito.tentativo, 2);
    assert.match(esito.testo, /tentativo 2/i);
});

for (const l8 of [
    { numero: 0, stato: 'skipped' },
    { titolo: 'confronta anche le opzioni non prese e la loro molteplicità' },
    { file: 'altro/scelte.cert.test.ts' },
    { stato: 'skipped' },
]) {
    test('rosso per confronto L8 errato ' + JSON.stringify(l8), () => {
        assert.match(prova(undefined, { l8 }).errori.join(), /Confronto L8/);
    });
}

for (const [motivo, env] of [
    ['Matrice non riuscita', { CERT_MATRICE: 'failure' }],
    ['Salvataggio non riuscito', { CERT_SALVATAGGIO: 'failure' }],
    ['Browser non riuscito', { CERT_CHROMIUM: 'skipped' }],
    ['Preparazione o verifica finale fallita', { CERT_PREPARAZIONE: 'cancelled' }],
    ['Punta assente', { CERT_PUNTA: '' }],
    ['Checkout diverso da GITHUB_SHA', { GITHUB_SHA: '0'.repeat(40) }],
]) {
    test('rosso — ' + motivo, () => {
        const esito = prova(undefined, { env });
        assert.equal(esito.colore, 'ROSSO');
        assert.ok(esito.errori.includes(motivo));
    });
}

for (const [caso, pianoRicevuto] of [
    ['assente', null], ['vuoto', []], ['duplicato', [...piano, piano[0]]], ['invalido', [null]],
]) {
    test('piano ' + caso + ' — rosso con tutti i risultati ricevuti', () => {
        const esito = prova(undefined, { pianoRicevuto });
        assert.equal(esito.colore, 'ROSSO');
        assert.equal(esito.errori.length, 1);
        assert.match(esito.testo, /copertura non verificabile/);
        assert.doesNotMatch(esito.testo, /PG inatteso|PG mancante|parte sbagliata/);
        for (const r of esito.righe) assert.match(r, /57\/\? PG distinti/);
        for (const ricevuti of Object.values(esito.risultati))
            assert.deepEqual(new Set(ricevuti.map(pg => pg.id)), new Set(piano));
    });
}

test('anche senza piano restano visibili gli scarti', () => {
    const esito = prova((a, b, s) => { s.eseguiti[0].scarti = 2; }, { pianoRicevuto: null });
    assert.match(esito.testo, /pannelli 57\/\? PG distinti, scarti 2/);
    assert.ok(esito.errori.some(e => e.includes('pannelli pg-0 scarti 2')));
});

for (const [motivo, cambia] of [
    ['pacchetto mancante', a => { delete a['parte-scheda-1']; }],
    ['senza esito', a => { a['parte-scheda-1'] = null; }],
    ['PG mancante pg-0', (a, b, s) => s.eseguiti.shift()],
    ['PG doppio pg-13', (a, b, s) => { s.eseguiti[0].id = 'pg-13'; }],
    ['PG inatteso', (a, b, s) => { s.eseguiti[0].id = 'estraneo'; }],
    ['codice 1', (a, b) => { b.codice = 1; }],
    ['senza codice', (a, b) => { delete b.codice; }],
    ['nessuna prova superata', a => a['parte-numeri-0'].fileSuperati.pop()],
    ['punta diversa', (a, b) => { b.punta = 'altra'; }],
    ['tentativo 2', (a, b) => { b.tentativo = 2; }],
    ['GITHUB_SHA diverso', (a, b) => { b.githubSha = 'altro'; }],
    ['CI_BASE diversa', (a, b) => { b.ciBase = 'altra'; }],
    ['innesto diverso', (a, b) => { b.progressoInnestato = !b.progressoInnestato; }],
    ['parte errata', (a, b) => { b.parte++; }],
    ['strato mancante', (a, b) => b.strati.pop()],
    ['numero di strati errato', (a, b) => b.strati.push({ strato: 'extra' })],
    ['pannelli pg-0 scarti 1', (a, b, s) => { s.eseguiti[0].scarti = 1; }],
    ['pannelli scarti 1', (a, b, s) => { s.scarti = 1; }],
    ['parte sbagliata', (a, b, s) => {
        s.eseguiti[0].id = 'pg-1';
        a['parte-comandi-1'].strati[1].eseguiti[0].id = 'pg-0';
    }],
    ['pacchetto inatteso', (a, b) => { a.copia = b; }],
]) {
    test('rosso — ' + motivo, () => {
        const { errori } = prova(cambia);
        assert.ok(errori.some(e => e.includes(motivo)), errori.join('\n'));
    });
}

for (const [caso, cambia] of [
    ['fatti', s => { s.fatti--; }],
    ['totali', s => { s.totali++; }],
    ['eseguiti', s => { s.eseguiti.pop(); }],
    ['fatti ed eseguiti sotto il totale', s => { s.eseguiti.pop(); s.fatti--; }],
    ['dimensione della parte', s => { s.eseguiti.pop(); s.fatti--; s.totali--; }],
]) {
    test('rosso — avanzamento incoerente per ' + caso, () => {
        const esito = prova((a, b, s) => cambia(s));
        assert.equal(esito.colore, 'ROSSO');
        assert.ok(esito.errori.includes('parte-comandi-0 pannelli avanzamento incompleto'));
    });
}
