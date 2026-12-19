import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { ancestries, classes } from '../data';
import { getFeats } from './pf2e-loader';
import { fixKnownFeatRules } from './errataSystem';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { collectSituationalEffects, listOptionalRollModifiers } from '../utils/situationalEffects';
import { buildSheetFacts, evaluateSheetPredicate } from '../utils/activeRules';

// Locomozione Arcana (Automa, livello 13): la Velocità terrestre +5 ft vale solo con la miglioria «increase»
// (descrizione: «you can increase your land Speed by 5 feet»); Foundry scrive il FlatModifier land-speed senza predicato.
const fighter = classes.find(c => c.name === 'Fighter')!;
const automaton = ancestries.find(a => a.name === 'Automaton')!;
const locomotion = getFeats().find(f => f.name === 'Arcane Locomotion')!;
const ATOM = 'enhancement:arcane-locomotion:increase';
const greaterAugmentation = getFeats().find(f => f.name === 'Greater Augmentation')!;

const landRule = () => locomotion.rules?.find(r => r.key === 'FlatModifier' && Array.isArray(r.selector) && r.selector.includes('land-speed'));
const build = (choices?: string[]): Character => {
    const feat = { featId: locomotion.rawId || locomotion.id, level: 13, source: 'ancestry', ...(choices ? { choices } : {}) } as CharacterFeat;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 13, ancestryId: automaton.id, feats: [feat] } as Character);
};

describe('Arcane Locomotion: +5 ft alla Velocità terrestre', () => {
    it('senza miglioria la Velocità terrestre resta quella base dell\'Automa (prima +5 a chiunque avesse il talento)', () => {
        expect(build(['climb']).speed.land).toBe(automaton.speed);
        expect(build(['swim']).speed.land).toBe(automaton.speed);
        expect(build().speed.land).toBe(automaton.speed);
    });
    it('il FlatModifier da +5 è legato alla miglioria increase', () => {
        const rule = landRule();
        expect(rule?.value).toBe(5);
        expect(rule?.predicate).toEqual([ATOM]);
    });
    it('con la miglioria increase il predicato passa (+5 ft = +1,5 m); senza resta non applicato', () => {
        const base = build(['climb']);
        const facts = buildSheetFacts(base);
        expect(evaluateSheetPredicate(landRule()!.predicate, facts)).not.toBe('pass');
        const withIncrease = { ...facts, choiceOptions: { ...facts.choiceOptions, 'enhancement:arcane-locomotion': 'increase' } };
        expect(evaluateSheetPredicate(landRule()!.predicate, withIncrease)).toBe('pass');
    });
    // B601 (chiude anche B602): la miglioria si sceglie con Greater Augmentation e l'effetto c'è solo dopo la scelta. Senza la scelta niente +5
    // e niente conferme manuali (prima, per B590, il +5 e le velocità climb/swim stavano tra le conferme manuali, anche le due che si escludono).
    const greater = (pick: string) => ({ featId: greaterAugmentation.rawId || greaterAugmentation.id, level: 17, source: 'ancestry', slotType: 'ancestry', choices: ['arcane-locomotion', '', '', '', pick] } as CharacterFeat);
    const buildAugmented = (pick?: string): Character => {
        const feats = [{ featId: locomotion.rawId || locomotion.id, level: 13, source: 'ancestry', choices: ['climb'] } as CharacterFeat, ...(pick ? [greater(pick)] : [])];
        return recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 17, ancestryId: automaton.id, feats } as Character);
    };
    it('senza la scelta della miglioria: terrestre 25, nessuna spunta «speed», nessuna conferma manuale di Arcane Locomotion', () => {
        const ch = buildAugmented();
        expect(ch.speed.land).toBe(automaton.speed);
        expect(listOptionalRollModifiers(ch).filter(m => m.source === 'Arcane Locomotion')).toEqual([]);
        expect(listOptionalRollModifiers(ch).some(m => m.selectors.includes('speed'))).toBe(false);
        expect(collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Arcane Locomotion')).toEqual([]);
    });
    it('miglioria «increase» scelta: il +5 alla terrestre si applica da solo, senza conferme manuali', () => {
        const ch = buildAugmented('increase');
        expect(ch.speed.land).toBe(automaton.speed + 5);
        expect(collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Arcane Locomotion' && e.manualKey)).toEqual([]);
    });
    it.each(['climb', 'swim'] as const)('miglioria «increase», velocità scelta %s: terrestre e velocità scelta a 30 da sole, senza conferme manuali', (pick) => {
        const feats = [{ featId: locomotion.rawId || locomotion.id, level: 13, source: 'ancestry', choices: [pick] } as CharacterFeat, greater('increase')];
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 17, ancestryId: automaton.id, feats } as Character);
        expect(ch.speed.land).toBe(automaton.speed + 5);
        expect(ch.speed[pick]).toBe(automaton.speed + 5);
        // B602: prima le tre voci (altra velocità, +5, BaseSpeed «increase») erano conferme manuali slegate, anche le due miglioria che si escludono
        expect(collectSituationalEffects(ch).unresolved.filter(e => e.source.name === 'Arcane Locomotion' && e.manualKey)).toEqual([]);
    });
    it('miglioria «swim» con velocità scelta climb: ha entrambe le velocità, la terrestre resta 25 (le migliorie si escludono)', () => {
        const feats = [{ featId: locomotion.rawId || locomotion.id, level: 13, source: 'ancestry', choices: ['climb'] } as CharacterFeat, greater('swim')];
        const ch = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 17, ancestryId: automaton.id, feats } as Character);
        expect(ch.speed.land).toBe(automaton.speed);
        expect(ch.speed.swim).toBeGreaterThan(0);
        expect(ch.speed.climb).toBeGreaterThan(0);
    });
    it('la correzione è idempotente e non tocca le altre regole né gli altri talenti', () => {
        const rules = locomotion.rules!;
        expect(fixKnownFeatRules('arcane-locomotion', rules)).toBe(rules);
        const raw = [{ key: 'FlatModifier', selector: ['land-speed'], value: 5 }, { key: 'BaseSpeed', selector: 'climb', value: 20 }];
        const out = fixKnownFeatRules('arcane-locomotion', raw)!;
        expect(out[0]).toEqual({ ...raw[0], predicate: [ATOM] });
        expect(out[1]).toBe(raw[1]);
        expect(fixKnownFeatRules('arcane-locomotion', out)).toBe(out);
        expect(fixKnownFeatRules('fleet', raw)).toBe(raw);
    });
});
