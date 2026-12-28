// @vitest-environment happy-dom
/**
 * Sacred Spells sulla scheda (fixture QA SS1 Bardo, SS2 Mago, SS3 Mago + Stregone): righe col lucchetto e la stella, senza ✕ e con firma fissa, innalzate
 * ai ranghi superiori; il browser dello slot del Mago li offre anche se non sono nel libro.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    return <SpellsPanel character={c} onCharacterUpdate={setC} />;
}
const fixture = (file: string): Character => JSON.parse(readFileSync(join(process.cwd(), 'scripts/qa/fixtures', `${file}.json`), 'utf8')) as Character;
const mount = async (c: Character) => {
    localStorage.setItem('pf2e-language', 'en');
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness initial={c} /></DiceRollerProvider></LanguageProvider>); });
};
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const rowsNamed = (name: string) => Array.from(container.querySelectorAll<HTMLElement>('.spell-row'))
    .filter(r => r.querySelector('.spell-row-name')?.textContent?.trim() === name);
const openAllRanks = async () => {
    for (const toggle of Array.from(container.querySelectorAll('.spell-rank-toggle[aria-expanded="false"]'))) await click(toggle);
};

describe('Sacred Spells sulla scheda', () => {
    it('Bardo: entrambi i sacri sono distintivi a ogni grado, anche Magic Stone senza dati di potenziamento', async () => {
        await mount(fixture('SS1-bardo-incantesimi-sacri-L8'));
        await openAllRanks();
        for (const name of ['Infuse Vitality', 'Magic Stone']) {
            const rows = rowsNamed(name);
            expect(rows.map(row => row.closest('.spell-rows')?.id), name)
                .toEqual([1, 2, 3, 4].map(rank => `spell-rank-rows-${rank}`));
            for (const row of rows) {
                expect(row.classList.contains('locked-spell')).toBe(true);
                expect(row.querySelector('.signature-icon')).toBeTruthy();
                expect(row.querySelector('.spell-remove-btn')).toBeNull();
                expect(row.querySelector('input[type="checkbox"]:checked:disabled')).toBeTruthy();
            }
        }
    });

    it('Doppia Classe Mago + Stregone: i due scelti stanno nella linguetta dello Stregone', async () => {
        await mount(fixture('SS3-mago-stregone-incantesimi-sacri-L8'));
        await click(container.querySelector('[data-testid="secondary-class-subtab"]')!);
        await openAllRanks();
        for (const name of ['Infuse Vitality', 'Magic Stone']) {
            const row = rowsNamed(name)[0];
            expect(row, name).toBeTruthy();
            expect(row.classList.contains('locked-spell')).toBe(true);
        }
    });

    it('Mago: il browser dello slot di 1° offre i sacri che non sono nel libro', async () => {
        const c = fixture('SS2-mago-incantesimi-sacri-L8');
        await mount(c);
        await openAllRanks();
        const add = Array.from(container.querySelectorAll<HTMLElement>('.spell-row.placeholder button, .spell-row.placeholder'))[0];
        await click(add);
        const offered = () => Array.from(document.querySelectorAll('.spell-list-item .spell-item-name')).map(e => e.textContent);
        expect(offered()).toEqual(expect.arrayContaining(['Infuse Vitality', 'Magic Stone']));
        act(() => root.unmount());
        root = createRoot(container);
        await mount({ ...c, feats: c.feats.filter(f => f.featId !== 'sacred-spells') });
        await openAllRanks();
        await click(Array.from(container.querySelectorAll<HTMLElement>('.spell-row.placeholder button, .spell-row.placeholder'))[0]);
        expect(offered()).not.toContain('Infuse Vitality');
    });
});
