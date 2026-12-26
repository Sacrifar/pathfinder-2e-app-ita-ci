import { beforeAll, describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import {
    canSelectFeatWithDedicationConstraint, findIrregularDedications, isFeatOfArchetype, recalculateDedicationTracking,
    removeDedicationAndArchetypeFeats, updateDedicationTrackingOnAdd,
} from './archetypeDedication';
import { applyFeatSelection } from './featSelection';
import { getClassIdByName } from '../data/classMetadata';
import { emptyCustomClass } from './customClass';
import { getCustomPack, setCustomPack } from './customPack';

const feat = (name: string) => getFeats().find(f => f.name === name)!;

describe('D1/D3: appartenenza nel posto di classe', () => {
    beforeAll(() => {
        const previous = getCustomPack();
        setCustomPack({ ...previous, classes: [
            { ...emptyCustomClass('custom:bow', 'Bow'), additionalFeatTraits: ['fighter'] },
            emptyCustomClass('custom:other', 'Other'),
        ] });
        return () => setCustomPack(previous);
    });

    const pick = (name: string, level: number): CharacterFeat => ({
        featId: feat(name).id, source: 'class', slotType: 'class', level,
    });

    it('N4: anche l’anteprima di Tiro di Supporto nel posto gratuito del Guerriero usa il posto salvato', () => {
        const base = createEmptyCharacter();
        const archer = recalculateDedicationTracking({ ...base, level: 4, classId: getClassIdByName('Fighter')!,
            variantRules: { ...base.variantRules, freeArchetype: true }, feats: [pick('Archer Dedication', 2)] });
        const sheet: Character = { ...archer, feats: [...archer.feats, { ...pick('Assisting Shot', 4), slotType: 'archetype' }] };
        expect(updateDedicationTrackingOnAdd(sheet, feat('Assisting Shot'), 4).archetypeDedications?.archer.featsCount).toBe(2);
        expect(archer.archetypeDedications?.archer.featsCount).toBe(1);
    });

    it.each([false, true])('N3: Mago ripreso all’8°, ordine salvato inverso %s', reverse => {
        const take = (sheet: Character, name: string, level: number) => applyFeatSelection(sheet, {
            feat: feat(name), source: 'class', slotType: 'class', level,
        }, 0)!;
        const base = { ...createEmptyCharacter(), level: 10, classId: getClassIdByName('Fighter')! };
        const wizard = take(base, 'Wizard Dedication', 2);
        const basic = take(wizard, 'Basic Wizard Spellcasting', 4);
        const full = take(basic, 'Arcane School Spell', 6);
        expect(full.archetypeDedications?.wizard.featsCount).toBe(3);
        const replaced = take(full, 'Double Slice', 2);
        expect(replaced.archetypeDedications?.wizard).toBeUndefined();
        const again = take(replaced, 'Wizard Dedication', 8);
        const sheet = reverse ? recalculateDedicationTracking({ ...again, feats: [...again.feats].reverse() }) : again;
        const next = feat('Rogue Dedication');
        const check = canSelectFeatWithDedicationConstraint(sheet, next, 10);
        const warnings = findIrregularDedications(take(sheet, next.name, 10));
        expect.soft(check.irregular).toBe(true);
        expect.soft(check.constraints).toEqual(warnings[0]?.constraints);
        expect(warnings[0]?.constraints).toMatchObject([{ archetypeName: 'wizard', remainingFeatsNeeded: 2 }]);
        expect.soft(sheet.archetypeDedications?.wizard).toEqual({ dedicationLevel: 8, featsCount: 1 });
        const remaining = removeDedicationAndArchetypeFeats(sheet, feat('Wizard Dedication').id).character;
        expect(remaining.feats.filter(f => f.source === 'class')).toEqual(sheet.feats.filter(f => f.source === 'class' && f.level < 8));
    });

    const grid = [
        { cls: 'Fighter', native: true }, { cls: 'Rogue', native: false },
        { cls: 'custom:bow', native: true }, { cls: 'custom:other', native: false },
    ].flatMap(c => [2, 4, 6].flatMap(level => [true, false].flatMap(before =>
        [1, 2].map(count => ({ ...c, level, before, count })))));

    it.each(grid)('$cls, Tiro al $level, Arciere prima=$before, Dedizioni=$count', ({ cls, native, level, before, count }) => {
        const shot = { ...pick('Assisting Shot', level), featId: feat('Assisting Shot').rawId! };
        const archer = pick('Archer Dedication', before ? 1 : level + 2);
        const duo = pick('Sniping Duo Dedication', 2);
        // Entrambi lo offrono al 4°. L'ordine salvato è volutamente diverso da quello dei livelli.
        const sources = count === 2 ? [duo, archer] : [archer];
        const owner = native || level < 4 ? undefined : before ? archer : count === 2 ? duo : undefined;
        const sheet = { ...createEmptyCharacter(), level: 12, classId: cls.startsWith('custom:') ? cls : getClassIdByName(cls)!,
            feats: [shot, ...sources] };
        const tracking = recalculateDedicationTracking(sheet).archetypeDedications!;
        const probe = pick('Wizard Dedication', 12);
        const warning = findIrregularDedications({ ...sheet, feats: [...sheet.feats, probe] }).find(w => w.featId === probe.featId)!;
        for (const source of sources) {
            const name = source === archer ? 'archer' : 'sniping duo';
            const expected = source === owner ? 2 : 1;
            const result = removeDedicationAndArchetypeFeats(sheet, source.featId);
            expect.soft(result.character.feats, name).toEqual(sheet.feats.filter(f => f !== source && (f !== shot || owner !== source)));
            expect.soft(tracking[name]?.featsCount, name).toBe(expected);
            expect.soft(warning.constraints.find(c => c.archetypeName === name)?.featsCount, name).toBe(expected);
        }
    });

    it.each([
        ['Cavalier', 'Mammoth Lord', 'Trampling Charge', 2, 12, 10],
        ['Cavalier', 'Mammoth Lord', 'Trampling Charge', 4, 2, 10],
        ['Cavalier', 'Mammoth Lord', 'Trampling Charge', 4, 2, 12],
        ['Cavalier', 'Mammoth Lord', 'Trampling Charge', 2, 4, 12],
        ['Wizard', 'Spellshot', 'Basic Wizard Spellcasting', 2, 4, 6],
        ['Wizard', 'Spellshot', 'Basic Wizard Spellcasting', 4, 2, 6],
        ['Wizard', 'Spellshot', 'Basic Wizard Spellcasting', 1, 2, 2],
        ['Wizard', 'Spellshot', 'Basic Wizard Spellcasting', 2, 1, 2],
    ] as const)('%s prevale su %s per %s (livelli %i, %i, %i)', (owner, other, talent, first, second, level) => {
        const ordinary = pick(talent, level);
        const sheet = { ...createEmptyCharacter(), level: 12, classId: getClassIdByName('Rogue')!,
            feats: [pick(other + ' Dedication', second), pick(owner + ' Dedication', first), ordinary] };
        for (const name of [owner, other]) {
            const id = feat(name + ' Dedication').rawId!;
            const result = removeDedicationAndArchetypeFeats(sheet, id);
            expect.soft(result.character.feats).toEqual(sheet.feats.filter(f =>
                f.featId !== feat(name + ' Dedication').id && (f !== ordinary || name !== owner)));
            expect.soft(recalculateDedicationTracking(sheet).archetypeDedications![name.toLowerCase()].featsCount).toBe(name === owner ? 2 : 1);
        }
    });
});

describe('archetype membership (6.1)', () => {
    it('class feats that share a class trait with the archetype are not archetype feats', () => {
        expect(isFeatOfArchetype(feat('Reach Spell'), 'cleric')).toBe(false);
        expect(isFeatOfArchetype(feat('Basic Cleric Spellcasting'), 'cleric')).toBe(true);
    });

    it('name prefixes only match whole words', () => {
        const fake = { ...feat('Basic Cleric Spellcasting'), name: 'Marshall Fiendish Forces', traits: ['archetype'], prerequisites: [] };
        expect(isFeatOfArchetype(fake, 'marshal')).toBe(false);
    });

    it('removing a dedication keeps the class own feats and other dedications', () => {
        const wizard = classes.find(c => c.name === 'Wizard')!.id;
        const ch = {
            ...createEmptyCharacter(), classId: wizard, level: 6,
            feats: [
                { featId: feat('Cleric Dedication').id, level: 2, source: 'class' },
                { featId: feat('Reach Spell').id, level: 2, source: 'class' },
                { featId: feat('Basic Cleric Spellcasting').id, level: 4, source: 'class' },
            ],
        } as unknown as Character;
        expect(recalculateDedicationTracking(ch).archetypeDedications?.cleric?.featsCount).toBe(2);
        const out = removeDedicationAndArchetypeFeats(ch, feat('Cleric Dedication').id);
        expect(out.character.feats.map(f => f.featId)).toEqual([feat('Reach Spell').id]);
    });
});
