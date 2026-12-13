import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { activateWildShape, canActivateWildShape, isWildShaped } from './druidWildShape';

const druidId = classes.find(c => c.name === 'Druid')!.id;
const druid = (extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: druidId, level: 3, classSpecializationId: 'order_leaf',
    feats: [{ featId: 'untamed-form', level: 1, source: 'class', slotType: 'class' }], ...extra,
}) as unknown as Character;

describe('Forma Selvaggia del Druido e forme di battaglia (un solo polimorfismo)', () => {
    it('senza forma di battaglia attiva Forma Selvaggia si attiva', () => {
        const c = druid();
        expect(canActivateWildShape(c)).toBe(true);
        const on = { ...c, ...activateWildShape(c, 'animal-form') } as Character;
        expect(isWildShaped(on)).toBe(true);
    });

    it('con una forma di battaglia attiva Forma Selvaggia non si attiva e il personaggio resta invariato', () => {
        const c = druid({ battleForm: { formId: 'gQnDKDeBTtjwOWAk', rank: 2, source: 'spell' } });
        expect(canActivateWildShape(c)).toBe(false);
        const patch = activateWildShape(c, 'animal-form');
        expect(patch).toEqual({});
        const after = { ...c, ...patch } as Character;
        expect(after).toEqual(c);
        expect(isWildShaped(after)).toBe(false);
    });
});
