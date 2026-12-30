/**
 * Seasonal Boon (Outskirt Dweller), Season of Ghosts: «You gain a status bonus to your initiative roll equal to the number of seasons since you've started
 * Season of Ghosts (+1 during the first adventure, up to a maximum of +4 during the fourth and final adventure)». Foundry's effect picks the season by level
 * (1-4, 4-7, 7-10, 10+); on a boundary level the new season counts. A tick on the initiative roll: «once per season» and the bonus to the other PCs stay in
 * the action's text.
 */
import type { Character } from '../types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getBackgrounds } from '../data/pf2e-loader';
import { getContentNameIt } from '../data/translations';

const BOON = 'Seasonal Boon (Outskirt Dweller)';
/** The level each season after the first starts at (fall, winter, spring) */
const SEASON_STARTS = [4, 7, 10];

export function getOutskirtDwellerBoonModifiers(character: Character): OptionalRollModifier[] {
    const background = character.backgroundId ? getBackgrounds().find(b => b.id === character.backgroundId) : undefined;
    if (background?.name !== 'Outskirt Dweller') return [];
    const nameIt = getContentNameIt('action', BOON) ?? BOON;
    return [{
        id: 'background:outskirt-dweller:seasonal-boon', name: BOON, nameIt, bonus: 1 + SEASON_STARTS.filter(level => (character.level || 1) >= level).length,
        bonusType: 'status', selectors: ['initiative'], conditions: [], source: BOON, sourceIt: nameIt,
    }];
}
