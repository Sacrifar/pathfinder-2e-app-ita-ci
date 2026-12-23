/**
 * Un nome italiano salvato in una scheda (progetto di artigianato, arma del Potenziamento Offensivo) si ritrova anche dopo che il catalogo
 * l'ha cambiato (lotti 1-3b dei nomi ufficiali).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getGear, getWeapons } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { FORMER_ITALIAN_ITEM_NAMES, findItemBySavedName } from './formerItalianItemNames';

beforeAll(async () => { await loadContentTranslations(); });

const catalog = () => [...getGear(), ...getWeapons()];

describe('nomi italiani di prima degli oggetti', () => {
    it('ogni nome di prima non è più il nome di nessuno e porta al suo oggetto', () => {
        const items = catalog();
        const current = new Set(items.map(i => i.nameIt));
        for (const [former, english] of FORMER_ITALIAN_ITEM_NAMES) {
            expect(current.has(former), `«${former}» è ancora un nome del catalogo`).toBe(false);
            expect(findItemBySavedName(items, former)?.name, former).toBe(english);
        }
    });

    it.each([
        ['Bacchetta Arborea (Rango 2)', 'Arboreal Wand (Rank 2)'],
        ['Pergamena di Incantesimo di 3° rango', 'Scroll of 3rd-rank Spell'],
        ['Fioretto', 'Rapier'],
        ['Acqua Empia', 'Unholy Water'],
    ])('«%s» è %s', (former, english) => {
        const item = findItemBySavedName(catalog(), former);
        expect(item?.name).toBe(english);
        expect(item?.nameIt).not.toBe(former);
    });

    it('il nome di oggi e quello inglese valgono come prima, uno sconosciuto non trova niente', () => {
        const items = catalog();
        expect(findItemBySavedName(items, 'Bacchetta Arborea (Grado 2)')?.name).toBe('Arboreal Wand (Rank 2)');
        expect(findItemBySavedName(items, 'Arboreal Wand (Rank 2)')?.name).toBe('Arboreal Wand (Rank 2)');
        expect(findItemBySavedName(items, 'Orango (Rango 2)')).toBeUndefined();
        expect(findItemBySavedName(items, '')).toBeUndefined();
    });
});
