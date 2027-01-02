import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { getFeaturePlanChoices } from './featurePlanChoices';
import type { PlanChoiceLabels } from './planChoiceTypes';

const labels: PlanChoiceLabels = {
    language: 'en',
    t: key => key,
    getName: entity => entity.name,
};

describe('Witch Hex Spells: slug con apostrofo', () => {
    it("risolve Patron's Puppet (patrons-puppet) al nome dello spell, non allo slug grezzo", () => {
        const character = { ...createEmptyCharacter(), classId: getClassIdByName('Witch')!, level: 1 };
        const slot = getFeaturePlanChoices(character, labels).find(s => s.id === 'witch-hex')!;
        const option = slot.options.find(o => o.value === 'patrons-puppet')!;
        expect(option.label).toBe("Patron's Puppet");
        expect(slot.options.find(o => o.value === 'phase-familiar')!.label).toBe('Phase Familiar');
    });
});
