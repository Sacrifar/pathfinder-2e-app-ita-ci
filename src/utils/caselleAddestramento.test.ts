import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { ancestries, classes } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { en } from '../i18n/en';
import { recalculateCharacter } from './characterRecalculator';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeaturePlanChoices } from './featurePlanChoices';
import { getSkillPicksOverLimit, getSkillTrainingSlots } from './skillTrainingSlots';

/* Banco di certificazione, difetto 3: ogni valore delle caselle «Scelta N» resta nella casella in cui è stato messo. */
beforeAll(async () => { await loadContentTranslations(); }, 60000);

const labels = { t: (key: string) => en[key] || key, language: 'en' as const, getName: (entity: { name: string }) => entity.name };
const fighter = (patch: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === 'Human')!.id,
    classId: classes.find(c => c.name === 'Fighter')!.id, ...patch,
});
const boxes = (c: Character) => getFeaturePlanChoices(c, labels).filter(s => s.parentId === 'class-skill-training');
const values = (c: Character) => boxes(c).map(s => s.value || '');
const pick = (c: Character, index: number, value: string) => recalculateCharacter(boxes(c)[index].select(c, value));
const rank = (c: Character, name: string) => c.skills.find(s => s.name === name)?.proficiency;
/** Le prime caselle come indicato, le altre vuote */
const filled = (c: Character, ...first: string[]) => boxes(c).map((_, i) => first[i] ?? '');
const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)) as Character);

describe('caselle «Scelta N» dell\'addestramento iniziale', () => {
    it('premessa: il Guerriero ha tre caselle di classe prima del modificatore di Intelligenza', () => {
        expect(getSkillTrainingSlots(fighter()).classSkillSlots).toBe(3);
        expect(boxes(fighter()).length).toBeGreaterThanOrEqual(3);
    });

    it('S1: un valore messo in una casella avanti resta lì', () => {
        const c = pick(fighter(), 2, 'Nature');
        expect(values(c)).toEqual(filled(c, '', '', 'Nature'));
    });

    it('S2: cambiare una casella non sposta le altre', () => {
        let c = pick(pick(fighter(), 2, 'Nature'), 1, 'Stealth');
        c = pick(c, 1, 'Society');
        expect(values(c)).toEqual(filled(c, '', 'Society', 'Nature'));
        expect(rank(c, 'Stealth')).toBe('untrained');
    });

    it('S3: l\'elenco compatto di una scheda salvata si legge come prima', () => {
        const c = reopen(fighter({ manualSkillTraining: ['Arcana', 'Medicine'] }));
        expect(values(c)).toEqual(filled(c, 'Arcana', 'Medicine'));
    });

    it('S4: con caselle vuote il ricalcolo addestra le scelte e il salvataggio JSON le conserva', () => {
        const c = reopen(pick(fighter(), 2, 'Nature'));
        expect(c.manualSkillTraining).toEqual(['', '', 'Nature']);
        expect(values(c)).toEqual(filled(c, '', '', 'Nature'));
        expect(rank(c, 'Nature')).toBe('trained');
    });

    it('S5: una scelta diventata gratuita lascia vuota la sua casella e non sposta le altre', () => {
        const c = fighter({ manualSkillTraining: ['Athletics', 'Medicine'], classSkillChoice: 'athletics' });
        expect(values(c)).toEqual(filled(c, '', 'Medicine'));
    });

    it('S6: un valore oltre l\'ultima casella compare nella prima libera e non si perde', () => {
        const total = getSkillTrainingSlots(fighter()).totalSlots;
        const stored = [...Array<string>(total).fill(''), 'Nature'];
        let c = fighter({ manualSkillTraining: stored });
        expect(values(c)).toEqual(filled(c, 'Nature'));
        expect(getSkillPicksOverLimit(c)).toEqual([]);
        c = pick(c, 1, 'Society');
        expect(values(c)).toEqual(filled(c, 'Nature', 'Society'));
    });

    it('S6b: più scelte delle caselle: quelle in più restano contate, addestrate e salvate', () => {
        const names = ['Arcana', 'Crafting', 'Deception', 'Diplomacy', 'Intimidation', 'Medicine', 'Nature', 'Occultism', 'Performance', 'Religion', 'Society', 'Stealth'];
        const total = getSkillTrainingSlots(fighter()).totalSlots;
        let c = fighter({ manualSkillTraining: names.slice(0, total + 1) });
        expect(getSkillPicksOverLimit(c)).toEqual([names[total]]);
        c = pick(c, 0, 'Survival');
        expect(getSkillPicksOverLimit(c)).toEqual([names[total]]);
        expect(rank(c, names[total])).toBe('trained');
    });

    it('fixture BB1-ladro-scelte-L1: caselle vuote, «Scelta 3» si riempie e resta', () => {
        const parsed = JSON.parse(readFileSync('scripts/qa/fixtures/bb1/BB1-ladro-scelte-L1.json', 'utf8'));
        const c = prepareStoredCharacter((Array.isArray(parsed) ? parsed[0] : parsed) as Character);
        expect(values(c)).toEqual(filled(c));
        expect(boxes(c).length).toBe(getSkillTrainingSlots(c).totalSlots);
        expect(values(pick(c, 2, 'Society'))).toEqual(filled(c, '', '', 'Society'));
        expect([boxes(c).length, rank(c, 'Society'), rank(pick(c, 2, 'Society'), 'Society')]).toEqual([9, 'untrained', 'trained']);
    });

    it('S7: Doppia Classe accesa e spenta (cambia il numero di caselle): ogni valore resta nella sua', () => {
        const single = pick(fighter(), 2, 'Nature');
        const dual = recalculateCharacter({ ...single, secondaryClassId: classes.find(c => c.name === 'Rogue')!.id, variantRules: { ...single.variantRules!, dualClass: true } });
        expect(boxes(dual).length).toBeGreaterThan(boxes(single).length);
        const added = pick(dual, boxes(dual).length - 1, 'Society');
        expect(values(added)[2]).toBe('Nature');
        const back = recalculateCharacter({ ...added, secondaryClassId: undefined, variantRules: { ...added.variantRules!, dualClass: false } });
        // La scelta oltre l'ultima casella passa nella prima libera, quelle dentro restano dove sono
        expect(values(back)).toEqual(filled(back, 'Society', '', 'Nature'));
    });
});
