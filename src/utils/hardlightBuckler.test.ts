import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, migrateCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { getGear, getShields } from '../data/pf2e-loader';
import { getAC } from './sheetStats';
import { getClassIdByName } from '../data/classMetadata';
import { buildPrintPage1 } from './printSheet';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getShieldDisplayStats, isHeldShieldBroken } from './shieldStats';
import { recalculateCharacter } from './characterRecalculator';
import { equipShieldFromInventory } from './defenseEquip';
import { getEquippedShieldEntry } from './equippedDefense';
import {
    HARDLIGHT_VERSIONS,
    activateHardlightBarrier,
    deactivateHardlightBarrier,
    getBarrierBraceletKey,
    getBarrierStatus,
    isBarrierUp,
    reconcileHardlightBarrier,
    restoreHardlightBarrierHp,
} from './hardlightBuckler';

const [BASE, GREATER, MAJOR] = HARDLIGHT_VERSIONS;
const steel = getShields().find(s => s.name === 'Steel Shield')!;
const NO_PENALTIES = {} as never;

const bracelet = (extra: Partial<EquippedItem> = {}, gearId = BASE.gearId): EquippedItem => ({
    id: gearId, instanceId: 'br1', name: 'Hardlight Buckler', bulk: 0.1, invested: true, worn: true, ...extra,
});
const steelEntry = (extra: Partial<EquippedItem> = {}): EquippedItem => ({
    id: steel.id, instanceId: 'steel1', name: steel.name, bulk: 1, ...extra,
});

function pg(equipment: EquippedItem[], extra: Partial<Character> = {}): Character {
    return { ...createEmptyCharacter(), level: 6, equipment, ...extra } as Character;
}

const activate = (c: Character, key = 'br1') => {
    const r = activateHardlightBarrier(c, key);
    if (!r.ok) throw new Error(`activation refused: ${r.reason}`);
    return r.character;
};
const liveHp = (c: Character) => c.shieldState?.currentHp;
const braceletOf = (c: Character, key = 'br1') => c.equipment!.find(e => e.instanceId === key)!;

describe('Hardlight Buckler: the three versions', () => {
    it.each([[BASE, 24, 6], [GREATER, 40, 10], [MAJOR, 56, 14]] as const)('Blessed Shield never improves the barrier (%#)', (v, maxHp, hardness) => {
        const champion = pg([bracelet({}, v.gearId)], { classId: getClassIdByName('Champion')!, championData: { blessingSelections: ['blessed-shield'] } });
        const def = getShields().find(s => s.id === v.shieldId)!;
        const up = activate(champion);
        const breakThreshold = maxHp / 2;
        for (let level = 1; level <= 20; level++) {
            const c = { ...up, level };
            expect(getShieldDisplayStats(c, def, getEquippedShieldEntry(c))).toEqual({ hardness, maxHp, brokenThreshold: breakThreshold, reinforcingRune: 0 });
            const broken = { ...c, shieldState: { raised: true, currentHp: breakThreshold } };
            const whole = { ...c, shieldState: { raised: true, currentHp: breakThreshold + 1 } };
            expect(isHeldShieldBroken(broken)).toBe(true);
            expect(isHeldShieldBroken(whole)).toBe(false);
            expect(getAC(whole, NO_PENALTIES)).toBe(getAC(broken, NO_PENALTIES) + 1);
        }
        const old = { ...up, level: 10, shieldHpBlessing: 3, shieldState: { currentHp: 88, raised: true } };
        const restored = prepareStoredCharacter(old);
        expect(liveHp(restored)).toBe(maxHp);
        expect(buildPrintPage1(restored, 'it').ac.shield).toMatchObject({ hardness, maxHp, breakThreshold });
        for (const hp of [0, 5, maxHp + 1, 88]) {
            const stored = { ...old, equippedShield: undefined, shieldState: undefined, equipment: [bracelet({ hardlight: { hp } }, v.gearId)] };
            expect(braceletOf(prepareStoredCharacter(stored)).hardlight?.hp).toBe(Math.min(hp, maxHp));
        }
    });
    it('the bracelets exist in the gear data under the ids used by the module', () => {
        for (const v of HARDLIGHT_VERSIONS) expect(getGear().some(g => g.id === v.gearId)).toBe(true);
    });

    it.each([
        [BASE, 24, 6, 12],
        [GREATER, 40, 10, 20],
        [MAJOR, 56, 14, 28],
    ])('creates a shield with the stats of its description (%#)', (version, hp, hardness, brokenThreshold) => {
        const def = getShields().find(s => s.id === version.shieldId)!;
        expect(def.maxHp).toBe(hp);
        expect(def.hp).toBe(hp);
        expect(def.hardness).toBe(hardness);
        expect(Math.floor(def.maxHp / 2)).toBe(brokenThreshold);
        expect(def.acBonus).toBe(1);
        expect(def.bulk).toBe(0);
        expect(def.temporary).toBe(true);
        // activation through the bracelet of that version
        const c = activate(pg([bracelet({}, version.gearId)]));
        expect(c.equippedShield).toBe(version.shieldId);
        expect(liveHp(c)).toBe(hp);
        expect(getBarrierStatus(c, braceletOf(c))).toMatchObject({ up: true, maxHp: hp, hp, destroyed: false });
    });

    it('the temporary shields are not listed as purchasable shields', () => {
        const buyable = getShields().filter(s => !s.temporary);
        for (const v of HARDLIGHT_VERSIONS) expect(buyable.some(s => s.id === v.shieldId)).toBe(false);
    });
});

describe('Hardlight Buckler: activation', () => {
    it('with no shield: creates the temporary shield and puts it in the slot (needs no hand, no runes, no bulk)', () => {
        const c = activate(pg([bracelet()]));
        const temp = getEquippedShieldEntry(c)!;
        expect(c.equippedShield).toBe(BASE.shieldId);
        expect(c.equippedShieldInstanceId).toBe(temp.instanceId);
        expect(temp.temporaryOf).toBe('br1');
        expect(temp.bulk).toBe(0);
        expect(temp.runes).toBeUndefined();
        expect(temp.customization).toEqual({ currentHP: 24 });
        expect(c.shieldState).toEqual({ currentHp: 24, raised: false });
        expect(braceletOf(c).hardlight).toMatchObject({ active: true, tempInstanceId: temp.instanceId });
        expect(braceletOf(c).hardlight?.previousShield).toBeUndefined();
        expect(isBarrierUp(c, braceletOf(c))).toBe(true);
        expect(getBarrierBraceletKey(c)).toBe('br1');
        // the bracelet is still worn and invested gear
        expect(braceletOf(c)).toMatchObject({ invested: true, worn: true });
    });

    it('with an equipped shield: it goes to the inventory with its HP and is remembered, it does not block the activation', () => {
        const base = equipShieldFromInventory(pg([bracelet(), steelEntry()]), steel, 'steel1');
        const damaged: Character = { ...base, shieldState: { currentHp: 9, raised: true } };
        const c = activate(damaged);
        expect(c.equippedShield).toBe(BASE.shieldId);
        const stowed = c.equipment!.find(e => e.instanceId === 'steel1')!;
        expect(stowed).toBeDefined();
        expect((stowed.customization as { currentHP?: number }).currentHP).toBe(9);
        expect(braceletOf(c).hardlight?.previousShield).toEqual({ id: steel.id, instanceId: 'steel1' });
        // the barrier starts lowered: the previous shield's raised state is not inherited
        expect(c.shieldState?.raised).toBe(false);
    });

    it('with an equipped shield that has no inventory entry: creates the entry so it can come back', () => {
        const c = activate(pg([bracelet()], { equippedShield: steel.id, shieldState: { currentHp: 15, raised: false } }));
        const prev = braceletOf(c).hardlight?.previousShield;
        expect(prev?.id).toBe(steel.id);
        const entry = c.equipment!.find(e => e.instanceId === prev?.instanceId)!;
        expect(entry.id).toBe(steel.id);
        expect((entry.customization as { currentHP?: number }).currentHP).toBe(15);
    });

    it('refuses a bracelet that is not invested, a destroyed barrier, an unknown item and a second activation', () => {
        expect(activateHardlightBarrier(pg([bracelet({ invested: false })]), 'br1')).toEqual({ ok: false, reason: 'not-invested' });
        expect(activateHardlightBarrier(pg([bracelet({ hardlight: { hp: 0 } })]), 'br1')).toEqual({ ok: false, reason: 'destroyed' });
        expect(activateHardlightBarrier(pg([steelEntry()]), 'steel1')).toEqual({ ok: false, reason: 'unknown' });
        expect(activateHardlightBarrier(pg([bracelet()]), 'missing')).toEqual({ ok: false, reason: 'unknown' });
        const up = activate(pg([bracelet()]));
        expect(activateHardlightBarrier(up, 'br1')).toEqual({ ok: false, reason: 'already-up' });
    });
});

describe('Hardlight Buckler: ending the barrier', () => {
    it('deletes the temporary shield and empties the slot when there was no previous shield', () => {
        const up = activate(pg([bracelet()]));
        const down = deactivateHardlightBarrier(up, 'br1');
        expect(down.equipment!.some(e => e.temporaryOf)).toBe(false);
        expect(down.equipment).toHaveLength(1);
        expect(down.equippedShield).toBeUndefined();
        expect(down.equippedShieldInstanceId).toBeUndefined();
        expect(down.shieldState).toBeUndefined();
        expect(braceletOf(down).hardlight?.active).toBeFalsy();
        expect(braceletOf(down).hardlight?.tempInstanceId).toBeUndefined();
    });

    it('puts the previous shield back with the same HP and deletes the barrier', () => {
        const base = equipShieldFromInventory(pg([bracelet(), steelEntry()]), steel, 'steel1');
        const up = activate({ ...base, shieldState: { currentHp: 9, raised: false } });
        const down = deactivateHardlightBarrier(up, 'br1');
        expect(down.equippedShield).toBe(steel.id);
        expect(down.equippedShieldInstanceId).toBe('steel1');
        expect(down.shieldState).toEqual({ currentHp: 9, raised: false });
        expect(down.equipment!.map(e => e.instanceId)).toEqual(expect.arrayContaining(['br1', 'steel1']));
        expect(down.equipment!.some(e => e.id === BASE.shieldId)).toBe(false);
        expect(braceletOf(down).hardlight?.previousShield).toBeUndefined();
    });

    it('does not bring back a previous shield that was sold or deleted meanwhile', () => {
        const base = equipShieldFromInventory(pg([bracelet(), steelEntry()]), steel, 'steel1');
        const up = activate(base);
        const gone: Character = { ...up, equipment: up.equipment!.filter(e => e.instanceId !== 'steel1') };
        const down = deactivateHardlightBarrier(gone, 'br1');
        expect(down.equippedShield).toBeUndefined();
        expect(down.shieldState).toBeUndefined();
    });

    it('the barrier HP are remembered on the bracelet between two activations (10 damage -> end -> activate = 14, not 24)', () => {
        const up = activate(pg([bracelet()]));
        const hit: Character = { ...up, shieldState: { currentHp: 14, raised: true } };
        const down = deactivateHardlightBarrier(hit, 'br1');
        expect(braceletOf(down).hardlight?.hp).toBe(14);
        expect(getBarrierStatus(down, braceletOf(down))).toMatchObject({ up: false, hp: 14, maxHp: 24 });
        const again = activate(down);
        expect(liveHp(again)).toBe(14);
        expect((getEquippedShieldEntry(again)!.customization as { currentHP?: number }).currentHP).toBe(14);
        // a brand new temporary entry every time: the old one is gone
        expect(again.equipment!.filter(e => e.temporaryOf)).toHaveLength(1);
    });

    it('a destroyed barrier (0 HP) keeps the bracelet unusable until the HP are restored by hand', () => {
        const up = activate(pg([bracelet()]));
        const down = deactivateHardlightBarrier({ ...up, shieldState: { currentHp: 0, raised: false } }, 'br1');
        expect(getBarrierStatus(down, braceletOf(down))).toMatchObject({ up: false, hp: 0, destroyed: true });
        expect(activateHardlightBarrier(down, 'br1')).toEqual({ ok: false, reason: 'destroyed' });
        const repaired = restoreHardlightBarrierHp(down, 'br1');
        expect(getBarrierStatus(repaired, braceletOf(repaired))).toMatchObject({ hp: 24, destroyed: false });
        expect(liveHp(activate(repaired))).toBe(24);
    });

    it('restoring the HP while the barrier is up refills the live shield and its entry', () => {
        const up = activate(pg([bracelet()]));
        const hit: Character = { ...up, shieldState: { currentHp: 5, raised: true } };
        const fixed = restoreHardlightBarrierHp(hit, 'br1');
        expect(fixed.shieldState).toEqual({ currentHp: 24, raised: true });
        expect((getEquippedShieldEntry(fixed)!.customization as { currentHP?: number }).currentHP).toBe(24);
    });
});

describe('Hardlight Buckler: armor class', () => {
    const ac = (c: Character) => getAC(c, NO_PENALTIES);

    it('+1 circumstance only while the barrier is raised, like any shield', () => {
        const up = activate(pg([bracelet()]));
        const lowered = ac(up);
        expect(ac({ ...up, shieldState: { currentHp: 24, raised: true } })).toBe(lowered + 1);
        expect(ac(deactivateHardlightBarrier(up, 'br1'))).toBe(lowered);
    });

    it('a raised barrier below its Broken Threshold gives no bonus', () => {
        const up = activate(pg([bracelet()]));
        const lowered = ac(up);
        expect(ac({ ...up, shieldState: { currentHp: 11, raised: true } })).toBe(lowered);
        expect(ac({ ...up, shieldState: { currentHp: 12, raised: true } })).toBe(lowered);
        expect(ac({ ...up, shieldState: { currentHp: 13, raised: true } })).toBe(lowered + 1);
    });
});

describe('Hardlight Buckler: reconcile on recalculation', () => {
    it('returns the same object when there is nothing to fix', () => {
        const plain = pg([bracelet(), steelEntry()]);
        expect(reconcileHardlightBarrier(plain)).toBe(plain);
        const up = activate(plain);
        expect(reconcileHardlightBarrier(up)).toBe(up);
        expect(recalculateCharacter(up).equippedShield).toBe(BASE.shieldId);
    });

    it('a bracelet that is not invested any more ends the barrier and brings the previous shield back', () => {
        const base = equipShieldFromInventory(pg([bracelet(), steelEntry()]), steel, 'steel1');
        const up = activate({ ...base, shieldState: { currentHp: 11, raised: false } });
        const off: Character = { ...up, equipment: up.equipment!.map(e => (e.instanceId === 'br1' ? { ...e, invested: false } : e)) };
        const next = recalculateCharacter(off);
        expect(next.equipment!.some(e => e.temporaryOf)).toBe(false);
        expect(next.equippedShield).toBe(steel.id);
        expect(next.shieldState?.currentHp).toBe(11);
        expect(next.equipment!.find(e => e.instanceId === 'br1')?.hardlight?.active).toBeFalsy();
    });

    it('a bracelet that was deleted removes the orphan temporary shield', () => {
        const up = activate(pg([bracelet()]));
        const gone: Character = { ...up, equipment: up.equipment!.filter(e => e.instanceId !== 'br1') };
        const next = recalculateCharacter(gone);
        expect(next.equipment!.some(e => e.temporaryOf)).toBe(false);
        expect(next.equippedShield).toBeUndefined();
    });

    it('swapping the shield by hand ends the barrier: its entry is deleted and its HP stay on the bracelet', () => {
        const up = activate(pg([bracelet(), steelEntry()]));
        const hit = { ...up, shieldState: { currentHp: 17, raised: false } } as Character;
        const swapped = equipShieldFromInventory(hit, steel, 'steel1');
        const next = recalculateCharacter(swapped);
        expect(next.equippedShield).toBe(steel.id);
        expect(next.equipment!.some(e => e.temporaryOf)).toBe(false);
        expect(next.equipment!.find(e => e.instanceId === 'br1')?.hardlight?.active).toBeFalsy();
        expect(next.equipment!.find(e => e.instanceId === 'br1')?.hardlight?.hp).toBeDefined();
    });

    it('a bracelet flagged active whose temporary entry vanished is cleaned up', () => {
        const up = activate(pg([bracelet()]));
        const broken: Character = { ...up, equipment: up.equipment!.filter(e => !e.temporaryOf) };
        const next = reconcileHardlightBarrier(broken);
        expect(next.equipment!.find(e => e.instanceId === 'br1')?.hardlight?.active).toBeFalsy();
    });
});

describe('Hardlight Buckler: save and reload', () => {
    it('the up barrier survives JSON + migrateCharacter + recalculation', () => {
        const base = equipShieldFromInventory(pg([bracelet(), steelEntry()]), steel, 'steel1');
        const up = activate({ ...base, shieldState: { currentHp: 13, raised: false } });
        const reloaded = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(up)) as Character));
        expect(reloaded.equippedShield).toBe(BASE.shieldId);
        expect(isBarrierUp(reloaded, braceletOf(reloaded))).toBe(true);
        expect(getBarrierBraceletKey(reloaded)).toBe('br1');
        const down = deactivateHardlightBarrier(reloaded, 'br1');
        expect(down.equippedShield).toBe(steel.id);
        expect(down.shieldState?.currentHp).toBe(13);
    });

    it('the remembered HP of a lowered barrier survive JSON + migrateCharacter', () => {
        const up = activate(pg([bracelet()]));
        const down = deactivateHardlightBarrier({ ...up, shieldState: { currentHp: 8, raised: false } }, 'br1');
        const reloaded = recalculateCharacter(migrateCharacter(JSON.parse(JSON.stringify(down)) as Character));
        expect(getBarrierStatus(reloaded, braceletOf(reloaded))).toMatchObject({ up: false, hp: 8 });
    });
});
