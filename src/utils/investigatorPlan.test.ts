import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeatById, getFeats } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getSlotFeats, checkSlotFeatPrerequisites, selectableFeatSkills } from './featOffers';
import { getFeatPlanChoices, setFeatPlanChoice } from './featPlanChoices';
import { pickFeat } from './featActions';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const def = (id: string) => getFeatById(id)!;
const named = (name: string) => getFeats().find(f => f.name === name)!;
const build = (level: number, name = 'Investigator') => recalculateCharacter({
    ...createEmptyCharacter(), level, classId: getClassIdByName(name)!,
    classSpecializationId: name === 'Investigator' ? 'method_interrogation' : undefined,
    manualSkillTraining: ['Athletics', 'Medicine', 'Arcana'],
});
const slot = (character: Character) => ({
    character, level: character.level, category: 'skill' as const, slotCategory: 'skill' as const,
});

describe('Investigatore nel piano', () => {
    it('Sapienza Aggiuntiva è di Intelligenza anche senza una Sapienza già scelta', () => {
        const lore = def('additional-lore');
        const wit = { ...build(3, 'Swashbuckler'), classSpecializationId: 'wit' };
        for (const c of [build(3), wit, { ...wit, extraFeatSlots: [{ level: 3, type: 'skill' as const }] }]) {
            expect.soft(getSlotFeats([lore], slot(c)).includes(lore)).toBe(c !== wit);
            expect.soft(checkSlotFeatPrerequisites(lore, c, c, slot(c)).met).toBe(c !== wit);
        }
    });
    it('Classe Doppia unisce le abilità dei due privilegi e un posto extra libera solo il suo livello', () => {
        const c = build(3);
        const both = recalculateCharacter({
            ...c, secondaryClassId: getClassIdByName('Swashbuckler'), secondaryClassSpecializationId: 'wit',
            variantRules: { ...c.variantRules, dualClass: true },
            manualSkillTraining: ['Acrobatics', 'Medicine', 'Athletics'],
        });
        const picks = (pg: Character) => selectableFeatSkills(def('assurance'), pg, pg, slot(pg));
        expect(picks(both)).toEqual(expect.arrayContaining(['Acrobatics', 'Medicine']));
        expect(picks(both)).not.toContain('Athletics');
        expect(picks({ ...both, extraFeatSlots: [{ type: 'skill', level: 3 }] })).toContain('Athletics');
        expect(picks({ ...both, extraFeatSlots: [{ type: 'skill', level: 2 }] })).not.toContain('Athletics');
    });

    it('R1 ammette prerequisiti indiretti nei posti ristretti di entrambe le classi', () => {
        for (const [name, level, target, prerequisite] of [
            ['Investigator', 3, 'Automatic Knowledge', 'assurance'],
            ['Investigator', 3, 'Dubious Knowledge', ''],
            ['Investigator', 7, 'Doublespeak', ''],
            ['Investigator', 5, "Kreighton's Cognitive Crossover", ''],
            ['Investigator', 5, 'Text Decoder', 'palatine-detective-dedication'],
            ['Investigator', 5, 'Treat Condition', 'medic-dedication'],
            ['Swashbuckler', 3, 'Rolling Landing', 'cat-fall'],
        ] as const) {
            const c = recalculateCharacter({
                ...build(level, name),
                classSpecializationId: name === 'Swashbuckler' ? 'wit' : target === 'Text Decoder' ? 'method_esoterica'
                    : target === 'Treat Condition' ? 'method_forensic' : 'method_interrogation',
                manualSkillTraining: ['Acrobatics', 'Arcana', 'Deception'],
                skillIncreases: { 3: 'Arcana', 5: 'Deception', 7: 'Deception' },
                feats: prerequisite ? [{ featId: prerequisite, source: prerequisite.endsWith('dedication') ? 'class' : 'skill',
                    level: 2, choices: prerequisite === 'assurance' ? ['Arcana'] : undefined }] : [],
            });
            const feat = named(target);
            for (const pg of [{ ...c, extraFeatSlots: [{ level, type: 'skill' as const }] }, c]) {
                expect.soft(getSlotFeats([feat], slot(pg)).length, target).toBe(1);
                expect.soft(checkSlotFeatPrerequisites(feat, pg, pg, slot(pg)).met, target).toBe(true);
            }
        }
        const swash = { ...build(7, 'Swashbuckler'), classSpecializationId: 'wit' };
        expect(getSlotFeats([named('Doublespeak')], slot(swash))).toHaveLength(0);
    });

    it('I4 limita solo il posto dispari senza extra, anche nella preselezione', () => {
        const titan = def('titan-wrestler');
        const medicine = def('battle-medicine');
        const lore = def('additional-lore');
        const verify = (c: Character, allowed: boolean) => {
            const list = getSlotFeats([titan, medicine, lore], slot(c));
            expect.soft(list.includes(titan)).toBe(allowed);
            expect.soft(checkSlotFeatPrerequisites(titan, c, c, slot(c)).met).toBe(allowed);
            expect.soft(list.includes(medicine) && list.includes(lore)).toBe(true);
        };
        for (const level of [2, 3, 5, 7, 19, 20]) {
            const c = build(level);
            verify(c, level % 2 === 0);
            verify({ ...c, extraFeatSlots: [{ level, type: 'skill' }] }, true);
            verify({ ...c, extraFeatSlots: [{ level: 2, type: 'skill' }, { level, type: 'general' }] }, level % 2 === 0);
        }
        for (const name of ['Rogue', 'Fighter']) verify(build(3, name), true);
    });

    it('I4 Garanzia e Addestramento nelle Abilità rispettano il posto anche riaprendo', () => {
        const c = build(3);
        const query = slot(c);
        expect.soft(selectableFeatSkills(def('assurance'), c, c, query)).not.toContain('Athletics');
        expect.soft(selectableFeatSkills(def('skill-training'), c, c, query)).not.toContain('Stealth');
        const extra: Character = { ...c, extraFeatSlots: [{ type: 'skill', level: 3 }] };
        const picked = pickFeat(extra, { selectionType: 'skillFeat', selectionLevel: 3, selectionSlotIndex: 0, entryIndex: null },
            { feat: def('assurance'), source: 'skill' })!;
        const index = picked.feats.findIndex(f => def(f.featId)?.id === 'assurance');
        const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
        const options = (pg: Character) => getFeatPlanChoices(pg, labels, index)[0].options.map(x => x.value);
        expect(options(picked)).toContain('Athletics');
        const saved = setFeatPlanChoice(picked, index, 'assurance', 'Athletics');
        const low = recalculateCharacter({ ...saved, level: 1, extraFeatSlots: [] });
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...low, level: 3 })));
        expect(reopened.feats[index].choices).toContain('Athletics');
        // A stored answer stays visible until replaced, as for Stylish Tricks (B1989).
        expect(options(reopened)).toContain('Athletics');
        const changed = setFeatPlanChoice(reopened, index, 'assurance', 'Medicine');
        expect.soft(options(changed)).not.toContain('Athletics');
        expect(setFeatPlanChoice(changed, index, 'assurance', 'Athletics') === changed).toBe(true);
        expect(options(reopened)).toEqual(expect.arrayContaining(['Arcana', 'Medicine', 'Diplomacy']));
        expect(setFeatPlanChoice(reopened, index, 'assurance', 'Stealth') === reopened).toBe(true);
    });

    it('I8 accetta entrambe le classi di Shared Sight e riconosce le altre varianti con suffisso', () => {
        for (const [name, target, prerequisite] of [
            ['Bard', 'Shared Sight', 'Soulsight (Bard)'],
            ['Sorcerer', 'Shared Sight', 'Soulsight (Sorcerer)'],
            ['Alchemist', 'Advanced Efficient Alchemy', 'Efficient Alchemy (Alchemist)'],
            ['Animist', 'Apparition Cloud', 'Spirit Familiar (Animist)'],
        ]) {
            const feat = named(target);
            const c = build(feat.level, name);
            const required = named(prerequisite);
            const check = (pg: Character) => checkSlotFeatPrerequisites(feat, pg, pg, { slotCategory: 'class', classId: pg.classId });
            expect.soft(check(c).met, target).toBe(false);
            for (const featId of [required.id, required.rawId!]) {
                expect.soft(check({ ...c, feats: [{ featId, level: required.level, source: 'class' }] }).met, prerequisite).toBe(true);
            }
        }
    });

    it('I8 risolve il prerequisito nella classe del talento e rifiuta la versione omonima', () => {
        for (const [name, level, target, prerequisite, other] of [
            ['Investigator', 16, 'Implausible Purchase (Investigator)', 'Predictive Purchase (Investigator)', 'Predictive Purchase (Rogue)'],
            ['Rogue', 18, 'Implausible Purchase (Rogue)', 'Predictive Purchase (Rogue)', 'Predictive Purchase (Investigator)'],
            ['Rogue', 12, 'Ricochet Feint', 'Ricochet Stance (Rogue)', 'Ricochet Stance (Fighter)'],
        ] as const) {
            const feat = named(target);
            const c = build(level, name);
            const check = (id?: string, at = 1) => {
                const pg: Character = id ? { ...c, feats: [{ featId: id, level: at, source: 'class' }] } : c;
                return checkSlotFeatPrerequisites(feat, pg, pg, { slotCategory: 'class', classId: pg.classId });
            };
            expect.soft(check().met, target).toBe(false);
            expect.soft(check(named(other).id).met, other).toBe(false);
            const required = named(prerequisite);
            for (const id of [required.id, required.rawId!]) {
                expect.soft(check(id, level + 1).met).toBe(false);
                expect.soft(check(id, required.level).met).toBe(true);
                expect.soft(check(id, required.level).warnings ?? []).toEqual([]);
            }
        }
    });
});
