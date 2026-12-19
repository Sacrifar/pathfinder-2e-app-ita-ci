// @vitest-environment happy-dom
/**
 * CC-11 (QA2-02): la variante «coro» (choral) di Angel Form si raggiunge dall'interfaccia: nel selettore «Variante» (3 voci: Deva Monadico, Deva Movanico e
 * «Angel Form», tutte [legacy]) la terza ha un secondo selettore a 4 voci (balisse, coro, kuribu, tennin); scegliendo «coro» e premendo «Attiva» la forma parte
 * con la scelta `angel-form: choral` e il suo Colpo (piercing-hymn) compare. Pragma valido solo per questo file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import type { Character } from '../../types/character';
import { BattleFormTab } from './BattleFormTab';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k, language: 'en' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn() }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ANGEL_FORM_SPELL = 'E3zIZ4pjlOuWeGRz'; // Foundry _id of the spell (rank 7)

let container: HTMLDivElement;
let root: Root;
const onUpdate = vi.fn();

const caster = (): Character => ({
    ...createEmptyCharacter(), level: 15,
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
    hitPoints: { current: 20, max: 20, temporary: 0 },
    spellcasting: { ...(createEmptyCharacter().spellcasting ?? {}), knownSpells: [ANGEL_FORM_SPELL] },
} as unknown as Character);

const selectByLabel = (labelText: string) => Array.from(container.querySelectorAll('.battle-form-picker label')).find(l => l.textContent?.startsWith(labelText))?.querySelector('select') as HTMLSelectElement | undefined;
const setSelect = async (select: HTMLSelectElement, value: string) => act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new Event('change', { bubbles: true }));
});

beforeEach(() => {
    onUpdate.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

describe('BattleFormTab: Angel Form, la variante coro dal selettore', () => {
    it('famiglia Angel Form: 3 voci in «Variante»; la terza mostra il selettore a 4 voci con «Choral»; Attiva parte con angel-form: choral', async () => {
        await act(async () => { root.render(<BattleFormTab character={caster()} onCharacterUpdate={onUpdate} />); });
        const family = selectByLabel(en['battleForm.family'])!;
        await setSelect(family, 'Angel Form');
        const variant = selectByLabel(en['battleForm.variant'])!;
        expect(variant, 'il selettore Variante c\'e\' (la famiglia ha 3 forme)').toBeDefined();
        const options = Array.from(variant.options);
        expect(options).toHaveLength(3);
        // con la prima voce (Deva Monadico, il default) non ci sono scelte: e' qui che il «coro» sembra mancare
        expect(container.querySelectorAll('.battle-form-picker select').length).toBeLessThan(5);
        const plain = options.find(o => !/Deva/.test(o.textContent ?? ''))!;
        expect(plain.textContent).toMatch(/Angel Form/);
        await setSelect(variant, plain.value);
        const choice = Array.from(container.querySelectorAll<HTMLSelectElement>('.battle-form-picker select')).find(s => Array.from(s.options).some(o => o.value === 'choral'))!;
        expect(choice, 'compare il selettore della scelta').toBeDefined();
        expect(Array.from(choice.options).map(o => o.value)).toEqual(['balisse', 'choral', 'kuribu', 'tennin']);
        await setSelect(choice, 'choral');
        const activate = container.querySelector<HTMLButtonElement>('.battle-form-picker button.btn-primary')!;
        expect(activate.disabled).toBe(false);
        await act(async () => { activate.click(); });
        expect(onUpdate).toHaveBeenCalledTimes(1);
        const updated = onUpdate.mock.calls[0][0] as Character;
        expect(updated.battleForm?.choices).toEqual({ 'angel-form': 'choral' });
        // e la forma attiva ha il Colpo del coro (l'inno)
        await act(async () => { root.render(<BattleFormTab character={updated} onCharacterUpdate={onUpdate} />); });
        expect(container.querySelector('[data-strike="piercing-hymn"]')).not.toBeNull();
    });
});
