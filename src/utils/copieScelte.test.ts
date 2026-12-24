import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import * as recalc from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getDedicationSpellcasting } from './dedicationSpellcasting';
import { getEffectiveFeats } from './featSlotUsage';
import { parseGrantedItems } from './featChoiceParsing';
import { applyFeatSelection } from './featSelection';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: k => k, getName: e => e.name };
const calc = recalc.recalculateCharacter;
const def = (id: string) => getFeatById(id)!;
const sheet = () => calc({ ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === 'Human')!.id });
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const take = (c: Character, id: string, level: number, choices?: Record<string, string>) => {
    const source = id === 'multitalented' ? 'ancestry' : 'class';
    return applyFeatSelection(c, { feat: def(id), source, level, slotType: source, choices, grantedItems: parseGrantedItems(def(id)) }, 0)!;
};
const multi = (c: Character, id: string) => take(c, 'multitalented', 9, { multitalented: def(id).rawId! });
const copies = (c: Character, id: string) => c.feats.filter(f => def(f.featId) === def(id));
const answer = (c: Character, id: string, flag: string, value: string) =>
    setFeatPlanChoice(c, c.feats.indexOf(copies(c, id)[0]), flag, value);
const boxes = (c: Character, entry: CharacterFeat) => getFeatPlanChoices(c, labels, c.feats.indexOf(entry));
const sorcerer = 'sorcerer-dedication';

afterEach(() => {
    vi.restoreAllMocks();
    resetPlanRecalcMemo();
});

for (const manualFirst of [true, false]) for (const level of [4, 9, 14]) {
    it('Aberrant al ' + level + (manualFirst ? ' prima' : ' dopo') + ' di Multitalented', () => {
        const manual = (c: Character) => take(c, sorcerer, level);
        const grant = (c: Character) => multi(c, sorcerer);
        const one = answer((manualFirst ? manual : grant)(sheet()), sorcerer, 'bloodline', 'aberrant');
        // A manual pick already in play covers a later grant at selection.
        // Also exercise saved sheets which really contain both rows in that order.
        const both = manualFirst && level <= 9
            ? calc({ ...one, feats: [...one.feats, ...grant(sheet()).feats.filter(f => f.level === 9)] })
            : (manualFirst ? grant : manual)(one);
        const old = { ...both, feats: both.feats.map(f => def(f.featId) === def(sorcerer) && !!f.grantedBy === manualFirst
            ? { ...f, choices: undefined, choiceMap: undefined, planChoiceId: undefined } : f) };
        for (const c of [both, open(old), open(open(both)), calc({ ...open({ ...old, level: 1 }), level: 20 })]) {
            expect(getDedicationSpellcasting(c)?.tradition).toBe('occult');
            expect(c.skills.filter(s => s.proficiency === 'trained').map(s => s.name)).toEqual(expect.arrayContaining(['Intimidation', 'Occultism']));
            expect(copies(c, sorcerer).map(f => f.choices)).toEqual([['aberrant'], ['aberrant']]);
            expect(getEffectiveFeats(c).filter(f => def(f.featId) === def(sorcerer))).toMatchObject([{ level: Math.min(9, level) }]);
            expect(copies(c, sorcerer).flatMap(f => boxes(c, f)).filter(b => !b.optional && !b.value)).toEqual([]);
        }
    });
}

for (const [id, flag, value, skill, other] of [
    ['swashbuckler-dedication', 'swashbucklersStyle', 'braggart', 'intimidation', 'fencer'],
    ['thaumaturge-dedication', 'implement', 'amulet', 'occultism', 'wand'],
]) {
    it(id + ' distingue l’importazione automatica dalla scelta parziale', () => {
        const source = answer(answer(multi(sheet(), id), id, flag, value), id, 'skill', skill);
        const both = take(source, id, 4);
        const legacy = { ...both, feats: both.feats.map(f => f.level === 4
            ? { ...f, choices: [value], choiceMap: { [flag]: value } } : f) };
        for (const c of [both, open(legacy), open(open(both))]) {
            expect(copies(c, id).map(f => f.choices)).toEqual([[value, skill], [value, skill]]);
            expect(boxes(c, copies(c, id)[1]).filter(b => !b.value)).toEqual([]);
        }
        for (const choices of [{ [flag]: other }, { [id + '_' + flag + '_0']: value }]) {
            const partial = open(take(source, id, 4, choices));
            expect(copies(partial, id)[1].choices).toEqual(Object.values(choices));
        }
        const onlySkill = { ...both, feats: both.feats.map(f => f.level === 4
            ? { ...f, choices: ['', skill], choiceMap: { [id + '_skill_1']: skill } } : f) };
        expect(copies(open(onlySkill), id)[1].choices).toEqual(['', skill]);
        const flagsOnly = { ...both, feats: both.feats.map(f => def(f.featId) === def(id)
            ? { ...f, choices: undefined, choiceMap: { [flag]: value } } : f) };
        expect(copies(open(flagsOnly), id).map(f => f.choices)).toEqual([[value], [value]]);
    });
}

for (const [id, first, second] of [
    ['marshal-dedication', 'intimidation-trained', 'diplomacy-trained'],
    ['druid-dedication', 'animal', 'animal'],
    ['oracle-dedication', 'battle', 'battle'],
    [sorcerer, 'aberrant', 'aberrant'],
]) {
    it(id + ' al 14° ha le stesse caselle e opzioni della copia da sola', () => {
        const earlier: CharacterFeat = { featId: id, level: 8, source: 'class', choices: [first] };
        const later: CharacterFeat = { ...earlier, featId: def(id).rawId!, level: 14, choices: [second] };
        const menu = (c: Character) => boxes(c, copies(c, id).find(f => f.level === 14)!)
            .map(b => [b.prompt, b.value, b.options.map(o => o.value)]);
        const base = sheet();
        const alone = menu(calc({ ...base, feats: [later] }));
        expect(alone.length).toBeGreaterThan(0);
        const both = calc({ ...base, feats: [earlier, later] });
        expect(menu(both)).toEqual(alone);
        expect(menu(open(both))).toEqual(alone);
    });
}

it('due Dedizioni doppie condividono i ricalcoli a parità di ramo e livello', () => {
    const pg = calc({ ...sheet(), feats: ['pirate-dedication', 'inventor-dedication'].flatMap((featId, i) =>
        [4, 12].map(level => ({ featId, level: level + i * 2, source: 'class' as const, slotType: 'class' as const }))) });
    resetPlanRecalcMemo();
    const spy = vi.spyOn(recalc, 'recalculateCharacter');
    const slots = getFeatPlanChoices(pg, labels);
    const builds = spy.mock.calls.filter(([, opts]) => opts?.grantsResolved).map(([c]) => JSON.stringify([c.level, c.feats]));
    expect(slots.length).toBeGreaterThan(0);
    expect(builds.length).toBe(new Set(builds).size);
    spy.mockClear();
    expect(JSON.stringify(getFeatPlanChoices(structuredClone(pg), labels))).toBe(JSON.stringify(slots));
    expect(spy).not.toHaveBeenCalled();
});
