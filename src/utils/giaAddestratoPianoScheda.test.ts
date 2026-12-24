/*
 * «Already trained»: plan and sheet judge a feat on the same build (characterWithoutEntry); the plan recalculates the whole
 * character, the sheet only its skills, and shares among the nested recalculations the skills of each build without a feat.
 * Sharing must change nothing, the two must read the same ranks, and no saved pick that counts may be shown as «not active».
 */
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from './customPack';
import { choose } from './__fixtures__/choose';
import { createEmptyCharacter, type Character, type CharacterFeat, type SkillProficiency } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getAncestries, getFeatById, getFeats, getHeritages } from '../data/pf2e-loader';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { recalculateCharacter } from './characterRecalculator';
import * as recalc from './recalcAbilitiesSkills';
import { characterWithoutEntry, recalculateSkills } from './recalcAbilitiesSkills';
import { getFeatPlanChoices } from './featPlanChoices';
import { resetPlanRecalcMemo } from './planRecalc';
import type { SheetWithout } from './featSkillEffects';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatChoiceDisplayLabels } from './featChoiceDisplay';
import { applyFeatSelection } from './featSelection';
import { parseGrantedItems } from './featChoiceParsing';

const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
const fixtureDir = new URL('../../scripts/qa/fixtures/', import.meta.url);

const curated = (c: Character) => c.feats.filter(f => getFeatSkillGrantByName(getFeatById(f.featId)?.name));
const fixtures = readdirSync(fixtureDir).filter(f => f.endsWith('.json')).flatMap(file => {
    const json = JSON.parse(readFileSync(new URL(file, fixtureDir), 'utf8'));
    const stored = Array.isArray(json) ? json[0] : json;
    if (!Array.isArray(stored?.feats)) return [];
    const c = recalculateCharacter(prepareStoredCharacter(stored));
    return curated(c).length ? [[file, c] as const] : [];
});

/** A level 10 sheet whose Intelligence boost (and the trained skill it gives) comes AFTER the feats' level */
function laterIntelligence(): Character {
    const take = (c: Character, name: string, level: number) => {
        const feat = getFeats().find(f => f.name === name)!;
        return applyFeatSelection(c, { feat, source: 'class', slotType: 'class', level, grantedItems: parseGrantedItems(feat) }, 0)!;
    };
    const base = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 10, variantRules: { freeArchetype: true },
        abilityBoosts: { levelUp: { 5: ['int', 'str', 'dex', 'con'] } }, intBonusSkills: { 5: ['Arcana'] },
        skillIncreases: { 3: 'Arcana' },
    } as unknown as Character);
    const c = take(base, 'Commander Dedication', 2);
    return recalculateCharacter({ ...c, feats: [...c.feats, { featId: getFeats().find(f => f.name === 'Student of Perfection Dedication')!.rawId!,
        level: 4, source: 'bonus', slotType: 'archetype' } as CharacterFeat] });
}

/** A chain of feats that each ask about what the earlier ones give (Gemini's, then longer), two per level */
function chain(names: string[]): Character {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 20,
        variantRules: { freeArchetype: true } } as Character);
    return recalculateCharacter({ ...base, feats: [...base.feats, ...names.map((name, i) => {
        const feat = getFeats().find(f => f.name === name)!;
        const level = 2 + 2 * Math.floor(i / 2);
        return { featId: feat.rawId || feat.id, level, source: i % 2 ? 'bonus' : 'class', slotType: i % 2 ? 'archetype' : 'class',
            choices: name === 'Lion Blade Dedication' ? ['deception', 'Warfare Lore'] : ['Fishing Lore'] } as CharacterFeat;
    })] });
}
const CHAIN = ['Lion Blade Dedication', 'Commander Dedication', 'Aldori Duelist Dedication', 'Twilight Talon Dedication',
    'Student of Perfection Dedication', 'Ulfen Guard Dedication', 'Gladiator Dedication', 'Harrower Dedication'];

const ranks = (skills: SkillProficiency[]) => Object.fromEntries(skills.filter(s => s.proficiency !== 'untrained').map(s => [s.name, s.proficiency]));
const sheets = [
    ...fixtures,
    ['Intelligenza presa dopo il talento', laterIntelligence()] as const,
    ['catena di Gemini', chain(CHAIN.slice(0, 3))] as const,
    ['catena lunga', chain(CHAIN)] as const,
];
/** No sharing: every nested recalculation computes its own builds without a feat */
const noSharing = { get: () => undefined, set: () => new Map() };

/** How many sheets without a feat (or the heritage) one skill recalculation computes */
function computed(c: Character): number {
    const memo = new Map();
    let count = 0;
    recalculateSkills(c, { baselines: { get: key => memo.get(key), set: (key, value) => { count++; return memo.set(key, value); } } });
    return count;
}

describe('costo: si calcola solo la scheda che serve a leggere un grado, una volta', () => {
    const shisk = (c: Character) => ({ ...c, heritageId: getHeritages().find(h => h.name === 'Lorekeeper Shisk')!.id, heritageGrantPicks: ['Fishing Lore', 'arcana'] });

    it('concessioni con soli gradi fissi e retaggio con sole scelte: nessuna', () => {
        const c = shisk(chain(['Butterfly Blade Dedication', 'Sister of the Golden Erinys Dedication', 'Guerrilla Dedication']));
        // Butterfly Blade is «trained, or expert»: it does read; the other two do not
        expect(computed({ ...c, feats: c.feats.filter(f => getFeatById(f.featId)?.name !== 'Butterfly Blade Dedication') })).toBe(0);
        expect(computed(c)).toBe(1);
    });

    it('una per ogni concessione che legge un grado, anche con molte che si guardano a vicenda', () => {
        expect(computed(shisk(chain(CHAIN)))).toBe(CHAIN.length);
    });

    it('il piano le calcola una volta sola per tutti i talenti, e le caselle non cambiano', () => {
        const c = chain(CHAIN);
        const boxes = () => getFeatPlanChoices(c, labels).map(b => [b.id, b.value, b.options.map(o => o.value)]);
        let count = 0;
        const counting = () => {
            const memo = new Map();
            return { get: (key: CharacterFeat | 'heritage') => memo.get(key), set: (key: CharacterFeat | 'heritage', value: SheetWithout[]) => { count++; return memo.set(key, value); } };
        };
        const spy = vi.spyOn(recalc, 'newSkillBaselines');
        try {
            spy.mockImplementation(() => noSharing);
            resetPlanRecalcMemo();
            const alone = boxes();
            spy.mockImplementation(counting);
            resetPlanRecalcMemo();
            expect(boxes()).toEqual(alone);
            expect(count).toBeLessThanOrEqual(CHAIN.length);
            expect(count).toBeGreaterThan(0);
        } finally {
            spy.mockRestore();
            resetPlanRecalcMemo();
        }
    });
});

/* A feat without a curated grant (Skill Training) is not in the order of its level: its build keeps the curated feats of the
 * level, and what those feats are «already trained» in there is not what it is on the whole sheet */
describe('il piano condivide le schede senza cambiare niente, anche con talenti senza concessione dello stesso livello', () => {
    type Take = [name: string, level: number, slotType: 'class' | 'skill' | 'ancestry', pick: string];
    const goblin = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 5,
        ancestryId: getAncestries().find(a => a.name === 'Goblin')!.id } as Character);
    const featOf = (name: string) => getFeats().find(f => f.name === name)!;
    const at = (c: Character, name: string, level: number) => c.feats.findIndex(f => f.level === level && getFeatById(f.featId)?.name === name);

    /** Plan boxes without sharing and with it, from a cold memo and from the one the single previews have filled */
    function plans(c: Character) {
        const boxes = () => getFeatPlanChoices(c, labels).map(b => [b.id, b.value, b.options.map(o => o.value), b.duplicate ?? false]);
        const spy = vi.spyOn(recalc, 'newSkillBaselines').mockImplementation(() => noSharing);
        let alone: ReturnType<typeof boxes>;
        try {
            resetPlanRecalcMemo();
            alone = boxes();
        } finally {
            spy.mockRestore();
        }
        resetPlanRecalcMemo();
        const cold = boxes();
        resetPlanRecalcMemo();
        c.feats.forEach((_, i) => getFeatPlanChoices(c, labels, i));
        return { alone, cold, warm: boxes() };
    }

    /** The feats taken one at a time, each box filled from the plan that shares nothing */
    function sheet(takes: Take[]): Character {
        const spy = vi.spyOn(recalc, 'newSkillBaselines').mockImplementation(() => noSharing);
        let c = goblin;
        try {
            for (const [name, level, slotType, pick] of takes) {
                const feat = featOf(name);
                c = recalculateCharacter(applyFeatSelection(c, { feat, source: slotType, slotType, level, grantedItems: parseGrantedItems(feat) }, 0)!);
                resetPlanRecalcMemo();
                const box = getFeatPlanChoices(c, labels).find(b => b.parentId === `feat-${at(c, name, level)}` && !b.value && !b.optional);
                expect(box, `${name}: box`).toBeDefined();
                expect(box!.options.map(o => o.value), name).toContain(pick);
                c = recalculateCharacter(box!.select(c, pick));
            }
        } finally {
            spy.mockRestore();
        }
        return c;
    }

    const takes: Take[] = [['Skill Training', 2, 'skill', 'Occultism'], ['Harrower Dedication', 2, 'class', 'Acrobatics'],
        ['Bouncy Goblin', 5, 'ancestry', 'Stealth']];

    it('Skill Training e Harrower al 2°, Bouncy Goblin al 5°: la sostitutiva ha la casella', () => {
        const c = sheet(takes);
        const { alone, cold, warm } = plans(c);
        expect(cold).toEqual(alone);
        expect(warm).toEqual(alone);
        const bouncy = `feat-${at(c, 'Bouncy Goblin', 5)}`;
        expect(cold.filter(([id]) => String(id).startsWith(bouncy)).map(([, value]) => value)).toEqual(['Stealth']);
        expect(ranks(c.skills)).toMatchObject({ Occultism: 'trained', Acrobatics: 'trained', Stealth: 'trained' });
        const inactive = new Set<string>();
        const list = getFeatChoiceDisplayLabels(c, labels, undefined, inactive);
        expect([...inactive]).toEqual([]);
        expect(JSON.stringify([...list])).not.toContain('not active');
    });

    it('con un secondo Skill Training al 4°: la sua casella non offre ciò che è già addestrato', () => {
        const c = sheet([...takes, ['Skill Training', 4, 'skill', 'Society']]);
        const { alone, cold, warm } = plans(c);
        expect(cold).toEqual(alone);
        expect(warm).toEqual(alone);
        const second = cold.find(([id]) => String(id).startsWith(`feat-${at(c, 'Skill Training', 4)}-`))!;
        expect(second[1]).toBe('Society');
        expect(second[2]).not.toContain('Acrobatics');
    });
});

describe('«già addestrato»: piano e scheda leggono gli stessi gradi', () => {
    it('ci sono schede con concessioni curate da controllare', () => {
        expect(fixtures.length).toBeGreaterThan(5);
        expect(curated(sheets.at(-1)![1])).toHaveLength(CHAIN.length);
    });

    it.each(sheets)('%s', (_, c) => {
        expect(ranks(recalculateSkills(c).skills)).toEqual(ranks(recalculateSkills(c, { baselines: noSharing }).skills));
        for (const entry of curated(c)) {
            const build = characterWithoutEntry(c, entry);
            expect(ranks(recalculateSkills(build).skills), getFeatById(entry.featId)!.name)
                .toEqual(ranks(recalculateCharacter(build).skills));
        }
    });

    it.each(fixtures)('%s: nessuna scelta che vale è segnata «non attiva»', (_, c) => {
        const inactive = new Set<string>();
        getFeatChoiceDisplayLabels(c, labels, undefined, inactive);
        expect([...inactive]).toEqual([]);
    });
});

describe('Custom Pack: l\'abilità che un talento della libreria addestra è «già addestrata» anche per la scheda', () => {
    beforeEach(() => {
        const store = new Map<string, string>();
        vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
        resetCustomPackCache();
    });
    afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); resetPlanRecalcMemo(); });

    it('Harrower con Occultismo dalla libreria: la sostitutiva scelta si addestra', () => {
        setCustomPack({ ...emptyCustomPack(), feats: [{ id: 'custom:occultist', name: 'Occultist', description: '', traits: ['general'],
            effects: [{ kind: 'trained-skill', skill: 'Occultism' }], actionType: 'passive', level: 1, timesTakable: 1, requirements: [] }] });
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 2, feats: [
            { featId: 'custom:occultist', level: 1, source: 'general', slotType: 'general' },
            { featId: getFeats().find(f => f.name === 'Harrower Dedication')!.rawId!, level: 2, source: 'class', slotType: 'class' },
        ] } as unknown as Character);
        const box = getFeatPlanChoices(c, labels).find(b => b.id.includes('grantPick_'))!;
        expect(ranks(recalculateCharacter(choose(box, c, 'Arcana')).skills).Arcana).toBe('trained');
    });
});
