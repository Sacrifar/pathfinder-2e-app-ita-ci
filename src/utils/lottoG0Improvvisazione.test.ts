/**
 * Lotto G0 · B7: Improvvisazione Senza Addestramento dà un bonus di COMPETENZA alle abilità non addestrate: non è di circostanza, e si somma agli altri bonus.
 * Scenario: 7° livello, Artigianato non addestrato, un bonus di circostanza +1 messo a mano (aiuto di un alleato).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Buff, type Character } from '../types';
import { ancestries, classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getFeats } from '../data/pf2e-loader';
import { calculateSkills } from './sheetStats';
import { calculateConditionPenalties, getSkillConditionExisting } from './conditionModifiers';
import { applyArmedModifiers, clearArmedModifiers, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import { getArmorPenalties } from './armorPenalties';

const improvisation = { featId: 'untrained-improvisation', level: 3, source: 'general', slotType: 'general' } as Character['feats'][number];
const aid = { id: 'aiuto', name: 'Aiuto', bonus: 1, type: 'circumstance', selector: 'skill-crafting', source: 'custom' } as unknown as Buff;
const build = (feats: Character['feats'], buffs: Buff[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 7, ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats, buffs,
} as Character);
const craft = (c: Character) => calculateSkills(c, calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === 'crafting')!.modifier;

describe('lotto G0 · B7: Improvvisazione Senza Addestramento e bonus di circostanza', () => {
    it('Artigianato non addestrato al 7°: base + 7 dal talento + 1 di circostanza', () => {
        const plain = craft(build([], []));
        expect(craft(build([improvisation], []))).toBe(plain + 7);
        expect(craft(build([], [aid]))).toBe(plain + 1);
        expect(craft(build([improvisation], [aid]))).toBe(plain + 7 + 1);
    });
    it('al tavolo l\'aiuto è un tick di circostanza sul tiro: si somma al bonus del talento (la scheda di Artigianato lo arma sul tiro)', () => {
        const c = build([improvisation], []);
        const modifier = craft(c);
        setArmedModifier({ id: 'aiuto', name: 'Aiuto', bonus: 1, bonusType: 'circumstance', selectors: ['skill-crafting'], conditions: [], source: 'Aiuto' } as OptionalRollModifier, true);
        const armed = applyArmedModifiers('skill-crafting', modifier, [...c.buffs, ...getSkillConditionExisting(c, 'int')]);
        clearArmedModifiers();
        expect(armed.modifier).toBe(modifier + 1);
    });
    it('stesso risultato con lo slug e con il _id del talento; sotto il livello del talento non vale', () => {
        const f = getFeats().find(x => x.name === 'Untrained Improvisation')!;
        const plain = craft(build([], []));
        const byId = { featId: f.rawId, level: 3, source: 'general', slotType: 'general' } as Character['feats'][number];
        const bySlug = { featId: f.id, level: 3, source: 'general', slotType: 'general' } as Character['feats'][number];
        expect(craft(build([byId], []))).toBe(plain + 7);
        expect(craft(build([bySlug], []))).toBe(plain + 7);
        // il talento preso al 9° non conta a un personaggio di 7° livello (e torna a contare quando il livello risale)
        const late = { ...bySlug, level: 9 };
        expect(craft(build([late], []))).toBe(plain);
        const at9 = (feats: Character['feats']) => craft(recalculateCharacter({ ...build(feats, []), level: 9 } as Character));
        expect(at9([late])).toBe(at9([]) + 9);
    });
    it('un\'abilità addestrata non riceve il bonus del talento', () => {
        const trained = calculateSkills(build([improvisation], []), calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.proficiency !== 'untrained' && s.id !== 'crafting');
        if (trained) {
            const without = calculateSkills(build([], []), calculateConditionPenalties([]), getArmorPenalties(0, null)).find(s => s.id === trained.id)!;
            expect(trained.modifier).toBe(without.modifier);
        }
    });
});
