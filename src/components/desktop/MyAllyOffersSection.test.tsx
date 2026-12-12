import { afterEach, describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { createElement, mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';
import { ALLY_BUFF_CATALOG } from '../../data/allyBuffCatalog';
import { getEffectByName } from '../../data/effectLibrary';
import { loadContentTranslations } from '../../data/i18n';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { MyAllyOffersSection, type MyAllyOffersView } from './MyAllyOffersSection';

const lang = { current: 'en' as 'en' | 'it' };
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => ((lang.current === 'en' ? en : itDict) as Record<string, string>)[key] ?? key, language: lang.current }),
}));

// B7: le scelte del modulo «Le mie offerte» passano da effectChoiceOptions: un valore «Compendium.pf2e.…» ha un'etichetta leggibile (EN e IT)
describe('MyAllyOffersSection: etichette delle scelte', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; });

    const view = (): MyAllyOffersView => {
        const entry = ALLY_BUFF_CATALOG.find(e => e.category !== 'aura' && !e.fixedChoices && e.source.type === 'library')!;
        const core = getEffectByName('Core Cannon')!;
        return { auras: [], manual: [], offerable: [{ entry, def: { ...core }, sourceType: 'feat', sourceNames: ['Core Cannon'] }] };
    };
    const open = () => {
        const character = createEmptyCharacter() as Character;
        root = mountFake();
        root.render(createElement(MyAllyOffersSection, { character, view: view(), onCharacterUpdate: vi.fn() }));
        const start = root.find('button').find(b => String(root!.props(b).className).includes('situational-offer-start'))!;
        act(() => { (root!.props(start).onClick as () => void)(); });
        return root.find('option').map(o => o.textContent);
    };

    it('EN: «Weapon Potency (+1)», senza «Compendium»', () => {
        lang.current = 'en';
        const labels = open();
        expect(labels).toContain('Weapon Potency (+1)');
        expect(labels.some(l => l.includes('Compendium'))).toBe(false);
    });

    it('IT: «Potenziamento dell\'Arma (+1)»', async () => {
        await loadContentTranslations();
        lang.current = 'it';
        const labels = open();
        expect(labels).toContain('Potenziamento dell\'Arma (+1)');
        expect(labels.some(l => l.includes('Compendium'))).toBe(false);
    });
});
