import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getCraftingFormulaItems } from './alchemicalCraftingFormulas';
import { confirmFormulaBookChoice, getFormulaBookPage } from './craftingFormulaBook';

describe('Libro delle formule', () => {
    it.each([['graft', 3], ['tattoo', 2], ['magical', 2]] as const)('raggiunge e conferma quattro formule comuni %s', (trait, level) => {
        const catalog = getCraftingFormulaItems();
        const options = catalog.slice(50).filter(item => item.rarity === 'common' && item.level <= level
            && item.traits.includes(trait) && (trait !== 'tattoo' || item.traits.includes('magical')));
        expect(options.length).toBeGreaterThanOrEqual(4);
        const before = createEmptyCharacter();
        let current = before;
        for (const item of options.slice(0, 4)) {
            const page = getFormulaBookPage(current, item.name);
            expect(page.items.map(row => row.id)).toContain(item.id);
            current = confirmFormulaBookChoice(current, item.id);
            expect(getFormulaBookPage(current, item.name).items.some(row => row.id === item.id)).toBe(false);
            expect(confirmFormulaBookChoice(current, item.id)).toBe(current);
        }
        expect(before.formulas ?? []).toEqual([]);
        expect(current.formulas).toEqual(options.slice(0, 4).map(row => row.id));
    });

    it('pagina tutto il catalogo, esclude gli ID posseduti e respinge quelli ignoti', () => {
        const catalog = getCraftingFormulaItems().slice(0, 103);
        const c = { ...createEmptyCharacter(), formulas: [catalog[51].id] };
        const pages = [1, 2, 3].map(p => getFormulaBookPage(c, '', p, catalog));
        expect(pages.map(p => p.items.length)).toEqual([50, 50, 2]);
        expect(pages.flatMap(p => p.items)).toEqual(catalog.filter(i => !c.formulas.includes(i.id)));
        expect(getFormulaBookPage(c, '', 4, catalog).page).toBe(3);
        expect(confirmFormulaBookChoice(c, 'missing', catalog)).toBe(c);
    });

    it('ricerca in entrambe le lingue anche senza accenti e gestisce zero risultati', () => {
        const c = createEmptyCharacter();
        const catalog = getCraftingFormulaItems().slice(0, 2);
        catalog[1] = { ...catalog[1], nameIt: 'Città di prova' };
        expect(getFormulaBookPage(c, ' CITTA ', 2, catalog).items).toEqual([catalog[1]]);
        expect(getFormulaBookPage(c, 'xxx-no-match', 1, catalog).items).toEqual([]);
    });
});
