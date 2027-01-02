/**
 * Famiglio leshy del Druido (Leshy Familiar / Leshy Familiar Secrets).
 * - Plant / Fungus: richiedono Leshy Familiar, ne vale una sola, non contano nel limite giornaliero.
 * - Grasping Tendrils / Purify Air / Verdant Burst: richiedono Leshy Familiar Secrets, una sola, fuori dal limite.
 */

import type { Character, PetAbility } from '../types/character';
import { isDruid } from './druidGaps';
import { getEffectiveFeats } from './featSlotUsage';
import { hasClassFeatureOf } from './classFeatureOf';
import { FAMILIAR_CHOICES, familiarChoiceValues } from './familiarEffects';
import { DIVINE_EMISSARY_ABILITIES, divineEmissaryOptions, ELEMENTAL_FAMILIAR_ABILITIES, familiarSlotsNeeded, getFamiliarReservations, hasElementalFamiliarFeat } from './familiarAbilitySlots';
import { getFixedFamiliarAbilities } from './runesmithFamiliar';

export const LESHY_FORM_ABILITIES = ['fam-plant', 'fam-fungus'] as const;
export const LESHY_SECRET_ABILITIES = ['fam-grasping-tendrils', 'fam-purify-air', 'fam-verdant-burst'] as const;

const LESHY_FAMILIAR_IDS = ['leshy-familiar', '7y1BCJLrdk9mKXlc'];
const LESHY_SECRETS_IDS = ['leshy-familiar-secrets', 'baz18CdB13DVMHV9'];

function hasActiveFeat(character: Character, ids: string[]): boolean {
    return getEffectiveFeats(character).some(f => ids.includes(f.featId));
}

export const hasLeshyFamiliar = (c: Character) => isDruid(c) && hasActiveFeat(c, LESHY_FAMILIAR_IDS);
export const hasLeshyFamiliarSecrets = (c: Character) => isDruid(c) && hasActiveFeat(c, LESHY_SECRETS_IDS);

export const isLeshyFormAbility = (id: string) => (LESHY_FORM_ABILITIES as readonly string[]).includes(id);
export const isLeshySecretAbility = (id: string) => (LESHY_SECRET_ABILITIES as readonly string[]).includes(id);
const isLeshyAbility = (id: string) => isLeshyFormAbility(id) || isLeshySecretAbility(id);

/** The patron's unique familiar ability («Familiar of …», one per witch patron): only the Witch class has it, one, outside the daily limit */
export const isPatronFamiliarAbility = (id: string) => id.startsWith('fam-familiar-of-');
const isWitch = (c: Character) => hasClassFeatureOf(c, 'Witch'); // first or (Dual Class) second class

/**
 * Abilities the character can offer: leshy ones only with the matching Druid feat, patron ones only to a Witch, elemental familiar ones only with
 * the feat; the abilities the familiar always has are not offered again. The ones already `selected` stay listed, so they can be removed.
 */
export function filterAvailableFamiliarAbilities<T extends { id: string }>(character: Character, abilities: T[], selected: readonly string[] = []): T[] {
    const fixed = new Set(getFixedFamiliarAbilities(character).map(a => a.id));
    const divine = divineEmissaryOptions(character);
    return abilities.filter(a => {
        if (selected.includes(a.id)) return true;
        if (fixed.has(a.id)) return false;
        if (DIVINE_EMISSARY_ABILITIES.includes(a.id)) return divine.includes(a.id);
        if (isLeshyFormAbility(a.id)) return hasLeshyFamiliar(character);
        if (isLeshySecretAbility(a.id)) return hasLeshyFamiliarSecrets(character);
        if (isPatronFamiliarAbility(a.id)) return isWitch(character);
        if (ELEMENTAL_FAMILIAR_ABILITIES.includes(a.id)) return hasElementalFamiliarFeat(character);
        return true;
    });
}

/** Saved familiars keep their own ability list: merge in the catalogue entries they miss (by id). */
export function mergeFamiliarAbilities(saved: PetAbility[] | undefined, catalogue: PetAbility[]): PetAbility[] {
    const base = saved ?? [];
    return [...base, ...catalogue.filter(c => !base.some(b => b.id === c.id))];
}

const isOutsideLimit = (id: string) => isLeshyAbility(id) || isPatronFamiliarAbility(id) || id.startsWith('fam-custom-');

/** Daily choices used: one per selected ability, plus one for each further skill of Skilled. */
export function countLimitedAbilities(selected: string[], choices?: Record<string, string[]>): number {
    // Specials and awarded abilities of a Custom Pack familiar come with it, outside the daily limit
    return selected.filter(id => !isOutsideLimit(id))
        .reduce((sum, id) => sum + (FAMILIAR_CHOICES[id]?.many ? Math.max(1, familiarChoiceValues(choices, id).length) : 1), 0);
}

/** True if the daily choices fit the limit, once the slots reserved by the familiar feats are counted. */
function fitsLimit(character: Character, selected: string[], limit: number, choices?: Record<string, string[]>): boolean {
    return familiarSlotsNeeded(getFamiliarReservations(character), selected, countLimitedAbilities(selected, choices)) <= limit;
}

/** True if the ability can be added to `selected` (removal is always allowed, so callers handle that first). */
export function canToggleAbility(character: Character, selected: string[], id: string, limit: number, choices?: Record<string, string[]>): boolean {
    if (selected.includes(id)) return true;
    if (DIVINE_EMISSARY_ABILITIES.includes(id)
        && (!divineEmissaryOptions(character).includes(id) || selected.some(s => DIVINE_EMISSARY_ABILITIES.includes(s)))) return false;
    if (isLeshyFormAbility(id)) {
        return hasLeshyFamiliar(character) && !selected.some(isLeshyFormAbility);
    }
    if (isLeshySecretAbility(id)) {
        return hasLeshyFamiliarSecrets(character) && !selected.some(isLeshySecretAbility);
    }
    if (isPatronFamiliarAbility(id)) {
        return isWitch(character) && !selected.some(isPatronFamiliarAbility);
    }
    // «You can't select more than one elemental familiar ability at a time»
    if (ELEMENTAL_FAMILIAR_ABILITIES.includes(id) && selected.some(s => ELEMENTAL_FAMILIAR_ABILITIES.includes(s))) return false;
    // A choice left over from a previous selection of the same ability does not count: the new one starts as a single choice
    const kept = choices ? { ...choices, [id]: [] } : undefined;
    return fitsLimit(character, [...selected, id], limit, kept);
}

/** Choices after ticking or unticking a value of an ability with a choice (unchanged if there is no room for it). */
export function toggleFamiliarChoice(
    character: Character, selected: string[], choices: Record<string, string[]>, abilityId: string, value: string, limit: number,
): Record<string, string[]> {
    const choice = FAMILIAR_CHOICES[abilityId];
    if (!choice) return choices;
    const current = familiarChoiceValues(choices, abilityId);
    if (current.includes(value)) return { ...choices, [abilityId]: current.filter(v => v !== value) };
    if (choice.max === 1) return { ...choices, [abilityId]: [value] };
    if (current.length >= choice.max) return choices;
    const next = { ...choices, [abilityId]: [...current, value] };
    // Only a repeatable ability spends a daily choice for each further value (the first one is the ability itself)
    return choice.many && current.length >= 1 && !fitsLimit(character, selected, limit, next) ? choices : next;
}
