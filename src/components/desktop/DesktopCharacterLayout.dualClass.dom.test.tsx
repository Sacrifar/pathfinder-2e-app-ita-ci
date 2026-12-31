// @vitest-environment happy-dom
/**
 * Dual Class (Gamemastery Guide p. 192): il Barbaro come seconda classe ha il tasto dell'Ira nella linguetta «Azioni», sul desktop e sul telefono,
 * come il Barbaro prima classe; con la variante spenta no.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { settleSheetPanels, signedOutSheet, unmountSheet } from './sheetPanelTestUtils';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { DesktopCharacterLayout, characterHasImpulses } from './DesktopCharacterLayout';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(signedOutSheet);
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    _resetCharacterStorageForTests();
    window.matchMedia = window.matchMedia ?? ((() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia);
    Element.prototype.scrollIntoView = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await unmountSheet(root);
    container.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
});

function fighterBarbarian(on: boolean): Character {
    const c = createEmptyCharacter();
    return recalculateCharacter({
        ...c, id: 'fighter-barbarian', name: 'Doppia', level: 3,
        classId: getClassIdByName('Fighter')!,
        secondaryClassId: getClassIdByName('Barbarian')!, secondaryClassSpecializationId: 'instinct_fury',
        variantRules: { ...c.variantRules, dualClass: on },
    });
}

async function mountOnActions(character: Character, mobile: boolean) {
    await act(async () => {
        root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
            <DesktopCharacterLayout character={character} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} mobile={mobile} />
        </DiceRollerProvider></LanguageProvider></MemoryRouter>);
    });
    if (mobile) await settleSheetPanels();
    const tab = Array.from(container.querySelectorAll('button, [role="tab"]')).find(b => (b.textContent ?? '').trim() === 'Azioni') as HTMLElement | undefined;
    expect(tab).toBeDefined();
    await act(async () => { tab!.click(); });
}
const hasRageButton = () => Array.from(container.querySelectorAll('button')).some(b => (b.textContent ?? '').trim() === 'Entra in Furia');
/** I pannelli sono caricati in modo pigro (sheetPanels.tsx): aspetta il pannello delle azioni (o il tasto dell'Ira) fino a ~5 s */
async function waitForPanels(): Promise<boolean> {
    for (let i = 0; i < 100; i++) {
        if (hasRageButton() || container.querySelector('.actions-panel, .rage-toggle')) return true;
        await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
    }
    return false;
}

describe('tasto dell\'Ira del Barbaro seconda classe', () => {
    for (const vista of ['desktop', 'classica', 'nuova']) {
        it(`Dedizione senza Instinct Ability — ${vista}: un solo tasto Furia in Azioni`, async () => {
            if (vista === 'classica') localStorage.setItem('pf2e-mobile-ui', 'attuale');
            await mountOnActions(recalculateCharacter({
                ...createEmptyCharacter(), level: 3, classId: getClassIdByName('Fighter')!,
                feats: [{ featId: 'WVU0c8rgcpGSRqSi', level: 2, source: 'class', choices: ['animal'] }],
            }), vista !== 'desktop');
            expect(await waitForPanels()).toBe(true);
            expect(hasRageButton()).toBe(true);
            expect(container.querySelectorAll('.rage-toggle')).toHaveLength(1);
        });
        it(`Guerriero + Barbaro — ${vista}: «Entra in Furia» nella linguetta Azioni`, async () => {
            // Conserva il percorso con le linguette oltre a quello con la barra in basso.
            if (vista === 'classica') localStorage.setItem('pf2e-mobile-ui', 'attuale');
            await mountOnActions(fighterBarbarian(true), vista !== 'desktop');
            expect(await waitForPanels()).toBe(true);
            expect(hasRageButton()).toBe(true);
        });
    }
    it.each(['classica', 'nuova'])('Mago + Comandante — telefono %s: il pannello delle Tattiche nella linguetta Azioni', async vista => {
        if (vista === 'classica') localStorage.setItem('pf2e-mobile-ui', 'attuale');
        const c = createEmptyCharacter();
        const commander = recalculateCharacter({
            ...c, id: 'wizard-commander', name: 'Doppia', level: 1, classId: getClassIdByName('Wizard')!,
            secondaryClassId: getClassIdByName('Commander')!, variantRules: { ...c.variantRules, dualClass: true },
        });
        await mountOnActions(commander, true);
        let found = false;
        for (let i = 0; i < 100 && !found; i++) {
            found = !!container.querySelector('.tactics-panel');
            if (!found) await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
        }
        expect(found).toBe(true);
    });

    it('Mago + Cineticista: la linguetta Impulsi c\'e\' (characterHasImpulses); spenta no', () => {
        const c = createEmptyCharacter();
        const kineticist = (on: boolean) => ({
            ...c, id: 'wizard-kineticist', level: 1, classId: getClassIdByName('Wizard')!,
            secondaryClassId: getClassIdByName('Kineticist')!, variantRules: { ...c.variantRules, dualClass: on },
        });
        expect(characterHasImpulses(kineticist(true))).toBe(true);
        expect(characterHasImpulses(kineticist(false))).toBe(false);
    });

    it('variante spenta, desktop: niente tasto dell\'Ira', async () => {
        await mountOnActions(fighterBarbarian(false), false);
        expect(await waitForPanels()).toBe(true);
        expect(hasRageButton()).toBe(false);
    });
});
