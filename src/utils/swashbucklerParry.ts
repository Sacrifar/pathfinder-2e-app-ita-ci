import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import type { SheetFacts } from './activeRules';
import { hasOtherParrySource } from './featAdjustModifiers';
import { featIdMatches } from './featIdMatch';
import { getHandsFree, handsFreeFromToggles, HANDWRAPS_ITEM_ID } from './handsFree';
import { getEffectiveWieldedHands } from './weaponGrip';
import { wieldedWeapons } from './wieldedWeapons';

const PARRY = 'self:effect:extravagant-parry';
const DANCE = 'stance:dueling-dance-swashbuckler';

/** Both the panel and the AC buff read the actual grip. Losing the required grip ends
 * the action or stance, whereas lowering the level only suspends its benefits. */
export function swashbucklerParry(c: Character, facts: SheetFacts) {
    const parry = facts.featSlugs.has('extravagant-parry');
    const dance = facts.featSlugs.has('dueling-dance-swashbuckler');
    if (!parry && !dance && !facts.toggles.has(PARRY) && !facts.toggles.has(DANCE)) return;
    const held = wieldedWeapons(c, getWeapons()).filter(w => w.def && w.item.id !== HANDWRAPS_ITEM_ID
        && w.def.category !== 'unarmed' && !w.def.traits.includes('attached-to-shield'));
    const one = held.filter(w => getEffectiveWieldedHands(c, w.item, w.def) === 1);
    const free = (handsFreeFromToggles(facts.toggles) ?? 0) > 0;
    const singleMelee = held.length === 1 && one.length === 1 && !one[0].def?.range;
    // feats-grezzo: la spunta si cancella solo se la voce esce dal piano. Il bonus usa i soli featSlugs effettivi.
    const removed = (id: string) => !c.feats?.some(f => featIdMatches(f.featId, id));
    const expired = [
        ...(!one.length || (!parry && removed('extravagant-parry')) ? [PARRY] : []),
        ...(!singleMelee || !free || (!dance && removed('dueling-dance-swashbuckler')) ? [DANCE] : []),
    ];
    // Only the trait itself (native or granted), never a second parry action like Twin Parry.
    const trait = one.length > 0 && hasOtherParrySource(c, facts, new Set());
    const dancing = dance && singleMelee && free && facts.toggles.has(DANCE);
    const options = [
        ...(dance && singleMelee && free ? [{ toggle: DANCE, name: 'Dueling Dance (Swashbuckler)', bonus: 2 }] : []),
        ...(parry && one.length && !dancing ? [{ toggle: PARRY, name: 'Extravagant Parry', bonus: free || trait ? 2 : 1 }] : []),
    ];
    const objectMatters = ((dance && singleMelee) || (parry && one.length > 0 && !trait)) && getHandsFree(c) === 1;
    return { options, expired, objectMatters };
}
