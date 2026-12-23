import type React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// B142: gli aria-label degli attributi nell'editor Pet seguono la lingua (FOR/DES/COS/INT/SAG/CAR in italiano).
type Attrs = { str: number; dex: number; con: number; int: number; wis: number; cha: number };
type Mod = {
    AttributesEditor: React.FC<{ value: Attrs; onChange: (v: Attrs) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
const attrs: Attrs = { str: 1, dex: 2, con: 3, int: 0, wis: 0, cha: 0 };
const render = (language: 'en' | 'it') => {
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
    return renderToStaticMarkup(<m.LanguageProvider><m.AttributesEditor value={attrs} onChange={() => undefined} /></m.LanguageProvider>);
};

beforeAll(async () => {
    vi.resetModules();
    const lang = await import('../../hooks/useLanguage');
    const editor = await import('./CustomPetEditor');
    m = { AttributesEditor: editor.AttributesEditor, LanguageProvider: lang.LanguageProvider };
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('CustomPetEditor: aria-label degli attributi localizzati', () => {
    it('in italiano usa FOR/DES/COS/INT/SAG/CAR', () => {
        const html = render('it');
        for (const ab of ['FOR', 'DES', 'COS', 'INT', 'SAG', 'CAR']) expect(html, ab).toMatch(new RegExp(`aria-label="[^"]* ${ab}"`));
        expect(html).not.toMatch(/aria-label="[^"]* (STR|DEX|CON|WIS|CHA)"/);
    });
    it('in inglese usa STR/DEX/CON/INT/WIS/CHA', () => {
        const html = render('en');
        for (const ab of ['STR', 'DEX', 'CON', 'INT', 'WIS', 'CHA']) expect(html, ab).toMatch(new RegExp(`aria-label="[^"]* ${ab}"`));
    });
});
