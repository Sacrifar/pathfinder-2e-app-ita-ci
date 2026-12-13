// @vitest-environment happy-dom
/**
 * QA n260: un solo Ingombro per voce, uguale nella riga dello zaino, nel dettaglio, nella stampa e nel totale.
 * Player Core, Armor Statistics: l'Ingombro elencato vale per l'armatura indossata; trasportata pesa 1 in più (1 in tutto se L);
 * come Foundry, la trascurabile diventa L. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getClassFeatureByName } from '../../data/classFeatures';
import { getArmor, getFeats, getGear } from '../../data/pf2e-loader';
import { getBulkStatus } from '../../utils/encumbrance';
import { getInventoryGroups } from '../../utils/printInventory';
import { generateStatBlock } from '../../utils/statBlock';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
beforeEach(() => { localStorage.setItem('pf2e-language', 'it'); });
const unmount = () => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
};
afterEach(() => { unmount(); localStorage.clear(); });

const armorNamed = (name: string) => getArmor().find(a => a.name === name)!;
const entryOf = (name: string, extra: Partial<EquippedItem> = {}): EquippedItem => {
    const armor = armorNamed(name);
    return { id: armor.id, instanceId: 'a1', name: armor.name, bulk: armor.bulk, invested: false, worn: false, ...extra } as EquippedItem;
};
const make = (equipment: EquippedItem[], extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), level: 8, equipment, ...extra }) as Character;
const wearing = (entry: EquippedItem, extra: Partial<Character> = {}) =>
    make([entry], { equippedArmor: entry.id, equippedArmorInstanceId: entry.instanceId, ...extra });
const featNamed = (name: string) => {
    const feat = getFeats().find(f => f.name === name)!;
    return { featId: feat.rawId || feat.id, level: 2, source: 'class', slotType: 'class' } as unknown as Character['feats'][number];
};

const mount = (character: Character) => {
    unmount();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider><GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
};
const rowBulks = () => Array.from(document.body.querySelectorAll('.gear-item .gear-bulk')).map(e => e.textContent);
const detailBulk = (index: number) => {
    act(() => { document.body.querySelectorAll<HTMLElement>('.gear-item')[index].click(); });
    return document.body.querySelector('.item-detail-content .item-bulk')!.textContent;
};
const printed = (c: Character) => getInventoryGroups(c, 'it').groups.flatMap(g => g.items).map(r => r.bulkLabel);

/** Riga, dettaglio, stampa, esportazione in testo e totale di una scheda con una sola voce */
const everywhere = (c: Character) => {
    mount(c);
    return {
        row: rowBulks()[0],
        detail: detailBulk(0),
        print: printed(c)[0],
        statBlock: /\(Bulk ([^)]*)\)/.exec(generateStatBlock(c))?.[1],
        total: getBulkStatus(c).currentBulk,
    };
};
const same = (label: string, total: number) => ({ row: label, detail: `Ingombro: ${label}`, print: label, statBlock: label, total });

describe('QA n260: armatura indossata e trasportata', () => {
    it('Cotta di Maglia: 2 indossata, 3 trasportata', () => {
        expect(everywhere(wearing(entryOf('Chain Mail')))).toEqual(same('2', 2));
        expect(everywhere(make([entryOf('Chain Mail')]))).toEqual(same('3', 3));
        // la spunta «Indossati» non è l'armatura indossata: conta solo lo slot di Difesa
        expect(everywhere(make([entryOf('Chain Mail', { worn: true })]))).toEqual(same('3', 3));
    });

    it('trasportata: L diventa 1, trascurabile diventa L', () => {
        expect(armorNamed('Padded Armor').bulk).toBe(0.1);
        expect(everywhere(make([entryOf('Padded Armor')]))).toEqual(same('1', 1));
        expect(armorNamed('Wisp Chain').bulk).toBe(0);
        expect(everywhere(make([entryOf('Wisp Chain')]))).toEqual(same('L', 0.1));
    });

    it('un Ingombro scritto a mano è quello da indossata: trasportata ne ha 1 in più', () => {
        const entry = entryOf('Chain Mail', { bulk: 4, customization: { bulkOverride: 4 } as EquippedItem['customization'] });
        expect(everywhere(wearing(entry))).toEqual(same('4', 4));
        expect(everywhere(make([entry]))).toEqual(same('5', 5));
        expect(entry.bulk).toBe(4); // calcolato, mai salvato
    });

    it('due copie: indossata 2, di scorta 3', () => {
        const c = wearing(entryOf('Chain Mail'));
        const two = { ...c, equipment: [c.equipment[0], entryOf('Chain Mail', { instanceId: 'a2' })] };
        mount(two);
        expect(rowBulks()).toEqual(['2', '3']);
        expect(printed(two)).toEqual(['2', '3']);
        expect(getBulkStatus(two).currentBulk).toBe(5);
    });

    it('quantità 2: una indossata e una trasportata, o due trasportate', () => {
        expect(printed(make([entryOf('Chain Mail', { quantity: 2 })]))).toEqual(['6']);
        const worn = wearing(entryOf('Chain Mail', { quantity: 2 }));
        expect(printed(worn)).toEqual(['5']);
        expect(getBulkStatus(worn).currentBulk).toBe(5);
    });

    it('nello zaino conta 3 per capienza, riduzione e totale', () => {
        const pack = getGear().find(g => g.name === 'Backpack')!;
        const c = make([
            { id: pack.id, instanceId: 'bp', name: pack.name, bulk: pack.bulk, worn: true, isContainer: true, capacity: 4 } as EquippedItem,
            entryOf('Chain Mail', { containerId: 'bp' }),
        ]);
        mount(c);
        // QA n261: in italiano la capienza non ha la «B» di Bulk (il resto dell'inventario scrive numeri nudi sotto «Ingombro»)
        const capacity = () => document.body.querySelector<HTMLElement>('.container-capacity span')!;
        expect([capacity().textContent, capacity().title]).toEqual(['3/4', 'Ingombro']);
        localStorage.setItem('pf2e-language', 'en');
        mount(c);
        expect([capacity().textContent, capacity().title]).toEqual(['3/4B', 'Bulk']);
        expect(printed(c)).toContain('3');
        const status = getBulkStatus(c);
        expect(status.totalBulkReduction).toBe(2);
        expect(pack.bulk).toBe(0);
        expect(status.currentBulk).toBe(1); // 3 nello zaino - 2 ignorati
    });
});

describe('QA n260: talenti e Costruzione Pesante, stesso numero ovunque', () => {
    it('Tuta Potenziata con Costruzione Pesante: 3', () => {
        const inventor = wearing(entryOf('Power Suit'), {
            classId: classes.find(k => k.name === 'Inventor')!.id, classSpecializationId: getClassFeatureByName('Armor Innovation')!.id,
            inventorModifications: [{ name: 'Heavy Construction', level: 7 }],
        } as Partial<Character>);
        expect(armorNamed('Power Suit').bulk).not.toBe(3);
        expect(everywhere(inventor)).toEqual(same('3', 3));
    });

    it('Armatura del Sacerdote Guerriero: solo quella indossata è 1 più leggera', () => {
        const feats = [featNamed("Warpriest's Armor")];
        expect(everywhere(wearing(entryOf('Full Plate'), { feats }))).toEqual(same('3', 3));
        expect(everywhere(make([entryOf('Full Plate')], { feats }))).toEqual(same('5', 5));
    });

    it('Addestramento nel Reggimento Corazzato: l\'armatura pesante è 1 più leggera anche trasportata', () => {
        const feats = [featNamed('Armored Regiment Training')];
        expect(everywhere(wearing(entryOf('Full Plate'), { feats }))).toEqual(same('3', 3));
        expect(everywhere(make([entryOf('Full Plate')], { feats }))).toEqual(same('4', 4));
    });
});
