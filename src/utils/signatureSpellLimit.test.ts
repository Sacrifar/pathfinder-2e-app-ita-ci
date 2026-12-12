/**
 * Numero di incantesimi distintivi (Signature Spells, privilegio di 3° livello): «For each spell rank you have access to,
 * choose one spell of that rank» (Player Core, Bardo; Player Core 2, Oracolo e Stregone; Dark Archive Remastered, Psichico;
 * Impossible Magic, Evocatore). I trucchetti non sono un rango di slot. Prima del 3° livello nessuno.
 * I personaggi sono veri (ricalcolo + slot dell'app), non `spellSlots` scritti a mano.
 */
import { describe, expect, it } from 'vitest';
import { ancestries, classes } from '../data';
import { getFeats } from '../data/pf2e-loader';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { updateSpellSlotsForLevel } from './spellcastingInitializer';
import { getSignatureSpellBreakdown, getSignatureSpellLimit } from './spellHeightening';

const classId = (name: string) => classes.find(c => c.name === name)!.id;

const build = (cls: string, level: number, feats: CharacterFeat[] = []): Character =>
    updateSpellSlotsForLevel(recalculateCharacter({
        ...createEmptyCharacter(), classId: classId(cls), level,
        ancestryId: ancestries.find(a => a.name === 'Human')!.id, feats,
    } as Character));

// livello → rango massimo (= numero di distintivi dal 3° in poi): 3° → 2, 5° → 3, 10° → 5, 19° e 20° → 10
const TABLE: [level: number, signatures: number][] = [[1, 0], [2, 0], [3, 2], [5, 3], [10, 5], [19, 10], [20, 10]];

describe.each(['Oracle', 'Psychic', 'Sorcerer', 'Bard'])('incantesimi distintivi: %s', cls => {
    it.each(TABLE)('livello %i → %i', (level, signatures) => {
        const character = build(cls, level);
        expect(getSignatureSpellLimit(character)).toBe(signatures);
        // il badge «n/totale (base + extra)» del pannello Incantesimi legge questi tre numeri
        expect(getSignatureSpellBreakdown(character)).toEqual({ base: signatures, extra: 0, total: signatures });
    });
});

describe('incantesimi distintivi: Evocatore (nessun 10° rango)', () => {
    it.each([[1, 0], [3, 2], [5, 3], [10, 5], [19, 9]] as const)('livello %i → %i', (level, signatures) => {
        expect(getSignatureSpellLimit(build('Summoner', level))).toBe(signatures);
    });
});

describe.each([
    ['Sorcerer', 'Signature Spell Expansion'],
    ['Psychic', 'Signature Spell Expansion (Psychic)'],
] as const)('Signature Spell Expansion (%s): +2 di rango base 3 o meno', (cls, featName) => {
    const feat = () => getFeats().find(f => f.name === featName)!;
    const entries = () => [['slug', feat().id], ['_id', feat().rawId!]] as const;

    it('con slug e _id: 7 al 10°, niente al 9°, resta con la voce in uno slot più alto', () => {
        for (const [, featId] of entries()) {
            const taken = (level: number, slot = 10) => build(cls, level, [{ featId, level: slot, source: 'class' }]);
            expect(getSignatureSpellBreakdown(taken(10))).toEqual({ base: 5, extra: 2, total: 7 });
            expect(getSignatureSpellLimit(taken(9))).toBe(5);
            expect(getSignatureSpellLimit(taken(14, 12))).toBe(9);
            expect(getSignatureSpellLimit(taken(10, 12))).toBe(5);
        }
    });
});

describe('blocco di una dedica (Guerriero con Bard Dedication): contano i benefici, non i ranghi', () => {
    const feat = (name: string, level: number): CharacterFeat => {
        const f = getFeats().find(x => x.name === name)!;
        return { featId: f.rawId || f.id, level, source: 'class' };
    };
    const feats = () => [
        feat('Bard Dedication', 2), feat('Basic Bard Spellcasting', 4),
        feat('Expert Bard Spellcasting', 12), feat('Master Bard Spellcasting', 18),
    ];

    it.each([[4, 0], [6, 1], [12, 2], [18, 3]] as const)('livello %i → %i', (level, signatures) => {
        const character = build('Fighter', level, feats());
        expect(character.spellcasting?.archetypeCasting).toBe('Bard Archetype');
        expect(getSignatureSpellBreakdown(character)).toEqual({ base: signatures, extra: 0, total: signatures });
    });
});

describe('builder-mode: scendere di livello non toglie le scelte', () => {
    it('Oracolo 5° → 2° → 5°: signatureSpells identico', () => {
        const chosen = ['a', 'b', 'c'];
        const base = build('Oracle', 5);
        const five = { ...base, spellcasting: { ...base.spellcasting!, signatureSpells: chosen } };
        const two = updateSpellSlotsForLevel(recalculateCharacter({ ...five, level: 2 }));
        expect(two.spellcasting?.signatureSpells).toEqual(chosen);
        expect(getSignatureSpellLimit(two)).toBe(0);
        const again = updateSpellSlotsForLevel(recalculateCharacter({ ...two, level: 5 }));
        expect(again.spellcasting?.signatureSpells).toEqual(chosen);
        expect(getSignatureSpellLimit(again)).toBe(3);
    });
});
