// Lotto 3F-b (T25): le basi dei nomi delle rune di proprietà sono quelle del catalogo (decisione dell'utente: vince il catalogo)
import { describe, expect, it } from 'vitest';
import { getArmor, getWeapons } from './pf2e-loader';
import { getRecomposedItemName } from '../utils/inventoryData';
import type { EquippedItem } from '../types';

const entry = (id: string, name: string, runes: object): EquippedItem =>
    ({ id, instanceId: name, name, bulk: 1, invested: false, worn: false, runes }) as unknown as EquippedItem;

describe('nomi delle rune di proprietà come nel catalogo', () => {
    const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
    const chain = () => getArmor().find(a => a.name === 'Chain Mail')!;

    // Schede salvate prima: la voce tiene il nome composto di allora; le rune sono salvate per id e il nome si ricompone
    it('il nome composto salvato con le basi di prima si mostra col nome nuovo; l’inglese non cambia', () => {
        const old = entry(sword().id, `+1 Fiammante Gelo (Superiore) ${sword().nameIt}`, { potencyRune: 1, propertyRunes: ['flaming', 'frostGreater'] });
        expect(getRecomposedItemName(old, 'it')).toBe(`${sword().nameIt} +1 (Infuocata, Gelida Superiore)`);
        expect(getRecomposedItemName(old, 'en')).toBe('+1 Flaming Greater Frost Longsword');
    });

    it('armatura', () => {
        const old = entry(chain().id, `+1 Scivolosa ${chain().nameIt}`, { potencyRune: 1, propertyRunes: ['slick'] });
        expect(getRecomposedItemName(old, 'it')).toBe(`${chain().nameIt} +1 (Scivolosità)`);
    });
});
