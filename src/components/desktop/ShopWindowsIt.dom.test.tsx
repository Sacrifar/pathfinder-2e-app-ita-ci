// @vitest-environment happy-dom
/**
 * QA E1-8, quattro basse nelle finestre di acquisto e opzioni, in italiano: nel tipo del danno extra le voci pre-Remaster
 * («Malvagio», «Buono», «Negativo», «Positivo»); il suggerimento del tipo di danno personalizzato in inglese («slashing»);
 * «Compra (0.2 mo)» col punto decimale; i materiali senza prezzo in tabella etichettati «(Standard)».
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, WeaponCustomization } from '../../types';
import { classes } from '../../data';
import { getArmor, getGear, getShields, getWeapons } from '../../data';
import { CANONICAL_MATERIALS } from '../../data/weaponMaterials';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { resetCustomPackCache } from '../../utils/customPack';
import { upsertCustomMaterial } from '../../utils/customMaterials';
import { ArmorOptionsModal } from './ArmorOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { EquipmentBrowser } from './EquipmentBrowser';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
const unmount = () => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
};
let language = 'it';
beforeEach(() => {
    language = 'it';
    localStorage.clear();
    resetCustomPackCache();
});
afterEach(() => {
    unmount();
    vi.restoreAllMocks();
    localStorage.clear();
    resetCustomPackCache();
});

const mount = (element: ReactElement) => {
    unmount();
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
};
const all = <T extends HTMLElement = HTMLElement>(selector: string): T[] => Array.from(document.body.querySelectorAll<T>(selector));
const click = (node: HTMLElement | undefined | null, what: string) => {
    expect(node, what).toBeTruthy();
    act(() => { node!.click(); });
};
const type = (node: HTMLInputElement | HTMLSelectElement, value: string) => {
    const proto = node instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    act(() => {
        Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(node, value);
        node.dispatchEvent(new Event(node instanceof HTMLSelectElement ? 'change' : 'input', { bubbles: true }));
    });
};
const text = (node: Element | undefined | null) => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();
const selectWith = (value: string) => all<HTMLSelectElement>('select').find(s => Array.from(s.options).some(o => o.value === value))!;
const optionTexts = (select: HTMLSelectElement) => Array.from(select.options).map(o => text(o));

const noop = () => {};
const rich = (): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 20 } as Character),
    currency: { pp: 0, gp: 9000, sp: 0, cp: 0 },
});
const equipped = (item: { id: string; name: string; bulk: number | string }, extra: Partial<EquippedItem> = {}) =>
    ({ id: item.id, instanceId: 'a', name: item.name, bulk: item.bulk, invested: false, worn: false, ...extra }) as EquippedItem;

const longsword = () => getWeapons().find(w => w.name === 'Longsword')!;
const chainMail = () => getArmor().find(a => a.name === 'Chain Mail')!;
const steelShield = () => getShields().find(s => s.name === 'Steel Shield')!;

const weaponOptions = (customization?: WeaponCustomization, onSave: (item: EquippedItem) => void = noop) => (
    <WeaponOptionsModal character={rich()} weapon={longsword()} equippedWeapon={equipped(longsword(), customization ? { customization } : {})}
        onClose={noop} onSave={onSave} onBuyRunes={noop} />
);
const optionsModals: Array<{ label: string; open: () => ReactElement }> = [
    { label: 'armatura', open: () => <ArmorOptionsModal character={rich()} armor={chainMail()} equippedArmor={equipped(chainMail())} onClose={noop} onSave={noop} onBuyRunes={noop} /> },
    { label: 'scudo', open: () => <ShieldOptionsModal character={rich()} shield={steelShield()} equippedShield={equipped(steelShield())} onClose={noop} onSave={noop} onBuyRunes={noop} /> },
    { label: 'arma', open: () => weaponOptions() },
];

/** Un materiale personalizzato dal prezzo con i centesimi: l'unico modo di avere un costo decimale nelle finestre delle opzioni */
const PRICED = 'custom:bronzo-prova';
const addPricedMaterial = () => {
    const block = { effects: [], activations: [] };
    upsertCustomMaterial({
        id: PRICED, name: 'Test Bronze', nameIt: 'Bronzo di Prova', description: '', traits: [], level: 1, rarity: 'common',
        grades: { standard: { minLevel: 1, priceGp: 100.5, hardness: 5, hp: 20, bt: 10, weapon: block, armor: block, shield: block } },
    });
};

describe('tipo del danno extra: niente voci pre-Remaster', () => {
    const extraType = () => selectWith('vitality');

    it('in tendina non ci sono voci di prima del Remaster, né tratti o categorie; restano i tipi e la precisione', () => {
        mount(weaponOptions());
        const texts = optionTexts(extraType());
        for (const gone of ['Malvagio', 'Buono', 'Negativo', 'Positivo', 'Sacro', 'Sacrilego', 'Non letale', 'Fisico']) expect(texts).not.toContain(gone);
        expect(texts).toContain('Precisione');
        for (const value of ['vitality', 'void', 'spirit', 'acid']) {
            expect(Array.from(extraType().options).map(o => o.value)).toContain(value);
        }
    });

    it('un danno extra salvato con un tipo pre-Remaster resta visibile e si salva com’era', () => {
        const saved: EquippedItem[] = [];
        mount(weaponOptions({ extraDamage: [{ id: 'x', amount: '1d6', damageType: 'evil' }] } as WeaponCustomization, item => saved.push(item)));
        expect(all('.selected-rune-tag').map(text)).toContain('1d6 Malvagio');
        click(all('.modal-actions .give-btn')[0], '«Salva senza pagare»');
        expect((saved.at(-1)!.customization as WeaponCustomization).extraDamage).toEqual([{ id: 'x', amount: '1d6', damageType: 'evil' }]);
    });

    it('anche con «Compra» di una runa il danno salvato con un tipo pre-Remaster resta com’era', () => {
        const bought: EquippedItem[] = [];
        mount(<WeaponOptionsModal character={rich()} weapon={longsword()}
            equippedWeapon={equipped(longsword(), { customization: { extraDamage: [{ id: 'x', amount: '1d6', damageType: 'evil' }] } as WeaponCustomization })}
            onClose={noop} onSave={noop} onBuyRunes={item => bought.push(item)} />);
        // la runa di potenza +1: la prima tendina della finestra che parte da 0
        const potency = all<HTMLSelectElement>('select').find(s => s.options[0]?.value === '0')!;
        type(potency, '1');
        const buy = all<HTMLButtonElement>('.modal-actions .buy-btn')[0];
        expect(buy.disabled).toBe(false);
        click(buy, '«Compra»');
        expect((bought.at(-1)!.customization as WeaponCustomization).extraDamage).toEqual([{ id: 'x', amount: '1d6', damageType: 'evil' }]);
    });
});

describe('suggerimento del tipo di danno personalizzato', () => {
    it('in italiano', () => {
        mount(weaponOptions());
        const hints = all<HTMLInputElement>('input').map(i => i.placeholder);
        expect(hints).toContain('tagliente');
        expect(hints).not.toContain('slashing');
    });
});

describe('prezzi dei pulsanti d’acquisto: virgola decimale in italiano', () => {
    const openShop = () => {
        const gear = getGear().find(g => g.priceGp === 0.2)!;
        mount(<EquipmentBrowser character={rich()} initialTab="gear" onClose={noop} onEquipArmor={noop} onEquipShield={noop} onEquipGear={noop} onBuyGear={noop} />);
        const name = language === 'it' ? gear.nameIt || gear.name : gear.name;
        type(all<HTMLInputElement>('input').find(i => /search|cerca/i.test(i.placeholder))!, name);
        const row = all('.equipment-list-item').find(n => text(n.querySelector('.equipment-item-name')) === name)!;
        click(row, `catalogo: «${name}»`);
        return row;
    };

    it('catalogo dell’equipaggiamento: pulsante, riga dell’elenco e dettaglio', () => {
        const row = openShop();
        expect(text(all('button.buy-btn')[0])).toBe('Compra (0,2 mo)');
        expect(text(row.querySelector('.feat-item-cost'))).toBe('0,2 mo');
        expect(text(document.body)).not.toContain('0.2 mo');
    });

    it('in inglese resta il punto', () => {
        language = 'en';
        openShop();
        expect(text(all('button.buy-btn')[0])).toBe('Buy (0.2 gp)');
    });

    it('catalogo delle armi (pugnale, 0,2 mo): pulsante, suggerimento e prezzo nel dettaglio', () => {
        const dagger = getWeapons().find(w => w.name === 'Dagger')!;
        expect(dagger.priceGp).toBe(0.2);
        mount(<WeaponsPanel character={rich()} onCharacterUpdate={noop} />);
        click(all('button.add-btn, button.header-btn')[0], 'apri il catalogo delle armi');
        const name = dagger.nameIt || dagger.name;
        type(all<HTMLInputElement>('.weapon-browser-modal input.search-input')[0], name);
        click(all('.weapon-list-item').find(n => text(n.querySelector('.weapon-item-name')) === name), `catalogo armi: «${name}»`);
        const buy = all<HTMLButtonElement>('button.buy-weapon-btn')[0];
        expect(text(buy)).toBe('Compra (0,2 mo)');
        expect(buy.title).toBe('Compra: 0,2 mo');
        expect(text(all('.weapon-detail')[0])).not.toContain('0.2 mo');
    });

    it.each(optionsModals)('opzioni $label: «Compra (100,5 mo)» su pulsante e suggerimento', ({ open }) => {
        addPricedMaterial();
        mount(open());
        type(selectWith(PRICED), PRICED);
        const buy = all<HTMLButtonElement>('.modal-actions .buy-btn')[0];
        expect(text(buy)).toBe('Compra (100,5 mo)');
        expect(buy.title).toBe('Compra: 100,5 mo');
        expect(text(document.body)).not.toContain('100.5');
    });
});

describe('materiali senza prezzo in tabella', () => {
    /** Le sei voci di CANONICAL_MATERIALS col prezzo segnaposto (weaponMaterials.ts: non verificato, non «gratis» né «standard») */
    const unpriced = Object.values(CANONICAL_MATERIALS).filter(m => m.price === 0).map(m => m.id);

    it('sono quelli che la tabella segna con prezzo 0', () => {
        expect(unpriced.sort()).toEqual(['keepStone', 'peachwood', 'siccatite', 'sisterstone', 'sovereignSteel', 'throneglass']);
    });

    it.each(optionsModals)('opzioni $label: «(prezzo non indicato)», mai «(Standard)»', ({ open }) => {
        mount(open());
        const select = selectWith('coldIron');
        const offered = Array.from(select.options).filter(o => unpriced.includes(o.value));
        expect(offered.length).toBeGreaterThan(0);
        for (const option of offered) expect(text(option)).toMatch(/\(prezzo non indicato\)$/);
        expect(optionTexts(select).join(' | ')).not.toContain('(Standard)');
    });
});
