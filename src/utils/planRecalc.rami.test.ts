/**
 * La memoria dei rami (una copia alla volta) deve reggere una scheda piena di copie superflue: oltre il suo limite ogni lettura
 * delle caselle rifaceva tutti i ricalcoli. Si contano i ricalcoli, non i tempi.
 */
import { afterEach, beforeAll, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { planLabels } from '../audit/backgroundHeritageLib';
import * as recalc from './characterRecalculator';
import { getFeatPlanChoices } from './featPlanChoices';
import { getRedundantFeats } from './featSlotUsage';
import { resetPlanRecalcMemo } from './planRecalc';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => { vi.restoreAllMocks(); resetPlanRecalcMemo(); });

const DOUBLED = ['pirate-dedication', 'inventor-dedication', 'wrestler-dedication', 'marshal-dedication', 'druid-dedication',
    'oracle-dedication', 'champion-dedication', 'bard-dedication', 'rogue-dedication', 'alchemist-dedication', 'ranger-dedication',
    'cleric-dedication', 'monk-dedication'];

const sheet = (feats: string[]) => recalc.recalculateCharacter({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    feats: feats.flatMap((featId, i) => [2, 4].map(first => ({
        featId, level: first + (i % 8) * 2, source: 'class', slotType: 'class',
    }) as CharacterFeat)),
} as Character);

const read = (c: Character) => getFeatPlanChoices(c, planLabels('it'));
const branchBuilds = (spy: { mock: { calls: unknown[][] } }) =>
    spy.mock.calls.filter(call => (call[1] as { grantsResolved?: boolean } | undefined)?.grantsResolved).length;

it('tredici talenti in doppia copia: dopo la prima lettura le caselle non ricalcolano più niente', () => {
    const pg = sheet(DOUBLED);
    expect(getRedundantFeats(pg.feats).size).toBeGreaterThanOrEqual(13);
    resetPlanRecalcMemo();
    const spy = vi.spyOn(recalc, 'recalculateCharacter');
    const first = read(pg);
    expect(branchBuilds(spy), 'la scheda deve chiedere più rami di quanti ne teneva la memoria').toBeGreaterThan(24);
    for (let i = 0; i < 3; i++) {
        spy.mockClear();
        expect(JSON.stringify(read(structuredClone(pg)))).toBe(JSON.stringify(first));
        expect([branchBuilds(spy), spy.mock.calls.length], 'lettura ' + (i + 2)).toEqual([0, 0]);
    }
});

it('dopo una scheda senza copie la memoria torna stretta: non trattiene tutti i rami di quella piena', () => {
    const heavy = sheet(DOUBLED);
    read(heavy);
    read(sheet([]));
    const spy = vi.spyOn(recalc, 'recalculateCharacter');
    read(structuredClone(heavy));
    expect(branchBuilds(spy)).toBeGreaterThan(0);
});

it('dopo una scheda piena di copie, una con due sole copie continua a non ricalcolare', () => {
    read(sheet(DOUBLED));
    const small = sheet(DOUBLED.slice(0, 1));
    const first = read(small);
    const spy = vi.spyOn(recalc, 'recalculateCharacter');
    expect(JSON.stringify(read(structuredClone(small)))).toBe(JSON.stringify(first));
    expect(branchBuilds(spy)).toBe(0);
});
