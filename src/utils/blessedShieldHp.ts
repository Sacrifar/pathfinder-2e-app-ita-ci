import type { Character, EquippedItem, ShieldCustomization } from '../types';
import { getShields } from '../data';
import { grantedShieldRune } from './championBlessingChoice';
import { reconcileShieldCurrentHp } from './customMaterials';
import { getEquippedShieldEntry } from './equippedDefense';
import { getHardlightVersion } from './hardlightBuckler';
import { getShieldMaxHp } from './shieldStats';

/** Compare only the granted rune. Edits to the real rune/material already went through Shield Options.
 * On first load the saved HP may be real damage. During play a missing mark means no previous blessing. */
export function syncBlessedShieldHp(character: Character, loading = false): Character {
    const state = character.shieldState;
    const granted = grantedShieldRune(character);
    const previous = character.shieldHpBlessing ?? (loading ? granted : 0);
    const changed = previous !== granted || (granted > 0 && character.shieldHpBlessing === undefined);
    if (!changed && state?.dormantShieldDamage === undefined) return character;

    const adjust = (id: string, entry: EquippedItem | undefined, hp: number, dormant?: number) => {
        if (!Number.isFinite(hp) || (hp === 0 && dormant === undefined)) return;
        const shield = getShields().find(s => s.id === id);
        if (!shield) return;
        const max = getShieldMaxHp(character, shield, entry, granted);
        const oldMax = previous === granted ? max : getShieldMaxHp(character, shield, entry, previous);
        // Only a zero caused by lowering the level is reversible. Any repair supersedes that memory.
        const before = hp === 0 && dormant !== undefined ? oldMax - dormant : hp;
        const currentHp = reconcileShieldCurrentHp(before, oldMax, max, 'damage');
        const dormantShieldDamage = currentHp === 0 ? oldMax - before : undefined;
        if (hp !== currentHp || dormant !== dormantShieldDamage) return { currentHp, dormantShieldDamage };
    };

    let next = character;
    if (state && character.equippedShield) {
        const result = adjust(character.equippedShield, getEquippedShieldEntry(character), state.currentHp, state.dormantShieldDamage);
        if (result) next = { ...next, shieldState: { ...state, ...result } };
    }
    if (!changed) return next;
    // The stowed copies and a dismissed barrier keep their HP on their own entries.
    let tracked = !!character.equippedShield;
    const equipment = character.equipment?.map(entry => {
        const bracelet = entry.hardlight;
        const custom = entry.customization as ShieldCustomization | undefined;
        const hp = bracelet ? bracelet.hp : custom?.currentHP;
        if (typeof hp !== 'number' || bracelet?.active) return entry;
        tracked = true;
        const barrier = bracelet && getHardlightVersion(entry.id);
        const result = adjust(barrier?.shieldId ?? entry.id, barrier ? undefined : entry, hp, entry.dormantShieldDamage);
        if (!result) return entry;
        const { currentHp, dormantShieldDamage } = result;
        return bracelet ? { ...entry, dormantShieldDamage, hardlight: { ...bracelet, hp: currentHp } }
            : { ...entry, dormantShieldDamage, customization: { ...custom, currentHP: currentHp } };
    });
    if (!tracked && character.shieldHpBlessing === undefined) return next;
    return {
        ...next, shieldHpBlessing: granted || undefined,
        ...(equipment?.some((e, i) => e !== character.equipment[i]) ? { equipment } : {}),
    };
}
