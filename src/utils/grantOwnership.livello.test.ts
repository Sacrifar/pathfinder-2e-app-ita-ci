/**
 * Concessioni che non dipendono dal livello a cui la scheda è aperta: la soglia di livello («At 11th level, you gain…», Covet Hoard)
 * e la condizione su altri talenti letta al livello di chi concede (Jalmeri Heavenseeker e Qi Spells).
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
import { parseGrantedItems } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { resetPlanRecalcMemo } from './planRecalc';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
afterEach(() => resetPlanRecalcMemo());

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const def = (id: string) => getFeatById(id)!;
const slug = (f: CharacterFeat) => def(f.featId)?.id ?? f.featId;
const sheet = (ancestry: string, level = 20) => calc({
    ...createEmptyCharacter(), level, classId: getClassIdByName('Fighter')!,
    ancestryId: ancestries.find(a => a.name === ancestry)!.id,
    variantRules: { freeArchetype: true },
} as Character);
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const take = (c: Character, name: string, level: number, slotType: CharacterFeat['slotType']) => {
    const feat = byName(name);
    return applyFeatSelection(c, { feat, level, slotType, source: slotType as CharacterFeat['source'], grantedItems: parseGrantedItems(feat) }, 0)!;
};
const at = (c: Character, level: number) => calc({ ...c, level });
const saved = (c: Character, id: string) => c.feats.filter(f => slug(f) === id);
const granted = (c: Character, id: string) => saved(c, id).filter(f => !!f.grantedBy);
const active = (c: Character, id: string) => getEffectiveFeats(c).filter(f => slug(f) === id);
const slugs = (c: Character) => ({ ...c, feats: c.feats.map(f => ({ ...f, featId: slug(f) })) });
/** Ogni strada che porta la scheda al 20: il ricalcolo, la riapertura due volte, giù al 5° e al 1° e ritorno, con gli slug */
const roads = (c: Character) => [calc(c), open(c), open(open(c)), at(at(c, 5), 20), at(open({ ...c, level: 5 }), 20),
    open({ ...open({ ...c, level: 1 }), level: 20 }), open(slugs(c))];

const II = 'incredible-investiture';
const hoard = (sheetLevel: number) => take(sheet('Dragonet', sheetLevel), 'Covet Hoard', 1, 'ancestry');
/** Com'era salvata prima: la copia al livello 1 (talento preso all'11° o più) */
const oldAtOne = (c: Character) => ({ ...c, feats: c.feats.map(f => slug(f) === II && f.grantedBy ? { ...f, level: 1 } : f) });
/** Com'era salvata prima: nessuna copia (talento preso sotto l'11°) */
const oldWithout = (c: Character) => ({ ...c, feats: c.feats.filter(f => !(slug(f) === II && f.grantedBy)) });

describe('concessione con soglia di livello (Covet Hoard, Incredible Investiture all\'11°)', () => {
    const expectHoard = (c: Character, label: string) => {
        expect(granted(c, II).map(f => f.level), label).toEqual([11]);
        expect(active(c, II), label).toHaveLength(c.level >= 11 ? 1 : 0);
    };

    for (const sheetLevel of [1, 5, 10, 11, 20]) {
        it('preso con la scheda al ' + sheetLevel + '°: arriva all\'11°, spenta sotto, mai cancellata', () => {
            const c = hoard(sheetLevel);
            expect(saved(c, 'hefty-hauler').map(f => f.level)).toEqual([1]);
            expectHoard(c, 'presa');
            for (const level of [1, 10, 11, 20]) expectHoard(at(c, level), 'al ' + level);
            roads(c).forEach((r, i) => { expectHoard(r, 'strada ' + i); expect(saved(r, 'hefty-hauler'), 'strada ' + i).toHaveLength(1); });
        });
    }

    for (const [title, spoil] of [['copia salvata al livello 1', oldAtOne], ['copia mai arrivata', oldWithout]] as const) {
        it('scheda vecchia, ' + title + ': torna all\'11° e ci resta', () => {
            const old = spoil(hoard(20));
            roads(old).forEach((r, i) => expectHoard(r, 'strada ' + i));
            for (const level of [1, 5, 10]) {
                expectHoard(calc({ ...old, level }), 'ricalcolo al ' + level);
                expectHoard(open({ ...old, level }), 'apertura al ' + level);
            }
        });
    }

    it('copia a mano presa all\'11°: copre la concessione; tolta, la concessione arriva', () => {
        const c = take(take(sheet('Dragonet'), 'Incredible Investiture', 11, 'general'), 'Covet Hoard', 1, 'ancestry');
        expect(granted(c, II)).toEqual([]);
        for (const r of roads(c)) expect([saved(r, II).length, active(r, II).length]).toEqual([1, 1]);
        const manual = saved(c, II)[0];
        const removed = removeFeat(c, { selectionType: 'generalFeat', selectionLevel: 11, selectionSlotIndex: 0, entryIndex: c.feats.indexOf(manual) }, manual.featId)!;
        roads(removed).forEach((r, i) => expectHoard(r, 'strada ' + i));
    });

    it('copia a mano presa al 13°: la concessione arriva all\'11° e ne conta una sola', () => {
        const c = take(take(sheet('Dragonet'), 'Incredible Investiture', 13, 'general'), 'Covet Hoard', 1, 'ancestry');
        for (const r of roads(c)) {
            expect(granted(r, II).map(f => f.level)).toEqual([11]);
            expect(active(r, II)).toHaveLength(1);
        }
    });

    it('togli e riprendi', () => {
        const c = hoard(20);
        const parent = saved(c, 'covet-hoard')[0];
        const without = removeFeat(c, { selectionType: 'ancestryFeat', selectionLevel: 1, selectionSlotIndex: 0, entryIndex: c.feats.indexOf(parent) }, parent.featId)!;
        for (const r of roads(without)) expect([saved(r, II).length, saved(r, 'hefty-hauler').length]).toEqual([0, 0]);
        const again = take(at(without, 5), 'Covet Hoard', 1, 'ancestry');
        roads(again).forEach((r, i) => expectHoard(r, 'strada ' + i));
    });
});

const QI = 'qi-spells';
const JALMERI = 'jalmeri-heavenseeker-dedication';
const withQi = (level: number, sheetLevel = 20) => take(sheet('Human', sheetLevel), 'Qi Spells', level, 'class');
const jalmeri = (c: Character) => take(c, 'Jalmeri Heavenseeker Dedication', 4, 'archetype');
const oldWithoutQi = (c: Character) => ({ ...c, feats: c.feats.filter(f => !(slug(f) === QI && f.grantedBy)) });

describe('condizione su altri talenti letta al livello di chi concede (Jalmeri, «not feat:qi-spells»)', () => {
    const expectGrant = (c: Character, label: string) => {
        expect(granted(c, QI).map(f => [f.level, f.grantedBy]), label).toEqual([[4, JALMERI]]);
        expect(saved(c, QI), label).toHaveLength(2);
    };

    for (const qiLevel of [12, 18]) {
        for (const sheetLevel of [5, 20]) {
            it('Qi Spells a mano al ' + qiLevel + '°, Jalmeri al 4° presa con la scheda al ' + sheetLevel + '°: concede la sua copia', () => {
                const c = jalmeri(withQi(qiLevel, sheetLevel));
                expectGrant(c, 'presa');
                expect(active(at(c, 5), QI).map(f => f.level)).toEqual([4]);
                roads(c).forEach((r, i) => expectGrant(r, 'strada ' + i));
            });
        }

        it('Qi Spells a mano al ' + qiLevel + '°, scheda vecchia senza la copia: arriva aprendo, a ogni livello, una sola volta', () => {
            const old = oldWithoutQi(jalmeri(withQi(qiLevel)));
            for (const level of [1, 4, 5, qiLevel, 20]) {
                const opened = open({ ...old, level });
                expectGrant(opened, 'apertura al ' + level);
                roads(opened).forEach((r, i) => expectGrant(r, 'apertura al ' + level + ', strada ' + i));
            }
        });
    }

    it('Qi Spells a mano al 2°: nessuna concessione, a ogni livello di presa e di apertura', () => {
        for (const sheetLevel of [5, 20]) {
            const c = jalmeri(withQi(2, sheetLevel));
            expect(granted(c, QI)).toEqual([]);
            for (const r of roads(c)) expect([saved(r, QI).length, granted(r, QI).length]).toEqual([1, 0]);
            for (const level of [1, 4, 5, 20]) expect(granted(open({ ...c, level }), QI)).toEqual([]);
        }
    });

    it('Qi Spells a mano preso dopo Jalmeri, più in alto: la copia concessa resta una', () => {
        const c = take(jalmeri(sheet('Human')), 'Qi Spells', 12, 'class');
        roads(c).forEach((r, i) => expectGrant(r, 'strada ' + i));
    });

    it('Archetipo Gratuito spento: nessuna copia in più a ogni giro', () => {
        const c = jalmeri(withQi(18));
        const off = calc({ ...c, variantRules: { ...c.variantRules, freeArchetype: false } });
        for (const r of roads(off)) expect(saved(r, QI)).toHaveLength(2);
        const back = calc({ ...off, variantRules: { ...off.variantRules, freeArchetype: true } });
        roads(back).forEach((r, i) => expectGrant(r, 'strada ' + i));
    });

    it('togli e riprendi', () => {
        const c = jalmeri(withQi(18));
        const parent = saved(c, JALMERI)[0];
        const without = removeFeat(c, { selectionType: 'archetypeFeat', selectionLevel: 4, selectionSlotIndex: 0, entryIndex: c.feats.indexOf(parent) }, parent.featId)!;
        for (const r of roads(without)) expect([saved(r, QI).length, granted(r, QI).length]).toEqual([1, 0]);
        roads(jalmeri(without)).forEach((r, i) => expectGrant(r, 'strada ' + i));
    });
});
