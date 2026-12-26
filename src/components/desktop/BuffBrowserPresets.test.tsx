/** La scheda «Preimpostazioni» e la carta del bonus attivo dicono quanto dura ogni voce. */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';
import type { ActiveConditions as Card } from './ActiveConditions';
import type { BuffBrowser as Browser } from './BuffBrowser';

let m: { createEmptyCharacter: () => Character; ActiveConditions: typeof Card; BuffBrowser: typeof Browser; LanguageProvider: React.FC<{ children: React.ReactNode }> };
const noop = () => undefined;
const render = (node: () => React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: noop });
    return renderToStaticMarkup(<m.LanguageProvider>{node()}</m.LanguageProvider>);
};
beforeAll(async () => {
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const browser = await import('./BuffBrowser');
    await i18n.loadContentTranslations();
    m = { createEmptyCharacter: types.createEmptyCharacter as () => Character, ActiveConditions: conditions.ActiveConditions, BuffBrowser: browser.BuffBrowser, LanguageProvider: lang.LanguageProvider };
}, 90_000);
afterEach(() => { vi.unstubAllGlobals(); });

describe('durata dei preimpostati', () => {
    it('nell\'elenco: 1 minuto, preparazioni giornaliere, 10 minuti', () => {
        const html = render(() => <m.BuffBrowser onClose={noop} onAddBuff={noop} />);
        for (const text of ['1 minuto', 'Fino alle prossime preparazioni giornaliere', '10 minuti']) expect(html).toContain(text);
    });

    it('sulla carta di Armatura Mistica la durata c\'e\' anche senza contatore dei round', () => {
        const character = { ...m.createEmptyCharacter(), buffs: [{ id: 'a', name: 'Armatura Mistica', bonus: 1, type: 'item', selector: 'ac', expiry: 'daily' }] } as Character;
        const html = render(() => <m.ActiveConditions character={character} onRemoveCondition={noop} onUpdateConditionValue={noop} onRemoveBuff={noop} onUpdateBuffDuration={noop} />);
        expect(html).toContain('Durata: Fino alle prossime preparazioni giornaliere');
    });
});
