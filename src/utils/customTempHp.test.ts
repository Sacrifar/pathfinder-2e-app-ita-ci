/**
 * PF temporanei dei talenti del Pacchetto personale. Player Core p. 410: vengono da una sola fonte per volta, non si sommano. Conta la
 * fonte più alta, e ognuna ha la propria spesa: lo speso resta speso, il nuovo arriva pieno, tornando su o giù si ritrova la situazione
 * di prima, vale l'ultimo gesto, il riposo cancella i ricordi, un talento tolto e ripreso è nuovo.
 */
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import type { CustomEffect, CustomFeat, CustomValue } from '../types/customPack';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { startRaging, stopRaging } from './barbarianRage';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { applyHPDelta } from './hpAdjust';
import { applyLongRestToHitPoints } from './longRest';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { grantTimedTempHp } from './tempHpFromEffect';

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); resetCustomPackCache(); });
afterEach(() => { vi.restoreAllMocks(); resetCustomPackCache(); });

/** Il talento `nome`: quanti PF temporanei dà, e da quale livello */
type Fonte = { nome: string; livello: number; pf: Array<[da: number, quanti: CustomValue]> };
const effetti = (f: Fonte): CustomEffect[] => f.pf.map(([minLevel, value]) => ({ kind: 'temp-hp', value, ...(minLevel > 1 ? { minLevel } : {}) }));
const pacchetto = (...fonti: Fonte[]) => setCustomPack({ ...emptyCustomPack(), feats: fonti.map((f): CustomFeat => ({
    id: `custom:${f.nome}`, name: f.nome, description: '', traits: ['general'], effects: effetti(f), actionType: 'passive', level: 1, timesTakable: 1, requirements: [],
})) });
const voce = (f: Fonte): CharacterFeat => ({ featId: `custom:${f.nome}`, level: f.livello, source: 'general', slotType: 'general' });

const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const crea = (level: number, fonti: Fonte[], classe = 'Fighter') => {
    const base = riaperto({ ...createEmptyCharacter(), classId: getClassIdByName(classe)!, level } as Character);
    return salva({ ...base, feats: [...base.feats, ...fonti.map(voce)] });
};
const pf = (c: Character) => c.hitPoints.temporary;
const a = (c: Character, level: number) => salva({ ...c, level });
/** Scritti a mano nella finestra dei PF */
const scrivi = (c: Character, temporary: number) => salva({ ...c, hitPoints: { ...c.hitPoints, temporary } });
const danno = (c: Character, quanto: number) => salva({ ...c, hitPoints: { ...c.hitPoints, ...applyHPDelta(c.hitPoints, -quanto) } });
const senza = (c: Character, f: Fonte) => salva({ ...c, feats: c.feats.filter(x => x.featId !== `custom:${f.nome}`) });
const con = (c: Character, f: Fonte) => salva({ ...c, feats: [...c.feats, voce(f)] });
const riposa = (c: Character) => salva({ ...c, hitPoints: applyLongRestToHitPoints(c.hitPoints, c.abilityScores.con, c.level) });

const CRESCE: Fonte = { nome: 'cresce', livello: 1, pf: [[1, 5], [9, 10]] };
const CINQUE: Fonte = { nome: 'cinque', livello: 5, pf: [[1, 5]] };
const A: Fonte = { nome: 'dieci', livello: 10, pf: [[1, 10]] };
const B: Fonte = { nome: 'sei', livello: 14, pf: [[1, 6]] };

/** Ogni passaggio di livello, con e senza chiudere e riaprire la scheda */
const STRADE = [['', a], [', riaprendo', (c: Character, level: number) => riaperto(a(c, level))]] as const;

describe.each(STRADE)('PF temporanei del Pacchetto personale%s', (_, sposta) => {
    beforeEach(() => pacchetto(CRESCE, CINQUE, A, B));

    it('5 dal 1°, 10 dal 9°: i 5 nuovi arrivano pieni e i 3 spesi restano spesi', () => {
        const c = scrivi(crea(8, [CRESCE]), 2);
        const su = sposta(c, 9);
        expect(pf(su)).toBe(7);
        expect(pf(sposta(su, 8))).toBe(2);
        expect(pf(sposta(sposta(su, 8), 9))).toBe(7);
    });

    it.each([3, 7, 0, 10])('al 9° ne restano %i su 10: giù all\'8° o al 1° e di nuovo su, uguale', restano => {
        const c = scrivi(crea(9, [CRESCE]), restano);
        for (const giu of [8, 1]) {
            expect(pf(sposta(c, giu))).toBe(Math.min(5, restano));
            expect(pf(sposta(sposta(c, giu), 9))).toBe(restano);
        }
    });

    it('talento preso al 5° e tutto speso: al 4° niente, risalendo ancora 0', () => {
        const c = scrivi(crea(5, [CINQUE]), 0);
        for (const giu of [4, 1]) {
            expect(pf(sposta(c, giu))).toBe(0);
            expect(pf(sposta(sposta(c, giu), 5))).toBe(0);
        }
        const meta = scrivi(crea(5, [CINQUE]), 2);
        expect(pf(sposta(meta, 4))).toBe(0);
        expect(pf(sposta(sposta(meta, 4), 5))).toBe(2);
    });

    it('20 presi altrove non vengono dal talento da 5: restano senza di lui, sotto il suo livello e risalendo', () => {
        const c = scrivi(crea(5, [CINQUE]), 20);
        expect(pf(c)).toBe(20);
        expect(pf(senza(c, CINQUE))).toBe(20);
        const giu = sposta(c, 4);
        expect(pf(giu)).toBe(20);
        expect(pf(sposta(giu, 5))).toBe(20);
        // Quel che ne resta dopo i danni è ancora loro, anche sotto i 5 del talento
        const colpito = danno(c, 17);
        expect(pf(colpito)).toBe(3);
        expect(pf(sposta(colpito, 4))).toBe(3);
        expect(pf(sposta(sposta(colpito, 4), 5))).toBe(3);
        expect(pf(senza(colpito, CINQUE))).toBe(3);
    });

    it('10 e 6 insieme fanno 10; tolta la fonte che ha speso, l\'altra è piena', () => {
        const c = crea(14, [A, B]);
        expect(pf(c)).toBe(10);
        const colpito = danno(c, 8);
        expect(pf(colpito)).toBe(2);
        expect(pf(senza(colpito, A))).toBe(6);
        // Sotto il 14° resta solo A, con la sua spesa
        expect(pf(sposta(colpito, 13))).toBe(2);
        expect(pf(sposta(sposta(colpito, 13), 14))).toBe(2);
        expect(pf(sposta(sposta(colpito, 9), 14))).toBe(2);
    });

    it('A al 10° con 2 su 10, tolta: B arriva al 14° con 6', () => {
        const c = senza(scrivi(crea(10, [A, B]), 2), A);
        expect(pf(c)).toBe(0);
        expect(pf(sposta(c, 14))).toBe(6);
    });

    it('vale l\'ultimo gesto: 3 su 10 al 9°, all\'8° riscritti a mano 5 su 5, al 9° sono 10', () => {
        const giu = sposta(scrivi(crea(9, [CRESCE]), 3), 8);
        expect(pf(sposta(scrivi(giu, 5), 9))).toBe(10);
        expect(pf(sposta(danno(giu, 1), 9))).toBe(7);
    });

    it('tolto e ripreso è nuovo', () => {
        const c = scrivi(crea(9, [CRESCE]), 3);
        expect(pf(senza(c, CRESCE))).toBe(0);
        expect(pf(con(sposta(senza(c, CRESCE), 9), CRESCE))).toBe(10);
        expect(pf(sposta(con(senza(sposta(c, 1), CRESCE), CRESCE), 9))).toBe(10);
    });

    it('il riposo cancella i ricordi, non i PF temporanei rimasti', () => {
        const c = scrivi(crea(9, [CRESCE]), 3);
        expect(pf(riposa(c))).toBe(3);
        expect(pf(sposta(sposta(riposa(c), 8), 9))).toBe(3);
        expect(pf(sposta(riposa(sposta(c, 8)), 9))).toBe(8);
        const nascosto = sposta(scrivi(crea(5, [CINQUE]), 0), 4);
        expect(pf(sposta(riposa(nascosto), 5))).toBe(5);
        expect(pf(riposa(scrivi(crea(5, [CINQUE]), 20)))).toBe(20);
    });
});

describe('PF temporanei del Pacchetto personale: pacchetto, schede vecchie, Furia ed effetti', () => {
    it('modificando il pacchetto a scheda aperta la spesa segue la fonte', () => {
        pacchetto(CINQUE, B);
        const c = scrivi(crea(14, [CINQUE, B]), 1);
        expect(c.hitPoints.customTempHpGrant).toBe(6);
        // B passa da 6 a 9: 5 spesi, ne restano 4
        pacchetto(CINQUE, { ...B, pf: [[1, 9]] });
        const alzato = salva(c);
        expect(pf(alzato)).toBe(4);
        pacchetto(CINQUE, B);
        expect(pf(salva(alzato))).toBe(1);
        // B scende sotto l'altro: conta CINQUE, che nessuno ha speso
        pacchetto(CINQUE, { ...B, pf: [[1, 2]] });
        expect(pf(salva(c))).toBe(5);
        pacchetto(CINQUE, B);
        expect(pf(salva(salva(c)))).toBe(1);
        // Un effetto tolto dal pacchetto porta via la sua spesa
        pacchetto(CINQUE, { ...B, pf: [] });
        const via = salva(c);
        expect(pf(via)).toBe(5);
        pacchetto(CINQUE, B);
        expect(pf(salva(via))).toBe(6);
    });

    it('un valore che segue il livello', () => {
        const livello: Fonte = { nome: 'livello', livello: 1, pf: [[1, 'level']] };
        pacchetto(livello);
        const c = scrivi(crea(10, [livello]), 4);
        expect(pf(a(c, 12))).toBe(6);
        expect(pf(a(c, 3))).toBe(3);
        expect(pf(a(a(a(c, 12), 3), 10))).toBe(4);
    });

    it('una scheda salvata prima del campo si apre com\'era, e da lì vale la regola', () => {
        pacchetto(CRESCE);
        const vecchia = (temporary: number) => {
            const c = crea(9, [CRESCE]);
            const { customTempHp: _nuovo, ...hitPoints } = c.hitPoints;
            return riaperto({ ...c, hitPoints: { ...hitPoints, temporary, customTempHpGrant: 10 } });
        };
        for (const restano of [0, 3, 10, 20]) {
            expect(pf(vecchia(restano))).toBe(restano);
            expect(pf(a(a(vecchia(restano), 8), 9))).toBe(restano);
        }
        expect(pf(a(vecchia(20), 8))).toBe(20);
    });

    it('voci rovinate in un file: la scheda si apre e il ricordo sbagliato si scarta', () => {
        pacchetto(CRESCE);
        const c = crea(9, [CRESCE]), buono = c.hitPoints.customTempHp!, id = buono.source!;
        for (const customTempHp of ['x', 3, null, [], { shown: 'x' }, { shown: 10, source: 4, spent: [null, { id: 'custom:cresce', max: 10, current: 40 }] },
            { ...buono, shown: -1 }, { ...buono, other: -4 }, { ...buono, spent: [{ id, max: 10, current: -2 }] }]) {
            const aperta = riaperto({ ...c, hitPoints: { ...c.hitPoints, customTempHp } } as unknown as Character);
            expect(pf(aperta), JSON.stringify(customTempHp)).toBe(10);
        }
    });

    it('una formula del pacchetto può dare un numero con la virgola: riaprendo, la spesa resta', () => {
        const mezzi: Fonte = { nome: 'mezzi', livello: 1, pf: [[1, 2.5], [9, 7.5]] };
        pacchetto(mezzi);
        const c = scrivi(crea(9, [mezzi]), 5.5);
        const giu = riaperto(a(c, 8));
        expect([pf(riaperto(c)), pf(giu), pf(riaperto(a(giu, 9)))]).toEqual([5.5, 2.5, 5.5]);
    });

    it('chi non ha PF temporanei dal pacchetto non porta campi nuovi', () => {
        const c = scrivi(crea(9, []), 7);
        expect(c.hitPoints).not.toHaveProperty('customTempHp');
        pacchetto(CINQUE);
        const tolto = senza(crea(9, [CINQUE]), CINQUE);
        expect(tolto.hitPoints).not.toHaveProperty('customTempHp');
        expect(pf(a(c, 1))).toBe(7);
    });

    it('la strada fatta non lascia tracce', () => {
        pacchetto(CRESCE, CINQUE, A, B);
        const c = scrivi(crea(14, [CRESCE, CINQUE, A, B]), 4);
        const diretto = a(c, 3).hitPoints;
        for (const strada of [[13, 3], [9, 3], [1, 20, 3], [10, 5, 14, 2, 3]]) expect(strada.reduce(a, c).hitPoints).toEqual(diretto);
        expect(a(a(c, 3), 14)).toEqual(expect.objectContaining({ hitPoints: c.hitPoints }));
    });

    it('la Furia tiene i suoi e se li porta via, il talento non li perde due volte', () => {
        pacchetto(CINQUE);
        const barbaro = crea(9, [CINQUE], 'Barbarian');
        const infuriato = salva(startRaging(barbaro));
        const furia = infuriato.activeRage!.tempHpLeft!;
        expect(furia).toBeGreaterThan(5);
        expect(pf(infuriato)).toBe(furia);
        expect(pf(senza(infuriato, CINQUE))).toBe(furia);
        expect(pf(salva(stopRaging(infuriato)))).toBe(0);
        // Con meno PF di quelli della Furia, la riserva della Furia resta sua anche se sta sotto i PF del talento
        const alto: Fonte = { nome: 'alto', livello: 1, pf: [[1, 40]] };
        pacchetto(alto);
        const speso = salva(startRaging(scrivi(crea(9, [alto], 'Barbarian'), 1)));
        expect(pf(speso)).toBe(speso.activeRage!.tempHpLeft);
        expect(pf(senza(speso, alto))).toBe(speso.activeRage!.tempHpLeft);
        expect(pf(salva(stopRaging(speso)))).toBe(0);
    });

    it('i PF temporanei a tempo di un\'altra capacità restano suoi', () => {
        pacchetto(A);
        const c = salva(grantTimedTempHp(scrivi(crea(10, [A]), 2), 8, 'prova', 'encounter', 10));
        expect(pf(c)).toBe(8);
        expect(c.tempHpFromEffect?.left).toBe(8);
        expect(pf(senza(c, A))).toBe(8);
        expect(pf(a(c, 9))).toBe(8);
        expect(pf(a(a(c, 9), 10))).toBe(8);
    });
});

// ---------------------------------------------------------------------------
// Sequenze casuali contro la regola, scritta qui in altro modo: un registro di gesti riletto da capo a ogni passo
// ---------------------------------------------------------------------------

const FONTI: Fonte[] = [
    { nome: 'uno', livello: 1, pf: [[1, 5], [9, 10]] },
    { nome: 'due', livello: 4, pf: [[1, 7], [14, 8]] },
    { nome: 'tre', livello: 12, pf: [[1, 'level']] },
    { nome: 'quattro', livello: 6, pf: [[8, 9]] },
];
type Gesto = { fai: 'livello' | 'danno' | 'scrivi' | 'togli o prendi' | 'riapri' | 'riposa'; n: number; quale: number };

async function esegui({ livello, prese, gesti }: { livello: number; prese: boolean[]; gesti: Gesto[] }, diario: string[]) {
    pacchetto(...FONTI);
    const mie = new Set(FONTI.filter((_, i) => prese[i]));
    let c = crea(livello, [...mie]);
    diario.push(`al ${livello}° con ${[...mie].map(f => f.nome).join(', ') || 'nessuno'}`);

    /** Quanti ne mancano a ogni fonte, e su quanti, dall'ultimo gesto che l'ha toccata */
    const mancano = new Map<Fonte, { quanti: number; su: number }>();
    /** Quelli presi altrove */
    let altrui = 0;
    const da = (f: Fonte) => f.livello > c.level ? 0
        : Math.max(0, ...f.pf.filter(([l]) => l <= c.level).map(([, v]) => v === 'level' ? c.level : v as number));
    const suoi = (f: Fonte) => {
        const m = mancano.get(f), max = da(f);
        if (!m) return max;
        // Un massimo più alto porta PF nuovi, uno più basso taglia i rimasti
        return max > m.su ? max - m.quanti : Math.min(max, m.su - m.quanti);
    };
    const prima = () => [...mie].filter(f => da(f) > 0).sort((x, y) => da(y) - da(x) || suoi(x) - suoi(y))[0] as Fonte | undefined;
    const visti = () => { const f = prima(); return Math.max(altrui, f ? suoi(f) : 0); };
    const cambia = (nuovi: number) => {
        const f = prima(), erano = visti();
        if (nuovi === erano) return;
        const nonSuoi = !f || nuovi > da(f) || (altrui > suoi(f) && nuovi < erano);
        altrui = nonSuoi ? nuovi : 0;
        if (f) mancano.set(f, { quanti: nonSuoi ? da(f) : da(f) - nuovi, su: da(f) });
    };
    const controlla = () => {
        if (pf(c) !== visti()) throw new Error(`al ${c.level}°: ${pf(c)} PF temporanei invece di ${visti()}`);
        if (JSON.stringify(salva(c).hitPoints) !== JSON.stringify(c.hitPoints)) throw new Error('Un secondo salvataggio cambia i PF');
    };

    controlla();
    for (const { fai, n, quale } of gesti) {
        if (fai === 'livello') {
            diario.push(`livello ${n}`);
            c = a(c, n);
        } else if (fai === 'danno') {
            diario.push(`danno ${n}`);
            const restano = Math.max(0, visti() - n);
            c = danno(c, n);
            cambia(restano);
        } else if (fai === 'scrivi') {
            diario.push(`scrivi ${n}`);
            c = scrivi(c, n);
            cambia(n);
        } else if (fai === 'togli o prendi') {
            const f = FONTI[quale];
            diario.push(`${mie.has(f) ? 'togli' : 'prendi'} ${f.nome}`);
            c = mie.has(f) ? senza(c, f) : con(c, f);
            if (mie.delete(f)) mancano.delete(f); else mie.add(f);
        } else if (fai === 'riapri') {
            diario.push(fai);
            c = riaperto(c);
        } else {
            diario.push(fai);
            const f = prima(), restano = f && suoi(f);
            if (f && altrui <= restano!) altrui = 0;
            c = riposa(c);
            mancano.clear();
            if (f && restano! < da(f)) mancano.set(f, { quanti: da(f) - restano!, su: da(f) });
        }
        controlla();
    }
}

describe('Sequenze casuali sui PF temporanei del Pacchetto personale', () => {
    it('seguono solo i gesti del giocatore', async () => {
        const g = (fai: Gesto['fai'], n = 1, quale = 0): Gesto => ({ fai, n, quale });
        await provaSequenze(fc.record({
            livello: fc.constantFrom(1, 5, 9, 14, 20),
            prese: fc.array(fc.boolean(), { minLength: 4, maxLength: 4 }),
            gesti: fc.array(fc.record({
                fai: fc.constantFrom<Gesto['fai']>('livello', 'livello', 'livello', 'danno', 'danno', 'scrivi', 'togli o prendi', 'riapri', 'riposa'),
                n: fc.integer({ min: 1, max: 20 }),
                quale: fc.nat({ max: 3 }),
            }), { minLength: 1, maxLength: 12, size: 'max' }),
        }), {
            casi: 60, seme: 20261225,
            sempre: [
                { livello: 9, prese: [true, false, false, false], gesti: [g('danno', 7), g('livello', 8), g('livello', 9), g('riapri')] },
                { livello: 14, prese: [true, true, false, false], gesti: [g('danno', 8), g('togli o prendi', 1, 0), g('togli o prendi', 1, 0)] },
                { livello: 5, prese: [true, false, false, false], gesti: [g('scrivi', 20), g('danno', 17), g('livello', 9), g('livello', 5)] },
            ],
        }, esegui);
    }, 120_000);
});
