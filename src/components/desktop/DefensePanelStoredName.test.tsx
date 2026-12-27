import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getArmor, getShields } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getInventoryItemName } from '../../utils/inventoryData';
import { DefensePanel } from './DefensePanel';

/* Il nome salvato sulla voce dello zaino è inglese, come quello di ogni altra voce (alcuni punti lo mostrano così com'è): Difesa,
 * inventario e stampa lo ricompongono nella lingua della scheda. Con il grado della runa scritto per esteso, salvarlo nella lingua
 * dell'interfaccia avrebbe dato «Steel Shield (Rinforzante Moderata)». */

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value: () => undefined });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    delete (Object.prototype as { focus?: unknown }).focus;
    vi.unstubAllGlobals();
});

const textOf = (n: FakeNode): string => (n.childNodes.length === 0 ? n.textContent ?? '' : n.childNodes.map(textOf).join(''));
const hasClass = (r: FakeRoot, n: FakeNode, cls: string) => String(r.props(n).className ?? '').split(' ').includes(cls);
const inside = (n: FakeNode | null, parent: FakeNode): boolean => !!n && (n === parent || inside(n.parentNode, parent));
const click = (r: FakeRoot, node: FakeNode) => act(() => {
    (r.props(node).onClick as (e: unknown) => void)({ stopPropagation: () => undefined, preventDefault: () => undefined });
});

const shield = () => getShields().find(s => s.name === 'Steel Shield')!;
const armor = () => getArmor().find(a => a.name === 'Chain Mail')!;

const wearing = (): Character => {
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 14 } as Character);
    const entry = (item: { id: string; name: string; bulk: number | string }, instanceId: string, runes: object) =>
        ({ id: item.id, instanceId, name: item.name, bulk: item.bulk, invested: false, worn: false, runes }) as unknown as EquippedItem;
    return {
        ...base,
        currency: { pp: 0, gp: 100000, sp: 0, cp: 0 },
        equipment: [entry(shield(), 'sh', { reinforcingRune: 3 }), entry(armor(), 'ar', { resilientRune: 2 })],
        equippedShield: shield().id, equippedShieldInstanceId: 'sh', shieldState: { currentHp: 20, raised: false },
        equippedArmor: armor().id, equippedArmorInstanceId: 'ar',
    };
};

/** Preme un pulsante del riquadro (0 armatura, 1 scudo) e, se c'è una finestra aperta, il suo «Salva senza pagare» */
const run = (slotIndex: 0 | 1, buttonClass: 'options-btn' | 'stow-btn'): Character => {
    const saved: Character[] = [];
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider><DiceRollerProvider><DefensePanel character={wearing()} ac={20} onCharacterUpdate={c => saved.push(c)} /></DiceRollerProvider></LanguageProvider>);
    const slot = r.find('div').filter(n => hasClass(r, n, 'equipment-slot'))[slotIndex];
    click(r, r.find('button').find(b => hasClass(r, b, buttonClass) && inside(b, slot))!);
    if (buttonClass === 'options-btn') {
        const save = r.find('button').find(b => textOf(b).includes('Salva senza pagare'))!;
        expect(save, 'pulsante «Salva senza pagare»').toBeDefined();
        click(r, save);
    }
    return saved.at(-1)!;
};
const entryOf = (c: Character, instanceId: string) => c.equipment!.find(e => e.instanceId === instanceId)!;

describe('nome salvato di armatura e scudo con le rune, interfaccia in italiano', () => {
    it.each(['options-btn', 'stow-btn'] as const)('scudo (%s): salvato in inglese, mostrato in italiano', button => {
        const entry = entryOf(run(1, button), 'sh');
        expect(entry.name).toBe('Steel Shield (Moderate Reinforcing)');
        expect(getInventoryItemName(entry, 'it')).toBe(`${shield().nameIt} (Rinforzante Moderata)`);
    });

    it.each(['options-btn', 'stow-btn'] as const)('armatura (%s): salvata in inglese, mostrata in italiano', button => {
        const entry = entryOf(run(0, button), 'ar');
        expect(entry.name).toBe('Greater Resilient Chain Mail');
        expect(getInventoryItemName(entry, 'it')).toBe(`${armor().nameIt} (Resiliente Superiore)`);
    });
});
