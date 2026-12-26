/**
 * Ammaliatore: a che livello arriva ogni incantesimo innato (Basic/Expert/Master Captivator Spellcasting) e quanti usi ha con
 * Captivating Intensity. Atteso scritto dalle descrizioni dei talenti: ranghi 1-9 ai livelli 4, 6, 8, 10, 12, 14, 16, 18, 20; «one
 * additional time per day, except for your two highest-ranked captivator spells».
 */
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFeatById, getSpellById, getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { innateRowKey, spendInnateUse } from './innateRows';
import { prepareStoredCharacter } from './prepareStoredCharacter';

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

const RANGHI = [1, 2, 3, 4, 5, 6, 7, 8, 9];
/** Il primo incantesimo occulto mentale o di illusione di ogni rango */
const incantesimi = RANGHI.map(rank => getSpells().find(s => s.rank === rank && s.traditions.includes('occult')
    && s.traits.some(t => t === 'mental' || t === 'illusion') && !s.traits.includes('cantrip') && !s.traits.includes('focus'))!.id);
const livelloDi = (rango: number) => 2 + 2 * rango;

type Chiave = 'slug' | '_id';
const talento = (slug: string, level: number, chiave: Chiave, choices?: string[]): CharacterFeat =>
    ({ featId: chiave === 'slug' ? slug : getFeatById(slug)!.rawId!, source: 'class', slotType: 'class', level, ...(choices ? { choices } : {}) });
const TALENTI = (chiave: Chiave, vuote: number[] = []) => {
    const scelte = (da: number) => [0, 1, 2].map(i => vuote.includes(da + i) ? '' : incantesimi[da + i - 1]);
    return {
        dedizione: talento('captivator-dedication', 2, chiave),
        base: talento('basic-captivator-spellcasting', 4, chiave, scelte(1)),
        intensita: talento('captivating-intensity', 8, chiave),
        esperto: talento('expert-captivator-spellcasting', 10, chiave, scelte(4)),
        maestro: talento('master-captivator-spellcasting', 16, chiave, scelte(7)),
    };
};
const pg = (level: number, feats: CharacterFeat[]) =>
    salva({ ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter')!, feats } as Character);
const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const a = (c: Character, level: number) => riaperto(salva({ ...c, level }));
const righe = (c: Character) => c.spellcasting?.innateSpells ?? [];
/** { rango: 'usi/massimo' } delle righe innate */
const usi = (c: Character) => Object.fromEntries(righe(c).map(r => [getSpellById(r.spellId)!.rank, `${r.uses}/${r.maxUses}`]));
const lancia = (c: Character, rango: number) => {
    const riga = righe(c).find(r => getSpellById(r.spellId)!.rank === rango)!;
    return salva({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: spendInnateUse(righe(c), innateRowKey(riga)) } });
};
const pieni = (massimi: Record<number, number>) => Object.fromEntries(Object.entries(massimi).map(([r, n]) => [r, `${n}/${n}`]));

describe.each(['slug', '_id'] as const)('Ammaliatore (%s)', chiave => {
    const senza = (() => { const { intensita: _via, ...resto } = TALENTI(chiave); return Object.values(resto); })();
    const tutti = Object.values(TALENTI(chiave));

    it('ogni incantesimo arriva al suo livello, non prima', () => {
        const pieno = pg(20, senza);
        for (let level = 1; level <= 20; level++) {
            expect(usi(a(pieno, level)), `${level}°`).toEqual(pieni(Object.fromEntries(RANGHI.filter(r => livelloDi(r) <= level).map(r => [r, 1]))));
        }
    });

    it('le risposte restano nel piano a ogni livello', () => {
        const scelte = (c: Character) => c.feats.filter(f => f.choices?.length).map(f => f.choices);
        const pieno = pg(20, senza);
        expect(scelte(a(pieno, 1))).toEqual(scelte(pieno));
        expect(usi(a(a(pieno, 1), 20))).toEqual(usi(pieno));
    });

    it.each([
        [8, { 1: 2, 2: 1, 3: 1 }],
        [10, { 1: 2, 2: 2, 3: 1, 4: 1 }],
        [16, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 1, 7: 1 }],
        [20, { 1: 2, 2: 2, 3: 2, 4: 2, 5: 2, 6: 2, 7: 2, 8: 1, 9: 1 }],
    ])('Captivating Intensity al %i°: un uso in più tranne ai due ranghi più alti', (level, massimi) => {
        expect(usi(pg(level, tutti))).toEqual(pieni(massimi));
        expect(usi(a(pg(20, tutti), level))).toEqual(pieni(massimi));
    });

    it('conta il rango aperto anche con la casella ancora vuota', () => {
        expect(usi(pg(10, Object.values(TALENTI(chiave, [4]))))).toEqual(pieni({ 1: 2, 2: 2, 3: 1 }));
        // Il 4° rango non è ancora aperto all'8°: i due più alti sono 2 e 3
        expect(usi(pg(8, Object.values(TALENTI(chiave, [2, 3]))))).toEqual(pieni({ 1: 2 }));
    });

    it('i trucchetti della Dedizione restano a volontà', () => {
        const trucchetto = getSpells().find(s => s.name === 'Daze')!.id;
        const c = pg(20, [{ ...TALENTI(chiave).dedizione, choices: ['deception-trained', trucchetto] }, ...tutti.slice(1)]);
        expect(righe(c).find(r => r.spellId === trucchetto)).toMatchObject({ uses: -1, maxUses: -1 });
    });

    it.each([1, 4])('uno speso al 20° resta speso scendendo al %i° e risalendo', basso => {
        const speso = lancia(lancia(pg(20, tutti), 9), 1);
        const atteso = { ...usi(pg(20, tutti)), 1: '1/2', 9: '0/1' };
        expect(usi(speso)).toEqual(atteso);
        expect(usi(a(a(speso, basso), 20))).toEqual(atteso);
        expect(usi(salva({ ...salva({ ...speso, level: basso }), level: 20 }))).toEqual(atteso);
    });
});

it('schede salvate prima: Expert e Master non avevano l\'uso in più, 1/1 era pieno e 0/1 speso', () => {
    const c = pg(20, Object.values(TALENTI('slug')));
    const vecchia = (uses: number) => riaperto({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: righe(c).map(r => {
        const { baseMaxUses: _dopo, ...riga } = r;
        return { ...riga, maxUses: 1, uses: getSpellById(r.spellId)!.rank === 4 ? uses : 1 };
    }) } });
    expect(usi(vecchia(1))[4]).toBe('2/2');
    expect(usi(vecchia(0))[4]).toBe('1/2');
});

/**
 * Sequenze casuali. L'atteso si calcola dalla scheda di carta: quali ranghi il livello apre, quanti usi ha ciascuno, quanti il giocatore
 * ne ha spesi dall'ultimo riposo (o da quando il talento è stato ripreso; la Dedizione tolta e ripresa non conta).
 */
type Nome = keyof ReturnType<typeof TALENTI>;
const FONTE = (rango: number): Nome => rango <= 3 ? 'base' : rango <= 6 ? 'esperto' : 'maestro';
const GESTI = ['livello', 'lancia', 'togli o prendi', 'riapri', 'riposa'] as const;
interface Gesto { fai: typeof GESTI[number]; quale: number; livello: number }

it('sequenze casuali di livelli, lanci, talenti tolti e ripresi, riaperture e riposi', async () => {
    const elenco = TALENTI('_id');
    const nomi: Nome[] = ['intensita', 'base', 'esperto', 'maestro', 'dedizione'];
    await provaSequenze(
        fc.record({ livello: fc.integer({ min: 1, max: 20 }), gesti: fc.array(fc.record<Gesto>({
            fai: fc.constantFrom(...GESTI), quale: fc.nat(8), livello: fc.oneof(fc.integer({ min: 1, max: 20 }), fc.constant(20)),
        }), { minLength: 1, maxLength: 12 }) }),
        { casi: 25, seme: 41 },
        async ({ livello, gesti }: { livello: number; gesti: Gesto[] }, diario: string[]) => {
            const presi = new Set<Nome>(nomi);
            const spesi = new Map<number, number>();
            const piano = () => (Object.keys(elenco) as Nome[]).filter(n => presi.has(n)).map(n => elenco[n]);
            let c = pg(livello, piano());
            // Senza la Dedizione gli altri restano nel piano e non danno niente: ciò che è speso resta speso
            const attivo = (n: Nome) => presi.has(n) && presi.has('dedizione') && elenco[n].level <= c.level;
            const aperti = () => RANGHI.filter(r => attivo(FONTE(r)) && livelloDi(r) <= c.level);
            const massimo = (r: number) => attivo('intensita') && !aperti().slice(-2).includes(r) ? 2 : 1;
            const controlla = () => {
                const atteso = Object.fromEntries(aperti().map(r => [r, `${Math.max(0, massimo(r) - (spesi.get(r) ?? 0))}/${massimo(r)}`]));
                if (JSON.stringify(usi(c)) !== JSON.stringify(atteso)) throw new Error(`${JSON.stringify(usi(c))} invece di ${JSON.stringify(atteso)}`);
            };
            diario.push(`Guerriero di ${livello}°`);
            controlla();
            for (const { fai, quale, livello: nuovo } of gesti) {
                if (fai === 'livello') { diario.push(`livello ${nuovo}`); c = salva({ ...c, level: nuovo }); }
                if (fai === 'riapri') { diario.push(fai); c = riaperto(c); }
                if (fai === 'lancia') {
                    const lanciabili = aperti().filter(r => (spesi.get(r) ?? 0) < massimo(r));
                    if (!lanciabili.length) continue;
                    const rango = lanciabili[quale % lanciabili.length];
                    diario.push(`lancia il ${rango}° rango`);
                    c = lancia(c, rango);
                    spesi.set(rango, (spesi.get(rango) ?? 0) + 1);
                }
                if (fai === 'togli o prendi') {
                    const nome = nomi[quale % nomi.length];
                    diario.push(`${presi.has(nome) ? 'toglie' : 'prende'} ${nome}`);
                    if (presi.has(nome)) {
                        presi.delete(nome);
                        for (const r of RANGHI) if (FONTE(r) === nome) spesi.delete(r);
                    } else presi.add(nome);
                    c = salva({ ...c, feats: piano() });
                }
                if (fai === 'riposa') {
                    diario.push(fai);
                    c = salva({ ...c, spellcasting: { ...c.spellcasting!, innateSpells: righe(c).map(({ spentBeyondMax: _via, ...r }) => ({ ...r, uses: r.maxUses })), dormantInnateSpells: undefined } });
                    spesi.clear();
                }
                controlla();
            }
        },
    );
});
