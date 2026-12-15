/** L2 del banco: addestramento e aumenti di abilità come funzioni (offerta e applicazione), su schede vere di scripts/qa/fixtures */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSkillProficienciesBeforeIncrease } from './characterRecalculator';
import {
    applyExtraSkillIncrease, applySkillIncrease, applySkillTraining, buildSkillTraining, getIncreasableSkills, getMaxProficiency,
    getNextProficiency, getSavedSkillIncrease, getSkillRank, getSkillTrainingOffer, isSkillAlreadyTrained, toggleSkillPick,
} from './skillActions';
import { backgrounds, skills as allSkills } from '../data';
import type { Character } from '../types';

const fixture = (name: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${name}.json`), 'utf8'));

function frozen<T>(value: T): T {
    if (value && typeof value === 'object') {
        Object.values(value).forEach(frozen);
        Object.freeze(value);
    }
    return value;
}

const RANKS = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const rankOf = (character: Character, name: string) => RANKS.indexOf(character.skills.find(s => s.name === name)?.proficiency ?? 'untrained');

describe('abilità addestrate', () => {
    /** Un'offerta nuova per ogni prova: contiene array e un Set che le prove potrebbero cambiare */
    const makeOffer = (sheet: Character = fixture('Q19b-investigatore-L9')) => getSkillTrainingOffer(sheet);

    it('quelle di classe e background risultano già addestrate e non si scelgono', () => {
        const offer = makeOffer();
        expect(offer.autoTrainedSkills.map(s => s.toLowerCase())).toContain('society');
        expect(isSkillAlreadyTrained(offer, 'Society', false)).toBe(true);
        expect(isSkillAlreadyTrained(offer, 'Performance', false)).toBe(false);
    });

    it('il background concede le sue abilità (Scout: Sopravvivenza), non scelte e addestrate in scheda', () => {
        const scout = backgrounds.find(b => b.name === 'Scout')!;
        const sheet = { ...fixture('Q19b-investigatore-L9'), backgroundId: scout.id, manualSkillTraining: [] };
        const offer = makeOffer(sheet);
        expect(offer.backgroundSkills).toContain('survival');
        expect(isSkillAlreadyTrained(offer, 'Survival', false)).toBe(true);
        expect(toggleSkillPick(offer, [], 'Survival')).toEqual(['Survival']);
        const built = buildSkillTraining(offer, ['Deception']);
        expect(built.skills.find(s => s.name === 'Survival')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
    });

    it('oltre i posti non si aggiunge; una scelta già fatta si toglie', () => {
        const offer = makeOffer();
        const full = Array.from({ length: offer.totalSlots }, (_, i) => `x${i}`);
        expect(toggleSkillPick(offer, full, 'Deception')).toEqual(full);
        expect(toggleSkillPick(offer, ['Deception'], 'Deception')).toEqual([]);
    });

    it('«Applica»: addestrate le scelte e le gratuite, la scelta finisce in manualSkillTraining', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const built = buildSkillTraining(makeOffer(), ['Deception']);
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Society')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Performance')?.proficiency).toBe('untrained');
        expect(built.classSkillChoice).toBeUndefined();
        const result = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(result.manualSkillTraining).toEqual(['Deception']);
        expect(result.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
    });

    it('l\'offerta restituita è una copia: modificarla non cambia le offerte successive né i dati', () => {
        const sheet = fixture('DC2-guerriero-mago-L5');
        const clean = makeOffer(sheet);
        const expected = JSON.parse(JSON.stringify({ ...clean, otherTrainedSkills: [...clean.otherTrainedSkills] }));
        const spoiled = makeOffer(sheet);
        for (const value of Object.values(spoiled)) {
            if (Array.isArray(value)) { value.push('x'); value.reverse(); value.length = 0; }
            if (value instanceof Set) value.clear();
        }
        const again = makeOffer(sheet);
        expect(JSON.parse(JSON.stringify({ ...again, otherTrainedSkills: [...again.otherTrainedSkills] }))).toEqual(expected);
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

    /** Un'abilità offerta al livello, che nessun altro aumento della scheda tocca: il suo grado deve salire di uno */
    const untouched = (sheet: Character, level: number, extraIndex?: number) => {
        const used = new Set([...Object.values(sheet.skillIncreases ?? {}), ...Object.values(sheet.extraSkillIncreaseChoices ?? {}).flat()].map(s => s.toLowerCase()));
        const ranks = getSkillProficienciesBeforeIncrease(sheet, level, extraIndex);
        return getIncreasableSkills(ranks, level).filter(s => !used.has(s.name.toLowerCase()) && getSkillRank(ranks, s.name) !== 'untrained')[0].name;
    };

    it('aumento normale: la scheda salvata porta l\'abilità al grado successivo, senza toccare quella in ingresso', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const pick = untouched(sheet, 3);
        const result = applySkillIncrease(sheet, 3, pick);
        expect(result.skillIncreases?.[3]).toBe(pick);
        expect(rankOf(result, pick)).toBe(rankOf(sheet, pick) + 1);
        expect(sheet.skillIncreases?.[3]).not.toBe(pick);
    });

    it('aumento aggiunto a mano su una casella che esiste (due aumenti in più al 5°): il grado sale', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), extraSkillIncreases: { 5: 2 } });
        const pick = untouched(sheet, 5, 1);
        const result = applyExtraSkillIncrease(sheet, 5, 1, pick);
        expect(result.extraSkillIncreaseChoices?.[5]).toEqual(['', pick]);
        expect(rankOf(result, pick)).toBe(rankOf(sheet, pick) + 1);
        // anche la prima casella, scelta da sola, è un aumento
        expect(applyExtraSkillIncrease(sheet, 5, 0, pick).extraSkillIncreaseChoices?.[5]).toEqual([pick]);
        expect(rankOf(applyExtraSkillIncrease(sheet, 5, 0, pick), pick)).toBe(rankOf(sheet, pick) + 1);
    });

    it('l\'aumento salvato si ritrova, anche nelle caselle aggiunte', () => {
        const sheet = { ...fixture('Q19b-investigatore-L9'), skillIncreases: { 3: 'Athletics' }, extraSkillIncreases: { 5: 2 }, extraSkillIncreaseChoices: { 5: ['', 'Stealth'] } };
        expect(getSavedSkillIncrease(sheet, 3)).toBe('Athletics');
        expect(getSavedSkillIncrease(sheet, 5, 1)).toBe('Stealth');
        expect(getSavedSkillIncrease(sheet, 5, 0)).toBeNull();
        expect(getSavedSkillIncrease(sheet, 7)).toBeNull();
    });

    it('le abilità offerte sono copie: modificarle non cambia i dati del gioco né le offerte successive', () => {
        const ranks = getSkillProficienciesBeforeIncrease(fixture('Q19b-investigatore-L9'), 3);
        const names = getIncreasableSkills(ranks, 3).map(s => s.name);
        for (const skill of getIncreasableSkills(ranks, 3)) { skill.name = 'x'; skill.ability = 'cha'; }
        expect(getIncreasableSkills(ranks, 3).map(s => s.name)).toEqual(names);
        expect(allSkills.some(s => s.name === 'x')).toBe(false);
    });
});
