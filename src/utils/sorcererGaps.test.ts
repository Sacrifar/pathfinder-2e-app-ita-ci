import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getSpells } from '../data/pf2e-loader';
import { applySorcererFreeCasts, applySorcererEvolutionSpells, getArcaneEvolutionOptions, getOccultEvolutionOptions, getEvolutionPick, EVOLUTION_SPELL_KEY } from './sorcererEvolutions';
import { hasBloodlineFocus } from './sorcererSimpleFeats';
import { getSignatureSpellBreakdown, isSignatureSpell, repertoireSpellRanks } from './spellHeightening';
import { getSignatureRefusal, getSignatureSpellState } from './signatureSpellRules';

const classId = getClassIdByName('Sorcerer')!;
function sorc(level: number, feats: Array<{ featId: string; choiceMap?: Record<string, string> }>, known: string[] = []): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: 'bloodline_imperial',
        feats: feats.map(f => ({ level: 1, ...f })),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'arcane', knownSpells: known, spellSlots: slots, focusSpells: [], signatureSpells: [] },
    } as unknown as Character;
}

describe('Signature Spell Expansion: rango base max 3 per i 2 extra', () => {
    // «two additional signature spells, each of which must have a base rank of 3rd or lower»: un gruppo a parte da «uno per rango»
    const ofRank = (rank: number, i = 0) => getSpells()
        .filter(s => s.rank === rank && !s.traits.includes('cantrip') && !s.traits.includes('focus') && !s.isRitual)[i].id;
    const perRank = () => [1, 2, 3, 4, 5, 6].map(r => ofRank(r));
    const known = () => [...perRank(), ofRank(1, 1), ofRank(2, 1), ofRank(3, 1), ofRank(4, 1)];
    const hero = (signatures: string[], feats = [{ featId: 'signature-spell-expansion' }]): Character => {
        const c = sorc(12, feats, known());
        return { ...c, spellcasting: { ...c.spellcasting!, signatureSpells: signatures } };
    };

    it('limite totale = 1 per rango + 2', () => {
        expect(getSignatureSpellBreakdown(hero([]))).toEqual({ base: 6, extra: 2, total: 8 });
        expect(getSignatureSpellBreakdown(hero([], []))).toEqual({ base: 6, extra: 0, total: 6 });
    });

    it('un secondo di rango <= 3 è accettato, un secondo di rango > 3 rifiutato', () => {
        const c = hero(perRank());
        expect(getSignatureRefusal(c, ofRank(1, 1))).toBeNull();
        expect(getSignatureRefusal(c, ofRank(3, 1))).toBeNull();
        expect(getSignatureRefusal(c, ofRank(4, 1))).toBe('extra');
        // il rifiuto è del doppione, non del rango: con il 4° libero si prende
        expect(getSignatureRefusal(hero(perRank().filter(id => id !== ofRank(4))), ofRank(4, 1))).toBeNull();
    });

    it('presi i due extra il terzo supera il totale; due di 4° salvati sono segnalati', () => {
        const full = hero([...perRank(), ofRank(1, 1), ofRank(3, 1)]);
        expect(getSignatureSpellState(full).conflicts).toEqual([]);
        expect(getSignatureRefusal(full, ofRank(2, 1))).toBe('total');
        expect(getSignatureSpellState(hero([ofRank(4), ofRank(4, 1)])).conflicts)
            .toEqual([{ ranks: [4], spellIds: [ofRank(4), ofRank(4, 1)], keep: 1 }]);
    });
});

describe('Bloodline Focus', () => {
    it('riconosce slug e _id, solo dal livello del talento', () => {
        expect(hasBloodlineFocus(sorc(12, [{ featId: 'bloodline-focus' }]))).toBe(true);
        expect(hasBloodlineFocus(sorc(12, [{ featId: 'zSTPB1FFWMfA1JPi' }]))).toBe(true);
        expect(hasBloodlineFocus(sorc(12, []))).toBe(false);
        expect(hasBloodlineFocus({ ...sorc(10, [{ featId: 'bloodline-focus' }]), feats: [{ featId: 'bloodline-focus', level: 12 }] } as unknown as Character)).toBe(false);
    });
});

describe('Arcane / Occult Evolution', () => {
    const fireball = getSpells().find(s => s.name === 'Fireball')!;
    it('L4.4 Arcane Evolution: firma solo per uno già noto, altrimenti prestito del grado scelto', () => {
        const c = sorc(6, [{ featId: 'arcane-evolution', choiceMap: { [EVOLUTION_SPELL_KEY]: fireball.id } }]);
        expect(getEvolutionPick(c, 'arcane')).toBe(fireball.id);
        expect.soft(isSignatureSpell(c, fireball.id)).toBe(false);
        const known = sorc(6, c.feats, [fireball.id]);
        expect(isSignatureSpell(applySorcererEvolutionSpells(known), fireball.id)).toBe(true);
        expect(isSignatureSpell(c, 'other-id')).toBe(false);
        const after = applySorcererEvolutionSpells(c);
        expect(after.spellcasting!.knownSpells).toContain(fireball.id);
        expect(after.spellcasting!.grantedSpells).toContain(fireball.id);
        expect(isSignatureSpell(after, fireball.id)).toBe(false);
        expect(getArcaneEvolutionOptions(c).some(s => s.id === fireball.id)).toBe(true);
        expect(fireball.rank).toBe(3);
        const higher = sorc(8, [{ featId: 'qxh4evekG28Gt1vj', choiceMap: { dailySpell: fireball.id, dailyRank: '4' } }]);
        expect(repertoireSpellRanks(applySorcererEvolutionSpells(higher)).get(fireball.id)?.learned).toEqual(new Set([4]));
        expect(applySorcererEvolutionSpells(c).spellcasting?.spellRanks?.[fireball.id]).toBe(3);
    });
    it('Occult Evolution: opzioni solo occulti mentali non conosciuti; risorsa giornaliera', () => {
        const fear = getSpells().find(s => s.name === 'Fear')!;
        const c = { ...sorc(6, [{ featId: 'occult-evolution' }], [fear.id]), classSpecializationId: 'bloodline_aberrant' };
        const opts = getOccultEvolutionOptions(c);
        expect(opts.length).toBeGreaterThan(0);
        expect(opts.every(s => s.traditions.includes('occult') && s.traits.includes('mental'))).toBe(true);
        expect(opts.some(s => s.id === fear.id)).toBe(false);
        const res = applySorcererFreeCasts(c).customResources!.find(r => r.id === 'sorcerer-occult-evolution')!;
        expect(res).toMatchObject({ max: 1, frequency: 'daily' });
        const picked = { ...sorc(6, [{ featId: 'occult-evolution', choiceMap: { [EVOLUTION_SPELL_KEY]: opts[0].id } }]), classSpecializationId: 'bloodline_aberrant' };
        expect(applySorcererEvolutionSpells(picked).spellcasting!.knownSpells).toContain(opts[0].id);
    });
    it('senza i talenti non cambia nulla', () => {
        const c = sorc(6, []);
        expect(applySorcererEvolutionSpells(c)).toBe(c);
        expect(getArcaneEvolutionOptions(c)).toEqual([]);
    });
});
