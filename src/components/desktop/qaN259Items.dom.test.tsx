// @vitest-environment happy-dom
/**
 * QA n259, fuori lista 1, 2, 3 e 8: quello che il giocatore vede nel dettaglio dello zaino (livello, nome «Grande»), nelle opzioni dell'arma
 * (prezzo ×2 dell'arma Grande, uguale a vendita e «Compra») e nelle opzioni dello scudo (niente sezione di rune di proprietà).
 */
import { act } from 'react';
import type React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { getShields, getWeapons } from '../../data/pf2e-loader';
import { getItemUnitPriceGp } from '../../utils/sellItems';
import { GearPanel } from './GearPanel';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';

vi.mock('../../services/gmSession', () => ({
    shareSessionRoll: vi.fn(), MAX_COIN_GIFT_RECIPIENTS: 5, activeSession: () => null, sendSessionCoinGifts: vi.fn(), watchMembers: () => () => undefined,
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
afterEach(() => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
    localStorage.clear();
});

const mount = (element: React.ReactElement) => {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
};

const noop = () => {};
const rich = () => ({ ...createEmptyCharacter(), level: 3, currency: { pp: 100000, gp: 0, sp: 0, cp: 0 } }) as Character;
const sword = () => getWeapons().find(w => w.name === 'Longsword')!;
const swordEntry = (extra: object = {}) => ({ id: sword().id, instanceId: 's1', name: sword().name, bulk: 1, ...extra }) as unknown as EquippedItem;

const optionTexts = () => Array.from(document.body.querySelectorAll('option')).map(o => o.textContent ?? '');
const click = (element: Element) => act(() => { (element as HTMLElement).click(); });
const choose = (select: HTMLSelectElement, value: string) => act(() => {
    Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new window.Event('change', { bubbles: true }));
});
const materialSelect = () => Array.from(document.body.querySelectorAll('select')).find(s => s.querySelector('option[value="coldIron"]'))!;

describe('QA n259: dettaglio dell\'arma nello zaino', () => {
    const openDetail = (item: EquippedItem) => {
        mount(<GearPanel character={{ ...rich(), equipment: [item] }} onAddGear={noop} onCharacterUpdate={noop} />);
        click(document.body.querySelector('.gear-item')!);
        return document.body.textContent ?? '';
    };

    it('ferro freddo basso con Colpo Potente: «Livello 4», non «Livello 0»', () => {
        const text = openDetail(swordEntry({ runes: { potencyRune: 1, strikingRune: 'striking' }, customization: { material: 'coldIron', materialGrade: 'low' } }));
        expect(text).toContain('Livello 4');
        expect(text).not.toContain('Livello 0');
    });

    it('arma Grande: la riga e il titolo dicono «Grande»', () => {
        const text = openDetail(swordEntry({ customization: { isLarge: true } }));
        expect(document.body.querySelector('.gear-name')!.textContent).toContain(`${sword().nameIt} Grande`);
        expect(text.split(`${sword().nameIt} Grande`).length - 1).toBeGreaterThanOrEqual(2);
    });
});

describe('QA n259: opzioni di un\'arma Grande', () => {
    it('materiale e grado mostrano il prezzo a cui l\'arma viene poi venduta (88 mo, non 44)', () => {
        mount(<WeaponOptionsModal character={rich()} weapon={sword()} equippedWeapon={swordEntry()} onClose={noop} onSave={noop} onBuyRunes={noop} />);
        expect(optionTexts()).toContain('Ferro Freddo (Liv. 2, 44 mo)');
        const large = Array.from(document.body.querySelectorAll('label.checkbox-label')).find(l => /Arma Grande/.test(l.textContent ?? ''))!;
        click(large.querySelector('input')!);
        const sold = getItemUnitPriceGp(swordEntry({ customization: { isLarge: true, material: 'coldIron', materialGrade: 'low' } }));
        expect(sold).toBe(88);
        expect(optionTexts()).toContain(`Ferro Freddo (Liv. 2, ${sold} mo)`);
        choose(materialSelect(), 'coldIron');
        expect(optionTexts()).toContain(`Grado basso (Liv. 2, ${sold} mo)`);
        expect(document.body.querySelector('.modal-header h2')!.textContent).toContain(`${sword().nameIt} Grande`);
    });
});

describe('QA n259: opzioni dello scudo', () => {
    const shield = () => getShields().find(s => s.name === 'Steel Shield')!;
    const open = (runes?: object) => mount(<ShieldOptionsModal character={rich()} shield={shield()}
        equippedShield={{ id: shield().id, name: shield().name, bulk: 1, runes } as never} onClose={noop} onSave={noop} />);

    it('uno scudo ha solo la runa di rinforzo: niente sezione «Rune di proprietà», niente ricerca', () => {
        open();
        expect(document.body.textContent).not.toMatch(/Rune di [Pp]ropriet/);
        expect(document.body.querySelector('.rune-search-input')).toBeNull();
        expect(document.body.querySelector('.property-runes-list')).toBeNull();
        expect(document.body.querySelectorAll('.modal-column-right .options-section')).toHaveLength(1);
    });

    it('una runa salvata in passato resta visibile e si può togliere', () => {
        open({ propertyRunes: ['bashing'] });
        const tag = document.body.querySelector('.selected-rune-tag')!;
        expect(tag.textContent).toContain('Bashing');
        click(tag.querySelector('button')!);
        expect(document.body.querySelector('.selected-rune-tag')).toBeNull();
    });
});
