import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { resetCustomPackCache, upsertCustomSpell } from '../../utils/customPack';
import { CUSTOM_SPELL_ACTIONS, CUSTOM_SPELL_LISTS } from '../../types/customSpells';
import { LanguageProvider } from '../../hooks/useLanguage';
import { CustomSpellEditor } from './CustomSpellEditor';

// Real provider (Italian, read from the stubbed localStorage when it mounts): the suite runs with isolate:false, so a
// vi.mock of useLanguage does not reach modules already cached by an earlier test file in the same worker.
beforeEach(() => {
    const store = new Map<string, string>([['pf2e-language', 'it']]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('CustomSpellEditor', () => {
    it('lists saved spells with their Italian name, rank and lists', () => {
        upsertCustomSpell({ id: 'custom:x', name: 'Ember', nameIt: 'Brace', action: '2', level: 3, lists: ['arcane', 'focus'], traits: [], range: '', target: '', area: '', duration: '', save: '', description: '' });
        const html = renderToStaticMarkup(<LanguageProvider><CustomSpellEditor /></LanguageProvider>);
        expect(html).toContain('Brace');
        expect(html).toContain('Grado 3');
        expect(html).toContain('Arcana, Focalizzazione');
    });

    it('every UI key used exists in both dictionaries', () => {
        const keys = [
            'customPackUi.tab.spells', 'customSpellUi.cantrip', 'customSpellUi.rank', 'customSpellUi.generate', 'customSpellUi.badFormula', 'customSpellUi.damage',
            'customSpellUi.formula', 'customSpellUi.damageType', 'customSpellUi.heightenPerRank', 'customSpellUi.heightenInterval', 'customSpellUi.none',
            ...CUSTOM_SPELL_ACTIONS.map(a => `customSpellUi.action.${a.replace(/ /g, '-')}`),
            ...CUSTOM_SPELL_LISTS.map(l => `customSpellUi.list.${l}`),
            ...['fortitude', 'reflex', 'will', 'basic-fortitude', 'basic-reflex', 'basic-will'].map(s => `customSpellUi.saveOpt.${s}`),
            ...['action', 'level', 'lists', 'range', 'target', 'area', 'duration', 'save', 'source'].map(s => `customSpellUi.${s}`),
        ];
        for (const k of keys) {
            expect((en as Record<string, string>)[k], `en ${k}`).toBeTruthy();
            expect((itDict as Record<string, string>)[k], `it ${k}`).toBeTruthy();
        }
    });
});
