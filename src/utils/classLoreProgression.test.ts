/**
 * Esoteric Lore (Taumaturgo, Dark Archive) e Undead Lore (Necromante): «At 3rd level, you become an expert [...]; at 7th level [...] a master
 * [...]; and at 15th level [...] legendary». Vale per la prima classe e per la seconda della Doppia Classe («the highest proficiency»).
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';

const classId = (name: string) => classes.find(c => c.name === name)!.id;

const make = (level: number, first: string, second?: string, dualClass = !!second): Character => recalculateCharacter({
    ...createEmptyCharacter(),
    variantRules: { ...createEmptyCharacter().variantRules, dualClass },
    classId: classId(first), level, feats: [],
    ...(second ? { secondaryClassId: classId(second) } : {}),
} as Character);

const lore = (c: Character, name: string) => {
    const found = c.skills.filter(s => s.name === name);
    return found.map(s => `${s.proficiency} ${s.ability}`);
};

// livello → grado, scritto a mano dal manuale
const TABLE: Array<[number, string]> = [
    [1, 'trained'], [2, 'trained'], [3, 'expert'], [6, 'expert'], [7, 'master'], [14, 'master'], [15, 'legendary'], [20, 'legendary'],
];

describe.each([
    ['Thaumaturge', 'Esoteric Lore', 'cha'],
    ['Necromancer', 'Undead Lore', 'int'],
])('%s: %s sale col livello', (cls, name, ability) => {
    it.each(TABLE)('prima classe, livello %i → %s', (level, rank) => {
        expect(lore(make(level, cls), name)).toEqual([`${rank} ${ability}`]);
    });

    it.each(TABLE)('seconda classe (Doppia Classe), livello %i → %s', (level, rank) => {
        expect(lore(make(level, 'Fighter', cls), name)).toEqual([`${rank} ${ability}`]);
    });

    it('con la variante spenta la seconda classe non dà la Conoscenza, e scendendo di livello il grado scende', () => {
        expect(lore(make(15, 'Fighter', cls, false), name)).toEqual([]);
        const high = make(15, 'Fighter', cls);
        expect(lore(recalculateCharacter({ ...high, level: 2 }), name)).toEqual([`trained ${ability}`]);
    });
});
