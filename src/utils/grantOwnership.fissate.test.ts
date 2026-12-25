import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById, getFeats, getHeritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyFeatSelection, openedFeatTarget } from './featSelection';
import { removeFeat } from './featActions';
import { setFeatPlanChoice } from './featPlanChoices';
import { getFeatChoiceValue, parseGrantedItems } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { getAdoptedAncestrySlugs } from './originGrants';
import { resetPlanRecalcMemo } from './planRecalc';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => resetPlanRecalcMemo());

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const def = (id: string) => getFeatById(id)!;
const slug = (f: CharacterFeat) => def(f.featId)?.id ?? f.featId;
const sheet = (ancestry: string, heritage?: string) => calc({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === ancestry)!.id,
    ...(heritage ? { heritageId: getHeritages().find(h => h.name === heritage)!.id } : {}),
    variantRules: { freeArchetype: true },
} as Character);
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const take = (c: Character, id: string, level: number, slotType: CharacterFeat['slotType']) =>
    applyFeatSelection(c, { feat: def(id), level, slotType, source: slotType as CharacterFeat['source'], grantedItems: parseGrantedItems(def(id)) }, 0)!;
const copies = (c: Character, id: string, bonus?: boolean) => c.feats.filter(f => slug(f) === id && (bonus === undefined || !!f.grantedBy === bonus));
const answer = (c: Character, id: string, flag: string, value: string, bonus: boolean, nth = 0) =>
    setFeatPlanChoice(c, c.feats.indexOf(copies(c, id, bonus)[nth]), flag, value);
const held = (f: CharacterFeat, flag: string) => getFeatChoiceValue(f, def(f.featId), flag) || '';
const values = (c: Character, id: string, flag: string, bonus: boolean) => copies(c, id, bonus).map(f => held(f, flag));
/** Come le schede salvate prima delle scelte fissate: la copia concessa c'è, senza la scelta */
const blank = (c: Character, id: string, nth?: number) => ({ ...c, feats: c.feats.map(f => slug(f) === id && f.grantedBy
    && (nth === undefined || copies(c, id, true).indexOf(f) === nth) ? { ...f, choices: undefined, choiceMap: undefined } : f) });
/** La copia concessa salvata con la risposta presa dalla copia a mano (il difetto) */
const spoiled = (c: Character, id: string, nth?: number) => {
    const manual = copies(c, id, false)[0];
    return { ...c, feats: c.feats.map(f => slug(f) === id && f.grantedBy && (nth === undefined || copies(c, id, true).indexOf(f) === nth)
        ? { ...f, choices: manual.choices?.slice(), choiceMap: { ...manual.choiceMap } } : f) };
};
/** Stessa scheda con gli slug al posto dei _id */
const slugs = (c: Character) => ({ ...c, feats: c.feats.map(f => ({ ...f, featId: slug(f) })) });
/** Ogni strada: il ricalcolo, la riapertura due volte, giù al 1° e ritorno, e la stessa scheda con gli slug */
const roads = (c: Character) => {
    const low = open({ ...c, level: 1 });
    return [calc(c), open(c), open(open(c)), calc({ ...low, level: 20 }), open({ ...low, level: 20 }), open(slugs(c))];
};

const runtsage = () => take(sheet('Hobgoblin'), byName('Runtsage').id, 5, 'ancestry');
const existence = () => take(take(sheet('Human'), 'stonebound-dedication', 2, 'archetype'), byName('Elemental Existence').id, 4, 'archetype');
const seasong = () => take(sheet('Merfolk'), byName('Seasong').id, 1, 'ancestry');
const weaver = () => take(sheet('Anadi'), byName('Web Weaver').id, 1, 'ancestry');

const FIXED = [
    { title: 'Runtsage', base: runtsage, id: 'adopted-ancestry', flag: 'ancestry', preset: 'goblin', other: 'elf', level: 7, slot: 'general' as const },
    { title: 'Elemental Existence', base: existence, id: 'adopted-ancestry', flag: 'ancestry', preset: 'oread', other: 'elf', level: 7, slot: 'general' as const },
    { title: 'Seasong', base: seasong, id: 'virtuosic-performer', flag: 'performanceType', preset: 'singing', other: 'acting', level: 4, slot: 'skill' as const },
    { title: 'Web Weaver', base: weaver, id: 'specialty-crafting', flag: 'specialtyCrafting', preset: 'weaving', other: 'alchemy', level: 4, slot: 'skill' as const },
];

describe('scelta fissata dal concedente', () => {
    for (const { title, base, id, flag, preset, other, level, slot } of FIXED) {
        const manual = (c: Character) => answer(take(c, id, level, slot), id, flag, other, false);

        it(title + ': la copia concessa vuota resta sul valore fissato quando quella a mano risponde altro', () => {
            const old = manual(blank(base(), id));
            for (const pg of roads(old)) {
                expect(values(pg, id, flag, true)).toEqual([preset]);
                expect(values(pg, id, flag, false)).toEqual([other]);
                expect(getEffectiveFeats(pg).filter(f => slug(f) === id).map(f => held(f, flag))).toEqual([preset]);
            }
        });

        it(title + ': la scheda salvata col valore sbagliato torna al fissato e la copia a mano non si tocca', () => {
            const saved = spoiled(manual(base()), id);
            for (const pg of roads(saved)) {
                expect(values(pg, id, flag, true)).toEqual([preset]);
                expect(values(pg, id, flag, false)).toEqual([other]);
            }
        });

        it(title + ': togli la copia a mano e riprendila, la concessa resta fissata', () => {
            const both = manual(blank(base(), id));
            const index = both.feats.indexOf(copies(both, id, false)[0]);
            const target = openedFeatTarget(both, index)!;
            const gone = removeFeat(both, { entryIndex: index, selectionType: target.pickerType!, selectionLevel: target.level, selectionSlotIndex: target.slotIndex }, id)!;
            expect(values(gone, id, flag, true)).toEqual([preset]);
            expect(copies(gone, id, false)).toEqual([]);
            for (const pg of roads(manual(gone))) {
                expect(values(pg, id, flag, true)).toEqual([preset]);
                expect(values(pg, id, flag, false)).toEqual([other]);
            }
        });

        it(title + ': una risposta propria diversa da tutte le altre copie resta', () => {
            const own = id === 'adopted-ancestry' ? 'dwarf' : id === 'virtuosic-performer' ? 'dance' : 'bookmaking';
            const mine = answer(manual(base()), id, flag, own, true);
            for (const pg of roads(mine)) {
                expect(values(pg, id, flag, true)).toEqual([own]);
                expect(values(pg, id, flag, false)).toEqual([other]);
            }
        });
    }

    // Il giocatore ha cambiato la casella della copia concessa, poi prende il talento a mano senza rispondere: l'eredità porta la sua
    // risposta sulla copia a mano e quella concessa torna al fissato, nello stesso ricalcolo
    for (const { title, base, id, flag, preset, other, level, slot } of FIXED) {
        it(title + ': concessa cambiata dal giocatore, poi copia a mano vuota: a posto subito, un secondo ricalcolo non cambia nulla', () => {
            const changed = answer(base(), id, flag, other, true);
            expect(values(changed, id, flag, true)).toEqual([other]);
            for (const start of [changed, open(changed), slugs(changed)]) {
                const taken = take(start, id, level, slot);
                expect([values(taken, id, flag, true), values(taken, id, flag, false)]).toEqual([[preset], [other]]);
                expect(calc(taken).feats).toEqual(taken.feats);
                for (const pg of roads(taken)) expect([values(pg, id, flag, true), values(pg, id, flag, false)]).toEqual([[preset], [other]]);
            }
        });
    }

    it('due talenti che concedono, uno salvato con la scelta fissata dell\'altro e l\'altro vuoto: a posto in un ricalcolo', () => {
        // Runtsage prima: la copia dell'altro al 4° coprirebbe la sua
        const both = take(take(take(sheet('Human'), byName('Runtsage').id, 5, 'ancestry'), 'stonebound-dedication', 2, 'archetype'), byName('Elemental Existence').id, 4, 'archetype');
        const by = (c: Character) => Object.fromEntries(copies(c, 'adopted-ancestry', true).map(f => [f.grantedBy, held(f, 'ancestry')]));
        expect(by(both)).toEqual({ 'elemental-existence': 'oread', runtsage: 'goblin' });
        const old = { ...both, feats: both.feats.map(f => slug(f) !== 'adopted-ancestry' ? f
            : f.grantedBy === 'runtsage' ? { ...f, choices: undefined, choiceMap: undefined } : { ...f, choices: ['goblin'], choiceMap: { ancestry: 'goblin' } }) };
        const once = calc(old);
        expect(by(once)).toEqual({ 'elemental-existence': 'oread', runtsage: 'goblin' });
        expect(calc(once).feats).toEqual(once.feats);
    });

    it('Runtsage: con la copia a mano elfo la stirpe contata resta goblin', () => {
        const pg = open(answer(take(blank(runtsage(), 'adopted-ancestry'), 'adopted-ancestry', 7, 'general'), 'adopted-ancestry', 'ancestry', 'elf', false));
        expect(getAdoptedAncestrySlugs(pg)).toEqual(['goblin']);
    });

    // Elemental Trade: due concessioni dello stesso talento, due specializzazioni diverse
    const trade = () => take(sheet('Dwarf', 'Oread'), byName('Elemental Trade').id, 1, 'ancestry');
    const specialty = 'specialty-crafting';
    const manualTrade = (c: Character, value = 'weaving') => answer(take(c, specialty, 4, 'skill'), specialty, 'specialtyCrafting', value, false);
    const both = ['stonemasonry', 'blacksmithing'];

    for (const which of [undefined, 0, 1]) {
        it('Elemental Trade, concessa vuota: ' + (which === undefined ? 'tutte e due' : which === 0 ? 'la prima' : 'la seconda'), () => {
            const old = manualTrade(blank(trade(), specialty, which));
            for (const pg of roads(old)) expect(values(pg, specialty, 'specialtyCrafting', true)).toEqual(both);
        });
        it('Elemental Trade, concessa salvata con la risposta a mano: ' + (which === undefined ? 'tutte e due' : which === 0 ? 'la prima' : 'la seconda'), () => {
            const saved = spoiled(manualTrade(trade()), specialty, which);
            for (const pg of roads(saved)) {
                expect(values(pg, specialty, 'specialtyCrafting', true)).toEqual(both);
                expect(values(pg, specialty, 'specialtyCrafting', false)).toEqual(['weaving']);
            }
        });
    }

    it('Elemental Trade: la concessa che ha preso la specializzazione dell’altra torna la sua', () => {
        const born = trade();
        const [first] = copies(born, specialty, true);
        const saved = { ...born, feats: born.feats.map(f => slug(f) === specialty ? { ...f, choices: first.choices?.slice(), choiceMap: { ...first.choiceMap } } : f) };
        for (const pg of roads(saved)) expect(values(pg, specialty, 'specialtyCrafting', true)).toEqual(both);
    });

    it('Elemental Trade: prima concessa cambiata dal giocatore, poi copia a mano vuota: a posto subito', () => {
        const taken = take(answer(trade(), specialty, 'specialtyCrafting', 'weaving', true), specialty, 4, 'skill');
        expect([values(taken, specialty, 'specialtyCrafting', true), values(taken, specialty, 'specialtyCrafting', false)]).toEqual([both, ['weaving']]);
        expect(calc(taken).feats).toEqual(taken.feats);
    });

    // Due copie di Elemental Trade: ogni casella vuota si completa dentro la propria copia, mai con la voce dell'altra
    for (const [first, second] of [[1, 0], [0, 1]] as const) {
        it('due Elemental Trade, una casella vuota per copia (' + first + ', ' + second + '): ogni copia tiene le due specializzazioni', () => {
            const two = take(trade(), byName('Elemental Trade').id, 6, 'general');
            const rows = copies(two, specialty, true);
            const empty = [rows[first], rows[2 + second]];
            const old = { ...two, feats: two.feats.map(f => empty.includes(f) ? { ...f, choices: undefined, choiceMap: undefined } : f) };
            for (const pg of roads(old)) expect(values(pg, specialty, 'specialtyCrafting', true)).toEqual([...both, ...both]);
        });
    }

    it('Underbrush Trailblazer: con Terrain Stalker sottobosco già preso, la copia concessa resta da scegliere', () => {
        const own = answer(take(sheet('Human'), 'terrain-stalker', 1, 'general'), 'terrain-stalker', 'terrainStalker', 'underbrush', false);
        const pg = take(own, 'underbrush-trailblazer', 4, 'archetype');
        for (const x of roads(pg)) expect(values(x, 'terrain-stalker', 'terrainStalker', true)).toEqual(['']);
    });
});
