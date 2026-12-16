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
        // Sopravvivenza non deve arrivare da nessun'altra parte: né da un aumento di abilità né dall'Intelligenza né da un grado già in scheda
        const base = fixture('Q19b-investigatore-L9');
        const notSurvival = (name: string) => name.toLowerCase() !== 'survival';
        const sheet: Character = {
            ...base, backgroundId: scout.id, manualSkillTraining: [],
            skillIncreases: Object.fromEntries(Object.entries(base.skillIncreases ?? {}).filter(([, name]) => notSurvival(name))),
            intBonusSkills: Object.fromEntries(Object.entries(base.intBonusSkills ?? {}).map(([level, names]) => [level, names.filter(notSurvival)])),
            skills: base.skills.map(s => s.name === 'Survival' ? { ...s, proficiency: 'untrained' as const } : s),
        };
        const offer = makeOffer(sheet);
        expect(offer.backgroundSkills).toContain('survival');
        expect(isSkillAlreadyTrained(offer, 'Survival', false)).toBe(true);
        // (che toggleSkillPick non guardi le abilità del background, a differenza del pulsante, è un difetto già nel codice di prima:
        // la prova non lo fissa; lotto bug-banco-2)
        const built = buildSkillTraining(offer, ['Deception']);
        expect(built.skills.find(s => s.name === 'Survival')?.proficiency).toBe('trained');
        expect(built.skills.find(s => s.name === 'Deception')?.proficiency).toBe('trained');
        // applicata alla scheda e ricalcolata: la concessione del background c'è davvero (e con un altro background, senza, non c'è)
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(rankOf(applied, 'Survival')).toBe(1);
        // il ricalcolo concede il grado anche se la scelta passata ha Sopravvivenza non addestrata: viene dal background, non da `skills`
        const unset = built.skills.map(s => s.name === 'Survival' ? { ...s, proficiency: 'untrained' as const } : s);
        expect(rankOf(applySkillTraining(sheet, unset, built.manualSkillTraining, built.classSkillChoice), 'Survival')).toBe(1);
        const acolyte = backgrounds.find(b => b.name === 'Acolyte')!;
        const without = { ...sheet, backgroundId: acolyte.id };
        const withoutBuilt = buildSkillTraining(makeOffer(without), ['Deception']);
        expect(rankOf(applySkillTraining(without, withoutBuilt.skills, withoutBuilt.manualSkillTraining, withoutBuilt.classSkillChoice), 'Survival')).toBe(0);
    });

    it('oltre i posti non si aggiunge; una scelta già fatta si toglie', () => {
        const offer = makeOffer();
        const full = Array.from({ length: offer.totalSlots }, (_, i) => `x${i}`);
        expect(toggleSkillPick(offer, full, 'Deception')).toEqual(full);
        expect(toggleSkillPick(offer, ['Deception'], 'Deception')).toEqual([]);
    });

    it('conserva Natura nella terza casella quando si riempie e si svuota la prima', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), manualSkillTraining: ['', '', 'Nature'] });
        const offer = makeOffer(sheet);
        expect(offer.initialPicks.slice(0, 3)).toEqual(['', '', 'Nature']);
        const added = toggleSkillPick(offer, frozen(offer.initialPicks), 'Arcana');
        expect(buildSkillTraining(offer, added).manualSkillTraining).toEqual(['Arcana', '', 'Nature']);
        const cleared = toggleSkillPick(offer, frozen(added), 'Arcana');
        const built = buildSkillTraining(offer, cleared);
        const applied = applySkillTraining(sheet, built.skills, built.manualSkillTraining, built.classSkillChoice);
        expect(applied.manualSkillTraining).toEqual(['', '', 'Nature']);
        expect(rankOf(applied, 'Nature')).toBeGreaterThan(0);
    });

    it('la prima scelta oltre il limite occupa il posto liberato senza spostare le altre', () => {
        const offer = { ...makeOffer(), totalSlots: 2 };
        const picks = frozen(['Arcana', 'Nature', 'Deception', 'Performance']);
        const next = toggleSkillPick(offer, picks, 'Arcana');
        expect(buildSkillTraining(offer, next).manualSkillTraining).toEqual(['Deception', 'Nature', 'Performance']);
        expect(toggleSkillPick(offer, next, 'Deception')).toEqual(['Performance', 'Nature']);
        expect(toggleSkillPick(offer, picks, 'Deception')).toEqual(['Arcana', 'Nature', 'Performance']);
    });

    it('«Applica»: addestrate le scelte e le gratuite, la scelta finisce in manualSkillTraining', () => {
        const sheet = frozen(fixture('Q19b-investigatore-L9'));
        const picked = ['Deception'];
        const built = buildSkillTraining(makeOffer(), picked);
        // la scelta costruita non dipende dall'elenco passato: cambiare questo dopo non cambia quella
        picked.push('Stealth');
        expect(built.manualSkillTraining).toEqual(['Deception']);
        expect(built.manualSkillTraining).not.toBe(picked);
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
        // i dati sono condivisi (isolate: false): se un riferimento tornasse, si rimettono a posto anche quando la prova è rossa
        const originals = Object.values(spoiled).map(value => Array.isArray(value) ? [...value] : value instanceof Set ? [...value] : undefined);
        try {
            for (const value of Object.values(spoiled)) {
                if (Array.isArray(value)) { value.push('x'); value.reverse(); value.length = 0; }
                if (value instanceof Set) value.clear();
            }
            const again = makeOffer(sheet);
            expect(JSON.parse(JSON.stringify({ ...again, otherTrainedSkills: [...again.otherTrainedSkills] }))).toEqual(expected);
        } finally {
            Object.values(spoiled).forEach((value, i) => {
                const original = originals[i];
                if (!original) return;
                if (Array.isArray(value)) { value.length = 0; value.push(...original); }
                else if (value instanceof Set) { value.clear(); original.forEach(item => value.add(item)); }
            });
        }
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

    it('due aumenti aggiunti a mano al 5°: compilarne uno non cancella l\'altro, in qualsiasi ordine', () => {
        const sheet = frozen({ ...fixture('Q19b-investigatore-L9'), extraSkillIncreases: { 5: 2 } });
        const first = untouched(sheet, 5, 0);
        const withFirst = applyExtraSkillIncrease(sheet, 5, 0, first);
        const second = untouched(withFirst, 5, 1);
        expect(second).not.toBe(first);
        const both = applyExtraSkillIncrease(frozen(withFirst), 5, 1, second);
        expect(both.extraSkillIncreaseChoices?.[5]).toEqual([first, second]);
        // l'altro ordine: prima la seconda casella, poi la prima
        const withSecond = applyExtraSkillIncrease(sheet, 5, 1, second);
        expect(applyExtraSkillIncrease(frozen(withSecond), 5, 0, first).extraSkillIncreaseChoices?.[5]).toEqual([first, second]);
        // e cambiare la prima lascia la seconda
        const other = untouched(both, 5, 0);
        expect(applyExtraSkillIncrease(frozen(both), 5, 0, other).extraSkillIncreaseChoices?.[5]).toEqual([other, second]);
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
        // i dati sono condivisi (isolate: false): se un riferimento tornasse, nome e caratteristica si rimettono a posto anche con la prova rossa
        const originals = allSkills.map(s => ({ name: s.name, ability: s.ability }));
        try {
            for (const skill of getIncreasableSkills(ranks, 3)) { skill.name = 'x'; skill.ability = 'cha'; }
            expect(getIncreasableSkills(ranks, 3).map(s => s.name)).toEqual(names);
            expect(allSkills.some(s => s.name === 'x')).toBe(false);
        } finally {
            allSkills.forEach((s, i) => Object.assign(s, originals[i]));
        }
    });
});
