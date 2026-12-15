/** L2 del banco: addestramento e aumenti di abilità come funzioni (offerta e applicazione), su schede vere di scripts/qa/fixtures */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSkillProficienciesBeforeIncrease } from './characterRecalculator';
import {
    applyExtraSkillIncrease, applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getMaxProficiency,
    getNextProficiency, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick,
} from './skillActions';
import type { Character } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

describe('abilità addestrate', () => {
    const offer = getSkillTrainingOffer(fixture('Q19b-investigatore-L9'));

    it('quelle di classe e background risultano già addestrate e non si scelgono', () => {
        expect(offer.autoTrainedSkills.map(s => s.toLowerCase())).toContain('society');
        expect(isSkillAlreadyTrained(offer, 'Society', false)).toBe(true);
        expect(isSkillAlreadyTrained(offer, 'Performance', false)).toBe(false);
    });

    it('oltre i posti non si aggiunge; una scelta già fatta si toglie', () => {
        const full = Array.from({ length: offer.totalSlots }, (_, i) => `x${i}`);
        expect(toggleSkillPick(offer, full, 'Deception')).toEqual(full);
        expect(toggleSkillPick(offer, ['Deception'], 'Deception')).toEqual([]);
    });

    it('«Applica»: addestrate le scelte e le gratuite, la scelta finisce in manualSkillTraining', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const built = buildSkillTraining(offer, ['Deception']);
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Society')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Performance')?.proficiency).toBe('untrained');
        expect(built.classSkillChoice).toBeUndefined();
        const result = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(result.manualSkillTraining).toEqual(['Deception']);
        expect(result.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
    });
});

describe('aumenti di abilità', () => {
    it('il tetto del livello', () => {
        expect([3, 7, 15].map(getMaxProficiency)).toEqual(['expert', 'master', 'legendary']);
        expect(getNextProficiency('legendary')).toBeNull();
    });

    it('al 3° non si offre chi è già Esperto; al 7° sì', () => {
        const sheet = fixture('Q19b-investigatore-L9');
        const ranks = getSkillProficienciesBeforeIncrease(sheet, 7);
        const experts = ranks.filter(s => s.proficiency === 'expert').map(s => s.name);
        expect(experts.length).toBeGreaterThan(0);
        expect(getIncreasableSkills(ranks, 3).map(s => s.name)).not.toContain(experts[0]);
        expect(getIncreasableSkills(ranks, 7).map(s => s.name)).toContain(experts[0]);
        expect(getSkillRank(ranks, experts[0].toUpperCase())).toBe('expert');
    });

    it('aumento normale e aumento aggiunto a mano, senza toccare la scheda in ingresso', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        expect(applySkillIncrease(sheet, 3, 'Deception').skillIncreases?.[3]).toBe('Deception');
        expect(applyExtraSkillIncrease(sheet, 4, 1, 'Deception').extraSkillIncreaseChoices?.[4]).toEqual(['', 'Deception']);
    });
});
