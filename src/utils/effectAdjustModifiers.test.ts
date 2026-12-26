/**
 * AdjustModifier dei talenti sui FlatModifier degli effetti attivi (stesso `slug` esplicito, selettore in comune, predicato che passa):
 * Effect: Scout (`scouting-bonus`, +1 circostanza all'iniziativa) con Scout Dedication o Unwavering Guide, che lo portano a +2 («upgrade»).
 * Il +2 non si cumula (non 3), un talento sopra il suo livello non conta, a effetto spento non c'e' nulla e il doppio ricalcolo e' identico.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type CharacterFeat } from '../types';
import { ancestries } from '../data';
import { getFeats, getWeapons } from '../data/pf2e-loader';
import { getEffectByName } from '../data/effectLibrary';
import { it as it_ } from '../i18n/it';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { adjustEffectValue, listEffectAdjustments, type EffectAdjustment } from './featAdjustModifiers';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { listOptionalRollModifiers } from './situationalEffects';

const SCOUT = 'EMqGwUi3VMhCjTlF';
const featEntry = (name: string, level?: number): CharacterFeat => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat ${name} not found`);
    return { featId: f.rawId || f.id, level: level ?? (Number(f.level) || 1), source: 'class', slotType: 'class' };
};
const build = (level: number, feats: CharacterFeat[], effectOn = true, ancestry?: string): Character =>
    recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level, feats,
        ancestryId: ancestry ? ancestries.find(a => a.name === ancestry)!.id : undefined,
        activeEffects: effectOn ? [{ id: 'e1', effectId: SCOUT }] : [],
    } as Character);
// Scout vale per un tiro solo (`removeAfterRoll`): il numero sta sulla spunta del tiro di iniziativa, non più in un buff della scheda
const scoutBonus = (c: Character) => listOptionalRollModifiers(c).filter(m => m.source === 'Scout' && m.selectors.includes('initiative')).map(m => [m.bonus, m.bonusType]);

describe('Effect: Scout e `scouting-bonus`', () => {
    it('l\'effetto da solo: +1 circostanza all\'iniziativa', () => {
        expect(scoutBonus(build(8, []))).toEqual([[1, 'circumstance']]);
    });

    it('con Scout Dedication (livello 2): +2', () => {
        expect(scoutBonus(build(8, [featEntry('Scout Dedication')]))).toEqual([[2, 'circumstance']]);
    });

    it('con Unwavering Guide (Yaksha 1): +2', () => {
        expect(scoutBonus(build(8, [featEntry('Unwavering Guide')], true, 'Yaksha'))).toEqual([[2, 'circumstance']]);
    });

    it('con entrambi i talenti resta +2, non +3 («upgrade» = il piu\' alto)', () => {
        expect(scoutBonus(build(8, [featEntry('Scout Dedication'), featEntry('Unwavering Guide')], true, 'Yaksha'))).toEqual([[2, 'circumstance']]);
    });

    it('un talento sopra il livello del personaggio non conta (e resta nella scheda)', () => {
        const c = build(1, [featEntry('Scout Dedication', 2)]);
        expect(c.feats?.some(f => f.level === 2)).toBe(true);
        expect(scoutBonus(c)).toEqual([[1, 'circumstance']]);
    });

    it('effetto spento: nessun bonus, nemmeno con il talento', () => {
        expect(scoutBonus(build(8, [featEntry('Scout Dedication')], false))).toEqual([]);
    });

    it('doppio ricalcolo: stesso risultato', () => {
        const c = build(8, [featEntry('Scout Dedication')]);
        expect(scoutBonus(recalculateCharacter(recalculateCharacter(c)))).toEqual([[2, 'circumstance']]);
    });
});

describe('nota dell\'effetto Scout: il +2 e\' il bonus che si conferisce agli alleati', () => {
    it('la nota (chiave e testo inglese) e\' nell\'effetto, con la traduzione italiana', () => {
        const def = getEffectByName('Scout')!;
        expect(def.noteKeys).toEqual(['effects.note.scoutGrantedBonus']);
        expect(def.description).toContain('if an ally scouted for you, the bonus you receive stays +1');
        expect(it_['effects.note.scoutGrantedBonus']).toContain('se è un alleato a esplorare per te, il tuo bonus resta +1');
    });
});

describe('adjustEffectValue: le quattro modalita\' e le condizioni', () => {
    const rule = { slug: 'scouting-bonus', selector: 'initiative' };
    const adj = (mode: EffectAdjustment['mode'], value: number, selectors = ['initiative'], slug = 'scouting-bonus'): EffectAdjustment => ({ slug, mode, value, selectors });

    it('upgrade (il piu\' alto), override, add (somma), multiply', () => {
        expect(adjustEffectValue(1, rule, [adj('upgrade', 2)])).toBe(2);
        expect(adjustEffectValue(3, rule, [adj('upgrade', 2)])).toBe(3);
        expect(adjustEffectValue(1, rule, [adj('override', 0)])).toBe(0);
        expect(adjustEffectValue(1, rule, [adj('add', 1)])).toBe(2);
        expect(adjustEffectValue(2, rule, [adj('multiply', 2)])).toBe(4);
    });

    it('solo lo stesso slug esplicito e un selettore in comune; una regola senza slug non e\' toccata', () => {
        expect(adjustEffectValue(1, rule, [adj('upgrade', 2, ['initiative'], 'altro')])).toBe(1);
        expect(adjustEffectValue(1, rule, [adj('upgrade', 2, ['ac'])])).toBe(1);
        expect(adjustEffectValue(1, { selector: 'initiative' }, [adj('upgrade', 2)])).toBe(1);
    });

    it('per priorita\' di modalita\' (Foundry: multiply 10, add 20, upgrade 40, override 50), mai per ordine dei talenti', () => {
        const all = [adj('override', 9), adj('upgrade', 5), adj('add', 1), adj('multiply', 3)];
        // 1 × 3 = 3, + 1 = 4, upgrade 5 -> 5, override 9
        expect(adjustEffectValue(1, rule, all)).toBe(9);
        expect(adjustEffectValue(1, rule, [...all].reverse())).toBe(9);
        expect(adjustEffectValue(1, rule, [adj('add', 1), adj('multiply', 3)])).toBe(4);
        expect(adjustEffectValue(1, rule, [adj('multiply', 3), adj('add', 1)])).toBe(4);
        // upgrade 2 e add 1 su +1: +2 in entrambi gli ordini (non +3)
        expect(adjustEffectValue(1, rule, [adj('upgrade', 2), adj('add', 1)])).toBe(2);
        expect(adjustEffectValue(1, rule, [adj('add', 1), adj('upgrade', 2)])).toBe(2);
    });
});

describe('predicati sulle mani libere (Dueling Parry, Flowing Palm Deflection): decisi dalle mani libere vere della scheda', () => {
    const parryAdjust = (c: Character) => listEffectAdjustments(c).filter(a => a.slug === 'parry-bonus').map(a => [a.mode, a.value]);
    const feats = () => [featEntry('Spirit Warrior Dedication', 4), featEntry('Flowing Palm Deflection', 6), featEntry('Dueling Parry', 2)];
    const withWeapons = (c: Character, equipment: unknown[]) => recalculateCharacter({ ...c, equipment } as Character);
    const greatsword = () => { const w = getWeapons().find(x => x.name === 'Greatsword')!; return { id: w.id, instanceId: 'gs', name: w.name, bulk: 2, wielded: { hands: 2 } }; };

    it('`not hands-free:0` non e\' piu\' «pass» alla cieca: dipende dal numero (2 mani libere: pass; arma a due mani: fail)', () => {
        const free = build(8, [], false);
        expect(evaluateSheetPredicate([{ not: 'hands-free:0' }], buildSheetFacts(free))).toBe('pass');
        expect(evaluateSheetPredicate([{ not: 'hands-free:0' }], buildSheetFacts(withWeapons(free, [greatsword()])))).toBe('fail');
    });

    it('con le mani libere entrano due aggiustamenti «upgrade» +2 (Palmo Scorrevole e Parata da Duello); a due mani occupate solo l\'«override» a 0 della Parata da Duello', () => {
        const free = build(8, feats(), false);
        expect(parryAdjust(free)).toEqual([['upgrade', 2], ['upgrade', 2]]);
        expect(parryAdjust(withWeapons(free, [greatsword()]))).toEqual([['override', 0]]);
    });
});

describe('listEffectAdjustments: solo cio\' che vale ora', () => {
    it('Scout Dedication da un aggiustamento «upgrade» per scouting-bonus; senza il talento nessuno', () => {
        expect(listEffectAdjustments(build(8, [featEntry('Scout Dedication')])).filter(a => a.slug === 'scouting-bonus')).toEqual([{ slug: 'scouting-bonus', mode: 'upgrade', value: 2, selectors: ['initiative'] }]);
        expect(listEffectAdjustments(build(8, [])).filter(a => a.slug === 'scouting-bonus')).toEqual([]);
    });

    it('un predicato che aspetta il tiro o una spunta spenta non vale (Protective Sheath senza la spunta)', () => {
        const c = build(8, [featEntry('Protective Sheath')], false, 'Dwarf');
        expect(listEffectAdjustments(c).filter(a => a.slug === 'parry-bonus')).toEqual([]);
    });
});
