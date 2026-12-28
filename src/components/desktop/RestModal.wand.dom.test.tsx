// @vitest-environment happy-dom
/**
 * Fix QA giro H (riga 41): il pulsante «Take Long Rest» del modale di riposo restituisce una bacchetta con l'uso del giorno e il sovraccarico azzerati (lancio speso 0/1 → 1/1);
 * una bacchetta rotta resta rotta. Provato sul percorso vero del pulsante, non sulla funzione presa da sola.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getGear, getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getItemGrantedSpellEntries, overchargeWand, spendItemGrantedSpell } from '../../utils/itemGrantedSpellList';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn<(c: Character) => void>();

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    onUpdate.mockClear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const NAME = 'Wand of Widening (3rd-Rank Spell)';
const castWand = (): { character: Character; key: string } => {
    const base = recalculateCharacter({
        ...createEmptyCharacter(), id: 'pg-riposo-bacchetta', level: 10, classId: getClassIdByName('Wizard')!,
        equipment: [{ id: getGear().find(g => g.name === NAME)!.id, instanceId: 'wand-1', name: NAME, bulk: 0, quantity: 1, wand: { spellId: getSpells().find(s => s.name === 'Fireball')!.id } }],
    } as Character);
    const entry = getItemGrantedSpellEntries(base)[0];
    return { character: spendItemGrantedSpell(base, entry.castItemKey!, entry.spellId), key: entry.castItemKey! };
};

const longRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    expect(btn, 'pulsante del riposo lungo').toBeTruthy();
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls.at(-1)![0];
};

describe('«Take Long Rest» e la bacchetta', () => {
    it('lancio speso (0/1): dopo il riposo lungo la riga torna a 1/1 e il sovraccarico del giorno è azzerato', async () => {
        const { character, key } = castWand();
        expect(getItemGrantedSpellEntries(character)[0].castsLeft).toBe(0);
        const over = overchargeWand(character, key).character;
        const rested = await longRest(over);
        expect(getItemGrantedSpellEntries(rested)[0]).toMatchObject({ castsLeft: 1, wand: { overcharged: false, checkPending: false } });
        expect(rested.equipment[0].grantedSpellCasts).toBeUndefined();
    });
    it('solo il lancio speso (senza sovraccarico): 0/1 → 1/1', async () => {
        const { character } = castWand();
        const rested = await longRest(character);
        expect(getItemGrantedSpellEntries(rested)[0].castsLeft).toBe(1);
    });
});
