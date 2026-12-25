// @vitest-environment happy-dom
/**
 * Il selettore aperto dalla riga di un bastone o di un oggetto personalizzato: la riga gli dice come ritrovarsi quando la creatura arriva,
 * e il selettore resta aperto (con il suo messaggio) anche se con quell'oggetto sparisce tutta la sezione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getGear, getSpells, getWeapons } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../utils/customItems';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getStaffDefinition, prepareStaff } from '../../utils/staves';

type StubProps = { character: Character; lockSpell?: boolean; sourceStillThere?: (c: Character) => boolean };
let captured: StubProps | null = null;
vi.mock('./SummonPickerModal', () => ({
    SummonPickerModal: (props: StubProps) => { captured = props; return <div data-testid="summon-modal-stub" />; },
}));

import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let replace: (c: Character) => void;

function Harness({ initial }: { initial: Character }) {
    const [c, setC] = useState(initial);
    replace = setC;
    return <SpellsPanel character={c} onCharacterUpdate={setC} />;
}
const render = async (node: ReactNode) => {
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider>{node}</DiceRollerProvider></LanguageProvider>); });
};
const click = async (el: Element) => { await act(async () => { (el as HTMLElement).click(); }); };

beforeEach(() => {
    captured = null;
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const druid = (...equipment: EquippedItem[]): Character =>
    recalculateCharacter(initializeSpellcastingForClass({ ...createEmptyCharacter(), classId: getClassIdByName('Druid')!, level: 5, equipment } as Character));
const staff = (): Character => {
    const found = [...getGear(), ...getWeapons()].find(i => getStaffDefinition(i.id)?.spells.some(s => s.spell.name === 'Summon Animal'))!;
    return prepareStaff(druid({ id: found.id, instanceId: 'staff', name: found.name, bulk: 0, quantity: 1, wielded: { hands: 1 } } as EquippedItem), 'staff');
};
const custom = (): Character => druid({ ...createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Collana',
    grantedSpells: [{ spellId: getSpells().find(s => s.name === 'Summon Animal')!.id, rank: 3, frequency: 'once-per-day' }] }), worn: true });

describe('selettore aperto dalla riga di un oggetto', () => {
    it.each([['bastone', staff, '[data-testid="staff-summon"]'], ['oggetto personalizzato', custom, '.spell-summon-btn']] as const)(
        '%s: la riga dà il suo controllo, e tolto l\'oggetto il selettore resta aperto', async (_name, build, button) => {
            const c = build();
            await render(<Harness initial={c} />);
            await click(Array.from(container.querySelectorAll('.subtab-btn')).find(b => (b.textContent ?? '').includes('innati'))!);
            await click(container.querySelector(button)!);
            const removed = recalculateCharacter({ ...c, equipment: [] });
            expect([captured?.sourceStillThere?.(c), captured?.sourceStillThere?.(removed)]).toEqual([true, false]);
            await act(async () => { replace(removed); });
            expect(container.querySelector('[data-testid="summon-modal-stub"]')).toBeTruthy();
        });

    it('il selettore vero usa il controllo della riga: se dice di no, niente creatura e «L\'oggetto non è più disponibile.»', async () => {
        const { SummonPickerModal } = await vi.importActual<typeof import('./SummonPickerModal')>('./SummonPickerModal');
        const onUpdate = vi.fn();
        await render(<SummonPickerModal character={druid()} onCharacterUpdate={onUpdate} onClose={() => undefined}
            initialSpellSlug="summon-animal" initialRank={1} lockSpell lockRank sourceStillThere={() => false} />);
        const until = async (selector: string) => {
            for (let i = 0; i < 600 && !document.querySelector(selector); i++) await act(async () => { await new Promise(r => setTimeout(r, 50)); });
            return document.querySelector(selector)!;
        };
        await click(await until('button.summon-picker-item'));
        await click(document.querySelector('.modal-btn-primary')!);
        expect((await until('.summon-picker-error')).textContent).toBe('L\'oggetto non è più disponibile.');
        expect(onUpdate).not.toHaveBeenCalled();
    }, 60_000);
});
