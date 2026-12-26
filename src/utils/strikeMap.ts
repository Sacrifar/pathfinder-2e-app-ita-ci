/**
 * Penalita' al multiplo attacco (MAP) sempre attive di un Colpo.
 *
 * Il passo e' la penalita' del secondo attacco (il terzo la raddoppia): 5 standard, 4 con arma agile.
 * Agile Grace (Guerriero 10) porta le armi e gli attacchi senz'armi agili a 3 (-3 / -6): vale sempre per
 * qualunque bersaglio, quindi e' calcolato qui e non e' un modificatore opzionale.
 * Le riduzioni che dipendono da un'azione o dal bersaglio (Flurry del Ranger contro la preda, Combination
 * Finisher) restano modificatori opzionali con `mapPenalty` (classFeatureStrikes.getStrikeMapModifiers).
 */

import type { Character } from '../types/character';
import { featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';

export const STANDARD_MAP_STEP = 5;
export const AGILE_MAP_STEP = 4;
/** Agile Grace: second attack -3, subsequent -6 with agile weapons and agile unarmed attacks */
export const AGILE_GRACE_MAP_STEP = 3;

/** Foundry `_id` of the feat; the detector also matches the name slug (see featIdMatch). */
const AGILE_GRACE_ID = 'BJKTUGplI9nwhJxg'; // agile-grace

type MapCharacter = Pick<Character, 'feats'> & Partial<Pick<Character, 'variantRules' | 'level'>>;

/**
 * The entry must be EFFECTIVE: active (Free Archetype) and taken at a level <= the character's (builder invariant: a future-level
 * entry stays in `feats` but gives nothing). A bare `{ feats }` object (no `variantRules`, no `level`) counts every entry at any level,
 * as characterHasFeatId: the level filter applies only when `character.level` is defined.
 */
export function hasAgileGrace(character: MapCharacter): boolean {
    const characterLevel = character.level;
    // feats-grezzo: a bare { feats } object has no variantRules, so Free Archetype cannot be evaluated and every entry counts
    const active = character.variantRules ? getEffectiveFeats({ ...character, level: characterLevel ?? Infinity }) : (character.feats ?? []);
    return active.some(f => (characterLevel == null || (f.level ?? 1) <= characterLevel) && featIdMatches(f.featId, AGILE_GRACE_ID));
}

/** Penalty of the second attack for a Strike with these traits (the third attack takes twice as much). */
export function getPassiveMapStep(character: MapCharacter, traits: readonly string[] | undefined): number {
    const agile = (traits ?? []).some(t => String(t).toLowerCase() === 'agile');
    if (!agile) return STANDARD_MAP_STEP;
    return hasAgileGrace(character) ? AGILE_GRACE_MAP_STEP : AGILE_MAP_STEP;
}
