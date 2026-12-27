// @vitest-environment happy-dom
/**
 * Selettore degli effetti montato (DOM reale), effetti sull'arma scelta: la scelta elenca le armi dell'inventario, l'effetto acceso porta l'`instanceId`
 * dell'arma, la scheda degli effetti attivi la nomina (mai il codice), e senza armi adatte «Attiva» resta spento con l'avviso.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ActiveEffect, Character, EquippedItem } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    createEmptyCharacter: () => Character;
    recalculateCharacter: (c: Character) => Character;
    entry: (name: string, instanceId: string) => EquippedItem;
    EffectLibraryPicker: React.FC<{ character: Character; onActivate: (e: ActiveEffect) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    describe: (c: Character, e: ActiveEffect, language: 'en' | 'it') => string[];
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const recalc = await import('../../utils/characterRecalculator');
    const picker = await import('./EffectLibraryPicker');
    const lang = await import('../../hooks/useLanguage');
    const i18n = await import('../../data/i18n');
    const loader = await import('../../data/pf2e-loader');
    const describeEffect = await import('../../utils/effectDescribe');
    const en = (await import('../../i18n/en')).en as Record<string, string>;
    const itDict = (await import('../../i18n/it')).it as Record<string, string>;
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character,
        recalculateCharacter: recalc.recalculateCharacter,
        entry: (name, instanceId) => {
            const w = loader.getWeapons().find(x => x.name === name)!;
            return { id: w.id, name: w.name, bulk: w.bulk, instanceId, wielded: { hands: 1 } } as EquippedItem;
        },
        EffectLibraryPicker: picker.EffectLibraryPicker,
        LanguageProvider: lang.LanguageProvider,
        describe: (c, e, language) => describeEffect.describeActiveEffect(c, e, key => (language === 'it' ? itDict : en)[key] ?? key, language),
    };
}, 90_000);

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

const character = (equipment: EquippedItem[]): Character => m.recalculateCharacter({ ...m.createEmptyCharacter(), level: 8, equipment } as Character);

async function open(c: Character, language: 'en' | 'it', name: string, onActivate: (e: ActiveEffect) => void = () => undefined): Promise<void> {
    try { localStorage.setItem('pf2e-language', language); } catch { /* ignorato */ }
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={c} onActivate={onActivate} /></m.LanguageProvider>); });
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(search, name);
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const row = [...container.querySelectorAll<HTMLElement>('.effect-library-row')].find(r => r.querySelector('.preset-name')?.textContent === name);
    expect(row, `riga ${name}`).toBeDefined();
    await act(async () => { row!.click(); });
}

const select = (title: string) => [...container.querySelectorAll<HTMLLabelElement>('.effect-library-detail label')]
    .find(l => l.querySelector('span')?.textContent === title)?.querySelector('select') ?? undefined;
const activate = () => container.querySelector<HTMLButtonElement>('button.add-btn')!;

describe('selettore degli effetti: gli effetti sull\'arma scelta', () => {
    it('elenca le armi dell\'inventario, salva l\'instanceId della scelta e la scheda nomina l\'arma', async () => {
        const c = character([m.entry('Longsword', 'sword'), m.entry('Dagger', 'knife')]);
        let activated: ActiveEffect | undefined;
        await open(c, 'it', 'Zanna Sanguigna (Arma)', e => { activated = e; });
        const weapon = select('Arma')!;
        expect([...weapon.options].map(o => o.value)).toEqual(['sword', 'knife']);
        expect(select('Versione dell\'oggetto')).toBeDefined();
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(weapon, 'knife');
            weapon.dispatchEvent(new Event('change', { bubbles: true }));
        });
        await act(async () => { activate().click(); });
        expect(Object.values(activated?.choices ?? {})).toContain('knife');
        const lines = m.describe({ ...c, activeEffects: [activated!] }, activated!, 'it');
        expect(lines).toHaveLength(1);
        expect(lines[0]).toMatch(/^Nel Colpo di: .*[Pp]ugnale/);
        expect(lines[0]).not.toContain('knife');
        // tolta l'arma dall'inventario, la riga lo dice
        expect(m.describe({ ...c, equipment: [], activeEffects: [activated!] }, activated!, 'en')).toEqual(['On the Strike of: weapon no longer in the inventory']);
    });

    it('senza armi adatte «Attiva» è spento e c\'è l\'avviso', async () => {
        await open(character([]), 'en', 'Sanguine Fang - Weapon');
        expect(select('Weapon')!.querySelectorAll('option[value="sword"]')).toHaveLength(0);
        expect(activate().disabled).toBe(true);
        expect(container.textContent).toContain('No suitable weapon in your inventory');
    });
});
