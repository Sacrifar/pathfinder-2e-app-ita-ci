// @vitest-environment happy-dom
/**
 * QA E1-8: scudo A da 16 a 11 PF, «Scambia» con B e poi di nuovo con A: A tornava a 16 (riparato gratis). Invariante: quando lo scudo
 * nello slot cambia, per qualunque strada, i PF attuali di quello che esce restano sulla sua voce nello zaino (se non ne ha una, la
 * riceve; la barriera di Luce Solida non diventa un oggetto). I test premono i pulsanti veri dei pannelli.
 * Pragma valido solo per questo file (vitest.config.ts: node); il dettaglio dell'inventario ha bisogno di un DOM.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { classes } from '../../data';
import { getArmor, getShields } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { equipArmorFromInventory, equipShieldFromInventory } from '../../utils/defenseEquip';
import { activateHardlightBarrier } from '../../utils/hardlightBuckler';
import { getEquippedArmorEntry, getEquippedShieldEntry } from '../../utils/equippedDefense';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { DefensePanel } from './DefensePanel';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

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
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(window, 'alert').mockImplementation(() => undefined);
});
afterEach(() => {
    unmount();
    vi.restoreAllMocks();
    localStorage.clear();
});

const shieldByName = (name: string) => getShields().find(s => s.name === name)!;
const armorByName = (name: string) => getArmor().find(a => a.name === name)!;
const steel = () => shieldByName('Steel Shield');
const wooden = () => shieldByName('Wooden Shield');

const fighter = (extra: Partial<Character> = {}): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level: 5 } as Character),
    currency: { pp: 0, gp: 100, sp: 0, cp: 0 },
    ...extra,
});
const entry = (item: { id: string; name: string; bulk: number | string }, instanceId: string, extra: Partial<EquippedItem> = {}) =>
    ({ id: item.id, instanceId, name: item.name, bulk: item.bulk, invested: false, worn: false, ...extra }) as EquippedItem;
const savedHp = (e: EquippedItem | undefined) => (e?.customization as { currentHP?: number } | undefined)?.currentHP;
const byInstance = (c: Character, instanceId: string) => (c.equipment ?? []).find(e => e.instanceId === instanceId);
const copies = (c: Character, id: string) => (c.equipment ?? []).filter(e => e.id === id);

/** A imbracciato a 11 PF, con 16 salvati sulla sua voce dall'ultimo «Riponi»; B (di legno) nello zaino */
const holdingDamaged = (extra: EquippedItem[] = [entry(wooden(), 'b')]) => fighter({
    equipment: [entry(steel(), 'a', { customization: { currentHP: 16 } }), ...extra],
    equippedShield: steel().id, equippedShieldInstanceId: 'a', shieldState: { currentHp: 11, raised: false },
});

const mount = (element: ReactElement) => {
    unmount();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider>{element}</DiceRollerProvider></LanguageProvider>); });
};
const all = (selector: string): HTMLElement[] => Array.from(document.body.querySelectorAll<HTMLElement>(selector));
const click = (node: HTMLElement | undefined, what: string) => {
    expect(node, what).toBeDefined();
    act(() => { node!.click(); });
};
const search = (value: string) => {
    const box = all('input').find(n => /search|cerca/i.test((n as HTMLInputElement).placeholder)) as HTMLInputElement | undefined;
    expect(box, 'casella di ricerca del catalogo').toBeDefined();
    act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, value);
        box!.dispatchEvent(new Event('input', { bubbles: true }));
    });
};
const pickInCatalog = (name: string) => {
    search(name);
    click(all('.equipment-list-item').find(n => n.querySelector('.equipment-item-name')?.textContent === name), `catalogo: «${name}»`);
};

/** Inventario: apre il dettaglio della voce (l'ennesima riga con quel nome) e preme «Scambia» o «Equipaggia»: il personaggio salvato */
const fromGear = (character: Character, name: string, button: 'swap-btn' | 'restore-btn', nth = 0): Character => {
    const saved: Character[] = [];
    mount(<GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={c => saved.push(c)} />);
    click(all('.gear-item').filter(n => (n.textContent ?? '').includes(name))[nth], `riga «${name}» n. ${nth}`);
    click(all(`button.${button}`)[0], `pulsante ${button}`);
    expect(saved.length, 'il pannello non ha salvato niente').toBeGreaterThan(0);
    return saved.at(-1)!;
};

const slot = (index: 0 | 1) => all('.equipment-slot')[index];
const defense = (character: Character) => {
    const saved: Character[] = [];
    mount(<DefensePanel character={character} ac={10} onCharacterUpdate={c => saved.push(c)} />);
    return () => saved.at(-1)!;
};
/** Difesa: catalogo (dal riquadro pieno o vuoto), sceglie l'oggetto e preme «Aggiungi gratis» o «Compra» */
const fromCatalog = (character: Character, name: string, button: 'give-btn' | 'buy-btn', index: 0 | 1 = 1): Character => {
    const result = defense(character);
    click(slot(index).querySelector<HTMLElement>('.equipped-item, .equip-btn') ?? undefined, 'riquadro della Difesa');
    pickInCatalog(name);
    click(all(`button.${button}`)[0], `pulsante ${button}`);
    return result();
};
/** Difesa: «Riponi» o «Togli» sullo scudo imbracciato */
const fromSlot = (character: Character, button: 'stow-btn' | 'unequip-btn'): Character => {
    const result = defense(character);
    click(slot(1).querySelector<HTMLElement>(`.${button}`) ?? undefined, `pulsante ${button}`);
    return result();
};

describe('«-» dell’inventario sullo scudo in mano: resta in mano coi suoi PF', () => {
    /** Inventario: il «-» dell’ennesima riga con quel nome, poi il salvataggio della scheda */
    const minus = (character: Character, name: string, nth = 0): Character => {
        const saved: Character[] = [];
        mount(<GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={c => saved.push(c)} />);
        click(all('.gear-item').filter(n => (n.textContent ?? '').includes(name))[nth]?.querySelector<HTMLElement>('.quantity-btn.minus') ?? undefined, `«-» di «${name}»`);
        return recalculateCharacter(saved.at(-1)!);
    };
    const holding = (name: string, currentHp: number, extra: Partial<EquippedItem> = {}, others: EquippedItem[] = []) => {
        const shield = shieldByName(name);
        return recalculateCharacter({ ...equipShieldFromInventory(fighter({ equipment: [entry(shield, 'a', extra), ...others] }), shield, 'a'), shieldState: { currentHp, raised: false } });
    };

    it.each([['Worldscale Shield', 0], ['Forge Warden', 40], ['Vambrace of Gorum', 128], ['Steel Shield', 0]])('%s danneggiato a %i: PF invariati, anche riaprendo', (name, hp) => {
        const after = minus(holding(name, hp), name);
        expect(copies(after, shieldByName(name).id)).toHaveLength(0);
        expect(after.equippedShield).toBe(shieldByName(name).id);
        expect(after.shieldState?.currentHp).toBe(hp);
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(after)) as Character);
        expect(reopened.shieldState?.currentHp).toBe(hp);
    });

    it('con la voce se ne vanno runa e massimo a mano: uno scudo intero è intero sul massimo che resta, uno danneggiato non lo supera', () => {
        const rune = { runes: { reinforcingRune: 1 } } as Partial<EquippedItem>;
        expect(minus(holding('Steel Shield', 64, rune), 'Steel Shield').shieldState?.currentHp).toBe(20);
        expect(minus(holding('Steel Shield', 50, rune), 'Steel Shield').shieldState?.currentHp).toBe(20);
        expect(minus(holding('Steel Shield', 11, rune), 'Steel Shield').shieldState?.currentHp).toBe(11);
        const low = { customization: { maxHPOverride: 10 } } as Partial<EquippedItem>;
        expect(minus(holding('Steel Shield', 10, low), 'Steel Shield').shieldState?.currentHp).toBe(20);
        expect(minus(holding('Steel Shield', 9, low), 'Steel Shield').shieldState?.currentHp).toBe(9);
    });

    it('con un’altra copia uguale nello zaino: prende il posto quella, coi suoi PF; «-» sull’altra non tocca lo scudo in mano', () => {
        const two = holding('Steel Shield', 5, {}, [entry(steel(), 'b', { customization: { currentHP: 17 } })]);
        const swapped = minus(two, 'Steel Shield', 0);
        expect(swapped.equippedShieldInstanceId).toBe('b');
        expect(swapped.shieldState?.currentHp).toBe(17);
        const kept = minus(two, 'Steel Shield', 1);
        expect(kept.equippedShieldInstanceId).toBe('a');
        expect(kept.shieldState?.currentHp).toBe(5);
    });
});

describe('lo scudo che esce conserva i suoi PF: strade dai pulsanti', () => {
    it('«Scambia» dal dettaglio nell’inventario, poi di nuovo con A: A resta a 11', () => {
        const withB = fromGear(holdingDamaged(), 'Wooden Shield', 'swap-btn');
        expect(withB.equippedShield).toBe(wooden().id);
        expect(savedHp(byInstance(withB, 'a'))).toBe(11);
        const back = fromGear(withB, 'Steel Shield', 'swap-btn');
        expect(back.shieldState?.currentHp).toBe(11);
        expect(back.equippedShieldInstanceId).toBe('a');
    });

    it('«Equipaggia» dall’inventario su un’altra copia dello stesso scudo: A conserva 11', () => {
        const start = holdingDamaged([entry(steel(), 'a2')]);
        const withA2 = fromGear(start, 'Steel Shield', 'restore-btn', 1);
        expect(withA2.equippedShieldInstanceId).toBe('a2');
        expect(savedHp(byInstance(withA2, 'a'))).toBe(11);
        expect(withA2.shieldState?.currentHp).toBe(steel().maxHp);
    });

    it('«Aggiungi gratis» dalla Difesa di uno scudo senza copie: crea la voce, e A ripreso gratis è a 11', () => {
        const withB = fromCatalog(holdingDamaged([]), 'Wooden Shield', 'give-btn');
        expect(copies(withB, wooden().id)).toHaveLength(1);
        expect(getEquippedShieldEntry(withB)?.instanceId).toBe(copies(withB, wooden().id)[0].instanceId);
        expect(withB.shieldState?.currentHp).toBe(wooden().maxHp);
        expect(savedHp(byInstance(withB, 'a'))).toBe(11);
        expect(withB.currency).toEqual({ pp: 0, gp: 100, sp: 0, cp: 0 });
        const back = fromCatalog(withB, 'Steel Shield', 'give-btn');
        expect(back.shieldState?.currentHp).toBe(11);
        expect(copies(back, steel().id)).toHaveLength(1);
    });

    it('scudo imbracciato senza voce (scheda salvata prima) a 11: «Aggiungi gratis» gliene dà una coi suoi PF', () => {
        const start = fighter({ equipment: [], equippedShield: steel().id, shieldState: { currentHp: 11, raised: false } });
        const withB = fromCatalog(start, 'Wooden Shield', 'give-btn');
        expect(copies(withB, steel().id)).toHaveLength(1);
        expect(savedHp(copies(withB, steel().id)[0])).toBe(11);
        expect(copies(withB, wooden().id)).toHaveLength(1);
        expect(fromCatalog(withB, 'Steel Shield', 'give-btn').shieldState?.currentHp).toBe(11);
    });

    it('«Togli» (×) su uno scudo senza voce: resta nello zaino coi suoi PF', () => {
        const start = fighter({ equipment: [], equippedShield: steel().id, shieldState: { currentHp: 11, raised: false } });
        const after = fromSlot(start, 'unequip-btn');
        expect(after.equippedShield).toBeUndefined();
        expect(copies(after, steel().id)).toHaveLength(1);
        expect(savedHp(copies(after, steel().id)[0])).toBe(11);
    });

    // «Riponi» su uno slot senza voce (scheda salvata prima): la voce nuova ha subito il suo instanceId, non solo al caricamento dopo
    it('scudo imbracciato senza voce a 11: «Riponi» gli dà una voce con un instanceId suo e i suoi PF', () => {
        const start = fighter({ equipment: [], equippedShield: steel().id, shieldState: { currentHp: 11, raised: false } });
        const after = fromSlot(start, 'stow-btn');
        expect(after.equippedShield).toBeUndefined();
        expect(after.shieldState).toBeUndefined();
        expect(copies(after, steel().id)).toHaveLength(1);
        expect(copies(after, steel().id)[0].instanceId).toBeTruthy();
        expect(copies(after, steel().id)[0].name).toBe('Steel Shield');
        expect(savedHp(copies(after, steel().id)[0])).toBe(11);
    });

    it('armatura indossata senza voce: «Riponi» le dà una voce con un instanceId suo', () => {
        const leather = armorByName('Leather Armor');
        const result = defense(fighter({ equipment: [], equippedArmor: leather.id }));
        click(slot(0).querySelector<HTMLElement>('.stow-btn') ?? undefined, 'pulsante stow-btn dell’armatura');
        const after = result();
        expect(after.equippedArmor).toBeUndefined();
        expect(copies(after, leather.id)).toHaveLength(1);
        expect(copies(after, leather.id)[0].instanceId).toBeTruthy();
        expect(copies(after, leather.id)[0].name).toBe('Leather Armor');
    });

    // «Opzioni» della Difesa su uno slot senza voce: il salvataggio mette la voce nello zaino, e deve avere subito il suo instanceId.
    // `rune`: si sceglie la prima runa della prima tendina del modale e si preme «Compra»; altrimenti «Salva gratis»
    it.each([
        { quale: 'armatura', rune: false }, { quale: 'armatura', rune: true },
        { quale: 'scudo', rune: false }, { quale: 'scudo', rune: true },
    ])('$quale senza voce, «Opzioni» e salvataggio (runa comprata: $rune): la voce nuova ha un instanceId suo', ({ quale, rune }) => {
        const shield = quale === 'scudo';
        const item = shield ? steel() : armorByName('Leather Armor');
        const result = defense(fighter({
            equipment: [], currency: { pp: 0, gp: 10000, sp: 0, cp: 0 },
            ...(shield ? { equippedShield: item.id, shieldState: { currentHp: 11, raised: false } } : { equippedArmor: item.id }),
        }));
        click(slot(shield ? 1 : 0).querySelector<HTMLElement>('.options-btn') ?? undefined, 'pulsante delle opzioni');
        if (rune) {
            const select = all('.weapon-options-modal select')[0] as HTMLSelectElement | undefined;
            expect(select, 'tendina della runa fondamentale').toBeDefined();
            act(() => {
                select!.value = select!.options[1].value;
                select!.dispatchEvent(new Event('change', { bubbles: true }));
            });
        }
        click(all(`.weapon-options-modal button.${rune ? 'buy-btn' : 'give-btn'}`)[0], 'salvataggio del modale');
        const after = result();
        const saved = copies(after, item.id);
        expect(saved).toHaveLength(1);
        expect(saved[0].instanceId).toBeTruthy();
        expect(saved[0].bulk).toBe(item.bulk);
        if (rune) {
            expect(Object.values(saved[0].runes as Record<string, unknown>).some(Boolean), 'la runa comprata è sulla voce').toBe(true);
            expect(after.currency).not.toEqual({ pp: 0, gp: 10000, sp: 0, cp: 0 });
        }
        if (shield) expect(after.shieldState?.currentHp).toBeGreaterThanOrEqual(11);
        expect(getEquippedShieldEntry(after)?.instanceId).toBe(shield ? saved[0].instanceId : undefined);
        if (!shield) {
            // L'armatura resta nello slot, legata alla voce nuova
            expect(after.equippedArmor).toBe(item.id);
            expect(getEquippedArmorEntry(after)?.instanceId).toBe(saved[0].instanceId);
            expect(saved[0].worn).toBe(false);
        }
    });

    it('«Opzioni» e «Annulla» su uno slot senza voce: non si salva niente', () => {
        const result = defense(fighter({ equipment: [], equippedShield: steel().id, shieldState: { currentHp: 11, raised: false } }));
        click(slot(1).querySelector<HTMLElement>('.options-btn') ?? undefined, 'pulsante delle opzioni');
        click(all('.weapon-options-modal button.cancel-btn')[0], 'annulla');
        expect(result()).toBeUndefined();
    });

    // Guardie: queste due strade salvavano già (#329), i test impediscono di perderlo
    it('guardia: «Compra» un altro scudo, poi «Scambia» di nuovo con A: A è a 11', () => {
        const bought = fromCatalog(holdingDamaged([]), 'Wooden Shield', 'buy-btn');
        expect(savedHp(byInstance(bought, 'a'))).toBe(11);
        expect(copies(bought, wooden().id)).toHaveLength(1);
        expect(fromGear(bought, 'Steel Shield', 'swap-btn').shieldState?.currentHp).toBe(11);
    });

    it('guardia: «Riponi», poi «Equipaggia» dall’inventario: A è a 11', () => {
        const stowed = fromSlot(holdingDamaged(), 'stow-btn');
        expect(stowed.equippedShield).toBeUndefined();
        expect(fromGear(stowed, 'Steel Shield', 'restore-btn').shieldState?.currentHp).toBe(11);
    });
});

describe('lo scudo che esce conserva i suoi PF: casi della funzione comune', () => {
    it('due copie senza copia fissata: i PF restano sulla prima (quella mostrata), non su quella che entra', () => {
        const start = fighter({
            equipment: [entry(steel(), 'a'), entry(steel(), 'a2')],
            equippedShield: steel().id, shieldState: { currentHp: 11, raised: false },
        });
        const after = equipShieldFromInventory(start, steel(), 'a2');
        expect(savedHp(byInstance(after, 'a'))).toBe(11);
        expect(savedHp(byInstance(after, 'a2'))).toBeUndefined();
        expect(after.shieldState?.currentHp).toBe(steel().maxHp);
    });

    it('riequipaggiare lo scudo già imbracciato non riprende un valore salvato vecchio', () => {
        expect(equipShieldFromInventory(holdingDamaged(), steel(), 'a').shieldState?.currentHp).toBe(11);
    });

    it('barriera di Luce Solida: scambiandola, il ricalcolo tiene sul bracciale i PF attuali e non nasce un oggetto', () => {
        const bracelet = entry({ id: 'PXFOaYTT9Bus9uKC', name: 'Hardlight Buckler', bulk: 0 }, 'br1', { invested: true, worn: true });
        const raised = activateHardlightBarrier(fighter({ equipment: [bracelet, entry(wooden(), 'b')] }), 'br1');
        expect(raised.ok).toBe(true);
        const hit = { ...(raised as { character: Character }).character, shieldState: { currentHp: 17, raised: false } };
        const after = recalculateCharacter(equipShieldFromInventory(hit, wooden(), 'b'));
        expect(byInstance(after, 'br1')?.hardlight?.hp).toBe(17);
        const temporaryIds = getShields().filter(s => s.temporary).map(s => s.id);
        expect(after.equipment!.some(e => e.temporaryOf || temporaryIds.includes(e.id))).toBe(false);
    });

    it('armatura indossata senza voce: cambiandola resta nello zaino', () => {
        const start = fighter({ equipment: [entry(armorByName('Chain Mail'), 'chain')], equippedArmor: armorByName('Leather Armor').id });
        const after = equipArmorFromInventory(start, armorByName('Chain Mail'), 'chain');
        expect(copies(after, armorByName('Leather Armor').id)).toHaveLength(1);
        expect(after.equippedArmorInstanceId).toBe('chain');
    });

    it('«Aggiungi gratis» di un’armatura senza copie dalla Difesa crea la voce', () => {
        const after = fromCatalog(fighter({ equipment: [] }), 'Chain Mail', 'give-btn', 0);
        expect(copies(after, armorByName('Chain Mail').id)).toHaveLength(1);
        expect(after.equippedArmorInstanceId).toBe(copies(after, armorByName('Chain Mail').id)[0].instanceId);
    });
});
