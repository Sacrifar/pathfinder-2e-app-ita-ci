import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Buff, BonusType, Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { aggregateTypedModifiers, calculateConditionPenalties, combineSelectedBuffs, combineItemBonus, getBuffBonus, getSavePenaltyParts, type ConditionPenaltyParts } from './conditionModifiers';
import { stackOptionalBonus } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import { getCourageousAnthemModifiers, getCourageousAnthemSaveModifiers } from './bardComposition';
import { getSpellDamageBuffBonus } from './spellRollModifiers';

/**
 * Controllo K4 (L5): property test del cumulo dei bonus sulle funzioni reali.
 * Regola PF2e: per ciascun tipo (stato, circostanza, oggetto) vale il bonus più alto e la penalità peggiore;
 * i modificatori non tipizzati si sommano. Si enumerano TUTTE le combinazioni (tipo × segno × quantità) e si
 * confrontano con un oracolo scritto qui, indipendente dal codice di produzione.
 */

type Typed = 'status' | 'circumstance' | 'item';
const TYPED: Typed[] = ['status', 'circumstance', 'item'];

/** Oracolo: più alto bonus per tipo + peggiore penalità per tipo + somma dei non tipizzati. */
function oracle(mods: { type: string; value: number }[]): number {
    let total = 0;
    for (const t of TYPED) {
        const vals = mods.filter(m => m.type === t).map(m => m.value);
        total += Math.max(0, ...vals.filter(v => v > 0)) + Math.min(0, ...vals.filter(v => v < 0));
    }
    for (const m of mods) if (!TYPED.includes(m.type as Typed)) total += m.value;
    return total;
}

/** Tutti i multinsiemi (combinazioni con ripetizione) di dimensione 0..maxSize dell'alfabeto. */
function* multisets<T>(alphabet: T[], maxSize: number): Generator<T[]> {
    function* rec(start: number, size: number, acc: T[]): Generator<T[]> {
        yield acc;
        if (acc.length === maxSize) return;
        for (let i = start; i < alphabet.length; i++) yield* rec(i, size + 1, [...acc, alphabet[i]]);
    }
    yield* rec(0, 0, []);
}

const VALUES = [-3, -2, -1, 1, 2, 3];

describe('aggregateTypedModifiers: tutte le combinazioni tipo × segno × quantità', () => {
    it('modificatori tipizzati e non, fino a 3 voci: coincide con la regola', () => {
        const alphabet = ['status', 'circumstance', 'item', 'untyped'].flatMap(type => VALUES.map(value => ({ type, value })));
        let n = 0;
        for (const mods of multisets(alphabet, 3)) {
            expect(aggregateTypedModifiers(mods), JSON.stringify(mods)).toBe(oracle(mods));
            n++;
        }
        expect(n).toBeGreaterThan(2000);
    });

    it('non dipende dall\'ordine e un duplicato esatto di un tipizzato non cambia il risultato', () => {
        const alphabet = ['status', 'circumstance', 'item'].flatMap(type => VALUES.map(value => ({ type, value })));
        for (const mods of multisets(alphabet, 3)) {
            const base = aggregateTypedModifiers(mods);
            expect(aggregateTypedModifiers([...mods].reverse())).toBe(base);
            if (mods.length) expect(aggregateTypedModifiers([...mods, mods[0]])).toBe(base);
        }
    });

    it('i non tipizzati si sommano sempre (anche tipi sconosciuti come il vecchio "penalty")', () => {
        expect(aggregateTypedModifiers([{ type: 'untyped', value: -1 }, { type: 'untyped', value: -1 }, { type: 'penalty', value: -2 }])).toBe(-4);
        expect(aggregateTypedModifiers([{ type: 'untyped', value: 2 }, { type: 'untyped', value: 3 }])).toBe(5);
    });

    it('un valore 0 non conta e un elenco vuoto vale 0', () => {
        expect(aggregateTypedModifiers([])).toBe(0);
        expect(aggregateTypedModifiers([{ type: 'status', value: 0 }, { type: 'item', value: 0 }])).toBe(0);
    });
});

// ── combineSelectedBuffs: buff + rune + penalità delle condizioni ────────────────────────────────────

const BUFF_TYPES: BonusType[] = ['status', 'circumstance', 'item', 'penalty'];
const BUFF_ALPHABET = BUFF_TYPES.flatMap(type => [-2, -1, 1, 2].map(bonus => ({ type, bonus })));
const CONDITIONS: ConditionPenaltyParts[] = [];
for (const status of [0, -1, -2]) for (const other of [0, -1]) for (const untyped of [0, -1]) CONDITIONS.push({ status, other, untyped });

/** Oracolo del totale: bonus di stato/circostanza più alti, oggetto = max(rune, buff di oggetto), penalità peggiori
 *  (la penalità di condizione entra nel proprio tipo), non tipizzati sommati. */
function oracleBuffs(buffs: { type: BonusType; bonus: number }[], rune: number, cond: ConditionPenaltyParts): number {
    const mods: { type: string; value: number }[] = [];
    for (const b of buffs) {
        if (b.type === 'penalty') mods.push({ type: 'untyped', value: b.bonus });
        else mods.push({ type: b.type, value: b.bonus });
    }
    if (rune > 0) mods.push({ type: 'item', value: rune });
    mods.push({ type: 'status', value: cond.status }, { type: 'circumstance', value: cond.other }, { type: 'untyped', value: cond.untyped ?? 0 });
    return oracle(mods);
}

describe('combineSelectedBuffs: tutte le combinazioni di buff, rune e condizione', () => {
    it('buff (stato/circostanza/oggetto/non tipizzato, ±1/±2, fino a 3) × rune × penalità di condizione', () => {
        let n = 0;
        for (const buffs of multisets(BUFF_ALPHABET, 3)) {
            for (const rune of [0, 1, 2]) {
                for (const cond of CONDITIONS) {
                    const got = combineSelectedBuffs(buffs, rune, cond);
                    const want = oracleBuffs(buffs, rune, cond);
                    if (got !== want) throw new Error(`buffs=${JSON.stringify(buffs)} rune=${rune} cond=${JSON.stringify(cond)}: ottenuto ${got}, atteso ${want}`);
                    n++;
                }
            }
        }
        expect(n).toBeGreaterThan(30000);
    });

    it('monotonia: aggiungere un bonus non abbassa il totale, aggiungere una penalità non lo alza', () => {
        for (const buffs of multisets(BUFF_ALPHABET, 2)) {
            const base = combineSelectedBuffs(buffs, 0);
            for (const extra of BUFF_ALPHABET) {
                const next = combineSelectedBuffs([...buffs, extra], 0);
                if (extra.bonus > 0) expect(next, `+${JSON.stringify(extra)} a ${JSON.stringify(buffs)}`).toBeGreaterThanOrEqual(base);
                else expect(next, `${JSON.stringify(extra)} a ${JSON.stringify(buffs)}`).toBeLessThanOrEqual(base);
            }
        }
    });

    it('getBuffBonus / combineItemBonus filtrano per selettore e poi cumulano come combineSelectedBuffs', () => {
        const mk = (selector: Buff['selector'], type: BonusType, bonus: number) => ({ id: `${selector}${type}${bonus}`, name: 'x', selector, type, bonus }) as Buff;
        const buffs = [mk('attack', 'status', 1), mk('attack', 'status', 2), mk('attack', 'circumstance', 1), mk('attack', 'status', -1), mk('ac', 'status', 5)];
        // stato: +2 e -1 (best + worst si sommano: i due segni sono pool separati), circostanza +1; il buff 'ac' non c'entra
        expect(getBuffBonus(buffs, 'attack')).toBe(2 - 1 + 1);
        const cond: ConditionPenaltyParts = { status: -2, other: 0 };
        expect(getBuffBonus(buffs, 'attack', undefined, cond)).toBe(2 - 2 + 1);
        // rune di oggetto +1 contro buff di oggetto +2: vale +2
        const withItem = [...buffs, mk('attack', 'item', 2)];
        expect(combineItemBonus(1, withItem, 'attack')).toBe(getBuffBonus(withItem, 'attack'));
        expect(combineItemBonus(3, withItem, 'attack')).toBe(getBuffBonus(withItem, 'attack') + 1);
    });
});

// ── stackOptionalBonus: spunte opzionali contro i bonus già nel tiro ────────────────────────────────

const mod = (id: string, bonus: number, bonusType: string): OptionalRollModifier =>
    ({ id, name: id, bonus, bonusType, selectors: ['perception'], conditions: [], source: id });

describe('stackOptionalBonus: spunte contro i bonus già presenti', () => {
    const optionalAlphabet = ['status', 'circumstance', 'item', 'untyped'].flatMap(t => [-2, -1, 1, 2].map(v => mod(`${t}${v}`, v, t)));
    const existingAlphabet = ['status', 'circumstance', 'item'].flatMap(t => [-2, -1, 1, 2].map(v => ({ type: t as Typed, bonus: v, selector: 'perception' as const })));

    it('= totale cumulato con le spunte meno totale cumulato senza (tutte le combinazioni fino a 2 + 2)', () => {
        for (const used of multisets(optionalAlphabet, 2)) {
            for (const existing of multisets(existingAlphabet, 2)) {
                const asMods = (u: OptionalRollModifier[]) => u.map(m => ({ type: m.bonusType, value: m.bonus }));
                const ex = existing.map(e => ({ type: e.type as string, value: e.bonus }));
                const want = oracle([...ex, ...asMods(used)]) - oracle(ex);
                const got = stackOptionalBonus(used, 'perception', existing);
                if (got !== want) throw new Error(`used=${JSON.stringify(used.map(u => [u.bonusType, u.bonus]))} existing=${JSON.stringify(ex)}: ottenuto ${got}, atteso ${want}`);
            }
        }
    });

    it('un bonus esistente su un altro selettore non assorbe la spunta', () => {
        expect(stackOptionalBonus([mod('a', 1, 'status')], 'perception', [{ type: 'status', bonus: 1, selector: 'will' }])).toBe(1);
    });

    it('un buff con condizione (la spunta stessa) non assorbe il proprio tick', () => {
        expect(stackOptionalBonus([mod('a', 1, 'status')], 'perception', [{ type: 'status', bonus: 1, selector: 'perception', condition: 'vs fear' }])).toBe(1);
    });
});

// ── Casi fissi dei bug già chiusi ────────────────────────────────────────────────────────────────────

const bard = (level: number): Character => ({ ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level });
const buff = (selector: string, bonus: number, type: BonusType = 'status') => ({ id: `${selector}-${bonus}`, name: 'x', selector, bonus, type }) as unknown as Buff;

describe('casi fissi dei bug del cumulo', () => {
    it('B054: Inno di Coraggio (+1 stato) con Eroismo (+1 stato all\'attacco) = +1, non +2', () => {
        const heroism: Character = { ...bard(5), buffs: [buff('attack', 1)] };
        // l'Inno non è più offerto all'attacco (Eroismo assorbe lo stato); resta ai danni
        expect(getCourageousAnthemModifiers(heroism).map(m => m.selectors[0])).toEqual(['damage']);
        const inno = getCourageousAnthemModifiers(bard(5)).find(m => m.selectors[0] === 'attack')!;
        expect(stackOptionalBonus([inno], 'attack', heroism.buffs)).toBe(0);
        // senza Eroismo l'Inno vale +1; con un bonus di stato più basso (non esiste: min è +1) o di tipo diverso si somma
        expect(stackOptionalBonus([inno], 'attack', [])).toBe(1);
        expect(stackOptionalBonus([inno], 'attack', [buff('attack', 1, 'circumstance')])).toBe(1);
    });

    it('B053: un bonus di stato solo a Volontà non nasconde la spunta dell\'Inno per Tempra e Riflessi', () => {
        const willOnly: Character = { ...bard(5), buffs: [buff('will', 1)] };
        const mods = getCourageousAnthemSaveModifiers(willOnly);
        expect(mods).toHaveLength(1);
        expect(stackOptionalBonus(mods, 'will', willOnly.buffs)).toBe(0);
        expect(stackOptionalBonus(mods, 'reflex', willOnly.buffs)).toBe(1);
        expect(stackOptionalBonus(mods, 'fortitude', willOnly.buffs)).toBe(1);
    });

    it('B055: penalità di stato di condizione (Spaventato 2) + buff di stato -1 = -2, non -3; stato + circostanza si sommano', () => {
        const penalties = calculateConditionPenalties([{ id: 'frightened', value: 2 }]);
        const parts = getSavePenaltyParts('con', penalties);
        expect(parts.status).toBe(-2);
        expect(combineSelectedBuffs([{ type: 'status', bonus: -1 }], 0, parts)).toBe(-2);
        expect(combineSelectedBuffs([{ type: 'status', bonus: -3 }], 0, parts)).toBe(-3);
        expect(combineSelectedBuffs([{ type: 'circumstance', bonus: -1 }], 0, parts)).toBe(-3);
        // un bonus di stato +1 si somma alla penalità di stato (pool diversi: bonus e penalità)
        expect(combineSelectedBuffs([{ type: 'status', bonus: 1 }], 0, parts)).toBe(-1);
    });

    it('B058: Psiche scatenata (stato +6) con un buff di stato +1 ai danni = +6, non +7; con +8 vale +8', () => {
        expect(getSpellDamageBuffBonus([buff('damage', 1)], 6)).toBe(6);
        expect(getSpellDamageBuffBonus([buff('damage', 8)], 6)).toBe(8);
        expect(getSpellDamageBuffBonus([buff('damage', 1, 'circumstance')], 6)).toBe(7);
        expect(getSpellDamageBuffBonus([], 6)).toBe(6);
    });
});
