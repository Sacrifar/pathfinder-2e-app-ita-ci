// @vitest-environment happy-dom
/**
 * B534 (DOM reale): scegliendo «Ascend» nel selettore degli effetti il dettaglio mostra la durata (5 round), in en e it.
 * Il clic sulla riga serve perche' il dettaglio compare solo dopo la selezione (non visibile col render statico).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ActiveEffect, Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    createEmptyCharacter: () => Character;
    EffectLibraryPicker: React.FC<{ character: Character; onActivate: (e: ActiveEffect) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const picker = await import('./EffectLibraryPicker');
    const lang = await import('../../hooks/useLanguage');
    const i18n = await import('../../data/i18n');
    await i18n.loadContentTranslations();
    m = { createEmptyCharacter: types.createEmptyCharacter as () => Character, EffectLibraryPicker: picker.EffectLibraryPicker, LanguageProvider: lang.LanguageProvider };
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
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

it('Coraggio Corazzato e Osso Duro in libreria mostrano requisiti e frequenza', async () => {
    localStorage.setItem('pf2e-language', 'it');
    const character = { ...m.createEmptyCharacter(), level: 10, feats: ['armored-courage', 'tough-cookie'].map(featId => ({ featId, level: 10, source: 'class' as const })) };
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={character} onActivate={() => undefined} /></m.LanguageProvider>); });
    for (const [title, frequency] of [['Coraggio Corazzato', 'una volta all’ora'], ['Osso Duro', 'una volta al giorno']]) {
        const row = [...container.querySelectorAll<HTMLElement>('.effect-library-row')].find(r => r.querySelector('.preset-name')?.textContent === title);
        expect(row, title).toBeDefined();
        await act(async () => { row!.click(); });
        expect(container.textContent?.toLowerCase()).toContain(frequency);
        const original = container.querySelector<HTMLDetailsElement>('.effect-library-description')!;
        expect(original.open).toBe(false);
        expect(original.previousElementSibling?.textContent?.toLowerCase()).toContain(frequency);
        expect(original.querySelector('p[lang="en"]')?.textContent).toContain('Granted by');
        expect(container.querySelector<HTMLButtonElement>('button[aria-label*="' + title + '"]')?.disabled).toBe(true);
    }
});

async function openAscend(language: 'en' | 'it'): Promise<string> {
    try { localStorage.setItem('pf2e-language', language); } catch { /* ignorato */ }
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={m.createEmptyCharacter()} onActivate={() => undefined} /></m.LanguageProvider>); });
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(search, 'ascend');
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const row = [...container.querySelectorAll<HTMLElement>('.effect-library-row')].find(r => /^Ascend$|^Ascendere$/.test(r.querySelector('.preset-name')?.textContent ?? ''));
    expect(row, 'riga Ascend/Ascendere').toBeDefined();
    await act(async () => { row!.click(); });
    return container.querySelector('.effect-library-duration')?.textContent ?? '';
}

/** Apre nel selettore l'effetto di libreria con quella durata grezza (nome inglese, ricerca) e restituisce la riga durata del dettaglio */
async function openByRawDuration(raw: string, language: 'en' | 'it'): Promise<string> {
    const lib = await import('../../data/effectLibrary');
    const def = lib.getEffectLibrary().find(d => d.duration === raw);
    expect(def, `un effetto con durata ${raw}`).toBeDefined();
    try { localStorage.setItem('pf2e-language', language); } catch { /* ignorato */ }
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={m.createEmptyCharacter()} onActivate={() => undefined} /></m.LanguageProvider>); });
    const search = container.querySelector<HTMLInputElement>('input[type="search"]')!;
    await act(async () => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        setter.call(search, def!.name);
        search.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const shownName = language === 'it' ? lib.effectNameIt(def!) ?? def!.name : def!.name;
    const rows = [...container.querySelectorAll<HTMLElement>('.effect-library-row')];
    const row = rows.find(r => r.querySelector('.preset-name')?.textContent === shownName);
    expect(row, `riga «${shownName}» (durata ${raw}) tra le ${rows.length} trovate: ${rows.map(r => r.querySelector('.preset-name')?.textContent).join(', ')}`).toBeDefined();
    await act(async () => { row!.click(); });
    return container.querySelector('.effect-library-duration')?.textContent ?? '';
}

describe('SF2 H2: durate mantenuta/incontro nel dettaglio del selettore', () => {
    it('«-1 sustained»: Sustained / Mantenuta, mai il grezzo', async () => {
        expect(await openByRawDuration('-1 sustained', 'en')).toBe('Duration: Sustained');
        act(() => { root.unmount(); });
        root = createRoot(container);
        expect(await openByRawDuration('-1 sustained', 'it')).toBe('Durata: Mantenuta');
    });
    it('«-1 encounter»: fino alla fine dell\'incontro, mai il grezzo', async () => {
        expect(await openByRawDuration('-1 encounter', 'en')).toBe('Duration: Until the end of the encounter');
        act(() => { root.unmount(); });
        root = createRoot(container);
        expect(await openByRawDuration('-1 encounter', 'it')).toBe("Durata: Fino alla fine dell'incontro");
    });
});

describe('B534: durata nel selettore degli effetti', () => {
    it('en: «Duration: 5 rounds»', async () => {
        expect(await openAscend('en')).toBe('Duration: 5 rounds');
    });
    it('it: «Durata: 5 round»', async () => {
        expect(await openAscend('it')).toBe('Durata: 5 round');
    });
});
