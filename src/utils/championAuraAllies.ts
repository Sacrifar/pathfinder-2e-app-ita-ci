/**
 * Who the champion's aura reaches besides the champion. A leaf beside allyOffers.ts (which imports back into the situational panel):
 * the panel asks here whether the aura's switch changes something on a minion.
 */
import type { Character } from '../types/character';
import type { AllyAuraGrant } from './allyOffers';
import { ALLY_BUFF_CATALOG } from '../data/allyBuffCatalog';
import { getAllyOfferChoices } from './allyOfferChoices';
import { classCompanionPets } from './classCompanionPets';
import { hasBlessing } from './championBlessingSystem';
import { getEffectiveFeats } from './featSlotUsage';
import { hasConstructCompanion } from './inventorConstruct';

/** The feat that grants an aura is owned at the current level (builder mode: one above the level stays in `character.feats` and gives nothing) */
export function ownsAuraFeat(character: Character, grant: AllyAuraGrant): boolean {
    return getEffectiveFeats(character).some(f => (f.featId === grant.featSlug || f.featId === grant.featRawId) && f.level <= character.level);
}

/**
 * The champion's aura has something for others (an offer not suspended one by one), whatever its switch says now.
 * Not through `getAllyOffers`, which follows the switch: the row that turns the aura back on would disappear
 */
export function hasChampionAuraOffers(character: Character): boolean {
    const suspended = new Set(character.suspendedAuras ?? []);
    return ALLY_BUFF_CATALOG.some(entry => entry.key.startsWith('aura:champion:') && !suspended.has(entry.key)
        && (entry.grantedBy ? ownsAuraFeat(character, entry.grantedBy) : !!entry.grantedByFeature && hasBlessing(character, entry.grantedByFeature.blessing))
        && (!entry.offerChoicesFrom || !!getAllyOfferChoices(character, entry.offerChoicesFrom)));
}

/** A minion of the character receives something from the champion's aura when it is on */
export function championAuraReachesAMinion(character: Character): boolean {
    // The eidolon is not a minion: it receives nothing. Class companions (the champion's mount among them) are not in `character.pets`
    const hasPet = !!character.pets?.some(pet => pet.type !== 'eidolon');
    if (!hasPet && !hasConstructCompanion(character) && classCompanionPets(character).length === 0) return false;
    return hasChampionAuraOffers(character);
}
