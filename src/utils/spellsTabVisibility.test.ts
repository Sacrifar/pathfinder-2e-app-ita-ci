/**
 * DIF-1 (QA ondata 3, giro 2, gruppo H): un non incantatore con un bastone, una bacchetta o una pergamena deve avere la linguetta
 * «Incantesimi» su desktop e sul telefono (le righe degli oggetti stanno nella sottoscheda «Innati»), con o senza Trick Magic Item.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import type { Character } from '../types/character';
import { migrateCharacter } from '../types/character';
import { characterHasAnySpells } from './spellcastingInitializer';
import { hasItemSpellContent, showSpellsTab } from './spellsTabVisibility';

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));

const ITEM_FIXTURES = [
    'Q24-ladro-ingannare-oggetto-magico-L5', // Ladro con Trick Magic Item e il Bastone del Mentalista
    'BP3-ladro-ingannare-oggetti-L5', // Ladro con bacchetta, pergamena e bastone preparato da un altro
    'BP4-guerriero-senza-talento-L5', // Guerriero senza il talento: righe spente col motivo, linguetta presente
];

describe('linguetta Incantesimi con gli oggetti che danno incantesimi (DIF-1)', () => {
    it.each(ITEM_FIXTURES)('%s: linguetta su desktop e su mobile', file => {
        const c = fixture(file);
        expect(characterHasAnySpells(c)).toBe(false); // nessun incantesimo proprio: la linguetta la dà solo l'oggetto
        expect(hasItemSpellContent(c)).toBe(true);
        expect(showSpellsTab(c, 'desktop')).toBe(true);
        expect(showSpellsTab(c, 'mobile')).toBe(true);
    });

    it('senza oggetti la linguetta non compare (nessuna sezione vuota)', () => {
        const c = fixture('BP4-guerriero-senza-talento-L5');
        const bare = { ...c, equipment: [] };
        expect(hasItemSpellContent(bare)).toBe(false);
        expect(showSpellsTab(bare, 'desktop')).toBe(false);
    });

    it('un oggetto concesso e spento (grantedInactive) non conta', () => {
        const c = fixture('Q24-ladro-ingannare-oggetto-magico-L5');
        const off = { ...c, equipment: c.equipment.map(i => ({ ...i, grantedInactive: true })) };
        expect(hasItemSpellContent(off)).toBe(false);
    });
});
