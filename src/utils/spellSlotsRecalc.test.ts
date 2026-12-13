import { describe, it, expect } from 'vitest';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass, updateSpellSlotsForLevel } from './spellcastingInitializer';

/**
 * Gli slot degli incantesimi dipendono solo dal livello (e dalle scelte): `recalculateCharacter` e` l'unico punto
 * d'ingresso e li ricostruisce da solo, senza bisogno di `updateSpellSlotsForLevel` a valle.
 */
const CASTERS = ['Bard', 'Cleric', 'Druid', 'Witch', 'Psychic', 'Magus', 'Summoner', 'Animist', 'Sorcerer', 'Oracle', 'Wizard', 'Necromancer'];

const maxes = (c: Character): Record<number, number> =>
    Object.fromEntries(Object.entries(c.spellcasting?.spellSlots ?? {}).map(([r, s]) => [Number(r), s.max]));
const baseMaxes = (classId: string, level: number): Record<number, number> =>
    Object.fromEntries(Object.entries(calculateSpellSlots(classId, level)).map(([r, s]) => [Number(r), s.max]));

const build = (className: string, level: number): Character => {
    const classId = getClassIdByName(className)!;
    const ch = { ...createEmptyCharacter(), classId, level, ancestryId: ancestries.find(a => a.name === 'Human')!.id } as Character;
    return recalculateCharacter(initializeSpellcastingForClass(ch));
};

describe('slot degli incantesimi: ricostruiti da recalculateCharacter al cambio di livello', () => {
    it('Bardo L20 -> L1 con solo level + recalculateCharacter: {1: 2} (Player Core)', () => {
        const top = build('Bard', 20);
        expect(maxes(top)).toEqual({ 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 3, 7: 3, 8: 3, 9: 3, 10: 1 });
        const low = recalculateCharacter({ ...top, level: 1 });
        expect(maxes(low)).toEqual({ 1: 2 });
        // risalendo torna come prima
        expect(maxes(recalculateCharacter({ ...low, level: 20 }))).toEqual(maxes(top));
    });

    it.each(CASTERS)('%s: livello giu e su = tabella del livello', (className) => {
        const classId = getClassIdByName(className)!;
        const top = build(className, 20);
        for (const level of [1, 5, 11]) {
            const down = recalculateCharacter({ ...top, level });
            expect(maxes(down), `${className} L${level}`).toEqual(baseMaxes(classId, level));
        }
        const down = recalculateCharacter({ ...top, level: 1 });
        expect(maxes(recalculateCharacter({ ...down, level: 20 })), `${className} risalita`).toEqual(maxes(top));
    });

    it('Bardo: gli slot spesi restano (con tetto al nuovo massimo) e il repertorio non si cancella', () => {
        const top = build('Bard', 20);
        const spent: Character = {
            ...top,
            spellcasting: {
                ...top.spellcasting!,
                knownSpells: ['spell-a', 'spell-b'],
                spellSlots: { ...top.spellcasting!.spellSlots, 1: { max: 3, used: 3 } },
            },
        };
        const low = recalculateCharacter({ ...spent, level: 1 });
        expect(low.spellcasting?.spellSlots[1]).toEqual({ max: 2, used: 2 });
        expect(low.spellcasting?.knownSpells).toEqual(['spell-a', 'spell-b']);
    });

    it('Animista L20 con True Channel Spell: il 10° rango resta anche dopo updateSpellSlotsForLevel (percorso della scheda)', () => {
        const top = build('Animist', 20);
        const withFeat = recalculateCharacter({ ...top, feats: [...(top.feats || []), { featId: 'true-channel-spell', level: 20, source: 'class' }] });
        expect(maxes(withFeat)[10]).toBe(1);
        expect(maxes(updateSpellSlotsForLevel(withFeat))[10]).toBe(1);
        // senza il talento al livello 20 non c'e' il 10° rango
        expect(maxes(recalculateCharacter({ ...withFeat, level: 19 }))[10]).toBeUndefined();
    });

    it('Bardo con Perfect Encore: il 10° rango non cresce a ogni ricalcolo', () => {
        const top = build('Bard', 20);
        const encore: Character = { ...top, feats: [...(top.feats || []), { featId: 'perfect-encore', level: 20, source: 'class' }] };
        const once = recalculateCharacter(encore);
        const twice = recalculateCharacter(once);
        expect(maxes(once)[10]).toBe(2);
        expect(maxes(twice)[10]).toBe(2);
    });
});
