import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Window } from 'happy-dom';
import { attendiSalvataggio, avviaProgressoBrowser, esegui, leggiParte, ripetiParte, verificaParte } from './certificazione.mjs';
import { REPO } from './ambiente-qa.mjs';
import { progresso } from '../../src/certificazione/progresso.ts';
import { normalizzaArchivio, perApertura } from '../../src/certificazione/strati/volatiliJson.ts';

const piano = ['a', 'b', 'c'];
const punta = 'a'.repeat(40);
const pg = (name, level) => ({ name, level, feats: [], equipment: [], skillIncreases: { 7: 'Arcana' } });
function parte(ids = ['a', 'c']) {
    return {
        piano, punta, esito: 'verde', parte: 0, parti: 2,
        risultati: ids.map(id => ({
            id, atteso: pg(id, 20), slugTalenti: { raw: 'talento' },
            comandi: [{ a: 'nuovo', nome: id, livello: 1 }, { a: 'classe', nome: 'Rogue', id: 'id-rogue', livello: 1 },
                ...Array.from({ length: 20 }, (_, i) =>
                    ({ a: 'salva', livello: i + 1, atteso: pg(id, i + 1) }))],
        })),
    };
}

const rigenera = () => parte();

test('aumenti iniziali: alla riapertura cambia la chiave senza spegnere la stirpe', async t => {
    const finestra = new Window();
    t.after(() => finestra.close());
    const { document } = finestra;
    // Come in AbilityBoostModal, i pulsanti arrivano dopo l'apertura. Playwright
    // aspetta un elemento per click e waitFor, mentre evaluateAll legge subito.
    const mostraFonti = () => {
        if (document.querySelector('.boost-sources')) return;
        document.body.innerHTML = `<div class="boost-sources">
            <button data-testid="boost-ancestry-int" class="boost-option selected"></button>
            <button data-testid="boost-ancestry-con" class="boost-option selected"></button>
            <button data-testid="boost-class-dex" class="boost-option selected"></button>
            <button data-testid="boost-class-int" class="boost-option"></button>
        </div>`;
    };
    const page = {
        getByTestId(id) {
            if (id === 'plan-boosts') return { click() {} };
            if (id === 'plan-ready-1') return { waitFor() {} };
            return { click() {
                mostraFonti();
                document.querySelector(`[data-testid="${id}"]`).classList.toggle('selected');
            } };
        },
        locator(css) {
            if (css === '.modal-footer .modal-btn-primary') return { click() {}, waitFor() {} };
            return {
                first() { return this; },
                waitFor() { mostraFonti(); assert.ok(document.querySelector(css)); },
                evaluateAll(fn) { return fn([...document.querySelectorAll(css)]); },
            };
        },
    };
    await esegui(page, { a: 'aumenti iniziali', livello: 1, fonti: { ancestry: ['int', 'con'], class: ['int'] } });
    assert.deepEqual([...document.querySelectorAll('.selected')].map(b => b.getAttribute('data-testid')),
        ['boost-ancestry-int', 'boost-ancestry-con', 'boost-class-int']);
});

test('il copione rigenerato tollera solo un altro orario ISO della dedizione', () => {
    function costruisci(lastUpdated) {
        const dati = parte();
        const caso = dati.risultati[0];
        for (const voce of [...caso.comandi.filter(c => c.a === 'salva'), caso]) {
            voce.atteso.psychicArchetype = { lastUpdated, selectedPsiCantrips: ['a'] };
            voce.atteso = normalizzaArchivio(voce.atteso, id => id);
        }
        return dati;
    }
    const dati = costruisci('2026-12-18T16:11:42.494Z');
    const verifica = () => verificaParte(dati, 0, 2, punta, () => costruisci('2026-12-18T16:13:37.375Z'));
    assert.equal(verifica().length, 2);
    const caso = dati.risultati[0];
    caso.atteso.psychicArchetype.selectedPsiCantrips = [];
    assert.throws(verifica, /Atteso finale diverso/);
    delete caso.comandi[2].atteso.psychicArchetype.lastUpdated;
    assert.throws(verifica, /Comando diverso/);
});

for (const errore of ['nessuno', 'ripetizione', 'pageerror']) {
    test('ciclo Chromium con errore ' + errore + ' registra ogni PG dopo la chiusura', async () => {
        const casi = parte().risultati;
        const eventi = [];
        const pagine = [];
        const browser = {
            async newContext() {
                const indice = pagine.length;
                const page = new EventEmitter();
                pagine.push(page);
                eventi.push(['apri', indice]);
                return {
                    async newPage() { return page; },
                    async close() { eventi.push(['chiudi', indice]); },
                };
            },
        };
        const segnala = (id, scarti) => eventi.push(['avanza', id, scarti]);
        const ripeti = async (page, base, caso) => {
            await Promise.resolve();
            eventi.push(['ripeti', pagine.indexOf(page), base, casi.indexOf(caso)]);
            if (caso === casi[0]) {
                if (errore === 'ripetizione') throw new Error('gesto fallito');
                if (errore === 'pageerror') page.emit('pageerror', new Error('pagina fallita'));
            }
        };
        const codice = await ripetiParte(browser, 'base', casi, segnala, ripeti);
        const scarto = errore === 'nessuno' ? 0 : 1;
        assert.deepEqual(eventi, [
            ['apri', 0], ['ripeti', 0, 'base', 0], ['chiudi', 0], ['avanza', 'a', scarto],
            ['apri', 1], ['ripeti', 1, 'base', 1], ['chiudi', 1], ['avanza', 'c', 0],
        ]);
        assert.equal(codice, scarto);
    });
}

for (const tipo of ['maiuscole', 'collegamento']) {
    test('il copione resta intatto anche scrivendo tramite alias per ' + tipo, t => {
        const radice = mkdtempSync(join(tmpdir(), 'cert-l11-'));
        t.after(() => rmSync(radice, { recursive: true, force: true }));
        const dir = join(radice, 'copioni');
        const alias = join(radice, tipo === 'maiuscole' ? 'COPIONI' : 'alias');
        mkdirSync(dir);
        if (tipo === 'maiuscole') {
            if (!existsSync(alias)) return t.skip('Il file system distingue le maiuscole');
        } else {
            try {
                symlinkSync(dir, alias, process.platform === 'win32' ? 'junction' : 'dir');
            } catch (e) {
                if (['EPERM', 'EACCES', 'ENOTSUP'].includes(e.code)) return t.skip(e.message);
                throw e;
            }
        }
        const nome = 'browser-0-di-2.json';
        const originale = JSON.stringify(parte());
        writeFileSync(join(dir, nome), originale);
        const verificaCopione = () => assert.equal(readFileSync(join(dir, nome), 'utf8'), originale);
        const env = process.env;
        process.env = { ...env, CERT_BROWSER: dir, CERT_PROGRESSO: alias, CERT_PARTE: '0', CERT_PARTI: '2' };
        t.after(() => { process.env = env; });
        assert.throws(() => avviaProgressoBrowser(2), /cartelle diverse/);
        verificaCopione();

        // Anche senza il controllo delle cartelle, né l'avvio né gli aggiornamenti toccano il copione.
        const avanza = progresso('browser', 2);
        verificaCopione();
        avanza('a', 0);
        verificaCopione();
        assert.equal(JSON.parse(readFileSync(join(dir, 'progresso-browser-0-di-2.json'), 'utf8')).fatti, 1);
    });
}

test('avvia il progresso browser in una cartella nuova', t => {
    const radice = mkdtempSync(join(tmpdir(), 'cert-l11-'));
    t.after(() => rmSync(radice, { recursive: true, force: true }));
    const dir = join(radice, 'progressi');
    const env = process.env;
    process.env = { ...env, CERT_BROWSER: radice, CERT_PROGRESSO: dir, CERT_PARTE: '0', CERT_PARTI: '2' };
    t.after(() => { process.env = env; });
    avviaProgressoBrowser(2)('a', 0);
    assert.equal(JSON.parse(readFileSync(join(dir, 'progresso-browser-0-di-2.json'), 'utf8')).fatti, 1);
});

test('rifiuta piano e risultati accorciati insieme', () => {
    const dati = parte();
    assert.equal(verificaParte(dati, 0, 2, punta, rigenera).length, 2);
    dati.piano = piano.slice(0, 2);
    dati.risultati.pop();
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Piano/);
});

function fileParte(t) {
    const dir = mkdtempSync(join(tmpdir(), 'cert-l10-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).trim();
    return {
        head,
        scrivi: dati => writeFileSync(join(dir, 'browser-0-di-37.json'), JSON.stringify(dati)),
        leggi: () => leggiParte({ CERT_BROWSER: dir, CERT_PARTE: '0', CERT_PARTI: '37' }),
    };
}

test('su disco rifiuta il taglio simultaneo di piano e risultati anche con HEAD corretto', t => {
    const { head, scrivi, leggi } = fileParte(t);
    // Della parte 0/37 resta il primo PG. Il file è coerente con sé stesso.
    scrivi({ ...parte(['rogue-01']), piano: ['rogue-01'], punta: head, parti: 37 });
    assert.throws(leggi, /Piano diverso dalla punta corrente/);
});

test('su disco rifiuta una punta diversa da HEAD prima di ricostruire il piano', t => {
    const { head, scrivi, leggi } = fileParte(t);
    const altra = (head[0] === 'a' ? 'b' : 'a') + head.slice(1);
    scrivi({ ...parte(), punta: altra, parti: 37 });
    assert.throws(leggi, /Punta diversa/);
});

test('rifiuta una scelta cambiata a parità di ID, numero di comandi e livelli', () => {
    const dati = parte();
    dati.risultati[1].comandi[1].nome = 'Bard';
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Comando diverso per c alla posizione 2/);
});

test('rifiuta la sostituzione del solo ID della classe usato per il clic', () => {
    const dati = parte();
    dati.risultati[1].comandi[1].id = 'id-bard';
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Comando diverso per c alla posizione 2/);
});

test('rifiuta un salvataggio alterato a parità di nome e livello', () => {
    const dati = parte();
    dati.risultati[0].comandi.find(c => c.a === 'salva' && c.livello === 7).atteso.skillIncreases[7] = 'Nature';
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Comando diverso per a alla posizione 9/);
});

test('rifiuta un atteso finale alterato a comandi invariati', () => {
    const dati = parte();
    dati.risultati[0].atteso.notes = 'manomesso';
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Atteso finale diverso per a/);
});

test('rifiuta una mappa dei talenti alterata a comandi invariati', () => {
    const dati = parte();
    dati.risultati[1].slugTalenti.raw = 'altro-talento';
    assert.throws(() => verificaParte(dati, 0, 2, punta, rigenera), /Mappa dei talenti diversa per c/);
});

test('rifiuta un’altra punta', () => {
    assert.throws(() => verificaParte(parte(), 0, 2, 'b'.repeat(40), rigenera), /Punta/);
});

test('rifiuta un giro rosso anche se conserva tutti i risultati', () => {
    assert.throws(() => verificaParte({ ...parte(), esito: 'rosso' }, 0, 2, punta, rigenera), /verde/);
});

test('la proiezione della riapertura conserva scelte e incantesimi anche con ID convertiti', () => {
    const slug = id => id === 'raw' ? 'talento' : id;
    const prima = { ...pg('a', 20), feats: [{ featId: 'raw', choices: ['A'] }], spellcasting: { signatureSpells: ['B'] } };
    const dopo = { ...pg('a', 20), feats: [{ featId: 'talento', choices: ['A'] }], spellcasting: { signatureSpells: ['B'], rituals: [] } };
    assert.deepEqual(perApertura(prima, slug), perApertura(dopo, slug));
    dopo.spellcasting.signatureSpells = [];
    assert.notDeepEqual(perApertura(prima, slug), perApertura(dopo, slug));
    dopo.spellcasting.signatureSpells = ['B'];
    dopo.feats[0].choices = [];
    assert.notDeepEqual(perApertura(prima, slug), perApertura(dopo, slug));
});

test('al livello giusto attende anche l’ultima scelta prima di proseguire', async t => {
    const atteso = { ...pg('a', 7), archetypeDedications: {}, championData: {}, dailyFeatUses: {},
        restCooldowns: {}, spellbook: {}, tactics: { known: [], prepared: [] },
        guardianTaunt: { activeTaunts: [], maxTaunts: 1, shieldBonusActive: false, shieldBonusValue: 0,
            shieldSalvationUsed: false, armorBreakActive: false } };
    const scritture = [{ ...atteso, skillIncreases: {} }, atteso];
    let letture = 0;
    const storage = { getItem: () => JSON.stringify([scritture[letture++]]) };
    const originale = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
    t.after(() => {
        if (originale) Object.defineProperty(globalThis, 'localStorage', originale);
        else delete globalThis.localStorage;
    });
    const page = {
        async waitForFunction(fn, arg) {
            if (letture === scritture.length) throw Object.assign(new Error('timeout'), { name: 'TimeoutError' });
            const valore = fn(arg);
            return { jsonValue: () => valore, dispose() {} };
        },
    };
    await attendiSalvataggio(page, 7, atteso, {});
    assert.equal(letture, 2);
    letture = 0;
    scritture.pop();
    await assert.rejects(attendiSalvataggio(page, 7, atteso, {}), /skillIncreases/);
    letture = 0;
    scritture[0] = pg('a', 7);
    await attendiSalvataggio(page, 7, atteso, {});
    letture = 0;
    scritture[0].guardianTaunt = { ...atteso.guardianTaunt, maxTaunts: 2 };
    await assert.rejects(attendiSalvataggio(page, 7, atteso, {}), /maxTaunts/);
});
