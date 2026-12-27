import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { LanguageProvider, useLocalizedDescription, useLocalizedRawDescription } from './useLanguage';
import { setActiveLanguage } from '../utils/defaultLanguage';

// Decisione utente 2026-12-06: in italiano nessuna misura anglosassone, nemmeno nella descrizione inglese di ripiego
// (oggetto, incantesimo o talento senza traduzione). Qui si prova ciò che il giocatore vede, passando dagli hook.

const entity = {
    description: 'A rope of 50 feet and 2 pounds, in a 1-gallon jar; an @UUID[Compendium.pf2e.x.Item.Ladder (10-foot)]{10-foot ladder}.',
    rawDescription: '<p>A rope of 50 feet, 2 pounds, [[/r 1d6 #Fall from 10 feet]] and a 6-inch nail.</p>',
};

function render(language: 'en' | 'it', pick: 'plain' | 'raw', item: Record<string, string>): string {
    vi.stubGlobal('localStorage', { getItem: () => language });
    function View() {
        const plain = useLocalizedDescription();
        const raw = useLocalizedRawDescription();
        return pick === 'plain' ? plain(item as never) : raw(item as never);
    }
    return renderToStaticMarkup(createElement(LanguageProvider, { children: createElement(View) }));
}

describe('descrizione inglese di ripiego in italiano: misure metriche', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
        setActiveLanguage(null);
    });

    it('useLocalizedDescription converte il ripiego inglese e protegge le annotazioni Foundry', () => {
        const out = render('it', 'plain', entity);
        expect(out).toContain('15 m');
        expect(out).toContain('1 kg');
        expect(out).toContain('4 L');
        expect(out).not.toMatch(/\b(?:feet|pounds?|gallon)\b/);
        // l'annotazione resta intatta (chiave di ricerca), l'etichetta mostrata si converte
        expect(out).toContain('@UUID[Compendium.pf2e.x.Item.Ladder (10-foot)]');
        expect(out).toContain('{3 m ladder}');
    });

    it('useLocalizedRawDescription converte il testo mostrato ma non i tiri in linea', () => {
        const out = render('it', 'raw', entity);
        expect(out).toContain('15 m');
        expect(out).toContain('1 kg');
        expect(out).toContain('15 cm nail');
        expect(out).toContain('[[/r 1d6 #Fall from 10 feet]]');
    });

    it('la traduzione italiana, quando c\'è, vince e non viene toccata', () => {
        const out = render('it', 'plain', { ...entity, descriptionIt: 'Una corda di 15 m.' });
        expect(out).toBe('Una corda di 15 m.');
    });

    it('in inglese il testo resta quello originale', () => {
        expect(render('en', 'plain', entity)).toContain('50 feet');
        expect(render('en', 'raw', entity)).toContain('6-inch');
    });
});
