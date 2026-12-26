import { describe, expect, it } from 'vitest';
import { buildLevelSections } from '../components/desktop/levelSections';
import { getClassById, getFeatById } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getCharacterActions } from './characterActions';
import { removeDedicationAndArchetypeFeats } from './archetypeDedication';
import { recalculateCharacter } from './characterRecalculator';
import { checkSlotFeatPrerequisites, getSlotFeats } from './featOffers';
import { getEffectiveFeats } from './featSlotUsage';
import { getSetAsideFeats } from './ignoredFeats';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { checkPrerequisites } from './prereqValidator';
import { getFeatsByLevel } from './printLevels';
import { localizedName, makePrintTranslator } from './printSheet';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';

const form = getFeatById('form-lock')!;
const monk = getClassIdByName('Monk')!;
const fighter = getClassIdByName('Fighter')!;
const base = createEmptyCharacter();
const sheet = (dual: boolean): Character => ({
    ...base, level: 14, classId: dual ? fighter : monk, secondaryClassId: dual ? monk : undefined,
    variantRules: { ...base.variantRules, dualClass: dual, freeArchetype: true },
});
const offered = (character: Character, classId?: string) => getSlotFeats([form], {
    character, category: 'class', level: character.level, classId, archetypeOnly: !classId,
});
const action = (c: Character) => getCharacterActions(c, 'en').filter(a => a.name === form.name);

describe('Form Lock (Player Core 2, pp. 125 e 223)', () => {
    for (const dual of [false, true]) {
        const slotType = dual ? 'secondClass' : 'class';
        it(`offerta e prerequisito nel posto ${slotType} del Monaco`, () => {
            const c = sheet(dual);
            expect(offered({ ...c, level: 13 }, monk)).toEqual([]);
            expect(offered(c, monk)).toMatchObject([{ id: form.id, prerequisites: [], traits: ['attack', 'monk'] }]);
            expect(checkSlotFeatPrerequisites(form, c, c).met).toBe(true);
            expect(checkPrerequisites(form, c).met).toBe(true);
            expect(offered(c)).toEqual([]);
            expect(checkSlotFeatPrerequisites(form, c, c, { archetypeOnly: true }).met).toBe(false);
            if (dual) {
                expect(offered(c, fighter)).toEqual([]);
                expect(checkSlotFeatPrerequisites(form, c, c, { classId: fighter }).met).toBe(false);
                expect(offered({ ...c, variantRules: { ...c.variantRules, dualClass: false } }, monk)).toEqual([]);
            }
        });

        it(`posto ${slotType} in gioco, nel piano e in stampa anche dopo la riapertura`, () => {
            for (const featId of [form.id, form.rawId!]) {
                const pick: CharacterFeat = { featId, level: 14, slotType, source: 'class' };
                const c = recalculateCharacter({ ...sheet(dual), feats: [pick] });
                const low = recalculateCharacter({ ...c, level: 13 });
                expect(action(low)).toHaveLength(0);
                const reopened = prepareStoredCharacter(structuredClone(low));
                for (const character of [c, recalculateCharacter({ ...reopened, level: 14 })]) {
                    expect(action(character)).toHaveLength(1);
                    expect(getSetAsideFeats(character)).toEqual([]);
                    expect(getUnmetDedicationFeats(character)).toEqual([]);
                    const selectedClass = getClassById(character.classId)!;
                    const rows = buildLevelSections({
                        character, selectedClass, language: 'en', t: makePrintTranslator('en'),
                        getName: e => localizedName(e, 'en'), choiceSummary: () => '',
                        ancestryName: '', className: selectedClass.name, secondaryClassName: dual ? 'Monk' : null,
                        backgroundName: '', heritageName: '', selectedAncestry: undefined, selectedBackground: undefined,
                        onOpenSelection: () => {}, openChoiceModal: () => {},
                    });
                    expect(rows.flatMap(r => r.choices).find(r => r.type === slotType + 'Feat' && r.featEntryIndex === 0)?.value).toBe(form.name);
                    const printed = getFeatsByLevel(character, 'en')[13].slots.find(s => s.type === slotType);
                    expect(printed?.name).toBe(form.name);
                    expect(printed?.invalid).toBeUndefined();
                }
                if (dual) expect(action({ ...c, variantRules: { ...c.variantRules, dualClass: false } })).toHaveLength(0);
            }
        });
    }

    it('solo Wrestler offre il posto di archetipo, anche al Monaco', () => {
        const pick: CharacterFeat = { featId: form.id, level: 14, slotType: 'archetype', source: 'class' };
        for (const [classId, ded] of [[monk, 'wrestler'], [fighter, 'monk']]) {
            const c = prepareStoredCharacter({ ...sheet(false), classId, feats: [
                { featId: ded + '-dedication', level: 2, slotType: 'class', source: 'class' },
            ] });
            expect(offered(c)).toHaveLength(ded === 'wrestler' ? 1 : 0);
            expect(checkSlotFeatPrerequisites(form, c, c, { archetypeOnly: true }).met).toBe(ded === 'wrestler');
            expect(getEffectiveFeats({ ...c, feats: [...c.feats, pick] }).includes(pick)).toBe(ded === 'wrestler');
            if (ded === 'wrestler') {
                for (const slotType of ['class', 'archetype'] as const) {
                    const both = { ...c, feats: [...c.feats, { ...pick, slotType }] };
                    const removed = removeDedicationAndArchetypeFeats(both, 'wrestler-dedication');
                    expect(removed.character.feats.some(f => f.featId === form.id)).toBe(slotType === 'class');
                }
            }
        }
        expect(getEffectiveFeats({ ...sheet(false), feats: [pick] })).toEqual([]);
    });
});
