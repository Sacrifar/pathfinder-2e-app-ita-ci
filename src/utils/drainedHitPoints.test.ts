/**
 * Risucchiato e PF (Player Core p. 443): si perdono livello × valore PF una volta sola, quando il valore sale; quando scende risale il massimo,
 * non i PF. Cambiare livello non cura e non ferisce. La regola qui sotto è scritta a parte, senza leggere quella dell'app.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getConditions, getFeats, getWeapons } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { mulberry32 } from '../certificazione/banco/seme';
import { recalculateCharacter } from './characterRecalculator';
import { settleHitPoints } from './drainedHitPoints';
import { applyClassSelection } from './characterSelections';
import { applyLongRestToConditions } from './conditionModifiers';
import { getMaxHpBeforeDrained } from './recalcDefenses';
import { applyLongRestToHitPoints } from './longRest';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const DRAINED = () => getConditions().find(c => c.name === 'Drained')!.id;
const json = <T,>(c: T): T => JSON.parse(JSON.stringify(c));
const hp = (c: Character) => `${c.hitPoints.current}/${c.hitPoints.max}`;
const withDrained = (c: Character, value: number, id = DRAINED()) =>
    recalculateCharacter({ ...c, conditions: value ? [{ id, name: 'Drained', value }] : [] } as unknown as Character);
const at = (c: Character, level: number) => recalculateCharacter({ ...json(c), level });
const setHp = (c: Character, current: number) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, current } });
/** Guerriero Umano 5°, Cos +2: 8 + 5 × (10 + 2) = 68 PF; al 1° 20 */
const fighter = (over: Partial<Character> = {}) => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, ancestryId: ancestries.find(a => a.name === 'Human')!.id, level: 5,
    abilityBaseScores: { str: 10, dex: 10, con: 14, int: 10, wis: 10, cha: 10 }, ...over,
} as Character);

describe('Risucchiato: i PF persi', () => {
    it('la scheda di prova ha 68 PF al 5° e 20 al 1°', () => {
        expect(hp(fighter())).toBe('68/68');
        expect(hp(at(fighter(), 1))).toBe('20/20');
    });

    it('pieno, Risucchiato 2: 58/58; tolta la condizione risale il massimo e non i PF (id Foundry e slug)', () => {
        for (const id of [DRAINED(), 'drained']) {
            const drained = withDrained(fighter(), 2, id);
            expect(hp(drained)).toBe('58/58');
            expect(hp(withDrained(drained, 1, id))).toBe('58/63');
            expect(hp(withDrained(drained, 0))).toBe('58/68');
        }
    });

    it('ferito: 40/68 con Risucchiato 2 è 30/58, 65/68 con Risucchiato 1 è 60/63', () => {
        expect(hp(withDrained(setHp(fighter(), 40), 2))).toBe('30/58');
        expect(hp(withDrained(setHp(fighter(), 65), 1))).toBe('60/63');
        expect(hp(withDrained(withDrained(setHp(fighter(), 40), 2), 0))).toBe('30/68');
    });

    it('di 1 in 1 conta solo la differenza; ricalcolare e riaprire non toglie altro', () => {
        let c = setHp(fighter(), 40);
        for (const [value, expected] of [[1, '35/63'], [2, '30/58'], [3, '25/53']] as const) {
            c = withDrained(c, value);
            expect(hp(c)).toBe(expected);
            expect(hp(recalculateCharacter(c))).toBe(expected);
            expect(hp(prepareStoredCharacter(json(c)))).toBe(expected);
        }
    });

    it('non scende sotto 0, non dà Morente e non tocca i PF temporanei', () => {
        const c = setHp({ ...fighter(), hitPoints: { ...fighter().hitPoints, temporary: 4 } }, 6);
        const drained = withDrained(c, 2);
        expect(hp(drained)).toBe('0/58');
        expect(drained.hitPoints.temporary).toBe(4);
        expect(drained.conditions).toHaveLength(1);
        expect(hp(withDrained(drained, 0))).toBe('0/68');
    });

    it('riposo lungo: Risucchiato cala di 1, si curano solo i PF del riposo', () => {
        const drained = withDrained(setHp(fighter(), 40), 2);
        const rested = recalculateCharacter({ ...drained, conditions: applyLongRestToConditions(drained.conditions) });
        expect(hp(rested)).toBe('30/63');
        expect(hp({ ...rested, hitPoints: applyLongRestToHitPoints(rested.hitPoints, rested.abilityScores.con, 5) } as Character)).toBe('40/63');
    });

    it('dato da un oggetto (Chalice of Justice di un Campione unholy): perde alla comparsa, non al ricalcolo, e toglierlo non cura', () => {
        const unholy = getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === 'unholy')!;
        const chalice = getWeapons().find(g => g.name === 'Chalice of Justice')!;
        const champion = setHp(fighter({ classId: getClassIdByName('Champion')!, deityId: unholy.id }), 40);
        const on = recalculateCharacter({ ...champion, equipment: [{ id: chalice.id, name: chalice.name, bulk: 0, worn: true, invested: true, wielded: { hands: 1 } }] } as unknown as Character);
        expect(hp(on)).toBe('30/58');
        expect(hp(prepareStoredCharacter(json(on)))).toBe('30/58');
        expect(hp(at(at(on, 1), 5))).toBe('30/58');
        expect(hp(recalculateCharacter({ ...on, equipment: [] }))).toBe('30/68');
    });
});

describe('schede salvate prima della correzione', () => {
    const saved = (current: number, max: number, over: object = {}) => {
        const c = json(withDrained(fighter(), 2));
        return { ...c, hitPoints: { current, max, temporary: 0, ...over } } as Character;
    };
    it('Risucchiato già attivo: aperta non perde PF, col campo del valore e senza', () => {
        for (const over of [{}, { drainedValue: 2 }]) {
            const opened = prepareStoredCharacter(saved(40, 58, over));
            expect(hp(opened)).toBe('40/58');
            expect(hp(recalculateCharacter(opened))).toBe('40/58');
            // dopo l'apertura vale la regola: la differenza si paga, togliere non cura
            expect(hp(withDrained(opened, 3))).toBe('35/53');
            expect(hp(withDrained(opened, 0))).toBe('40/68');
        }
        // anche senza passare dalla migrazione, e col massimo di una versione che lo calcolava diversamente
        expect(hp(recalculateCharacter(saved(40, 58)))).toBe('40/58');
        expect(hp(prepareStoredCharacter(saved(40, 68)))).toBe('40/58');
    });
    it('la migrazione tiene i campi dei PF nascosti, scarta quelli rotti ed è idempotente', () => {
        const low = withDrained(at(withDrained(fighter(), 2), 1), 0);
        expect(migrateCharacter(json(low)).hitPoints).toEqual(json(low.hitPoints));
        const broken = migrateCharacter({ ...low, hitPoints: { ...low.hitPoints, dormantShown: 'x', dormantDrained: -1, dormantFull: 'si' } } as unknown as Character);
        for (const key of ['dormantShown', 'dormantDrained', 'dormantFull']) expect(key in broken.hitPoints, key).toBe(false);
        expect(migrateCharacter(json(broken))).toEqual(json(broken));
    });
});

describe('Risucchiato e cambio di livello', () => {
    it('da 0/1 cambiare classe o livello non cura e non consuma i PF del 12°', () => {
        const wizard = fighter({ classId: getClassIdByName('Wizard')!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 4, int: 10, wis: 10, cha: 10 } });
        const toZero = (c: Character) => withDrained(at(withDrained(c, 1), 8), 4);
        const low = toZero(wizard);
        const change = (c: Character, name: string) => prepareStoredCharacter(json(applyClassSelection(c, getClassIdByName(name)!)));
        const armored = change(low, 'Fighter');
        const back = change(armored, 'Wizard');
        const first = at(low, 1), fourth = at(first, 4), eighth = at(fourth, 8);
        // Without an ancestry the Fighter has 24 HP instead of the human's 32.
        const incomplete = change(toZero(recalculateCharacter({ ...wizard, ancestryId: '' })), 'Fighter');
        expect([incomplete, change(incomplete, 'Wizard')].map(hp)).toEqual(['0/24', '0/1']);
        expect([low, armored, back, first, fourth, eighth].map(hp)).toEqual(['0/1', '0/32', '0/1', '0/7', '0/4', '0/1']);
        for (const sheet of [back, eighth]) expect(hp(at(withDrained(sheet, 1), 12))).toBe('32/32');
    });

    it('a 0/1 il secondo calcolo e la riapertura conservano i PF del livello alto', () => {
        const wizard = fighter({ classId: getClassIdByName('Wizard')!, level: 12,
            abilityBaseScores: { str: 10, dex: 10, con: 4, int: 10, wis: 10, cha: 10 } });
        const high = withDrained(wizard, 1);
        const low = withDrained(at(high, 8), 4);
        expect(hp(low)).toBe('0/1');
        for (const sheet of [low, recalculateCharacter(low), prepareStoredCharacter(json(low))]) {
            expect(hp(sheet)).toBe('0/1');
            expect(hp(at(withDrained(sheet, 1), 12))).toBe(hp(high));
        }
    });

    it('cambio di classe da Risucchiato, diretto o passando per il Mago e riaprendo', () => {
        const change = (c: Character, name: string) => applyClassSelection(c, getClassIdByName(name)!);
        for (const start of [68, 61, 40]) {
            const c = withDrained(setHp(fighter(), start), 2);
            const via = prepareStoredCharacter(json(change(c, 'Wizard')));
            expect(hp(change(via, 'Cleric'))).toBe(hp(change(c, 'Cleric')));
            expect(hp(change(change(via, 'Cleric'), 'Fighter'))).toBe(hp(c));
        }
    });
    it('giù e su con Risucchiato attivo: stessi PF, pieno e ferito', () => {
        for (const [start, low] of [[68, '18/18'], [65, '18/18'], [40, '18/18'], [22, '12/18']] as const) {
            const c = withDrained(setHp(fighter(), start), 2);
            expect(hp(at(c, 1)), `${start}`).toBe(low);
            expect(hp(at(at(c, 1), 5)), `${start}`).toBe(hp(c));
        }
    });
    it('tolto al livello basso: lì i PF non risalgono, al ritorno sono quelli di prima', () => {
        for (const start of [68, 65, 40]) {
            const c = withDrained(setHp(fighter(), start), 2);
            const cleared = withDrained(at(c, 1), 0);
            expect(hp(cleared), `${start}`).toBe('18/20');
            expect(hp(recalculateCharacter(cleared)), `${start}`).toBe('18/20');
            expect(hp(at(cleared, 5)), `${start}`).toBe(`${start - 10}/68`);
        }
    });
    it('salito al livello basso: la scheda piena resta piena, i PF nascosti di una ferita non pagano', () => {
        const full = withDrained(at(withDrained(fighter(), 2), 1), 3);
        expect(hp(full)).toBe('17/17');
        expect(hp(at(full, 5))).toBe('53/53');
        expect(hp(withDrained(at(full, 5), 0))).toBe('53/68');
        const hurt = withDrained(at(setHp(fighter(), 50), 1), 2);
        expect(hp(hurt)).toBe('18/18');
        expect(hp(at(hurt, 5))).toBe('50/58');
    });
    it('un livello solo in giù, dove il Risucchiato nasconde due PF: toglierlo non li ridà lì, tornando su sì', () => {
        const c = at(withDrained(setHp(fighter(), 60), 2), 4);
        expect(hp(c)).toBe('48/48');
        const cleared = withDrained(c, 0);
        expect(hp(cleared)).toBe('48/56');
        expect(hp(at(cleared, 5))).toBe('50/68');
        expect(hp(at(at(cleared, 1), 5))).toBe('50/68');
    });
    it('PF cambiati al livello basso: vale il numero nuovo, come senza Risucchiato', () => {
        const low = at(withDrained(fighter(), 2), 1);
        expect(hp(at(setHp(low, 9), 5))).toBe('9/58');
        expect(hp(at(setHp(withDrained(low, 0), 9), 5))).toBe('9/68');
    });
});

/** Le mosse di una partita, tirate a sorte. `level` e `drained` arrivano dalla scheda, il resto lo decide la mossa. */
const LEVELS = [1, 2, 4, 5, 6, 11, 20];
interface Sheet { current: number; max: number; level: number; drained: number }
interface Table { read(): Sheet; hp(current: number): void; drained(value: number): void; level(value: number): void; reopen(): void; rest?(): void }
/** PF che Risucchiato toglie in tutto a un livello: livello × valore, salvo un talento che lo riduce */
type LostAt = (level: number, value: number) => number;

/**
 * La regola, scritta sulle differenze fra prima e dopo ogni mossa:
 * - Risucchiato sale di n: si perdono livello × n PF, mai sotto 0; il massimo cala di altrettanto;
 * - Risucchiato scende: i PF restano. Unica eccezione, voluta da bf2Parcheggio.test.ts: i PF che il livello nascondeva quando è stato preso;
 * - livello: se il massimo cala si taglia lì, se sale i PF non calano (col massimo a mano, da Risucchiati cala salendo); ogni livello rivisto
 *   senza altre mosse in mezzo ha gli stessi PF di prima;
 * - riposo lungo: Risucchiato cala di 1, poi si curano Costituzione × livello PF;
 * - riaprire non cambia nulla.
 */
function play(table: Table, seed: number, moves: number, base: (level: number) => number, lostAt: LostAt = (level, value) => level * value, levelsFrom: (sheet: Sheet) => number[] = () => LEVELS) {
    const dice = mulberry32(seed);
    const log: string[] = [];
    const say = (what: string) => { const s = table.read(); log.push(`${what}: ${s.current}/${s.max} L${s.level} R${s.drained}`); return `seme ${seed} | ${log.join(' → ')}`; };
    say('inizio');
    /** Un livello più basso ha nascosto dei PF; e poi, coi PF nascosti, è cambiato Risucchiato */
    let hiddenByLevel = false;
    let hiddenWhenDrained = false;
    /** PF visti a ogni livello dall'ultima mossa che li cambia */
    let seen = new Map<number, number>();
    const changed = () => { hiddenByLevel = hiddenWhenDrained = false; seen = new Map(); };
    const visit = (level: number, before: Sheet) => {
        table.level(level);
        const there = table.read();
        const text = say(`livello ${level}`);
        seen.set(before.level, before.current);
        if (seen.has(level)) expect(there.current, text).toBe(seen.get(level));
        else if (there.max > before.max) expect(there.current, text).toBeGreaterThanOrEqual(before.current);
        else if (hiddenWhenDrained) expect(there.current, text).toBeLessThanOrEqual(Math.min(before.current, there.max));
        else expect(there.current, text).toBe(Math.min(before.current, there.max));
        if (there.max < before.max && before.current >= there.max) hiddenByLevel = true;
        return there;
    };
    for (let i = 0; i < moves; i++) {
        const before = table.read();
        const pick = Math.floor(dice() * (table.rest ? 7 : 6));
        if (pick === 0) {
            const next = Math.max(0, before.current - 1 - Math.floor(dice() * 25));
            table.hp(next);
            expect(table.read().current, say('danno')).toBe(next);
            if (next !== before.current) changed();
        } else if (pick === 1) {
            const next = Math.min(before.max, before.current + 1 + Math.floor(dice() * 25));
            table.hp(next);
            expect(table.read().current, say('cura')).toBe(next);
            if (next !== before.current) changed();
        } else if (pick === 2) {
            const value = Math.min(4, before.drained + 1 + Math.floor(dice() * 2));
            table.drained(value);
            const lost = lostAt(before.level, value) - lostAt(before.level, before.drained);
            expect(table.read().current, say(`Risucchiato ${value}`)).toBe(Math.max(0, before.current - lost));
            if (value !== before.drained) seen = new Map();
            if (hiddenByLevel && value !== before.drained) hiddenWhenDrained = true;
        } else if (pick === 3) {
            const value = Math.max(0, before.drained - 1 - Math.floor(dice() * 2));
            table.drained(value);
            const text = say(`Risucchiato giù ${value}`);
            if (hiddenWhenDrained) expect(table.read().current, text).toBeGreaterThanOrEqual(before.current);
            else expect(table.read().current, text).toBe(before.current);
            if (value !== before.drained) seen = new Map();
            if (hiddenByLevel && value !== before.drained) hiddenWhenDrained = true;
        } else if (pick === 4) {
            const levels = levelsFrom(before);
            const level = levels[Math.floor(dice() * levels.length)];
            // andata, ritorno e di nuovo: `seen` pretende gli stessi PF
            visit(before.level, visit(level, before));
            visit(level, table.read());
        } else if (pick === 5) {
            table.reopen();
            expect(table.read(), say('riapertura')).toEqual(before);
        } else {
            table.rest!();
            const now = table.read();
            const text = say('riposo');
            expect(now.drained, text).toBe(Math.max(0, before.drained - 1));
            // Cos +2: 2 × livello. I PF persi per Risucchiato si curano solo così
            const healed = Math.min(now.max, before.current + 2 * now.level);
            if (hiddenWhenDrained) expect(now.current, text).toBeGreaterThanOrEqual(healed);
            else expect(now.current, text).toBe(healed);
            changed();
        }
        const now = table.read();
        expect(now.max, say('massimo')).toBe(Math.max(1, base(now.level) - lostAt(now.level, now.drained)));
        expect(now.current >= 0 && now.current <= now.max, say('limiti')).toBe(true);
    }
}

describe('sequenze casuali contro la regola', () => {
    it('N2: stessa destinazione e stesso ritorno per percorsi diversi di classe e livello', () => {
        const dice = mulberry32(5292);
        const draw = (limit: number) => Math.floor(dice() * limit);
        const build = (drained: number) => {
            const level = 1 + draw(20);
            return { level, baseMax: 8 + level * (3 + draw(10)), drained };
        };
        for (let i = 0; i < 60000; i++) {
            const start = build(1 + draw(4)), low = build(1 + draw(4));
            const via = build(low.drained), end = build(low.drained);
            const full = settleHitPoints(undefined, { ...start, drained: 0 });
            const initial = settleHitPoints(draw(2) ? { ...full, current: draw(full.max) } : full, start);
            const here = settleHitPoints(settleHitPoints(initial, { ...low, drained: start.drained }), low);
            const direct = settleHitPoints(here, end);
            const detour = settleHitPoints(json(settleHitPoints(here, via)), end);
            const back = settleHitPoints(detour, low);
            if (direct.current !== detour.current || direct.max !== detour.max || back.current !== here.current || back.max !== here.max) {
                expect.fail(JSON.stringify({ i, start, low, via, end, here, direct, detour, back }));
            }
        }
    });

    it('la sola funzione: 3000 partite di 30 mosse', () => {
        const base = (level: number) => 8 + 12 * level;
        for (let seed = 1; seed <= 3000; seed++) {
            let level = 5, drained = 0;
            let state = settleHitPoints(undefined, { baseMax: base(5), level, drained });
            const settle = () => { state = settleHitPoints(state, { baseMax: base(level), level, drained }); };
            play({
                read: () => ({ current: state.current, max: state.max, level, drained }),
                hp: current => { state = { ...state, current }; settle(); },
                drained: value => { drained = value; settle(); },
                level: value => { level = value; settle(); },
                reopen: () => { state = json(state); settle(); },
            }, seed, 30, base);
        }
    });

    it('la scheda intera: 12 partite di 14 mosse, riaperta come fa la pagina', () => {
        const start = fighter();
        const base = (level: number) => 8 + 12 * level;
        for (let seed = 1; seed <= 12; seed++) {
            let c = start;
            play({
                read: () => ({ current: c.hitPoints.current, max: c.hitPoints.max, level: c.level, drained: c.conditions[0]?.value ?? 0 }),
                hp: current => { c = setHp(c, current); },
                drained: value => { c = withDrained(c, value); },
                level: value => { c = at(c, value); },
                reopen: () => { c = prepareStoredCharacter(json(c)); },
            }, seed, 14, base);
        }
    });

    it('la sola funzione, col riposo e con un talento che riduce la perdita (sempre, o solo dall\'11°): 3000 partite di 30 mosse ciascuno', () => {
        const base = (level: number) => 8 + 12 * level;
        for (const from of [1, 11]) {
            const lostAt: LostAt = (level, value) => level * (level >= from ? Math.max(0, value - 1) : value);
            for (let seed = 1; seed <= 3000; seed++) {
                let level = 12, drained = 0;
                const facts = () => ({ baseMax: base(level), level, drained, lostAt: (value: number) => lostAt(level, value) });
                let state = settleHitPoints(undefined, facts());
                const settle = () => { state = settleHitPoints(state, facts()); };
                play({
                    read: () => ({ current: state.current, max: state.max, level, drained }),
                    hp: current => { state = { ...state, current }; settle(); },
                    drained: value => { drained = value; settle(); },
                    level: value => { level = value; settle(); },
                    reopen: () => { state = json(state); settle(); },
                    rest: () => { drained = Math.max(0, drained - 1); settle(); state = applyLongRestToHitPoints({ ...state, temporary: 0 }, 14, level); settle(); },
                }, seed, 30, base, lostAt);
            }
        }
    });

    it('la scheda intera con Sanguine Tenacity o Svetocher, slug e _id: 6 partite di 14 mosse ciascuno; di colpo o di 1 in 1 fa lo stesso', () => {
        const base = (level: number) => 8 + 12 * level;
        for (const [name, from] of [['Sanguine Tenacity', 11], ['Svetocher', 1]] as const) {
            const lostAt: LostAt = (level, value) => level * (level >= from ? Math.max(0, value - 1) : value);
            for (const form of ['slug', '_id'] as const) {
                for (let seed = 1; seed <= 6; seed++) {
                    let c = sturdy(name, form);
                    play({
                        read: () => ({ current: c.hitPoints.current, max: c.hitPoints.max, level: c.level, drained: c.conditions[0]?.value ?? 0 }),
                        hp: current => { c = setHp(c, current); },
                        drained: value => {
                            const from = c.conditions[0]?.value ?? 0;
                            let slow = c;
                            for (let v = from; v !== value; v += Math.sign(value - from)) slow = withDrained(slow, v + Math.sign(value - from));
                            c = withDrained(c, value);
                            expect(hp(c), `${name} ${form}, seme ${seed}: Risucchiato ${from} → ${value}`).toBe(hp(slow));
                        },
                        level: value => { c = at(c, value); },
                        reopen: () => { c = prepareStoredCharacter(json(c)); },
                        rest: () => { c = rested(c); },
                    }, seed, 14, base, lostAt);
                }
            }
        }
    });
});

/** Guerriero 12°, Cos +2, 152 PF, con uno dei due talenti («as if the condition values were 1 lower than they actually are»: 12 PF per ogni punto sopra il primo) */
const sturdy = (name: 'Sanguine Tenacity' | 'Svetocher', form: 'slug' | '_id', over: Partial<Character> = {}) => {
    const feat = getFeats().find(f => f.name === name)!;
    return fighter({ level: 12, feats: [{ featId: form === '_id' ? feat.rawId! : feat.id, level: feat.level, source: 'general', slotType: 'general' }], ...over } as Partial<Character>);
};
/** Il riposo lungo come lo fa RestModal: prima le condizioni e il ricalcolo, poi le cure */
const rested = (c: Character) => {
    const after = recalculateCharacter({ ...c, conditions: applyLongRestToConditions(c.conditions) });
    return recalculateCharacter({ ...after, hitPoints: applyLongRestToHitPoints(after.hitPoints, after.abilityScores.con, after.level) });
};

describe('Sanguine Tenacity e Svetocher: si paga come se il valore fosse 1 in meno', () => {
    const each = (check: (make: (over?: Partial<Character>) => Character, label: string) => void) => {
        for (const name of ['Sanguine Tenacity', 'Svetocher'] as const) for (const form of ['slug', '_id'] as const) check(over => sturdy(name, form, over), `${name} ${form}`);
    };

    it('Risucchiato 2 preso e tolto in un colpo (id Foundry e slug della condizione)', () => each((make, label) => {
        for (const id of [DRAINED(), 'drained']) {
            for (const [start, drained, cleared] of [[152, '140/140', '140/152'], [151, '139/140', '139/152'], [100, '88/140', '88/152'], [5, '0/140', '0/152']] as const) {
                const c = withDrained(setHp(make(), start), 2, id);
                expect(hp(c), `${label} da ${start}`).toBe(drained);
                expect(hp(prepareStoredCharacter(json(c))), `${label} da ${start}, riaperto`).toBe(drained);
                expect(hp(withDrained(c, 0)), `${label} da ${start}, tolto`).toBe(cleared);
            }
        }
    }));

    it('di 1 in 1 o di colpo: stessi PF, salendo e scendendo', () => each((make, label) => {
        for (const start of [152, 151, 100]) {
            const lost = [0, 0, 12, 24, 36];
            let slow = setHp(make(), start);
            for (const value of [1, 2, 3, 4]) {
                slow = withDrained(slow, value);
                expect(hp(slow), `${label} ${start}: ${value}`).toBe(`${start - lost[value]}/${152 - lost[value]}`);
                expect(hp(withDrained(setHp(make(), start), value)), `${label} ${start}: 0 → ${value}`).toBe(hp(slow));
            }
            for (const value of [3, 2, 1, 0]) expect(hp(withDrained(slow, value)), `${label} ${start}: 4 → ${value}`).toBe(`${start - 36}/${152 - lost[value]}`);
        }
    }));

    it('Risucchiato 1 non toglie niente, con uno o con tutti e due i talenti: i PF massimi non salgono sopra quelli di sempre', () => {
        each((make, label) => expect(hp(withDrained(make(), 1)), label).toBe('152/152'));
        const both = fighter({ level: 12, feats: [...sturdy('Sanguine Tenacity', '_id').feats, ...sturdy('Svetocher', '_id').feats] });
        expect(hp(withDrained(both, 1))).toBe('152/152');
        expect(hp(withDrained(setHp(both, 100), 1))).toBe('100/152');
    });

    it('dato da un oggetto: Campione unholy con Chalice of Justice in mano (Risucchiato 2)', () => {
        const unholy = getDeities().find(d => d.sanctification?.modal === 'must' && d.sanctification.what.length === 1 && d.sanctification.what[0] === 'unholy')!;
        const chalice = getWeapons().find(g => g.name === 'Chalice of Justice')!;
        each((make, label) => {
            const champion = setHp(make({ classId: getClassIdByName('Champion')!, deityId: unholy.id }), 100);
            const on = recalculateCharacter({ ...champion, equipment: [{ id: chalice.id, name: chalice.name, bulk: 0, worn: true, invested: true, wielded: { hands: 1 } }] } as unknown as Character);
            expect(hp(on), label).toBe('88/140');
            expect(hp(prepareStoredCharacter(json(on))), label).toBe('88/140');
            expect(hp(recalculateCharacter({ ...on, equipment: [] })), label).toBe('88/152');
        });
    });

    it('riposo lungo: da pieno con Risucchiato 2 i 12 PF persi li cura il riposo (24)', () => each((make, label) => {
        expect(hp(rested(withDrained(make(), 2))), label).toBe('152/152');
        expect(hp(rested(withDrained(setHp(make(), 100), 2))), label).toBe('112/152');
        expect(hp(rested(withDrained(setHp(make(), 100), 3))), label).toBe('100/140');
    }));

    it('schede già salvate con Risucchiato e il talento: all\'apertura nessun PF cambia, col campo del valore e senza', () => each((make, label) => {
        for (const over of [{}, { drainedValue: 2 }]) for (const current of [140, 139, 100, 0]) {
            const saved = { ...json(withDrained(make(), 2)), hitPoints: { current, max: 140, temporary: 0, ...over } } as Character;
            const opened = prepareStoredCharacter(saved);
            expect(hp(opened), `${label} ${current}`).toBe(`${current}/140`);
            expect(hp(recalculateCharacter(opened)), `${label} ${current}`).toBe(`${current}/140`);
            expect(hp(withDrained(opened, 0)), `${label} ${current}`).toBe(`${current}/152`);
            expect(hp(withDrained(opened, 4)), `${label} ${current}`).toBe(`${Math.max(0, current - 24)}/116`);
        }
    }));

    it('livello giù e su da Risucchiati: stessi PF, anche dove Sanguine Tenacity non c\'è ancora', () => each((make, label) => {
        for (const start of [152, 151, 100, 60]) {
            const c = withDrained(setHp(make(), start), 2);
            for (const low of [11, 10, 1]) expect(hp(at(at(c, low), 12)), `${label} ${start}, livello ${low}`).toBe(hp(c));
            const cleared = withDrained(at(c, 1), 0);
            expect(hp(at(cleared, 12)), `${label} ${start}, tolto al 1°`).toBe(`${start - 12}/152`);
        }
    }));

    it('togliere e rimettere il talento da Risucchiati è un ritocco della scheda: non ferisce e non cura', () => each((make, label) => {
        const c = withDrained(setHp(make(), 100), 2);
        const without = recalculateCharacter({ ...c, feats: [] });
        expect(hp(without), label).toBe('88/128');
        expect(hp(recalculateCharacter({ ...without, feats: c.feats })), label).toBe('88/140');
    }));

    it('PF massimi scritti a mano: il campo mostra il massimo senza Risucchiato, e il talento vale anche lì', () => each((make, label) => {
        const c = withDrained(setHp(make(), 100), 2);
        expect(getMaxHpBeforeDrained(c), label).toBe(152);
        const manual = recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, maxOverride: getMaxHpBeforeDrained(c) } });
        expect(hp(manual), label).toBe('88/140');
        expect(hp(withDrained(manual, 0)), label).toBe('88/152');
        // scheda salvata quando il massimo a mano non contava il talento (152 − 24): i PF attuali restano, pieni o no
        for (const current of [128, 90]) for (const over of [{ drainedValue: 2 }, {}]) {
            const saved = { ...json(c), hitPoints: { current, max: 128, temporary: 0, maxOverride: 152, ...over } } as Character;
            const opened = prepareStoredCharacter(saved);
            expect(hp(opened), `${label} ${current}`).toBe(`${current}/140`);
            // già corretta: riaperta altre due volte non è più una scheda vecchia (i cambi di livello sono nei punti sotto)
            const twice = prepareStoredCharacter(json(prepareStoredCharacter(json(opened))));
            expect(twice.hitPoints, `${label} ${current}, riaperta`).toEqual(opened.hitPoints);
        }
    }));

    // Il massimo a mano non segue il livello: 152 meno ciò che Risucchiato toglie a quel livello
    const manual = (c: Character, maxOverride = 152) => recalculateCharacter({ ...c, hitPoints: { ...c.hitPoints, maxOverride } });
    const lostWith = (name: 'Sanguine Tenacity' | 'Svetocher'): LostAt => (level, value) => level * (level >= (name === 'Svetocher' ? 1 : 11) ? Math.max(0, value - 1) : value);

    it('PF massimi a mano, 12° → 6° con Risucchiato 2: tornano i PF di prima; e cambiare quel massimo tiene piena una scheda piena', () => {
        for (const form of ['slug', '_id'] as const) for (const [start, there] of [[152, 146], [149, 143]] as const) for (const reopen of [false, true]) {
            const via = (c: Character) => (reopen ? prepareStoredCharacter(json(c)) : c);
            const six = withDrained(setHp(at(manual(sturdy('Svetocher', form)), 6), start), 2);
            expect(hp(six), form).toBe(`${there}/146`);
            const back = via(at(via(at(six, 12)), 6));
            expect(hp(back), `${form} da ${start}, ${reopen ? 'riaperta' : 'di seguito'}`).toBe(`${there}/146`);
            expect(hp(withDrained(back, 0)), form).toBe(`${there}/152`);
        }
        const twelve = withDrained(manual(sturdy('Svetocher', '_id')), 2);
        for (const max of [162, 164, 165, 176]) expect(hp(manual(twelve, max)), `massimo ${max}`).toBe(`${max - 12}/${max - 12}`);
    });

    it('PF massimi a mano: tutte le coppie di livelli 1-20 con Risucchiato 1-4, pieno e ferito, andata e ritorno', () => {
        for (const name of ['Sanguine Tenacity', 'Svetocher'] as const) {
            const lostAt = lostWith(name);
            const wrong: string[] = [];
            for (let value = 1; value <= 4; value++) for (const hurt of [0, 3]) for (let from = 1; from <= 20; from++) {
                const start = at(manual(sturdy(name, '_id')), from);
                const c = withDrained(setHp(start, 152 - hurt), value);
                const [max, now] = [152 - lostAt(from, value), 152 - hurt - lostAt(from, value)];
                if (hp(c) !== `${now}/${max}`) wrong.push(`${name} R${value} L${from}: ${hp(c)}, atteso ${now}/${max}`);
                for (let to = 1; to <= 20; to++) {
                    const there = at(c, to);
                    const maxThere = 152 - lostAt(to, value);
                    const back = at(there, from);
                    if (there.hitPoints.max !== maxThere || hp(back) !== `${now}/${max}`) wrong.push(`${name} R${value} L${from}→${to}→${from}, −${hurt}: ${hp(there)}, ${hp(back)}`);
                }
            }
            expect(wrong, name).toEqual([]);
        }
    }, 240_000);

    it('PF massimi a mano, riaprendo a ogni passo: le coppie in cui il massimo giusto è quello sbagliato dell\'altro livello, e le loro vicine', () => {
        for (const name of ['Sanguine Tenacity', 'Svetocher'] as const) {
            const lostAt = lostWith(name);
            const open = (c: Character) => prepareStoredCharacter(json(c));
            for (let value = 1; value <= 4; value++) for (let from = 1; from <= 20; from++) for (let to = 1; to <= 20; to++) {
                if (from === to || Math.abs(to * value - lostAt(from, value)) > 1) continue;
                const c = open(withDrained(at(manual(sturdy(name, '_id')), from), value));
                const there = open(open(at(c, to)));
                const label = `${name} R${value} L${from}→${to}`;
                expect(there.hitPoints.max, label).toBe(152 - lostAt(to, value));
                expect(hp(open(open(at(there, from)))), label).toBe(hp(c));
            }
        }
    }, 240_000);

    it('PF massimi a mano: 40 partite casuali di 20 mosse per talento, slug e _id alternati, riaperte come fa la pagina', () => {
        const all = Array.from({ length: 20 }, (_, i) => i + 1);
        for (const name of ['Sanguine Tenacity', 'Svetocher'] as const) for (let seed = 1; seed <= 40; seed++) {
            const lostAt = lostWith(name);
            let c = manual(sturdy(name, seed % 2 ? 'slug' : '_id'));
            play({
                read: () => ({ current: c.hitPoints.current, max: c.hitPoints.max, level: c.level, drained: c.conditions[0]?.value ?? 0 }),
                hp: current => { c = setHp(c, current); },
                drained: value => { c = withDrained(c, value); },
                level: value => { c = at(c, value); },
                reopen: () => { c = prepareStoredCharacter(json(c)); },
                rest: () => { c = rested(c); },
            }, seed, 20, () => 152, lostAt, ({ level, drained }) => {
                // le coppie critiche del punto sopra sono rare: se da qui ce n'è una, si va lì
                const critical = drained ? all.filter(other => other !== level && (level * drained === lostAt(other, drained) || other * drained === lostAt(level, drained))) : [];
                return critical.length ? critical : all;
            });
        }
    }, 240_000);
});
