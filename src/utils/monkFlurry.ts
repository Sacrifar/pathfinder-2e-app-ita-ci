/**
 * Monk Flurry of Blows (Player Core, Foundry action `flurry-of-blows`): 1 action, flourish; make two unarmed
 * Strikes; if both hit the same creature their damage is combined for resistances and weaknesses; the multiple
 * attack penalty applies to the Strikes normally; usable once per turn.
 * Stunning Blows: when two Strikes of the Flurry target the same creature and either hits and deals damage, the
 * target makes a Fortitude save against the class DC or is Stunned 1 (Stunned 3 on a critical failure).
 *
 * Nothing else is modelled here (no per-feat bonuses): earlier values (2 actions, MAP -5, +1 Strike with
 * Triangle Shot, Stunned scaling with level, Dodging Roll/Guarded Movement +1 AC) were not in the rules.
 */

import { Character } from '@/types/character';
import { getFeatById } from '../data/pf2e-loader';
import { foundrySlug } from './activeRules';
import { getEffectiveFeats } from './featSlotUsage';

export function hasStunningBlows(character: Character): boolean {
    // getEffectiveFeats: i talenti inattivi (slot archetipo con Archetipo Gratuito spento) non contano; il livello lo controlla la riga sotto
    return getEffectiveFeats(character).some(f =>
        f.level <= character.level && (getFeatById(f.featId) ? foundrySlug(getFeatById(f.featId)!.name) === 'stunning-blows' : false)
    );
}

export interface FlurryInfo {
    canUse: boolean;
    attackCount: number;
    actionCost: number;
    hasStunningBlows: boolean;
}

export function getFlurryInfo(character: Character): FlurryInfo {
    return { canUse: true, attackCount: 2, actionCost: 1, hasStunningBlows: hasStunningBlows(character) };
}
