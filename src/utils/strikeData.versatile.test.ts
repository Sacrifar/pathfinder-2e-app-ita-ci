/**
 * Revisione #154 (N3 applicato ovunque): sulla carta del Colpo (e quindi nella stampa, che legge `traitBadges`) il tratto versatile in italiano porta la
 * lettera del danno tradotto («Versatile T» per tagliente), in inglese «Versatile S».
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const sword = (name: string) => getWeapons().find(w => w.name === name)!;
const build = (name: string): Character => {
    const w = sword(name);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3,
        equipment: [{ id: w.id, instanceId: 'w-1', name: w.name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } }],
    } as unknown as Character);
};
const labels = (c: Character, language: 'it' | 'en') => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => !i.isFist && !i.isGranted)!;
    return getStrikeLine(c, item, { language, t: (k: string) => k }).traitBadges.map(b => b.label);
};

describe('tratto versatile sulla carta del Colpo', () => {
    it('Spada Corta (versatile-s): «Versatile T» in italiano, «Versatile S» in inglese', () => {
        const c = build('Shortsword');
        expect(sword('Shortsword').traits).toContain('versatile-s');
        expect(labels(c, 'it')).toContain('Versatile T');
        expect(labels(c, 'it')).not.toContain('Versatile S');
        expect(labels(c, 'en')).toContain('Versatile S');
    });
    it('Spada Lunga (versatile-p): «Versatile P» in entrambe le lingue', () => {
        const c = build('Longsword');
        expect(labels(c, 'it')).toContain('Versatile P');
        expect(labels(c, 'en')).toContain('Versatile P');
    });
});
