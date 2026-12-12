// @vitest-environment happy-dom
/**
 * Classe Doppia: la finestra di classe della SECONDA classe si apre sulla sua vista (la seconda classe come classe, con la sua
 * specializzazione e, se incanta, il suo blocco) e quello che cambia torna al personaggio (secondaryClassModalView).
 * Le finestre vere sono sostituite da segnaposti che mostrano il personaggio ricevuto e scrivono un campo.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

type StubProps = { character: Character; onCharacterUpdate: (c: Character) => void };
const stub = (name: string) => ({ character, onCharacterUpdate }: StubProps) => (
    <div data-testid={`stub-${name}`} data-class={character.classId} data-spec={String(character.classSpecializationId ?? '')}
        data-tradition={character.spellcasting?.tradition ?? ''}>
        <button data-testid={`write-${name}`} onClick={() => onCharacterUpdate({ ...character, deityId: 'deity-sarenrae' })}>write</button>
    </div>
);
vi.mock('./lazyComponents', async importOriginal => ({
    ...(await importOriginal<object>()),
    ClericModal: stub('cleric'), WizardModal: stub('wizard'), BarbarianModal: stub('barbarian'),
}));

let container: HTMLDivElement;
let root: Root;
type Mod = {
    ClassModalHost: typeof import('./ClassModalHost').ClassModalHost;
    getAvailableClassModals: typeof import('./ClassModalHost').getAvailableClassModals;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    dual: (first: string, second: string, extra?: Partial<Character>) => Character;
    getClassIdByName: (n: string) => string | undefined;
};
let m: Mod;

beforeAll(async () => {
    const host = await import('./ClassModalHost');
    const lang = await import('../../hooks/useLanguage');
    const types = await import('../../types');
    const meta = await import('../../data/classMetadata');
    const { recalculateCharacter } = await import('../../utils/characterRecalculator');
    const { initializeSpellcastingForClass } = await import('../../utils/spellcastingInitializer');
    const dual = (first: string, second: string, extra: Partial<Character> = {}) => {
        const c = types.createEmptyCharacter();
        return recalculateCharacter(initializeSpellcastingForClass({
            ...c, id: 'pg', level: 3, classId: meta.getClassIdByName(first)!, secondaryClassId: meta.getClassIdByName(second)!,
            variantRules: { ...c.variantRules, dualClass: true }, ...extra,
        }));
    };
    m = { ClassModalHost: host.ClassModalHost, getAvailableClassModals: host.getAvailableClassModals, LanguageProvider: lang.LanguageProvider, dual, getClassIdByName: meta.getClassIdByName };
}, 300_000);

beforeEach(() => {
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'it'); } catch { /* nessun localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
});

async function open(character: Character, onCharacterUpdate: (c: Character) => void, label?: string) {
    await act(async () => {
        root.render(<m.LanguageProvider><m.ClassModalHost character={character} isOpen onClose={() => undefined} onCharacterUpdate={onCharacterUpdate} /></m.LanguageProvider>);
    });
    if (label) {
        const button = [...container.querySelectorAll('button')].find(b => b.textContent === label)!;
        expect(button, `bottone ${label}`).toBeTruthy();
        await act(async () => { button.click(); });
    }
    await act(async () => { await Promise.resolve(); });
}

describe('Classe Doppia: finestra di classe della seconda classe', () => {
    it('elenco: la finestra della seconda classe solo con la Classe Doppia accesa', () => {
        const c = m.dual('Wizard', 'Cleric');
        expect(m.getAvailableClassModals(c).map(e => [e.key, !!e.secondClass])).toEqual([['wizard', false], ['cleric', true]]);
        const off = { ...c, variantRules: { ...c.variantRules, dualClass: false } };
        expect(m.getAvailableClassModals(off).map(e => e.key)).toEqual(['wizard']);
    });

    it('Mago + Chierico: la finestra del Chierico vede il Chierico con la sua dottrina e il suo blocco; i cambiamenti tornano al Mago', async () => {
        const c = m.dual('Wizard', 'Cleric', { secondaryClassSpecializationId: 'doctrine_warpriest' });
        const updates: Character[] = [];
        await open(c, u => updates.push(u), 'Chierico');
        const stubEl = container.querySelector('[data-testid="stub-cleric"]') as HTMLElement;
        expect(stubEl.dataset.class).toBe(m.getClassIdByName('Cleric'));
        expect(stubEl.dataset.spec).toBe('doctrine_warpriest');
        expect(stubEl.dataset.tradition).toBe('divine');
        await act(async () => { (container.querySelector('[data-testid="write-cleric"]') as HTMLElement).click(); });
        const back = updates.at(-1)!;
        expect(back.classId).toBe(m.getClassIdByName('Wizard'));
        expect(back.secondaryClassId).toBe(m.getClassIdByName('Cleric'));
        expect(back.classSpecializationId).toBe(c.classSpecializationId);
        expect(back.secondaryClassSpecializationId).toBe('doctrine_warpriest');
        expect(back.spellcasting?.tradition).toBe('arcane');
        expect(back.secondarySpellcasting?.tradition).toBe('divine');
        expect(back.deityId).toBe('deity-sarenrae');
    });

    it('Mago + Barbaro (non incantatore): la finestra del Barbaro vede il Barbaro; il blocco del Mago resta com\'è', async () => {
        const c = m.dual('Wizard', 'Barbarian', { secondaryClassSpecializationId: 'instinct_fury' });
        const updates: Character[] = [];
        await open(c, u => updates.push(u), 'Barbaro');
        const stubEl = container.querySelector('[data-testid="stub-barbarian"]') as HTMLElement;
        expect(stubEl.dataset.class).toBe(m.getClassIdByName('Barbarian'));
        expect(stubEl.dataset.spec).toBe('instinct_fury');
        await act(async () => { (container.querySelector('[data-testid="write-barbarian"]') as HTMLElement).click(); });
        const back = updates.at(-1)!;
        expect(back.classId).toBe(m.getClassIdByName('Wizard'));
        expect(back.secondaryClassSpecializationId).toBe('instinct_fury');
        expect(back.spellcasting?.tradition).toBe('arcane');
        expect(back.deityId).toBe('deity-sarenrae');
    });

    it('la finestra della prima classe vede il personaggio com\'è', async () => {
        const c = m.dual('Wizard', 'Cleric');
        await open(c, () => undefined, 'Mago');
        expect((container.querySelector('[data-testid="stub-wizard"]') as HTMLElement).dataset.class).toBe(m.getClassIdByName('Wizard'));
    });
});
