import type { Character, EquippedItem } from '../types';
import { getShields } from '../data/pf2e-loader';
import { generateInstanceId, itemKey, matchesItemKey } from './equipmentInstance';
import { equipShieldFromInventory, withShieldCurrentHp } from './defenseEquip';
import { getEquippedShieldEntry } from './equippedDefense';
import { getHardlightVersion, isHardlightBarrierShield, type HardlightVersion } from './hardlightVersions';
export { HARDLIGHT_VERSIONS, getHardlightVersion, isHardlightBarrierShield, type HardlightVersion } from './hardlightVersions';

/**
 * Hardlight Buckler (bracelet, 3 versions). The item stays worn/invested gear; its activation "Hardlight Barrier" CREATES a temporary
 * shield with the stats of the version (24/40/56 HP, Hardness 6/10/14, BT 12/20/28) and puts it in the shield slot: it needs no hand,
 * takes no runes or materials, and gives the usual +1 circumstance bonus to AC only while raised.
 *
 *  - A shield already in the slot is stowed in the inventory, remembered, and put back when the barrier ends.
 *  - Ending the barrier deletes the temporary shield; its current HP stay on the bracelet (`hardlight.hp`): it does not restart full.
 *  - Left to the player (text): Sustain to keep it up, +3/+5/+7 HP per round below the BT, 24 hours of repair if destroyed,
 *    the resummon after 3 rounds with full HP of the greater/major versions, the Reflex/force aura of the major one.
 */

const shieldDef = (id: string) => getShields().find(s => s.id === id);

/** The temporary shield entry of a bracelet, when it exists. */
function tempEntryOf(character: Character, bracelet: EquippedItem): EquippedItem | undefined {
    const id = bracelet.hardlight?.tempInstanceId;
    return id ? (character.equipment ?? []).find(e => e.instanceId === id && !!e.temporaryOf) : undefined;
}

/** The barrier is really up: flagged active, its entry exists and it is the shield in the slot. */
export function isBarrierUp(character: Character, bracelet: EquippedItem): boolean {
    const version = getHardlightVersion(bracelet.id);
    const temp = tempEntryOf(character, bracelet);
    return !!(version && bracelet.hardlight?.active && temp && character.equippedShield === version.shieldId && character.equippedShieldInstanceId === temp.instanceId);
}

export interface BarrierStatus {
    version: HardlightVersion;
    up: boolean;
    maxHp: number;
    /** Current HP: the live shield while it is up, else the remembered value (full when never used) */
    hp: number;
    /** HP reached 0: the bracelet is unusable for 24 hours (the player restores it by hand) */
    destroyed: boolean;
}

export function getBarrierStatus(character: Character, bracelet: EquippedItem): BarrierStatus | undefined {
    const version = getHardlightVersion(bracelet.id);
    const def = version ? shieldDef(version.shieldId) : undefined;
    if (!version || !def) return undefined;
    const up = isBarrierUp(character, bracelet);
    const maxHp = def.maxHp;
    const hp = Math.min(maxHp, up ? Math.max(0, character.shieldState?.currentHp ?? maxHp) : bracelet.hardlight?.hp ?? maxHp);
    return { version, up, maxHp, hp, destroyed: hp <= 0 };
}

const withBracelet = (equipment: EquippedItem[], key: string, change: (b: EquippedItem) => EquippedItem): EquippedItem[] =>
    equipment.map(e => (matchesItemKey(e, key) ? change(e) : e));

export type HardlightActivationResult =
    | { ok: true; character: Character }
    | { ok: false; reason: 'not-invested' | 'destroyed' | 'already-up' | 'unknown' };

/** Old saves could include a Champion rune in both the temporary shield and the bracelet's stored HP. */
export function restoreHardlightHp(character: Character): Character {
    let updated = character;
    const state = character.shieldState;
    const held = character.equippedShield;
    if (state && held && isHardlightBarrierShield(held)) {
        const def = shieldDef(held);
        if (def && (state.currentHp > def.maxHp || state.dormantShieldDamage !== undefined)) {
            updated = { ...updated, shieldState: { ...state, currentHp: Math.min(state.currentHp, def.maxHp), dormantShieldDamage: undefined } };
        }
    }
    const equipment = character.equipment?.map(entry => {
        const version = getHardlightVersion(entry.id);
        const id = version?.shieldId ?? (isHardlightBarrierShield(entry.id) ? entry.id : undefined);
        const def = id && shieldDef(id);
        if (!def) return entry;
        const hp = entry.hardlight?.hp;
        const custom = entry.customization;
        if (hp !== undefined && hp > def.maxHp) return { ...entry, hardlight: { ...entry.hardlight, hp: def.maxHp }, dormantShieldDamage: undefined };
        if (custom && 'currentHP' in custom && typeof custom.currentHP === 'number' && custom.currentHP > def.maxHp) {
            return { ...entry, customization: { ...custom, currentHP: def.maxHp }, dormantShieldDamage: undefined };
        }
        return entry.dormantShieldDamage !== undefined ? { ...entry, dormantShieldDamage: undefined } : entry;
    });
    return equipment?.some((e, i) => e !== character.equipment[i]) ? { ...updated, equipment } : updated;
}

/** Raise the barrier: temporary shield into the slot, the previous shield (if any) to the inventory and remembered. */
export function activateHardlightBarrier(character: Character, braceletKey: string): HardlightActivationResult {
    let equipment = character.equipment ?? [];
    const bracelet = equipment.find(e => matchesItemKey(e, braceletKey));
    const version = bracelet ? getHardlightVersion(bracelet.id) : undefined;
    const def = version ? shieldDef(version.shieldId) : undefined;
    if (!bracelet || !version || !def) return { ok: false, reason: 'unknown' };
    if (isBarrierUp(character, bracelet)) return { ok: false, reason: 'already-up' };
    if (!bracelet.invested) return { ok: false, reason: 'not-invested' };
    const hp = getBarrierStatus(character, bracelet)!.hp;
    if (hp <= 0) return { ok: false, reason: 'destroyed' };

    // A leftover entry of an earlier barrier never stays next to the new one
    equipment = equipment.filter(e => e.temporaryOf !== braceletKey);

    // The shield in the slot goes to the inventory (with its HP) and is remembered
    let previousShield: HardlightBarrierPrevious | undefined;
    if (character.equippedShield && !isHardlightBarrierShield(character.equippedShield)) {
        const prevEntry = getEquippedShieldEntry({ ...character, equipment });
        const prevDef = shieldDef(character.equippedShield);
        if (prevEntry) {
            equipment = withShieldCurrentHp(equipment, prevEntry.id, character.shieldState?.currentHp, prevEntry.instanceId);
            previousShield = { id: prevEntry.id, instanceId: prevEntry.instanceId };
        } else if (prevDef) {
            const instanceId = generateInstanceId();
            equipment = [...equipment, {
                id: prevDef.id, instanceId, name: prevDef.name, bulk: prevDef.bulk, invested: false, worn: false,
                ...(typeof character.shieldState?.currentHp === 'number' ? { customization: { currentHP: character.shieldState.currentHp } } : {}),
            }];
            previousShield = { id: prevDef.id, instanceId };
        }
    }

    const tempInstanceId = generateInstanceId();
    const temp: EquippedItem = {
        id: def.id, instanceId: tempInstanceId, name: def.name, bulk: 0, invested: false, worn: false,
        temporaryOf: braceletKey,
        customization: { currentHP: hp },
    };
    equipment = [
        ...withBracelet(equipment, braceletKey, b => ({ ...b, hardlight: { ...b.hardlight, active: true, tempInstanceId, previousShield } })),
        temp,
    ];
    return { ok: true, character: equipShieldFromInventory({ ...character, equipment }, def, tempInstanceId) };
}

type HardlightBarrierPrevious = NonNullable<NonNullable<EquippedItem['hardlight']>['previousShield']>;

/** Remove every trace of a bracelet's temporary shield from the character; optionally put the previous shield back. */
function endBarrier(character: Character, braceletKey: string, restorePrevious: boolean): Character {
    const equipment0 = character.equipment ?? [];
    const bracelet = equipment0.find(e => matchesItemKey(e, braceletKey));
    if (!bracelet) {
        // The bracelet is gone (sold, deleted): the orphan barrier goes with it; the shield it replaced stays in the inventory
        const orphan = equipment0.find(e => e.temporaryOf === braceletKey);
        if (!orphan) return character;
        const inSlotNow = !!character.equippedShield && isHardlightBarrierShield(character.equippedShield)
            && (!character.equippedShieldInstanceId || character.equippedShieldInstanceId === orphan.instanceId);
        const cleaned: Character = { ...character, equipment: equipment0.filter(e => e.temporaryOf !== braceletKey) };
        return inSlotNow ? { ...cleaned, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined } : cleaned;
    }
    const state = bracelet.hardlight;
    const temp = tempEntryOf(character, bracelet) ?? equipment0.find(e => e.temporaryOf === braceletKey);
    const version = getHardlightVersion(bracelet.id);
    const inSlot = !!version && character.equippedShield === version.shieldId;
    // HP of the barrier go back to the bracelet: the live value while it is in the slot, else what its entry kept
    const liveHp = inSlot ? character.shieldState?.currentHp : (temp?.customization as { currentHP?: number } | undefined)?.currentHP;
    const hp = typeof liveHp === 'number' ? Math.max(0, liveHp) : state?.hp;

    const equipment = withBracelet(equipment0.filter(e => e.temporaryOf !== braceletKey), braceletKey, b => ({
        ...b,
        dormantShieldDamage: inSlot ? character.shieldState?.dormantShieldDamage : temp?.dormantShieldDamage,
        hardlight: { ...(typeof hp === 'number' ? { hp } : {}) },
    }));
    let next: Character = { ...character, equipment };
    if (inSlot) {
        const prev = restorePrevious ? state?.previousShield : undefined;
        const prevDef = prev ? shieldDef(prev.id) : undefined;
        const prevStillThere = !!prev && equipment.some(e => e.id === prev.id && (!prev.instanceId || e.instanceId === prev.instanceId));
        next = prev && prevDef && prevStillThere
            ? equipShieldFromInventory(next, prevDef, prev.instanceId)
            : { ...next, equippedShield: undefined, equippedShieldInstanceId: undefined, shieldState: undefined };
    }
    return next;
}

/** End the barrier: the temporary shield is deleted, its HP stay on the bracelet, the shield that was in the slot comes back. */
export function deactivateHardlightBarrier(character: Character, braceletKey: string): Character {
    return endBarrier(character, braceletKey, true);
}

/** The bracelet that made the shield now in the slot (to end the barrier from the Defense panel), if it is a barrier. */
export function getBarrierBraceletKey(character: Character): string | undefined {
    if (!isHardlightBarrierShield(character.equippedShield)) return undefined;
    const temp = getEquippedShieldEntry(character);
    return temp?.temporaryOf;
}

/** Repair the barrier by hand (after the 24 hours of a destroyed one, or any time): HP full again. */
export function restoreHardlightBarrierHp(character: Character, braceletKey: string): Character {
    const bracelet = (character.equipment ?? []).find(e => matchesItemKey(e, braceletKey));
    const status = bracelet ? getBarrierStatus(character, bracelet) : undefined;
    if (!bracelet || !status) return character;
    if (status.up) {
        return {
            ...character,
            shieldState: { raised: false, ...character.shieldState, currentHp: status.maxHp },
            equipment: (character.equipment ?? []).map(e => (e.temporaryOf === braceletKey ? { ...e, customization: { ...(e.customization as object | undefined), currentHP: status.maxHp } } : e)),
        };
    }
    return { ...character, equipment: withBracelet(character.equipment ?? [], braceletKey, b => ({ ...b, dormantShieldDamage: undefined, hardlight: { ...b.hardlight, hp: status.maxHp } })) };
}

/**
 * Keeps the barrier consistent on every recalculation (the player can take the bracelet off, swap the shield by hand, sell it...):
 *  - bracelet gone, or not invested any more -> the barrier ends (previous shield back when the barrier was in the slot);
 *  - the barrier is no longer the shield in the slot -> it ended: its entry is deleted and its HP stay on the bracelet;
 *  - a temporary entry no bracelet owns is deleted.
 * Returns the same object when nothing needs fixing.
 */
export function reconcileHardlightBarrier(character: Character): Character {
    const equipment = character.equipment ?? [];
    if (!equipment.some(e => e.temporaryOf || e.hardlight)) return character;
    let next = character;
    for (const e of equipment) {
        if (!e.temporaryOf) continue;
        const bracelet = (next.equipment ?? []).find(b => matchesItemKey(b, e.temporaryOf!) && !!getHardlightVersion(b.id));
        if (!bracelet || !bracelet.invested) next = endBarrier(next, e.temporaryOf, true);
        else if (!isBarrierUp(next, bracelet)) next = endBarrier(next, e.temporaryOf, false);
    }
    // A bracelet flagged active whose entry vanished (deleted by hand)
    for (const e of next.equipment ?? []) {
        if (e.hardlight?.active && !isBarrierUp(next, e)) next = endBarrier(next, itemKey(e), false);
    }
    return next;
}
