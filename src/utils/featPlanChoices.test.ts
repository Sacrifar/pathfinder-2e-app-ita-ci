import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { en } from '../i18n/en';
import { getFeatPlanChoices } from './featPlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = { language: 'en', t: key => en[key] || key, getName: entity => entity.name };

// Aldori Duelist Dedication taken at level 2 (each skill offered "untrained -> trained" or "trained -> expert", by the rank
// the character had BEFORE the feat). The Fighter is trained in Athletics from level 1; Athletics goes to expert at level 3.
// The choice belongs to the character as he was at the slot's level (2), never to the character as he is now (B598).
const aldori = (level: number): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    skillIncreases: { 3: 'athletics' },
    feats: [{ featId: 'aldori-duelist-dedication', level: 2, source: 'class' as const, slotType: 'archetype' as const }],
} as Character);

const skillOptions = (character: Character) =>
    getFeatPlanChoices(character, labels).find(s => s.options.some(o => /slug/.test(o.value)))?.options.map(o => o.label) ?? [];

describe('Rank-gated sub-choices are judged on the build at the slot level, not the current level (B598)', () => {
    it('level 10, feat taken at level 2: Athletics (trained at 2, expert only from 3) is still offered', () => {
        expect(skillOptions(aldori(10))).toEqual(['Acrobatics', 'Athletics']);
    });

    it('level 2 and level 10 offer the same options, so lowering and raising the level changes nothing', () => {
        expect(skillOptions(aldori(2))).toEqual(skillOptions(aldori(10)));
    });

    it('below the slot (level 1) the feat stays in the plan and the choice still resolves', () => {
        const character = aldori(1);
        expect(character.feats).toHaveLength(1);
        expect(() => getFeatPlanChoices(character, labels)).not.toThrow();
        expect(skillOptions(character)).toEqual(skillOptions(aldori(2)));
    });
});
