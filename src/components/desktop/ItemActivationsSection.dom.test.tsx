// @vitest-environment happy-dom
/**
 * Prove di abilità delle attivazioni degli oggetti (Gadget Skates «Acrobazia CD 20», Bracelet of Buoyancy «Atletica CD 17»):
 * un pulsante che tira il d20 con il modificatore del personaggio per quell'abilità; i tiri salvezza restano solo informazione.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { classes, getGear, getWeapons } from '../../data';
import { collectActiveItemActivations } from '../../utils/itemActivations';
import { getRecomposedItemName } from '../../utils/inventoryData';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { calculateSkills } from '../../utils/sheetStats';
import { statContext } from '../../utils/defenseDCs';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => key, language: 'it' }),
}));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

import { ItemActivationsSection } from './ItemActivationsSection';

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    rollDice.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
});

const fighter = classes.find(c => c.name === 'Fighter')!;
const wearing = (name: string): Character => {
    const g = getGear().find(e => e.name === name)!;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 8, equipment: [{ id: g.id, name, bulk: 1, worn: true, invested: true }] } as Character);
};
const mod = (c: Character, id: string) => calculateSkills(c, statContext(c).penalties, statContext(c).armor).find(s => s.id === id)!.modifier;

describe('nome dell’oggetto nelle attivazioni', () => {
    it('scheda vecchia con il nome composto di allora: mostra il nome ricomposto, col grado giusto', () => {
        // la prima arma del catalogo che, impugnata e investita, ha attivazioni qui e non ha già una runa Poderosa superiore sua
        const lookup = (id: string) => getWeapons().find(w => w.id === id);
        const entryOf = (id: string, name: string, runes?: object) => ({ id, instanceId: 'w', name, bulk: 1, invested: true, wielded: { hands: 1 }, ...(runes ? { runes } : {}) });
        const sheet = (id: string, name: string, runes?: object): Character =>
            ({ ...createEmptyCharacter(), classId: fighter.id, level: 16, equipment: [entryOf(id, name, runes)] }) as unknown as Character;
        // (non una bomba: una bomba non ha rune e il suo nome non le porta, Player Core / GM Core; bombNoRunes.test.ts)
        const weapon = getWeapons().find(w => w.group !== 'bomb' && (!w.baseRunes?.strikingRune || w.baseRunes.strikingRune === 'striking')
            && collectActiveItemActivations(sheet(w.id, w.name), lookup, 'it').length > 0)!;
        expect(weapon, 'un’arma con attivazioni').toBeDefined();
        const old = `+2 Colpitore Maggiore ${weapon.nameIt ?? weapon.name}`;
        const c = sheet(weapon.id, old, { potencyRune: 2, strikingRune: 'greaterStriking' });
        act(() => { root.render(<ItemActivationsSection character={c} />); });
        const shown = container.querySelector('.item-activation-group strong')!.textContent;
        expect(shown).toBe(getRecomposedItemName(c.equipment[0], 'it'));
        // la runa si accorda col nome dell'arma trovata («Bastone … Poderoso»)
        expect(shown).toMatch(/ Poderos[oa] Superiore \+2$/);
        expect(shown).not.toContain('Colpitore');
    });
});

describe('tiro di guarigione (QA n263)', () => {
    it('La Levatrice: suggerimento ed etichetta del tiro dicono «Guarigione», non «Danni»', () => {
        const id = [...getGear(), ...getWeapons()].find(e => e.name === 'The Midwife')!.id;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 20, equipment: [{ id, name: 'The Midwife', bulk: 1, worn: true, invested: true, wielded: { hands: 1 } }] } as unknown as Character);
        act(() => { root.render(<ItemActivationsSection character={c} />); });
        const button = [...container.querySelectorAll('button')].find(b => /guarigione/i.test(b.textContent ?? ''));
        expect(button, container.textContent ?? '').toBeTruthy();
        expect(button!.title).toBe('itemAct.healing');
        expect(container.querySelector('button[title="itemAct.damage"]')).toBeNull();
        act(() => { button!.click(); });
        expect(rollDice.mock.calls[0][1]).toMatch(/— itemAct\.healing$/);
    });

    it('Ventaglio Spirituale: «×2» e «metà» solo accanto ai danni, non accanto alla guarigione', () => {
        const id = [...getGear(), ...getWeapons()].find(e => e.name === 'Spirit Fan')!.id;
        const c = recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 20, equipment: [{ id, name: 'Spirit Fan', bulk: 1, worn: true, invested: true, wielded: { hands: 1 } }] } as unknown as Character);
        act(() => { root.render(<ItemActivationsSection character={c} />); });
        const rows = [...container.querySelectorAll('.item-activation-roll')];
        const buttonsOf = (title: string) => rows.find(row => row.querySelector(`button[title="${title}"]`))!.querySelectorAll('button').length;
        expect(buttonsOf('itemAct.healing')).toBe(1);
        expect(buttonsOf('itemAct.damage')).toBe(3);
    });
});

describe('prove di abilità del portatore nelle attivazioni', () => {
    it('Gadget Skates: «Acrobazia CD 20» tira 1d20 con il modificatore di Acrobazia', () => {
        const c = wearing('Gadget Skates');
        act(() => { root.render(<ItemActivationsSection character={c} />); });
        const button = [...container.querySelectorAll('button')].find(b => /Acrobazia/.test(b.textContent ?? '') && /20/.test(b.textContent ?? ''));
        expect(button, container.textContent ?? '').toBeTruthy();
        act(() => { button!.click(); });
        expect(rollDice).toHaveBeenCalledTimes(1);
        const m = mod(c, 'acrobatics');
        expect(rollDice.mock.calls[0][0]).toBe(`1d20${m >= 0 ? '+' : ''}${m}`);
        expect(rollDice.mock.calls[0][1]).toContain('itemAct.dc 20');
    });

    it('Bracelet of Buoyancy: «Atletica CD 17» è la prova di un\'altra creatura (chi ti tira sotto): chip informativo, nessun tiro', () => {
        const c = wearing('Bracelet of Buoyancy');
        act(() => { root.render(<ItemActivationsSection character={c} />); });
        expect(container.textContent).toMatch(/Atletica/);
        expect([...container.querySelectorAll('button')].some(b => /Atletica/.test(b.textContent ?? ''))).toBe(false);
        expect(rollDice).not.toHaveBeenCalled();
    });
});
