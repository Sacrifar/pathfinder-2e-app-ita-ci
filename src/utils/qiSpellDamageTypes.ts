/**
 * Damage types the player can choose for the Monk's qi spells (focus spells):
 *  - Inner Upheaval: force, spirit, vitality or void (chosen each Strike); Elemental Fist adds the elemental types
 *    (air electricity, earth bludgeoning, fire fire, metal slashing, water cold, wood bludgeoning).
 *  - Qi Blast: force; Entwined Energy Ki lets it deal the chosen energy type instead.
 *  - Qi Form: force, spirit, vitality or void.
 *  - Entwined Energy Ki (acid, cold, electricity, fire or sonic, picked on the feat) is added to Qi Form and Inner Upheaval too.
 * The choice is stored per spell in `character.qiSpellDamageType` (it changes each time, the player sets it before rolling).
 */

import type { Character } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { foundrySlug } from './activeRules';
import { getEffectiveFeats } from './featSlotUsage';
import { localizeSpellDamage } from './spellText';

const BASE_TYPES = ['force', 'spirit', 'vitality', 'void'];
const ELEMENTAL_FIST: Array<{ element: string; type: string }> = [
    { element: 'air', type: 'electricity' }, { element: 'earth', type: 'bludgeoning' }, { element: 'fire', type: 'fire' },
    { element: 'metal', type: 'slashing' }, { element: 'water', type: 'cold' }, { element: 'wood', type: 'bludgeoning' },
];
const ENTWINED_TYPES = new Set(['acid', 'cold', 'electricity', 'fire', 'sonic']);

function monkFeat(character: Character, name: string) {
    const wanted = foundrySlug(name);
    // getEffectiveFeats: niente talenti inattivi; il livello lo controlla la riga sotto
    return getEffectiveFeats(character).find(f => {
        if (f.level > character.level) return false;
        const feat = getFeatById(f.featId);
        return !!feat && foundrySlug(feat.name) === wanted;
    });
}

/** Energy type picked on Entwined Energy Ki, if the character has the feat and made the choice. */
export function getEntwinedEnergyType(character: Character): string | undefined {
    const cf = monkFeat(character, 'Entwined Energy Ki');
    if (!cf) return undefined;
    const picked = cf.choiceMap?.entwinedEnergyKi ?? (cf.choices || []).find(c => ENTWINED_TYPES.has(String(c)));
    return typeof picked === 'string' && ENTWINED_TYPES.has(picked) ? picked : undefined;
}

export const QI_SPELL_NAMES = ['Qi Blast', 'Inner Upheaval', 'Qi Form'] as const;

export function isQiDamageSpell(spellName: string): boolean {
    return (QI_SPELL_NAMES as readonly string[]).includes(spellName);
}

/** Selectable damage types of a qi spell (first = default). Empty when the spell is not a qi spell with a type choice. */
export function getQiSpellDamageTypes(character: Character, spellName: string): string[] {
    if (!isQiDamageSpell(spellName)) return [];
    const entwined = getEntwinedEnergyType(character);
    const types = spellName === 'Qi Blast' ? ['force'] : [...BASE_TYPES];
    if (entwined) types.push(entwined);
    if (spellName === 'Inner Upheaval' && monkFeat(character, 'Elemental Fist')) {
        for (const { type } of ELEMENTAL_FIST) if (!types.includes(type)) types.push(type);
    }
    return types;
}

/** The type picked for the spell (stored choice if still valid, else the first option). */
export function getChosenQiDamageType(character: Character, spellName: string): string | undefined {
    const options = getQiSpellDamageTypes(character, spellName);
    if (options.length === 0) return undefined;
    const stored = character.qiSpellDamageType?.[spellName];
    return stored && options.includes(stored) ? stored : options[0];
}

/** Label of a damage type in the qi spell type select: same table as the damage text next to it («forza», «vitalità»), English unchanged. */
export function qiDamageTypeLabel(type: string, language: string): string {
    return localizeSpellDamage(type, language);
}

/** Sets the type of a qi spell's damage in its damage text ("2d6 force" -> "2d6 fire", "1d6" -> "1d6 fire"). */
export function applyQiDamageType(damage: string, type: string): string {
    const m = /^(\s*[\dd+\-*\s]+?)(?:\s+([a-z]+))?\s*$/i.exec(damage);
    return m ? `${m[1].trim()} ${type}` : damage;
}

export function setQiSpellDamageType(character: Character, spellName: string, type: string): Character {
    return { ...character, qiSpellDamageType: { ...(character.qiSpellDamageType || {}), [spellName]: type } };
}
