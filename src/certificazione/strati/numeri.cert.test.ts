// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { getFeatById } from '../../data';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni } from '../atteso.schema';
import { copione } from '../banco/azioni';
import { pianifica } from '../banco/piano';
import { inventario } from '../banco/inventario';
import { Sessione } from '../banco/sessione';
import { applicaDelta, confrontaLivello, confrontaTalenti, parte, Risultato, verificaDelta, voceDi } from './numeri';
import { confrontaSituazioni } from './situazioni';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
function pulisci() {
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
}
beforeEach(pulisci);
afterEach(pulisci);
afterAll(async () => {
    await dom.teardown(globalThis);
    vi.resetModules();
});

it('divide il piano concatenato senza perdere né ripetere indici', () => {
    expect(parte([0, 1, 2, 3, 4], 1, 2)).toEqual([1, 3]);
    expect(() => parte([], 2, 2)).toThrow();
    expect(() => parte([], 0, 0)).toThrow();
});

it('distingue uno scarto numerico da una voce senza atteso', () => {
    const r = new Risultato();
    r.verifica('PF', 10, 11);
    r.verifica('CA', 15, 15);
    r.manca('condizione');
    expect(r.confronti).toBe(2);
    expect(r.rossi).toHaveLength(1);
    expect(r.mancanti).toEqual(['condizione']);
});

it('il delta vuoto scopre una variazione e una riga aggiunta o perduta', () => {
    const r = new Risultato();
    verificaDelta('copia', { ac: 10, speed: 25 }, { ac: 11, cantrips: 2 }, new Set(), r);
    expect(r.rossi).toEqual(['copia/ac (10 → 11)', 'copia/speed (25 → 0)', 'copia/cantrips (0 → 2)']);
});

it('distingue tetto, minimo di competenza e rango del singolo slot', () => {
    const r = new Risultato();
    const base = { focusPoints: 3, 'proficiency:light': 2, 'spellSlots:9': 3 };
    const { previsto } = applicaDelta('copia', base, [
        { stat: 'focusPoints', cap: 3, value: '+1' },
        { stat: 'proficiency:light', value: '1' },
        { stat: 'spellSlots', rank: 10, value: '+1' },
    ], r);
    expect(previsto).toEqual({ ...base, 'spellSlots:10': 1 });
    expect(r.mancanti).toEqual([]);
});

// L'unico giro dei copioni serve entrambi i controlli, anche in CI a parti.
it('misura tutti i livelli, le copie dei talenti e le situazioni della parte', () => {
    const atteso = caricaAtteso();
    const eccezioni = caricaEccezioni();
    const tutti = (['rogue', 'bard'] as const).flatMap(classe => {
        const piano = pianifica(inventario(atteso.classi[classe].class.name), 1);
        return piano.personaggi.map(pg => ({ classe, pg, azioni: copione(piano.classe, pg) }));
    });
    const scelti = parte(tutti);
    const errori: string[] = [];
    const talenti = new Set<string>();
    for (const { classe, pg, azioni } of scelti) {
        pulisci();
        const t = atteso.classi[classe];
        const sessione = new Sessione();
        const numeri = new Risultato();
        const situazioni = new Risultato();
        const inizio = performance.now();
        const livelli: number[] = [];
        const salvati = [];
        for (const a of azioni) {
            const c = sessione.esegui(a);
            if (a.a === 'salva') {
                livelli.push(c.level);
                salvati.push(c);
                confrontaLivello(c, azioni, t, atteso, numeri);
            }
        }
        expect(livelli).toEqual(t.levels.map(l => l.level));
        // Controprova sull'ingresso reale, senza modificare il salvataggio della sessione.
        const primo = salvati[0];
        const alterato = { ...primo, hitPoints: { ...primo.hitPoints, max: primo.hitPoints.max + 1 } };
        const prova = new Risultato();
        confrontaLivello(alterato, azioni, t, atteso, prova);
        expect(prova.rossi.some(x => x.startsWith('L1/PF ('))).toBe(true);
        const fineLivelli = performance.now();
        for (const pg of salvati) confrontaTalenti(pg, azioni, t, atteso, numeri);
        const finali = sessione.personaggio.feats.flatMap(f => voceDi(f, atteso)?.slug ?? []);
        for (const slug of new Set([...finali, ...numeri.talenti])) {
            numeri.verifica('copie misurate/' + slug, finali.filter(x => x === slug).length, numeri.talenti.filter(x => x === slug).length);
            const voce = atteso.talenti.get(slug)!;
            const feat = getFeatById(voce.id)!;
            for (const featId of [feat.id, voce.id]) {
                expect(voceDi({ featId, level: voce.level, source: 'class' }, atteso)?.slug).toBe(slug);
            }
        }
        const fineTalenti = performance.now();
        confrontaSituazioni(sessione.personaggio, t, atteso, situazioni);
        const fine = performance.now();
        numeri.talenti.forEach(v => talenti.add(v));
        const ms = [fineLivelli - inizio, fineTalenti - fineLivelli, fine - fineTalenti].map(Math.round);
        process.stdout.write(`\n${pg.id} ms=${ms} T=${numeri.talenti.length} S=${situazioni.situazioni}\n`);
        for (const controllo of ['numeri', 'situazioni'] as const) {
            const r = controllo === 'numeri' ? numeri : situazioni;
            const prefisso = pg.id + '/';
            const scarti = r.rossi.map(x => prefisso + x);
            const pertinenti = eccezioni.filter(e => e.voce.startsWith(prefisso));
            const { nonDichiarati, superate } = confrontaEccezioni(pertinenti, controllo, classe, scarti);
            errori.push(...nonDichiarati, ...superate.map(e => 'superata ' + e.voce));
            const raggruppa = (lista: string[]) => [...new Set(lista.map(x => x.replace(/^L\d+\//, '')))];
            process.stdout.write(`${controllo} N=${r.confronti} R=${r.rossi.length} M=${r.mancanti.length}\n`);
            if (r.rossi.length) process.stdout.write('scarti ' + raggruppa(r.rossi).join(' | ') + '\n');
            if (r.mancanti.length) process.stdout.write('atteso mancante ' + raggruppa(r.mancanti).join(' | ') + '\n');
        }
    }
    for (const e of eccezioni.filter(e => e.controllo === 'numeri' || e.controllo === 'situazioni')) {
        if (!tutti.some(x => e.classe === x.classe && e.voce.startsWith(x.pg.id + '/'))) errori.push('eccezione senza copione ' + e.id);
    }
    process.stdout.write(`personaggi=${scelti.length} talenti distinti=${talenti.size} ${[...talenti].sort().join(' ')}\n`);
    expect(errori).toEqual([]);
});
