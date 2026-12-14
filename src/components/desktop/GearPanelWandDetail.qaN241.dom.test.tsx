// @vitest-environment happy-dom
/**
 * QA n241, FL13: il dettaglio della bacchetta nell'inventario era testo piatto (paragrafi uniti) e mostrava la nota di Foundry
 * «trascina l'incantesimo dal compendio…». Ora il dettaglio dell'inventario usa la vista ricca, come Sfoglia, e la nota non c'è.
 * Pragma valido solo per questo file (vitest.config.ts: node); il dettaglio dell'inventario ha bisogno di un DOM.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getGear } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
afterEach(() => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
    localStorage.clear();
    vi.restoreAllMocks();
});

const openWandDetail = (language: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', language);
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const wand = getGear().find(g => g.id === 'UJWiN0K3jqVjxvKk')!; // Magic Wand (1st-Rank Spell)
    expect(wand).toBeTruthy();
    const character = {
        ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Wizard')!.id, level: 3,
        equipment: [{ id: wand.id, instanceId: 'w1', name: wand.name, bulk: wand.bulk, invested: false, worn: false } as EquippedItem],
    } as Character;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider><GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const row = Array.from(document.body.querySelectorAll<HTMLElement>('.gear-item'))[0];
    expect(row, 'riga della bacchetta').toBeDefined();
    act(() => { row.click(); });
    const description = document.body.querySelector<HTMLElement>('.item-description');
    expect(description, 'descrizione nel dettaglio').not.toBeNull();
    return description!;
};

describe('QA n241 FL13: dettaglio della bacchetta nell\'inventario', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('italiano: paragrafi separati, «Attivazione» in grassetto, niente nota di Foundry', () => {
        const description = openWandDetail('it');
        expect(description.classList.contains('rich-description')).toBe(true);
        const paragraphs = Array.from(description.querySelectorAll('.rich-description-p')).map(p => p.textContent ?? '');
        expect(paragraphs.length).toBeGreaterThanOrEqual(4);
        expect(paragraphs[0]).toMatch(/^Questo bastoncino/);
        expect(Array.from(description.querySelectorAll('strong')).map(s => s.textContent)).toContain('Attivazione');
        expect(description.textContent).not.toMatch(/compendio|trascina/i);
    });

    it('inglese: niente «drag the spell from the compendium»', () => {
        const description = openWandDetail('en');
        expect(description.querySelectorAll('.rich-description-p').length).toBeGreaterThanOrEqual(4);
        expect(description.textContent).toMatch(/You Cast the Spell at the indicated rank/);
        expect(description.textContent).not.toMatch(/compendium|drag the spell/i);
    });
});
