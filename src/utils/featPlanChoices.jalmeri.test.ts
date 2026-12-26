/**
 * Jalmeri Heavenseeker Dedication: «You gain the Qi Spells monk feat […] If you already have the Qi Spells feat, you can instead choose
 * a single 1st-level monk feat». Conta solo il Qi Spells di un'altra fonte, già posseduto al livello della Dedizione: quello che dà la
 * Dedizione stessa non apre la casella, e le due alternative non convivono mai.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyFeatSelection } from './featSelection';
import { removeFeat } from './featActions';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { parseGrantedItems } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { resetPlanRecalcMemo } from './planRecalc';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => resetPlanRecalcMemo());

const JALMERI = 'jalmeri-heavenseeker-dedication', STUDENT = 'student-of-perfection-dedication', QI = 'qi-spells', CRANE = 'crane-stance';
const def = (id: string) => getFeatById(id)!;
const slug = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
const sheet = (level = 20) => calc({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Rogue')!, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    variantRules: { freeArchetype: true },
} as Character);
const take = (c: Character, id: string, level: number, slotType: CharacterFeat['slotType']) =>
    applyFeatSelection(c, { feat: def(id), level, slotType, source: slotType as CharacterFeat['source'], grantedItems: parseGrantedItems(def(id)) }, 0)!;
const jalmeri = (c: Character, level = 4) => take(c, JALMERI, level, 'archetype');
const drop = (c: Character, id: string, type: 'classFeat' | 'archetypeFeat') => {
    const f = c.feats.find(x => slug(x) === id && !x.grantedBy)!;
    return removeFeat(c, { selectionType: type, selectionLevel: f.level, selectionSlotIndex: 0, entryIndex: c.feats.indexOf(f) }, f.featId)!;
};
const copy = (c: Character, level = 4) => c.feats.findIndex(f => slug(f) === JALMERI && f.level === level);
const box = (c: Character, level = 4) => getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }, copy(c, level)).find(s => s.id.endsWith('-feat'));
const answer = (c: Character, level = 4) => setFeatPlanChoice(c, copy(c, level), 'feat', CRANE);
/** Le voci che la Dedizione dà */
const given = (c: Character) => c.feats.filter(f => f.grantedBy === JALMERI).map(f => slug(f) + '@' + f.level).sort();
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const slugs = (c: Character) => ({ ...c, feats: c.feats.map(f => ({ ...f, featId: slug(f) })) });
const ids = (c: Character) => ({ ...c, feats: c.feats.map(f => ({ ...f, featId: getFeatById(f.featId)?.rawId ?? f.featId })) });
const at = (c: Character, level: number) => calc({ ...c, level });
/** Ricalcolo, due riaperture, slug, `_id`, e ogni livello di apertura con il ritorno al 20 */
const roads = (c: Character) => [c, calc(c), open(c), open(open(c)), calc(slugs(c)), open(slugs(c)), calc(ids(c)), open(ids(c)),
    ...[1, 3, 4, 5, 6, 20].flatMap(level => [at(c, level), open({ ...c, level }), at(at(c, level), 20), at(open({ ...c, level }), 20)])];

/** Senza un'altra fonte: Qi Spells, nessuna casella */
const expectQi = (c: Character, label = '') => roads(c).forEach((r, i) => {
    expect(given(r), label + ' strada ' + i).toEqual(['qi-spells@4']);
    expect(box(r), label + ' strada ' + i).toBeUndefined();
});
/** Con un'altra fonte: casella, e solo il talento scelto. Finché è vuota resta quello che la Dedizione aveva già dato («you can instead») */
const expectPick = (c: Character, picked: boolean, label = '', before: string[] = []) => roads(c).forEach((r, i) => {
    expect(given(r), label + ' strada ' + i).toEqual(picked ? ['crane-stance@4'] : before);
    expect(box(r)?.value, label + ' strada ' + i).toBe(picked ? CRANE : '');
});
/** Come la salvava la casella mostrata a torto: la risposta c'è, il talento no */
const useless = (c: Character) => ({ ...c, feats: c.feats.map((f, i) => i !== copy(c) ? f
    : { ...f, choices: [CRANE], choiceMap: { [JALMERI + '_feat_0']: CRANE } }) }) as Character;

describe('Jalmeri Heavenseeker Dedication e Qi Spells', () => {
    it('nessun\'altra fonte: Qi Spells e nessuna casella', () => {
        for (const level of [4, 20]) expectQi(jalmeri(sheet(level)));
    });

    for (const [title, source] of [
        ['Qi Spells a mano al 2°', (c: Character) => take(c, QI, 2, 'class')],
        ['Qi Spells a mano al 4°', (c: Character) => take(c, QI, 4, 'class')],
        ['Student of Perfection al 2°', (c: Character) => take(c, STUDENT, 2, 'archetype')],
        ['Student of Perfection al 4°', (c: Character) => take(c, STUDENT, 4, 'class')],
    ] as const) {
        it(title + ', prima o dopo la Dedizione: casella, e il talento scelto arriva al posto di Qi Spells', () => {
            for (const [c, before] of [[jalmeri(source(sheet())), []], [source(jalmeri(sheet())), ['qi-spells@4']]] as [Character, string[]][]) {
                expectPick(c, false, 'vuota', before);
                expect(box(c)!.options.map(o => o.value)).toContain(CRANE);
                const picked = answer(c);
                expectPick(picked, true, 'risposta');
                expect(getEffectiveFeats(picked).map(slug)).toContain(CRANE);
            }
        });

        it(title + ', aggiunta e poi tolta: torna Qi Spells, il talento scelto se ne va; rimessa, torna la risposta', () => {
            const id = title.startsWith('Qi') ? QI : STUDENT;
            const type = title === 'Student of Perfection al 2°' ? 'archetypeFeat' : 'classFeat';
            expectQi(drop(source(jalmeri(sheet())), id, type), 'mai risposta');
            const without = drop(answer(source(jalmeri(sheet()))), id, type);
            expectQi(without, 'risposta');
            expectPick(source(without), true, 'rimessa');
        });
    }

    for (const [title, id, slotType] of [['Student of Perfection al 6°', STUDENT, 'archetype'], ['Qi Spells a mano al 6°', QI, 'class']] as const) {
        it(title + ': niente casella, né al 4° né dal 6° in poi; ogni fonte dà la sua copia', () => {
            for (const c of [take(jalmeri(sheet()), id, 6, slotType), jalmeri(take(sheet(), id, 6, slotType))]) {
                expectQi(c);
                expect(getEffectiveFeats(at(c, 5)).filter(f => slug(f) === QI).map(f => f.level)).toEqual([4]);
                expect(getEffectiveFeats(at(c, 6)).filter(f => slug(f) === QI).map(f => f.level).sort()).toEqual([4, 6]);
            }
        });
    }

    it('due copie della Dedizione: nessuna casella finché manca un\'altra fonte, poi solo sulla copia che viene dopo', () => {
        const two = jalmeri(jalmeri(sheet()), 8);
        for (const r of roads(two)) {
            expect(given(r)).toEqual(['qi-spells@4', 'qi-spells@8']);
            expect([box(r, 4), box(r, 8)]).toEqual([undefined, undefined]);
        }
        const mixed = answer(take(two, QI, 6, 'class'), 8);
        for (const r of roads(mixed)) {
            expect(given(r)).toEqual(['crane-stance@8', 'qi-spells@4']);
            expect([box(r, 4), box(r, 8)?.value]).toEqual([undefined, CRANE]);
        }
    });

    it('scheda salvata con una risposta inutile: nessun effetto, la risposta resta salvata e vale se arriva un\'altra fonte', () => {
        const old = useless(jalmeri(sheet()));
        expectQi(old);
        for (const r of roads(old)) {
            expect(r.feats[copy(r)].choices).toEqual([CRANE]);
            expect(getEffectiveFeats(r).map(slug)).not.toContain(CRANE);
        }
        expectPick(take(old, QI, 2, 'class'), true);
        expectQi(take(old, QI, 6, 'class'));
    });

    it('scheda salvata con tutte e due le alternative (fonte tolta con la versione vecchia): resta quella giusta', () => {
        const c = useless(jalmeri(sheet()));
        const both = { ...c, feats: [...c.feats, { featId: CRANE, level: 4, source: 'bonus', slotType: 'archetype', grantedBy: JALMERI } as CharacterFeat] };
        roads(both).slice(1, 8).forEach((r, i) => expect(given(r), 'strada ' + i).toEqual(['qi-spells@4']));
    });

    it('l\'incantesimo scelto per il Qi Spells della Dedizione resta, aggiungendo e togliendo un\'altra fonte senza rispondere', () => {
        const spell = (c: Character) => c.feats.filter(f => f.grantedBy === JALMERI).map(f => f.choices);
        const c = jalmeri(sheet());
        const slot = getFeatPlanChoices(c, { language: 'en', t: k => k, getName: e => e.name }).find(s => s.id.endsWith('-qiSpell'))!;
        const chosen = slot.select(c, slot.options[0].value);
        const saved = spell(chosen);
        expect(saved[0]).toEqual([slot.options[0].value]);
        const added = take(chosen, QI, 2, 'class');
        for (const r of [...roads(added), ...roads(drop(added, QI, 'classFeat'))]) expect(spell(r)).toEqual(saved);
    });

    it('il talento scelto preso anche a mano non si duplica e non se ne va con la fonte', () => {
        const c = take(answer(jalmeri(take(sheet(), QI, 2, 'class'))), CRANE, 6, 'class');
        const without = drop(c, QI, 'classFeat');
        for (const r of roads(without)) expect(r.feats.filter(f => slug(f) === CRANE).map(f => [f.level, f.grantedBy])).toEqual([[6, undefined]]);
    });
});
