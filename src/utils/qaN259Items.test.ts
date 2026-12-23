import { afterEach, describe, expect, it, vi } from 'vitest';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import type { EquippedItem } from '../types';
import { getInventoryItemName } from './inventoryData';
import { getItemLevel } from './sellItems';

/* QA n259, fuori lista 1, 3 e «da decidere» 1: livello del dettaglio, «Grande» nel nome, grado di un salvataggio senza grado. */

const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const armor = () => getArmor().find(a => a.name === 'Breastplate')!;
const shield = () => getShields().find(s => s.name === 'Steel Shield')!;
const entry = (id: string, extra: object = {}) => ({ id, name: 'x', bulk: 1, ...extra }) as unknown as EquippedItem;
const swordEntry = (extra: object = {}) => entry(sword().id, extra);

describe('QA n259: «Grande» nel nome dell\'arma', () => {
    it('italiano: dopo il nome base e prima del potenziamento', () => {
        const large = swordEntry({ runes: { potencyRune: 2, strikingRune: 'striking' }, customization: { isLarge: true } });
        expect(getInventoryItemName(large, 'it')).toBe(`${sword().nameIt} Grande +2 (Colpo Potente)`);
    });

    it('inglese: «Large» davanti al nome base, nell\'ordine di sempre', () => {
        const large = swordEntry({ runes: { potencyRune: 2, strikingRune: 'striking' }, customization: { isLarge: true } });
        expect(getInventoryItemName(large, 'en')).toBe('+2 Striking Large Longsword');
    });

    it('senza rune, col materiale, e mai sul nome scelto dal giocatore', () => {
        expect(getInventoryItemName(swordEntry({ customization: { isLarge: true } }), 'it')).toBe(`${sword().nameIt} Grande`);
        expect(getInventoryItemName(swordEntry({ customization: { isLarge: true } }), 'en')).toBe('Large Longsword');
        expect(getInventoryItemName(swordEntry({ customization: { isLarge: true, material: 'coldIron', materialGrade: 'low' } }), 'it'))
            .toBe(`${sword().nameIt} Grande (Ferro Freddo di grado basso)`);
        expect(getInventoryItemName(swordEntry({ customization: { isLarge: true, customName: 'Zanna' } }), 'it')).toBe('Zanna');
    });
});

describe('QA n259: un materiale salvato senza grado ha il nome del grado a cui è valutato', () => {
    it('arma, armatura e scudo di ferro freddo: «di grado basso»', () => {
        const old = { customization: { material: 'coldIron' } };
        expect(getInventoryItemName(swordEntry(old), 'it')).toBe(`${sword().nameIt} (Ferro Freddo di grado basso)`);
        expect(getInventoryItemName(swordEntry(old), 'en')).toBe('Cold Iron (Low Grade) Longsword');
        expect(getInventoryItemName(entry(armor().id, old), 'it')).toBe(`${armor().nameIt} (Ferro Freddo di grado basso)`);
        expect(getInventoryItemName(entry(shield().id, old), 'it')).toBe(`${shield().nameIt} (Ferro Freddo di grado basso)`);
    });

    it('l\'adamantio non ha un grado basso: il più basso è lo standard, senza suffisso', () => {
        expect(getInventoryItemName(swordEntry({ customization: { material: 'adamantine' } }), 'en')).toBe('Adamantine Longsword');
    });
});

describe('QA n259: livello dell\'oggetto = il più alto tra base, grado del materiale e rune (GM Core)', () => {
    afterEach(() => { vi.unstubAllGlobals(); });

    it('arma: materiale e rune', () => {
        expect(getItemLevel(swordEntry())).toBe(0);
        expect(getItemLevel(swordEntry({ customization: { material: 'coldIron', materialGrade: 'low' } }))).toBe(2);
        expect(getItemLevel(swordEntry({ customization: { material: 'coldIron' } }))).toBe(2);
        expect(getItemLevel(swordEntry({ customization: { material: 'coldIron', materialGrade: 'high' } }))).toBe(16);
        expect(getItemLevel(swordEntry({ runes: { potencyRune: 1, strikingRune: 'striking' }, customization: { material: 'coldIron', materialGrade: 'low' } }))).toBe(4);
        expect(getItemLevel(swordEntry({ runes: { potencyRune: 2, strikingRune: 'striking' } }))).toBe(10);
        // GM Core: «a +1 striking mace (a 4th-level item) with a frost rune (an 8th-level rune) would be an 8th-level item»
        expect(getItemLevel(swordEntry({ runes: { potencyRune: 1, strikingRune: 'striking', propertyRunes: ['frost'] } }))).toBe(8);
    });

    it('armatura e scudo', () => {
        expect(getItemLevel(entry(armor().id, { customization: { material: 'coldIron', materialGrade: 'low' } }))).toBe(5);
        expect(getItemLevel(entry(armor().id, { runes: { potencyRune: 1, resilientRune: 1 } }))).toBe(8);
        expect(getItemLevel(entry(shield().id, { customization: { material: 'coldIron', materialGrade: 'low' } }))).toBe(2);
        expect(getItemLevel(entry(shield().id, { runes: { reinforcingRune: 3 } }))).toBe(10);
    });

    it('le rune incorporate di un oggetto specifico non contano due volte; il livello scritto dal giocatore vince', () => {
        const specific = getWeapons().find(w => w.name === 'Aerekostes')!;
        expect(getItemLevel(entry(specific.id))).toBe(specific.level);
        expect(getItemLevel(swordEntry({ runes: { potencyRune: 1 }, customization: { itemLevel: 7 } }))).toBe(7);
    });

    it('un oggetto che non è arma, armatura o scudo non ha un livello calcolato', () => {
        expect(getItemLevel(entry('nessuno'))).toBeUndefined();
    });
});
