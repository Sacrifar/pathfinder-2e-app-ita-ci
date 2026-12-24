import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpells } from '../data';
import { getDeities } from '../data/deities';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getInnateSpellProficiency } from './innateSpellStats';

function rogue(extra: Partial<Character> = {}) {
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 20, ...extra });
}

function sources(raw: boolean) {
    const id = (slug: string) => raw ? getFeatById(slug)!.rawId! : slug;
    const spell = (name: string) => getSpells().find(s => s.name === name)!.id;
    const magic: CharacterFeat = {
        featId: id('minor-magic'), level: 2, source: 'class', slotType: 'class',
        choiceMap: { tradition: 'divine', cantrip1: spell('Guidance'), cantrip2: spell('Light') },
    };
    const sense: CharacterFeat = { featId: id('arcane-sense'), level: 11, source: 'skill', slotType: 'skill' };
    const ded: CharacterFeat = { featId: id('druid-dedication'), level: 12, source: 'class', slotType: 'class' };
    return { magic, sense, ded };
}

const base = (c: Character) => c.spellcasting?.archetypeBaseline;
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const at = (c: Character, level: number) => recalculateCharacter({ ...c, level });
const pick = (c: Character, ...feats: CharacterFeat[]) => recalculateCharacter({ ...c, feats });
const expected = (tradition: string, proficiency = 'trained') => ({
    tradition, proficiency, keyAbility: 'cha', spellcastingType: 'spontaneous',
});

describe.each([false, true])('base della Dedizione con id Foundry = %s', raw => {
    it('Truffatore Mistico con Dedizione del Bardo, Minor Magic e Arcane Sense come rogue-09', () => {
        const { magic, sense } = sources(raw);
        const start = rogue({ level: 1, classSpecializationId: 'racket_eldritch_trickster', eldritchTricksterArchetype: 'bard' });
        const early = pick(at(start, 2), magic);
        const high = pick(at(early, 20), magic, sense);
        expect(high.spellcasting?.archetypeCasting).toBe('Bard Archetype');
        expect(high.spellcasting?.innateSpells?.map(s => s.tradition)).toEqual(['divine', 'divine', 'arcane']);
        expect(base(high)).toEqual(expected('divine'));
        const removed = pick(high, sense);
        expect(base(removed)).toEqual(expected('arcane'));
        expect.soft(base(pick(removed, sense, magic))).toEqual(base(high));
        for (let level = 1; level <= 20; level++) {
            const low = at(high, level);
            expect(base(low), String(level)).toEqual(expected(level === 1 ? 'arcane' : 'divine'));
            const opened = reopen(low);
            expect(base(opened)).toEqual(base(low));
            expect.soft(base(at(low, 20))).toEqual(base(high));
            expect.soft(base(at(opened, 20))).toEqual(base(high));
        }
    }, 30000);

    it('Dedizione al 12° prima o dopo gli innati, in entrambi gli ordini e dopo ogni rimozione', () => {
        const { magic, sense, ded } = sources(raw);
        for (const [first, second] of [[magic, sense], [sense, magic]]) {
            const before = pick(pick(rogue({ feats: [ded] }), ded, first), ded, first, second);
            const after = pick(rogue({ feats: [first, second] }), first, second, ded);
            for (const both of [before, after]) {
                expect(base(both)).toEqual(expected('divine', 'expert'));
                expect(base(reopen(both))).toEqual(base(both));
                expect(base(recalculateCharacter(both))).toEqual(base(both));
                expect(base(pick(both, ded, sense))).toEqual(expected('arcane', 'expert'));
                expect(base(pick(both, ded, magic))).toEqual(expected('divine', 'expert'));
                const empty = pick(both, ded);
                expect(base(empty)).toEqual(expected('arcane'));
                expect(base(pick(empty, ded, second, first))).toEqual(base(both));
                for (const level of [1, 2, 10, 11, 12]) {
                    const low = reopen(at(both, level));
                    if (level < ded.level) expect(base(low)).toBeUndefined();
                    expect(base(at(low, 20))).toEqual(base(both));
                }
            }
        }
    }, 30000);

    it('una base obsoleta o assente si ricava di nuovo al livello della Dedizione', () => {
        const { magic, sense, ded } = sources(raw);
        const high = rogue({ feats: [magic, sense, { ...ded, level: 4 }] });
        const stale = { ...base(high)!, tradition: 'arcane' as const, proficiency: 'expert' as const };
        for (const archetypeBaseline of [undefined, stale]) {
            const opened = reopen({ ...high, spellcasting: { ...high.spellcasting!, archetypeBaseline } });
            expect.soft(base(opened)).toEqual(expected('divine'));
            expect(getInnateSpellProficiency(opened)).toBe('expert');
            expect(base(at(opened, 1))).toBeUndefined();
            expect(base(at(reopen(at(opened, 1)), 20))).toEqual(base(opened));
        }
    });
});

it('la base della classe con focalizzazione resta sua anche in seconda classe', () => {
    const { magic, ded } = sources(false);
    for (const name of ['Champion', 'Monk', 'Ranger']) for (const second of [false, true]) {
        const classId = getClassIdByName(name)!;
        const feats: CharacterFeat[] = name === 'Champion' ? [] : [{
            featId: name === 'Monk' ? 'qi-spells' : 'initiate-warden',
            level: 1, source: 'class', slotType: second ? 'secondClass' : 'class',
            choiceMap: name === 'Monk' ? { qiSpell: 'Inner Upheaval' } : { wardenSpell: 'Gravity Weapon' },
        }];
        const owner = rogue({
            ...(second ? { secondaryClassId: classId, variantRules: { ...createEmptyCharacter().variantRules, dualClass: true } } : { classId }),
            deityId: getDeities().find(d => d.font === 'heal')!.id, feats,
        });
        const { tradition, keyAbility, proficiency, spellcastingType, focusSpells } = owner.spellcasting!;
        expect(focusSpells?.length, name).toBeGreaterThan(0);
        const both = pick(owner, ...feats, magic, ded);
        expect(base(both), name).toEqual({ tradition, keyAbility, proficiency, spellcastingType });
        const removed = pick(both, ...feats, ded);
        expect(base(removed)).toEqual(base(both));
        expect(base(reopen(removed))).toEqual(base(both));
        expect(removed.spellcasting?.focusSpells).toEqual(focusSpells);
        expect(base(at(reopen(at(both, 1)), 20))).toEqual(base(both));
    }
});

it('la base di classe sopravvive se il livello sospende il focus ma non la Dedizione', () => {
    const qi: CharacterFeat = { featId: 'qi-spells', source: 'class', level: 6, choiceMap: { qiSpell: 'Inner Upheaval' } };
    const monk = rogue({ classId: getClassIdByName('Monk')!, monkQiTradition: 'occult', feats: [qi] });
    const high = pick(monk, qi, { ...sources(false).ded, level: 4 });
    expect(base(high)).toMatchObject({ tradition: 'occult', keyAbility: 'wis' });
    const low = at(high, 4);
    expect(low.spellcasting?.focusSpells).toEqual([]);
    expect(base(at(reopen(low), 20))).toEqual(base(high));
});
