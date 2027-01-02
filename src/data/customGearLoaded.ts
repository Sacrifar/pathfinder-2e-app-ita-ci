/**
 * Custom Pack gear definitions converted to the loader's shapes, so getWeapons()/getArmor()/getShields()
 * (and every lookup built on them: inventory, AC, Dex cap, attacks) see homebrew items with no special cases.
 */

import type { LoadedArmor, LoadedShield, LoadedWeapon } from './pf2e-loader';
import type { CustomArmor, CustomShield, CustomWeapon } from '../types/customGear';
import { getCustomArmors, getCustomShields, getCustomWeapons } from '../utils/customGear';

const paragraph = (text: string) => (text.trim() && !/<[a-z][\s\S]*>/i.test(text) ? `<p>${text.trim().replace(/\n+/g, '</p><p>')}</p>` : text);
const strip = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

function describe(def: { description: string; descriptionIt?: string; activation?: string }) {
    const activation = def.activation?.trim() ? `\n${def.activation.trim()}` : '';
    const raw = paragraph(`${def.description}${activation}`.trim());
    const rawIt = def.descriptionIt ? paragraph(`${def.descriptionIt}${activation}`.trim()) : undefined;
    return {
        description: strip(raw), rawDescription: raw,
        ...(rawIt ? { descriptionIt: strip(rawIt), rawDescriptionIt: rawIt } : {}),
    };
}

export function customWeaponToLoaded(def: CustomWeapon): LoadedWeapon {
    const { rawDescription: _raw, ...text } = describe(def);
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        category: def.category,
        group: def.group || 'other',
        damage: `${def.diceNumber}d${def.die}`,
        damageType: def.damageType,
        traits: def.traits,
        rarity: def.rarity || 'common',
        hands: def.hands === 2 ? 2 : 1,
        bulk: def.bulk,
        priceGp: def.priceGp,
        range: def.range,
        reload: def.reload || '-',
        level: def.level,
        ...text,
        rules: [],
    };
}

export function customArmorToLoaded(def: CustomArmor): LoadedArmor {
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        category: def.category,
        group: '',
        acBonus: def.acBonus,
        dexCap: def.dexCap,
        checkPenalty: def.checkPenalty,
        speedPenalty: def.speedPenalty,
        strength: def.strength,
        bulk: def.bulk,
        priceGp: def.priceGp,
        level: def.level,
        traits: def.traits,
        rarity: def.rarity || 'common',
        ...describe(def),
        rules: [],
    };
}

export function customShieldToLoaded(def: CustomShield): LoadedShield {
    return {
        id: def.id,
        name: def.name,
        ...(def.nameIt ? { nameIt: def.nameIt } : {}),
        acBonus: def.acBonus,
        hardness: def.hardness,
        hp: def.hp,
        maxHp: def.hp,
        speedPenalty: def.speedPenalty,
        bulk: def.bulk,
        priceGp: def.priceGp,
        level: def.level,
        traits: def.traits,
        rarity: def.rarity || 'common',
        ...describe(def),
        rules: [],
    };
}

export const getCustomLoadedWeapons = (): LoadedWeapon[] => getCustomWeapons().map(customWeaponToLoaded);
export const getCustomLoadedArmors = (): LoadedArmor[] => getCustomArmors().map(customArmorToLoaded);
export const getCustomLoadedShields = (): LoadedShield[] => getCustomShields().map(customShieldToLoaded);
