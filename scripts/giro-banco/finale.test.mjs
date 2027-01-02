import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { globSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { conMacchina, consistenza, costo, DIFETTI, dividi, fileDelPacchetto, filtroDelPacchetto, gruppi, macchine, matrice, nome, processi, proveDelFile, stratiDelPacchetto } from './matrice.mjs';
import { leggiRevisione } from './revisione.mjs';
import { caricaEccezioni, CLASSI_ATTESE, validaEccezioni } from '../../src/certificazione/atteso.schema.ts';

const piano = Array.from({ length: consistenza }, (_, i) => 'pg-' + i);
// I processi nella cartella temporanea leggono lo stesso checkout del lavoro piano.
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const trailer = key => git('log', '-1', '--format=%(trailers:key=Banco-' + key + ',valueonly)');
const githubSha = git('rev-parse', 'HEAD');
const punta = trailer('Punta') || githubSha;
const revisione = { punta, githubSha, ciBase: trailer('Base') || githubSha,
    progressoInnestato: trailer('Progresso') === 'innestato', tentativo: 1, giro: '456' };
const ambiente = { ...process.env, GIT_DIR: git('rev-parse', '--absolute-git-dir'),
    GITHUB_SHA: githubSha, GITHUB_RUN_ATTEMPT: '1', GITHUB_RUN_ID: revisione.giro, CERT_PUNTA: punta };
const radice = 'src/certificazione';
const cartelle = ['strati', 'contratti'];
const fileReali = cartelle.flatMap(c => readdirSync(join(radice, c)).filter(f => f.endsWith('.cert.test.ts')).map(f => c + '/' + f));

// Il lavoro piano esegue queste prove prima di npm ci, senza un parser YAML installato.
const workflow = readFileSync('.github/workflows/giro-banco.yml', 'utf8').replaceAll('\r\n', '\n');
const lavori = workflow.split('\njobs:\n')[1].split(/^  (?=\S)/m);
for (const nomeLavoro of ['piano', 'macchina', 'salvataggio', 'browser', 'finale']) {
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
    for (const c of cartelle) mkdirSync(join(cwd, radice, c), { recursive: true });
    for (const f of file) writeFileSync(join(cwd, radice, f), '');
}

test('la matrice accetta i file di prova del checkout', () => {
    const run = spawnSync(process.execPath, ['scripts/giro-banco/matrice.mjs'], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const contratti = (...nomi) => nomi.map(s => join(radice, 'contratti', s + '.cert.test.ts'));
    for (const s of ['rimozione', 'scenari', 'stato', 'offerta', 'copie', 'oggetti']) assert.deepEqual(fileDelPacchetto({ strato: s, parte: 0 }), contratti(s));
    assert.deepEqual(fileDelPacchetto({ strato: 'apertura', parte: 0 }), contratti('apertura'));
    assert.deepEqual(fileDelPacchetto({ strato: 'apertura', parte: DIFETTI }), contratti('apertura', 'tipiDiVoce'));
});

// ---------- Le prove del sorgente, e quali usano i PG della parte ----------
// Subito, senza aspettare il giro. Nel lavoro piano non c'è ancora un parser TypeScript: si legge il testo, che nel repo è sempre indentato.

/** Gli aiutanti del banco che leggono la parte, anche uno attraverso l'altro. Li riempie il ciclo sui moduli, qui sotto. */
const aiutanti = new Set();

/** Un aiutante importato con un altro nome (`campionePer as costruiti`, `{ campionePer: costruiti } = await import(…)`) riprende il suo. */
function conNomiVeri(sorgente) {
    let testo = sorgente.replaceAll('\r\n', '\n');
    for (const [, vero, altro] of testo.matchAll(/\b(\w+)(?: as |: )(\w+)(?=[^{}]*\} (?:from|= await import))/g))
        if (aiutanti.has(vero)) testo = testo.replace(new RegExp('\\b' + altro + '\\b', 'g'), vero);
    return testo;
}

/** Dichiarazioni, preparazioni e prove di un file, con il loro testo senza commenti né stringhe. Il contenuto dei `describe` conta come del file. */
function blocchi(testo) {
    const righe = testo.split('\n');
    const nude = testo.replace(/\/\*[\s\S]*?\*\/|\/\/.*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"/g,
        s => /^['"]CERT_PART[EI]['"]$/.test(s) ? s : /^['"]/.test(s) ? s[0] + ' '.repeat(s.length - 2) + s[0] : s.replace(/[^\n]/g, ' '))
        .replaceAll('...', '   ').split('\n');
    const inizio = /^( *)(?:export )?(?:(?:async )?function\*? (\w+)|(?:const|let) (\w+|[{[][^=]*)|(it|test)\b|(?:before|after)(?:All|Each)\b|for \(const (\w+|[{[].*?[}\]]) of )/;
    const trovati = [];
    for (let i = 0; i < nude.length; i++) {
        const m = inizio.exec(nude[i]);
        if (!m) continue;
        const [, rientro, funzione, variabili, prova, giro] = m;
        let fine = i + 1;
        // Di un ciclo conta la testata: dentro può registrare altre prove.
        while (!giro && fine < nude.length && (!nude[fine].trim() || nude[fine].search(/\S/) > rientro.length
            || nude[fine].search(/\S/) === rientro.length && /^ *[)\]}]/.test(nude[fine]))) fine++;
        const titolo = prova && /\((['"`])((?:\\.|(?!\1).)+)\1(\s*\+)?/.exec(righe.slice(i, fine).join('\n').replace(/^\s*(?:it|test)\.each\([\s\S]*?\)\(/, '('));
        trovati.push({ nomi: (funzione ?? variabili ?? giro ?? '').match(/\w+/g) ?? [], testo: nude.slice(i, fine).join('\n'),
            prova: prova && { titolo: titolo?.[2].replace(/\\(.)/g, '$1') ?? righe[i].trim(), composto: !!titolo?.[3] } });
        i = fine - 1;
    }
    return trovati;
}

/** `parte(tutti, 1, 2)` ha indici suoi: solo con un argomento prende quelli del pacchetto. */
const senzaIndiciEspliciti = testo => testo.replace(/(?<![.\w])parte\(/g, (m, da) => {
    let dentro = 1, virgole = 0;
    for (let k = da + m.length; dentro && k < testo.length; k++) {
        if ('([{'.includes(testo[k])) dentro++;
        else if (')]}'.includes(testo[k])) dentro--;
        else if (testo[k] === ',' && dentro === 1) virgole++;
    }
    return virgole ? 'indici(' : m;
});
/** Un aiutante vale comunque sia importato, anche dopo un punto. `parte` no: è un nome troppo comune, e conta solo fra i `nomi`. */
const usa = (testo, nomi) => /\bCERT_PART[EI]\b/.test(testo)
    || (senzaIndiciEspliciti(testo).match(/(?<!\w|typeof )\.?[A-Za-z_]\w*/g) ?? []).some(n => nomi.has(n) || n !== 'parte' && n !== '.parte' && aiutanti.has(n.replace('.', '')));

/** I nomi che dipendono dalla parte, a partire da quelli importati: chi li usa contagia ciò che dichiara e ciò che riempie. */
function contagiati(elenco, importati) {
    const nomi = new Set(importati), dichiarati = new Set(elenco.flatMap(b => b.nomi));
    for (let prima = -1; prima !== nomi.size;) {
        prima = nomi.size;
        for (const b of elenco) {
            if (!usa(b.testo, nomi)) continue;
            for (const n of b.nomi) nomi.add(n);
            // Un'assegnazione vera, anche per indice o per proprietà: non una variabile locale né il valore predefinito di un parametro.
            for (const [, n] of b.testo.matchAll(/(?<![.\w(]|const |let |, )(\w+)(?:(?:\[[^\]\n]*\]|\.\w+)*\s*(?:\?\?)?=(?![=>])|\.(?:push|set|add)\()/g)) if (dichiarati.has(n)) nomi.add(n);
        }
    }
    return nomi;
}

const importati = sorgente => new Set([...sorgente.matchAll(/^import \{([^}]*)\} from '\.{1,2}\//gm)].flatMap(m => m[1].match(/\w+/g)));
const moduli = globSync(radice + '/**/*.ts', { exclude: f => String(f?.name ?? f).endsWith('.test.ts') }).map(f => readFileSync(f, 'utf8'));
for (let prima = -1; prima !== aiutanti.size;) {
    prima = aiutanti.size;
    for (const s of moduli.map(conNomiVeri)) {
        const esportati = new Set([...s.matchAll(/^export (?:async )?(?:function\*?|const|let) (\w+)/gm)].map(m => m[1]));
        for (const n of contagiati(blocchi(s), importati(s).intersection(aiutanti))) if (esportati.has(n)) aiutanti.add(n);
    }
}

/** Le prove di un sorgente con il nome che hanno in prove.json, o con il loro titolo se lì non ci sono. */
function proveDelSorgente(grezzo, note) {
    const sorgente = conNomiVeri(grezzo);
    const elenco = blocchi(sorgente), nomi = contagiati(elenco, importati(sorgente).intersection(aiutanti));
    return elenco.filter(b => b.prova).flatMap(({ testo, prova: { titolo, composto } }) => {
        const forma = new RegExp('(?:^| )' + titolo.split(/%\w|\$\{[^}]*\}/).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + (composto ? '' : '$'));
        const suoi = note.filter(n => forma.test(n)), suiPG = usa(testo, nomi);
        return (suoi.length ? suoi : [titolo]).map(n => ({ n, suiPG }));
    });
}
const proveSuiPG = (sorgente, note) => proveDelSorgente(sorgente, note).filter(p => p.suiPG).map(p => p.n);

test('le prove scritte nel sorgente sono quelle di prove.json', () => {
    for (const f of fileReali) {
        const note = proveDelFile(f), scritte = new Set(proveDelSorgente(readFileSync(join(radice, f), 'utf8'), note).map(p => p.n));
        assert.deepEqual([...scritte].sort(), note.toSorted(), f + ': aggiornare prove.json');
    }
});

test('una prova che usa i PG della parte non sta fra i difetti, dove ne vedrebbe due soli', () => {
    let trovate = 0;
    for (const [strato, { prove }] of Object.entries(gruppi)) {
        if (!prove) continue;
        const [file, ...supporto] = fileDelPacchetto({ strato, parte: DIFETTI });
        const suoi = proveSuiPG(readFileSync(file, 'utf8'), proveDelFile(file));
        // Uguali nei due versi: se il controllo smettesse di riconoscere le prove sui PG, si vedrebbe qui.
        assert.deepEqual(suoi.sort(), prove.toSorted(), strato + ': le prove che usano i PG della parte vanno in suiPG');
        for (const f of supporto) assert.deepEqual(proveSuiPG(readFileSync(f, 'utf8'), proveDelFile(f)), [], f + ': il supporto gira una volta sola');
        trovate += suoi.length;
    }
    assert.equal(trovate, 19);
});

// Le forme riconosciute. Un controllo sul testo non può coprirle tutte: per le altre vale la rilettura di prove.json (docs/COMANDI.md).
test('il controllo delle prove sui PG riconosce queste forme, e non dà falsi allarmi', () => {
    const titolo = 'messa apposta';
    const aggiungi = (f, testo) => proveSuiPG(readFileSync(join(radice, f), 'utf8') + '\n' + testo + '\n', proveDelFile(f)).filter(n => n === titolo);
    const corpo = usi => `it('${titolo}', () => {\n    ${usi}\n});`;
    for (const [f, testo] of [
        ['contratti/stato.cert.test.ts', corpo('for (const x of gruppo) expect(x).toBeTruthy();')],
        ['contratti/stato.cert.test.ts', `it('${titolo}', () => expect(gruppo.length).toBe(3));`],
        ['contratti/stato.cert.test.ts', `const visita = () => gruppo.map(x => x.pg);\nconst due = () => visita();\n${corpo('expect(due()).toEqual([]);')}`],
        ['contratti/stato.cert.test.ts', `let casi;\nbeforeAll(() => {\n    casi = gruppo;\n});\n${corpo('expect(casi).toEqual([]);')}`],
        ['contratti/stato.cert.test.ts', `describe('nuovo', () => {\n    it('${titolo}', () => {\n        expect(gruppo).toEqual([]);\n    });\n});`],
        ['contratti/copie.cert.test.ts', corpo('for (const x of tutti.filter((_, i) => i % parti === parte)) expect(x).toBeTruthy();')],
        ['contratti/rimozione.cert.test.ts', corpo('expect(tutti[Number(process.env.CERT_PARTE)]).toBeTruthy();')],
        ['strati/scheda.cert.test.ts', corpo("expect(campionePer('scheda')).toEqual([]);")],
        ['strati/scheda.cert.test.ts', corpo('expect(parte(pianoIntero())).toEqual([]);')],
        ['strati/numeri.cert.test.ts', corpo('expect(parte([1, 2])).toEqual([1]);')],
        ['strati/comandi.cert.test.ts', `describe('x', () => {\n    it('${titolo}', async () => {\n        await esegui(visita);\n    }, 1000);\n});`],
        ['contratti/stato.cert.test.ts', corpo('expect([...gruppo]).toEqual([]);')],
        ['contratti/stato.cert.test.ts', `import * as banco from '../strati/scheda';\n${corpo("expect(banco.campionePer('scheda')).toEqual([]);")}`],
        ['contratti/stato.cert.test.ts', `import { pianoIntero, campionePer as costruiti } from '../strati/scheda';\n${corpo("expect(costruiti('scheda')).toEqual([]);")}`],
        ['contratti/stato.cert.test.ts', corpo("const { campionePer } = await import('../strati/scheda');\n    expect(campionePer('scheda')).toEqual([]);")],
        ['contratti/stato.cert.test.ts', corpo("const { campionePer: costruiti } = await import('../strati/scheda');\n    expect(costruiti('scheda')).toEqual([]);")],
        ['contratti/stato.cert.test.ts', corpo("const banco = await import('../strati/scheda');\n    expect(banco.campionePer('scheda')).toEqual([]);")],
        ['contratti/stato.cert.test.ts', `const costruiti = {};\nbeforeAll(() => {\n    for (const { pg } of gruppo) costruiti[pg.id] = pg;\n});\n${corpo('expect(costruiti).toEqual({});')}`],
        ['contratti/stato.cert.test.ts', `const banco = { casi: [] };\nbeforeAll(() => {\n    banco.casi = gruppo;\n});\n${corpo('expect(banco.casi).toEqual([]);')}`],
        ['strati/scheda.cert.test.ts', corpo('const { CERT_PARTE } = process.env;\n    expect(pianoIntero()[Number(CERT_PARTE)]).toBeTruthy();')],
        ['strati/scheda.cert.test.ts', corpo("expect(pianoIntero()[Number(process.env['CERT_PARTE'])]).toBeTruthy();")],
    ]) assert.deepEqual(aggiungi(f, testo), [titolo], testo);
    for (const [f, testo] of [
        ['contratti/stato.cert.test.ts', corpo('for (const x of tutti) expect(x).toBeTruthy();')],
        ['strati/scheda.cert.test.ts', corpo("const casi: ReturnType<typeof campionePer> = casiDelPiano('rogue-01');\n    expect(casi).toHaveLength(1);")],
        ['strati/numeri.cert.test.ts', corpo('expect(parte([1, 2], 0, 2)).toEqual([1]);')],
        ['contratti/stato.cert.test.ts', corpo("expect('il gruppo').toBe('x'); // gruppo\n    expect(tutti[0].parte).toBe(1);")],
    ]) assert.deepEqual(aggiungi(f, testo), [], testo);
});

test('ogni prova di un file diviso gira nelle parti oppure fra i difetti, mai in tutti e due e mai in nessuno', () => {
    for (const [strato, { prove, parti }] of Object.entries(gruppi)) {
        const pacchetti = matrice.filter(job => job.strato === strato);
        assert.equal(pacchetti.length, parti + Number(!!prove));
        if (!prove) {
            for (const job of pacchetti) assert.equal(filtroDelPacchetto(job), null);
            continue;
        }
        const [parte, difetti] = [0, DIFETTI].map(p => new RegExp(filtroDelPacchetto({ strato, parte: p })));
        const file = fileDelPacchetto({ strato, parte: 0 })[0];
        const sorgente = readFileSync(file, 'utf8');
        for (const n of prove) assert.ok(sorgente.includes(n.replace(/^(?:L9|sequenze) sulla scheda vera /, '')), strato + ' senza la prova «' + n + '»');
        for (const n of [...proveDelFile(file),...prove.map(p => p + ' in più'), ...prove.map(p => 'non ' + p)]) {
            assert.equal(parte.test(n), prove.includes(n), n);
            assert.equal(difetti.test(n), !prove.includes(n), n);
        }
    }
});

for (const [caso, file, motivo] of [
    ['nuovo in strati', [...fileReali, 'strati/nuovo.cert.test.ts'], /File senza pacchetto .*strati.nuovo\.cert\.test\.ts/],
    ['nuovo in contratti', [...fileReali, 'contratti/nuovo.cert.test.ts'], /File senza pacchetto .*contratti.nuovo\.cert\.test\.ts/],
    ['rimosso da strati', fileReali.filter(f => f !== 'strati/proprieta.cert.test.ts'), /File richiesto assente .*strati.proprieta\.cert\.test\.ts/],
    ['rimosso da contratti', fileReali.filter(f => f !== 'contratti/stato.cert.test.ts'), /File richiesto assente .*contratti.stato\.cert\.test\.ts/],
    ['degli scenari rimosso', fileReali.filter(f => f !== 'contratti/scenari.cert.test.ts'), /File richiesto assente .*contratti.scenari\.cert\.test\.ts/],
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
const primaParte = piano.filter((_, i) => i % gruppi.numeri.parti === 0).map(id => ({ id, scarti: 0 }));
/** `nuova`: una prova in più nel file, che passa e che prove.json non conosce. */
function pacchetto({ codice = 0, manca, salta, ometti, saltaProva, nuova, env = {}, contratto, scritti = {} } = {}) {
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    try {
        preparaFile(cwd, fileReali.filter(f => f !== 'strati/' + manca));
        mkdirSync(join(cwd, 'node_modules/vitest'), { recursive: true });
        writeFileSync(join(cwd, 'node_modules/vitest/vitest.mjs'), `
            import { writeFileSync } from 'node:fs';
            import { resolve } from 'node:path';
            const eseguiti = ${JSON.stringify(primaParte)};
            if (process.env.CERT_STRATO === 'numeri' && process.env.CERT_PARTE === '0') for (const strato of ['numeri', 'situazioni']) {
                writeFileSync('avanzamento/' + strato + '-0-di-${gruppi.numeri.parti}.json', JSON.stringify({
                    strato, parte: 0, parti: ${gruppi.numeri.parti}, eseguiti, fatti: eseguiti.length, totali: eseguiti.length, scarti: 0,
                }));
            }
            for (const [nome, dati] of Object.entries(${JSON.stringify(scritti)})) writeFileSync('avanzamento/' + nome, JSON.stringify(dati));
            const contratto = ${JSON.stringify(contratto ?? null)};
            if (contratto) {
                const nome = 'stato-0-di-' + contratto.parti + '.json';
                writeFileSync('avanzamento/' + nome, JSON.stringify({ strato: 'stato', parte: 0, parti: contratto.parti, eseguiti: [], fatti: 0, totali: 0, scarti: 0 }));
                if (contratto.voci) writeFileSync('avanzamento/voci-' + nome, JSON.stringify(contratto.voci));
            }
            // Come Vitest: il filtro -t esclude dall'esecuzione, non dal resoconto.
            const filtro = process.argv.includes('-t') ? new RegExp(process.argv[process.argv.indexOf('-t') + 1]) : /./;
            const prove = ${JSON.stringify(Object.fromEntries(fileReali.map(f => [f.split('/')[1], [...proveDelFile(f), ...f.endsWith('/' + nuova?.file + '.cert.test.ts') ? [nuova.nome] : []]])))};
            const testResults = process.argv.filter(f => f.endsWith('.cert.test.ts') && !f.endsWith(process.env.OMETTI))
                .map(f => ({ name: resolve(f), assertionResults: prove[f.split(/[\\\\/]/).at(-1)].map(fullName => ({
                    fullName, status: f.endsWith(process.env.SALTA) || fullName === process.env.SALTA_PROVA || !filtro.test(fullName) ? 'skipped' : 'passed',
                })) }));
            const output = process.argv.find(a => a.startsWith('--outputFile.json='));
            if (output && process.argv.includes('--reporter=json'))
                writeFileSync(output.slice('--outputFile.json='.length), JSON.stringify({ testResults }));
            process.exitCode = ${codice};
        `);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_STRATO: 'numeri', CERT_PARTE: '0',
                CERT_PARTI: String(gruppi.numeri.parti), CERT_PROGRESSO: 'avanzamento', SALTA: salta, OMETTI: ometti, SALTA_PROVA: saltaProva, ...env },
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
            assert.equal(s.fatti, primaParte.length);
            assert.equal(s.totali, primaParte.length);
            assert.equal(s.scarti, 0);
            assert.deepEqual(s.eseguiti, primaParte);
        }
        // La parte esegue la sua prova sola, ma nomina anche quelle lasciate ai difetti: il finale le confronta.
        const [f] = fileDelPacchetto({ strato: 'numeri', parte: 0 });
        assert.deepEqual(esito.prove, { [f]: proveDelFile(f).map((n, i) => [n, i ? 'skipped' : 'passed']) });
    });
}

const difettiNumeri = matrice.find(job => job.strato === 'numeri' && job.parte === DIFETTI);
const envDifetti = { CERT_PARTE: DIFETTI, CERT_PARTI: String(difettiNumeri.parti) };
test('il pacchetto dei difetti esegue tutto il resto del file e il supporto, senza avanzamenti per PG', () => {
    const { run, esito } = pacchetto({ env: envDifetti });
    assert.equal(run.status, 0, run.stderr);
    assert.equal(esito.parte, DIFETTI);
    assert.deepEqual(esito.strati, []);
    const [primo, ...supporto] = fileDelPacchetto(difettiNumeri);
    assert.deepEqual(esito.fileSuperati, [primo, ...supporto]);
    assert.deepEqual(esito.prove[primo], proveDelFile(primo).map((n, i) => [n, i ? 'passed' : 'skipped']));
    for (const f of supporto) assert.deepEqual(esito.prove[f], proveDelFile(f).map(n => [n, 'passed']));
});

test('il pacchetto dei difetti è rosso se una prova scrive l’avanzamento di un PG', () => {
    const eseguiti = [{ id: 'pg-0', scarti: 0 }];
    const { run, esito } = pacchetto({ env: envDifetti, scritti: { ['numeri-0-di-' + difettiNumeri.parti + '.json']: { strato: 'numeri', eseguiti } } });
    assert.equal(run.status, 1);
    assert.deepEqual(esito.mancanze, ['avanzamento per PG fra i difetti di numeri']);
});

// `it('…', () => { for (const x of gruppo) … })`: passa, non chiama progresso() e gira fra i difetti, cioè su due PG soli.
const nuova = 'scorre i PG della parte senza scriverne l’avanzamento';
const nonClassificata = 'prova non classificata in prove.json «' + nuova + '»';
for (const [caso, file, env] of [
    ['di un file diviso, fra i difetti', 'stato', { ...envDifetti, CERT_STRATO: 'stato' }],
    ['di un file diviso, in una parte sui PG', 'numeri', {}],
    ['di un file di supporto', 'volatili', envDifetti],
    ['di un file non diviso', 'scenari', { CERT_STRATO: 'scenari', CERT_PARTI: '1' }],
]) {
    test('pacchetto rosso per una prova nuova che prove.json non classifica — ' + caso, () => {
        const { run, esito } = pacchetto({ env, nuova: { file, nome: nuova } });
        assert.equal(esito.codice, 0);
        assert.equal(run.status, 1);
        assert.deepEqual(esito.mancanze, [nonClassificata]);
        assert.ok(run.stderr.includes(nonClassificata), run.stderr);
    });
}

for (const [caso, env, saltaProva] of [
    ['un difetto sintetico', envDifetti, proveDelFile('numeri.cert.test.ts').at(-1)],
    ['un difetto del supporto', envDifetti, proveDelFile('volatili.cert.test.ts').at(-1)],
    ['la prova sui PG', {}, gruppi.numeri.prove[0]],
]) {
    test('pacchetto rosso se ' + caso + ' non viene eseguito, anche con Vitest uscito a 0', () => {
        const { run, esito } = pacchetto({ env, saltaProva });
        assert.equal(esito.codice, 0);
        assert.equal(run.status, 1);
        assert.deepEqual(esito.mancanze?.filter(m => m.startsWith('prova non superata')), ['prova non superata «' + saltaProva + '» skipped']);
    });
}

for (const opzioni of [
    { manca: 'volatili.cert.test.ts' }, { salta: 'situazioni.cert.test.ts' }, { ometti: 'volatili.cert.test.ts' },
]) {
    test('pacchetto rosso per file di supporto ' + JSON.stringify(opzioni), () => {
        const { run } = pacchetto({ ...opzioni, env: envDifetti });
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
    assert.deepEqual(lavori.macchina, macchine.map((_, macchina) => ({ macchina })));
    assert.deepEqual([...macchine, lavori.salvataggio, lavori.browser].flat().map(nome).sort(), matrice.map(nome).sort());
    assert.ok(macchine.every(m => m.length));
    assert.ok(lavori.browser.length > 1);
    assert.deepEqual(lavori.browser, lavori.salvataggio.map(j => ({ ...j, strato: 'browser' })));
    // Dei 40 lavori che GitHub esegue insieme, le macchine ne lasciano sempre qualcuno al browser: parte appena finiscono i salvataggi.
    assert.ok(macchine.length <= 36);
});

test('la divisione fra le macchine è deterministica, non perde pacchetti e pareggia i tempi', () => {
    const pacchetti = matrice.filter(conMacchina);
    const nomi = divisione => divisione.map(m => m.map(nome));
    assert.deepEqual(nomi(dividi(pacchetti.toReversed(), macchine.length, costo)), nomi(macchine));
    for (const c of [costo, () => 1, ({ parte }) => parte === DIFETTI ? 500 : parte]) {
        const divisione = dividi(pacchetti, macchine.length, c);
        assert.deepEqual(nomi(divisione).flat().sort(), pacchetti.map(nome).sort());
        const carichi = divisione.map(m => m.reduce((somma, job) => somma + c(job), 0));
        assert.ok(Math.max(...carichi) - Math.min(...carichi) <= Math.max(...pacchetti.map(c)));
    }
    for (const job of pacchetti) assert.ok(costo(job) > 0 && Number.isFinite(costo(job)), nome(job));
});

test('la macchina esegue tutti i suoi pacchetti, pochi per volta, anche se uno muore senza scrivere l’esito', t => {
    const cwd = mkdtempSync(join(tmpdir(), 'giro-banco-'));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    const suoi = macchine[0].map(nome), morto = suoi[1];
    mkdirSync(join(cwd, 'scripts/giro-banco'), { recursive: true });
    writeFileSync(join(cwd, 'scripts/giro-banco/pacchetto.mjs'), `
        import { mkdirSync, writeFileSync } from 'node:fs';
        const { CERT_STRATO, CERT_PARTE, CERT_PARTI, CERT_PROGRESSO: dir } = process.env;
        const id = 'parte-' + CERT_STRATO + '-' + CERT_PARTE, inizio = Date.now();
        mkdirSync(dir);
        console.log('uscita di ' + id);
        await new Promise(r => setTimeout(r, 300));
        if (id === ${JSON.stringify(morto)}) process.kill(process.pid, 'SIGKILL');
        else writeFileSync(dir + '/esito.json', JSON.stringify({ id, parti: Number(CERT_PARTI), inizio, fine: Date.now() }));
    `);
    const lancia = CERT_MACCHINA => spawnSync(process.execPath, [fileURLToPath(new URL('./macchina.mjs', import.meta.url))],
        { cwd, encoding: 'utf8', env: { ...process.env, CERT_MACCHINA, CERT_PROGRESSO: 'avanzamento' } });
    for (const indice of ['', '999', 'x']) assert.notEqual(lancia(indice).status, 0);
    const run = lancia('0');
    assert.equal(run.status, 1, run.stderr);
    assert.match(run.stdout, new RegExp('ROSSI ' + morto + '\\n'));
    for (const id of suoi) assert.ok(run.stdout.includes('uscita di ' + id), id);
    const cartelle = readdirSync(join(cwd, 'avanzamento'), { withFileTypes: true }).filter(f => f.isDirectory()).map(f => f.name);
    assert.deepEqual(cartelle.sort(), suoi.toSorted());
    assert.ok(!readdirSync(join(cwd, 'avanzamento', morto)).includes('esito.json'));
    const esiti = suoi.filter(id => id !== morto).map(id => JSON.parse(readFileSync(join(cwd, 'avanzamento', id, 'esito.json'), 'utf8')));
    for (const e of esiti) {
        assert.equal(e.parti, matrice.find(job => nome(job) === e.id).parti);
        assert.ok(esiti.filter(x => x.inizio <= e.inizio && e.inizio < x.fine).length <= processi);
    }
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
        mkdirSync(join(cwd, 'scripts/giro-banco'), { recursive: true });
        writeFileSync(join(cwd, 'scripts/giro-banco/browser.mjs'), `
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
        preparaFile(cwd, ['strati/scheda.cert.test.ts']);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./pacchetto.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_STRATO: 'scheda',
                CERT_PARTE: '1', CERT_PARTI: String(gruppi.scheda.parti), CERT_PROGRESSO: 'avanzamento' },
        });
        assert.equal(run.status, 1);
        const { durataMs, mancanze, ...esito } = JSON.parse(readFileSync(join(cwd, 'avanzamento', 'esito.json'), 'utf8'));
        assert.ok(durataMs >= 0);
        assert.match(mancanze.join(), /^elenco delle prove assente o non valido per .*scheda\.cert\.test\.ts$/);
        assert.deepEqual(esito, { ...revisione, strato: 'scheda', parte: 1, parti: gruppi.scheda.parti, codice: 1, strati: [], fileSuperati: [], prove: {} });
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
    ['scelta', 'intelligenza', 'lingue', 'repertorio', 'livello', 'salva', 'firma', 'incantesimo', 'divinità', 'compagno', 'formula', 'istinto', 'finestra', 'abilità extra','santità', 'preparato', 'scelta classe', 'ramo', 'maestria', 'specialità'],
];
/** Le voci del registro che controlla il passo finale: quelle degli scenari hanno una prova loro. */
const delGiro = controllo => caricaEccezioni().filter(e => e.controllo === controllo && !e.voce.startsWith('scenario '));
function prova(modifica = () => {}, { pianoRicevuto = piano, env = {}, l8 = {}, unico, eccezioni } = {}) {
    const artefatti = {};
    for (const job of matrice) {
        const { strato, parte, parti } = job;
        const eseguiti = piano.filter((_, i) => i % parti === parte).map(id => ({ id, scarti: 0 }));
        if (strato === 'salvataggio') for (const pg of eseguiti) pg.gesti = gesti[parte % gesti.length];
        // Ogni voce del registro è incontrata da una parte sola, da un elenco solo: conta l'unione.
        const mie = delGiro(strato).filter((_, i) => i % parti === parte);
        const suiPG = gruppi[strato].strati.length > 0;
        const filtro = new RegExp(filtroDelPacchetto(job) ?? '.');
        const prove = Object.fromEntries(fileDelPacchetto(job).map(f => [f, proveDelFile(f).map(n => [n, filtro.test(n) ? 'passed' : 'skipped'])]));
        const elenchi = gruppi[strato].voci && [...suiPG ? eseguiti.map(pg => pg.id) : [], ...gruppi[strato].voci].flatMap((da, i) =>
            CLASSI_ATTESE.map(classe => ({ da, classe, voci: i ? [] : mie.filter(e => e.classe === classe).map(e => e.voce) })));
        const strati = stratiDelPacchetto(job).map(s => ({
            strato: s, eseguiti: structuredClone(eseguiti), scarti: 0, fatti: eseguiti.length, totali: eseguiti.length, elenchi,
        }));
        artefatti[nome(job)] = { ...job, ...revisione, codice: 0, strati, ...!suiPG && { elenchi }, fileSuperati: fileDelPacchetto(job), prove };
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
        if (eccezioni) writeFileSync(join(cwd, 'eccezioni.json'), JSON.stringify(eccezioni));
        const log = preparaRaccolta(cwd);
        const run = spawnSync(process.execPath, [fileURLToPath(new URL('./finale.mjs', import.meta.url))], {
            cwd, encoding: 'utf8',
            env: { ...ambiente, CERT_PIANO: 'piano.json',
                CERT_MATRICE: 'success', CERT_SALVATAGGIO: 'success', CERT_CHROMIUM: 'success',
                CERT_PREPARAZIONE: 'success', ...eccezioni && { CERT_ECCEZIONI: 'eccezioni.json' }, ...env },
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

for (const controllo of ['rimozione', 'stato', 'offerta', 'apertura', 'copie', 'oggetti']) {
    const primo = a => a['parte-' + controllo + '-1'].strati[0];
    const finta = { id: 'finta', classe: 'bard', controllo, voce: 'voce mai incontrata' };
    const superate = esito => esito.errori.filter(e => e.includes('eccezione superata'));
    test('rosso se nessuna parte incontra una voce del registro — ' + controllo, () => {
        assert.deepEqual(prova(undefined, { eccezioni: [...caricaEccezioni(), finta] }).errori, [controllo + ' eccezione superata finta']);
        // La stessa voce incontrata per l'altra classe non la tiene in vita.
        for (const [classe, attese] of [['rogue', 1], ['bard', 0]]) {
            const esito = prova(a => primo(a).elenchi.find(e => e.classe === classe).voci.push(finta.voce), { eccezioni: [...caricaEccezioni(), finta] });
            assert.equal(superate(esito).length, attese);
        }
    });
    test('rosso per ogni voce del registro se nessun PG incontra più niente — ' + controllo, () => {
        const esito = prova(a => { for (const { strato, strati } of Object.values(a)) {
            if (strato === controllo) for (const e of strati.flatMap(s => s.elenchi)) e.voci = [];
        } });
        assert.deepEqual(esito.errori.sort(), delGiro(controllo).map(e => controllo + ' eccezione superata ' + e.id).sort());
    });
    test('rosso se una parte non porta gli elenchi o ne porta di non validi, senza chiamare superate le voci delle altre — ' + controllo, () => {
        for (const cambia of [s => { delete s.elenchi; }, s => { s.elenchi = 'uno'; }, s => { s.elenchi[0].voci = 'una'; }, s => { s.elenchi[0].voci = [1]; },
            s => { delete s.elenchi[0].voci; }, s => { delete s.elenchi[0].classe; }, s => { s.elenchi.push(null); }]) {
            const esito = prova(a => cambia(primo(a)));
            assert.deepEqual(esito.errori, ['parte-' + controllo + '-1 ' + controllo + ' elenchi dei rilievi assenti o non validi']);
        }
    });
    test('rosso se un solo PG, o il catalogo, non dice quali rilievi ha incontrato — ' + controllo, () => {
        const ultimo = piano.filter((_, i) => i % gruppi[controllo].parti === 1).at(-1);
        for (const da of [ultimo, ...gruppi[controllo].voci]) {
            const esito = prova(a => {
                const s = primo(a);
                s.elenchi = s.elenchi.filter(e => e.da !== da);
                // I comandi del browser non valgono come elenco dei rilievi
                for (const pg of s.eseguiti) pg.gesti = [];
            });
            assert.deepEqual(esito.errori, ['parte-' + controllo + '-1 ' + controllo + ' senza l’elenco dei rilievi di ' + da]);
        }
    });
}

test('una voce degli scenari non la giudica il passo finale: la controlla per intero la loro prova', () => {
    // Voci sintetiche: la regola vale anche quando nel registro non c'è nessuno scenario aperto.
    const finta = voce => ({ id: 'finta', classe: 'bard', controllo: 'rimozione', voce, motivo: 'esempio locale',
        prova: { file: radice + '/contratti/scenari.cert.test.ts', test: 'titolo di esempio' } });
    for (const [voce, delFinale] of [['scenario mai incontrato', false], ['mai incontrato in uno scenario finto', true]]) {
        assert.deepEqual(prova(undefined, { eccezioni: [...caricaEccezioni(), finta(voce)] }).errori, delFinale ? ['rimozione eccezione superata finta'] : [], voce);
        // Il finale lascia fuori proprio le voci che lo schema riserva agli scenari: le sole con i casi.
        const valida = extra => validaEccezioni({ schemaVersion: 1, eccezioni: [{ ...finta(voce), ...extra }] }).length === 0;
        assert.deepEqual([valida({ casi: ['uno'] }), valida({})], [!delFinale, delFinale], voce);
    }
});

// La prova principale degli scenari saltata: le altre del file passano, Vitest esce con 0, ma l'elenco che scrive in fondo non c'è.
const elenchiScenari = CLASSI_ATTESE.map(classe => ({ da: 'scenari', classe, voci: [] }));
for (const [caso, voci, stato] of [
    ['eseguita', { strato: 'scenari', parte: 0, parti: 1, elenchi: elenchiScenari }, 0], ['non eseguita', null, 1],
    ['di un altro strato', { strato: 'rimozione', parte: 0, parti: 1, elenchi: elenchiScenari }, 1],
]) {
    test('il pacchetto degli scenari vuole la prova che confronta il registro — ' + caso, () => {
        const { run, esito } = pacchetto({ env: { CERT_STRATO: 'scenari', CERT_PARTI: '1' }, scritti: voci ? { 'voci-scenari.json': voci } : {} });
        assert.equal(esito.codice, 0);
        assert.equal(esito.fileSuperati.length, 1);
        assert.equal(run.status, stato, run.stderr);
        assert.deepEqual(esito.elenchi, stato ? undefined : elenchiScenari);
    });
}
test('rosso se la parte degli scenari non porta l’elenco della sua prova principale', () => {
    for (const [cambia, motivo] of [
        [a => { delete a.elenchi; }, 'elenchi dei rilievi assenti o non validi'], [a => { a.elenchi[0].voci = 'una'; }, 'elenchi dei rilievi assenti o non validi'],
        [a => { a.elenchi = []; }, 'senza l’elenco dei rilievi di scenari'],
    ]) assert.deepEqual(prova(a => cambia(a['parte-scenari-0'])).errori, ['parte-scenari-0 scenari ' + motivo]);
});

for (const [caso, voci, stato] of [
    ['presenti', { strato: 'stato', parte: 0, elenchi: [{ da: 'bard-01', classe: 'bard', voci: ['x'] }] }, 0], ['assenti', null, 1],
    ['di un’altra parte', { strato: 'stato', parte: 1, elenchi: [] }, 1],
]) {
    test('il pacchetto di un contratto porta le voci rilevate — ' + caso, () => {
        const { parti } = gruppi.stato;
        const { run, esito } = pacchetto({ env: { CERT_STRATO: 'stato', CERT_PARTI: String(parti) }, contratto: { voci: voci && { ...voci, parti }, parti } });
        assert.equal(run.status, stato, run.stderr);
        assert.deepEqual(esito.strati.map(s => s.elenchi), stato ? [] : [voci.elenchi]);
    });
}

for (const gesto of ['firma', 'racket', 'divinità', 'compagno', 'formula', 'istinto', 'finestra', 'abilità extra','santità', 'preparato', 'scelta classe', 'sostituzioni', 'ramo', 'maestria', 'specialità']) {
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

test('verde solo con tutti i PG su ciascuno degli otto strati, dei sei contratti sui PG e nel browser', () => {
    const esito = prova(a => { a['parte-browser-0'].durataMs = 12345; });
    assert.match(esito.testo, /parte-browser-0 esecuzione 12\.345 s/);
    assert.deepEqual(esito.errori, []);
    // Dalla parte 10 in poi l'ordine dei file differisce da quello numerico della matrice.
    assert.deepEqual(esito.log.toSorted(), matrice.filter(job => job.strato === 'scelte').map(job => 'log ' + nome(job)).sort());
    const file = new Set(matrice.flatMap(fileDelPacchetto));
    assert.equal(esito.prove, [...file].flatMap(proveDelFile).length);
    assert.ok(esito.testo.includes(esito.prove + ' prove distinte superate'));
    for (const [k, v] of Object.entries(revisione)) assert.equal(esito[k], v);
    assert.ok(esito.testo.includes('GITHUB_SHA ' + githubSha + ' CI_BASE ' + revisione.ciBase));
    assert.ok(esito.testo.includes('progresso.ts ' + (revisione.progressoInnestato ? 'innestato' : 'originale')));
    assert.equal(esito.righe.length, 15);
    for (const s of ['browser', 'rimozione', 'stato', 'offerta', 'apertura', 'copie', 'oggetti']) assert.ok(esito.testo.includes(`${s} ${consistenza}/${consistenza} PG distinti, scarti 0`), s);
    for (const r of esito.righe) assert.ok(r.includes(`${consistenza}/${consistenza}`), r);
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
    const prima = Math.ceil(consistenza / gruppi.scelte.parti);
    assert.ok(esito.testo.includes(`proprieta ${prima}/${consistenza} PG distinti, scarti 1`), esito.testo);
    assert.ok(esito.testo.includes(`scelte ${prima}/${consistenza} PG distinti, scarti 0`), esito.testo);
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
    ['limitato al pilota', piano.slice(0, 65)], ['con PG in eccesso', [...piano, 'pg-extra']],
]) {
    test('piano ' + caso + ' — rosso con tutti i risultati ricevuti', () => {
        const esito = prova(undefined, { pianoRicevuto });
        assert.equal(esito.colore, 'ROSSO');
        assert.equal(esito.errori.length, 1);
        assert.match(esito.testo, /copertura non verificabile/);
        assert.doesNotMatch(esito.testo, /PG inatteso|PG mancante|parte sbagliata/);
        for (const r of esito.righe) assert.ok(r.includes(`${consistenza}/? PG distinti`), r);
        for (const ricevuti of Object.values(esito.risultati))
            assert.deepEqual(new Set(ricevuti.map(pg => pg.id)), new Set(piano));
    });
}

test('anche senza piano restano visibili gli scarti', () => {
    const esito = prova((a, b, s) => { s.eseguiti[0].scarti = 2; }, { pianoRicevuto: null });
    assert.ok(esito.testo.includes(`pannelli ${consistenza}/? PG distinti, scarti 2`), esito.testo);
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

// I difetti sintetici girano una volta sola: nessun'altra parte può coprire quello che manca.
for (const strato of Object.keys(gruppi).filter(s => gruppi[s].prove)) {
    const difetti = 'parte-' + strato + '-' + DIFETTI;
    const file = fileDelPacchetto({ strato, parte: 0 })[0], difetto = proveDelFile(file).at(-1);
    const rosso = (cambia, attesi) => assert.deepEqual(prova(a => cambia(a[difetti].prove[file], a)).errori, attesi);
    test('rosso se un difetto sintetico manca, si salta o fallisce — ' + strato, () => {
        const indice = proveDelFile(file).indexOf(difetto);
        rosso(p => p.splice(indice, 1), [difetti + ' prova assente «' + difetto + '»']);
        rosso(p => p.push(p[indice]), [difetti + ' prova doppia «' + difetto + '»']);
        for (const stato of ['skipped', 'failed', 'todo'])
            rosso(p => { p[indice][1] = stato; }, [difetti + ' prova non superata «' + difetto + '» ' + stato]);
        rosso((p, a) => { delete a[difetti]; }, [difetti + ' pacchetto mancante']);
        rosso((p, a) => { a[difetti] = null; }, [difetti + ' senza esito']);
    });
    test('rosso se una parte non esegue una prova sui PG o la perde — ' + strato, () => {
        const id = 'parte-' + strato + '-1', n = gruppi[strato].prove.at(-1);
        const altera = cambia => prova(a => cambia(a[id].prove[file])).errori;
        assert.deepEqual(altera(p => { p.find(x => x[0] === n)[1] = 'skipped'; }), [id + ' prova non superata «' + n + '» skipped']);
        assert.deepEqual(altera(p => p.splice(p.findIndex(x => x[0] === n), 1)), [id + ' prova assente «' + n + '»']);
    });
    // Come la vede davvero il finale: ogni pacchetto del file elenca la stessa differenza, e il giro per il resto è verde.
    test('rosso per una prova nuova non classificata o tolta dal sorgente, in una riga sola — ' + strato, () => {
        const suoi = matrice.filter(job => job.strato === strato).map(nome);
        const tutti = cambia => prova(a => { for (const id of suoi) cambia(a[id].prove[file], id); }).errori;
        const riga = motivo => [suoi[0] + ' ' + motivo + ', e altri ' + gruppi[strato].parti + ' pacchetti'];
        assert.deepEqual(tutti((p, id) => p.push([nuova, id === difetti ? 'passed' : 'skipped'])), riga(nonClassificata));
        for (const n of [difetto, gruppi[strato].prove[0]])
            assert.deepEqual(tutti(p => p.splice(p.findIndex(x => x[0] === n), 1)), riga('prova assente «' + n + '»'));
    });
}

test('il finale riporta le mancanze scritte dal pacchetto, una volta sola, con la sua macchina', () => {
    const id = 'parte-stato-' + DIFETTI, m = 'avanzamento per PG fra i difetti di stato';
    const [f] = fileDelPacchetto({ strato: 'stato', parte: 0 }), n = proveDelFile(f).at(-1);
    const esito = prova(a => {
        a[id].codice = 1;
        a[id].prove[f].at(-1)[1] = 'failed';
        a[id].mancanze = ['prova non superata «' + n + '» failed', m];
    });
    assert.deepEqual(esito.errori, [id + ' codice 1', id + ' prova non superata «' + n + '» failed', id + ' ' + m]);
    assert.ok(esito.testo.includes(id + ' è nel lavoro «macchina ' + macchine.findIndex(x => x.some(job => nome(job) === id)) + '»'));
    // Anche se il pacchetto uscisse con 0
    assert.deepEqual(prova(a => { a[id].mancanze = [m]; }).errori, [id + ' ' + m]);
    for (const sue of ['una', [1]]) assert.deepEqual(prova(a => { a[id].mancanze = sue; }).errori, [id + ' mancanze non valide']);
});

test('rosso se un pacchetto non porta l’elenco delle prove, o salta una prova del supporto', () => {
    for (const cambia of [a => { delete a.prove; }, a => { a.prove = {}; }, a => { a.prove[Object.keys(a.prove)[0]] = []; }, a => { a.prove[Object.keys(a.prove)[0]] = [['x']]; }]) {
        const { errori } = prova(a => cambia(a['parte-scheda-1']));
        assert.equal(errori.length, 1);
        assert.match(errori[0], /^parte-scheda-1 elenco delle prove assente o non valido per /);
    }
    for (const [id, f] of [['parte-apertura-difetti', 'tipiDiVoce'], ['parte-numeri-difetti', 'volatili'], ['parte-scelte-0', 'proprieta']]) {
        const { errori } = prova(a => { a[id].prove[Object.keys(a[id].prove).find(x => x.includes(f))][0][1] = 'skipped'; });
        assert.deepEqual(errori, [id + ' prova non superata «' + proveDelFile(f + '.cert.test.ts')[0] + '» skipped']);
    }
});

test('il riepilogo dice su quale macchina sta il pacchetto rosso', () => {
    const esito = prova(a => { a['parte-copie-3'].codice = 1; });
    const macchina = macchine.findIndex(m => m.some(job => nome(job) === 'parte-copie-3'));
    assert.ok(esito.testo.includes('parte-copie-3 è nel lavoro «macchina ' + macchina + '»'), esito.testo);
});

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
