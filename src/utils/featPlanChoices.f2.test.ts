import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { backgrounds } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { getDeities } from '../data/deities';
import { getFeatById } from '../data/pf2e-loader';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { getFeatPlanChoices } from './featPlanChoices';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { recalculateCharacter } from './characterRecalculator';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels = (language: 'en' | 'it'): PlanChoiceLabels => ({
    language,
    t: key => (language === 'it' ? italian : en)[key] || key,
    getName: entity => language === 'it' ? entity.nameIt || entity.name : entity.name,
});

describe('F2: descrizioni nelle scelte del piano (LOW QA v7)', () => {
    it.each(['en', 'it'] as const)('Domain Initiate: ogni dominio ha la propria descrizione con il suo incantesimo di dominio (%s)', language => {
        const deity = getDeities().find(d => d.name === 'Sarenrae')!;
        const ch: Character = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 1, deityId: deity.id,
            feats: [{ featId: 'domain-initiate', level: 1, source: 'class', slotType: 'class' }],
        });
        const slot = getFeatPlanChoices(ch, labels(language)).find(s => s.options.length > 1 && s.options.some(o => /fire|fuoco/i.test(o.label)));
        expect(slot).toBeDefined();
        const descriptions = slot!.options.map(o => o.description);
        expect(descriptions.every(Boolean)).toBe(true);
        expect(new Set(descriptions).size).toBe(descriptions.length);
        expect(descriptions.every(d => d!.includes(labels(language).t('featChoice.domainSpell')))).toBe(true);
    });

    it('Deep Lore: ogni opzione di ogni grado spiega cosa concede il grado', () => {
        const ch: Character = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Bard')!, level: 18,
            feats: [{ featId: 'deep-lore', level: 18, source: 'class', slotType: 'class' }],
        });
        const slots = getFeaturePlanChoices(ch, labels('it')).filter(s => s.id.startsWith('deep-lore-'));
        expect(slots).toHaveLength(10);
        slots.forEach((slot, i) => {
            expect(slot.description).toContain(`grado ${i + 1}`);
            expect(slot.options.length).toBeGreaterThan(0);
            expect(slot.options.every(o => o.description?.includes(`grado ${i + 1}`))).toBe(true);
        });
        expect(en['deepLore.rankDescription']).toContain('{rank}');
        expect(italian['deepLore.rankDescription']).toContain('{rank}');
    });

    it('sfondo con abilita\' a scelta (Scout, Ranger): lo slot di sovrapposizione mostra la descrizione dello sfondo', () => {
        const scout = backgrounds.find(b => b.name === 'Scout')!;
        const ch: Character = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Ranger')!, backgroundId: scout.id });
        const slot = getFeaturePlanChoices(ch, labels('en')).find(s => s.id === 'background-overlap');
        expect(slot).toBeDefined();
        expect(slot!.description?.trim()).toBeTruthy();
    });

    it('Spellshot: la scelta "se gia\' addestrato" non offre abilita\' gia\' addestrate', () => {
        const ch: Character = recalculateCharacter({
            ...createEmptyCharacter(), classId: getClassIdByName('Gunslinger')!, level: 4, classSpecializationId: 'way_spellshot',
        });
        expect(ch.feats.some(f => getFeatById(f.featId)?.id === 'spellshot-dedication')).toBe(true);
        const slot = getFeatPlanChoices(ch, labels('en')).find(s => s.id.includes('conditionalSkill'));
        expect(slot).toBeDefined();
        const trainedBefore = new Set(recalculateCharacter({ ...ch, feats: ch.feats.filter(f => getFeatById(f.featId)?.id !== 'spellshot-dedication') })
            .skills.filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase()));
        expect(trainedBefore.has('arcana')).toBe(true);
        expect(slot!.options.map(o => o.value.toLowerCase()).filter(v => trainedBefore.has(v))).toEqual([]);
        expect(slot!.options.length).toBeGreaterThan(5);
    });
});
