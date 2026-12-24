/**
 * Risucchiato e PF (Player Core p. 443): si perdono livello × valore PF una volta sola, quando il valore sale; quando scende risale il massimo,
 * non i PF. Cambiare livello non cura e non ferisce. La regola qui sotto è scritta a parte, senza leggere quella dell'app.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { getConditions, getWeapons } from '../data/pf2e-loader';
import { getDeities } from '../data/deities';
import { getClassIdByName } from '../data/classMetadata';
import { mulberry32 } from '../certificazione/banco/seme';
import { recalculateCharacter } from './characterRecalculator';
import { settleHitPoints } from './drainedHitPoints';
import { applyLongRestToConditions } from './conditionModifiers';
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
interface Table { read(): Sheet; hp(current: number): void; drained(value: number): void; level(value: number): void; reopen(): void }

/**
 * La regola, scritta sulle differenze fra prima e dopo ogni mossa:
 * - Risucchiato sale di n: si perdono livello × n PF, mai sotto 0; il massimo cala di altrettanto;
 * - Risucchiato scende: i PF restano. Unica eccezione, voluta da bf2Parcheggio.test.ts: i PF che il livello nascondeva quando è stato preso;
 * - livello: giù si taglia al massimo, su i PF non calano; ogni livello rivisto senza altre mosse in mezzo ha gli stessi PF di prima;
 * - riaprire non cambia nulla.
 */
function play(table: Table, seed: number, moves: number, base: (level: number) => number) {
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
        else if (level > before.level) expect(there.current, text).toBeGreaterThanOrEqual(before.current);
        else if (hiddenWhenDrained) expect(there.current, text).toBeLessThanOrEqual(Math.min(before.current, there.max));
        else expect(there.current, text).toBe(Math.min(before.current, there.max));
        if (level < before.level && before.current >= there.max) hiddenByLevel = true;
        return there;
    };
    for (let i = 0; i < moves; i++) {
        const before = table.read();
        const pick = Math.floor(dice() * 6);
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
            const lost = before.level * (value - before.drained);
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
            const level = LEVELS[Math.floor(dice() * LEVELS.length)];
            // andata, ritorno e di nuovo: `seen` pretende gli stessi PF
            visit(before.level, visit(level, before));
            visit(level, table.read());
        } else {
            table.reopen();
            expect(table.read(), say('riapertura')).toEqual(before);
        }
        const now = table.read();
        expect(now.max, say('massimo')).toBe(Math.max(1, base(now.level) - now.level * now.drained));
        expect(now.current >= 0 && now.current <= now.max, say('limiti')).toBe(true);
    }
}

describe('sequenze casuali contro la regola', () => {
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
});
