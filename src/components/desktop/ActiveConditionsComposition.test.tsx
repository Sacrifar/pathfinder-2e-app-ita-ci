/** La carta di una composizione accesa dalla libreria dice i round rimasti; con Composizione Persistente si alzano da li'. */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import type { ActiveConditions as Card } from './ActiveConditions';

let m: { createEmptyCharacter: () => Character; ActiveConditions: typeof Card; LanguageProvider: React.FC<{ children: React.ReactNode }>; effectId: (name: string) => string };
const render = (character: Character) => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
    const noop = () => undefined;
    return renderToStaticMarkup(
        <m.LanguageProvider>
            <m.ActiveConditions character={character} onRemoveCondition={noop} onUpdateConditionValue={noop} onRemoveBuff={noop} onUpdateBuffDuration={noop} onSetEffectRounds={noop} />
        </m.LanguageProvider>,
    );
};
beforeAll(async () => {
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const library = await import('../../data/effectLibrary');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character, ActiveConditions: conditions.ActiveConditions, LanguageProvider: lang.LanguageProvider,
        effectId: name => library.getEffectByName(name)!.id,
    };
}, 90_000);
afterEach(() => { vi.unstubAllGlobals(); });

const anthem = (extra: Record<string, unknown>) =>
    ({ ...m.createEmptyCharacter(), level: 5, activeEffects: [{ id: 'e', effectId: 'beReeFroAx24hj83', ...extra }] } as Character);

describe('carta di Inno Coraggioso', () => {
    it('accesa a mano: «1 round rimasto» al posto della durata, con i comandi (chi non lo conosce puo\' riceverlo prolungato)', () => {
        const html = render(anthem({ roundsRemaining: 1 }));
        expect(html).toContain('1 round rimasto');
        expect(html).not.toContain('Durata:');
        expect(html).toContain('Un round in più: Inno Coraggioso');
        // Testo a vista, non un `title`: al tocco un title non si vede
        expect(html).toContain('>Composizione Persistente: 3 round, 4 con un successo critico<');
    });

    it('senza contatore (schede gia\' salvate) o ricevuta da un alleato: la durata di prima, nessun comando', () => {
        for (const extra of [{}, { roundsRemaining: 2, fromAlly: { uid: 'u', name: 'Mario', key: 'composition:courageous-anthem' } }]) {
            const html = render(anthem(extra));
            expect(html).toContain('Durata:');
            expect(html).not.toContain('round rimasto');
            expect(html).not.toContain('Un round in più');
        }
    });
});

describe('carta degli altri effetti a tempo', () => {
    const card = (name: string, extra: Record<string, unknown>) => render({
        ...m.createEmptyCharacter(), level: 5, activeEffects: [{ id: 'e', effectId: m.effectId(name), ...extra }],
    } as Character);

    it('Eroismo: minuti e round rimasti con − e +, senza l\'avviso di Composizione Persistente', () => {
        const full = card('Heroism', { roundsRemaining: 100 });
        expect(full).toContain('>10 minuti rimasti<');
        expect(full).toContain('Un round in più: Eroismo');
        expect(full).not.toContain('Composizione Persistente');
        expect(full).not.toContain('Durata:');
        // Come per le offerte (`allyDurationLabel`): da 10 round in su si legge in minuti, sotto in round
        expect(card('Heroism', { roundsRemaining: 99 })).toContain('>9,9 minuti rimasti<');
        expect(card('Heroism', { roundsRemaining: 9 })).toContain('>9 round rimasti<');
    });

    it('«fino alla fine del turno»: resta la durata scritta, nessun comando', () => {
        const html = card('Physical Boost', { roundsRemaining: 1, expiry: 'turn-end' });
        expect(html).toContain('Durata:');
        expect(html).not.toContain('Un round in più');
        expect(html).not.toContain('round rimast');
    });
});
