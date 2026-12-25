/**
 * Apertura con due copie di chi concede, quando la voce concessa sta al livello dell'ALTRA copia (soglia di livello o grado): vale il
 * legame `choiceParentId`, non il livello. Altrimenti ogni apertura aggiunge una voce uguale.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries, getFeatById, getFeats, getHeritages } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter as calc } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { applyFeatSelection, withoutFeatEntries } from './featSelection';
import { setFeatPlanChoice } from './featPlanChoices';
import { parseGrantedItems } from './featChoiceParsing';
import { getEffectiveFeats } from './featSlotUsage';
import { resetPlanRecalcMemo } from './planRecalc';

afterEach(() => resetPlanRecalcMemo());

const byName = (name: string) => getFeats().find(f => f.name === name)!;
const slug = (f: CharacterFeat) => getFeatById(f.featId)?.id ?? f.featId;
const sheet = (className: string) => calc({
    ...createEmptyCharacter(), level: 20, classId: getClassIdByName(className)!, ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    variantRules: { ancestryParagon: true, freeArchetype: true },
} as Character);
const take = (c: Character, name: string, level: number, slotType: CharacterFeat['slotType']) => {
    const feat = byName(name);
    return applyFeatSelection(c, { feat, level, slotType, source: slotType as CharacterFeat['source'], grantedItems: parseGrantedItems(feat) }, 0)!;
};
const open = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const of = (c: Character, id: string) => c.feats.filter(f => slug(f) === id);
const granted = (c: Character, id: string) => of(c, id).filter(f => !!f.grantedBy);

const II = 'incredible-investiture', GLARE = 'intimidating-glare';
const hoards = (levels = [1, 11], manual = 15) => take(levels.reduce((c, level) => take(c, 'Covet Hoard', level, 'ancestry'), sheet('Fighter')), 'Incredible Investiture', manual, 'general');
const raging = () => {
    let c = take(sheet('Barbarian'), 'Skill Training', 7, 'general');
    c = setFeatPlanChoice(c, c.feats.indexOf(of(c, 'skill-training')[0]), 'skill', 'intimidation');
    for (const level of [1, 7]) c = take(c, 'Raging Intimidation', level, 'class');
    return take(c, 'Intimidating Glare', 9, 'skill');
};
/** Com'è una scheda aperta più volte col difetto: la voce concessa ripetuta, identica */
const inflated = (c: Character, id: string, extra: number) => {
    const row = granted(c, id)[0];
    return { ...c, feats: [...c.feats, ...Array.from({ length: extra }, () => JSON.parse(JSON.stringify(row)) as CharacterFeat)] };
};
/** Tolto l'altro concedente con la versione difettosa, le voci in più restano senza legame */
const unlinked = (c: Character) => ({ ...c, feats: c.feats.map(({ choiceParentId: _p, planChoiceId: _k, ...rest }) => rest as CharacterFeat) });

describe('la voce concessa dice di chi è', () => {
    for (const [title, build, id] of [
        ['Covet Hoard al 1° e all\'11°, Incredible Investiture a mano al 15°', () => hoards(), II],
        ['Covet Hoard all\'11° e al 1°', () => hoards([11, 1]), II],
        ['Covet Hoard al 5° e all\'11°, a mano al 13°', () => hoards([5, 11], 13), II],
        ['Raging Intimidation al 1° e al 7°, Intimidating Glare a mano al 9°', raging, GLARE],
    ] as const) {
        it(title + ': dopo cinque aperture le voci sono le stesse', () => {
            const born = build();
            expect(granted(born, id).length).toBeGreaterThan(0);
            for (const start of [born, { ...born, level: 1 }, { ...born, feats: born.feats.map(f => ({ ...f, featId: slug(f) })) }]) {
                const counts = [start.feats.length];
                let c = start;
                for (let i = 0; i < 5; i++) counts.push((c = open(c)).feats.length);
                expect(counts).toEqual(counts.map(() => born.feats.length));
            }
        });

        it(title + ': la scheda già gonfiata torna alle voci giuste alla prima apertura', () => {
            const settled = open(build());
            const first = open(inflated(settled, id, 4));
            expect(first.feats).toEqual(settled.feats);
            expect(open(first).feats).toEqual(settled.feats);
        });
    }

    it('gonfiata, poi tolti il secondo Covet Hoard o la copia a mano: resta una voce concessa sola', () => {
        const swollen = calc(inflated(open(hoards()), II, 3));
        const second = swollen.feats.find(f => slug(f) === 'covet-hoard' && f.level === 11)!;
        const manual = swollen.feats.find(f => slug(f) === II && !f.grantedBy)!;
        for (const gone of [second, manual]) {
            const c = open(calc(withoutFeatEntries(swollen, [gone])));
            expect(granted(c, II)).toHaveLength(gone === second ? 1 : granted(open(hoards()), II).length);
            expect(getEffectiveFeats(c).filter(f => slug(f) === II)).toHaveLength(1);
        }
        const alone = unlinked({ ...swollen, feats: swollen.feats.filter(f => f !== second) });
        expect(granted(open(alone), II)).toHaveLength(1);
    });
});

describe('le voci non superflue restano', () => {
    it('Elemental Trade: le due Specialty Crafting, con una e con due copie, anche vuote', () => {
        const one = take(sheet('Fighter'), 'Elemental Trade', 1, 'ancestry');
        const two = take(one, 'Elemental Trade', 5, 'ancestry');
        for (const [c, n] of [[one, 2], [two, 4]] as const) for (const blank of [false, true]) {
            const pg = blank ? { ...c, feats: c.feats.map(f => slug(f) === 'specialty-crafting' ? { ...f, choices: undefined, choiceMap: undefined } : f) } : c;
            expect(granted(open(pg), 'specialty-crafting')).toHaveLength(n);
        }
    });

    it('una voce in più con una risposta diversa non si tocca', () => {
        const c = open(take(sheet('Fighter'), 'Runtsage', 5, 'ancestry'));
        const row = granted(c, 'adopted-ancestry')[0];
        const own = { ...row, choices: ['elf'], choiceMap: { ancestry: 'elf' } };
        expect(granted(open({ ...c, feats: [...c.feats, own] }), 'adopted-ancestry').map(f => f.choices?.[0]).sort()).toEqual(['elf', 'goblin']);
    });

    it('le copie di un talento ripetibile non si contano come superflue', () => {
        const sage = calc({ ...sheet('Fighter'), ancestryId: ancestries.find(a => a.name === 'Jotunborn')!.id,
            heritageId: getHeritages().find(h => h.name === 'Sage Jotunborn')!.id });
        const c = open(take(sage, 'Jotunborn Lore', 5, 'ancestry'));
        const lores = granted(c, 'additional-lore').filter(f => f.grantedBy === 'jotunborn-lore');
        expect(lores).toHaveLength(2);
        expect(granted(open({ ...c, feats: [...c.feats, { ...lores[0] }] }), 'additional-lore')).toHaveLength(granted(c, 'additional-lore').length + 1);
    });
});
