import { afterEach, describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { createElement, mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';
import { ALLY_BUFF_CATALOG, buildAllyRulesEffectDef } from '../../data/allyBuffCatalog';
import { getEffectById, getEffectByName } from '../../data/effectLibrary';
import { loadContentTranslations } from '../../data/i18n';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { MyAllyOffersSection, type MyAllyOffersView } from './MyAllyOffersSection';

const lang = { current: 'en' as 'en' | 'it' };
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => ((lang.current === 'en' ? en : itDict) as Record<string, string>)[key] ?? key, language: lang.current }),
}));

// Player Core, «Focus Spells»: un incantesimo di focalizzazione si potenzia da solo, il rango del modulo parte da lì
describe('MyAllyOffersSection: rango iniziale', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; });

    const chosenRank = (key: string, character: Character = { ...createEmptyCharacter(), level: 15 }): unknown => {
        lang.current = 'en';
        const entry = ALLY_BUFF_CATALOG.find(e => e.key === key)!;
        const def = getEffectById((entry.source as { effectId: string }).effectId)!;
        const view: MyAllyOffersView = { auras: [], manual: [], offerable: [{ entry, def, sourceType: 'spell', sourceNames: [entry.name] }] };
        root = mountFake();
        root.render(createElement(MyAllyOffersSection, { character, view, onCharacterUpdate: vi.fn() }));
        const start = root.find('button').find(b => String(root!.props(b).className).includes('situational-offer-start'))!;
        act(() => { (root!.props(start).onClick as () => void)(); });
        return root.props(root.find('select')[1]).value;
    };

    it('Nubifragio (focalizzato) parte da metà livello per eccesso', () => {
        expect(chosenRank('spell:downpour')).toBe(8);
    });

    it('Nubifragio offerto agli alleati parte dal grado ridotto del dominio esterno Acqua', () => {
        expect(chosenRank('spell:downpour', {
            ...createEmptyCharacter(), level: 12, deityId: 'deity-sarenrae',
            feats: [{ featId: 'splinter-faith', level: 1, source: 'class', choices: ['fire', 'healing', 'repose', 'water'] }],
        })).toBe(5);
    });

    it('Resistere all\'Energia (slot) parte dal rango minimo', () => {
        expect(chosenRank('spell:resist-energy')).toBe(4);
    });
});

// Player Core: una sola composizione per volta, salvo Armonizzare
describe('MyAllyOffersSection: avviso di sostituzione della composizione', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; });

    const hint = (feats: Character['feats']): boolean => {
        lang.current = 'en';
        const offerable = ALLY_BUFF_CATALOG.filter(e => e.key === 'composition:rallying-anthem').map(entry => ({ entry, def: getEffectByName(entry.name)!, sourceType: 'spell' as const, sourceNames: [entry.name] }));
        const anthem = ALLY_BUFF_CATALOG.find(e => e.key === 'composition:courageous-anthem')!;
        const view: MyAllyOffersView = { auras: [], manual: [{ entry: anthem, offer: { key: anthem.key, kind: anthem.category } }], offerable };
        root = mountFake();
        root.render(createElement(MyAllyOffersSection, { character: { ...createEmptyCharacter(), level: 6, feats } as Character, view, onCharacterUpdate: vi.fn() }));
        const start = root.find('button').find(b => String(root!.props(b).className).includes('situational-offer-start'))!;
        act(() => { (root!.props(start).onClick as () => void)(); });
        return root.find('div').some(d => d.textContent.startsWith('Replaces'));
    };

    it('senza Armonizzare dice che sostituisce l\'altra', () => {
        expect(hint([])).toBe(true);
    });

    it('con Armonizzare non lo dice', () => {
        expect(hint([{ featId: 'harmonize', level: 6, source: 'class' }])).toBe(false);
    });
});

// Più Grandi Sono: senza il menu di chi aiuta il bonus resterebbe a +1
describe('MyAllyOffersSection: tattiche del Comandante', () => {
    let root: FakeRoot | undefined;
    afterEach(() => { root?.unmount(); root = undefined; });

    it.each([['en', 'Squadmates assisting'], ['it', 'Compagni che aiutano']] as const)('%s: il modulo chiede quanti compagni aiutano', (language, label) => {
        lang.current = language;
        const entry = ALLY_BUFF_CATALOG.find(e => e.key === 'ability:commander:the-bigger-they-are')!;
        const view: MyAllyOffersView = { auras: [], manual: [], offerable: [{ entry, def: buildAllyRulesEffectDef(entry)!, sourceType: 'tactic', sourceNames: [entry.name] }] };
        root = mountFake();
        root.render(createElement(MyAllyOffersSection, { character: { ...createEmptyCharacter(), level: 5 } as Character, view, onCharacterUpdate: vi.fn() }));
        const start = root.find('button').find(b => String(root!.props(b).className).includes('situational-offer-start'))!;
        act(() => { (root!.props(start).onClick as () => void)(); });
        expect(root.find('span').some(s => s.textContent === label)).toBe(true);
        expect(root.find('option').map(o => o.textContent)).toEqual(expect.arrayContaining(['1', '4']));
    });
});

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
