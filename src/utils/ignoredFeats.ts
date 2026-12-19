/**
 * Ancestry feats whose ancestry no longer matches the character's ancestry/heritage.
 * They are kept in character.feats but flagged invalid and ignored by recalculation (and by the situational panel, B499).
 * Leaf module: characterRecalculator.ts re-exports it, situationalEffects.ts imports it without closing a cycle.
 */
import type { Character } from '../types';
import { ancestries } from '../data';
import { getHeritageById, getFeatById } from '../data/pf2e-loader';
import { isAncestryFeatInvalid } from './ancestryBackgroundEffects';
import { getAdoptedAncestrySlugs } from './originGrants';

export function getInvalidAncestryFeats(character: Character): NonNullable<Character['feats']> {
    if (!character.feats || character.feats.length === 0 || !character.ancestryId) return [];
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    if (!ancestry) return [];
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const ancestryNames = ancestries.map(a => a.name.toLowerCase());
    // Adopted Ancestry: feats of the adopted ancestry stay valid
    const adopted = getAdoptedAncestrySlugs(character);
    // feats-grezzo: decide quali talenti di antenato sono invalidi, deve vederli tutti
    return character.feats.filter(cf => {
        if (cf.source !== 'ancestry') return false;
        const feat = getFeatById(cf.featId);
        if (!feat) return false;
        return isAncestryFeatInvalid(feat.category, feat.traits, ancestry.name, [...(heritage ? [heritage.name, ...heritage.traits] : []), ...adopted], ancestryNames);
    });
}
