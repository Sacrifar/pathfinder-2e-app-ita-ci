import { afterEach, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type Proficiency } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { recalculateCharacter } from './characterRecalculator';
import { createActiveEffect } from './effectInstances';
import { describeActiveEffect } from './effectDescribe';
import { canAttemptSkillCheckWithEclecticSkill, getEclecticSkillProficiencyBonus } from './bardSkills';
import { statContext } from './defenseDCs';
import { calculateSkills } from './sheetStats';
import { getInitiativeCheck } from './initiativeSkill';
import { buildPrintPage1 } from './printSheet';
import { getOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import { resetArmedTickSync, syncArmedTicks } from './armedTickSync';

afterEach(clearArmedModifiers);
afterEach(resetArmedTickSync);

const agent = 'pathfinder-agent-dedication';
const campfire = 'campfire-chronicler-dedication'; // la Dedizione che Tales of the Road richiede
const improvisation = 'untrained-improvisation';
const eclectic = 'eclectic-skill';
const follow = 'Follow The Expert';
function build(ids: string[], effect?: string, withoutLevel = true, level = 10) {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, classId: getClassIdByName('Rogue')!, level,
        variantRules: { ...c.variantRules, proficiencyWithoutLevel: withoutLevel },
        feats: ids.map(featId => ({ featId, level: 2, source: 'class' })),
        activeEffects: effect ? [createActiveEffect(getEffectByName(effect)!, 'eff', { choices: {
            followTheExpertSkill: 'performance', followTheExpertProficiency: 'fte-expert',
        } })] : [],
    });
}

// Gradi fissati dopo il ricalcolo per provare anche leggendario al 10°.
function rank(c: Character, proficiency: Proficiency, stealth = false): Character {
    return { ...c, abilityScores: { ...c.abilityScores, cha: 10, dex: 20 },
        skills: [stealth ? { name: 'Stealth', ability: 'dex', proficiency } : { name: 'Performance', ability: 'cha', proficiency }] };
}
function row(c: Character, id = 'performance') {
    const ctx = statContext(c);
    return calculateSkills(c, ctx.penalties, ctx.armor).find(s => s.id === id)!;
}

it.each([improvisation, '9jGaBxLUtevZYcZO', eclectic, 'TOyqtUUnOkOLl1Pm', agent, 'QnB5ArlO4wlRXQ2E'])('%s senza livello, non addestrato e addestrato', id => {
    const c = build([id]);
    for (const [grade, expected] of [['untrained', 0], ['trained', 2]] as const) {
        const pg = rank(c, grade);
        expect.soft(row(pg)).toMatchObject({ modifier: expected, proficiency: grade, breakdown: { proficiency: expected, other: 0 } });
        expect.soft(buildPrintPage1(pg, 'it').skills.find(s => s.key === 'performance')).toMatchObject({ total: expected, proficiency: expected });
    }
});

it('Eclectic Skill mantiene le azioni addestrate', () => {
    const c = rank(build([eclectic]), 'untrained');
    expect(canAttemptSkillCheckWithEclecticSkill(c, 'Performance', 'trained')).toBe(true);
    expect(getEclecticSkillProficiencyBonus(c, 'Performance')).toBe(0);
});

it('ricalcolo di una scheda salvata: cambio variante, livello e rimozione della dedica', () => {
    let c = build([agent], undefined, false);
    const performance = (pg: Character) => row(rank(pg, 'untrained')).modifier;
    expect(performance(c)).toBe(10);
    c = recalculateCharacter({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } });
    expect(performance(c)).toBe(0);
    c = recalculateCharacter({ ...c, level: 1, variantRules: { ...c.variantRules, proficiencyWithoutLevel: false } });
    expect(performance(c)).toBe(0);
    c = recalculateCharacter({ ...c, level: 10 });
    expect(performance(c)).toBe(10);
    expect(performance(recalculateCharacter({ ...c, feats: [] }))).toBe(0);
});

it.each([[3, 1], [4, 2], [5, 4], [6, 5], [7, 7]])('Improvvisazione al %i°', (level, normal) => {
    expect(row(rank(build([improvisation], undefined, false, level), 'untrained')).modifier).toBe(normal);
    expect(row(rank(build([improvisation], undefined, true, level), 'untrained')).modifier).toBe(0);
});

it.each([['Theatrical Mutagen (Lesser)', 1], ['Theatrical Mutagen (Moderate)', 2], ['Theatrical Mutagen (Greater)', 3],
    ['Theatrical Mutagen (Major)', 4], [follow, 2]] as const)('%s mantiene il bonus e il grado', (effect, bonus) => {
    const c = build([], effect);
    for (const [grade, prof] of [['untrained', 0], ['trained', 2], ['expert', 4], ['master', 6], ['legendary', 8]] as const) {
        const pg = rank(c, grade);
        expect.soft(row(pg)).toMatchObject({ modifier: prof + bonus, breakdown: { proficiency: prof, item: effect === follow ? 0 : bonus, other: effect === follow ? bonus : 0 } });
        expect.soft(getInitiativeCheck(pg, 0, [row(pg)], 'performance').modifier).toBe(prof + bonus);
    }
    expect(describeActiveEffect(c, c.activeEffects![0], key => key, 'it').some(line => line.includes('+10 '))).toBe(false);
});

it('Learn by Watching durante Segui l’Esperto conserva il +2 solo senza addestramento', () => {
    for (const id of ['learn-by-watching', 'Z3zahFC7SzzkX6Cs']) {
        const pg = build([id], follow);
        for (const grade of ['untrained', 'trained'] as const) {
            expect.soft(row(rank(pg, grade))).toMatchObject({ modifier: 4, proficiency: grade, breakdown: { proficiency: 2, other: 2 } });
        }
    }
});

it('Learn by Watching: l’anteprima su Intrattenere già addestrato mostra solo la circostanza', () => {
    const pg = rank(build(['learn-by-watching'], follow), 'trained');
    expect(describeActiveEffect(pg, pg.activeEffects![0], key => key, 'it').filter(line => line.includes('+2 '))).toHaveLength(1);
});

it('Tales of the Road lascia +2 di circostanza sul tiro di Sapienza', () => {
    for (const proficiency of ['untrained', 'trained'] as const) {
        const pg = build([campfire, 'tales-of-the-road']);
        pg.skills = [{ name: 'Absalom Lore', ability: 'int', proficiency }];
        const ticks = getOptionalRollModifiers(pg, 'skill-absalom-lore').filter(t => t.source.startsWith('Tales of the Road'));
        expect.soft(ticks.map(t => [t.bonusType, t.bonus])).toEqual([['circumstance', 2]]);
        ticks.forEach(t => setArmedModifier(t, true));
        expect.soft(applyArmedModifiers('skill-absalom-lore', 0, pg.buffs).modifier).toBe(2);
        clearArmedModifiers();
    }
});

it('Tales of the Road già spuntata: attivando la variante resta soltanto il +2', () => {
    const c = build([campfire, 'N43qnnWMy2H6lsrm'], undefined, false);
    const selector = 'skill-absalom-lore';
    syncArmedTicks(c);
    const ticks = getOptionalRollModifiers(c, selector).filter(t => t.source.startsWith('Tales of the Road'));
    expect(ticks.map(t => t.bonus).sort((a, b) => a - b)).toEqual([2, 10]);
    ticks.forEach(t => setArmedModifier(t, true));
    syncArmedTicks(recalculateCharacter({ ...c, variantRules: { ...c.variantRules, proficiencyWithoutLevel: true } }));
    expect(applyArmedModifiers(selector, 0).modifier).toBe(2);
});

it('Tales of the Road non aggiunge una seconda volta il livello di Agente Pathfinder', () => {
    const pg = build([agent, campfire, 'tales-of-the-road'], undefined, false);
    const ticks = getOptionalRollModifiers(pg, 'skill-absalom-lore').filter(t => t.source.startsWith('Tales of the Road'));
    expect(ticks.map(t => [t.bonusType, t.bonus])).toEqual([['circumstance', 2]]);
});

it('Warrior’s Training Ring parla del tiro per colpire, conserva il livello con la condizione di non addestrato', () => {
    const pg = recalculateCharacter({ ...build([]), equipment: [{ id: 'c0gjWASSeNIRNmEw', name: "Warrior's Training Ring", worn: true, bulk: 0, invested: true }] });
    expect(getOptionalRollModifiers(pg, 'strike-attack').find(t => t.source === "Warrior's Training Ring")).toMatchObject({ bonus: 10, conditions: expect.arrayContaining(['proficiency:untrained']) });
});

it('Agente Pathfinder, ladro con Des +5: Furtività addestrata +17 e leggendaria +23', () => {
    for (const [grade, expected] of [['trained', 17], ['legendary', 23]] as const) {
        for (const ids of [[], [agent], ['QnB5ArlO4wlRXQ2E']]) {
            const pg = rank(build(ids, undefined, false), grade, true);
            expect.soft(row(pg, 'stealth').modifier).toBe(expected);
        }
    }
});

it('Agente Pathfinder sceglie la competenza più alta e si somma alla circostanza anche sul tiro', () => {
    for (const ids of [[agent], [agent, improvisation], [agent, eclectic]]) {
        const pg = rank(build(ids, undefined, false), 'untrained');
        expect.soft(row(pg)).toMatchObject({ modifier: 10, breakdown: { proficiency: 10, other: 0 } });
        setArmedModifier({ id: 'aid', source: 'Aid', name: 'Aid', selectors: ['skill-performance'], bonusType: 'circumstance', bonus: 1, conditions: [] }, true);
        expect.soft(applyArmedModifiers('skill-performance', row(pg).modifier, pg.buffs).modifier).toBe(11);
        clearArmedModifiers();
        const withEffect = rank(build(ids, follow, false), 'untrained');
        expect.soft(row(withEffect).modifier).toBe(12);
        expect.soft(row(rank(build(ids, 'Theatrical Mutagen (Major)', false), 'untrained')).modifier).toBe(14);
    }
    expect(row(rank(build([agent, improvisation], undefined, false, 5), 'untrained')).modifier).toBe(5);
});
