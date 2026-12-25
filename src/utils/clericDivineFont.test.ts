import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import {
    getDivineFontInfo, getDivineFontType, getHarmDiceSize, getHealDiceSize,
    hasHarmingHands, hasHealingHands, hasVersatileFont, VERSATILE_FONT_ID,
} from './clericDivineFont';
import { getCharacterFontSpells } from './classSpellExtras';

const cleric = (feats: CharacterFeat[], freeArchetype = false): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Cleric')!, level: 6,
    variantRules: { ...createEmptyCharacter().variantRules, freeArchetype },
    feats,
});
const vf = (featId: string, extra: Partial<CharacterFeat> = {}): CharacterFeat =>
    ({ featId, level: 4, source: 'class', slotType: 'class', ...extra });

describe('Versatile Font: riconosciuto per slug e per Foundry _id (come salva il selettore)', () => {
    it('la costante coincide con il _id dei dati', () => {
        expect(getFeats().find(f => f.name === 'Versatile Font')?.rawId).toBe(VERSATILE_FONT_ID);
    });

    it('slug, camelCase e _id: stesso risultato nel pannello del font e negli slot ristretti', () => {
        for (const id of ['versatile-font', 'versatileFont', VERSATILE_FONT_ID]) {
            const c = cleric([vf(id)]);
            expect(hasVersatileFont(c), id).toBe(true);
            expect(getDivineFontInfo(c).versatileFont, id).toBe(true);
            expect(getCharacterFontSpells(c), id).toEqual(expect.arrayContaining(['heal', 'harm']));
        }
        expect(hasVersatileFont(cleric([]))).toBe(false);
    });

    it('livello della voce: preso a L6 vale solo da L6 (builder: sotto non ha effetto, la voce resta, risalendo torna)', () => {
        for (const id of ['versatile-font', VERSATILE_FONT_ID]) {
            const feats = [vf(id, { level: 6 })];
            const low = { ...cleric(feats), level: 4 };
            expect(hasVersatileFont(low), id).toBe(false);
            expect(getDivineFontInfo(low).versatileFont, id).toBe(false);
            expect(getCharacterFontSpells(low), id).not.toContain('harm');
            expect(low.feats).toHaveLength(1);
            const at = { ...low, level: 6 };
            expect(hasVersatileFont(at), id).toBe(true);
            expect(getDivineFontInfo(at).versatileFont, id).toBe(true);
            expect(getCharacterFontSpells(at), id).toEqual(expect.arrayContaining(['heal', 'harm']));
        }
        // livello della voce mancante: ripiego su 1
        expect(hasVersatileFont(cleric([vf(VERSATILE_FONT_ID, { level: undefined as unknown as number })]))).toBe(true);
    });

    it('Healing Hands / Harming Hands: slug e _id, preso a L6 vale solo da L6 (dadi d10; sotto d8); la voce resta', () => {
        const cases = [
            { ids: ['healing-hands', 'zYhcEX4JnrZ08HfV'], has: hasHealingHands, dice: getHealDiceSize },
            { ids: ['harming-hands', '1W0a6YCyoYv8dm4e'], has: hasHarmingHands, dice: getHarmDiceSize },
        ];
        for (const { ids, has, dice } of cases) {
            for (const id of ids) {
                const low = { ...cleric([vf(id, { level: 6 })]), level: 4 };
                expect(has(low), id).toBe(false);
                expect(dice(low), id).toBe('d8');
                expect(low.feats).toHaveLength(1);
                const at = { ...low, level: 6 };
                expect(has(at), id).toBe(true);
                expect(dice(at), id).toBe('d10');
            }
        }
    });

    it('senza divinita\': Harming Hands (slug o _id) sopra il livello non rende il font dannoso; al livello si', () => {
        for (const id of ['harming-hands', '1W0a6YCyoYv8dm4e']) {
            const low = { ...cleric([vf(id, { level: 6 })]), level: 4, deityId: undefined };
            expect(getDivineFontType(low), id).toBe('healing');
            expect(getDivineFontType({ ...low, level: 6 }), id).toBe('harmful');
        }
    });

    it('in slot archetipo con Archetipo Gratuito spento (voce inattiva) con featId = _id: non vale; acceso sì', () => {
        const feats = [vf(VERSATILE_FONT_ID, { slotType: 'archetype' })];
        expect(hasVersatileFont(cleric(feats, false))).toBe(false);
        expect(getDivineFontInfo(cleric(feats, false)).versatileFont).toBe(false);
        expect(hasVersatileFont(cleric(feats, true))).toBe(true);
    });
});
