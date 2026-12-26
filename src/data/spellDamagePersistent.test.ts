import { describe, it, expect } from 'vitest';
import { getSpells } from './pf2e-loader';
import { getHeightenedSpellData } from '../utils/spellHeightening';
import { localizeSpellDamage, applySpellcastingModifier } from '../utils/spellText';
import { parseSpellstrikeDamage } from '../utils/magusSpellstrikeStrike';

const spell = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`${name} not found`);
    return s;
};

describe('Danni persistenti degli incantesimi (Polvere Antica, E11b D)', () => {
    it('Ancient Dust: danno iniziale (mod. incantesimo) prima, persistente dopo e marcato', () => {
        expect(spell('Ancient Dust').damage).toBe('0 void + 1 persistent void');
        expect(localizeSpellDamage(spell('Ancient Dust').damage, 'it')).toBe('0 vuoto + 1 vuoto persistente');
    });
    it('il potenziamento mantiene ogni incremento sul proprio partial', () => {
        // Heightened (+2): +1d6 al danno iniziale, +1 al persistente (rango 3 = 1 incremento)
        const h = getHeightenedSpellData(spell('Ancient Dust'), 3);
        // "+0" = segnaposto del modificatore da incantatore (applyMod): applySpellcastingModifier lo sostituisce (E15 M-2)
        expect(h.damage).toBe('1d6+0 void + 2 persistent void');
        expect(applySpellcastingModifier(h.damage, 0)).toBe('1d6 void + 2 persistent void');
    });
    it('altri incantesimi con danno persistente non lo mostrano piu\' come danno normale', () => {
        expect(spell('Heat Metal').damage).toBe('4d6 fire + 2d4 persistent fire');
        expect(spell('Gouging Claw').damage).toBe('2d6 untyped + 2 persistent bleed');
    });
    it('il Magus ignora il persistente nel Colpo Incantato', () => {
        expect(parseSpellstrikeDamage(spell('Heat Metal').damage)).toEqual([{ formula: '4d6', damageType: 'fire' }]);
    });
});

describe('Danno iniziale 0 = modificatore da incantatore (applyMod, E13 D)', () => {
    it('Ancient Dust mostra il modificatore al posto di 0, anche in italiano, e lascia il persistente', () => {
        const dmg = spell('Ancient Dust').damage;
        expect(applySpellcastingModifier(dmg, 4)).toBe('4 void + 1 persistent void');
        expect(localizeSpellDamage(applySpellcastingModifier(dmg, 4), 'it')).toBe('4 vuoto + 1 vuoto persistente');
    });
    it('il modificatore negativo non scende sotto 0 e non tocca numeri come 10 o 0 persistente', () => {
        expect(applySpellcastingModifier('0 void + 1 persistent void', -1)).toBe('0 void + 1 persistent void');
        expect(applySpellcastingModifier('10 fire', 3)).toBe('10 fire');
        expect(applySpellcastingModifier('2d6 fire + 0 persistent fire', 3)).toBe('2d6 fire + 0 persistent fire');
        expect(applySpellcastingModifier('1d6 cold + 0 cold', 3)).toBe('1d6 cold + 3 cold');
        expect(applySpellcastingModifier(null, 3)).toBeNull();
    });
    it('nessun altro incantesimo del gioco ha un danno iniziale 0 oltre Ancient Dust', () => {
        const zero = getSpells().filter(s => s.damage && /(^|\+ )0\s+(?!persistent)/.test(s.damage)).map(s => s.name);
        expect(zero).toEqual(['Ancient Dust']);
    });
});
