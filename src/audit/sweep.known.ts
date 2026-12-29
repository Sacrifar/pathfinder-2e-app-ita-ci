/**
 * The differences sweep.audit.test.ts may find at level 1 of the 20 → 1 → 20 round trip, one by one: a feat granted at a higher level is absent
 * below it. Each entry holds for one scenario and for exactly these rows; anything else lost there, or the same feat lost in another scenario,
 * is still a finding, and so is any difference once back at level 20. An entry that no longer happens is a finding too.
 * That the player's choices come back is proven in sweepScelte.audit.test.ts.
 */
import type { DeclaredDifference } from './sweepLib';

export const KNOWN_LOW_LEVEL_DIFFERENCES: DeclaredDifference[] = [
    {
        case: 'EizrWvUPMS67Pahd:cleric_doctrines:doctrine_battle_creed', // Cleric / Doctrine / Battle Creed
        lost: [{ featId: 'reactive-strike', level: 9, source: 'bonus', slotType: 'class', grantedBy: 'doctrine:battle-creed:reactive-strike' }],
        reason: 'Moderate Creed (9th) grants Reactive Strike: `ensureWarpriestFeats` (clericDomainSystem.ts) adds it from level 9 on. The feat has no choices.',
    },
    {
        case: '9onf3uGvZRnNLPR6:7s57JDCaiYYCAdFx:IiG7DgeLWYrSNXuX', // Order Explorer / Druid / Human, Animal Order
        lost: [{ featId: 'animal-companion', level: 2, source: 'bonus', slotType: 'class', grantedBy: 'feat:order-explorer:1' }],
        reason: 'Order Explorer (taken at 2nd) grants the feat of the chosen order: `ensureDruidGrants` (druidGaps.ts) adds it from the level of Order Explorer on. '
            + 'The order stays on the Order Explorer entry and the companion (type, advancement, specializations…) in `druidCompanion`.',
    },
];
