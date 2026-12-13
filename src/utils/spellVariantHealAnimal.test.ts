/**
 * Guarigione Animale (Heal Animal) ha la variante a 2 azioni come Guarigione: 1 azione = tocco, 2 azioni = 30 piedi e +8 Punti ferita
 * per rango (testo del dato: «restores an additional 8 Hit Points», «the additional healing for the 2-action version increases by 8»).
 * È un incantesimo di focalizzazione: si alza da solo a metà livello arrotondata per eccesso (L5 = rango 3), quindi 3d8 e +24.
 */
import { describe, expect, it } from 'vitest';
import { getSpells } from '../data/pf2e-loader';
import { getSpellVariant, getVariantCastRank, getVariantMaxActions, hasActionVariants } from './spellVariants';
import { getRowSpellVariant } from './spellVariantKey';

const spell = (name: string) => {
    const s = getSpells().find(x => x.name === name);
    if (!s) throw new Error(`incantesimo ${name} assente dal dato`);
    return s;
};

describe('Guarigione Animale: azioni della variante', () => {
    const animal = spell('Heal Animal');

    it('ha le varianti d\'azione, ma solo 1 e 2 azioni', () => {
        expect(hasActionVariants(animal)).toBe(true);
        expect(getVariantMaxActions(animal)).toBe(2);
        expect(getVariantMaxActions(spell('Heal'))).toBe(3);
        expect(getVariantMaxActions(spell('Force Barrage'))).toBe(3);
    });

    it('il rango dei focus segue il livello (L5 = 3), uno esplicito vince', () => {
        expect(getVariantCastRank(animal, 5)).toBe(3);
        expect(getVariantCastRank(animal, 1)).toBe(1);
        expect(getVariantCastRank(animal, 5, 4)).toBe(4);
        expect(getVariantCastRank(spell('Heal'), 5)).toBe(1);
    });

    it('L5 (rango 3): 1 azione = 3d8, 2 azioni = 3d8+24', () => {
        const rank = getVariantCastRank(animal, 5);
        expect(getSpellVariant(animal, 1, rank).damage).toMatch(/^3d8(?!\+)/);
        expect(getSpellVariant(animal, 2, rank).damage).toMatch(/^3d8\+24\b/);
        // cura pura: niente nota «+N cura» a parte (il +24 sta già nella formula)
        expect(getSpellVariant(animal, 2, rank).extraHealing).toBeUndefined();
    });

    it('L1 (rango 1): 1d8 e 1d8+8; L3 (rango 2): 2d8+16', () => {
        expect(getSpellVariant(animal, 2, getVariantCastRank(animal, 1)).damage).toMatch(/^1d8\+8\b/);
        expect(getSpellVariant(animal, 2, getVariantCastRank(animal, 3)).damage).toMatch(/^2d8\+16\b/);
    });

    it('lo stato per riga: la riga innata legge la propria chiave', () => {
        const rank = getVariantCastRank(animal, 5);
        expect(getRowSpellVariant(animal, { [`innate:${animal.id}`]: 2 }, 'other', rank)?.damage).toMatch(/^3d8\+24\b/);
        expect(getRowSpellVariant(animal, { [`innate:${animal.id}`]: 2 }, 'slot', rank)?.damage).toMatch(/^3d8(?!\+)/);
    });

    it('Guarigione e Infliggere ferite invariati: nota a parte +8 per rango, dadi senza il +8', () => {
        for (const name of ['Heal', 'Harm']) {
            const s = spell(name);
            expect(getSpellVariant(s, 1, 3).extraHealing).toBeUndefined();
            expect(getSpellVariant(s, 2, 1).extraHealing).toBe(8);
            expect(getSpellVariant(s, 2, 3).extraHealing).toBe(24);
            expect(getSpellVariant(s, 2, 3).damage).toMatch(/^3d8/);
            expect(getSpellVariant(s, 2, 3).damage).not.toContain('+');
        }
    });
});
