/**
 * Raging Resistance (barbarian class feature, 9th level).
 * While raging you resist, by an amount of 3 + Constitution modifier, the damage types tied to your instinct
 * (Player Core 2 / Foundry `raging-resistance` + the `Resistance` rules of each instinct feature).
 * Unstoppable Juggernaut (20th) raises the amount to 8 + Constitution modifier.
 *
 * Entries depend on the Rage state, which the sheet cannot decide on recalculation, so they are `conditional`
 * (shown as situational, the same way the generic pipeline treats `self:effect:rage` resistances).
 */

import type { Character, Resistance, Weakness } from '../types/character';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { getRageInstinct, DRAGON_INSTINCT_DAMAGE, ELEMENTAL_INSTINCT_DAMAGE_TYPES, type RageInstinct } from './barbarianRage';
import { getAbilityModifier } from './abilityModifier';

export const RAGING_RESISTANCE_LEVEL = 9;
const UNSTOPPABLE_JUGGERNAUT_ID = 'YCqHaqn0TxdiGxiW'; // unstoppable-juggernaut

/** Superstition Instinct: the two magical traditions the resistance applies to (Foundry ChoiceSet values) */
export const SUPERSTITION_TRADITION_PAIRS: Record<string, [string, string]> = {
    'arcane-occult': ['arcane', 'occult'],
    'arcane-primal': ['arcane', 'primal'],
    'divine-occult': ['divine', 'occult'],
    'divine-primal': ['divine', 'primal'],
};

/** Giant Instinct: energy type chosen when you gain Raging Resistance */
export const GIANT_ENERGY_TYPES = ['cold', 'electricity', 'fire'] as const;

/** 3 + Con (8 + Con with Unstoppable Juggernaut); 0 below level 9 */
export function getRagingResistanceValue(character: Character): number {
    if (character.level < RAGING_RESISTANCE_LEVEL) return 0;
    const con = getAbilityModifier(character.abilityScores?.con ?? 10);
    // Also called by the recalculation (recalcDefenses): the entry-level filter is right there too (a future-level Unstoppable Juggernaut has no effect yet)
    const base = characterHasEffectiveFeatId(character, UNSTOPPABLE_JUGGERNAUT_ID) ? 8 : 3;
    return Math.max(0, base + con);
}

interface InstinctResistance {
    /** Damage types resisted (resolved from the instinct's choices where needed) */
    types: string[];
    /** Resisted "all damage from ..." sources, shown as text (custom resistances) */
    custom?: string[];
    /** Damage the resistance does not apply to */
    exceptions?: string[];
    /** Weakness to fire (ligneous) */
    fireWeakness?: boolean;
}

function resistanceOf(character: Character, instinct: RageInstinct): InstinctResistance {
    const choice = character.barbarianInstinctChoice ?? {};
    switch (instinct) {
        case 'animal': return { types: ['piercing', 'slashing'] };
        case 'dragon': {
            const breath = DRAGON_INSTINCT_DAMAGE[choice.dragonType ?? ''];
            return { types: breath && breath !== 'piercing' ? ['piercing', breath] : ['piercing'] };
        }
        case 'elemental': {
            const element = choice.elementalElement ?? '';
            // Rage of Elements: the source of the damage matters, never the damage type.
            return { types: [], custom: ELEMENTAL_INSTINCT_DAMAGE_TYPES[element]
                ? [`all damage from ${element} creatures and abilities with the ${element} trait`] : undefined };
        }
        case 'fury': return { types: ['physical'], exceptions: ['non-weapon damage'] };
        case 'giant': {
            const energy = choice.giantEnergy;
            return { types: energy ? ['bludgeoning', energy] : ['bludgeoning'] };
        }
        case 'spirit': return { types: ['void'], custom: ['all damage from undead creatures'] };
        case 'superstition': {
            const pair = SUPERSTITION_TRADITION_PAIRS[choice.superstitionTraditions ?? ''];
            return { types: [], custom: pair ? [`all damage from ${pair[0]} and ${pair[1]} spells`] : undefined };
        }
        case 'decay': return { types: ['poison'], custom: ['all damage from fungus creatures'] };
        case 'ligneous': return { types: ['piercing', 'slashing'], fireWeakness: true };
        case 'bloodrager': return { types: ['bleed', 'slashing'], custom: ['all damage from the creature whose blood you last harvested'] };
    }
}

const SOURCE = { kind: 'feat' as const, name: 'Raging Resistance', nameIt: 'Resistenza Furiosa' };

/** Resistances (and the ligneous fire weakness) Raging Resistance gives; empty below level 9 or without instinct */
export function getRagingResistanceEntries(character: Character): { resistances: Resistance[]; weaknesses: Weakness[] } {
    const out = { resistances: [] as Resistance[], weaknesses: [] as Weakness[] };
    const instinct = getRageInstinct(character, 'class');
    if (!instinct || character.level < RAGING_RESISTANCE_LEVEL) return out;
    const value = getRagingResistanceValue(character);
    if (value <= 0) return out;
    const spec = resistanceOf(character, instinct);
    const base = { origin: 'derived' as const, source: SOURCE, conditional: true };
    for (const type of spec.types) {
        out.resistances.push({ id: `derived:barbarian:raging-resistance:${type}`, type, value, ...(spec.exceptions ? { exceptions: spec.exceptions } : {}), ...base });
    }
    for (const type of spec.custom ?? []) {
        out.resistances.push({ id: `derived:barbarian:raging-resistance:${type}`, type, value, ...base });
    }
    if (spec.fireWeakness) {
        const con = getAbilityModifier(character.abilityScores?.con ?? 10);
        out.weaknesses.push({ id: 'derived:barbarian:raging-resistance:fire-weakness', type: 'fire', value: Math.max(0, 3 + con), ...base });
    }
    return out;
}

/** Short label list for the modal: "piercing, slashing" plus custom sources, in resistance order */
export function getRagingResistanceTypes(character: Character): string[] {
    const { resistances } = getRagingResistanceEntries(character);
    return resistances.map(r => r.type);
}
