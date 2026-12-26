import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import type { ReceivedOffer } from '../../utils/allyOffers';

// Stessa ricetta di ActiveConditions.test.tsx: grafo di moduli proprio (isolate:false) e lingua da localStorage finto.
type Mod = {
    createEmptyCharacter: () => Character;
    AllyOffersSection: React.FC<{ character: Character; offers: readonly ReceivedOffer[]; onAccept: (offer: ReceivedOffer) => void }>;
    pendingAllyOffers: (character: Character, offers: readonly ReceivedOffer[]) => ReceivedOffer[];
    acceptAllyOffer: (character: Character, offer: ReceivedOffer) => Character;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
beforeAll(async () => {
    vi.resetModules();
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const panel = await import('./SituationalEffectsPanel');
    const effects = await import('../../utils/allyEffects');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        AllyOffersSection: panel.AllyOffersSection,
        pendingAllyOffers: panel.pendingAllyOffers,
        acceptAllyOffer: effects.acceptAllyOffer,
        LanguageProvider: lang.LanguageProvider,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const anthem: ReceivedOffer = { key: 'composition:courageous-anthem', kind: 'composition', fromUid: 'u-mario', fromName: 'Mario', rounds: 1 };
const bless: ReceivedOffer = { key: 'spell:bless', kind: 'spell', fromUid: 'u-anna', fromName: 'Anna' };
const none = () => undefined;

describe('AllyOffersSection: sezione «Dagli alleati»', () => {
    it('una riga per offerta con nome, alleato, portata e spunta (EN)', () => {
        const html = render(<m.AllyOffersSection character={m.createEmptyCharacter()} offers={[anthem, bless]} onAccept={none} />);
        expect(html).toContain('situational-ally');
        expect(html).toContain('From allies');
        expect(html).toContain('Courageous Anthem — from Mario (60-foot emanation)');
        expect(html).toContain('Bless — from Anna (15-foot emanation)');
        expect(html.match(/type="checkbox"/g)).toHaveLength(2);
        expect(html).not.toContain('checked=""');
    });

    it('in italiano: nome, "da <alleato>" e portata in metri', () => {
        context.language = 'it';
        const html = render(<m.AllyOffersSection character={m.createEmptyCharacter()} offers={[anthem]} onAccept={none} />);
        expect(html).toContain('Dagli alleati');
        expect(html).toContain('Inno di Coraggio — da Mario (emanazione di 18 m)');
        expect(html).not.toContain('situational.');
    });

    it('mostra il riassunto di cosa farebbe l\'effetto', () => {
        const html = render(<m.AllyOffersSection character={m.createEmptyCharacter()} offers={[anthem]} onAccept={none} />);
        expect(html).toMatch(/<ul><li>/);
    });

    it('offerta gia accettata (stessa coppia concedente/chiave): riga assente, sezione assente se era l\'unica', () => {
        const character = m.acceptAllyOffer(m.createEmptyCharacter(), anthem);
        expect(character.activeEffects).toHaveLength(1);
        expect(render(<m.AllyOffersSection character={character} offers={[anthem]} onAccept={none} />)).toBe('');
        const html = render(<m.AllyOffersSection character={character} offers={[anthem, bless]} onAccept={none} />);
        expect(html).not.toContain('Courageous Anthem');
        expect(html).toContain('Bless');
    });

    it('nessuna offerta: sezione assente', () => {
        expect(render(<m.AllyOffersSection character={m.createEmptyCharacter()} offers={[]} onAccept={none} />)).toBe('');
    });

    it('chiave fuori catalogo: scartata dalle offerte da accettare', () => {
        const unknown: ReceivedOffer = { key: 'spell:non-existent', kind: 'spell', fromUid: 'u-x', fromName: 'X' };
        expect(m.pendingAllyOffers(m.createEmptyCharacter(), [unknown, anthem])).toEqual([anthem]);
    });
});
