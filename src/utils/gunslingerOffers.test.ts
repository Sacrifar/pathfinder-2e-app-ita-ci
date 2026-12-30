import { describe, expect, it } from 'vitest';
import { getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { checkSlotFeatPrerequisites, getPrerequisiteCharacter, getSlotFeats } from './featOffers';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getEffectiveFeats } from './featSlotUsage';
import { checkPrerequisites } from './prereqValidator';

function build(cls: string, spec: string, level = 20) {
    return recalculateCharacter({ ...createEmptyCharacter(), level, classId: getClassIdByName(cls)!, classSpecializationId: spec });
}
const f = (id: string) => getFeatById(id)!;
const offered = (c: Character, id: string, level: number, archetypeOnly = false) => {
    const query = { character: c, level, category: 'class' as const, archetypeOnly, classId: archetypeOnly ? undefined : c.classId };
    const [copy] = getSlotFeats([f(id)], query);
    return copy && checkSlotFeatPrerequisites(copy, c, getPrerequisiteCharacter(c, level)!, query).met;
};

describe('class archetype additional feats', () => {
    it('R08 Arcane Breadth gives Spellshot the Wizard extra slot after reopening', () => {
        const c = build('Gunslinger', 'way_spellshot', 8);
        const plan = { ...c, feats: [...c.feats, ...['basic-wizard-spellcasting', 'arcane-breadth'].map(id =>
            ({ featId: f(id).rawId!, level: f(id).level, source: 'class' as const }))] };
        for (const level of [8, 7, 8]) {
            const a = recalculateCharacter({ ...JSON.parse(JSON.stringify(plan)), level });
            const expected = level === 8 ? [2, 1, 1] : [1, 1, 0];
            expect.soft([1, 2, 3].map(r => getDedicationSpellcastingList(a)[0]?.slots[r] ?? 0)).toEqual(expected);
            expect.soft([1, 2, 3].map(r => a.spellcasting?.spellSlots[r]?.max ?? 0)).toEqual(expected);
        }
    });
    it('A1 Spellshot offers both wizard choices in both slots and the book gets its first rank', () => {
        const c = build('Gunslinger', 'way_spellshot', 4);
        for (const id of ['basic-wizard-spellcasting', 'basic-arcana']) {
            for (const slot of [false, true]) {
                expect.soft(offered(c, id, 4, slot), id).toBe(true);
                expect(offered(c, id, 3, slot)).toBeFalsy();
                expect(offered(build('Gunslinger', 'way_sniper', 4), id, 4, slot)).toBeFalsy();
            }
        }
        const spells = recalculateCharacter({ ...c, feats: [...c.feats, { featId: f('basic-wizard-spellcasting').rawId!, level: 4, source: 'class' }] });
        expect(getDedicationSpellcastingList(spells)[0]?.slots[1]).toBe(1);
        expect(checkPrerequisites(f('advanced-arcana'), build('Gunslinger', 'way_spellshot')).met).toBe(false);
        expect(offered(build('Gunslinger', 'way_spellshot'), 'expert-wizard-spellcasting', 12)).toBeFalsy();
        expect(offered(build('Gunslinger', 'way_spellshot'), 'master-wizard-spellcasting', 18)).toBeFalsy();
    });
    it('A1 the same route admits Cast Out at 6, without granting Exorcist', () => {
        const c = build('Investigator', 'method_esoterica', 6);
        for (const slot of [false, true]) {
            expect(offered(c, 'cast-out', 6, slot)).toBe(true);
            expect(offered(c, 'cast-out', 5, slot)).toBeFalsy();
        }
        expect(getEffectiveFeats(c).some(e => e.featId === 'exorcist-dedication')).toBe(false);
    });
    it('A1 Wizard Dedication still works and unlisted Wizard feats stay unavailable to another class', () => {
        const c = build('Fighter', '', 4);
        for (const raw of [false, true]) {
            const wizard = { ...c, feats: [{ featId: raw ? f('wizard-dedication').rawId! : 'wizard-dedication', source: 'class' as const, level: 2 }] };
            expect(checkPrerequisites(f('basic-arcana'), wizard).met).toBe(true);
            expect(checkPrerequisites(f('basic-arcana'), c).met).toBe(false);
        }
    });
});

describe('B1 way and methodology', () => {
    const ways: Record<string, string[]> = {
        drifter: ["drifter's-juke", 'disruptive-blur'], sniper: ["sniper's-aim", 'headshot'],
        vanguard: ['phalanx-breaker', 'blast-tackle'], pistolero: ["pistolero's-challenge"],
        triggerbrand: ['triggerbrand-salvo', 'triggerbrand-blitz'], spellshot: [],
    };
    const methods: Record<string, string[]> = {
        alchemy: ['alchemical-discoveries', 'personalized-poisoning', 'share-tincture'],
        empiricism: ['lie-detector', "empiricist's-eye", 'forensic-countermeasures'],
        interrogation: ['lie-detector', "make-'em-sweat"], forensic: ["scalpel's-point", 'surgical-shock'], esoterica: [],
    };
    for (const [cls, prefix, bySpec] of [['Gunslinger', 'way_', ways], ['Investigator', 'method_', methods]] as const) {
        it(cls + ' compares each feat against every choice including alternatives', () => {
            for (const [spec, valid] of Object.entries(bySpec)) {
                const c = build(cls, prefix + spec);
                for (const id of new Set(Object.values(bySpec).flat())) {
                    const feat = f(id);
                    expect(feat, id).toBeDefined();
                    expect(checkSlotFeatPrerequisites(feat, c, c).met, spec + ' / ' + id).toBe(valid.includes(id));
                }
            }
        });
    }
    it('reads the same legacy choices as the class panels', () => {
        const c = { ...build('Gunslinger', 'way_sniper'), classSpecializationId: 'sniper' };
        expect.soft(checkPrerequisites(f("sniper's-aim"), c).met).toBe(true);
        const old = { ...build('Investigator', ''), classSpecializationId: undefined, investigatorMethodology: 'interrogation' as const };
        expect.soft(checkPrerequisites(f('lie-detector'), old).met).toBe(true);
        expect(checkPrerequisites(f('alchemical-discoveries'), old).met).toBe(false);
    });

    it('a chosen way on Gunslinger Dedication meets only its own prerequisite', () => {
        for (const cls of ['Fighter', 'Ranger']) {
            const c = build(cls, '');
            const archet = { ...c, feats: [{ featId: f('gunslinger-dedication').rawId!, source: 'class' as const, level: 2, choiceMap: { way: 'sniper' } }] };
            expect(checkPrerequisites(f("sniper's-aim"), archet).met).toBe(true);
            expect(checkPrerequisites(f('phalanx-breaker'), archet).met).toBe(false);
        }
    });
});
