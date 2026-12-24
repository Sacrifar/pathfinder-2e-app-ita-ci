/**
 * Manual ticks for Rogue feats that depend on things the sheet does not track (the target's frightened /
 * off-guard state, hidden status): zero-value optional modifiers that remind the player what applies to the roll.
 *  - Dread Striker: a frightened creature is off-guard against your attacks (so Sneak Attack applies).
 *  - Powerful Sneak: sneak attack ignores precision immunity/resistance; after Sneak, dice below 3 count as 3.
 * Sneak Adept (a failure on a Sneak action is a success instead) is no manual tick: its AdjustDegreeOfSuccess rule is a degree tick on Stealth (checkRollDegree.ts).
 */
import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { characterHasEffectiveFeatId } from './featIdMatch';

// Effective feats: active (Free Archetype) and taken at a level <= the character's (a future-level entry stays in `feats` but gives nothing)
const has = characterHasEffectiveFeatId;

export const hasDreadStriker = (c: Character): boolean => has(c, 'dread-striker', '9SYnbjFgyucjhN5e');
export const hasPowerfulSneak = (c: Character): boolean => has(c, 'powerful-sneak', 'Hzzf7bi8xBMi6DCL');

/** Per-Strike damage ticks (Dread Striker, Powerful Sneak). */
export function getRogueManualStrikeModifiers(c: Character): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    if (hasDreadStriker(c)) {
        out.push({
            id: 'rogue:dread-striker', name: 'Dread Striker', sourceIt: 'Aggressore Terrificante', bonus: 0, bonusType: 'untyped', selectors: ['damage'],
            conditions: ['frightened target'], source: 'Dread Striker',
            degreeNote: 'the target is off-guard against your attacks (Sneak Attack applies)',
            degreeNoteIt: 'il bersaglio è Impreparato contro i tuoi attacchi (si applica Attacco Furtivo)',
        });
    }
    if (hasPowerfulSneak(c)) {
        out.push({
            id: 'rogue:powerful-sneak', name: 'Powerful Sneak', sourceIt: 'Attacco Furtivo Possente', bonus: 0, bonusType: 'untyped', selectors: ['damage'],
            conditions: ['sneak-attack'], source: 'Powerful Sneak',
            degreeNote: 'sneak attack ignores precision immunity/resistance; if you Sneaked and designated this creature, sneak attack dice below 3 count as 3',
            degreeNoteIt: 'l\'Attacco Furtivo ignora immunità/resistenza alla precisione; se hai usato Furtività e designato questa creatura, i dadi di Attacco Furtivo inferiori a 3 contano come 3',
        });
    }
    return out;
}
