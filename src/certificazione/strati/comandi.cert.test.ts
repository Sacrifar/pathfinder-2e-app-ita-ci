// @vitest-environment happy-dom
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadSummonTexts } from '../../utils/summonTexts';
import { getActions } from '../../data';
import { actionNameTranslations } from '../../data/translations';
import { localizeTrait } from '../../utils/traitLabel';
import { costruisci, esiti, Verifica } from './scheda';
import { ambiente, monta, valori, visita, visitaPannelli } from './comandi';

vi.mock('../../utils/pwaUpdates', () => ({ pwaUpdates: {
    getSnapshot: () => false, subscribe: () => () => undefined, start() {}, reload: () => Promise.resolve(),
} }));
vi.mock('@3d-dice/dice-box', () => ({ default: class {
    init() { return Promise.reject(new Error('L9 senza 3D')); }
    clear() {}
    roll() {}
} }));

function verificaTratti(v: Verifica) {
    const attesi: string[] = [];
    for (const [nomeEn, nomeIt, azioni] of [
        ['Deception', 'Inganno', ['Create a Diversion', 'Feint', 'Lie']],
        ['Diplomacy', 'Diplomazia', ['Make an Impression', 'Request']],
        ['Intimidation', 'Intimidire', ['Coerce', 'Demoralize']],
        ['Nature', 'Natura', ['Command an Animal']],
    ] as const) {
        for (const nome of azioni) {
            const azione = getActions().find(a => a.name === nome)!;
            const voce = v.lingua === 'it' ? nomeIt + ' ' + actionNameTranslations[nome] : nomeEn + ' ' + nome;
            for (const tratto of azione.traits) {
                if (!['auditory', 'emotion', 'fear', 'linguistic', 'mental'].includes(tratto)) continue;
                expect(localizeTrait(tratto, 'it')).not.toBe(tratto);
                attesi.push(voce + ' grezzo traits.' + tratto);
            }
        }
    }
    expect(attesi).toHaveLength(20);
    expect([...v.errori].filter(e => e.includes(' grezzo traits.')).sort()).toEqual(attesi.sort());
}

const prima = valori();
describe('L9 sulla scheda vera', () => {
    let ripristina: () => void;
    beforeAll(async () => {
        ripristina = ambiente();
        await loadSummonTexts();
    });
    afterAll(() => {
        ripristina();
        vi.unstubAllGlobals();
        vi.doUnmock('../../utils/pwaUpdates');
        vi.doUnmock('@3d-dice/dice-box');
        vi.resetModules();
    });

    it('usa i dadi finti durante il montaggio', async () => {
        expect(String((await import('@3d-dice/dice-box')).default)).toContain('L9 senza 3D');
    });

    async function esegui(esamina: typeof visita) {
        vi.stubGlobal('fetch', () => Promise.reject(new Error('rete assente')));
        const risultati = [];
        for (const caso of costruisci()) {
            const inizio = performance.now();
            const voci = [];
            const visitati = new Set<string>();
            for (const { pg } of caso.livelli) {
                for (const lingua of ['it', 'en'] as const) {
                    for (const larghezza of [1440, 375]) {
                        const v = new Verifica(lingua);
                        await monta(pg, lingua, larghezza, () => esamina(pg, v, larghezza, visitati));
                        if (esamina === visitaPannelli && pg.level === 1) verificaTratti(v);
                        voci.push({ livello: pg.level, v, larghezza });
                    }
                }
                const problemi = voci.slice(-4).flatMap(r => [...r.v.errori]);
                process.stdout.write(JSON.stringify([pg.name, pg.level, Math.round(performance.now() - inizio), [...new Set(problemi)]]) + '\n');
            }
            expect(voci).toHaveLength(80);
            risultati.push(esiti(esamina === visita ? 'comandi' : 'pannelli', caso, voci, inizio));
        }
        expect(risultati.flat()).toEqual([]);
    }

    it('apre e richiude i comandi in due ordini e verifica la vista contro il piano', async () => {
        await esegui(visita);
    }, 21_600_000);

    it('controlla tiri, progetti, compagni, repertorio e i tratti visibili delle otto azioni di abilità', async () => {
        await esegui(visitaPannelli);
    }, 21_600_000);
});

it('ripristina i valori effettivi dei globali, il DOM e i moduli dopo afterAll', async () => {
    valori().forEach((valore, i) => expect(valore, String(i)).toBe(prima[i]));
    expect(String((await import('@3d-dice/dice-box')).default)).not.toContain('L9 senza 3D');
});
