/**
 * Un nome italiano salvato in una scheda (progetto di artigianato, arma del Potenziamento Offensivo) si ritrova anche dopo che il catalogo
 * l'ha cambiato (lotti 1-5 dei nomi ufficiali).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getArmor, getGear, getShields, getWeapons } from '../data';
import { loadContentTranslations } from '../data/i18n';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import type { EquippedItem } from '../types/character';
import { FORMER_ITALIAN_ITEM_NAMES, findItemBySavedName } from './formerItalianItemNames';
import { getRecomposedItemName } from './inventoryData';

beforeAll(async () => { await loadContentTranslations(); });

const catalog = () => [...getGear(), ...getWeapons(), ...getArmor(), ...getShields()];

/** Nomi di prima che oggi sono di un altro oggetto: nelle schede salvate valgono per l'oggetto di allora. */
const REUSED_NAMES: Readonly<Record<string, { then: string; today: string }>> = {
    Falcione: { then: 'Falchion', today: 'Glaive' },
    'Scudo Magnetico': { then: 'Magnetic Shield', today: 'Lodestone Shield' },
    Mazzafrusto: { then: 'Morningstar', today: 'Flail' },
    Manganello: { then: 'Nightstick', today: 'Sap' },
    Sfollagente: { then: 'Sap', today: 'Nightstick' },
};

describe('nomi italiani di prima degli oggetti', () => {
    it('ogni nome di prima porta al suo oggetto e non è più il nome di nessuno, salvo quelli passati a un altro oggetto', () => {
        const items = catalog();
        const byName = new Map(items.map(i => [i.name, i.nameIt]));
        const current = new Map(items.map(i => [i.nameIt, i.name]));
        let checked = 0;
        for (const [former, english] of FORMER_ITALIAN_ITEM_NAMES) {
            const found = findItemBySavedName(items, former)?.name;
            // un nome senza grado («Elisir di Vita») vale per le varianti: da solo non è mai stato il nome di un oggetto
            if (english.some(name => byName.has(name))) {
                expect(english, former).toContain(found);
                checked += 1;
            }
            const owner = current.get(former);
            if (owner !== undefined) expect(REUSED_NAMES[former], `«${former}» è ancora il nome di ${owner}`).toEqual({ then: english[0], today: owner });
        }
        expect(checked).toBeGreaterThan(300);
    });

    it.each(Object.entries(REUSED_NAMES))('«%s» in una scheda di prima è l\'oggetto di allora, non quello che si chiama così oggi', (former, { then, today }) => {
        const items = catalog();
        expect(items.find(i => i.name === today)?.nameIt).toBe(former);
        expect(findItemBySavedName(items, former)?.name).toBe(then);
        // chi cerca solo tra alcuni oggetti (le armi impugnate) non riceve l'omonimo di oggi
        expect(findItemBySavedName(items.filter(i => i.name === today), former)).toBeUndefined();
    });

    it.each([
        ['Bacchetta Arborea (Rango 2)', 'Arboreal Wand (Rank 2)'],
        ['Pergamena di Incantesimo di 3° rango', 'Scroll of 3rd-rank Spell'],
        ['Fioretto', 'Rapier'],
        ['Acqua Empia', 'Unholy Water'],
        ['Stocco', 'Rapier'],
        ['Spada Lunga', 'Longsword'],
        ['Colpo Potente (Superiore)', 'Striking (Greater)'],
        ['Runa di Rinforzo (Moderata)', 'Reinforcing Rune (Moderate)'],
        ['Elisir di Vita (Minore)', 'Elixir of Life (Minor)'],
        ['Fiala di Acido (Superiore)', 'Acid Flask (Greater)'],
        ["Pietra dell'Eone (Mezzaluna)", 'Aeon Stone (Crescent)'],
        ['Manette (Scadenti)', 'Manacles (Poor)'],
        ['Libro di Formule (Vuoto)', 'Formula Book (Blank)'],
    ])('«%s» è %s', (former, english) => {
        const item = findItemBySavedName(catalog(), former);
        expect(item?.name).toBe(english);
        expect(item?.nameIt).not.toBe(former);
    });

    it('un nome che era di due oggetti trova quello che c\'è nell\'elenco', () => {
        expect(FORMER_ITALIAN_ITEM_NAMES.get('Flagello')).toEqual(expect.arrayContaining(['Bane', 'Flail']));
        const items = catalog();
        expect(findItemBySavedName(items.filter(i => i.name !== 'Bane'), 'Flagello')?.name).toBe('Flail');
        expect(findItemBySavedName(items.filter(i => i.name !== 'Flail'), 'Flagello')?.name).toBe('Bane');
    });

    it('un nome salvato con l\'apostrofo curvo si ritrova: la runa si chiamava «Resistenza all’Energia» nella finestra dell\'armatura', () => {
        const items = catalog();
        expect(findItemBySavedName(items, 'Resistenza all’Energia')?.name).toBe('Energy-Resistant');
        expect(findItemBySavedName(items, 'Resistenza all’Energia (Superiore)')?.name).toBe('Energy-Resistant (Greater)');
        expect(findItemBySavedName(items, 'Spada d’Arme')?.name).toBe('Longsword');
        // il nome composto si rifà dalle rune salvate
        const chain = getArmor().find(a => a.name === 'Chain Mail')!;
        const worn = { id: chain.id, name: 'Cotta di Maglia +1 (Resistenza all’Energia)', bulk: 2, runes: { potencyRune: 1, propertyRunes: ['energyResistant'] } } as unknown as EquippedItem;
        expect(getRecomposedItemName(worn, 'it')).toBe("Cotta di Maglia Resistenza all'Energia +1");
    });

    it('nei nomi italiani di rune e materiali non c\'è l\'apostrofo curvo, e nessun refuso noto', () => {
        const runes = [...Object.values(PROPERTY_RUNES), ...Object.values(ARMOR_PROPERTY_RUNES)];
        expect(runes.map(r => r.nameIt!).filter(name => name.includes('’'))).toEqual([]);
        expect(PROPERTY_RUNES.ominous.nameIt).toBe('Ominous');
        expect(runes.filter(r => /affectan/.test(r.descriptionIt ?? '')).map(r => r.id)).toEqual([]);
    });

    it('il nome di oggi e quello inglese valgono come prima, uno sconosciuto non trova niente', () => {
        const items = catalog();
        expect(findItemBySavedName(items, 'Bacchetta Arborea (Grado 2)')?.name).toBe('Arboreal Wand (Rank 2)');
        expect(findItemBySavedName(items, 'Arboreal Wand (Rank 2)')?.name).toBe('Arboreal Wand (Rank 2)');
        expect(findItemBySavedName(items, "Spada d'Arme")?.name).toBe('Longsword');
        expect(findItemBySavedName(items, 'Elisir della Vita (Minore)')?.name).toBe('Elixir of Life (Minor)');
        expect(findItemBySavedName(items, 'Orango (Rango 2)')).toBeUndefined();
        expect(findItemBySavedName(items, '')).toBeUndefined();
    });
});
