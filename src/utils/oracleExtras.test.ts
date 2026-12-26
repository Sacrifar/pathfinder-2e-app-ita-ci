import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getOracleExtraTenthSlots, hasOracleRevelationsFocus, buildOracleGiftedPowerSlot, applyOracleResources } from './oracleExtras';
import { processClassSpellExtras } from './classSpellExtras';

const classId = getClassIdByName('Oracle')!;
function oracle(level: number, featIds: string[], extra: Partial<Character> = {}): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: 'mystery_flames', customResources: [],
        feats: featIds.map(featId => ({ featId, level: 1 })),
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'divine', knownSpells: [], spellSlots: slots, focusSpells: [] },
        ...extra,
    } as unknown as Character;
}

describe('Oracle extras', () => {
    it('Oracular Providence: secondo slot di 10° rango solo a liv 20', () => {
        expect(getOracleExtraTenthSlots(oracle(20, ['oracular-providence']))).toBe(1);
        expect(getOracleExtraTenthSlots(oracle(19, ['oracular-providence']))).toBe(0);
        const before = processClassSpellExtras(oracle(20, [])).spellcasting!.spellSlots[10]?.max ?? 0;
        const after = processClassSpellExtras(oracle(20, ['PExiZZTSP4p7TZaW'])).spellcasting!.spellSlots[10]?.max ?? 0;
        expect(after).toBe(before + 1);
    });
    it('Revelation\'s Focus: riconosciuto per slug e _id', () => {
        expect(hasOracleRevelationsFocus(oracle(14, ['revelations-focus']))).toBe(true);
        expect(hasOracleRevelationsFocus(oracle(14, ['47Vapyhg9icGV6ce']))).toBe(true);
        expect(hasOracleRevelationsFocus(oracle(14, []))).toBe(false);
    });
    it('Gifted Power: slot ristretto del rango piu\' alto con i Doni del mistero, uso conservato', () => {
        const c = oracle(6, ['gifted-power']);
        const slots = buildOracleGiftedPowerSlot(c, 3, [{ source: 'oracle-gifted-power', rank: 3, max: 1, used: 1, allowed: [] }]);
        expect(slots).toHaveLength(1);
        expect(slots[0]).toMatchObject({ rank: 3, max: 1, used: 1 });
        expect(slots[0].allowed.length).toBeGreaterThan(0);
        expect(buildOracleGiftedPowerSlot(oracle(6, []), 3, undefined)).toEqual([]);
        const full = processClassSpellExtras(c);
        expect(full.spellcasting!.restrictedSlots?.some(s => s.source === 'oracle-gifted-power')).toBe(true);
    });
    it('Divine Effusion: risorsa 2/giorno, uso conservato, rimossa senza talento', () => {
        const withFeat = applyOracleResources(oracle(18, ['divine-effusion']));
        expect(withFeat.customResources.find(r => r.id === 'oracle-divine-effusion')).toMatchObject({ max: 2, current: 2, frequency: 'daily' });
        const used = { ...withFeat, customResources: withFeat.customResources.map(r => ({ ...r, current: 1 })) };
        expect(applyOracleResources(used)).toBe(used);
        expect(applyOracleResources({ ...used, feats: [] }).customResources).toEqual([]);
    });
});
