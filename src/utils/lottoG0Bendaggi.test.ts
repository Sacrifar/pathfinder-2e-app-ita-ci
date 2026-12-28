import { describe, it, expect } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { FIST_WEAPON_ID, HANDWRAPS_ID, getHandwrapsItem, getHandwrapsRunes } from './fistStrike';

const wraps = (instanceId: string, invested: boolean, potencyRune: number): EquippedItem => ({
    id: HANDWRAPS_ID, instanceId, name: 'Handwraps of Mighty Blows', quantity: 1, bulk: 0.1, worn: true, invested,
    runes: { potencyRune, strikingRune: potencyRune === 2 ? 'striking' : undefined, propertyRunes: [] },
} as unknown as EquippedItem);

const monk = (equipment: EquippedItem[]): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Monk')!, level: 5, equipment,
} as unknown as Character);

const fistRow = (c: Character) => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { id?: string }).id === FIST_WEAPON_ID)!;
    expect(item).toBeDefined();
    return getStrikeLine(c, item, { language: 'en', t: k => k });
};

describe('lotto G0 · B4: due copie dei Bendaggi, conta quella investita', () => {
    it('i vecchi Bendaggi +1 nello zaino non coprono i nuovi +2 striking investiti: il Pugno ha +2', () => {
        const c = monk([wraps('vecchi', false, 1), wraps('nuovi', true, 2)]);
        expect(getHandwrapsItem(c)?.instanceId).toBe('nuovi');
        expect(getHandwrapsRunes(c)?.potencyRune).toBe(2);
        const row = fistRow(c);
        expect(row.weaponRunes?.potencyRune).toBe(2);
        expect(row.weaponRunes?.strikingRune).toBe('striking');
    });
    it('Bloodknuckles +1 insieme a due paia di Bendaggi (vecchi +1 non investiti, nuovi +2 investiti): vale un solo set, quello dei Bendaggi investiti (+2)', () => {
        const knuckles = getWeapons().find(w => w.name === 'Bloodknuckles')!;
        const own = { id: knuckles.id, instanceId: 'nocche', name: 'Bloodknuckles', quantity: 1, wielded: true, runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: [] } } as unknown as EquippedItem;
        const c = monk([own, wraps('vecchi', false, 1), wraps('nuovi', true, 2)]);
        const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'nocche')!;
        expect(getStrikeLine(c, item, { language: 'en', t: k => k }).weaponRunes?.potencyRune).toBe(2);
        // senza i Bendaggi nuovi investiti restano le rune delle nocche
        const c2 = monk([own, wraps('vecchi', false, 1)]);
        const item2 = getEquippedStrikeItems(c2, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'nocche')!;
        expect(getStrikeLine(c2, item2, { language: 'en', t: k => k }).weaponRunes?.potencyRune).toBe(1);
    });
    it('con una sola copia, o nessuna investita, resta la prima (comportamento invariato)', () => {
        expect(getHandwrapsItem(monk([wraps('a', false, 1), wraps('b', false, 2)]))?.instanceId).toBe('a');
        expect(getHandwrapsRunes(monk([wraps('a', false, 1)]))).toBeUndefined();
        expect(getHandwrapsRunes(monk([wraps('a', true, 1)]))?.potencyRune).toBe(1);
    });
});
