import type React from 'react';
import { act } from 'react';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getArmor, getShields, getWeapons } from '../../data/pf2e-loader';
import { getMaterialUpgradeCost } from '../../utils/materialCost';
import { buildWeaponEquipmentItem } from '../../utils/sheetCharacterActions';
import { getItemUnitPriceGp } from '../../utils/sellItems';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from '../../utils/customPack';
import type { CustomMaterial } from '../../types/customMaterials';
import { LanguageProvider } from '../../hooks/useLanguage';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { ArmorOptionsModal } from './ArmorOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';
import { WeaponOptionsModal } from './WeaponOptionsModal';

/* Aumentare una runa costa la differenza di prezzo (GM Core). Per scendere non c'è una regola (togliere una runa è un trasferimento, e vendere
 * è un'altra cosa): scendere costa 0 e non restituisce niente. Con una Resiliente o Rinforzante più economica «Compra» pagava la differenza. */

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    vi.unstubAllGlobals();
});

const noop = () => {};
const rich = () => ({ ...createEmptyCharacter(), currency: { pp: 100000, gp: 0, sp: 0, cp: 0 } }) as Character;
const mount = (element: React.ReactElement) => {
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider>{element}</LanguageProvider>);
    return r;
};
const optionValues = (r: FakeRoot, select: FakeNode) => {
    const out: string[] = [];
    const walk = (n: FakeNode) => { if (n.nodeName.toLowerCase() === 'option') out.push(String(r.props(n).value)); n.childNodes.forEach(walk); };
    walk(select);
    return out;
};
const pick = (r: FakeRoot, select: FakeNode, value: string) => act(() => { (r.props(select).onChange as (e: unknown) => void)({ target: { value } }); });
/** La tendina della runa salvata (l'unica con quel valore, senza rune di potenziamento sull'oggetto) */
const runeSelect = (r: FakeRoot, saved: number) => r.find('select').find(s => r.props(s).value === saved && optionValues(r, s).includes('1'))!;
const materialSelect = (r: FakeRoot) => r.find('select').find(s => optionValues(r, s).includes('dawnsilver'))!;
/** Il pulsante «Compra»: il costo scritto e se è spento */
const buy = (r: FakeRoot) => {
    const button = r.find('button').find(b => r.props(b).className === 'buy-btn')!;
    // il costo è il pezzo dopo la parentesi aperta, scritto da `formatAmount` (in inglese col punto, quindi leggibile come numero)
    const children = r.props(button).children as unknown[];
    const cost = Number(children[children.indexOf(' (') + 1]);
    return { cost, disabled: Boolean(r.props(button).disabled) };
};

const armor = getArmor().find(a => a.name === 'Chain Mail')!;
const armorModal = (resilientRune: number) => mount(<ArmorOptionsModal character={rich()} armor={armor}
    equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, runes: { resilientRune } } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />);
const shield = getShields().find(s => s.name === 'Steel Shield')!;
const shieldModal = (reinforcingRune: number) => mount(<ShieldOptionsModal character={rich()} shield={shield}
    equippedShield={{ id: shield.id, name: shield.name, bulk: shield.bulk, runes: { reinforcingRune } } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />);

const sword = getWeapons().find(w => w.name === 'Longsword')!;
it('Fasciature da Armi: salvare solo il nome conserva +1 e 35 mo, togliere il +1 azzera il valore', () => {
    const weapon = getWeapons().find(w => w.name === 'Handwraps of Mighty Blows')!;
    const onSave = vi.fn();
    const r = mount(<WeaponOptionsModal character={rich()} weapon={weapon}
        equippedWeapon={buildWeaponEquipmentItem(weapon)} onClose={noop} onSave={onSave} onBuyRunes={noop} />);
    const name = r.find('input').find(i => r.props(i).placeholder === weapon.name)!;
    act(() => { (r.props(name).onChange as (e: unknown) => void)({ target: { value: 'Guanti di Bruno' } }); });
    const save = () => {
        const button = r.find('button').find(b => r.props(b).className === 'give-btn' && r.props(b).title)!;
        act(() => { (r.props(button).onClick as () => void)(); });
        return JSON.parse(JSON.stringify(onSave.mock.lastCall![0]));
    };
    const renamed = save();
    expect(renamed.customization.customName).toBe('Guanti di Bruno');
    expect.soft(getItemUnitPriceGp(renamed)).toBe(35);
    expect(renamed.runes).toEqual({ potencyRune: 1 });
    pick(r, runeSelect(r, 1), '0');
    const lowered = save();
    expect(lowered.runes).toEqual({});
    expect(getItemUnitPriceGp(lowered)).toBe(0);
});

it('Fasciature abbassate: ripristinare +1 è gratuito, +2 costa solo 900', () => {
    const weapon = getWeapons().find(w => w.name === 'Handwraps of Mighty Blows')!;
    const r = mount(<WeaponOptionsModal character={rich()} weapon={weapon}
        equippedWeapon={{ id: weapon.id, name: weapon.name, bulk: weapon.bulk, runes: {} }}
        onClose={noop} onSave={noop} onBuyRunes={noop} />);
    const potency = runeSelect(r, 0);
    pick(r, potency, '1');
    expect.soft(buy(r)).toEqual({ cost: 0, disabled: true });
    pick(r, potency, '2');
    expect(buy(r)).toEqual({ cost: 900, disabled: false });
});

it('armatura abbassata: ripristinare il +2 incluso è gratuito', () => {
    const a = getArmor().find(x => x.name === 'Tulgey Wood Breastplate (Greater)')!;
    const r = mount(<ArmorOptionsModal character={rich()} armor={a}
        equippedArmor={{ id: a.id, name: a.name, bulk: a.bulk, runes: { potencyRune: 1 } }}
        onClose={noop} onSave={noop} onBuyRunes={noop} />);
    pick(r, runeSelect(r, 1), '2');
    expect(buy(r).cost).toBe(0);
});

it('scudo abbassato: ripristinare il grado 3 incluso è gratuito', () => {
    const s = getShields().find(x => x.name === 'Dragon Shield')!;
    const r = mount(<ShieldOptionsModal character={rich()} shield={s}
        equippedShield={{ id: s.id, name: s.name, bulk: s.bulk, runes: { reinforcingRune: 1 } }}
        onClose={noop} onSave={noop} onBuyRunes={noop} />);
    pick(r, runeSelect(r, 1), '3');
    expect(buy(r).cost).toBe(0);
});
const textOf = (node: FakeNode): string => (node.childNodes.length ? node.childNodes.map(textOf).join('') : node.nodeValue ?? node.textContent ?? '');
const isInside = (node: FakeNode, parent: FakeNode): boolean => !!node.parentNode && (node.parentNode === parent || isInside(node.parentNode, parent));
/** La carta di una runa di proprietà nella finestra montata: il testo di livello e prezzo, e il clic che la sceglie */
const runeCard = (r: FakeRoot, name: string) => {
    const card = r.find('div').find(d => String(r.props(d).className ?? '').startsWith('property-rune-card')
        && r.find('span').some(s => r.props(s).className === 'rune-name' && textOf(s) === name && isInside(s, d)))!;
    const meta = r.find('span').find(s => r.props(s).className === 'rune-meta' && isInside(s, card))!;
    return { meta: textOf(meta), choose: () => act(() => { (r.props(card).onClick as () => void)(); }) };
};

describe('rune dell’armatura e dello scudo: scendere non rimborsa', () => {
    it('armatura: da Resiliente Maggiore (suprema) a Resiliente costa 0 e «Compra» è spento', () => {
        const r = armorModal(3);
        pick(r, runeSelect(r, 3), '1');
        expect(buy(r)).toEqual({ cost: 0, disabled: true });
    });

    it('armatura: salire costa la differenza', () => {
        const r = armorModal(1);
        pick(r, runeSelect(r, 1), '3');
        expect(buy(r)).toEqual({ cost: 49440 - 340, disabled: false });
    });

    it('armatura: scendendo di runa e cambiando materiale si paga tutto il materiale, senza sconti', () => {
        const r = armorModal(3);
        pick(r, runeSelect(r, 3), '1');
        pick(r, materialSelect(r), 'dawnsilver');
        const grade = r.props(materialSelect(r)).value === 'dawnsilver' ? buy(r).cost : -1;
        const prices = (['low', 'standard', 'high', undefined] as const).map(g => getMaterialUpgradeCost(undefined, 'dawnsilver', { newGrade: g, bulk: armor.bulk, kind: 'armor', basePrice: armor.priceGp }));
        expect(prices).toContain(grade);
        expect(grade).toBeGreaterThan(0);
    });

    it('scudo: dalla runa Rinforzante più alta alla prima costa 0 e «Compra» è spento', () => {
        const r = shieldModal(5);
        pick(r, runeSelect(r, 5), '1');
        expect(buy(r)).toEqual({ cost: 0, disabled: true });
    });

    it('scudo: salire costa la differenza', () => {
        const r = shieldModal(1);
        pick(r, runeSelect(r, 1), '2');
        expect(buy(r)).toEqual({ cost: 300 - 75, disabled: false });
    });

    // livelli e prezzi scritti qui dal GM Core (blocchi «Type …; Level; Price» delle rune), non letti dalle tabelle
    const swordModal = () => mount(<WeaponOptionsModal character={rich()} weapon={sword}
        equippedWeapon={{ id: sword.id, name: sword.name, bulk: sword.bulk, runes: { potencyRune: 1 } } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />);

    it.each([
        ['Grievous', 9, 700],
        ['Greater Corrosive', 15, 6500], ['Greater Flaming', 15, 6500], ['Greater Frost', 15, 6500], ['Greater Shock', 15, 6500], ['Greater Thundering', 15, 6500],
    ])('arma: %s è di livello %i e «Compra» chiede %i mo', (name, level, price) => {
        const r = swordModal();
        const card = runeCard(r, name);
        expect(card.meta).toMatch(new RegExp(`\\b${level}\\b.*\\b${price} gp\\b`));
        card.choose();
        expect(buy(r)).toEqual({ cost: price, disabled: false });
    });

    it('armatura: Greater Fortification è di livello 18 e costa 24000 mo', () => {
        const r = mount(<ArmorOptionsModal character={rich()} armor={armor}
            equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, runes: { potencyRune: 1 } } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />);
        const card = runeCard(r, 'Greater Fortification');
        expect(card.meta).toMatch(/\b18\b.*\b24000 gp\b/);
        card.choose();
        expect(buy(r)).toEqual({ cost: 24000, disabled: false });
    });

    // Glamered non è nel catalogo e il GM Core non la nomina: non si vende più, ma chi l'ha già la vede e la può togliere
    const runeNames = (r: FakeRoot) => r.find('span').filter(s => r.props(s).className === 'rune-name').map(textOf);
    const armorWith = (propertyRunes: string[]) => mount(<ArmorOptionsModal character={rich()} armor={armor}
        equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, runes: { potencyRune: 1, propertyRunes } } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />);

    it('armatura senza Glamered: la finestra non la offre (Raiment sì)', () => {
        const names = runeNames(armorWith([]));
        expect(names).toContain('Raiment');
        expect(names).not.toContain('Glamered');
    });

    it('armatura che ha già Glamered: la runa resta in elenco, scelta, si toglie senza pagare niente', () => {
        const r = armorWith(['glamered']);
        const card = runeCard(r, 'Glamered');
        expect(r.find('span').filter(s => r.props(s).className === 'selected-rune-tag').map(textOf)).toEqual(['Glamered']);
        expect(buy(r)).toEqual({ cost: 0, disabled: true });
        card.choose();
        expect(r.find('span').filter(s => r.props(s).className === 'selected-rune-tag')).toEqual([]);
    });

    // Anche il modale delle armi: nessun costo pari o inferiore a zero lascia «Compra» acceso
    it.each(['ArmorOptionsModal', 'ShieldOptionsModal', 'WeaponOptionsModal'])('%s: «Compra» è spento con un costo di zero o meno', name => {
        const source = readFileSync(join(__dirname, `${name}.tsx`), 'utf8');
        expect(source).toMatch(/disabled=\{runeCost <= 0/);
        expect(source).not.toMatch(/runeCost === 0/);
    });
});

/* Sei materiali non hanno un prezzo indicato (`price: 0` segnaposto in weaponMaterials.ts): con una runa a pagamento «Compra» li applicava senza
 * farli pagare. Ora «Compra» è spento finché si sta aggiungendo uno di quelli, e la finestra dice perché. */
describe('materiali senza prezzo indicato: «Compra» non li applica gratis', () => {
    const notes = (r: FakeRoot) => r.find('p').filter(p => r.props(p).role === 'note').map(textOf);
    const withSaved = (material: string | undefined, runes: object) => ({ runes, customization: material ? { material } : undefined });
    const windows: Array<{ name: string; open: (saved?: string) => FakeRoot; paidRune: (r: FakeRoot) => number }> = [
        {
            name: 'armatura',
            open: saved => mount(<ArmorOptionsModal character={rich()} armor={armor}
                equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, ...withSaved(saved, { resilientRune: 1 }) } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />),
            paidRune: r => { pick(r, runeSelect(r, 1), '3'); return 49440 - 340; },
        },
        {
            name: 'scudo',
            open: saved => mount(<ShieldOptionsModal character={rich()} shield={shield}
                equippedShield={{ id: shield.id, name: shield.name, bulk: shield.bulk, ...withSaved(saved, { reinforcingRune: 1 }) } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />),
            paidRune: r => { pick(r, runeSelect(r, 1), '2'); return 300 - 75; },
        },
        {
            name: 'arma',
            open: saved => mount(<WeaponOptionsModal character={rich()} weapon={sword}
                equippedWeapon={{ id: sword.id, name: sword.name, bulk: sword.bulk, ...withSaved(saved, { potencyRune: 1 }) } as never} onClose={noop} onSave={noop} onBuyRunes={noop} />),
            paidRune: r => { runeCard(r, 'Grievous').choose(); return 700; },
        },
    ];

    it.each(windows)('$name: scegliendo un materiale senza prezzo «Compra» si spegne e la finestra dice perché; tolto il materiale si riaccende', ({ open, paidRune }) => {
        const r = open();
        const cost = paidRune(r);
        expect([buy(r), notes(r)]).toEqual([{ cost, disabled: false }, []]);
        for (const material of ['keepStone', 'peachwood', 'siccatite', 'sisterstone', 'sovereignSteel', 'throneglass']) {
            pick(r, materialSelect(r), material);
            expect([material, buy(r)]).toEqual([material, { cost, disabled: true }]);
            expect(notes(r), material).toEqual([expect.stringMatching(/no listed price.*«Save without paying»/)]);
        }
        pick(r, materialSelect(r), 'none');
        expect([buy(r), notes(r)]).toEqual([{ cost, disabled: false }, []]);
    });

    it.each(windows)('$name: un materiale senza prezzo già sull’oggetto non blocca una runa nuova', ({ open, paidRune }) => {
        const r = open('siccatite');
        const cost = paidRune(r);
        expect([buy(r), notes(r)]).toEqual([{ cost, disabled: false }, []]);
    });

    it.each(windows)('$name: un materiale col prezzo e uno del Custom Pack a 0 mo si comprano', ({ open, paidRune }) => {
        setCustomPack({ ...emptyCustomPack(), materials: [{ id: 'custom:gift', name: 'Gift Alloy', nameIt: 'Lega Regalo', traits: ['precious'], level: 1, rarity: 'common', grades: { standard: { minLevel: 1, priceGp: 0 } } } as unknown as CustomMaterial] });
        try {
            const r = open();
            const cost = paidRune(r);
            pick(r, materialSelect(r), 'custom:gift');
            expect([buy(r), notes(r)]).toEqual([{ cost, disabled: false }, []]);
            pick(r, materialSelect(r), 'dawnsilver');
            expect([buy(r).cost > cost, buy(r).disabled, notes(r)]).toEqual([true, false, []]);
        } finally {
            resetCustomPackCache();
        }
    });
});
