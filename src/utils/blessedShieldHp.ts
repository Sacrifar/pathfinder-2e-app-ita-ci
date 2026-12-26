import type { Character, EquippedItem, ShieldCustomization } from '../types';
import { getShields } from '../data';
import { grantedShieldRune } from './championBlessingChoice';
import { missingShieldMaterial, reconcileShieldCurrentHp } from './customMaterials';
import { getEquippedShieldEntry } from './equippedDefense';
import { isHardlightBarrierShield } from './hardlightVersions';
import { getShieldMaxHp } from './shieldStats';

/** Compare only the granted rune. Edits to the real rune/material already went through Shield Options.
 * On first load the saved HP may be real damage. During play a missing mark means no previous blessing. */
export function syncBlessedShieldHp(character: Character, loading = false, received?: EquippedItem): Character {
    const state = character.shieldState;
    const granted = grantedShieldRune(character);
    // Selling the last copy need not change the granted rune. Only real shields with saved HP
    // (in hand or stowed) need a reference for the next change of level.
    if (granted || character.shieldHpBlessing !== undefined) {
        const tracked = (id: string | undefined, hp: number | undefined) => id && Number.isFinite(hp)
            && !isHardlightBarrierShield(id) && getShields().some(s => s.id === id);
        if (!tracked(character.equippedShield, state?.currentHp)
            && !character.equipment?.some(e => tracked(e.id, (e.customization as ShieldCustomization | undefined)?.currentHP))) {
            if (character.shieldHpBlessing === undefined) return character;
            const { shieldHpBlessing: _old, ...rest } = character;
            return rest;
        }
    }
    const previous = character.shieldHpBlessing ?? (loading ? granted : 0);
    const changed = previous !== granted || (granted > 0 && (character.shieldHpBlessing === undefined || !!received));
    if (!changed && state?.dormantShieldDamage === undefined) return character;

    const adjust = (id: string, entry: EquippedItem | undefined, hp: number, dormant?: number) => {
        if (!Number.isFinite(hp) || (hp === 0 && dormant === undefined) || missingShieldMaterial(entry?.customization)) return;
        const shield = getShields().find(s => s.id === id);
        if (!shield) return;
        const max = getShieldMaxHp(character, shield, entry, granted);
        // A GM gift arrives with its own rune only, even when other copies already have the blessing.
        const oldRune = received && entry === received ? 0 : previous;
        const oldMax = oldRune === granted ? max : getShieldMaxHp(character, shield, entry, oldRune);
        // Only a zero caused by lowering the level is reversible. Any repair supersedes that memory.
        const before = hp === 0 && dormant !== undefined ? oldMax - dormant : hp;
        const currentHp = reconcileShieldCurrentHp(before, oldMax, max, 'damage');
        const dormantShieldDamage = currentHp === 0 ? oldMax - before : undefined;
        if (hp !== currentHp || dormant !== dormantShieldDamage) return { currentHp, dormantShieldDamage };
    };

    let next = character;
    if (state && character.equippedShield && !isHardlightBarrierShield(character.equippedShield)) {
        const result = adjust(character.equippedShield, getEquippedShieldEntry(character), state.currentHp, state.dormantShieldDamage);
        if (result) next = { ...next, shieldState: { ...state, ...result } };
    }
    if (!changed) return next;
    // Stowed copies keep their HP on their own entries. A projected barrier never takes a rune.
    const equipment = character.equipment?.map(entry => {
        const custom = entry.customization as ShieldCustomization | undefined;
        const hp = custom?.currentHP;
        if (typeof hp !== 'number' || isHardlightBarrierShield(entry.id)) return entry;
        const result = adjust(entry.id, entry, hp, entry.dormantShieldDamage);
        if (!result) return entry;
        const { currentHp, dormantShieldDamage } = result;
        return { ...entry, dormantShieldDamage, customization: { ...custom, currentHP: currentHp } };
    });
    return {
        ...next, shieldHpBlessing: granted || undefined,
        ...(equipment?.some((e, i) => e !== character.equipment[i]) ? { equipment } : {}),
    };
}
