// @vitest-environment happy-dom
/**
 * Elemental Blast + Weapon Infusion: un solo select «Tipo di danno» con i tipi dell'elemento
 * e i fisici mancanti, ciascuno una sola volta (stesse opzioni in IT ed EN).
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import type { Character } from '../../types';
import fixture from '../../utils/__fixtures__/char-kineticist-L5.json';
import { ImpulsePanel } from './ImpulsePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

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

async function render(language: 'en' | 'it', withInfusion: boolean) {
    localStorage.setItem('pf2e-language', language);
    const base = migrateCharacter(fixture as unknown as Character);
    const c = recalculateCharacter({
        ...base,
        feats: withInfusion
            ? [...base.feats, { featId: 'weapon-infusion', level: 1, source: 'class', intBonusSkills: {} } as unknown as Character['feats'][number]]
            : base.feats.filter(f => f.featId !== 'weapon-infusion'),
    } as Character);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><ImpulsePanel character={c} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const label = language === 'en' ? 'Damage type' : 'Tipo di danno';
    return Array.from(container.querySelectorAll('select')).filter(s => s.getAttribute('aria-label') === label);
}

describe('ImpulsePanel: tipo di danno con Weapon Infusion senza doppioni', () => {
    for (const lang of ['en', 'it'] as const) {
        it(`${lang}: elemento + fisici mancanti, una volta sola`, async () => {
            const selects = await render(lang, true);
            expect(selects.length).toBeGreaterThan(0);
            for (const s of selects) {
                const values = Array.from(s.options).map(o => o.value);
                expect(new Set(values).size).toBe(values.length);
                for (const phys of ['bludgeoning', 'piercing', 'slashing']) expect(values).toContain(phys);
                // il select dell'infusione separato non esiste più
                expect(container.querySelector('select[aria-label="Infused damage type"], select[aria-label="Tipo di danno infuso"]')).toBeNull();
            }
            const air = selects.find(s => Array.from(s.options).some(o => o.value === 'electricity'));
            expect(air, 'select dell\'aria').toBeTruthy();
            expect(Array.from(air!.options).map(o => o.value)).toEqual(['electricity', 'slashing', 'bludgeoning', 'piercing']);
        });
    }

    async function pick(sel: HTMLSelectElement, value: string) {
        await act(async () => {
            Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, value);
            sel.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }
    const airSelect = () => Array.from(container.querySelectorAll('select')).find(s => s.getAttribute('aria-label') === 'Damage type' && Array.from(s.options).some(o => o.value === 'electricity'))!;

    it('«bludgeoning» (solo infusione) mostra il badge; tornando a «electricity» badge e icona spariscono', async () => {
        await render('en', true);
        await pick(airSelect(), 'bludgeoning');
        expect(container.querySelector('.trait-badge .damage-type-icon')).toBeTruthy();
        await pick(airSelect(), 'electricity');
        expect(container.querySelector('.trait-badge .damage-type-icon')).toBeNull();
        expect(container.querySelector('.blast-dice-btn.attack .damage-type-icon')).toBeNull();
    });

    it('Aria «slashing» col talento è un tipo dell\'elemento: nessun badge d\'infusione', async () => {
        await render('en', true);
        await pick(airSelect(), 'slashing');
        expect(airSelect().value).toBe('slashing');
        expect(container.querySelector('.trait-badge .damage-type-icon')).toBeNull();
    });

    it('senza il talento: solo i tipi dell\'elemento', async () => {
        const selects = await render('en', false);
        const air = selects.find(s => Array.from(s.options).some(o => o.value === 'electricity'));
        expect(Array.from(air!.options).map(o => o.value)).toEqual(['electricity', 'slashing']);
    });
});
