// @vitest-environment happy-dom
/** Il menu «Pietra degli eoni incastonata» del Navimagnete (fix-investiti-2): cosa vede il giocatore e cosa salva */
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types/character';
import { getGear, getSpellById } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { it as dictionary } from '../../../i18n/it';
import { getItemGrantedSpellEntries } from '../../../utils/itemGrantedSpellList';
import { countInvestedItems } from '../../../utils/grantedItemsActive';
import { WayfinderStoneSelect } from './WayfinderStoneSelect';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let saved: Character;

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const entry = (name: string, key: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const found = getGear().find(i => i.name === name)!;
    return { id: found.id, instanceId: key, name, bulk: 0, quantity: 1, invested: true, ...extra } as EquippedItem;
};

const Harness: React.FC<{ initial: Character; host: string }> = ({ initial, host }) => {
    const [character, setCharacter] = useState(initial);
    saved = character;
    return <WayfinderStoneSelect character={character} wayfinder={character.equipment.find(i => i.instanceId === host)!} onCharacterUpdate={next => { saved = next; setCharacter(next); }} />;
};

async function open(equipment: EquippedItem[], host: string) {
    localStorage.setItem('pf2e-language', 'it');
    const initial = { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, equipment } as Character;
    await act(async () => { root.render(<LanguageProvider><Harness initial={initial} host={host} /></LanguageProvider>); });
}
const selects = () => Array.from(container.querySelectorAll<HTMLSelectElement>('[data-testid="wayfinder-stone-select"]'));
const options = (i = 0) => Array.from(selects()[i].options).map(o => o.textContent);
const statuses = () => Array.from(container.querySelectorAll('[data-testid="wayfinder-stone-status"]')).map(p => p.textContent);
const choose = async (value: string, i = 0) => {
    await act(async () => {
        selects()[i].value = value;
        selects()[i].dispatchEvent(new Event('change', { bubbles: true }));
    });
};
const resonant = () => getItemGrantedSpellEntries(saved).map(e => getSpellById(e.spellId)?.name).filter(n => n !== 'Light');

describe('menu della pietra nel Navimagnete', () => {
    it('Navimagnete: un posto, le pietre dell\'inventario; scelta la pietra, il potere risonante compare negli Innati e conta un oggetto solo', async () => {
        await open([entry('Wayfinder', 'wf'), entry('Aeon Stone (Crescent)', 'stone'), entry('Accompaniment Cloak', 'cloak')], 'wf');
        expect(selects()).toHaveLength(1);
        expect(options()).toEqual([dictionary['wayfinder.none'], 'Pietra degli Eoni (Mezzaluna)']);
        expect(resonant()).toEqual(['Phantom Crowd']);
        await choose('stone');
        expect(saved.equipment.find(i => i.instanceId === 'stone')!.affixedTo).toBe('wf');
        expect(statuses()).toEqual([dictionary['wayfinder.status.active']]);
        expect(resonant()).toContain('Forbidding Ward');
        expect(countInvestedItems(saved.equipment)).toBe(2);
        await choose('');
        expect(saved.equipment.find(i => i.instanceId === 'stone')!.affixedTo).toBeUndefined();
        expect(resonant()).not.toContain('Forbidding Ward');
    });

    it('Navimagnete non investito: la riga sotto il menu dice di investirlo', async () => {
        await open([entry('Wayfinder', 'wf', { invested: false }), entry('Aeon Stone (Crescent)', 'stone', { affixedTo: 'wf' })], 'wf');
        expect(statuses()).toEqual([dictionary['wayfinder.status.not-invested']]);
    });

    it('Navimagnete Birisonante: due menu; la pietra scelta nel primo non è offerta nel secondo', async () => {
        await open([entry('Bi-Resonant Wayfinder', 'bi'), entry('Aeon Stone (Crescent)', 'a'), entry('Aeon Stone (Clear Quartz Octagon)', 'b')], 'bi');
        expect(selects()).toHaveLength(2);
        await choose('a', 0);
        expect(options(1)).toEqual([dictionary['wayfinder.none'], 'Pietra degli Eoni (Ottagono di Quarzo Trasparente)']);
        await choose('b', 1);
        expect(resonant()).toEqual(['Forbidding Ward', 'Mending']);
    });

    it('un oggetto che non è un Navimagnete non ha il menu', async () => {
        await open([entry('Wayfinderfinder', 'wff'), entry('Aeon Stone (Crescent)', 'stone')], 'wff');
        expect(container.querySelector('[data-testid="wayfinder-stones"]')).toBeNull();
    });
});
