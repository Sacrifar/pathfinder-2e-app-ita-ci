import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import {
    applyBardStudiousCapacity, hasInspirationalFocus, hasEnigmasKnowledge, STUDIOUS_CAPACITY_RESOURCE_ID,
} from './bardFeatEffects';

const make = (featId: string, level = 20, featLevel = 12): Character => ({
    classId: getClassIdByName('Bard'),
    level,
    feats: [{ featId, level: featLevel }],
    customResources: [],
} as unknown as Character);

describe('bardFeatEffects', () => {
    it('Inspirational Focus / Enigma\'s Knowledge riconosciuti per slug e per _id', () => {
        expect(hasInspirationalFocus(make('inspirational-focus'))).toBe(true);
        expect(hasInspirationalFocus(make('UIRcjHxuSedoDOj4'))).toBe(true);
        expect(hasEnigmasKnowledge(make('8cbSVw8RnVzy5USe'))).toBe(true);
        expect(hasInspirationalFocus(make('altro'))).toBe(false);
    });

    it('Studious Capacity aggiunge la risorsa giornaliera una sola volta e preserva l\'uso', () => {
        const c = applyBardStudiousCapacity(make('studious-capacity', 16, 16));
        const r = c.customResources.find(x => x.id === STUDIOUS_CAPACITY_RESOURCE_ID);
        expect(r).toMatchObject({ max: 1, current: 1, frequency: 'daily' });
        const used = { ...c, customResources: c.customResources.map(x => ({ ...x, current: 0 })) };
        const again = applyBardStudiousCapacity(used);
        expect(again).toBe(used);
        expect(again.customResources).toHaveLength(1);
    });

    it('Studious Capacity: la risorsa sparisce se il talento e\' sopra il livello o assente', () => {
        const withRes = applyBardStudiousCapacity(make('studious-capacity', 16, 16));
        const lowered = { ...withRes, level: 10 } as Character;
        expect(applyBardStudiousCapacity(lowered).customResources).toHaveLength(0);
    });
});
