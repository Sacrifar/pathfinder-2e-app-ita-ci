/**
 * Effect items referenced by the Foundry `Aura` rules of the game data ("Compendium.pf2e.feat-effects.Item.Effect: Aura of Life").
 * Bundled by scripts/generate-pf2e-data.mjs (`data.auraEffects`, keyed by "<pack>/<item name>"). The sheet reads them in
 * `utils/auraSelfEffects.ts` to apply an aura to the creature that emanates it.
 */

import { getGameData } from './gameDataStore';

export interface AuraEffectItem {
    name: string;
    /** Item level of the effect (`@item.level` in its formulas) */
    level: number;
    rules: Array<{ key?: string; [field: string]: unknown }>;
}

interface RawAuraEffect {
    name: string;
    system?: { level?: { value?: number }; rules?: AuraEffectItem['rules'] };
}

const UUID = /^Compendium\.pf2e\.([\w-]+)\.Item\.(.+)$/;

/** The effect item an Aura rule's `uuid` points to, or undefined when the game data does not carry it */
export function getAuraEffect(uuid: unknown): AuraEffectItem | undefined {
    const m = typeof uuid === 'string' ? UUID.exec(uuid) : null;
    if (!m) return undefined;
    const raw = (getGameData('getAuraEffect').auraEffects ?? {})[`${m[1]}/${m[2]}`]?.default as RawAuraEffect | undefined;
    if (!raw) return undefined;
    return { name: raw.name, level: raw.system?.level?.value ?? 1, rules: raw.system?.rules ?? [] };
}
