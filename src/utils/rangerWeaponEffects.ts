/**
 * Ranger effects on a weapon Strike that depend on the target: Monster Hunter (optional attack bonus) and the
 * critical specialization of Ranger Weapon Expertise (manual toggle). The prey is chosen by the player.
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import type { OptionalRollModifier } from './situationalEffects';
import { hasLegendaryMonsterHunterFeat, hasMonsterHunterFeat } from './weaponRange';
import { isToggleOn, getEffectiveToggles } from './situationalToggles';
import { hasHamstringingStrike, hasSuperiorSight } from './rangerSimpleFeats';
import { hasMasterMonsterHunterActive } from './rangerFeatEffects';

export const RANGER_CRIT_SPEC_TOGGLE = 'self:effect:ranger-prey-crit-spec';

const isRanger = (c: Character): boolean => {
    const id = getClassIdByName('Ranger');
    return !!id && c.classId === id;
};

/** Monster Hunter: +1 circumstance to the next attack against the prey (+2 with Legendary Monster Hunter). */
export function getMonsterHunterModifiers(character: Character): OptionalRollModifier[] {
    if (!hasMonsterHunterFeat(character)) return [];
    return [{
        id: 'ranger:monster-hunter:attack',
        name: 'Monster Hunter',
        bonus: hasLegendaryMonsterHunterFeat(character) ? 2 : 1,
        bonusType: 'circumstance',
        selectors: ['attack'],
        // Master Monster Hunter: the benefit is also granted on a plain success of the Recall Knowledge check
        conditions: [hasMasterMonsterHunterActive(character) ? 'monster-hunter-benefit-master' : 'monster-hunter-benefit'],
        source: 'Monster Hunter',
    }];
}

/** Ranger Weapon Expertise (level 5): critical specialization of the weapons you are expert in, against hunted prey. */
export function hasRangerPreyCritSpec(character: Character): boolean {
    return isRanger(character) && character.level >= 5;
}

export function isRangerPreyCritSpecOn(character: Character): boolean {
    return hasRangerPreyCritSpec(character) && isToggleOn(character, RANGER_CRIT_SPEC_TOGGLE);
}

export type RangerStrikeReminder = 'hamstringing-strike' | 'superior-sight';

/**
 * Reminders under a weapon Strike for effects on the target that the sheet does not track: the Speed penalty of
 * Hamstringing Strike (only with its option on) and the automatic flat check of Superior Sight.
 */
export function getRangerStrikeReminders(character: Character): RangerStrikeReminder[] {
    if (!isRanger(character)) return [];
    const out: RangerStrikeReminder[] = [];
    if (hasHamstringingStrike(character) && getEffectiveToggles(character).has('hamstringing-strike')) out.push('hamstringing-strike');
    if (hasSuperiorSight(character)) out.push('superior-sight');
    return out;
}
