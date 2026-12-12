import { describe, it, expect } from 'vitest';
import { getMysteryById, getMysteryRevelationSpells, getMysterySkills } from './oracleMystery';
import { getMutagenInfo } from './alchemistMutagens';
import { getDragonDiscipleResistanceType } from './dragonDisciple';
import { createEmptyCharacter } from '../types';
const createTestCharacter = (o: object) => ({ ...createEmptyCharacter(), ...o });

describe('residui QA', () => {
    it('getMysteryById accetta chiave e id con prefisso mystery_', () => {
        expect(getMysteryById('flames')?.id).toBe('mystery_flames');
        expect(getMysteryById('mystery_flames')?.id).toBe('mystery_flames');
        expect(getMysteryRevelationSpells('mystery_flames').length).toBe(3);
        expect(getMysterySkills('mystery_flames')).toEqual(['acrobatics']);
    });

    it('drawbackValue dei mutageni è positivo (la UI antepone il segno)', () => {
        const info = getMutagenInfo(createTestCharacter({ level: 5 }) as never);
        expect(info.drawbackValue).toBe(2);
    });

    it('senza Dragon Disciple non c\'è tipo di resistenza', () => {
        expect(getDragonDiscipleResistanceType(createTestCharacter({ level: 5 }) as never)).toBeUndefined();
    });
});
