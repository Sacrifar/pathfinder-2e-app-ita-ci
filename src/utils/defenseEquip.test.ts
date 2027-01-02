import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getArmor, getShields } from '../data/pf2e-loader';
import { calculateACWithABP } from './pf2e-math';
import {
    equipArmorFromInventory, equipShieldFromInventory, keepEquippedDefenseItem, preferEquipmentCopy, renameEquipmentEntry, shieldStateWithSavedHp, withShieldCurrentHp, withoutEquipmentEntry,
} from './defenseEquip';
import { getClassIdByName } from '../data/classMetadata';
import { getShieldDisplayStats } from './shieldStats';
import { getEquippedArmorEntry, getEquippedShieldEntry } from './equippedDefense';
import { recalculateCharacter } from './characterRecalculator';

const armor = getArmor().find(a => a.name === 'Leather Armor')!;
const shield = getShields().find(s => s.name === 'Steel Shield')!;

function character(equipment: EquippedItem[]): Character {
    return { ...createEmptyCharacter(), level: 5, equipment } as Character;
}

const armorEntry = (instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({
    id: armor.id, instanceId, name: armor.name, bulk: 1, ...extra,
});

describe('equipArmorFromInventory', () => {
    it('keeps the entry with runes and customization (it is not removed from the inventory)', () => {
        const entry = armorEntry('a1', {
            runes: { potencyRune: 2, resilientRune: 1, propertyRunes: ['ready'] },
            customization: { customName: 'Pelle del Drago', bonusAC: 1, material: 'dragonscale', bulkOverride: 2, dexCapOverride: 5 },
        });
        const next = equipArmorFromInventory(character([entry]), armor, 'a1');
        expect(next.equippedArmor).toBe(armor.id);
        expect(next.equipment).toHaveLength(1);
        expect(next.equipment[0]).toEqual(entry);
        // Dex cap follows the saved override; itemBonus is no longer duplicated in the stored field
        expect(next.armorClass.dexCap).toBe(5);
        expect(next.armorClass.itemBonus).toBe(0);
    });

    it('AC counts potency rune and manual bonus of the kept entry once, even for a 0-bonus armor', () => {
        const entry = armorEntry('a1', { runes: { potencyRune: 1 }, customization: { bonusAC: 2 } });
        const next = equipArmorFromInventory(character([entry]), { id: armor.id, acBonus: 0, dexCap: 99 }, 'a1');
        const plain = equipArmorFromInventory(character([armorEntry('a2')]), { id: armor.id, acBonus: 0, dexCap: 99 }, 'a2');
        expect(calculateACWithABP(next) - calculateACWithABP(plain)).toBe(1 + 2);
    });

    it('equips the chosen copy and leaves the other copy untouched', () => {
        const plain = armorEntry('plain');
        const magic = armorEntry('magic', { runes: { potencyRune: 3 }, customization: { customName: 'Magica' } });
        const next = equipArmorFromInventory(character([plain, magic]), armor, 'magic');
        expect(next.equipment.map(e => e.instanceId)).toEqual(['magic', 'plain']);
        expect(next.equipment.find(e => e.id === armor.id)?.runes).toEqual({ potencyRune: 3 });
        expect(next.equipment.find(e => e.instanceId === 'plain')).toEqual(plain);
    });

    it('uses the armor value for the Dex cap when no override is saved and works without any entry', () => {
        const next = equipArmorFromInventory(character([]), armor);
        expect(next.armorClass.dexCap).toBe(armor.dexCap);
        expect(next.equipment).toEqual([]);
    });
});

describe('preferEquipmentCopy', () => {
    it('does nothing for an unknown key, a missing key or an already-first copy', () => {
        const list = [armorEntry('a'), armorEntry('b')];
        expect(preferEquipmentCopy(list, armor.id, 'zzz')).toBe(list);
        expect(preferEquipmentCopy(list, armor.id)).toBe(list);
        expect(preferEquipmentCopy(list, armor.id, 'a')).toBe(list);
    });

    it('moves the chosen copy before the first copy with the same id, keeping the rest in place', () => {
        const other: EquippedItem = { id: 'rope', name: 'Rope', bulk: 0.1 };
        const list = [other, armorEntry('a'), { ...other, id: 'torch' }, armorEntry('b')];
        const next = preferEquipmentCopy(list, armor.id, 'b');
        expect(next.map(e => e.instanceId ?? e.id)).toEqual(['rope', 'b', 'a', 'torch']);
        expect(list.map(e => e.instanceId ?? e.id)).toEqual(['rope', 'a', 'torch', 'b']);
    });
});

describe('renameEquipmentEntry', () => {
    it('renames only the worn copy, not the other copies of the same item', () => {
        const worn = armorEntry('worn', { name: 'Old' });
        const other = armorEntry('other', { name: 'Altra' });
        const next = renameEquipmentEntry([other, worn], worn, 'Pelle Magica +1');
        expect(next.map(e => e.name)).toEqual(['Altra', 'Pelle Magica +1']);
        expect(next[0]).toBe(other);
    });
});

describe('shield HP survives stowing and re-equipping', () => {
    it('saves the damage on the entry when stowed and restores it on equip', () => {
        const entry: EquippedItem = { id: shield.id, instanceId: 's1', name: shield.name, bulk: 1, customization: { customName: 'Scudo di Ferro' } };
        const stowed = withShieldCurrentHp([entry], shield.id, 7);
        expect(stowed[0].customization).toEqual({ customName: 'Scudo di Ferro', currentHP: 7 });
        expect(entry.customization).toEqual({ customName: 'Scudo di Ferro' });

        const equipped = equipShieldFromInventory(character(stowed), shield, 's1');
        expect(equipped.equippedShield).toBe(shield.id);
        expect(equipped.shieldState).toEqual({ currentHp: 7, raised: false });
        expect((equipped.equipment[0].customization as { customName?: string }).customName).toBe('Scudo di Ferro');
    });

    it('starts at full HP for a shield never damaged and clamps a saved value above the maximum', () => {
        const fresh = equipShieldFromInventory(character([{ id: shield.id, instanceId: 's1', name: shield.name, bulk: 1 }]), shield, 's1');
        expect(fresh.shieldState?.currentHp).toBe(shield.hp);
        const over = equipShieldFromInventory(
            character([{ id: shield.id, instanceId: 's1', name: shield.name, bulk: 1, customization: { currentHP: 9999 } }]), shield, 's1');
        expect(over.shieldState?.currentHp).toBe(shield.maxHp);
    });

    it('leaves the list alone when there is no HP or no entry', () => {
        const list = [armorEntry('a')];
        expect(withShieldCurrentHp(list, shield.id, 5)).toBe(list);
        expect(withShieldCurrentHp(list, armor.id, undefined)).toBe(list);
    });

    it('syncs the live shield HP with the value saved from the options modal', () => {
        expect(shieldStateWithSavedHp({ currentHp: 20, raised: true }, { currentHP: 12 })).toEqual({ currentHp: 12, raised: true });
        const untouched = { currentHp: 20, raised: true };
        expect(shieldStateWithSavedHp(untouched, { customName: 'x' })).toBe(untouched);
        expect(shieldStateWithSavedHp(undefined, { currentHP: 3 })).toBeUndefined();
    });
});

describe('customization survives export / import', () => {
    it('keeps runes, customization and shield HP through JSON and migrateCharacter', () => {
        const entry = armorEntry('a1', {
            runes: { potencyRune: 2, resilientRune: 2, propertyRunes: ['ready'] },
            customization: {
                customName: 'N', bonusAC: 1, material: 'dragonscale', materialGrade: 'standard',
                dexCapOverride: 4, bulkOverride: 2, checkPenaltyOverride: 0, speedPenaltyOverride: 0,
            },
        });
        const sh: EquippedItem = {
            id: shield.id, instanceId: 's1', name: shield.name, bulk: 1,
            runes: { reinforcingRune: 1 }, customization: { currentHP: 11, hardnessOverride: 6 },
        };
        const original = equipShieldFromInventory(equipArmorFromInventory(character([entry, sh]), armor, 'a1'), shield, 's1');
        const roundTrip = migrateCharacter(JSON.parse(JSON.stringify(original)) as Character);
        const a = roundTrip.equipment.find(e => e.instanceId === 'a1')!;
        const s = roundTrip.equipment.find(e => e.instanceId === 's1')!;
        expect(a.runes).toEqual(entry.runes);
        expect(a.customization).toEqual(entry.customization);
        expect(s.runes).toEqual(sh.runes);
        expect(s.customization).toEqual(sh.customization);
        expect(roundTrip.equippedArmor).toBe(armor.id);
    });
});

describe('equippedArmorInstanceId: due copie della stessa armatura', () => {
    const copyA = armorEntry('copy-a', { runes: { potencyRune: 1 }, customization: { customName: 'Pelle A' } });
    const copyB = armorEntry('copy-b', { runes: { potencyRune: 3 }, customization: { customName: 'Pelle B', bonusAC: 1 } });
    const base = () => character([copyA, copyB]);
    const acOf = (c: Character) => calculateACWithABP(c);
    const armorStats = { id: armor.id, acBonus: armor.acBonus, dexCap: armor.dexCap };

    it('estrae solo la sostituta, anche senza istanza fissata, e lascia intatte le altre copie', () => {
        const spare = { ...copyB, containerId: 'baule' };
        const third = armorEntry('terza', { containerId: 'baule' });
        const old = { ...character([copyA, spare, third]), equippedArmor: armor.id };
        const next = withoutEquipmentEntry(old, 'copy-a');
        expect(next.equippedArmorInstanceId).toBe('copy-b');
        expect(next.equipment).toEqual([copyB, third]);
        expect(spare.containerId).toBe('baule');
        expect(withoutEquipmentEntry(old, 'terza').equipment).toEqual([copyA, spare]);
    });

    it('la perdita della copia concessa estrae dal contenitore la sostituta durante il ricalcolo', () => {
        const pg = character([{ ...copyA, grantedBy: 'feat:gone' }, { ...copyB, containerId: 'baule' }]);
        const next = recalculateCharacter({
            ...equipArmorFromInventory(pg, armor, 'copy-a'), grantedItemLedger: { 'feat:gone': 'copy-a' },
        });
        expect(next.equippedArmorInstanceId).toBe('copy-b');
        // La runa e il nome di A sopravvivono alla concessione, senza occupare il posto della sostituta.
        expect(next.equipment).toEqual(expect.arrayContaining([{ ...copyA, grantedBy: 'feat:gone', grantedInactive: true }, copyB]));
        expect(next.equipment).toHaveLength(2);
    });

    it('la copia concessa intatta sparisce e la sostituta esce dal contenitore', () => {
        const pg = character([{ ...armorEntry('copy-a'), grantedBy: 'feat:gone' }, { ...copyB, containerId: 'baule' }]);
        const next = recalculateCharacter({
            ...equipArmorFromInventory(pg, armor, 'copy-a'), grantedItemLedger: { 'feat:gone': 'copy-a' },
        });
        expect(next.equippedArmorInstanceId).toBe('copy-b');
        expect(next.equipment).toEqual([copyB]);
    });

    it('equip A -> CA di A; swap a B -> CA di B; senza riordinare l inventario il resolver usa l istanza', () => {
        const withA = equipArmorFromInventory(base(), armorStats, 'copy-a');
        expect(withA.equippedArmorInstanceId).toBe('copy-a');
        expect(getEquippedArmorEntry(withA)?.instanceId).toBe('copy-a');
        const acA = acOf(withA);

        const withB = equipArmorFromInventory(withA, armorStats, 'copy-b');
        expect(withB.equippedArmorInstanceId).toBe('copy-b');
        expect(getEquippedArmorEntry(withB)?.instanceId).toBe('copy-b');
        // potenza +3 e bonus manuale +1 contro potenza +1
        expect(acOf(withB) - acA).toBe((3 - 1) + 1);

        // Il campo, da solo, decide la copia anche quando l'ordine dell'inventario non lo riflette
        const pinned: Character = { ...withA, equippedArmorInstanceId: 'copy-b' };
        expect(pinned.equipment[0].instanceId).toBe('copy-a');
        expect(getEquippedArmorEntry(pinned)?.instanceId).toBe('copy-b');
        expect(acOf(pinned)).toBe(acOf(withB));
    });

    it('recalculateCharacter mantiene la copia scelta e il campo', () => {
        const withB = recalculateCharacter(equipArmorFromInventory(base(), armorStats, 'copy-b'));
        expect(withB.equippedArmorInstanceId).toBe('copy-b');
        expect(getEquippedArmorEntry(withB)?.customization).toEqual({ customName: 'Pelle B', bonusAC: 1 });
    });

    it('stow azzera il campo, restore (equip) lo ripristina; ricarica da JSON e migrateCharacter non lo perde', () => {
        const worn = equipArmorFromInventory(base(), armorStats, 'copy-b');
        const stowed: Character = { ...worn, equippedArmor: undefined, equippedArmorInstanceId: undefined };
        expect(getEquippedArmorEntry(stowed)).toBeUndefined();
        const restored = equipArmorFromInventory(stowed, armorStats, 'copy-b');
        expect(restored.equippedArmorInstanceId).toBe('copy-b');

        const reloaded = migrateCharacter(JSON.parse(JSON.stringify(restored)) as Character);
        expect(reloaded.equippedArmorInstanceId).toBe('copy-b');
        expect(getEquippedArmorEntry(reloaded)?.instanceId).toBe('copy-b');
        // migrateCharacter su un'armatura riposta non inventa un'armatura indossata
        const reloadedStowed = migrateCharacter(JSON.parse(JSON.stringify(stowed)) as Character);
        expect(reloadedStowed.equippedArmorInstanceId).toBeUndefined();
    });

    it('scheda vecchia senza campo: ricade sulla prima copia con quell id; id orfano o non coerente viene ripulito', () => {
        const legacy = { ...base(), equippedArmor: armor.id } as Character;
        expect(legacy.equippedArmorInstanceId).toBeUndefined();
        expect(getEquippedArmorEntry(legacy)?.instanceId).toBe('copy-a');
        expect(migrateCharacter(JSON.parse(JSON.stringify(legacy)) as Character).equippedArmorInstanceId).toBe('copy-a');

        const stale = migrateCharacter({ ...legacy, equippedArmorInstanceId: 'gone' } as Character);
        expect(stale.equippedArmorInstanceId).toBe('copy-a');
        expect(getEquippedArmorEntry({ ...legacy, equippedArmorInstanceId: 'gone' })?.instanceId).toBe('copy-a');

        // copia B cancellata dall'inventario mentre era indossata: si ricade su A
        const deleted: Character = { ...legacy, equipment: [copyA], equippedArmorInstanceId: 'copy-b' };
        expect(getEquippedArmorEntry(deleted)?.instanceId).toBe('copy-a');
    });
});

describe('equipShieldFromInventory: scudo con runa incorporata (Scudo di Drago)', () => {
    const dragon = getShields().find(s => s.name === 'Dragon Shield')!;

    it('senza entry in inventario crea l entry con la runa +3 e parte a PF pieni (84/84, non 84/20)', () => {
        const next = equipShieldFromInventory(character([]), dragon);
        const entry = next.equipment.find(e => e.id === dragon.id)!;
        expect(entry).toBeDefined();
        expect(next.equipment).toHaveLength(1);
        expect(entry.baseRunesApplied).toBe(true);
        expect((entry.runes as { reinforcingRune?: number }).reinforcingRune).toBe(3);
        expect(next.equippedShieldInstanceId).toBe(entry.instanceId);
        expect(getEquippedShieldEntry(next)?.instanceId).toBe(entry.instanceId);
        expect(next.shieldState).toEqual({ currentHp: 84, raised: false });
    });

    it('i PF correnti non superano mai il massimo', () => {
        const next = equipShieldFromInventory(character([]), { ...dragon, hp: 9999 });
        expect(next.shieldState!.currentHp).toBeLessThanOrEqual(84);
        const plain = equipShieldFromInventory(character([]), { ...shield, hp: shield.maxHp + 50 });
        expect(plain.shieldState!.currentHp).toBe(shield.maxHp);
        expect(plain.equipment).toEqual([]);
    });

    it('entry esistente non ancora fusa: la runa viene fusa subito e i PF sono pieni', () => {
        const legacy: EquippedItem = { id: dragon.id, instanceId: 'd1', name: dragon.name, bulk: 1 };
        const next = equipShieldFromInventory(character([legacy]), dragon, 'd1');
        expect(next.equipment).toHaveLength(1);
        expect(next.equipment[0].baseRunesApplied).toBe(true);
        expect(next.shieldState?.currentHp).toBe(84);
        expect(next.equippedShieldInstanceId).toBe('d1');
    });

    it('entry gia fusa e danneggiata: conserva i PF salvati', () => {
        const worn: EquippedItem = { id: dragon.id, instanceId: 'd1', name: dragon.name, bulk: 1, runes: { reinforcingRune: 3 } as never, baseRunesApplied: true, customization: { currentHP: 40 } };
        const next = equipShieldFromInventory(character([worn]), dragon, 'd1');
        expect(next.equipment[0]).toBe(worn);
        expect(next.shieldState?.currentHp).toBe(40);
    });

    it('Resolute Shield (i dati hanno 92 PF attuali su 96): appena impugnato è intero, come ogni scudo del catalogo', () => {
        const partial = getShields().filter(s => {
            const c = equipShieldFromInventory(character([]), s);
            return c.shieldState?.currentHp !== getShieldDisplayStats(c, s, getEquippedShieldEntry(c)).maxHp;
        });
        expect(partial.map(s => s.name)).toEqual([]);
    });

    describe('Campione con Scudo Benedetto: il massimo è quello dello scudo in mano', () => {
        const champion = (equipment: EquippedItem[]) => ({
            ...character(equipment), classId: getClassIdByName('Champion')!, level: 10, championData: { blessingSelections: ['blessed-shield'] },
        }) as Character;
        const stow = (c: Character) => ({ ...keepEquippedDefenseItem(c, 'shield'), equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined }) as Character;
        const plain = (): EquippedItem => ({ id: shield.id, instanceId: 's1', name: shield.name, bulk: 1 });

        it('mai imbracciato prima: 84/84', () => {
            expect(equipShieldFromInventory(champion([plain()]), shield, 's1').shieldState?.currentHp).toBe(84);
        });

        it('riposto e ripreso, intero o danneggiato: gli stessi PF', () => {
            for (const hp of [84, 83, 21, 0]) {
                const held = { ...equipShieldFromInventory(champion([plain()]), shield, 's1'), shieldState: { currentHp: hp, raised: false } };
                expect(equipShieldFromInventory(stow(held), shield, 's1').shieldState?.currentHp).toBe(hp);
            }
        });

        it('in mano a chi non ha la benedizione i PF non superano il massimo dello scudo', () => {
            const stowed = stow(equipShieldFromInventory(champion([plain()]), shield, 's1'));
            expect(equipShieldFromInventory(character(stowed.equipment), shield, 's1').shieldState?.currentHp).toBe(20);
        });
    });

    it('uno scudo comune senza entry non crea nulla', () => {
        expect(equipShieldFromInventory(character([]), shield).equipment).toEqual([]);
    });
});

describe('equippedShieldInstanceId: due copie dello stesso scudo', () => {
    const mk = (instanceId: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: shield.id, instanceId, name: shield.name, bulk: 1, ...extra });

    it('equip della seconda copia, HP salvati sull istanza giusta allo stow e ripristinati', () => {
        const first = mk('s-a', { customization: { currentHP: 3 } });
        const second = mk('s-b', { runes: { reinforcingRune: 1 } });
        const equipped = equipShieldFromInventory(character([first, second]), shield, 's-b');
        expect(equipped.equippedShieldInstanceId).toBe('s-b');
        expect(getEquippedShieldEntry(equipped)?.instanceId).toBe('s-b');

        const stowedEquipment = withShieldCurrentHp(equipped.equipment, shield.id, 5, equipped.equippedShieldInstanceId);
        expect(stowedEquipment.find(e => e.instanceId === 's-b')?.customization).toEqual({ currentHP: 5 });
        expect(stowedEquipment.find(e => e.instanceId === 's-a')?.customization).toEqual({ currentHP: 3 });

        const back = equipShieldFromInventory(character(stowedEquipment), shield, 's-b');
        expect(back.shieldState?.currentHp).toBe(5);
    });
});
