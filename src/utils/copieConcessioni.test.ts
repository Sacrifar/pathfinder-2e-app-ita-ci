import { beforeAll, describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getAlchemicalCraftingFormulaChoices, getAlchemicalCraftingFormulaOptions } from './alchemicalCraftingFormulas';
import { getCharacterActions } from './characterActions';
import { applyFeatSelection, openedFeatTarget } from './featSelection';
import { removeFeat } from './featActions';
import { getEffectiveFeats } from './featSlotUsage';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { getFeatChoiceValue, parseGrantedItems } from './featChoiceParsing';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
const def = (id: string) => getFeatById(id)!;
const slug = (f: CharacterFeat) => def(f.featId)?.id ?? f.featId;
const sheet = (name = 'Fighter', ancestry = 'Human') => calc({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName(name),
    ancestryId: ancestries.find(a => a.name === ancestry)!.id,
    variantRules: { freeArchetype: true, dualClass: true },
} as Character);
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const take = (c: Character, id: string, level: number, slotType: CharacterFeat['slotType'] = 'class', choices?: Record<string, string>) =>
    applyFeatSelection(c, { feat: def(id), level, slotType, choices, grantedItems: parseGrantedItems(def(id)),
        source: slotType === 'ancestry' || slotType === 'general' ? slotType : 'class' }, 0)!;
const index = (c: Character, id: string, bonus = false) => c.feats.findIndex(f => slug(f) === id && !!f.grantedBy === bonus);
const remove = (c: Character, id: string) => {
    const entryIndex = index(c, id);
    const target = openedFeatTarget(c, entryIndex)!;
    return removeFeat(c, { entryIndex, selectionType: target.pickerType!, selectionLevel: target.level, selectionSlotIndex: target.slotIndex }, id)!;
};
const pick = (c: Character, id: string, flag: string, value: string, granted = true) =>
    setFeatPlanChoice(c, index(c, id, granted), flag, value);
const active = (c: Character, id: string, level = c.level) => getEffectiveFeats({ ...c, level }).filter(f => slug(f) === id);
const multi = (c: Character, id: string) => take(c, 'multitalented', 9, 'ancestry', { multitalented: def(id).rawId! });
const boxes = (c: Character, i: number) => getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }, i);
const rogue = 'rogue-dedication', inventor = 'inventor-dedication', pirate = 'pirate-dedication';
const first = 'concealing-legerdemain', second = 'charlatan';

describe('copie con figlie', () => {
    it('Inventor rimane attivo al 9° e dopo due aperture anche con le figlie in ordine inverso', () => {
        const c = pick(multi(sheet(), inventor), inventor, 'innovation', 'armor');
        const both = pick(take(c, inventor, 4), inventor, 'innovation', 'weapon', false);
        for (const pg of [both, open(open({ ...both, feats: [...both.feats].reverse() }))]) {
            expect(active(pg, 'inventor', 9)).toMatchObject([{ level: 4 }]);
            expect(active(pg, inventor)).toMatchObject([{ level: 4, choices: expect.arrayContaining(['weapon']) }]);
        }
    });
    for (const level of [4, 12]) {
        it('Rogue, la copia manuale al ' + level + ' non lascia il suo talento', () => {
            const c = pick(multi(sheet(), rogue), rogue, 'skillFeat', first);
            const both = pick(take(c, rogue, level), rogue, 'skillFeat', second, false);
            const given = (pg: Character) => getEffectiveFeats(pg).filter(f => f.grantedBy === rogue).map(slug);
            expect.soft(given(both)).toEqual([level < 9 ? second : first]);
            for (const pg of [remove(both, rogue), take(both, 'fleet', level)]) {
                expect.soft(given(open(pg))).toEqual([first]);
                expect.soft(pg.feats.filter(f => f.grantedBy === rogue).map(slug)).toEqual([first]);
            }
        });
    }
    it('Pirate al 4° ha la sua Sapienza anche prima di Gray Corsair', () => {
        const c = take(take(sheet(), 'steel-falcon-dedication', 2), 'gray-corsair-training', 6);
        const both = take(pick(c, 'additional-lore', 'lore', 'Sailing'), pirate, 4);
        expect(active(both, 'additional-lore', 4)).toMatchObject([{ level: 4 }]);
        expect(both.feats.filter(f => f.grantedBy === pirate)).toHaveLength(2);
    });
    it('Guardiano, due reazioni omonime con testi e chiavi propri', () => {
        const ids = ['DYayudEG8sZRB3Ot', 'xdv75qkv5TOFlHmM'];
        const base = take(sheet('Guardian'), 'knight-vigilant-dedication', 2);
        const both = take(take(base, ids[0], 14), ids[1], 16);
        for (const pg of [both, open(both)]) {
            const actions = getCharacterActions(pg, 'en').filter(a => a.name.toLowerCase() === 'keep up the good fight');
            expect(actions.map(a => [a.cost, a.description])).toEqual(ids.map(id => ['reaction', def(id).description]));
            expect(new Set(actions.map(a => a.id)).size).toBe(2);
            expect(active(pg, def(ids[0]).id).map(f => f.featId)).toEqual(ids);
        }
        const legacy = open({ ...both, feats: both.feats.map(f => ids.includes(f.featId)
            ? { ...f, slotType: f.level === 16 ? 'archetype' : 'class', featId: def(ids[0]).id } : f) });
        expect(active(legacy, def(ids[0]).id).map(f => f.featId)).toEqual([ids[0]]);
        expect(legacy.feats.filter(f => slug(f) === def(ids[0]).id).map(f => f.featId)).toEqual([ids[0], ids[0]]);
    });
});

// Expected results are independent of grant resolution. Animal Accomplice's
// familiar has no ordinary Pet boxes. Alchemical Crafting keeps formula IDs.
const cases = [
    { id: inventor, child: 'inventor', flag: 'innovation', a: 'armor', b: 'weapon', levels: [4, 9, 12], at: 9 },
    { id: rogue, child: '', flag: 'skillFeat', a: first, b: second, levels: [4, 9, 12], at: 9 },
    { id: pirate, child: 'additional-lore', flag: 'lore', a: 'Sailing', b: 'Port Peril', levels: [4, 6, 8], at: 6 },
    { id: 'alchemist-dedication', child: 'alchemical-crafting', flag: 'alchemicalCraftingFormula1', a: 'A', b: 'B', levels: [4, 9, 12], at: 9 },
    { id: 'animal-accomplice', child: 'pet', flag: '', a: '', b: '', levels: [1, 3, 5], at: 3 },
];
for (const { id, child, flag, a, b, levels, at } of cases) {
    const source = at === 9 ? 'multitalented' : at === 6 ? 'gray-corsair-training' : 'ancestral-paragon';
    const grant = (c: Character) => at === 9 ? multi(c, id) : at === 6 ? take(c, source, at)
        : take(c, source, at, 'general', { ancestralParagon: id });
    const onChild = id === pirate || child === 'alchemical-crafting';
    const answer = (c: Character, bonus: boolean, value: string) => {
        if (!flag || !value) return c;
        const parent = c.feats[index(c, id, bonus)];
        const row = onChild ? c.feats.find(f => f.grantedBy === id && f.choiceParentId === parent.planChoiceId) : parent;
        expect(row, id).toBeDefined();
        return setFeatPlanChoice(c, c.feats.indexOf(row!), flag, value);
    };
    for (const level of levels) for (const grantFirst of [true, false]) {
        it(id + ' manuale al ' + level + (grantFirst ? ' dopo' : ' prima'), () => {
            const start = sheet('Fighter', at === 3 ? 'Gnome' : 'Human');
            const base = at === 6 ? take(start, 'steel-falcon-dedication', 2) : start;
            const manual = (c: Character) => take(c, id, level, 'archetype');
            const both = grantFirst ? manual(grant(base)) : grant(manual(base));
            const check = (pg: Character, given: string | null, taken: string | null, step: string) => {
                const copies = pg.feats.filter(f => slug(f) === id);
                // Removing the other copy restores exactly the standalone plan,
                // including the absence of links needed only to disambiguate it.
                if (copies.length === 1) {
                    const p = copies[0];
                    if (!onChild && (given || taken)) expect(p.planChoiceId).toMatch(new RegExp('^' + id + ':' + p.source + ':' + p.level + ':\\d+$'));
                    else expect(p.planChoiceId).toBeUndefined();
                    for (const f of pg.feats.filter(f => f.grantedBy === id)) expect(f.choiceParentId).toBe(p.planChoiceId);
                } else {
                    expect(copies).toHaveLength(2);
                    expect(copies.every(p => p.planChoiceId)).toBe(true);
                    expect(copies[0].planChoiceId).not.toBe(copies[1].planChoiceId);
                }
                for (let l = 1; l <= 20; l++) {
                    const bonus = given !== null && l >= at && (taken === null || at <= level);
                    const expected = bonus ? given : l >= level ? taken : null;
                    const rows = getEffectiveFeats({ ...pg, level: l });
                    const parents = rows.filter(f => slug(f) === id);
                    const children = rows.filter(f => f.grantedBy === id);
                    const parent = parents[0], row = onChild ? children[0] : parent;
                    const actual = flag && row && getFeatChoiceValue(row, def(row.featId), flag) || '';
                    const granted = child || expected;
                    const wanted = expected !== null && granted ? [granted] : [];
                    if (parents.length !== Number(expected !== null) || parent && (!!parent.grantedBy !== bonus
                        || parent.level !== (bonus ? at : level) || actual !== expected)
                        || children.length !== wanted.length || children.some(f => slug(f) !== granted
                            || f.choiceParentId !== parent?.planChoiceId || f.level !== parent.level)) {
                        throw Error(JSON.stringify({ step, l, expected, bonus, wanted, parents, children, plan: pg.feats }));
                    }
                }
            };
            if (flag) {
                const initial = grantFirst ? answer(grant(base), true, a) : answer(manual(base), false, b);
                const added = grantFirst ? manual(initial) : grant(initial);
                const expected = grantFirst ? a : b;
                const target = onChild ? child : id;
                const isNew = (f: CharacterFeat) => slug(f) === target && (onChild ? f.slotType === 'archetype' : !f.grantedBy) === grantFirst;
                // Old saves can have a blank row and no dynamic grant yet.
                const old = { ...added, level: 1, feats: added.feats.filter(f => id !== rogue || f.grantedBy !== rogue
                    || (f.slotType === 'archetype') !== grantFirst).map(f => isNew(f)
                    ? { ...f, choices: undefined, choiceMap: undefined } : f) };
                for (const pg of [added, open(old)]) {
                    check(pg, expected, expected, 'nuova senza risposta');
                    expect(getFeatChoiceValue(pg.feats.find(isNew)!, def(target), flag)).toBe(expected);
                    const changed = answer(pg, grantFirst, grantFirst ? b : a);
                    check(changed, b, a, 'modifica della prima dopo il prestito');
                    expect(getFeatChoiceValue(changed.feats.find(isNew)!, def(target), flag)).toBe(expected);
                }
            }
            for (const [given, taken] of [[a, a], [a, b], ['', '']]) {
                const c = answer(answer(both, true, given), false, taken);
                check(c, given, taken, 'inizio');
                const changed = answer(c, false, a === taken ? b : a);
                check(changed, given || a, a === taken ? b : a, 'modifica manuale');
                check(answer(c, true, b), b, taken || b, 'modifica concessa');
                check(remove(c, id), given, null, 'tolta manuale');
                check(remove(c, source), null, taken, 'tolta fonte');
                check(take(c, 'fleet', level, 'archetype'), given, null, 'sostituzione');
                const off = calc({ ...c, variantRules: { ...c.variantRules, freeArchetype: false } });
                check(off, given, null, 'spenta');
                check(calc({ ...off, variantRules: c.variantRules }), given, taken, 'riaccesa');
                check(calc({ ...calc({ ...c, level: 1 }), level: 20 }), given, taken, 'su e giù');
                const saved = open(c), twice = open(saved);
                check(twice, given, taken, 'riaperta');
                expect(twice.feats).toEqual(saved.feats);
            }
        }, 60000);
    }
}

it('Classe Doppia, due scelte allo stesso livello, cambia solo quella indicata', () => {
    const base = { ...sheet(), secondaryClassId: getClassIdByName('Wizard')! };
    const c = take(take(base, rogue, 4, 'secondClass', { skillFeat: first }), rogue, 4, 'class', { skillFeat: second });
    expect(active(c, first)).toHaveLength(1);
    expect(active(c, second)).toEqual([]);
    const off = calc({ ...c, variantRules: { ...c.variantRules, dualClass: false } });
    expect(active(off, second)).toHaveLength(1);
    expect(active(off, first)).toEqual([]);
    const back = calc({ ...open(off), variantRules: c.variantRules });
    expect(back.feats.filter(f => f.grantedBy === rogue)).toHaveLength(2);
    expect(active(back, first)).toHaveLength(1);
    expect(active(back, second)).toEqual([]);
});

it('due fonti e una copia a mano, la figlia superflua non copre il talento di un’altra fonte', () => {
    const base = pick(multi(take(sheet(), 'vigilante-dedication', 2), rogue), rogue, 'skillFeat', first);
    const two = take(base, 'social-purview', 10, 'class', { feat: rogue });
    expect(two.feats.filter(f => slug(f) === rogue)).toHaveLength(2);
    const three = take(two, rogue, 4, 'class', { skillFeat: second });
    expect(three.feats.filter(f => slug(f) === rogue)).toHaveLength(3);
    expect(active(three, second)).toHaveLength(1);
    const extra = take(three, 'general-training', 12, 'ancestry', { feat: first });
    expect(active(extra, first)).toMatchObject([{ level: 12, grantedBy: 'general-training' }]);
    expect(active(extra, first, 11)).toHaveLength(0);
    const earlier = take(two, 'general-training', 12, 'ancestry', { feat: first });
    expect(active(earlier, first)).toMatchObject([{ level: 9 }]);
    const replay = take(earlier, rogue, 4, 'class', { skillFeat: second });
    expect(active(replay, first)).toMatchObject([{ level: 12, grantedBy: 'general-training' }]);
    const back = remove(open(three), rogue);
    expect(active(back, first)).toMatchObject([{ level: 9 }]);
    expect(active(remove(back, 'multitalented'), first)).toMatchObject([{ level: 10 }]);
});

const thievery = 'system.skills.thievery.rank';
it('tre copie, eredita dalla più bassa con risposta dando precedenza alle attive', () => {
    const base = sheet();
    const feats: CharacterFeat[] = [
        { featId: inventor, level: 12, source: 'class', slotType: 'class', choices: ['weapon'] },
        { featId: def(inventor).rawId!, level: 6, source: 'class', slotType: 'archetype', choices: ['armor'] },
        { featId: inventor, level: 4, source: 'class', slotType: 'class' },
    ];
    for (const freeArchetype of [true, false]) for (const level of [20, 1]) {
        const pg = open({ ...base, level, feats, variantRules: { ...base.variantRules, freeArchetype } });
        expect(active(pg, inventor, 4)).toMatchObject([{ level: 4, choices: [freeArchetype ? 'armor' : 'weapon'] }]);
    }
});

it('Rogue al 4° eredita da Multitalented sia Thievery sia Concealing Legerdemain', () => {
    const source = pick(pick(multi(sheet(), rogue), rogue, 'rogueDedication', thievery), rogue, 'skillFeat', first);
    for (const c of [source, open(source)]) {
        const pg = take({ ...c, level: 4 }, rogue, 4);
        expect(pg.skills.find(s => s.name === 'Thievery')?.proficiency).toBe('trained');
        expect(active(pg, first)).toMatchObject([{ level: 4 }]);
        expect(active(pg, first, 3)).toEqual([]);
    }
});

it('Rogue, la copia superflua offre gli stessi talenti di abilità della copia da sola', () => {
    const manual = (c: Character) => take(c, rogue, 12, 'class', { rogueDedication: thievery });
    const menu = (c: Character) => boxes(c, index(c, rogue)).find(q => q.id.endsWith('-skillFeat'))!;
    const options = (c: Character) => menu(c).options.map(o => def(o.value).id).sort();
    const base = sheet();
    const alone = manual(base);
    const both = manual(pick(multi(base, rogue), rogue, 'rogueDedication', 'system.skills.stealth.rank'));
    const altered = pick(both, rogue, 'rogueDedication', thievery);
    const restored = pick(altered, rogue, 'rogueDedication', 'system.skills.stealth.rank');
    for (const level of [12, 20, 4]) {
        const expected = options(calc({ ...alone, level }));
        expect(expected).toEqual(expect.arrayContaining(['assurance', 'dirty-trick', 'pickpocket', 'subtle-theft']));
        for (const pg of [calc({ ...both, level }), open({ ...restored, level })]) {
            expect(options(pg)).toEqual(expected);
            const changed = menu(both).select(pg, 'pickpocket');
            expect(active(changed, 'pickpocket', 12)).toEqual([]);
            expect(active(remove(changed, 'multitalented'), 'pickpocket', 12)).toMatchObject([{ level: 12 }]);
        }
    }
});

it('Rogue, anche la casella superflua offre la scelta dell’altra copia e conserva le risposte parziali', () => {
    const base = { ...sheet(), manualSkillTraining: ['Athletics', 'Deception', 'Arcana'] };
    const c = take(pick(multi(base, rogue), rogue, 'skillFeat', 'quick-jump'), rogue, 12, 'class', { skill: 'stealth' });
    const manual = c.feats[index(c, rogue)];
    expect(getFeatChoiceValue(manual, def(rogue), 'skillFeat')).toBeFalsy();
    const box = boxes(c, index(c, rogue)).find(q => q.id.endsWith('-skillFeat'))!;
    expect(box.optional).toBe(true);
    expect(box.options.some(o => def(o.value)?.id === 'quick-jump')).toBe(true);
    const changed = box.select(c, second);
    expect(active(changed, 'quick-jump')).toHaveLength(1);
    expect(active(remove(changed, 'multitalented'), second)).toHaveLength(1);
});

it('Alchemical Crafting legge le formule della copia efficace', () => {
    const id = 'alchemist-dedication', flag = 'alchemicalCraftingFormula1';
    const c = take(multi(sheet(), id), id, 4);
    const pg = calc({ ...c, feats: c.feats.map(f => f.grantedBy === id
        ? { ...f, choiceMap: { [flag]: f.level === 4 ? 'A' : 'B' } } : f) });
    expect(getAlchemicalCraftingFormulaChoices(pg)[0]).toBe('A');
    expect(getAlchemicalCraftingFormulaChoices(remove(pg, id))[0]).toBe('B');
});

it('Pirate, entrambe le Sapienze vuote sono modificabili e solo quella efficace è richiesta', () => {
    const c = take(take(take(sheet(), 'steel-falcon-dedication', 2), 'gray-corsair-training', 6), pirate, 4);
    const questions = (pg: Character) => pg.feats.flatMap((f, i) => f.grantedBy === pirate ? boxes(pg, i) : [])
        .sort((a, b) => a.level - b.level);
    const pair = questions(c);
    expect(pair.map(q => [q.level, !!q.optional, q.value])).toEqual([[4, false, ''], [6, true, '']]);
    const changed = pair[1].select(c, 'Sailing');
    expect(questions(changed).map(q => q.value)).toEqual(['Sailing', 'Sailing']);
    const separate = questions(changed)[0].select(changed, 'Mining');
    expect(questions(open(separate)).map(q => q.value)).toEqual(['Mining', 'Sailing']);
    expect(active(separate, 'additional-lore')).toMatchObject([{ level: 4, choices: ['Mining'] }]);
});

it('togliere una copia non completa le formule parziali dell’altra, anche se sono nel libro', () => {
    const id = 'alchemist-dedication';
    const c = take(multi(sheet(), id), id, 4);
    const [a, b] = getAlchemicalCraftingFormulaOptions(c).slice(0, 2).map(item => item.id);
    const pg = calc({ ...c, formulas: [a, b], feats: c.feats.map(f => f.grantedBy !== id ? f
        : { ...f, choiceMap: f.level === 4 ? { alchemicalCraftingFormula1: a } : { alchemicalCraftingFormula2: b } }) });
    const left = remove(pg, id);
    expect(left.formulas).toEqual([a, b]);
    expect(getAlchemicalCraftingFormulaChoices(left)).toEqual(['', b, '', '']);
});

it('vecchie figlie senza chiave al livello sbagliato, anche con una sola risposta', () => {
    const base = sheet();
    const rows: CharacterFeat[] = [
        { featId: 'multitalented', level: 9, source: 'ancestry', slotType: 'ancestry', choiceMap: { multitalented: rogue } },
        { featId: rogue, level: 9, source: 'bonus', slotType: 'ancestry', grantedBy: 'multitalented', choiceMap: { skillFeat: first } },
        { featId: def(rogue).rawId!, level: 4, source: 'class', slotType: 'class', choiceMap: { skillFeat: second } },
        { featId: first, level: 4, source: 'bonus', slotType: 'class', grantedBy: rogue },
    ];
    for (const feats of [rows, [...rows, { ...rows[3], featId: second, level: 9 }]]) {
        const c = open({ ...base, feats });
        expect(open(c).feats).toEqual(c.feats);
        expect(active(c, second)).toMatchObject([{ level: 4 }]);
        expect(active(c, first)).toHaveLength(0);
        expect(active(remove(c, rogue), first)).toMatchObject([{ level: 9 }]);
    }
});

it('due Sapienze storiche sulla stessa copia tornano una per genitore senza perdere risposte', () => {
    const base = take(take(take(sheet(), 'steel-falcon-dedication', 2), 'gray-corsair-training', 6), pirate, 4);
    let subject = 0;
    const feats = base.feats.map(({ planChoiceId: _key, choiceParentId: _parent, ...f }) =>
        f.grantedBy !== pirate ? f : { ...f, level: 6, choices: [++subject === 1 ? 'Sailing' : 'Mining'] });
    const c = open({ ...base, feats });
    expect(c.feats.filter(f => f.grantedBy === pirate)).toHaveLength(2);
    expect(active(c, 'additional-lore')).toMatchObject([{ level: 4, choices: ['Mining'] }]);
    expect(active(remove(c, pirate), 'additional-lore')).toMatchObject([{ level: 6, choices: ['Sailing'] }]);
    expect(open(c).feats).toEqual(c.feats);
});

it('Linguist eredita per posizione, Hellbreaker per materia anche a ordine inverso', () => {
    for (const [id, child, expected] of [['linguist-dedication', 'multilingual', ['Elven', 'Dwarven']],
        ['hellbreaker-dedication', 'additional-lore', ['Devil', 'Hellknight']]] as const) {
        const c = take(take(sheet(), id, 2), id, 4, 'archetype');
        let i = 0;
        const feats = c.feats.map(f => f.grantedBy === id && f.level === 2 && child === 'multilingual'
            ? { ...f, choices: [expected[i++]] } : f);
        const pg = open({ ...c, feats: [...feats.filter(f => f.level === 2), ...feats.filter(f => f.level !== 2).reverse()] });
        const answers = (level: number) => pg.feats.filter(f => f.grantedBy === id && f.level === level).map(f => f.choices?.[0]);
        expect(answers(2)).toEqual(expected);
        expect(answers(4)).toEqual(child === 'multilingual' ? expected : [...expected].reverse());
        expect(active(pg, child)).toHaveLength(2);
        expect(open(pg).feats).toEqual(pg.feats);
    }
});

for (const [id, child, skill] of [['student-of-water', 'underwater-marauder', 'athletics'],
    ['raging-intimidation', 'intimidating-glare', 'intimidation'], ["stonemason's-eye", 'specialty-crafting', 'crafting'],
    ['gildedsoul', 'courtly-graces', 'society']]) {
    it(id + ', due genitori al 2° e 4°, entrambe le figlie al 7°', () => {
        const base = { ...sheet('Rogue'), skillIncreases: { 7: skill } };
        const c = take(take(base, id, 2, 'archetype'), id, 4);
        const saved = open({ ...c, feats: c.feats.map(f => ({ ...f, choiceParentId: undefined, planChoiceId: undefined })) });
        expect(open(saved).feats).toEqual(saved.feats);
        const children = saved.feats.filter(f => slug(f) === child);
        expect(children.map(f => f.level)).toEqual([7, 7]);
        expect(new Set(children.map(f => f.choiceParentId)).size).toBe(2);
        expect(active(saved, child)).toMatchObject([{ slotType: 'archetype' }]);
        const off = calc({ ...saved, variantRules: { ...saved.variantRules, freeArchetype: false } });
        expect(active(off, child, 6)).toHaveLength(0);
        expect(active(off, child)).toMatchObject([{ slotType: 'class' }]);
    });
}

it('Battle Creed mantiene due legami distinti anche riaprendo una scheda con entrambe le figlie', () => {
    const id = 'battle-harbinger-dedication';
    const base = sheet('Cleric');
    const before = calc({ ...base, classSpecializationId: 'doctrine_battle_creed' });
    const withBoth = take(before, id, 4, 'archetype', { skill: 'acrobatics' });
    const saved = open(withBoth);
    const parents = saved.feats.filter(f => slug(f) === id);
    const children = saved.feats.filter(f => f.grantedBy === id);
    expect(children).toHaveLength(2);
    for (const p of parents) expect(children.filter(f => f.choiceParentId === p.planChoiceId)).toMatchObject([{ level: p.level }]);
    expect(active(saved, 'toughness')).toMatchObject([{ level: 2 }]);
    expect(open(saved).feats).toEqual(saved.feats);
    expect(active(calc({ ...saved, classSpecializationId: 'doctrine_warpriest' }), 'toughness')).toMatchObject([{ level: 4 }]);
});

it('cambiando Dedizione al salire di livello cambia anche la Sapienza efficace', () => {
    // The lower archetype pick needs its Dedication. Its independent copy works meanwhile.
    const id = 'gray-corsair-training';
    const c = take(take(take(sheet(), 'steel-falcon-dedication', 12), id, 6), 'ancestral-paragon', 9, 'general', { ancestralParagon: id });
    const at = (level: number) => active(calc({ ...c, level }), pirate);
    expect(at(8)).toHaveLength(0);
    expect(at(9)).toMatchObject([{ level: 9 }]);
    expect(at(12)).toMatchObject([{ level: 6 }]);
    expect(active(c, 'additional-lore', 9)).toMatchObject([{ level: 9 }]);
    expect(active(c, 'additional-lore', 12)).toMatchObject([{ level: 6 }]);
});

for (const seed of [1, 3, 77, 2024]) {
    it('sequenze di due copie e rimozione, seme ' + seed, async () => {
        const base = sheet();
        const actions = fc.array(fc.constantFrom('riapri', 'giù', 'su', 'variante', 'manuale', 'concessa'), { minLength: 2, maxLength: 8 });
        await fc.assert(fc.property(fc.constantFrom(4, 9, 12), fc.boolean(), fc.boolean(), actions, (level, reverse, blank, steps) => {
            const manual = (c: Character, skillFeat: string) => pick(take(c, rogue, level, 'archetype'), rogue, 'skillFeat', skillFeat, false);
            const bonus = (c: Character, value: string) => pick(multi(c, rogue), rogue, 'skillFeat', value);
            const start = reverse ? bonus(base, first) : manual(base, second);
            let c = reverse ? blank ? take(start, rogue, level, 'archetype') : manual(start, second)
                : blank ? multi(start, rogue) : bonus(start, first);
            let a = blank && !reverse ? second : first, b = blank && reverse ? first : second;
            const answer = (granted: boolean) => getFeatChoiceValue(c.feats[index(c, rogue, granted)], def(rogue), 'skillFeat');
            expect([answer(true), answer(false)]).toEqual([a, b]);
            for (const step of steps) {
                if (step === 'riapri') c = open(c);
                else if (step === 'variante') c = calc({ ...c, variantRules: { ...c.variantRules, freeArchetype: !c.variantRules?.freeArchetype } });
                else if (step === 'manuale') c = pick(c, rogue, 'skillFeat', b = b === second ? 'battle-medicine' : second, false);
                else if (step === 'concessa') c = pick(c, rogue, 'skillFeat', a = a === first ? 'quick-jump' : first);
                else c = calc({ ...c, level: step === 'giù' ? 3 : 20 });
            }
            // Compare the entire saved sheet including ownership after normalizing IDs on open.
            const view = (pg: Character) => {
                const normalized = open({ ...pg, level: c.level, variantRules: c.variantRules });
                // Only the historical array index in a key changes when another
                // slot has been removed. Resolve each link to its current index.
                const key = (k?: string) => k?.replace(/:\d+$/, ':' + normalized.feats.findIndex(f => f.planChoiceId === k));
                return JSON.parse(JSON.stringify({ ...normalized, feats: normalized.feats.map(f => ({
                    ...f, planChoiceId: key(f.planChoiceId), choiceParentId: key(f.choiceParentId),
                })) }));
            };
            // Only a player edit creates a permanent key. A standalone inherited
            // answer has the same data but no parent link to disambiguate.
            const standalone = (pg: Character, inherited: boolean) => inherited ? { ...pg, feats: pg.feats.map(f => {
                if (slug(f) === rogue) return { ...f, planChoiceId: undefined };
                return f.grantedBy === rogue ? { ...f, choiceParentId: undefined } : f;
            }) } : pg;
            expect(view(remove(c, rogue))).toEqual(view(standalone(bonus(base, a), blank && !reverse && !steps.includes('concessa'))));
            expect(view(remove(c, 'multitalented'))).toEqual(view(standalone(manual(base, b), blank && reverse && !steps.includes('manuale'))));
        }), { seed, numRuns: 12, endOnFailure: true });
    }, 60000);
}

for (const [id, child] of [['cunning-trickster-mask', 'conceal-spell'], ['jalmeri-heavenseeker-dedication', 'qi-spells'],
    ['emissary-familiar', 'pet']]) {
    it(id + ', il predicato ignora l’altra concessione', () => {
        const c = take(take(sheet(), id, 20, 'archetype'), id, 20);
        const pg = open({ ...c, feats: c.feats.map(f => slug(f) === id ? { ...f, customSlot: true } : f) });
        expect(pg.feats.filter(f => f.grantedBy === id).map(slug)).toEqual([child, child]);
        expect(active(pg, child)).toHaveLength(1);
        expect(active(calc({ ...pg, variantRules: { ...pg.variantRules, freeArchetype: false } }), child)).toMatchObject([{ slotType: 'class' }]);
    });
}
