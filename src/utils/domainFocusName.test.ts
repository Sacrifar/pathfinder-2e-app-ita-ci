import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getFeats } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';

/**
 * QA testi T: «Domain Focus» (talento del Chierico) = «Focalizzazione del Dominio» (decisione del coordinatore 2026-11-25, derivata da Punti e Riserva di Focalizzazione).
 * Il modale del Chierico non scrive più il nome a mano: lo prende da `getContentNameIt`, così scheda del talento e modale coincidono.
 */
describe('Domain Focus = Focalizzazione del Dominio', () => {
    it('il nome del talento nei dati', () => {
        expect(getContentNameIt('feat', 'Domain Focus')).toBe('Focalizzazione del Dominio');
        expect(getFeats().find(f => f.name === 'Domain Focus')?.nameIt).toBe('Focalizzazione del Dominio');
    });
    it('la descrizione dice l\'effetto vero: Rifocalizzare riempie la Riserva di Focalizzazione', () => {
        const description = getFeats().find(f => f.name === 'Domain Focus')?.descriptionIt ?? '';
        expect(description).toMatch(/Rifocalizzi/);
        expect(description).toMatch(/Riserva di Focalizzazione/);
    });
    it('Conflux Focus (Magus) = Focalizzazione del Confluire, anche nel MagusModal (nome dai dati, non a mano)', () => {
        expect(getContentNameIt('feat', 'Conflux Focus')).toBe('Focalizzazione del Confluire');
        expect(getFeats().find(f => f.name === 'Conflux Focus')?.nameIt).toBe('Focalizzazione del Confluire');
        const source = readFileSync(join(__dirname, '..', 'components', 'desktop', 'MagusModal.tsx'), 'utf8');
        expect(source).not.toContain('Focus Conflusuale');
        expect(source).toContain("getContentNameIt('feat', 'Conflux Focus')");
    });
    it('il ClericModal non contiene più il nome scritto a mano («Focus Dominio»)', () => {
        const source = readFileSync(join(__dirname, '..', 'components', 'desktop', 'ClericModal.tsx'), 'utf8');
        expect(source).not.toContain('Focus Dominio');
        expect(source).toContain("getContentNameIt('feat', 'Domain Focus')");
    });
});
