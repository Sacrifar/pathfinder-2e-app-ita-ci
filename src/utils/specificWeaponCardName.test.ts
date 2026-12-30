import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes } from '../data';
import { getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';
import { getStrikeRows } from './printStrikes';
import { getRecomposedItemName } from './inventoryData';

/* QA E1-8 (bassa): le rune di serie di un'arma specifica fanno parte del suo nome («Tagliaincantesimi», non «+2 Colpitore
 * (Superiore) Tagliaincantesimi»), come in attivazioni, inventario, armature e scudi (baseRunes.test.ts). La carta del Colpo
 * scrive solo le rune oltre quelle di serie. */

const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const sheet = (name: string, extra: object = {}): Character => {
    const w = weapon(name);
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 16,
        equipment: [{ id: w.id, instanceId: 'w', name: w.name, bulk: 1, invested: false, worn: false, wielded: { hands: 1 }, ...extra } as unknown as EquippedItem],
    } as Character);
};
const cardName = (c: Character, language: 'it' | 'en') => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => (i as { instanceId?: string }).instanceId === 'w')!;
    return getStrikeLine(c, item, { language, t: k => k }).displayName;
};

describe('carta del Colpo di un’arma specifica', () => {
    it.each(['Spellcutter', 'Callooh Callay', 'Aerekostes', 'Blood Red Bludgeon'])('%s senza rune in più: solo il suo nome, come nel nome ricomposto', name => {
        const c = sheet(name);
        // le rune di serie ci sono davvero (attacco e dadi le usano)
        expect(c.equipment[0].runes).toBeDefined();
        expect(cardName(c, 'it')).toBe(weapon(name).nameIt ?? name);
        expect(cardName(c, 'en')).toBe(name);
        expect(cardName(c, 'it')).toBe(getRecomposedItemName(c.equipment[0], 'it'));
        expect(getStrikeRows(c, { language: 'it' }).map(r => r.name)).toContain(weapon(name).nameIt ?? name);
    });

    it('una runa di proprietà aggiunta si legge, quelle di serie no', () => {
        const base = sheet('Spellcutter');
        const c = sheet('Spellcutter', { baseRunesApplied: true, runes: { ...base.equipment[0].runes, propertyRunes: ['flaming'] } });
        const name = cardName(c, 'en');
        expect(name).toBe('Flaming Spellcutter');
        expect(cardName(c, 'it')).toBe(getRecomposedItemName(c.equipment[0], 'it'));
    });

    it('una potenza oltre quella di serie si legge', () => {
        const base = sheet('Spellcutter');
        const c = sheet('Spellcutter', { baseRunesApplied: true, runes: { ...base.equipment[0].runes, potencyRune: 3 } });
        expect(cardName(c, 'en')).toBe('+3 Spellcutter');
    });

    it('il nome scelto a mano resta; un’arma comune scrive tutte le sue rune', () => {
        expect(cardName(sheet('Spellcutter', { customization: { customName: 'Zanna' } }), 'it')).toBe('Zanna');
        expect(cardName(sheet('Longsword', { runes: { potencyRune: 2, strikingRune: 'greaterStriking' } }), 'en')).toBe('+2 Greater Striking Longsword');
    });
});
