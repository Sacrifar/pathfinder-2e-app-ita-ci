import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';

const build = (className: string, level: number): Character => {
    const cls = classes.find(c => c.name === className)!;
    const base = { ...createEmptyCharacter(), classId: cls.id, level } as Character;
    // twice: a second pass must keep the rank (spellcasting is created by the focus step)
    return recalculateCharacter(recalculateCharacter(base));
};

describe('focus-only classes: spell proficiency', () => {
    it.each([['Champion', 1, 'trained'], ['Champion', 9, 'expert'], ['Champion', 17, 'master']])(
        '%s L%i is %s', (c, l, rank) => { expect(build(c as string, l as number).spellcasting?.proficiency).toBe(rank); });
});
