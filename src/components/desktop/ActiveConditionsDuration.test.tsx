/**
 * SF2 basse H2 (punto 2): la durata degli effetti di libreria («-1 sustained», «-1 encounter») nella scheda dell'effetto
 * attivo passa da formatEffectDuration: testo localizzato, mai il grezzo Foundry.
 * Stessa ricetta di ActiveConditions.test.tsx (lingua da localStorage finto, nessun vi.resetModules).
 */
import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Character } from '../../types';

type Mod = {
    createEmptyCharacter: () => Character;
    ActiveConditions: React.FC<{ character: Character; onRemoveCondition: () => void; onUpdateConditionValue: () => void; onRemoveBuff: () => void; onUpdateBuffDuration: () => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    lib: { id: string; name: string; duration?: string }[];
};
let m: Mod;
const context = { language: 'en' as 'en' | 'it' };
const render = (node: React.ReactElement) => {
    vi.stubGlobal('localStorage', { getItem: () => context.language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider>{node}</m.LanguageProvider>);
};

beforeAll(async () => {
    const types = await import('../../types');
    const i18n = await import('../../data/i18n');
    const lang = await import('../../hooks/useLanguage');
    const conditions = await import('./ActiveConditions');
    const library = await import('../../data/effectLibrary');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        ActiveConditions: conditions.ActiveConditions as Mod['ActiveConditions'],
        LanguageProvider: lang.LanguageProvider,
        lib: library.getEffectLibrary(),
    };
}, 90_000);
afterEach(() => { context.language = 'en'; vi.unstubAllGlobals(); });

const props = { onRemoveCondition: () => undefined, onUpdateConditionValue: () => undefined, onRemoveBuff: () => undefined, onUpdateBuffDuration: () => undefined };
const withEffect = (effectId: string) => ({ ...m.createEmptyCharacter(), activeEffects: [{ id: 'x', effectId }] } as Character);
/** Testo della riga durata della scheda dell'effetto attivo */
const durationLine = (html: string) => /effect-duration">([^<]*)</.exec(html)?.[1];

describe('scheda effetto attivo: durata localizzata', () => {
    it('«-1 sustained»: «Sustained» in en, «Mantenuta» in it, mai il testo grezzo', () => {
        const def = m.lib.find(d => d.duration === '-1 sustained');
        expect(def, 'un effetto mantenuto nella libreria').toBeDefined();
        const en = render(<m.ActiveConditions character={withEffect(def!.id)} {...props} />);
        expect(durationLine(en)).toBe('Duration: Sustained');
        context.language = 'it';
        const it = render(<m.ActiveConditions character={withEffect(def!.id)} {...props} />);
        expect(durationLine(it)).toBe('Durata: Mantenuta');
        expect(en + it).not.toContain('-1 sustained');
    });

    it('«-1 encounter»: fino alla fine dell\'incontro in en e it, mai «-1 encounter»', () => {
        const def = m.lib.find(d => d.duration === '-1 encounter');
        expect(def, 'un effetto a durata encounter nella libreria').toBeDefined();
        const en = render(<m.ActiveConditions character={withEffect(def!.id)} {...props} />);
        expect(durationLine(en)).toBe('Duration: Until the end of the encounter');
        context.language = 'it';
        const it = render(<m.ActiveConditions character={withEffect(def!.id)} {...props} />);
        expect(durationLine(it)).toBe('Durata: Fino alla fine dell&#x27;incontro'); // markup statico: apostrofo con escape HTML
        expect(en + it).not.toContain('-1 encounter');
    });
});
