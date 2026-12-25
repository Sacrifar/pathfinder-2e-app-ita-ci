// @vitest-environment happy-dom
/**
 * Lotto H8: il dettaglio dell'incantesimo aperto dalla riga di una Wand of Widening mostra l'area GIÀ ampliata (Palla di Fuoco: esplosione di 20 ft → 25 ft, in italiano 6 m → 7,5 m)
 * con il nome della bacchetta; il dettaglio aperto da un altro punto (uno slot) resta con l'area normale.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getGear, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { SpellsPanel } from './SpellsPanel';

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

const WAND = 'Wand of Widening (3rd-Rank Spell)';
const caster = (): Character => {
    const base = createEmptyCharacter();
    return recalculateCharacter({
        ...base, id: 'pg-wand-detail', level: 10, classId: getClassIdByName('Wizard')!,
        spellcasting: { ...base.spellcasting!, proficiency: 'trained', spellcastingType: 'prepared', keyAbility: 'int', tradition: 'arcane', knownSpells: [] },
        equipment: [{ id: getGear().find(g => g.name === WAND)!.id, instanceId: 'wand-1', name: WAND, bulk: 0, quantity: 1, wand: { spellId: getSpells().find(s => s.name === 'Fireball')!.id } }],
    } as Character);
};

describe.each([['en', '25-foot burst', '20-foot burst'], ['it', '7,5 m', '6 m']] as const)('dettaglio dalla bacchetta, lingua %s', (lang, widened, plain) => {
    it(`la riga della bacchetta apre il dettaglio con l'area «${widened}» e il nome della bacchetta`, async () => {
        localStorage.setItem('pf2e-language', lang);
        await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={caster()} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
        const tab = Array.from(container.querySelectorAll('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? '')) as HTMLElement;
        await act(async () => { tab.click(); });
        // la bacchetta non si investe: l'intestazione della sezione non dice «investiti» (fix QA giro H, riga 43)
        const heading = container.querySelector('.item-granted-spells h4')!.textContent ?? '';
        expect(heading).toBe(lang === 'it' ? 'Concessi da oggetti' : 'Granted by items');
        const row = container.querySelector('.item-granted-spells .spell-row') as HTMLElement;
        expect(row, 'riga della bacchetta').toBeTruthy();
        await act(async () => { row.click(); });
        const modal = container.querySelector('.modal-overlay');
        expect(modal, 'dettaglio aperto').toBeTruthy();
        const area = modal!.querySelector('[data-testid="spellshape-area"]');
        expect(area, 'area ampliata nel dettaglio').toBeTruthy();
        expect(area!.textContent).toContain(widened);
        expect(area!.getAttribute('title')).toContain(WAND);
        expect(area!.getAttribute('title')).toContain(plain);
    });
});
