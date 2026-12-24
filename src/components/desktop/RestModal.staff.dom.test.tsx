// @vitest-environment happy-dom
/**
 * Bastoni: il pulsante «Take Long Rest» (la preparazione giornaliera, GM Core «Preparing a Staff»: «If the charges aren't used within 24 hours, they're lost») restituisce
 * un bastone non più preparato, senza cariche spese né cariche extra, e lo slot speso per le cariche extra è tornato libero con tutti gli altri. Provato sul percorso vero del pulsante.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getWeapons } from '../../data/pf2e-loader';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { initializeSpellcastingForClass } from '../../utils/spellcastingInitializer';
import { getStaffViews, prepareStaff, spendStaffCast } from '../../utils/staves';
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

const NAME = 'Staff of Fire (Greater)';
const KEY = 'staff-1';
const usedStaff = (): Character => {
    const staff = getWeapons().find(w => w.name === NAME)!;
    const base = recalculateCharacter(initializeSpellcastingForClass({
        ...createEmptyCharacter(), id: 'pg-riposo-bastone', level: 5, classId: getClassIdByName('Wizard')!,
        equipment: [{ id: staff.id, instanceId: KEY, name: NAME, bulk: 1, quantity: 1 }],
    } as Character));
    // un Fireball preparato nello slot di 3° rango: lo si spende per le cariche extra (6 cariche), poi si lancia Palla di Fuoco (3)
    const withSlot = { ...base, spellcasting: { ...base.spellcasting!, preparedSlots: { 3: [{ spellId: 'fireball-prepared' }] } } } as Character;
    const prepared = prepareStaff(withSlot, KEY, 3);
    const fireball = getStaffViews(prepared)[0].rows.find(r => r.spell.name === 'Fireball')!;
    return spendStaffCast(prepared, KEY, fireball.spellId, 3);
};

const longRest = async (c: Character) => {
    await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={() => {}} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
    const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
    expect(btn, 'pulsante del riposo lungo').toBeTruthy();
    await act(async () => { btn.click(); });
    return onUpdate.mock.calls.at(-1)![0];
};

describe('«Take Long Rest» e il bastone', () => {
    it('preparato con lo slot extra e usato (3/6, slot 3° speso): dopo il riposo non è preparato, senza stato salvato e lo slot è libero', async () => {
        const before = usedStaff();
        expect(getStaffViews(before)[0]).toMatchObject({ prepared: true, max: 6, left: 3 });
        expect(before.spellcasting!.spellSlots[3].used).toBe(1);
        const rested = await longRest(before);
        expect(rested.equipment[0].staff).toBeUndefined();
        expect(getStaffViews(rested)[0]).toMatchObject({ prepared: false, max: 0, left: 0 });
        expect(rested.spellcasting!.spellSlots[3].used).toBe(0);
    });
});
