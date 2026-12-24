import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { ReactElement, ReactNode } from 'react';
import { FreeDiceRoller } from './FreeDiceRoller';

const rollDice = vi.fn();
const clearRolls = vi.fn();
let openState = false;
const setOpen = vi.fn((v: boolean | ((o: boolean) => boolean)) => {
    openState = typeof v === 'function' ? v(openState) : v;
});

vi.mock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    return {
        ...actual,
        default: actual,
        useState: () => [openState, setOpen],
        useEffect: vi.fn(),
        useRef: () => ({ current: null }),
    };
});
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice, clearRolls }) }));
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => k }) }));

// Import statico: con isolate:false src/testSetup.ts rivaluta da solo i moduli UI prima di un file con vi.mock,
// quindi i mock di react/hook arrivano anche se il componente era gia' in cache per un file precedente.

type El = ReactElement<{ children?: ReactNode; onClick?: () => void; className?: string }>;

function collect(node: ReactNode, out: El[] = []): El[] {
    if (Array.isArray(node)) node.forEach(n => collect(n, out));
    else if (node && typeof node === 'object' && 'props' in node) {
        out.push(node as El);
        collect((node as El).props.children, out);
    }
    return out;
}

describe('FreeDiceRoller', () => {
    beforeEach(() => {
        openState = false; rollDice.mockClear(); clearRolls.mockClear(); setOpen.mockClear();
    });

    it('chiuso: mostra solo il pulsante d20', () => {
        const els = collect(FreeDiceRoller({}));
        expect(els.filter(e => e.props.className === 'free-dice-roller__die')).toHaveLength(0);
        expect(els.some(e => e.props.className === 'free-dice-roller__toggle')).toBe(true);
    });

    it('aperto: 6 dadi, click su d8 chiama rollDice(1d8) e chiude', () => {
        openState = true;
        const dice = collect(FreeDiceRoller({})).filter(e => e.props.className === 'free-dice-roller__die');
        expect(dice).toHaveLength(6);
        dice[2].props.onClick?.();
        expect(rollDice).toHaveBeenCalledWith('1d8', 'd8');
        expect(openState).toBe(false);
    });
});
