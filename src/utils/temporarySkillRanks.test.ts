/**
 * Gradi temporanei dei preparativi giornalieri (Studi Flessibili, Player Core 2 r. 6609; Tomo del Taumaturgo, Dark Archive
 * Remastered r. 2818-2819): non valgono per un aumento di abilità né per un'opzione permanente come un talento o una sua concessione.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSkillProficienciesBeforeIncrease, recalculateCharacter } from './characterRecalculator';
import { getPrerequisiteCharacter } from './featOffers';
import { getSkillTrainingOffer, isSkillAlreadyTrained } from './skillActions';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));
const rank = (skills: Character['skills'], name: string) => skills.find(s => s.name === name)?.proficiency ?? 'untrained';
const flexible = (skill: string, featId = 'flexible-studies'): CharacterFeat =>
    ({ featId, level: 1, source: 'class', slotType: 'class', choiceMap: { flexibleStudies: skill } });

describe('gradi temporanei e opzioni permanenti', () => {
    it('correttivo R5: Studi Flessibili su Inganno non porta la Dedizione del Damerino a Esperto; cambiare la preparazione non cambia il grado', () => {
        const base = fixture('Q19b-investigatore-L9');
        expect(rank(recalculateCharacter(base).skills, 'Deception')).toBe('untrained');
        const dandy: CharacterFeat = { featId: 'dandy-dedication', level: 2, source: 'class', slotType: 'archetype' };
        const withPick = (pick: string, featId?: string) => recalculateCharacter({
            ...base, variantRules: { ...base.variantRules!, freeArchetype: true }, feats: [...base.feats, flexible(pick, featId), dandy],
        });
        // il Damerino addestra Inganno (Esperto solo se già addestrato davvero)
        expect(rank(withPick('deception').skills, 'Deception')).toBe('trained');
        expect(rank(withPick('intimidation').skills, 'Deception')).toBe('trained');
        // anche col talento salvato col suo _id di Foundry
        expect(rank(withPick('deception', '9bgl6qYWKHzqWZj0').skills, 'Deception')).toBe('trained');
    });

    it('correttivo R6: per i prerequisiti di un talento conta solo il grado permanente', () => {
        const base = recalculateCharacter(fixture('Q19b-investigatore-L9'));
        expect(rank(base.skills, 'Intimidation')).toBe('untrained');
        const temp = recalculateCharacter({ ...base, feats: [...base.feats, flexible('intimidation')] });
        // sulla scheda Studi Flessibili addestra Intimidazione, ma non come prerequisito
        expect(rank(temp.skills, 'Intimidation')).toBe('trained');
        const view = getPrerequisiteCharacter(temp, 9)!;
        expect(rank(view.skills, 'Intimidation')).toBe('untrained');
        // la stessa scheda dà la stessa vista: le cache dei prerequisiti, per identità, restano valide
        expect(getPrerequisiteCharacter(temp, 9)).toBe(view);
        expect(view.feats.some(f => f.featId === 'flexible-studies')).toBe(true);
        // un livello più basso (vista ricalcolata) si comporta allo stesso modo
        expect(rank(getPrerequisiteCharacter(temp, 4)!.skills, 'Intimidation')).toBe('untrained');
        // addestrata davvero (aumento del 2°), resta addestrata
        const real = recalculateCharacter({ ...temp, skillIncreases: { ...temp.skillIncreases, 2: 'Intimidation' } });
        expect(rank(getPrerequisiteCharacter(real, 9)!.skills, 'Intimidation')).not.toBe('untrained');
    });

    it('correttivo B2: il grado del Tomo non compare prima dell\'aumento di abilità (resta sulla scheda)', () => {
        const thaumaturge = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Thaumaturge')!, level: 3,
            thaumaturgeImplements: { implements: ['tome'], tomeSkills: ['Medicine'], esotericaPool: 0 },
        } as Character);
        expect(rank(thaumaturge.skills, 'Medicine')).toBe('expert');
        expect(rank(getSkillProficienciesBeforeIncrease(thaumaturge, 3), 'Medicine')).toBe('untrained');
    });

    it('correttivo 2, R6: le opzioni-talento del piano (Addestramento Generale) leggono solo il grado permanente', () => {
        const base = recalculateCharacter(fixture('Q19b-investigatore-L9'));
        expect(rank(base.skills, 'Intimidation')).toBe('untrained');
        const generalTraining: CharacterFeat = { featId: 'general-training', level: 1, source: 'ancestry', slotType: 'ancestry' };
        const labels = { t: (key: string) => key, language: 'it' as const, getName: (e: { name: string; nameIt?: string }) => e.nameIt || e.name };
        // la casella del talento scelto da Addestramento Generale (la voce aggiunta qui)
        const offered = (c: Character) => {
            const index = c.feats.findIndex(f => f.featId === 'general-training' && f.slotType === 'ancestry' && f.level === 1);
            return getFeatPlanChoices(c, labels).filter(s => s.parentId === `feat-${index}`)
                .flatMap(s => s.options.map(o => getFeatById(o.value)?.id));
        };
        // Intimidazione solo da Studi Flessibili: Intimidating Glare non si offre
        const temp = recalculateCharacter({ ...base, feats: [...base.feats, generalTraining, flexible('intimidation')] });
        expect(rank(temp.skills, 'Intimidation')).toBe('trained');
        expect(offered(temp)).not.toContain('intimidating-glare');
        expect(offered(temp).length).toBeGreaterThan(10);
        // Intimidazione addestrata davvero al 1° (una scelta dell'addestramento): si offre
        const picks = base.manualSkillTraining ?? [];
        const real = recalculateCharacter({ ...base, feats: [...base.feats, generalTraining], manualSkillTraining: ['Intimidation', ...picks.slice(1)] });
        expect(rank(real.skills, 'Intimidation')).not.toBe('untrained');
        expect(offered(real)).toContain('intimidating-glare');
    });

    it('l\'addestramento del 1° non tratta come già addestrata un\'abilità dei preparativi giornalieri', () => {
        const base = recalculateCharacter(fixture('Q19b-investigatore-L9'));
        const temp = recalculateCharacter({ ...base, feats: [...base.feats, flexible('intimidation')] });
        expect(rank(temp.skills, 'Intimidation')).toBe('trained');
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(temp), 'Intimidation', false)).toBe(false);
        const thaumaturge = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Thaumaturge')!, level: 3,
            thaumaturgeImplements: { implements: ['tome'], tomeSkills: ['Medicine'], esotericaPool: 0 },
        } as Character);
        expect(isSkillAlreadyTrained(getSkillTrainingOffer(thaumaturge), 'Medicine', false)).toBe(false);
    });
});
