/**
 * B503: a granted shield that is carried and becomes inactive (source above the level / invalid) is stowed like the
 * worn armor: no AC, not raisable, no Shield Block. Back at level it is carried again with the HP saved on its entry.
 * No real feat grants a shield, so `getActiveRules` is wrapped: a fake feat (level 5) grants a Steel Shield.
 */
import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest';
import type { Character, EquippedItem } from '../types';
import * as activeRulesModule from './activeRules';

// The suite runs with isolate:false: a vi.mock of ./activeRules would not reach modules cached by an earlier file in the worker,
// and vi.resetModules() would load another copy of the whole dataset (M2, memory). A spy on the export is seen by every caller
// that reads it through the import binding (recalculator, grantedItems...) and is restored at the end of the file.
const realGetActiveRules = activeRulesModule.getActiveRules;
let activeRulesSpy: { mockRestore: () => void } | undefined;

let recalculateCharacter: typeof import('./characterRecalculator').recalculateCharacter;
let getAC: typeof import('./sheetStats').getAC;
let calculateConditionPenalties: typeof import('./conditionModifiers').calculateConditionPenalties;
let syncGrantedItems: typeof import('./grantedItems').syncGrantedItems;
let getEquippedShieldEntry: typeof import('./equippedDefense').getEquippedShieldEntry;
let getShields: typeof import('../data/pf2e-loader').getShields;
let createEmptyCharacter: typeof import('../types').createEmptyCharacter;
let classes: typeof import('../data').classes;

beforeAll(async () => {
    activeRulesSpy = vi.spyOn(activeRulesModule, 'getActiveRules').mockImplementation((character: Character, keys?: string[]) => {
        const out = realGetActiveRules(character, keys);
        if (keys?.length === 1 && keys[0] === 'GrantItem' && character.level >= 5) {
            out.push({
                rule: { key: 'GrantItem', uuid: 'Compendium.pf2e.equipment-srd.Item.Steel Shield' },
                source: { kind: 'feat', id: 'fake-shield-grant', name: 'Fake Shield Grant', slug: 'fake-shield-grant', level: 5 },
                selections: {},
            });
        }
        return out;
    });
    ({ createEmptyCharacter } = await import('../types'));
    ({ classes } = await import('../data'));
    ({ getShields } = await import('../data/pf2e-loader'));
    ({ recalculateCharacter } = await import('./characterRecalculator'));
    ({ getAC } = await import('./sheetStats'));
    ({ calculateConditionPenalties } = await import('./conditionModifiers'));
    ({ syncGrantedItems } = await import('./grantedItems'));
    ({ getEquippedShieldEntry } = await import('./equippedDefense'));
}, 120000);
afterAll(() => { activeRulesSpy?.mockRestore(); });

const steel = () => getShields().find(s => s.name === 'Steel Shield')!;
const ac = (c: Character) => getAC(c, calculateConditionPenalties([]));
const fighter = (level: number, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: classes.find(c => c.name === 'Fighter')!.id, level, ...extra } as Character);
const entryOf = (c: Character) => c.equipment.find(e => e.id === steel().id)!;

describe('scudo concesso inattivo (B503)', () => {
    it('voce attiva e imbracciata con lo scudo alzato: +2 alla CA, scudo alzabile', () => {
        const base = recalculateCharacter(fighter(5));
        const entry = entryOf(base);
        expect(entry.grantedBy).toBe('feat:fake-shield-grant');
        expect(entry.grantedInactive).toBeFalsy();
        const carried = recalculateCharacter({ ...base, equippedShield: steel().id, equippedShieldInstanceId: entry.instanceId, shieldState: { currentHp: 20, raised: true } });
        expect(carried.equippedShield).toBe(steel().id);
        expect(ac(carried)).toBe(ac({ ...carried, shieldState: { currentHp: 20, raised: false } }) + steel().acBonus);
    });

    it('voce gia\' inattiva e ancora imbracciata (salvataggio vecchio): il ricalcolo la toglie, niente bonus CA', () => {
        const base = recalculateCharacter(fighter(5));
        const entry = entryOf(base);
        const stored: Character = {
            ...base,
            equipment: base.equipment.map(e => (e === entry ? { ...e, grantedInactive: true } : e)),
            equippedShield: steel().id,
            equippedShieldInstanceId: entry.instanceId,
            shieldState: { currentHp: 17, raised: true },
        };
        // the source is below the level: the entry is inactive for real
        const low = recalculateCharacter({ ...stored, level: 4 });
        expect(entryOf(low).grantedInactive).toBe(true);
        expect(low.equippedShield).toBeUndefined();
        expect(low.equippedShieldInstanceId).toBeUndefined();
        expect(low.shieldState).toBeUndefined();
        expect(ac(low)).toBe(ac({ ...low, equippedShield: undefined, shieldState: { currentHp: 0, raised: false } }));
        // the saved HP stay on the entry
        expect((entryOf(low).customization as { currentHP?: number } | undefined)?.currentHP).toBe(17);
        // already inactive and stored as carried (no transition this time): repaired as well
        const again = syncGrantedItems({ ...low, equippedShield: steel().id, equippedShieldInstanceId: entry.instanceId, shieldState: { currentHp: 17, raised: true } });
        expect(again.equippedShield).toBeUndefined();
        expect(again.shieldState).toBeUndefined();
    });

    it('stesso PG a livello 4: nessun bonus scudo alla CA, scudo non alzabile (non imbracciato)', () => {
        const base = recalculateCharacter(fighter(5));
        const entry = entryOf(base);
        const carried = recalculateCharacter({ ...base, equippedShield: steel().id, equippedShieldInstanceId: entry.instanceId, shieldState: { currentHp: 20, raised: true } });
        const withShield = ac(carried);
        const low = recalculateCharacter({ ...carried, level: 4 });
        expect(ac(low)).toBeLessThan(withShield);
        expect(low.equippedShield).toBeUndefined();
        expect(low.shieldState?.raised).toBeFalsy();
    });

    it('ciclo livello giu\'/su: lo scudo torna imbracciato (abbassato) con i PF salvati e le rune della voce', () => {
        const base = recalculateCharacter(fighter(5));
        const entry = entryOf(base);
        const runes = { reinforcingRune: 1 } as unknown as EquippedItem['runes'];
        const carried = recalculateCharacter({
            ...base,
            equipment: base.equipment.map(e => (e === entry ? { ...e, runes } : e)),
            equippedShield: steel().id, equippedShieldInstanceId: entry.instanceId, shieldState: { currentHp: 9, raised: true },
        });
        const low = recalculateCharacter({ ...carried, level: 4 });
        expect(low.equippedShield).toBeUndefined();
        expect(entryOf(low).releasedFromSlot).toBe('shield');
        const up = recalculateCharacter({ ...low, level: 5 });
        expect(entryOf(up).grantedInactive).toBeFalsy();
        expect(entryOf(up).releasedFromSlot).toBeUndefined();
        expect(entryOf(up).instanceId).toBe(entry.instanceId);
        expect(entryOf(up).runes).toEqual(runes);
        expect(up.equippedShield).toBe(steel().id);
        expect(up.equippedShieldInstanceId).toBe(entry.instanceId);
        expect(up.shieldState).toEqual({ currentHp: 9, raised: false });
        // another shield carried meanwhile is not replaced
        const other = getShields().find(s => s.id !== steel().id)!;
        const otherEntry: EquippedItem = { id: other.id, instanceId: 'other-shield', name: other.name, bulk: other.bulk };
        const swapped = recalculateCharacter({ ...low, level: 5, equipment: [...low.equipment, otherEntry], equippedShield: other.id, equippedShieldInstanceId: 'other-shield', shieldState: { currentHp: other.hp, raised: false } });
        expect(swapped.equippedShield).toBe(other.id);
    });

    it('scudo concesso nello zaino (non imbracciato): livello 5->4->5 resta nello zaino', () => {
        const base = recalculateCharacter(fighter(5));
        expect(base.equippedShield).toBeFalsy();
        const low = recalculateCharacter({ ...base, level: 4 });
        expect(entryOf(low)).toMatchObject({ grantedInactive: true });
        expect(entryOf(low).releasedFromSlot).toBeUndefined();
        const up = recalculateCharacter({ ...low, level: 5 });
        expect(entryOf(up).grantedInactive).toBeFalsy();
        expect(entryOf(up).releasedFromSlot).toBeUndefined();
        expect(up.equippedShield).toBeFalsy();
    });

    it('salvataggio senza equippedShieldInstanceId, due scudi con lo stesso id (concesso inattivo + comprato): resta imbracciato quello comprato, pannello e ricalcolo concordano', () => {
        const base = recalculateCharacter(fighter(5));
        const granted = entryOf(base);
        const bought: EquippedItem = { id: steel().id, instanceId: 'bought-steel', name: steel().name, bulk: steel().bulk };
        const stored: Character = {
            ...base,
            equipment: [{ ...granted, grantedInactive: true }, bought],
            equippedShield: steel().id,
            equippedShieldInstanceId: undefined,
            shieldState: { currentHp: 20, raised: true },
        };
        expect(getEquippedShieldEntry(stored)?.instanceId).toBe('bought-steel');
        const low = recalculateCharacter({ ...stored, level: 4 });
        expect(low.equippedShield).toBe(steel().id);
        expect(low.shieldState?.raised).toBe(true);
        expect(low.equipment.find(e => e.instanceId === 'bought-steel')?.releasedFromSlot).toBeUndefined();
    });

    it('un altro scudo imbracciato non viene toccato quando quello concesso e\' inattivo', () => {
        const base = recalculateCharacter(fighter(5));
        const other = getShields().find(s => s.id !== steel().id)!;
        const otherEntry: EquippedItem = { id: other.id, instanceId: 'other-shield', name: other.name, bulk: other.bulk };
        const carried = recalculateCharacter({ ...base, equipment: [...base.equipment, otherEntry], equippedShield: other.id, equippedShieldInstanceId: 'other-shield', shieldState: { currentHp: other.hp, raised: true } });
        const low = recalculateCharacter({ ...carried, level: 4 });
        expect(low.equippedShield).toBe(other.id);
        expect(low.shieldState?.raised).toBe(true);
    });
});
