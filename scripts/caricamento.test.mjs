// Ogni script che gira con `node` si carica. Un import che Node non trova (per esempio un dizionario dell'app che ne importa un altro
// senza estensione) altrimenti si scopre solo al lancio del QA. La lancia la CI: `node --test scripts/caricamento.test.mjs`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';

const radice = resolve(import.meta.dirname, '..');
const temporanea = mkdtempSync(join(tmpdir(), 'caricamento-'));
after(() => rmSync(temporanea, { recursive: true, force: true }));
const url = file => pathToFileURL(resolve(radice, file)).href;

// Vogliono pacchetti che installa solo il workflow della copertura (istanbul)
const CON_ALTRI_PACCHETTI = ['scripts/copertura/finale.mjs', 'scripts/copertura/principale.mjs'];
// Importano src/ senza estensione dal proprio sorgente: partono con vite-node, non con node
const conViteNode = file => /\bfrom '(?:\.\.\/)+src\/[^']*(?<!\.(?:ts|tsx|js|mjs|json))'|^import '(?:\.\.\/)+src\/[^']*(?<!\.ts)'/m
    .test(readFileSync(resolve(radice, file), 'utf8'));
const script = readdirSync(resolve(radice, 'scripts'), { recursive: true })
    .map(f => 'scripts/' + f.replaceAll('\\', '/'))
    .filter(f => f.endsWith('.mjs') && !f.includes('node_modules/') && !CON_ALTRI_PACCHETTI.includes(f) && !conViteNode(f));

/** In un processo a parte: quello che un caricamento registra non deve aiutare gli altri */
const node = codice => spawnSync(process.execPath, ['--input-type=module', '-e', codice], { cwd: radice, encoding: 'utf8' });

test('ogni script trova tutti i suoi import, senza partire', () => {
    assert.ok(script.length > 100);
    for (const f of ['scripts/qa/lingua-layout.mjs', 'scripts/qa/flussi.mjs', 'scripts/audit/inventario-copertura.mjs']) assert.ok(script.includes(f), f);
    // Node risolve tutti gli import prima di eseguire il primo modulo, e il primo qui si ferma: lo script non parte mai
    const fermo = join(temporanea, 'fermo.mjs');
    writeFileSync(fermo, "throw Object.assign(new Error('fermo'), { fermo: true });");
    const r = node(`
        const rotti = [];
        for (const [file, url] of ${JSON.stringify(script.map(f => [f, url(f)]))}) {
            const prova = 'import ' + ${JSON.stringify(JSON.stringify(pathToFileURL(fermo).href))} + ';import ' + JSON.stringify(url);
            try { await import('data:text/javascript,' + encodeURIComponent(prova)); rotti.push(file + ': partito'); }
            catch (e) { if (!e.fermo) rotti.push(file + ': ' + e.message); }
        }
        console.log(JSON.stringify(rotti));`);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), []);
});

// Questi si eseguono davvero: i dizionari si caricano con un `await import`, che la prova qui sopra non segue
for (const file of ['scripts/qa/testi-app.mjs', 'scripts/qa/lingua-layout-schermate.mjs', 'scripts/qa/flussi/indice.mjs', 'scripts/audit/inventario-copertura.mjs']) {
    test('si carica ' + file, () => {
        const r = node(`await import(${JSON.stringify(url(file))});`);
        assert.equal(r.status, 0, r.stderr);
    });
}

test('un import relativo senza estensione in un .ts si trova, uno che manca resta un errore', () => {
    const scrivi = (nome, testo) => writeFileSync(join(temporanea, nome), testo);
    mkdirSync(join(temporanea, 'cartella'));
    scrivi('vicino.ts', 'export const vicino: number = 1;');
    scrivi('cartella/index.ts', "export { vicino as lontano } from '../vicino';");
    scrivi('buono.ts', "import { vicino } from './vicino'; import { lontano } from './cartella'; export const somma: number = vicino + lontano;");
    scrivi('rotto.ts', "import './assente';");
    const carica = nome => node(`await import(${JSON.stringify(url('scripts/ts-senza-estensione.mjs'))});
        console.log((await import(${JSON.stringify(pathToFileURL(join(temporanea, nome)).href)})).somma);`);
    const buono = carica('buono.ts');
    assert.equal(buono.stdout.trim(), '2', buono.stderr);
    const rotto = carica('rotto.ts');
    assert.notEqual(rotto.status, 0);
    assert.match(rotto.stderr, /ERR_MODULE_NOT_FOUND/);
    assert.match(rotto.stderr, /assente'/);
});
