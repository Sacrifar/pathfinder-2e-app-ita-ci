// @vitest-environment happy-dom
/**
 * BattleFormTab: il selettore dell'incremento di gittata di un Colpo a distanza della forma cambia i tre bottoni di attacco (la penalita' di gittata si somma a
 * ognuno, MAP compresa) e il nome del tiro. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import type { Character } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { activateBattleForm } from '../../utils/battleFormState';
import { BattleFormTab } from './BattleFormTab';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k, language: 'en' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

/** Mago di livello 11 con la forma data attiva (nome Foundry, scelte) */
const withForm = (name: string, rank: number | undefined, choices?: Record<string, string>, level = 11): Character => {
    const def = getBattleForms().find(f => f.name === name)!;
    const base = {
        ...createEmptyCharacter(), level,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        hitPoints: { current: 20, max: 20, temporary: 0 },
    } as unknown as Character;
    return activateBattleForm(base, { formId: def.id, ...(rank !== undefined ? { rank } : {}), ...(choices ? { choices } : {}) });
};

async function open(character: Character): Promise<void> {
    await act(async () => { root.render(<BattleFormTab character={character} onCharacterUpdate={() => undefined} />); });
}
const strikeEl = (slug: string) => container.querySelector<HTMLElement>(`[data-strike="${slug}"]`)!;
const buttons = (slug: string) => Array.from(strikeEl(slug).querySelectorAll<HTMLButtonElement>('.battle-form-strike-buttons button'));
const attackTexts = (slug: string) => buttons(slug).slice(0, 3).map(b => b.textContent);
async function pick(slug: string, increment: number): Promise<void> {
    const select = strikeEl(slug).querySelector<HTMLSelectElement>('.battle-form-strike-range select')!;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, String(increment));
        select.dispatchEvent(new Event('change', { bubbles: true }));
    });
}
const signed = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

describe('BattleFormTab: scelta dell\'incremento di gittata del Colpo a distanza', () => {
    beforeEach(() => {
        rollDice.mockReset();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('ragnatela (non agile): al 3° incremento (−4) attacco, −5 e −10 scendono tutti di 4 e il tiro porta l\'etichetta; il Colpo corpo a corpo non cambia', async () => {
        await open(withForm('Insect Form (Spider)', 3));
        const first = attackTexts('web');
        const base = Number(/([+-]\d+)$/.exec(first[0]!)![1]);
        expect(first).toEqual([`${en['battleForm.attack']} ${signed(base)}`, signed(base - 5), signed(base - 10)]);
        const fangsBefore = attackTexts('fangs');
        await pick('web', 3);
        expect(attackTexts('web')).toEqual([`${en['battleForm.attack']} ${signed(base - 4)}`, signed(base - 4 - 5), signed(base - 4 - 10)]);
        expect(attackTexts('fangs')).toEqual(fangsBefore);
        await act(async () => { buttons('web')[0].click(); });
        expect(rollDice).toHaveBeenCalledTimes(1);
        expect(rollDice.mock.calls[0][0]).toBe(`1d20${signed(base - 4)}`);
        expect(rollDice.mock.calls[0][1]).toContain(`(${en['weapons.rangeIncrementShort']} 3)`);
        // al 1° incremento nessuna penalita' e nessuna etichetta
        await pick('web', 1);
        expect(attackTexts('web')[0]).toBe(`${en['battleForm.attack']} ${signed(base)}`);
        rollDice.mockClear();
        await act(async () => { buttons('web')[0].click(); });
        expect(rollDice.mock.calls[0][1]).not.toContain(en['weapons.rangeIncrementShort']);
    });

    it('un Colpo con la sola gittata massima (Angel Form, coro: piercing hymn) non ha il selettore e i bottoni non cambiano', async () => {
        await open(withForm('Angel Form', undefined, { 'angel-form': 'choral' }, 19));
        expect(strikeEl('piercing-hymn').querySelector('select')).toBeNull();
        expect(strikeEl('piercing-hymn').textContent).toContain('Range 90 ft (no range increments)');
    });

    it('il separatore tra la frase dell\'incremento e la scelta (riga a capo senza che le frasi si attacchino)', async () => {
        await open(withForm('Insect Form (Spider)', 3));
        const row = strikeEl('web').querySelector('.battle-form-strike-range')!;
        expect(row.textContent).toMatch(/\(max 120 ft\) · /);
    });
});
