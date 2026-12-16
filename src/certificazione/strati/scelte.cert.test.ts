// @vitest-environment node
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { builtinEnvironments, type EnvironmentReturn } from 'vitest/environments';
import { _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY } from '../../utils/characterStorage';
import { caricaAtteso, caricaEccezioni, confrontaEccezioni, type Classe } from '../atteso.schema';
import { inventario } from '../banco/inventario';
import { pianifica } from '../banco/piano';
import { proprieta } from './proprieta';
import { getFeatById } from '../../data';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { costruisci, verificaPiano, stessaLista, valoriAperti, enLabels, type Costruito } from './scelte';

let dom: EnvironmentReturn;
beforeAll(async () => { dom = await builtinEnvironments['happy-dom'].setup(globalThis, {}); });
afterEach(() => {
    vi.restoreAllMocks();
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
});
afterAll(async () => {
    await dom.teardown(globalThis);
    vi.resetModules();
});

it('confronta anche le opzioni non prese e la loro molteplicità', () => {
    expect(stessaLista(['b', 'a'], ['a', 'b'])).toBe(true);
    expect(stessaLista(['a', 'a'], ['a', 'b'])).toBe(false);
    expect(stessaLista(['a'], ['a', 'b'])).toBe(false);
});

const parti = Number(process.env.CERT_PARTI ?? 1);
const parte = Number(process.env.CERT_PARTE ?? 0);
const piani = (['rogue', 'bard'] as const).map(classe => {
    const inv = inventario(classe === 'rogue' ? 'Rogue' : 'Bard');
    return { classe, inv, piano: pianifica(inv, 1) };
});
const tutti = piani.flatMap(d => d.piano.personaggi.map(pg => ({ ...d, pg })));
const atteso = caricaAtteso();
const registro = caricaEccezioni();

it('copre gli elenchi aperti e chiusi sul piano intero e assegna ogni eccezione a un personaggio', () => {
    expect(Number.isInteger(parti) && Number.isInteger(parte) && parte >= 0 && parte < parti).toBe(true);
    expect(piani.flatMap(({ piano }) => verificaPiano(piano))).toEqual([]);
    for (const e of registro.filter(e => ['scelte', 'proprieta'].includes(e.controllo))) {
        expect(tutti.filter(d => d.classe === e.classe && e.voce.startsWith(d.pg.id + ' ')), e.voce).toHaveLength(1);
    }
});

function verifica(classe: Classe, id: string, controllo: 'scelte' | 'proprieta', errori: string[]) {
    const voci = registro.filter(e => e.voce.startsWith(id + ' '));
    const rilievi = [...new Set(errori)].map(e => id + ' ' + e);
    expect.soft(confrontaEccezioni(voci, controllo, classe, rilievi), id).toEqual({ nonDichiarati: [], superate: [] });
}

const gruppo = tutti.filter((_, indice) => indice % parti === parte);
const costruiti = new Map<string, Costruito>();
function costruzione(d: typeof tutti[number]) {
    const { pg, inv, classe } = d;
    const esistente = costruiti.get(pg.id);
    if (esistente) return esistente;
    _resetCharacterStorageForTests();
    localStorage.removeItem(CHARACTERS_STORAGE_KEY);
    const inizio = performance.now();
    const c = costruisci(pg, inv, atteso, classe);
    console.warn(pg.id, c.caselle, 'caselle', Math.round(performance.now() - inizio), 'ms', c.errori);
    costruiti.set(pg.id, c);
    return c;
}

it('controlla righe e offerte, verifica ogni concessione e la risposta delle caselle pendenti', { timeout: 3600000 }, () => {
    const risposte = new Map<string, Set<string>>();
    for (const d of gruppo) {
        const { classe, pg } = d;
        const c = costruzione(d);
        expect(c.livelli).toHaveLength(20);
        verifica(classe, pg.id, 'scelte', c.errori);
        const finale = c.livelli[19];
        for (const x of pg.concessi) {
            expect.soft(finale.feats.some(f => f.grantedBy && f.level === x.livello && getFeatById(f.featId)?.name === x.talento), pg.id + ' ' + x.talento).toBe(true);
        }
        for (const b of getFeatPlanChoices(finale, enLabels)) {
            if (c.errori.some(e => e.startsWith('in sospeso ' + b.id + ' '))) {
                const valore = b.options[0].value;
                const risolto = b.select(finale, valore);
                expect(getFeatPlanChoices(risolto, enLabels).find(x => x.id === b.id)?.value).toBe(valore);
            }
        }
        for (const { chiave, valore } of valoriAperti(c.passi)) {
            const k = classe + ' ' + chiave;
            if (!risposte.has(k)) risposte.set(k, new Set());
            risposte.get(k)!.add(valore);
        }
    }
    for (const [k, valori] of risposte) {
        const esaurita = tutti.every(d => gruppo.includes(d) || !d.pg.scelte.some(s =>
            k === d.classe + ' ' + (s.fonte === 'Signature Spells' ? s.fonte : s.fonte + '|' + s.flag)));
        if (esaurita) expect.soft(valori.size, k).toBeGreaterThanOrEqual(2);
    }
});

it('verifica la rimozione di ogni voce, le copie e il ripristino dei derivati', { timeout: 7200000 }, async () => {
    for (const d of gruppo) {
        const c = costruzione(d);
        const p = await proprieta(c);
        console.warn(d.pg.id, JSON.stringify(p));
        expect.soft(p.tolti, d.pg.id).toBe(c.livelli[19].feats.length);
        expect.soft(p.nCopie, d.pg.id).toBe(c.livelli[19].feats.filter(x => x.grantedBy).length);
        verifica(d.classe, d.pg.id, 'proprieta', p.errori);
    }
});
