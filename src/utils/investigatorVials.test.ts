import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectByName } from '../data/effectLibrary';
import { createActiveEffect } from './effectInstances';
import { prepareCharacterUpdate } from './characterUpdate';
import { applyArmedModifiers, clearArmedModifiers, getArmedModifiers, setArmedModifier, stackOptionalBonus, sumArmedModifiers } from './optionalRollStore';
import { getArmor, getFeats, getGear, getWeapons } from '../data';
import { getInitiativeCheck } from './initiativeSkill';
import { statContext } from './defenseDCs';
import { calculateSkills } from './sheetStats';
import { getOptionalRollModifiers } from './situationalEffects';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';
import { getStratagemStrikeModifiers } from './investigatorDeviseStratagem';
import {
    getVersatileVialsRemaining, spendVersatileVial, restoreVersatileVial, resetVersatileVials,
    getInvestigatorFormulaAllowance, getAthleticStrategistBonus, getQuickTinctureOptions, applyQuickTincture, getInvestigatorSituationalModifiers, getInvestigatorFormulaOptions, addInvestigatorFormula, removeInvestigatorFormula, getInvestigatorFormulas,
} from './investigatorVials';

const feat = (featId: string) => ({ featId, level: 1, source: 'class' as const });
const base = (): Character => ({
    ...createEmptyCharacter(), level: 4, classId: getClassIdByName('Investigator')!,
    investigatorMethodology: 'alchemical-sciences',
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
});

describe('Investigator versatile vials', () => {
    it('spends, restores and resets vials within the Int-based maximum', () => {
        let c = base(); // Int +4
        expect(getVersatileVialsRemaining(c)).toBe(4);
        for (let i = 0; i < 6; i++) c = spendVersatileVial(c);
        expect(getVersatileVialsRemaining(c)).toBe(0);
        c = restoreVersatileVial(c);
        expect(getVersatileVialsRemaining(c)).toBe(1);
        expect(getVersatileVialsRemaining(resetVersatileVials(c))).toBe(4);
    });

    it('has no vials without Alchemical Sciences', () => {
        const c = { ...base(), investigatorMethodology: 'empiricism' as const };
        expect(getVersatileVialsRemaining(spendVersatileVial(c))).toBe(0);
    });

    it('formula allowance: 2 at level 1, +1 per level, +2 per level with Alchemical Discoveries', () => {
        expect(getInvestigatorFormulaAllowance({ ...base(), level: 1 })).toBe(2);
        expect(getInvestigatorFormulaAllowance(base())).toBe(5);
        expect(getInvestigatorFormulaAllowance({ ...base(), feats: [feat('alchemical-discoveries')] })).toBe(8);
    });
});

describe('Aquadynamic', () => {
    it.each([['Rattan Armor', 1], ['Coral Armor', 2]] as const)('%s ignora la penalità solo in acqua, una volta', (name, amount) => {
        const c = { ...base(), abilityScores: { ...base().abilityScores, str: 8 }, equippedArmor: getArmor().find(a => a.name === name)!.id };
        const { penalties, armor } = statContext(c);
        const skills = calculateSkills(c, penalties, armor);
        for (const [id, mod] of [['athletics', -1], ['acrobatics', 0]] as const) {
            const selector = 'skill-' + id;
            const onLand = skills.find(s => s.id === id)!.modifier;
            expect(onLand).toBe(mod - amount);
            const water = (pg: Character) => getOptionalRollModifiers(pg, selector).find(m => m.id === 'armor:' + id + '-water');
            const tick = water(c);
            expect(tick?.bonus).toBe(amount);
            expect(tick?.excludeSelectors).toContain('initiative');
            expect(water({ ...c, abilityScores: { ...c.abilityScores, str: 18 } })).toBeUndefined();
            expect(water({ ...c, equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id })).toBeUndefined();
            try {
                setArmedModifier(getOptionalRollModifiers(c, selector).find(m => m.id === 'armor:' + id + '-attack')!, true);
                setArmedModifier(tick!, true);
                expect(getArmedModifiers()).toEqual([tick]);
                expect(onLand + stackOptionalBonus(getArmedModifiers(), selector)).toBe(mod);
            } finally { clearArmedModifiers(); }
        }
        expect(getOptionalRollModifiers(c, 'skill-stealth').some(m => m.id.endsWith('-water'))).toBe(false);
    });
});

describe('Prove con tratto attacco in armatura', () => {
    const fighter = (): Character => ({ ...base(), classId: getClassIdByName('Fighter')!,
        equippedArmor: getArmor().find(a => a.name === 'Full Plate')!.id,
        skills: [{ name: 'Acrobatics', ability: 'dex', proficiency: 'trained' }],
        conditions: [{ id: 'clumsy', value: 1 }] });
    const tick = (c: Character, skill: string) => getOptionalRollModifiers(c, 'skill-' + skill).find(m => m.id === 'armor:' + skill + '-attack');
    it('l’iniziativa con abilità non applica né consuma le tre spunte di attacco', () => {
        const c = fighter();
        const pg: Character = { ...c, skills: [], conditions: [], feats: [feat('dirty-trick')],
            abilityScores: { ...c.abilityScores, dex: 12 }, initiativeContext: 'gm', initiativeRequirementsMet: true,
            buffs: [{ id: 'init', name: 'Initiative', type: 'circumstance', selector: 'initiative', bonus: 1 }] };
        const { penalties, armor } = statContext(pg);
        const skills = calculateSkills(pg, penalties, armor);
        for (const [skill, expected] of [['acrobatics', -1], ['athletics', -2], ['thievery', -1]] as const) {
            const check = getInitiativeCheck({ ...pg, initiativeSkill: skill }, 0, skills);
            expect(check.modifier).toBe(expected);
            try {
                setArmedModifier(tick(pg, skill)!, true);
                expect.soft(check.modifier + sumArmedModifiers(check.selectors, check.existingBonuses), skill).toBe(expected);
                const roll = applyArmedModifiers(check.selectors, check.modifier, check.existingBonuses);
                expect.soft(roll, skill).toMatchObject({ modifier: expected, used: [] });
                const ordinary = skills.find(s => s.id === skill)!.modifier;
                expect.soft(applyArmedModifiers('skill-' + skill, ordinary).modifier, skill).toBe(ordinary + 3);
                expect(applyArmedModifiers('skill-' + skill, ordinary).modifier).toBe(ordinary);
            } finally { clearArmedModifiers(); }
        }
    });
    it('Blade of the Rabbit Prince permette la prova con Furto solo se impugnata', () => {
        const pg = fighter();
        const weapon = getWeapons().find(w => w.name === 'Blade of the Rabbit Prince')!;
        for (const id of [weapon.id, 'blade-of-the-rabbit-prince']) {
            const blade = { id, name: weapon.name, bulk: 0.1, wielded: { hands: 1 as const } };
            const roll = (item: Character['equipment'][number]) => tick({ ...pg, equipment: [item] }, 'thievery');
            expect(roll({ ...blade, wielded: undefined, worn: true })).toBeUndefined();
            expect(roll({ ...blade, containerId: 'bag' })).toBeUndefined();
            expect(roll({ ...blade, grantedInactive: true })).toBeUndefined();
            expect(roll(blade)?.bonus, id).toBe(3);
        }
    });
    it('The Crows richiede investimento e Furto almeno addestrato, senza duplicare la spunta', () => {
        const pg = fighter();
        const card = getGear().find(g => g.name === 'The Crows')!;
        for (const id of [card.id, 'the-crows']) {
            const item = { id, name: card.name, bulk: 0, invested: true };
            const trained: Character = { ...pg, equipment: [item], skills: [{ name: 'Thievery', ability: 'dex', proficiency: 'trained' }] };
            expect(tick({ ...pg, equipment: [item] }, 'thievery')).toBeUndefined();
            expect(tick({ ...trained, equipment: [{ ...item, invested: false, worn: true }] }, 'thievery')).toBeUndefined();
            expect(tick({ ...trained, equipment: [{ ...item, grantedInactive: true }] }, 'thievery')).toBeUndefined();
            expect(tick(trained, 'thievery')?.bonus, id).toBe(3);
            const expert: Character = { ...trained, skills: [{ name: 'Thievery', ability: 'dex', proficiency: 'expert' }] };
            expect(tick(expert, 'thievery')?.bonus).toBe(3);
            const both = getOptionalRollModifiers({ ...expert, feats: [feat('dirty-trick')] }, 'skill-thievery');
            expect(both.filter(m => m.id === 'armor:thievery-attack')).toHaveLength(1);
        }
    });
    it('Sfuggire con Acrobazia restituisce solo il −3, per un solo tiro', () => {
        const c = fighter();
        const { penalties, armor } = statContext(c);
        const ordinary = calculateSkills(c, penalties, armor).find(s => s.id === 'acrobatics')!.modifier;
        expect(ordinary).toBe(2);
        expect(tick(c, 'acrobatics')?.bonus).toBe(3);
        try {
            setArmedModifier(tick(c, 'acrobatics')!, true);
            expect(applyArmedModifiers('skill-athletics', 0).modifier).toBe(0);
            expect(applyArmedModifiers('skill-acrobatics', ordinary).modifier).toBe(5);
            expect(applyArmedModifiers('skill-acrobatics', ordinary).modifier).toBe(2);
        } finally { clearArmedModifiers(); }
        expect(tick({ ...c, equippedArmor: getArmor().find(a => a.name === 'Chain Mail')!.id }, 'acrobatics')).toBeUndefined();
        expect(tick({ ...c, abilityScores: { ...c.abilityScores, str: 18 } }, 'acrobatics')).toBeUndefined();
        expect(tick(c, 'stealth')).toBeUndefined();
    });
    it('Furto senza oggetti solo con Dirty Trick o Sly Disarm attivi, una sola volta', () => {
        const c = fighter();
        expect(tick(c, 'thievery')).toBeUndefined();
        for (const [slug, level] of [['dirty-trick', 1], ['sly-disarm', 6]] as const) {
            for (const id of [slug, getFeats().find(f => f.id === slug)!.rawId!]) {
                const pg = { ...c, level: 6, feats: [{ ...feat(id), level }] };
                expect(tick(pg, 'thievery')?.bonus, id).toBe(3);
                if (level === 6) expect(tick({ ...pg, level: 5 }, 'thievery')).toBeUndefined();
            }
        }
        const both = { ...c, level: 6, feats: [feat('dirty-trick'), feat('sly-disarm')] };
        expect(stackOptionalBonus(getOptionalRollModifiers(both, 'skill-thievery'), 'skill-thievery')).toBe(3);
    });
});

describe('Athletic Strategist', () => {
    it('Atletica con tratto attacco esclude solo la penalità di armatura, una volta anche con Stratega', () => {
        const pg = { ...base(), classId: getClassIdByName('Fighter')!, equippedArmor: getArmor().find(a => a.name === 'Breastplate')!.id,
            skills: [{ name: 'Athletics', ability: 'str' as const, proficiency: 'trained' as const }],
            conditions: [{ id: 'enfeebled', value: 1 }] };
        const { penalties, armor } = statContext(pg);
        const regular = calculateSkills(pg, penalties, armor).find(s => s.id === 'athletics')!.modifier;
        const attack = (c: Character) => getOptionalRollModifiers(c, 'skill-athletics').find(m => m.id === 'armor:athletics-attack');
        expect(regular).toBe(3);
        expect(attack(pg)?.bonus).toBe(2);
        expect(regular + stackOptionalBonus([attack(pg)!], 'skill-athletics')).toBe(5);
        expect(attack({ ...pg, equippedArmor: getArmor().find(a => a.name === 'Chain Mail')!.id })).toBeUndefined();
        expect(attack({ ...pg, abilityScores: { ...pg.abilityScores, str: 16 } })).toBeUndefined();
        const investigator = { ...pg, classId: base().classId, feats: [feat('athletic-strategist')] };
        try {
            setArmedModifier(attack(investigator)!, true);
            setArmedModifier(spunta(investigator)!, true);
            expect(regular + stackOptionalBonus(getArmedModifiers(), 'skill-athletics')).toBe(10);
            setArmedModifier(attack(investigator)!, true);
            expect(regular + stackOptionalBonus(getArmedModifiers(), 'skill-athletics')).toBe(5);
        } finally { clearArmedModifiers(); }
    });
    const spunta = (c: Character) => getOptionalRollModifiers(c, 'skill-athletics').find(m => m.id === 'investigator:athletic-strategist');
    it('X1 la manovra con Int arriva a +6 anche se l’armatura penalizza Atletica', () => {
        const pg: Character = { ...base(), level: 2, feats: [{ ...feat('athletic-strategist'), level: 2 }],
            skills: [{ name: 'Athletics', ability: 'str', proficiency: 'trained' }],
            abilityScores: { ...base().abilityScores, str: 14, int: 14 }, conditions: [{ id: 'enfeebled', value: 2 }] };
        for (const [name, str, ordinario] of [['Breastplate', 14, 2], ['Breastplate', 16, 5], ['Chain Mail', 14, 4]] as const) {
            const c = { ...pg, equippedArmor: getArmor().find(a => a.name === name)!.id, abilityScores: { ...pg.abilityScores, str } };
            const { penalties, armor } = statContext(c);
            const atletica = calculateSkills(c, penalties, armor).find(s => s.id === 'athletics')!;
            expect(atletica.modifier).toBe(ordinario);
            expect.soft(atletica.modifier + stackOptionalBonus([spunta(c)!], 'skill-athletics', c.buffs)).toBe(6);
        }
    });
    it('N3 confronta Atletica dopo Indebolito, Sbigottito e la penalità di stato peggiore', () => {
        const c = { ...base(), feats: [feat('athletic-strategist')], abilityScores: { ...base().abilityScores, str: 16 } };
        expect.soft(spunta({ ...c, conditions: [{ id: 'enfeebled', value: 2 }] })?.bonus).toBe(3);
        expect.soft(spunta({ ...c, conditions: [{ id: 'stupefied', value: 1 }] })).toBeUndefined();
        expect.soft(spunta({ ...c, conditions: [{ id: 'stupefied', value: 2 }] })).toBeUndefined();
        const conMalus: Character = { ...c, conditions: [{ id: 'enfeebled', value: 2 }],
            buffs: [{ id: 'malus', name: 'Malus', type: 'status', selector: 'skill-athletics', bonus: -1 }] };
        expect(spunta(conMalus)?.bonus).toBe(2);
    });
    it('N3 applica una sola volta il Mutageno dell’Idra su Int, in concorrenza con gli altri bonus di oggetto', () => {
        const c = prepareCharacterUpdate({ ...base(), feats: [feat('athletic-strategist')],
            activeEffects: [createActiveEffect(getEffectByName('Hydra Mutagen')!, 'idra')] });
        const pg: Character = { ...c, abilityScores: { ...c.abilityScores, str: 16, int: 18 },
            buffs: [...c.buffs ?? [], { id: 'oggetto', name: 'Oggetto', type: 'item', selector: 'skill-athletics', bonus: 2 }] };
        const int = spunta(pg)!;
        expect.soft(int.bonus).toBe(2); // Int +4 +3 contro For +3 +2
        const extra = { ...int, id: 'extra', bonus: 4, bonusType: 'item' };
        expect(stackOptionalBonus([int, extra], 'skill-athletics', pg.buffs)).toBe(3);
    });
    it('offers an optional Athletics modifier equal to Int minus Str', () => {
        const c = { ...base(), feats: [feat('Tu1hOEr6Ko9Df54L')] };
        expect(getAthleticStrategistBonus(c)).toBe(4);
        expect(getOptionalRollModifiers(c, 'skill-athletics').some(m => m.id === 'investigator:athletic-strategist' && m.bonus === 4)).toBe(true);
        expect(getAthleticStrategistBonus(base())).toBe(0);
    });
});

describe('Quick Tincture and situational reminders', () => {
    it('creates a known elixir as a daily item and spends a vial', async () => {
        const { getGear } = await import('../data');
        const elixir = getGear().find(g => g.traits.includes('elixir') && g.traits.includes('alchemical') && g.level <= 4 && g.category === 'consumable')!;
        const c = { ...base(), formulas: [elixir.id] };
        expect(getQuickTinctureOptions(c).map(i => i.id)).toContain(elixir.id);
        const out = applyQuickTincture(c, elixir.id);
        expect(getVersatileVialsRemaining(out)).toBe(3);
        expect(out.crafting?.dailyItems).toEqual([{ id: elixir.id, quantity: 1 }]);
        expect(applyQuickTincture(c, 'unknown-formula')).toBe(c);
    });

    it('offers Takedown Expert, Just One More Thing and Strategic Repose as optional notes', () => {
        const c = { ...base(), feats: [feat('takedown-expert'), feat('just-one-more-thing'), feat('3geVePXUZELDVQZG')] };
        const ids = getInvestigatorSituationalModifiers(c).map(m => m.id);
        expect(ids).toEqual(['investigator:takedown-expert:nonlethal', 'investigator:just-one-more-thing']);
        expect(getOptionalRollModifiers(c, 'skill-deception').some(m => m.id === 'investigator:just-one-more-thing')).toBe(true);
        expect(getOptionalRollModifiers(c, 'attack').some(m => m.id === 'investigator:takedown-expert:nonlethal')).toBe(true);
        const strike = getStratagemStrikeModifiers(c, { name: 'Dagger', traits: ['agile', 'finesse'], range: null });
        expect(strike.some(m => m.id === 'investigator:strategic-repose' && m.degreeNote)).toBe(true);
    });
});

describe('Investigator formula book', () => {
    it('offers only common alchemical elixirs/tools: 1st level for the first two, up to the level afterwards', () => {
        const c = base();
        const opts = getInvestigatorFormulaOptions(c);
        expect(opts.length).toBeGreaterThan(0);
        expect(opts.every(i => i.level === 1 && i.rarity === 'common' && i.traits.includes('alchemical') && !i.traits.includes('bomb') && !i.traits.includes('poison'))).toBe(true);
        let ch = addInvestigatorFormula(c, opts[0].id);
        ch = addInvestigatorFormula(ch, getInvestigatorFormulaOptions(ch)[0].id);
        expect(getInvestigatorFormulas(ch)).toHaveLength(2);
        expect(ch.formulas).toHaveLength(2);
        const third = getInvestigatorFormulaOptions(ch);
        expect(third.some(i => i.level > 1)).toBe(true);
        expect(third.every(i => i.level <= 4)).toBe(true);
    });

    it('rejects bombs, poisons and unlisted items, and removes picks from the book', () => {
        const c = base();
        const bomb = getCraftingFormulaItems().find(i => i.traits.includes('alchemical') && i.traits.includes('bomb') && i.level === 1)!;
        expect(addInvestigatorFormula(c, bomb.id)).toBe(c);
        const pick = getInvestigatorFormulaOptions(c)[0].id;
        const added = addInvestigatorFormula(c, pick);
        const removed = removeInvestigatorFormula(added, pick);
        expect(removed.formulas).toEqual([]);
        expect(getInvestigatorFormulas(removed)).toEqual([]);
    });

    it('stops at the granted allowance', () => {
        let c = { ...base(), level: 1 };
        for (let i = 0; i < 4; i++) { const o = getInvestigatorFormulaOptions(c)[0]; c = addInvestigatorFormula(c, o.id); }
        expect(getInvestigatorFormulas(c)).toHaveLength(2);
    });
});
