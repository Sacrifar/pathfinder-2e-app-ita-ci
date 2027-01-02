import { beforeAll, expect, it } from 'vitest';
import { type Character, createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getSpecializationsForClass } from '../data/classSpecializations';
import { getFeats, getWeapons } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { recalculateCharacter } from './characterRecalculator';
import { getCharacterActions } from './characterActions';
import { getPrintActions } from './printActions';
import { checkPrerequisites } from './prereqValidator';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';

beforeAll(async () => { await loadContentTranslations(); }, 60000);
const feat = (id: string) => getFeats().find(f => f.id === id)!;
const sheet = (name: string, level: number, extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName(name)!, level, ...extra });

for (const name of ['Thaumaturge', 'Commander', 'Wizard']) {
    it('B2092 • formule per livello, ' + name, () => {
        for (const level of [20, 1, 5, 20]) for (const sword of ['Longsword', 'Dagger']) {
            const w = getWeapons().find(x => x.name === sword)!;
            const pg = sheet(name, level, { equipment: [{ id: w.id, name: w.name, bulk: w.bulk, instanceId: sword, wielded: { hands: 1 } }] });
            const n = Math.ceil(level / 2);
            for (const lang of ['en', 'it'] as const) {
                const parse = (s: string) => parsePF2EAnnotations(s, lang, pg.level);
                expect(parse('@Damage[(ceil(@actor.level/2)+2)d4[untyped]]')).toContain((n + 2) + 'd4');
                expect(parse('@Damage[(ceil(@actor.level/2)+2)d6[untyped]]')).toContain((n + 2) + 'd6');
                expect(parse('@Damage[(floor((@actor.level +1)/2)+1)d6[poison]]')).toContain((n + 1) + 'd6');
                expect(parse('@Damage[(floor((@actor.level +1)/2)+1)d8[poison]]')).toContain((n + 1) + 'd8');
                expect(parse('@Damage[2d8[fire]]')).toContain('2d8');
            }
        }
        expect(parsePF2EAnnotations('@Damage[(ceil(@actor.level/2)+2)d4[untyped]]')).toContain('3d4');
        expect(parsePF2EAnnotations('@Damage[(floor((@actor.level -4)/3)+2)d12[electricity]]', 'it', 13, 4)).toContain('5d12');
        expect(parsePF2EAnnotations('@Damage[((@actor.level/2)+2)d6[fire]]', 'en', 13, 12)).toContain('8d6');
        expect(parsePF2EAnnotations('@Damage[((ceil(max(0,((@actor.level - 13)/2)))*2)+12)d6[fire]]', 'en', 20)).toContain('20d6');
    });
    it('B2093 • prerequisiti e azioni, ' + name, () => {
        const observed = [];
        for (const level of [7, 1, 3, 7]) for (const sword of ['Longsword', 'Dagger']) {
            const w = getWeapons().find(x => x.name === sword)!;
            const c = sheet(name, level, { equipment: [{ id: w.id, name: w.name, bulk: w.bulk, wielded: { hands: 1 } }],
                feats: name === 'Commander' ? [{ featId: sword === 'Dagger' ? 'deceptive-tactics' : 'MuhskZsUcN6g8QK6', level: 2, source: 'class' }] : [] });
            const actions = getCharacterActions(c, 'en');
            observed.push([actions.filter(a => a.name === 'Feint').length,
                ...['confabulator', 'lengthy-diversion', 'charming-liar'].map(id => checkPrerequisites(feat(id), c).met)]);
            expect(actions.filter(a => a.name === 'Create a Diversion')).toHaveLength(1);
        }
        const no = [0, false, false, false];
        const high = name === 'Commander' ? [1, true, true, false] : no;
        expect(observed).toEqual([high, high, no, no, high, high, high, high]);
    });
}

for (const lang of ['it', 'en'] as const) {
    it('B2092 • Scagliare Magia in scheda e stampa ' + lang, () => {
        for (const [level, dice] of [[1, 3], [5, 5], [20, 12]]) {
            const c = sheet('Thaumaturge', level, { thaumaturgeImplements: { implements: ['wand'] } });
            const row = getCharacterActions(c, lang).find(a => a.name === 'Fling Magic')!;
            expect(row.description).toContain(dice + 'd4');
            expect(row.rawDescription).toContain(dice + 'd4');
            expect(getPrintActions(c, lang).find(a => a.id === row.id)?.descriptionPlain).toContain(dice + 'd4');
        }
    });
    it('B2099 • Rallying Banner in scheda e stampa ' + lang, () => {
        for (const level of [20, 8, 10, 20]) {
            const c = sheet('Commander', level, { feats: [{ featId: 'rallying-banner', level: 8, source: 'class' }] });
            const row = getCharacterActions(c, lang).find(a => a.name === 'Rallying Banner')!;
            expect(row.description).toContain(level / 2 + 'd6');
            expect(getPrintActions(c, lang).find(a => a.id === row.id)?.descriptionPlain).toContain(level / 2 + 'd6');
        }
    });
}

it('B2092 • formule di cura con addendo dopo i dadi, anche senza livello', () => {
    for (const [formula, base, high] of [
        ['((floor((max(1,@actor.level)-1)/2)+1)d4+(floor((max(1,@actor.level)-1)/2)*5+1))', '1d4+1', '10d4+46'],
        ['((floor((max(4,@actor.level)-4)/4)+1)d8+(floor((max(4,@actor.level)-4)/4)*4+4))', '1d8+4', '5d8+20'],
        ['((floor((max(6,@actor.level)-6)/2)+2)d8+4)', '2d8+4', '9d8+4'],
        ['((floor((max(12,@actor.level)-12)/3)+4)d8+(floor((max(12,@actor.level)-12)/3)*4+8))', '4d8+8', '6d8+16'],
    ]) for (const lang of ['en', 'it'] as const) {
        const tag = '@Damage[' + formula + '[healing]]';
        expect.soft(parsePF2EAnnotations(tag, lang)).toContain(base);
        expect.soft(parsePF2EAnnotations(tag, lang, 20)).toContain(high);
    }
});

it('B2102 • fonti degli implementi', () => {
    const list = getSpecializationsForClass(getClassIdByName('Thaumaturge')!)[0].options;
    expect(list.filter(x => ['Censer', 'Shield'].includes(x.name)).map(x => x.source).sort())
        .toEqual(['Battlecry!', 'Lost Omens Cheliax, Infernal Inheritance']);
});
