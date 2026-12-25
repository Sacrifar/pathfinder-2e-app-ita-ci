import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { canToggleAbility, filterAvailableFamiliarAbilities, mergeFamiliarAbilities, countLimitedAbilities } from './leshyFamiliar';
import { getFamiliarAbilities } from '../data/pets';

const druidId = classes.find(c => c.name === 'Druid')!.id;
const feat = (featId: string, level = 1) => ({ featId, level, source: 'class', slotType: 'class' });
const mk = (feats: unknown[], level = 4): Character =>
    ({ ...createEmptyCharacter(), classId: druidId, level, feats }) as unknown as Character;

describe('Famiglio leshy', () => {
    it('plant/fungus richiedono Leshy Familiar, una sola, fuori dal limite', () => {
        const none = mk([]);
        expect(canToggleAbility(none, [], 'fam-plant', 2)).toBe(false);
        const c = mk([feat('leshy-familiar')]);
        expect(canToggleAbility(c, ['fam-speech', 'fam-jet'], 'fam-plant', 2)).toBe(true);
        expect(canToggleAbility(c, ['fam-plant'], 'fam-fungus', 2)).toBe(false);
        expect(canToggleAbility(c, ['fam-speech', 'fam-jet', 'fam-plant'], 'fam-gills', 2)).toBe(false);
        expect(countLimitedAbilities(['fam-speech', 'fam-plant'])).toBe(1);
    });
    it('abilita\' di Leshy Familiar Secrets: richiedono il talento, una sola', () => {
        const c = mk([feat('leshy-familiar'), feat('leshy-familiar-secrets')]);
        expect(canToggleAbility(mk([feat('leshy-familiar')]), [], 'fam-purify-air', 2)).toBe(false);
        expect(canToggleAbility(c, ['fam-speech', 'fam-jet'], 'fam-purify-air', 2)).toBe(true);
        expect(canToggleAbility(c, ['fam-purify-air'], 'fam-verdant-burst', 2)).toBe(false);
        expect(canToggleAbility(c, ['fam-purify-air', 'fam-plant'], 'fam-speech', 2)).toBe(true);
    });
    it('le leshy compaiono solo con il talento; unione con i familiari salvati', () => {
        const all = getFamiliarAbilities();
        expect(filterAvailableFamiliarAbilities(mk([]), all).some(a => a.id === 'fam-plant')).toBe(false);
        expect(filterAvailableFamiliarAbilities(mk([feat('leshy-familiar')]), all).map(a => a.id)).toContain('fam-fungus');
        const merged = mergeFamiliarAbilities(all.filter(a => !a.id.startsWith('fam-p') ), all);
        expect(merged.some(a => a.id === 'fam-plant')).toBe(true);
        expect(new Set(merged.map(a => a.id)).size).toBe(merged.length);
    });
});
