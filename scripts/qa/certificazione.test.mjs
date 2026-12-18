import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { attendiSalvataggio, leggiParte, verificaParte } from './certificazione.mjs';
import { REPO } from './ambiente-qa.mjs';
import { perApertura } from '../../src/certificazione/strati/volatiliJson.ts';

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
