import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

// Condizioni derivate da un oggetto o da un talento con la fonte sulla scheda (lotto F3): «Maldestro 1, da: Giant Catch Pole»
type Mod = {
    createEmptyCharacter: () => Character;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onUpdateBuffDuration: () => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    poleId: string;
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};
beforeAll(async () => {
    const types = await import('../../types');
    const loader = await import('../../data/pf2e-loader');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    await import('../../utils/grantedConditions'); // registers the derived conditions (the app loads it through characterRecalculator)
    const conditions = await import('./ActiveConditions');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'],
        LanguageProvider: lang.LanguageProvider,
        poleId: [...loader.getGear(), ...loader.getWeapons()].find(g => g.name === 'Giant Catch Pole')!.id,
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const props = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };
const withPole = (equipped: boolean) => ({
    ...m.createEmptyCharacter(), level: 8,
    equipment: equipped ? [{ id: m.poleId, name: 'Giant Catch Pole', bulk: 0, worn: true, invested: true, wielded: { hands: 1 } }] : [],
} as unknown as Character);

describe('ActiveConditions: condizioni derivate con la fonte', () => {
    it('Giant Catch Pole impugnato: «Clumsy 1 (from Giant Catch Pole)»; tolto dall\'inventario la riga sparisce', () => {
        const html = render(<m.ActiveConditions character={withPole(true)} {...props} />);
        expect(html).toMatch(/Clumsy 1 \(from Giant Catch Pole\)/);
        expect(render(<m.ActiveConditions character={withPole(false)} {...props} />)).not.toMatch(/Giant Catch Pole/);
    });
    it('in italiano il nome della condizione è tradotto e la fonte resta quella dell\'oggetto', () => {
        context.language = 'it';
        const html = render(<m.ActiveConditions character={withPole(true)} {...props} />);
        expect(html).toMatch(/Maldestro 1 \(da /);
    });
});
