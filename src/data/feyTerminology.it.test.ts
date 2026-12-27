import { describe, it, expect } from 'vitest';
import { EIDOLON_TYPES } from '../utils/summonerEidolon';
import { eidolonTemplates } from './eidolonTemplates';
import { loreSubtypeTranslations } from './translations';
import { localizeTrait } from '../utils/traitLabel';
import { heritages } from './index';
import { loadContentTranslations } from './i18n';
import { getContentNameIt, getContentDescriptionIt } from './translations';

/**
 * Glossario IT: fey = Fatato (la Sapienza: «Fatati», lotto 3b); sprite = "Spiritello"; pixie = "folletto" (plurale "folletti", decisione utente 2026-11-12).
 * "Folletto" è ammesso SOLO dove l'originale inglese dice pixie (mai per fey né per sprite).
 */
describe('fey terminology', () => {
    it('Fey Eidolon is "Eidolon Fatato" and its template "Fatato"', () => {
        expect(EIDOLON_TYPES.fey.nameIt).toBe('Eidolon Fatato');
        expect(eidolonTemplates.find(t => t.id === 'fey')?.nameIt).toBe('Fatato');
    });
    it('the fey trait and Fey Lore use the same term', () => {
        expect(localizeTrait('fey', 'it')).toBe('Fatato');
        expect(loreSubtypeTranslations.Fey).toBe('Fatati');
    });
    it('pixie = folletto, sprite = spiritello', async () => {
        await loadContentTranslations();
        const pixie = heritages.find(h => h.name === 'Pixie Sprite');
        expect(pixie?.nameIt).toBe('Spiritello Folletto');
        expect(pixie?.descriptionIt).toMatch(/Sei un folletto,/);
        expect(pixie?.descriptionIt).not.toMatch(/pixie/i);
        expect(heritages.find(h => h.name === 'Firefly Sprite')?.nameIt).toBe('Spiritello Lucciola');
        expect(getContentNameIt('equipment', 'Pixie Portal')).toBe('Portale dei Folletti');
        const portal = getContentDescriptionIt('equipment', 'tiQBg0tphKWFQ1nF', 'Pixie Portal') ?? '';
        expect(portal).toMatch(/portale dei folletti/i);
        expect(portal).not.toMatch(/pixie/i);
        for (const [f, id] of [['Corgi Mount', '9OdLdxvH5M9FyYSm'], ["Sprite's Spark", '0fTHqIqXCwGKiykR'], ['Fickle Form', 'gPlLwZcmAHKmWpJx']]) {
            const d = getContentDescriptionIt('feat', id, f) ?? '';
            expect(d.length, f).toBeGreaterThan(20);
            expect(d, f).not.toMatch(/pixie/i);
        }
        expect(getContentDescriptionIt('feat', '9OdLdxvH5M9FyYSm', 'Corgi Mount')).toMatch(/Se sei un folletto/);
        expect(getContentDescriptionIt('feat', 'gPlLwZcmAHKmWpJx', 'Fickle Form')).toMatch(/Spiritello Folletto/);
        // il fey non diventa mai "folletto"
        expect(localizeTrait('fey', 'it')).not.toMatch(/folletto/i);
    });
});
