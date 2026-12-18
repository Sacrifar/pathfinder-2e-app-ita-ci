/**
 * Wrestler archetype grapple feats (Athletics check to Grapple a creature you have grabbed or restrained): ticks on the Athletics roll with the
 * effects of the outcome as a reminder (the effects are on the target, which the sheet does not hold; Foundry writes them as Notes on the check).
 *  - Submission Hold (level 8): success → enfeebled 1 until the end of its next turn; critical success → enfeebled 2 until the end of its next turn
 *    and enfeebled 1 for 1 minute.
 *  - Spinebreaker (level 10): same with clumsy.
 * Each is its own action, so arming one switches the other off. The requirement (a grabbed / restrained creature) depends on the target: it is the
 * condition of the tick (`action:grapple`) and part of the text, never always on.
 *
 * Leaf module for the cycle guard: situationalEffects.ts imports it.
 */
import type { Character } from '../types';
import type { OptionalRollModifier } from './situationalEffects';
import { hasStrikeTraitFeat } from './strikeTraitToggles';

const SPINEBREAKER = 'wrestler-spinebreaker';
const SUBMISSION_HOLD = 'wrestler-submission-hold';

export function getWrestlerGrappleTicks(character: Character): OptionalRollModifier[] {
    const out: OptionalRollModifier[] = [];
    if (hasStrikeTraitFeat(character, 'submission-hold')) {
        out.push({
            id: SUBMISSION_HOLD, name: 'Submission Hold', bonus: 0, bonusType: 'untyped', selectors: ['skill-athletics'], conditions: ['action:grapple'],
            exclusiveWith: [SPINEBREAKER],
            degreeNote: 'On a creature you have grabbed or restrained. Success: the target is Enfeebled 1 until the end of its next turn. Critical success: Enfeebled 2 until the end of its next turn and Enfeebled 1 for 1 minute',
            degreeNoteIt: 'Contro una creatura che hai Afferrato o Trattenuto. Successo: il bersaglio è Infiacchito 1 fino alla fine del suo prossimo turno. Successo critico: Infiacchito 2 fino alla fine del suo prossimo turno e Infiacchito 1 per 1 minuto',
            source: 'Submission Hold', sourceIt: 'Presa di Sottomissione',
        });
    }
    if (hasStrikeTraitFeat(character, 'spinebreaker')) {
        out.push({
            id: SPINEBREAKER, name: 'Spinebreaker', bonus: 0, bonusType: 'untyped', selectors: ['skill-athletics'], conditions: ['action:grapple'],
            exclusiveWith: [SUBMISSION_HOLD],
            degreeNote: 'On a creature you have grabbed or restrained. Success: the target is Clumsy 1 until the end of its next turn. Critical success: Clumsy 2 until the end of its next turn and Clumsy 1 for 1 minute',
            degreeNoteIt: 'Contro una creatura che hai Afferrato o Trattenuto. Successo: il bersaglio è Maldestro 1 fino alla fine del suo prossimo turno. Successo critico: Maldestro 2 fino alla fine del suo prossimo turno e Maldestro 1 per 1 minuto',
            source: 'Spinebreaker', sourceIt: 'Spezzaschiena',
        });
    }
    return out;
}
