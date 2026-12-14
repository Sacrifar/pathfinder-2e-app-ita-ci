import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { getSpellById } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getInnateSpellList } from './spellListData';
import { getHeightenedSpellData } from './spellHeightening';

// Dragon Prince: «only the dragon breath … that matches the energy type of your Dragon Spit feat»
const character = (cantrip?: string): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 12,
    feats: [
        { featId: 'dragon-spit', level: 1, source: 'ancestry', slotType: 'ancestry', ...(cantrip ? { choices: [cantrip] } : {}) },
        { featId: 'dragon-prince', level: 9, source: 'ancestry', slotType: 'ancestry' },
    ],
} as Character);
const breath = (c: Character) => getInnateSpellList(c, id => getSpellById(id)).find(row => row.spell.name === 'Dragon Breath')!;

describe('Dragon Prince: il soffio ha l\'energia di Dragon Spit', () => {
    it.each([['acid-splash', 'acid'], ['electric-arc', 'electricity'], ['ignition', 'fire'], ['ray-of-frost', 'cold']])(
        '%s: danni %s, anche potenziati', (cantrip, type) => {
            const row = breath(character(cantrip));
            expect(row.spell.damage).toBe(`5d6 ${type}`);
            const heightened = getHeightenedSpellData(row.spell, row.heightenedRank!);
            expect(JSON.stringify(heightened.damage)).toContain(type);
            expect(JSON.stringify(heightened.damage)).not.toContain('untyped');
        });

    it('senza la scelta di Dragon Spit il tipo resta non detto, e l\'incantesimo dei dati non cambia', () => {
        expect(breath(character()).spell.damage).toBe('5d6 untyped');
        const row = breath(character('ignition'));
        expect(getSpellById(row.spellId)!.damage).toBe('5d6 untyped');
    });

    // Il trucchetto di prima del Remaster non è più nei dati: la casella lo segna non valido, e il soffio non ne prende l'energia
    it('un «Produce Flame» salvato non vale: il tipo resta non detto', () => {
        expect(breath(character('produce-flame')).spell.damage).toBe('5d6 untyped');
    });

    // La forma non si sceglie: il Dragon Breath rifatto è sempre un cono di 9 m (Player Core 2). Se i dati ne aggiungono un'altra, rivedere.
    it('lista nota: il soffio dei dati ha solo il cono di 30 piedi', () => {
        expect(getSpellById(breath(character('ignition')).spellId)!.area).toBe('30-foot cone');
    });
});
