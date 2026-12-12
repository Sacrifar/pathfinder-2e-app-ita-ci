import { describe, expect, it } from 'vitest';
import type { Character } from '../types';
import { getDragonDiscipleType } from './dragonDisciple';
import { recalculateCharacter } from './characterRecalculator';
import { migrateCharacter } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';

const base = (extra: Partial<Character> = {}): Character => ({
  id: 'dd', name: 'dd', ancestryId: '', backgroundId: '', classId: getClassIdByName('Fighter'), level: 20,
  abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
  abilityBoosts: { ancestry: [], background: [], class: 'dex', free: [], levelUp: {} },
  hitPoints: { current: 60, max: 60, temporary: 0 }, heroPoints: 1, skills: [], saves: { fortitude: 'trained', reflex: 'trained', will: 'trained' }, perception: 'trained',
  armorClass: { base: 10, proficiency: 'trained', itemBonus: 0 }, speed: { land: 25 }, weaponProficiencies: [], armorProficiencies: [],
  feats: [{ featId: 'dragon-disciple-dedication', level: 2, source: 'archetype', slotType: 'archetype', choices: ['dragonType:red'], choiceMap: { dragonType: 'red' } }],
  skillIncreases: {}, intBonusSkills: {}, equipment: [], equippedArmor: '', equippedShield: '', currency: { cp: 0, sp: 0, gp: 0, pp: 0 }, conditions: [], buffs: [],
  activeConditionalDamage: [], activeCompositions: [], resistances: [], immunities: [], customResources: [], pets: [], kineticistJunctions: {},
  // Dedizione a mano in slot 'archetype' = serve Archetipo Gratuito acceso (altrimenti il talento e' inattivo)
  variantRules: { freeArchetype: true },
  createdAt: '', updatedAt: '', ...extra,
} as unknown as Character);

describe('getDragonDiscipleType', () => {
  it('reads the stored dragon type', () => expect(getDragonDiscipleType(base())).toBe('red'));
  it('survives recalculation', () => expect(getDragonDiscipleType(recalculateCharacter(base()))).toBe('red'));
  it('survives migrateCharacter + recalculation', () => expect(getDragonDiscipleType(recalculateCharacter(migrateCharacter(base())))).toBe('red'));
  it('finds the pick when a duplicate dedication entry (raw id) has no choices', () => {
    const c = base();
    c.feats = [{ featId: 'oo34CloLefFRi72w', level: 2, source: 'archetype', slotType: 'archetype' } as never, ...c.feats];
    expect(getDragonDiscipleType(c)).toBe('red');
    expect(getDragonDiscipleType(recalculateCharacter(migrateCharacter(c)))).toBe('red');
  });
});
