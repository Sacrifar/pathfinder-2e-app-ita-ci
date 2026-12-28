import { describe, it, expect, vi } from 'vitest';
import type { Character } from '../types';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getBattleCreedSlots } from './clericBattleCreed';
import { processClassSpellExtras, getCharacterFontSpells } from './classSpellExtras';
import { ensureWarpriestFeats, ensureCloisteredDomainInitiate } from './clericDomainSystem';
import { clericFavoredWeaponRank } from './weaponFamiliarity';
import { getSavingThrowAtLevel, getWeaponProficiencyAtLevel, getSpellcastingProficiencyAtLevel } from '../data/classProgressions';

const CLERIC = getClassIdByName('Cleric')!;

vi.mock('../services/gmSession', () => ({}));

const mk = (level: number, extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level, deityId: 'deity-pharasma', classSpecializationId: 'doctrine_battle_creed',
    spellcasting: { tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', spellSlots: {}, knownSpells: [], focusSpells: [], focusPool: { current: 0, max: 0 } },
    ...extra,
} as Character);

describe('Battle Creed (Battle Harbinger)', () => {
    it('tabella degli slot', () => {
        expect(getBattleCreedSlots(1)).toEqual({ 1: 1 });
        expect(getBattleCreedSlots(3)).toEqual({ 1: 2, 2: 1 });
        expect(getBattleCreedSlots(5)).toEqual({ 2: 2, 3: 2 });
        expect(getBattleCreedSlots(11)).toEqual({ 5: 2, 6: 2 });
        expect(getBattleCreedSlots(20)).toEqual({ 8: 2, 9: 2 });
    });
    it('slot ridotti, nessun 10o rango e battle font Bane/Bless a rango massimo', () => {
        const c = processClassSpellExtras(mk(19));
        const slots = c.spellcasting!.spellSlots;
        expect(slots[9].max).toBe(2);
        expect(slots[8].max).toBe(2);
        expect(slots[7]?.max ?? 0).toBe(0);
        expect(slots[10]?.max ?? 0).toBe(0);
        const font = c.spellcasting!.restrictedSlots!.find(r => r.source === 'divine-font')!;
        expect(font).toMatchObject({ rank: 9, max: 6, allowed: ['bane', 'bless'] });
        expect(getCharacterFontSpells(mk(5))).toEqual(['bane', 'bless']);
        expect(processClassSpellExtras(mk(5)).spellcasting!.restrictedSlots![0].max).toBe(5);
    });
    it('non concede il Domain Initiate gratuito del Cloistered', () => {
        expect(ensureCloisteredDomainInitiate(mk(1), true).feats).toHaveLength(0);
    });
    it('concede Reactive Strike al 9o livello (Moderate Creed) e lo toglie cambiando dottrina', () => {
        const c = ensureWarpriestFeats(mk(9), true);
        const rs = c.feats.find(f => f.featId === 'reactive-strike')!;
        expect(rs.level).toBe(9);
        const back = ensureWarpriestFeats({ ...c, classSpecializationId: 'doctrine_cloistered' }, true);
        expect(back.feats.some(f => f.featId === 'reactive-strike')).toBe(false);
    });
    it('arma preferita: esperta a 5, maestra a 13', () => {
        const dagger = { name: 'Dagger', category: 'simple', traits: [] };
        expect(clericFavoredWeaponRank(mk(4), dagger)).toBe(1);
        expect(clericFavoredWeaponRank(mk(5), dagger)).toBe(2);
        expect(clericFavoredWeaponRank(mk(13), dagger)).toBe(3);
    });
    it('proficienze dal Credo: Tempra esperta a 1, maestra a 13; Volonta maestra a 15; armi marziali addestrate', () => {
        const spec = 'doctrine_battle_creed';
        expect(getSavingThrowAtLevel(CLERIC, 'fortitude', 1, spec)).toBe(2);
        expect(getSavingThrowAtLevel(CLERIC, 'fortitude', 13, spec)).toBe(3);
        expect(getSavingThrowAtLevel(CLERIC, 'will', 9, spec)).toBe(2);
        expect(getSavingThrowAtLevel(CLERIC, 'will', 15, spec)).toBe(3);
        expect(getWeaponProficiencyAtLevel(CLERIC, 'martial', 1, spec)).toBe(1);
        expect(getWeaponProficiencyAtLevel(CLERIC, 'martial', 5, spec)).toBe(2);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 7, spec)).toBe(1);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 11, spec)).toBe(2);
        expect(getSpellcastingProficiencyAtLevel(CLERIC, 19, spec)).toBe(2);
    });
});
