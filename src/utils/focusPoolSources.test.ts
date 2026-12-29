/**
 * Riserva di focalizzazione: la spesa resta finché c'è la fonte che l'ha causata, e non passa a una fonte che arriva dopo. Lo speso resta
 * speso, i punti nuovi arrivano pieni (Player Core p. 298: un punto per ogni incantesimo di focalizzazione, al massimo 3).
 */
import { isDeepStrictEqual } from 'node:util';
import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, migrateCharacter, type Character, type CharacterFeat } from '../types/character';
import { provaSequenze } from './__fixtures__/sequenzeCasuali';
import { prepareCharacterUpdate as salva } from './characterUpdate';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { withFocusPoints } from './focusRecovery';
import { withGrantParent } from './grantOwnership';
import { createCustomEquippedItem, emptyCustomItemForm } from './customItems';

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); resetCustomPackCache(); });
afterEach(() => { vi.restoreAllMocks(); resetCustomPackCache(); });

const riaperto = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const punti = (c: Character) => `${c.spellcasting?.focusPool?.current ?? 0}/${c.spellcasting?.focusPool?.max ?? 0}`;
const scrivi = (c: Character, current: number) => salva({ ...c, spellcasting: { ...c.spellcasting!, focusPool: { ...c.spellcasting!.focusPool!, current } } });
/** Come Rifocalizzarsi e gli altri comandi che ridanno punti */
const recupera = (c: Character, current: number) => salva({ ...c, spellcasting: withFocusPoints(c.spellcasting!, current) });
const riposa = (c: Character) => c.spellcasting?.focusPool ? recupera(c, c.spellcasting.focusPool.max) : c;

type Id = 'slug' | '_id';
const voce = (nome: string, level: number, id: Id, choiceMap?: Record<string, string>): CharacterFeat => {
    const f = getFeats().find(x => x.name === nome)!;
    return { featId: id === '_id' ? f.rawId! : f.id, level, source: 'class', slotType: 'class', ...(choiceMap ? { choiceMap, choices: Object.values(choiceMap) } : {}) };
};
const dono = (level: number, dominio: string, id: Id) => voce("Listener's Boon", level, id, { listenersBoonDomain: dominio });

describe('fonti di focalizzazione che si spostano', () => {
    it('oggetto personale tolto e rimesso anche dopo una riapertura', () => {
        const ring = { ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Gem', effects: [{ kind: 'focus-point', value: 1 }] }), worn: true };
        const c = salva({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, equipment: [ring] });
        expect(punti(c)).toBe('1/1');
        const spent = scrivi(c, 0);
        for (const equipment of [[{ ...ring, worn: false }], []]) {
            const off = riaperto(salva({ ...spent, equipment }));
            expect(punti(off)).toBe('0/0');
            const back = (sheet: Character) => punti(salva({ ...sheet, equipment: [ring] }));
            expect(back(off)).toBe('0/1');
            expect(punti(salva({ ...off, equipment: [{ ...ring, id: 'another-ring' }] }))).toBe('1/1');
            expect(back(riposa(off))).toBe('1/1');
        }
    });

    it.each([false, true])('il punto segue il dono ripetibile quando cambia genitore (solo choiceMap: %s)', onlyMap => {
        for (const id of ['slug', '_id'] as const) {
            const child: CharacterFeat = { ...dono(10, 'fire', id), source: 'bonus', grantedBy: 'parent-a' };
            if (onlyMap) delete child.choices;
            const dedication = voce('Campfire Chronicler Dedication', 2, id);
            const c = salva({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 14, feats: [dedication, child] });
            expect(punti(c)).toBe('1/1');
            const moved = withGrantParent(child, { grantedBy: 'parent-b', slotType: 'class', level: 14 });
            const spent = scrivi(c, 0);
            expect(punti(spent)).toBe('0/1');
            const after = salva({ ...spent, feats: [dedication, moved] });
            expect(punti(after)).toBe('0/1');
            expect(punti(riaperto(after))).toBe('0/1');
        }
    });
});

/** Un incantatore come seconda classe: il blocco della magia si divide e si ricompone a ogni ricalcolo. Il Chierico guerriero non dà punti suoi */
const CHIERICO = { secondaryClassId: getClassIdByName('Cleric')!, secondaryClassSpecializationId: 'doctrine_warpriest',
    variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } };
describe.each([['slug', '', {}], ['_id', '', {}], ['slug', ' e Chierico (Doppia Classe)', CHIERICO]] as const)('Guerriero con due Listener\'s Boon, salvati con lo %s%s', (id, _classe, seconda) => {
    const crea = (level: number, ...doni: CharacterFeat[]) => salva({
        ...createEmptyCharacter(), ...seconda, classId: getClassIdByName('Fighter')!, level, feats: [voce('Campfire Chronicler Dedication', 2, id), ...doni],
    } as Character);
    const togli = (c: Character, level: number) => salva({ ...c, feats: c.feats.filter(f => f.level !== level) });

    describe.each([['', (c: Character) => c], [', riaprendo', riaperto]] as const)('%s', (_, dopo) => {
        const a = (c: Character, level: number) => dopo(salva({ ...dopo(c), level }));
        // Lo stesso dominio, o due diversi: conta la voce, non l'incantesimo
        it.each(['travel', 'fire'])('speso il punto di A e tolta A, B arriva pieno al 14° (%s)', dominio => {
            const speso = scrivi(crea(10, dono(10, 'fire', id), dono(14, dominio, id)), 0);
            expect(punti(speso)).toBe('0/1');
            const senza = togli(dopo(speso), 10);
            expect(punti(senza)).toBe('0/0');
            expect(punti(a(senza, 14))).toBe('1/1');
            // Tolta mentre è nascosta
            const nascosta = togli(a(speso, 8), 10);
            expect(punti(a(nascosta, 14))).toBe('1/1');
            expect(punti(a(a(nascosta, 12), 14))).toBe('1/1');
        });

        it('A tolta e ripresa è nuova', () => {
            const speso = scrivi(crea(10, dono(10, 'fire', id), dono(14, 'travel', id)), 0);
            const senza = togli(dopo(speso), 10);
            expect(punti(dopo(salva({ ...senza, feats: speso.feats })))).toBe('1/1');
        });

        it('senza togliere niente, o tolta senza averla spesa, come prima', () => {
            const c = crea(10, dono(10, 'fire', id), dono(14, 'travel', id));
            const speso = scrivi(c, 0);
            expect(punti(a(speso, 14))).toBe('1/2');
            expect(punti(a(speso, 8))).toBe('0/0');
            expect(punti(a(a(speso, 8), 10))).toBe('0/1');
            expect(punti(a(a(speso, 14), 10))).toBe('0/1');
            expect(punti(a(togli(c, 10), 14))).toBe('1/1');
        });

        it('con la riserva aperta togliere e riprendere lascia lo speso, anche spendendo o ricaricando nel frattempo', () => {
            const speso = scrivi(crea(14, dono(10, 'fire', id), dono(14, 'travel', id)), 0);
            const senza = togli(dopo(speso), 10);
            expect(punti(senza)).toBe('0/1');
            expect(punti(dopo(salva({ ...senza, feats: speso.feats })))).toBe('0/2');
            const ricaricato = scrivi(senza, 1);
            expect(punti(dopo(salva({ ...ricaricato, feats: speso.feats })))).toBe('2/2');
            const rispeso = scrivi(ricaricato, 0);
            expect(punti(dopo(salva({ ...rispeso, feats: speso.feats })))).toBe('1/2');
        });

        it('una fonte cambiata con un\'altra in un solo passo: il punto è della nuova', () => {
            const speso = scrivi(crea(14, dono(10, 'fire', id)), 0);
            const cambiato = dopo(salva({ ...dopo(speso), feats: [speso.feats[0], dono(14, 'travel', id)] }));
            expect(punti(cambiato)).toBe('1/1');
            expect(punti(scrivi(cambiato, 0))).toBe('0/1');
            expect(punti(a(a(scrivi(cambiato, 0), 1), 14))).toBe('0/1');
        });

        it('senza la Dedizione i doni non danno punti; ripresa, lo speso resta speso e un riposo nel frattempo lo ridà', () => {
            const c = crea(14, dono(10, 'fire', id), dono(14, 'travel', id)), speso = scrivi(c, 1);
            const priva = togli(dopo(speso), 2), ripresa = (x: Character) => dopo(salva({ ...x, feats: [c.feats[0], ...x.feats] }));
            expect(punti(priva)).toBe('0/0');
            expect(punti(ripresa(priva))).toBe('1/2');
            expect(punti(ripresa(a(a(priva, 1), 14)))).toBe('1/2');
            expect(punti(ripresa(riposa(priva)))).toBe('2/2');
            // Spesi tutti e due, e tolto un dono intanto che la Dedizione manca: resta la spesa dell'altro
            expect(punti(ripresa(togli(togli(scrivi(c, 0), 2), 10)))).toBe('0/1');
        });

        it('il riposo riempie anche ciò che è nascosto', () => {
            const speso = scrivi(crea(10, dono(10, 'fire', id), dono(14, 'travel', id)), 0);
            expect(punti(a(dopo(riposa(a(speso, 8))), 10))).toBe('1/1');
            expect(punti(a(dopo(riposa(speso)), 14))).toBe('2/2');
        });
    });

    it('una scheda salvata prima dell\'elenco delle fonti si apre com\'era', () => {
        const { focusSpentSources: _nuovo, ...spellcasting } = scrivi(crea(10, dono(10, 'fire', id), dono(14, 'travel', id)), 0).spellcasting!;
        const vecchia = riaperto({ ...crea(10, dono(10, 'fire', id), dono(14, 'travel', id)), spellcasting });
        expect(punti(vecchia)).toBe('0/1');
        expect(punti(salva({ ...vecchia, level: 14 }))).toBe('1/2');
        expect(punti(salva({ ...togli(vecchia, 10), level: 14 }))).toBe('1/1');
        // Chiusa con la riserva nascosta: le fonti non si sanno, la spesa resta
        const nascosta = riaperto({ ...vecchia, level: 8, spellcasting: { ...spellcasting, focusPool: { current: 0, max: 0, dormantCurrent: 0, dormantMax: 1 } } });
        expect(punti(salva({ ...nascosta, level: 10 }))).toBe('0/1');
    });

    it('l\'elenco nasce con la prima spesa, a riserva piena segue le fonti del momento, e un elenco rovinato si scarta', () => {
        const c = crea(14, dono(10, 'fire', id), dono(14, 'travel', id));
        expect(c.spellcasting).not.toHaveProperty('focusSpentSources');
        const speso = scrivi(c, 1);
        expect(speso.spellcasting).toHaveProperty('focusSpentSources');
        const senza = togli(scrivi(speso, 2), 10);
        expect(senza.spellcasting!.focusSpentSources).toEqual(scrivi(togli(c, 10), 0).spellcasting!.focusSpentSources);
        // Rispeso da lì: il punto è della sola fonte rimasta, e la prima ripresa al suo posto è piena
        expect(punti(salva({ ...scrivi(senza, 0), feats: c.feats.filter(f => f.level !== 14) }))).toBe('1/1');
        expect(togli(togli(speso, 10), 14).spellcasting ?? {}).not.toHaveProperty('focusSpentSources');
        for (const rotto of ['x', 3, null, [], {}, { feats: 'x', other: 0 }, { feats: [1], other: 'y' }, { feats: [], other: -3 }, { feats: [], other: 0.5 }]) {
            const aperta = riaperto({ ...speso, spellcasting: { ...speso.spellcasting, focusSpentSources: rotto } } as unknown as Character);
            expect(punti(aperta), JSON.stringify(rotto)).toBe('1/2');
        }
    });

    it('i punti nuovi si salvano solo come numero intero sopra lo zero', () => {
        const speso = togli(scrivi(crea(14, dono(10, 'fire', id), dono(14, 'travel', id)), 0), 10);
        const aperta = (dormantNew: unknown) => migrateCharacter({ ...speso, spellcasting: { ...speso.spellcasting, focusPool: { current: 1, max: 2, dormantCurrent: 0, dormantMax: 1, dormantNew } } } as never).spellcasting!.focusPool;
        expect(aperta(1)).toEqual({ current: 1, max: 2, dormantCurrent: 0, dormantMax: 1, dormantNew: 1 });
        for (const rotto of [-1, 0, 0.5, '1', null]) expect(aperta(rotto), JSON.stringify(rotto)).not.toHaveProperty('dormantNew');
    });
});

// ---------------------------------------------------------------------------
// Sequenze casuali contro la regola, scritta qui in altro modo: chi c'era all'ultimo gesto, e quanti punti mancavano allora
// ---------------------------------------------------------------------------

const LIVELLI = [1, 6, 6, 12, 16];
const fonte = (i: number): CharacterFeat => ({ featId: `custom:fonte-${i}`, level: LIVELLI[i], source: 'general', slotType: 'general' });
type Gesto = { fai: 'livello' | 'spendi' | 'ricarica' | 'togli o prendi' | 'riapri' | 'riposa'; n: number; quale: number };

async function esegui({ classe, doppia, livello, prese, gesti }: { classe: string; doppia: boolean; livello: number; prese: boolean[]; gesti: Gesto[] }, diario: string[]) {
    setCustomPack({ ...emptyCustomPack(), feats: LIVELLI.map((_, i) => ({
        id: `custom:fonte-${i}`, name: `Fonte ${i}`, description: '', traits: ['general'], effects: [{ kind: 'focus-point' as const, value: 1 }],
        actionType: 'passive' as const, level: 1, timesTakable: 1, requirements: [],
    })) });
    const mie = new Set(LIVELLI.map((_, i) => i).filter(i => prese[i]));
    let c = salva({ ...createEmptyCharacter(), ...(doppia ? CHIERICO : {}), classId: getClassIdByName(classe)!, level: livello, feats: [...mie].map(fonte) } as Character);
    diario.push(`${classe}${doppia ? ' e Chierico' : ''} al ${livello}° con le fonti ${[...mie].join(', ') || 'nessuna'}`);

    /** Bardo: il primo punto è della classe, che c'è sempre */
    const fonti = () => [...(classe === 'Bard' ? ['classe'] : []), ...[...mie].filter(i => LIVELLI[i] <= c.level)];
    const massimo = () => Math.min(3, fonti().length);
    let ricordo: { chi: Set<string | number>; su: number; mancano: number } | undefined;
    const visti = () => {
        const max = massimo();
        if (!ricordo) return max;
        const vecchie = Math.min(max, fonti().filter(f => ricordo!.chi.has(f)).length);
        // Le vecchie coprono tutto ciò che allora c'era: mancano gli stessi punti. Se no, quel che resta sta nelle vecchie, e le altre sono piene
        const nuove = vecchie < Math.min(ricordo.su, max) ? max - vecchie : 0;
        const di = max - nuove;
        return nuove + (di >= ricordo.su ? di - ricordo.mancano : Math.min(di, ricordo.su - ricordo.mancano));
    };
    const gesto = (restano: number) => {
        const stesse = ricordo && ricordo.su === massimo() && fonti().filter(f => ricordo!.chi.has(f)).length >= massimo();
        ricordo = restano < massimo() ? { chi: stesse ? ricordo!.chi : new Set(fonti()), su: massimo(), mancano: massimo() - restano } : undefined;
    };
    const controlla = () => {
        // Chiusa la riserva, il ricordo vale finché una delle sue fonti è nel piano
        if (!massimo() && ricordo && ![...mie].some(i => ricordo!.chi.has(i))) ricordo = undefined;
        if (punti(c) !== `${visti()}/${massimo()}`) throw new Error(`al ${c.level}°: ${punti(c)} invece di ${visti()}/${massimo()}`);
        if (!isDeepStrictEqual(salva(c).spellcasting, c.spellcasting)) throw new Error('Un secondo salvataggio cambia la scheda');
    };

    controlla();
    for (const { fai, n, quale } of gesti) {
        if (fai === 'livello') {
            diario.push(`livello ${n}`);
            c = salva({ ...c, level: n });
        } else if (fai === 'spendi' || fai === 'ricarica') {
            const restano = visti() + (fai === 'spendi' ? -1 : 1);
            if (restano < 0 || restano > massimo()) continue;
            // Una ricarica su due passa dal comando del recupero, l'altra scrive solo il numero: stesso risultato
            const comando = fai === 'ricarica' && quale % 2 === 0;
            diario.push(comando ? 'recupera' : fai);
            c = (comando ? recupera : scrivi)(c, restano);
            gesto(restano);
        } else if (fai === 'togli o prendi') {
            diario.push(`${mie.has(quale) ? 'togli' : 'prendi'} la fonte ${quale}`);
            if (!mie.delete(quale)) mie.add(quale);
            c = salva({ ...c, feats: [...mie].map(fonte) });
        } else if (fai === 'riapri') {
            diario.push(fai);
            c = riaperto(c);
        } else {
            diario.push(fai);
            c = riposa(c);
            ricordo = undefined;
        }
        controlla();
    }
}

describe('Sequenze casuali sulla riserva di focalizzazione', () => {
    it('seguono solo i gesti del giocatore', async () => {
        const g = (fai: Gesto['fai'], n = 1, quale = 0): Gesto => ({ fai, n, quale });
        await provaSequenze(fc.record({
            classe: fc.constantFrom('Fighter', 'Fighter', 'Bard'),
            doppia: fc.boolean(),
            livello: fc.constantFrom(1, 6, 12, 16, 20),
            prese: fc.array(fc.boolean(), { minLength: 5, maxLength: 5 }),
            gesti: fc.array(fc.record({
                fai: fc.constantFrom<Gesto['fai']>('livello', 'livello', 'livello', 'spendi', 'spendi', 'spendi', 'ricarica', 'togli o prendi', 'togli o prendi', 'riapri', 'riposa'),
                n: fc.constantFrom(1, 5, 6, 11, 12, 15, 16, 20),
                quale: fc.nat({ max: 4 }),
            }), { minLength: 1, maxLength: 12, size: 'max' }),
        }), {
            casi: 50, seme: 20261226,
            sempre: [
                { classe: 'Fighter', doppia: false, livello: 6, prese: [false, true, false, true, false], gesti: [g('spendi'), g('togli o prendi', 1, 1), g('livello', 12)] },
                { classe: 'Fighter', doppia: true, livello: 6, prese: [false, true, false, true, false], gesti: [g('spendi'), g('livello', 1), g('riapri'), g('togli o prendi', 1, 1), g('livello', 20)] },
                // Due spesi, una fonte nuova, un recupero: 0/2 → 1/3 → 2/3
                { classe: 'Bard', doppia: false, livello: 6, prese: [false, true, false, true, false], gesti: [g('spendi'), g('spendi'), g('livello', 12), g('ricarica'), g('riapri'), g('livello', 1), g('livello', 12), g('ricarica')] },
                { classe: 'Fighter', doppia: true, livello: 6, prese: [false, true, true, true, false], gesti: [g('spendi'), g('spendi'), g('livello', 12), g('ricarica')] },
                // Riserva a 3 con una quarta fonte: il recupero continua la spesa di prima, tolta una fonte vecchia il punto recuperato resta
                ...[{ classe: 'Bard', prese: [false, true, true, true, false] }, { classe: 'Fighter', prese: [true, true, true, true, false] }].map(chi =>
                    ({ ...chi, doppia: false, livello: 6, gesti: [g('spendi'), g('spendi'), g('livello', 12), g('ricarica'), g('riapri'), g('togli o prendi', 1, 1), g('togli o prendi', 1, 1)] })),
            ],
        }, esegui);
    }, 120_000);
});
