/**
 * Lotto G0 · B3: i fatti della scheda (`self:condition:*`) vedono le stesse condizioni effettive di tutto il resto della scheda.
 * Prima `buildSheetFacts` usava solo `withDerivedConditions`: il Maldestro della maledizione dell'Oracolo (o di Giant Instinct, di un'arma Large) applicava
 * i suoi malus ma non accendeva i predicati dei talenti, per esempio Rivethun Disciple (+1 di circostanza ad Artigianato, Inganno, Intimidazione e Medicina
 * se Maldestro, Risucchiato o Indebolito).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { ancestries } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';

const disciple = (): CharacterFeat => {
    const f = getFeats().find(x => x.name === 'Rivethun Disciple')!;
    return { featId: f.rawId || f.id, level: 1, source: 'ancestry', slotType: 'ancestry' } as CharacterFeat;
};
const oracle = (value: number, over: Partial<Character> = {}): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Oracle'), classSpecializationId: 'mystery_ancestors', level: 5,
    ancestryId: ancestries.find(a => a.name === 'Dwarf')!.id, feats: [disciple()],
    oracleCurse: { curseboundValue: value, maxCurseboundValue: 4 }, ...over,
} as Character);
const craftingBuff = (c: Character) => c.buffs.filter(b => b.source === 'feat:Rivethun Disciple' && b.selector === 'skill-crafting');

describe('lotto G0 · B3: predicati self:condition:* e condizioni derivate', () => {
    it('Oracolo Antenati con cursebound 2 (Maldestro 2 dalla maledizione): Rivethun Disciple dà il +1 ad Artigianato', () => {
        const c = oracle(2);
        expect(evaluateSheetPredicate(['self:condition:clumsy'], buildSheetFacts(c))).toBe('pass');
        expect(craftingBuff(c)).toHaveLength(1);
        expect(craftingBuff(c)[0].bonus).toBe(1);
    });
    it('cursebound 0: nessun Maldestro derivato, nessun +1', () => {
        const c = oracle(0);
        expect(evaluateSheetPredicate(['self:condition:clumsy'], buildSheetFacts(c))).toBe('fail');
        expect(craftingBuff(c)).toHaveLength(0);
    });
    it('stesso risultato di un Maldestro messo a mano (il numero non dipende da dove nasce la condizione)', () => {
        const manual = oracle(0, { conditions: [{ id: 'clumsy', value: 2 }] });
        expect(craftingBuff(manual)).toHaveLength(1);
        expect(craftingBuff(oracle(2))[0].bonus).toBe(craftingBuff(manual)[0].bonus);
    });
});
