/**
 * Holy Healing (GM Core, «Holy» rune): reaction, once per day, when you critically succeed at a Strike against an unholy creature with the weapon: you regain
 * Hit Points equal to double THAT CREATURE's level. The sheet does not know that level: the player types it. The use is kept on the inventory entry that hosts the
 * rune, with its other item casts (`grantedSpellCasts`: saved with the sheet, cleared by the daily preparations); the Mind Smith's mind weapon is not an entry, so
 * its use is `mindWeaponHealingUsed` on the character. The construct gets no such button: a minion has no reactions.
 */
import type { Character, EquippedItem } from '../types/character';
import { itemKey } from './equipmentInstance';
import { FIST_WEAPON_ID, getHandwrapsItem } from './fistStrike';
import { isMindWeapon } from './mindSmithWeapon';
import { applyHpChange } from './sheetCharacterActions';

const USE_KEY = 'holy-healing';

/** The entry that carries the rune of this Strike: the weapon itself, or the handwraps for an unarmed Strike (they are one item, whatever the Strike) */
function hostOf(character: Character, strikeKey: string): EquippedItem | undefined {
    const own = strikeKey === FIST_WEAPON_ID ? undefined : (character.equipment ?? []).find(item => itemKey(item) === strikeKey);
    return own ?? getHandwrapsItem(character);
}

/** Whether the use of the day is spent; null when this Strike has nowhere to keep it */
export function isHolyHealingUsed(character: Character, strikeKey: string): boolean | null {
    if (isMindWeapon({ id: strikeKey })) return !!character.mindWeaponHealingUsed;
    const host = hostOf(character, strikeKey);
    return host ? (host.grantedSpellCasts?.[USE_KEY] ?? 0) > 0 : null;
}

export const holyHealingAmount = (creatureLevel: number): number => (Number.isFinite(creatureLevel) ? Math.max(0, 2 * Math.floor(creatureLevel)) : 0);

function setUse(character: Character, strikeKey: string, used: boolean): Character {
    if (isMindWeapon({ id: strikeKey })) {
        const { mindWeaponHealingUsed: _used, ...rest } = character;
        return (used ? { ...rest, mindWeaponHealingUsed: true } : rest) as Character;
    }
    const host = hostOf(character, strikeKey)!;
    const { grantedSpellCasts, ...rest } = host;
    const { [USE_KEY]: _spent, ...others } = grantedSpellCasts ?? {};
    const casts: Record<string, number> = used ? { ...others, [USE_KEY]: 1 } : others;
    const item: EquippedItem = Object.keys(casts).length ? { ...rest, grantedSpellCasts: casts } : rest;
    return { ...character, equipment: character.equipment.map(entry => (entry === host ? item : entry)) };
}

/** Heals (never above the maximum) and spends the use of the day; unchanged when already used or when the level gives nothing */
export function applyHolyHealing(character: Character, strikeKey: string, creatureLevel: number): Character {
    const amount = holyHealingAmount(creatureLevel);
    if (!amount || isHolyHealingUsed(character, strikeKey) !== false) return character;
    return applyHpChange(setUse(character, strikeKey, true), { current: Math.min(character.hitPoints.max, character.hitPoints.current + amount) }, 'healing');
}

/** A misclick: the use comes back, the Hit Points are the player's to adjust */
export function restoreHolyHealing(character: Character, strikeKey: string): Character {
    return isHolyHealingUsed(character, strikeKey) ? setUse(character, strikeKey, false) : character;
}
