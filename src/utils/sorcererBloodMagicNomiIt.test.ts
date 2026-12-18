/**
 * QA giro D (N2): nei modificatori opzionali di un tiro compariva «+1 Blood Magic» e «(solo se: Spell Slot)» in italiano.
 * L'origine del Blood Magic ha il nome italiano (glossario: «Magia del Sangue», come `sorcerer.bloodMagic`); l'atomo `item:spell-slot`
 * di Potenza Stregonesca ha una frase propria nelle due lingue («slot incantesimo», glossario).
 */
import { describe, it, expect } from 'vitest';
import type { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { getBloodMagicDamageModifiers, getBloodMagicSelfModifiers } from './sorcererBloodMagic';
import { formatRollAtom } from './rollAtomLabel';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';

const classId = getClassIdByName('Sorcerer')!;

function sorc(spec: string, level = 14): Character {
    const slots: Record<number, { max: number; used: number }> = {};
    for (const [r, d] of Object.entries(calculateSpellSlots(classId, level))) slots[Number(r)] = { max: d.max, used: 0 };
    return {
        classId, level, classSpecializationId: spec, skills: [], feats: [],
        spellcasting: { spellcastingType: 'spontaneous', tradition: 'occult', knownSpells: [], spellSlots: slots, focusSpells: [] },
    } as unknown as Character;
}

describe('N2: Magia del Sangue nei modificatori opzionali', () => {
    it('danno extra (Aesir): origine «Magia del Sangue» in italiano, «Blood Magic» in inglese', () => {
        const [mod] = getBloodMagicDamageModifiers(sorc('bloodline_aesir'), 3);
        expect(mod).toBeTruthy();
        expect(mod.source).toBe('Blood Magic');
        expect(mod.sourceIt).toBe('Magia del Sangue');
    });
    it('bonus su TS, abilità e CA (Angelic): stessa origine tradotta', () => {
        const mods = getBloodMagicSelfModifiers(sorc('bloodline_angelic'));
        expect(mods.length).toBeGreaterThan(0);
        for (const m of mods) {
            expect(m.source).toBe('Blood Magic');
            expect(m.sourceIt).toBe('Magia del Sangue');
        }
    });
});

describe('N2: condizione «lancio da slot» di Potenza Stregonesca', () => {
    const ctxIt = { t: (k: string) => (italian as Record<string, string>)[k] ?? k, language: 'it' };
    const ctxEn = { t: (k: string) => (en as Record<string, string>)[k] ?? k, language: 'en' };
    it('item:spell-slot è «slot incantesimo» in italiano e «spell slot» in inglese, mai «Spell Slot» nella UI italiana', () => {
        expect(formatRollAtom('item:spell-slot', ctxIt)).toBe('Slot incantesimo');
        expect(formatRollAtom('item:spell-slot', ctxEn)).toBe('Spell slot');
    });
});
