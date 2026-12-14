/** Testi di runa completi nelle due lingue: i quattro gradi di Uccidi Giganti superiore e la fine di Rivestimento. */
import { describe, it, expect } from 'vitest';
import { PROPERTY_RUNES } from './weaponRunes';

describe('testi completi delle rune', () => {
    it('Uccidi Giganti superiore: i quattro gradi del TS', () => {
        const { description, descriptionIt } = PROPERTY_RUNES.giantKillingGreater;
        for (const degree of [
            /Critical Success[^.]*Enfeebled 1 until the end of your next turn\./,
            /Success The giant is Enfeebled 2 until the end of your next turn and takes 1d10 mental damage\./,
            /Failure The giant is Enfeebled 2 for the next minute and takes 2d10 mental damage\./,
            /Critical Failure The giant is Enfeebled 4 for the next minute and takes 4d10 mental damage\./,
        ]) expect(description).toMatch(degree);
        for (const degree of [
            'Successo critico: Infiacchito 1 fino alla fine del tuo turno successivo.',
            'Successo: Infiacchito 2 fino alla fine del tuo turno successivo e 1d10 danni mentali.',
            'Fallimento: Infiacchito 2 per 1 minuto e 2d10 danni mentali.',
            'Fallimento critico: Infiacchito 4 per 1 minuto e 4d10 danni mentali.',
        ]) expect(descriptionIt).toContain(degree);
    });

    it('Rivestimento: attivazione, olio che si versa sull’arma e fiala espulsa', () => {
        const { description, descriptionIt } = PROPERTY_RUNES.coating;
        expect(description).toContain('pours directly from the extradimensional space onto the weapon');
        expect(description).toContain('its empty vial is ejected');
        expect(descriptionIt).toContain('si versa direttamente dallo spazio extradimensionale sull\'arma');
        expect(descriptionIt).toContain('la fiala vuota viene espulsa');
    });
});
