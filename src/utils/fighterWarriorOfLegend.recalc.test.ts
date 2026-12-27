// Warrior of Legend: la concessione del Diehard cambia DENTRO il ricalcolo (applyWarriorOfLegend), dopo il passo del limite di morte
// (applyGeneralFeatEffects). Con UN solo recalculateCharacter il dyingMax deve gia' riflettere la concessione appena aggiunta o tolta.
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { WARRIOR_OF_LEGEND_GRANT } from './fighterWarriorOfLegend';

const fighterId = classes.find(c => c.name === 'Fighter')!.id;

/** Diehard preso a mano come talento generale al livello dato. */
const manualDiehard = (level: number): CharacterFeat => ({ featId: 'diehard', level, source: 'general', slotType: 'general', choices: [] });

const fighter = (level: number, feats: CharacterFeat[], over: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(),
    classId: fighterId,
    level,
    feats,
    ...over,
} as Character);

const grants = (c: Character) => c.feats.filter(f => f.grantedBy === WARRIOR_OF_LEGEND_GRANT);
const diehards = (c: Character) => c.feats.filter(f => f.featId === 'diehard');

describe('Warrior of Legend: limite di morte nello STESSO ricalcolo in cui la concessione cambia', () => {
    it('Diehard a mano a L3 e Warrior of Legend: a L3 una voce sola (quella a mano), dyingMax 5', () => {
        const l3 = recalculateCharacter(fighter(3, [manualDiehard(3)], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        expect(grants(l3)).toHaveLength(0);
        expect(diehards(l3)).toHaveLength(1);
        expect(l3.generalStats?.dyingMax).toBe(5);
    });

    it('UN solo ricalcolo da L3 a L2: la concessione compare e dyingMax e\' subito 5 (la voce a mano a L3 non ha ancora effetto)', () => {
        const l3 = recalculateCharacter(fighter(3, [manualDiehard(3)], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        const l2 = recalculateCharacter({ ...l3, level: 2 } as Character);
        expect(grants(l2)).toHaveLength(1);
        expect(l2.generalStats?.dyingMax).toBe(5);
        expect(diehards(l2)).toHaveLength(2); // la voce a mano resta (invariante builder)
    });

    it('UN solo ricalcolo di ritorno a L3: la concessione sparisce, una sola voce attiva, dyingMax 5', () => {
        const l3 = recalculateCharacter(fighter(3, [manualDiehard(3)], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        const l2 = recalculateCharacter({ ...l3, level: 2 } as Character);
        const back = recalculateCharacter({ ...l2, level: 3 } as Character);
        expect(grants(back)).toHaveLength(0);
        expect(diehards(back)).toHaveLength(1);
        expect(back.generalStats?.dyingMax).toBe(5);
    });

    it('UN solo ricalcolo toglie Warrior of Legend: la concessione sparisce e dyingMax torna subito 4', () => {
        const withWol = recalculateCharacter(fighter(2, [], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        expect(grants(withWol)).toHaveLength(1);
        expect(withWol.generalStats?.dyingMax).toBe(5);
        const without = recalculateCharacter({ ...withWol, fighterWarriorOfLegend: undefined } as Character);
        expect(grants(without)).toHaveLength(0);
        expect(without.generalStats?.dyingMax).toBe(4);
    });

    it('UN solo ricalcolo parte da zero con Warrior of Legend: la concessione compare e dyingMax e\' subito 5', () => {
        const fresh = recalculateCharacter(fighter(2, [], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        expect(grants(fresh)).toHaveLength(1);
        expect(fresh.generalStats?.dyingMax).toBe(5);
    });

    it('un ricalcolo che non cambia la concessione non altera i talenti (stabile: secondo passaggio uguale)', () => {
        const first = recalculateCharacter(fighter(2, [], { fighterWarriorOfLegend: 'slashing' } as Partial<Character>));
        const second = recalculateCharacter(first);
        expect(second.feats).toEqual(first.feats);
        expect(second.generalStats).toEqual(first.generalStats);
    });
});
