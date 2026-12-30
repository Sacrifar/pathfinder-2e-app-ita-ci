import { act, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem, ShieldCustomization } from '../../types';
import { classes } from '../../data';
import { getArmor, getShields, getWeapons } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getEquippedArmorEntry, getEquippedShieldEntry } from '../../utils/equippedDefense';
import { WeaponsPanel } from './WeaponsPanel';
import { DefensePanel } from './DefensePanel';

/* QA E1-7: «Compra» su un oggetto già posseduto toglieva le monete senza aggiungere niente (armi: impugnava la copia che c'era;
 * armature e scudi: la indossavano, e senza una voce nello zaino non ne creavano nessuna). Invariante: dopo «Compra» le copie
 * possedute sono una in più, oppure non si paga niente. I test premono i pulsanti veri dei pannelli. */

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

let root: FakeRoot | null = null;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined, removeItem: () => undefined });
    vi.stubGlobal('window', {
        event: undefined, addEventListener: () => undefined, removeEventListener: () => undefined, dispatchEvent: () => true, HTMLIFrameElement: class {},
        history: { state: null, pushState: () => undefined, back: () => undefined },
    });
    vi.stubGlobal('alert', vi.fn());
    // il DOM finto non ha `focus()`, che `autoFocus` chiama quando il catalogo si apre (solo per questo file)
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value: () => undefined });
});
afterEach(async () => {
    root?.unmount();
    root = null;
    await new Promise(resolve => setTimeout(resolve, 5));
    delete (Object.prototype as { focus?: unknown }).focus;
    vi.unstubAllGlobals();
});

const weaponByName = (name: string) => getWeapons().find(w => w.name === name)!;
const armorByName = (name: string) => getArmor().find(a => a.name === name)!;
const shieldByName = (name: string) => getShields().find(s => s.name === name)!;

const fighter = (extra: Partial<Character> = {}): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    currency: { pp: 0, gp: 100, sp: 0, cp: 0 },
    ...extra,
});
const coppers = (c: Character) => c.currency.pp * 1000 + c.currency.gp * 100 + c.currency.sp * 10 + c.currency.cp;
const copies = (c: Character, id: string) => (c.equipment ?? []).filter(e => e.id === id);
const entry = (item: { id: string; name: string; bulk: number | string }, instanceId: string, extra: Partial<EquippedItem> = {}) =>
    ({ id: item.id, instanceId, name: item.name, bulk: item.bulk, invested: false, worn: false, ...extra }) as EquippedItem;

const textOf = (n: FakeNode): string => (n.childNodes.length === 0 ? n.textContent ?? '' : n.childNodes.map(textOf).join(''));
const nodesByClass = (r: FakeRoot, tag: string, cls: string) =>
    r.find(tag).filter(n => String(r.props(n).className ?? '').split(' ').includes(cls));
const click = (r: FakeRoot, node: FakeNode) => act(() => {
    (r.props(node).onClick as (e: unknown) => void)({ stopPropagation: () => undefined, preventDefault: () => undefined });
});

/** Scrive nella casella di ricerca del catalogo aperto */
const search = (r: FakeRoot, value: string) => {
    const box = r.find('input').find(n => /search|cerca/i.test(String(r.props(n).placeholder ?? '')))!;
    act(() => { (r.props(box).onChange as (e: unknown) => void)({ target: { value } }); });
};

const mount = (element: ReactElement) => {
    const r = mountFake();
    root = r;
    r.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>);
    return r;
};

/** Apre il catalogo delle armi, sceglie l'arma e preme «Compra»: il personaggio salvato (undefined se non salva niente) */
const buyWeapon = (character: Character, name: string, free = false): Character | undefined => {
    const saved: Character[] = [];
    const r = mount(<WeaponsPanel character={character} onCharacterUpdate={c => saved.push(c)} />);
    const open = [...nodesByClass(r, 'button', 'add-btn'), ...nodesByClass(r, 'button', 'header-btn')][0];
    click(r, open);
    // il catalogo mostra le prime 50: si cerca per nome
    search(r, name);
    const row = nodesByClass(r, 'div', 'weapon-list-item').find(n => textOf(n.childNodes[0]) === name)!;
    expect(row, `catalogo armi: «${name}» non trovata`).toBeDefined();
    click(r, row);
    const owned = character.equipment.some(e => e.id === weaponByName(name).id && !e.grantedInactive);
    expect(textOf(nodesByClass(r, 'button', 'give-weapon-btn')[0])).toContain(owned ? 'Use owned copy' : 'Add for free');
    click(r, nodesByClass(r, 'button', free ? 'give-weapon-btn' : 'buy-weapon-btn')[0]);
    return saved[saved.length - 1];
};

describe('«Compra» un’arma già posseduta (sequenze del QA E1-7)', () => {
    it.each([
        ['Dagger', { wielded: { hands: 1 as const } }],
        ['Longbow', { wielded: { hands: 2 as const } }],
        ['Scimitar', {}],
    ])('%s posseduta: si paga il prezzo e le copie diventano due, quella nuova in mano', (name, state) => {
        const weapon = weaponByName(name);
        const start = fighter({ equipment: [entry(weapon, 'old', state)] });
        const after = buyWeapon(start, name)!;
        expect(coppers(start) - coppers(after)).toBe(Math.round(weapon.priceGp * 100));
        expect(copies(after, weapon.id)).toHaveLength(2);
        // la copia di prima resta com'era (impugnata o riposta)
        expect(copies(after, weapon.id).find(e => e.instanceId === 'old')).toEqual(start.equipment![0]);
        const bought = copies(after, weapon.id).find(e => e.instanceId !== 'old')!;
        expect(bought.instanceId).toBeTruthy();
        expect(bought.wielded).toBeTruthy();
    });

    it('arma non posseduta: una copia in mano', () => {
        const weapon = weaponByName('Dagger');
        const start = fighter({ equipment: [] });
        const after = buyWeapon(start, 'Dagger')!;
        expect(coppers(start) - coppers(after)).toBe(20);
        expect(copies(after, weapon.id)).toHaveLength(1);
    });

    it('solo una copia concessa e inattiva: resta spenta e quella comprata si aggiunge', () => {
        const weapon = weaponByName('Dagger');
        const granted = entry(weapon, 'granted', { grantedBy: 'feat:x', grantedInactive: true });
        const after = buyWeapon(fighter({ equipment: [granted] }), 'Dagger')!;
        expect(copies(after, weapon.id)).toHaveLength(2);
        expect(copies(after, weapon.id).find(e => e.instanceId === 'granted')).toEqual(granted);
    });
});

/** Apre il catalogo di armature o scudi dalla Difesa, sceglie l'oggetto e preme «Compra» */
const buyDefense = (character: Character, tab: 'armor' | 'shield', name: string, free = false): Character | undefined => {
    const saved: Character[] = [];
    const r = mount(<DefensePanel character={character} ac={10} onCharacterUpdate={c => saved.push(c)} />);
    // i due riquadri, nell'ordine: armatura e scudo; quello pieno si apre cliccando l'oggetto, quello vuoto col pulsante «Equipaggia»
    const slot = nodesByClass(r, 'div', 'equipment-slot')[tab === 'armor' ? 0 : 1];
    const inside = (n: FakeNode): boolean => !!n && (n === slot || inside(n.parentNode as FakeNode));
    const open = [...nodesByClass(r, 'div', 'equipped-item'), ...nodesByClass(r, 'button', 'equip-btn')].filter(inside)[0];
    click(r, open);
    search(r, name);
    const row = nodesByClass(r, 'div', 'equipment-list-item').find(n => textOf(n.childNodes[0]) === name)!;
    expect(row, `catalogo ${tab}: «${name}» non trovato`).toBeDefined();
    click(r, row);
    const id = (tab === 'armor' ? armorByName(name) : shieldByName(name)).id;
    const equipped = tab === 'armor' ? character.equippedArmor : character.equippedShield;
    const owned = equipped === id || copies(character, id).some(e => !e.grantedInactive && (e.customization as ShieldCustomization | undefined)?.currentHP !== 0);
    expect.soft(textOf(nodesByClass(r, 'button', 'give-btn')[0])).toContain(owned ? 'Use owned copy' : 'Add for free');
    click(r, nodesByClass(r, 'button', free ? 'give-btn' : 'buy-btn')[0]);
    return saved[saved.length - 1];
};

it.each(['weapon', 'armor', 'shield', 'destroyed'] as const)('Aggiungi gratis con la sola copia inutilizzabile (%s)', kind => {
    const item = kind === 'weapon' ? weaponByName('Dagger') : kind === 'armor' ? armorByName('Chain Mail') : shieldByName('Steel Shield');
    const old = entry(item, 'old', kind === 'destroyed' ? { customization: { currentHP: 0 } } : { grantedBy: 'feat:x', grantedInactive: true });
    const start = fighter({ equipment: [old] });
    const after = kind === 'weapon' ? buyWeapon(start, item.name, true)
        : buyDefense(start, kind === 'armor' ? 'armor' : 'shield', item.name, true);
    expect(after).toBeDefined();
    expect(after!.currency).toEqual(start.currency);
    const both = copies(after!, item.id);
    expect(both).toHaveLength(2);
    expect(both).toContainEqual(old);
    const added = both.find(e => e.instanceId !== 'old')!;
    expect(added.grantedBy).toBeUndefined();
    if (kind === 'weapon') expect(added.wielded).toBeTruthy();
    else if (kind === 'armor') expect(getEquippedArmorEntry(after!)).toEqual(added);
    else {
        expect(getEquippedShieldEntry(after!)).toEqual(added);
        expect(after!.shieldState?.currentHp).toBe(20);
    }
});

const wearingArmor = (id: string, instanceId?: string, equipment: EquippedItem[] = []) =>
    fighter({ equipment, equippedArmor: id, equippedArmorInstanceId: instanceId });
const holdingShield = (id: string, currentHp: number, instanceId?: string, equipment: EquippedItem[] = []) =>
    fighter({ equipment, equippedShield: id, equippedShieldInstanceId: instanceId, shieldState: { currentHp, raised: false } });

describe('«Usa la tua copia» con due esemplari attivi dello stesso oggetto', () => {
    it.each(['armor', 'shield', 'weapon'] as const)('%s mantiene in uso la seconda copia con rune', kind => {
        const item = kind === 'armor' ? armorByName('Breastplate') : kind === 'shield' ? shieldByName('Steel Shield') : weaponByName('Shortsword');
        const runed = entry(item, 'runed', {
            runes: kind === 'shield' ? { reinforcingRune: 1 } : { potencyRune: 2 },
            wielded: kind === 'weapon' ? { hands: 1 } : undefined,
        });
        const equipment = [entry(item, 'plain'), runed];
        const start = kind === 'armor' ? wearingArmor(item.id, 'runed', equipment)
            : kind === 'shield' ? holdingShield(item.id, 45, 'runed', equipment) : fighter({ equipment });
        const after = kind === 'weapon' ? buyWeapon(start, item.name, true)! : buyDefense(start, kind, item.name, true)!;
        expect(after.currency).toEqual(start.currency);
        expect(copies(after, item.id)).toHaveLength(2);
        if (kind === 'weapon') expect(after.equipment).toContainEqual(runed);
        else if (kind === 'armor') expect(getEquippedArmorEntry(after)?.instanceId).toBe('runed');
        else {
            expect(getEquippedShieldEntry(after)?.instanceId).toBe('runed');
            expect(after.shieldState?.currentHp).toBe(45);
        }
    });

    it.each<['armor' | 'shield' | 'weapon', EquippedItem['customization'], EquippedItem['customization']]>([
        ['armor', { bonusAC: -1 }, {}],
        ['armor', { dexCapOverride: 0 }, {}],
        ['armor', { speedPenaltyOverride: -10 }, {}],
        ['armor', { checkPenaltyOverride: 4 }, {}],
        ['armor', { customName: 'A' }, { speedPenaltyOverride: 0 }],
        ['armor', { customName: 'A', bonusAC: 1 }, { bonusAC: 2 }],
        ['shield', { hardnessOverride: 0 }, {}],
        ['shield', { maxHPOverride: 1 }, {}],
        ['shield', { customName: 'A' }, { hardnessOverride: 8 }],
        ['weapon', { improvised: true }, {}],
        ['weapon', { bonusAttack: -2 }, {}],
        ['weapon', { bonusDamage: -1 }, {}],
        ['weapon', { customName: 'A' }, { bonusDamage: 2 }],
        ['weapon', { extraTraits: ['Nota'] }, { bonusAttack: 1 }],
    ])('Usa la tua copia: %s, %j cede il posto a %j', (kind, worse, better) => {
        const item = kind === 'armor' ? armorByName('Breastplate') : kind === 'shield' ? shieldByName('Steel Shield') : weaponByName('Shortsword');
        const start = fighter({ equipment: [
            entry(item, 'worse', { customization: worse }),
            entry(item, 'better', { customization: better }),
        ] });
        const after = kind === 'weapon' ? buyWeapon(start, item.name, true)! : buyDefense(start, kind, item.name, true)!;
        const chosen = kind === 'armor' ? getEquippedArmorEntry(after) : kind === 'shield' ? getEquippedShieldEntry(after)
            : after.equipment.find(e => e.wielded);
        expect(chosen?.instanceId).toBe('better');
    });

    it.each(['armor', 'shield', 'weapon'] as const)('%s a parità di rune preferisce il materiale o la personalizzazione', kind => {
        const item = kind === 'armor' ? armorByName('Breastplate') : kind === 'shield' ? shieldByName('Steel Shield') : weaponByName('Shortsword');
        const customization = kind === 'armor' ? { bonusAC: 1 } : kind === 'weapon' ? { material: 'silver' as const } : { customName: 'Difensore' };
        const start = fighter({ equipment: [entry(item, 'plain'), entry(item, 'custom', { customization })] });
        const after = kind === 'weapon' ? buyWeapon(start, item.name, true)! : buyDefense(start, kind, item.name, true)!;
        const chosen = kind === 'armor' ? getEquippedArmorEntry(after) : kind === 'shield' ? getEquippedShieldEntry(after)
            : after.equipment.find(e => e.wielded);
        expect(chosen?.instanceId).toBe('custom');
    });

    it.each(['armor', 'shield', 'weapon'] as const)('%s riposta preferisce la copia con rune attiva', kind => {
        const item = kind === 'armor' ? armorByName('Breastplate') : kind === 'shield' ? shieldByName('Steel Shield') : weaponByName('Shortsword');
        const runed = entry(item, 'runed', { runes: kind === 'shield' ? { propertyRunes: ['animated'] } : { potencyRune: 2 } });
        const start = fighter({ equipment: [entry(item, 'plain'), { ...runed, instanceId: 'off', grantedInactive: true, grantedBy: 'feat:x' }, runed] });
        const after = kind === 'weapon' ? buyWeapon(start, item.name, true)! : buyDefense(start, kind, item.name, true)!;
        expect(after.currency).toEqual(start.currency);
        expect(copies(after, item.id)).toHaveLength(3);
        const chosen = kind === 'armor' ? getEquippedArmorEntry(after) : kind === 'shield' ? getEquippedShieldEntry(after)
            : after.equipment.find(e => e.wielded);
        expect(chosen?.instanceId).toBe('runed');
    });

    it('lo scudo rinforzato a 25 PF su 64 è rotto, propone quello integro e conserva i danni', () => {
        const item = shieldByName('Steel Shield');
        const start = holdingShield(item.id, 25, 'runed', [entry(item, 'plain'), entry(item, 'runed', { runes: { reinforcingRune: 1 } })]);
        const after = buyDefense(start, 'shield', item.name, true)!;
        expect(after.equippedShieldInstanceId).toBe('plain');
        expect(after.equipment.find(e => e.instanceId === 'runed')?.customization).toMatchObject({ currentHP: 25 });
    });

    it('mantiene anche la copia liscia indossata quando quella con rune è riposta', () => {
        const item = armorByName('Breastplate');
        const start = wearingArmor(item.id, 'plain', [entry(item, 'better', { runes: { potencyRune: 2 } }), entry(item, 'plain')]);
        expect(buyDefense(start, 'armor', item.name, true)!.equippedArmorInstanceId).toBe('plain');
    });
});

describe('«Compra» un’armatura: una copia nuova in più, ed è quella indossata', () => {
    const chain = () => armorByName('Chain Mail');
    const leather = () => armorByName('Leather Armor');
    const paid = (start: Character, after: Character, priceGp: number) => expect(coppers(start) - coppers(after)).toBe(Math.round(priceGp * 100));
    const wornIsNew = (after: Character, id: string, oldIds: string[]) => {
        const worn = getEquippedArmorEntry(after)!;
        expect(worn.id).toBe(id);
        expect(worn.instanceId).toBeTruthy();
        expect(oldIds).not.toContain(worn.instanceId);
    };

    it('mai posseduta: la voce c’è nello zaino', () => {
        const start = fighter({ equipment: [] });
        const after = buyDefense(start, 'armor', 'Chain Mail')!;
        paid(start, after, chain().priceGp);
        expect(copies(after, chain().id)).toHaveLength(1);
        wornIsNew(after, chain().id, []);
    });

    it('riposta nello zaino: due copie, quella di prima intatta', () => {
        const old = entry(chain(), 'old', { runes: { potencyRune: 1 } as never });
        const start = fighter({ equipment: [old] });
        const after = buyDefense(start, 'armor', 'Chain Mail')!;
        paid(start, after, chain().priceGp);
        expect(copies(after, chain().id)).toHaveLength(2);
        expect(copies(after, chain().id).find(e => e.instanceId === 'old')).toEqual(old);
        wornIsNew(after, chain().id, ['old']);
    });

    it('indossata senza voce nello zaino (data gratis): due copie, quella di prima non sparisce', () => {
        const start = wearingArmor(chain().id);
        const after = buyDefense(start, 'armor', 'Chain Mail')!;
        paid(start, after, chain().priceGp);
        expect(copies(after, chain().id)).toHaveLength(2);
        wornIsNew(after, chain().id, []);
    });

    it('solo una copia concessa e inattiva: si compra lo stesso, ed è la nuova quella indossata', () => {
        const granted = entry(chain(), 'granted', { grantedBy: 'feat:x', grantedInactive: true });
        const start = fighter({ equipment: [granted] });
        const after = buyDefense(start, 'armor', 'Chain Mail')!;
        paid(start, after, chain().priceGp);
        expect(copies(after, chain().id)).toHaveLength(2);
        expect(copies(after, chain().id).find(e => e.instanceId === 'granted')).toEqual(granted);
        wornIsNew(after, chain().id, ['granted']);
    });

    it('ne indossa un’altra senza voce: quella resta nello zaino accanto alla nuova', () => {
        const start = wearingArmor(leather().id);
        const after = buyDefense(start, 'armor', 'Chain Mail')!;
        paid(start, after, chain().priceGp);
        expect(copies(after, leather().id)).toHaveLength(1);
        expect(copies(after, chain().id)).toHaveLength(1);
        wornIsNew(after, chain().id, []);
    });
});

describe('«Compra» uno scudo: una copia nuova in più, intera, e i danni restano a quello di prima', () => {
    const steel = () => shieldByName('Steel Shield');
    const wooden = () => shieldByName('Wooden Shield');
    const paid = (start: Character, after: Character, priceGp: number) => expect(coppers(start) - coppers(after)).toBe(Math.round(priceGp * 100));
    const savedHp = (e: EquippedItem) => (e.customization as { currentHP?: number } | undefined)?.currentHP;

    it('mai posseduto: la voce c’è nello zaino', () => {
        const start = fighter({ equipment: [] });
        const after = buyDefense(start, 'shield', 'Steel Shield')!;
        paid(start, after, steel().priceGp);
        expect(copies(after, steel().id)).toHaveLength(1);
        expect(getEquippedShieldEntry(after)?.instanceId).toBeTruthy();
    });

    it('imbracciato e danneggiato: due copie, la nuova intera, la vecchia coi suoi PF', () => {
        const start = holdingShield(steel().id, 7, 'old', [entry(steel(), 'old')]);
        const after = buyDefense(start, 'shield', 'Steel Shield')!;
        paid(start, after, steel().priceGp);
        expect(copies(after, steel().id)).toHaveLength(2);
        expect(savedHp(copies(after, steel().id).find(e => e.instanceId === 'old')!)).toBe(7);
        expect(getEquippedShieldEntry(after)?.instanceId).not.toBe('old');
        expect(after.shieldState?.currentHp).toBe(steel().maxHp);
    });

    it('imbracciato senza voce e danneggiato: finisce nello zaino coi suoi PF', () => {
        const start = holdingShield(wooden().id, 3);
        const after = buyDefense(start, 'shield', 'Steel Shield')!;
        paid(start, after, steel().priceGp);
        expect(copies(after, wooden().id)).toHaveLength(1);
        expect(savedHp(copies(after, wooden().id)[0])).toBe(3);
        expect(copies(after, steel().id)).toHaveLength(1);
        expect(after.shieldState?.currentHp).toBe(steel().maxHp);
    });

    it('senza monete: niente cambia', () => {
        const start = { ...fighter({ equipment: [entry(steel(), 'old')] }), currency: { pp: 0, gp: 0, sp: 0, cp: 0 } };
        expect(buyDefense(start, 'shield', 'Steel Shield')).toBeUndefined();
    });
});
