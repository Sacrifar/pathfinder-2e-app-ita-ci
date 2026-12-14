/**
 * The feats a background gives outright (`featIds`, its system.items). The background's own copy is a bonus entry WITHOUT a
 * `grantedBy` tag: every other source tags its entries, so this copy can be told apart, added and removed on its own.
 * Like the other grants it is guaranteed by the recalculation. A repeatable feat («you can select it more than once», each time
 * with another terrain / skill / Lore) gets its own copy even when another source already gave one. Any other feat has one entry
 * for all the origins, and the player's copy stands for it only when it is already in play at level 1; the background grants it
 * again when the other copy goes.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getBackgrounds, getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { isRepeatableFeat } from './featAvailability';
import { entryHasChoices, playerCopiesAtLevelOne } from './originGrants';
import { isHeritagePickFeat } from './heritageFeatChoices';
import { grantsLeavingWith } from './grantOwnership';
import { BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, HERITAGE_GRANT_PREFIX } from './redundantFeatCopies';

/** The entries that the rules of an origin or the background's skill pick rebuild at every recalculation */
const ORIGIN_RULE_PREFIXES = [HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX];

type Background = ReturnType<typeof getBackgrounds>[number];

/** The ids of the feats the background gives (Hermean Heritor and Returned have two) */
export function backgroundItemFeatIds(background: { featId?: string; featIds?: string[] }): string[] {
    return background.featIds?.length ? background.featIds : background.featId ? [background.featId] : [];
}

/** A sheet can store a feat by slug or by Foundry id */
const canonicalId = (id: string) => getFeatById(id)?.id ?? id;

const findBackground = (id: string | undefined): Background | undefined => (id ? getBackgrounds().find(b => b.id === id) : undefined);

function isOwnEntryOf(background: Background | undefined, entry: CharacterFeat): boolean {
    if (!background || entry.source !== 'bonus' || entry.grantedBy) return false;
    const featId = canonicalId(entry.featId);
    return backgroundItemFeatIds(background).some(id => canonicalId(id) === featId);
}

/** True for the copy the background `backgroundId` itself gave */
export function isBackgroundOwnEntry(backgroundId: string | undefined, entry: CharacterFeat): boolean {
    return isOwnEntryOf(findBackground(backgroundId), entry);
}

/** Adds the copies the current background is missing. Pure: returns the same object when nothing changes. */
export function ensureBackgroundItemFeats(character: Character): Character {
    const background = findBackground(character.backgroundId);
    if (!background) return character;
    // feats-grezzo: garantisce le voci del background sulla lista completa, a qualsiasi livello (riscrive la lista)
    const feats = [...(character.feats || [])];
    const before = feats.length;
    let changed = false;
    for (const featId of backgroundItemFeatIds(background)) {
        const id = canonicalId(featId);
        const copies = feats.filter(f => canonicalId(f.featId) === id);
        const own = copies.find(f => isOwnEntryOf(background, f));
        const feat = getFeatById(featId);
        if (feat && !isRepeatableFeat(feat)) {
            // The rules of the heritage or background, or the background's skill pick, already give it: one entry for all of them,
            // whatever was chosen first. The pick made on this copy moves to the entry that stays
            const origin = copies.find(f => ORIGIN_RULE_PREFIXES.some(p => f.grantedBy?.startsWith(p)));
            if (origin) {
                if (!own) continue;
                if (entryHasChoices(own) && !entryHasChoices(origin)) {
                    feats[feats.indexOf(origin)] = { ...origin, choices: own.choices, ...(own.choiceMap ? { choiceMap: own.choiceMap } : {}) };
                }
                feats.splice(feats.indexOf(own), 1);
                changed = true;
                continue;
            }
            // The player's copy already in play at level 1 stands for it (a copy with a pick of its own stays); one taken higher does not
            if (playerCopiesAtLevelOne(character, feats, id) > 0) {
                if (own && !entryHasChoices(own)) {
                    feats.splice(feats.indexOf(own), 1);
                    changed = true;
                }
                continue;
            }
        }
        if (own) continue;
        // Additional Lore granted by the background (Returned): default to the background's lore
        const lore = id === 'additional-lore' ? background.loreOptions?.[0] : undefined;
        // slotType = source, as migrateCharacter writes on load: migration and recalculation give the same entry (B723)
        feats.push({ featId, level: 1, source: 'bonus', slotType: 'bonus' as unknown as CharacterFeat['slotType'], ...(lore ? { choices: [lore] } : {}) });
    }
    return feats.length === before && !changed ? character : { ...character, feats };
}

/**
 * A copy of a feat that its heritage or background puts back at every recalculation: the background's own one and the entries
 * tagged by an origin's rules or by the background's skill pick.
 */
export function isOriginFeatEntry(character: Pick<Character, 'backgroundId'>, entry: CharacterFeat): boolean {
    const tag = entry.grantedBy ?? '';
    return ORIGIN_RULE_PREFIXES.some(prefix => tag.startsWith(prefix))
        || isBackgroundOwnEntry(character.backgroundId, entry);
}

/**
 * An entry the player did not take by hand: given by the origin, a feat, a class feature or a specialization. It follows its
 * source and cannot be removed on its own. The feat picked through the heritage's choice stays the player's, and so does an
 * entry whose granting feat is no longer on the sheet (nothing else would ever take it away).
 */
export function isGrantedFeatEntry(character: Pick<Character, 'backgroundId' | 'feats'>, entry: CharacterFeat): boolean {
    if (isOriginFeatEntry(character, entry)) return true;
    if (!entry.grantedBy || isHeritagePickFeat(entry)) return false;
    const granter = getFeatById(entry.grantedBy);
    // feats-grezzo: il concedente conta anche sopra il livello
    return !granter || (character.feats || []).some(f => canonicalId(f.featId) === granter.id);
}

const isCopyOf = (entry: CharacterFeat, feat: Pick<LoadedFeat, 'id' | 'rawId'>) => entry.featId === feat.id || (!!feat.rawId && entry.featId === feat.rawId);

/** «Remove» is not offered when the sheet holds only granted copies. A copy the player took can always be removed. */
export function hasOnlyGrantedCopies(character: Pick<Character, 'backgroundId' | 'feats'> | undefined, feat: Pick<LoadedFeat, 'id' | 'rawId'>): boolean {
    if (!character) return false;
    // feats-grezzo: guarda tutte le copie salvate, anche quelle sopra il livello
    const copies = (character.feats || []).filter(f => isCopyOf(f, feat));
    return copies.length > 0 && copies.every(f => isGrantedFeatEntry(character, f));
}

/**
 * The entries left after removing a feat, with the bonus feats the removed copies granted. Only the entry at `removeIdx` goes when
 * the opened slot names it; otherwise every copy the player took goes, and the granted ones stay with their choices.
 */
export function withoutRemovedFeat(character: Pick<Character, 'backgroundId' | 'feats'>, featId: string, feat: Pick<LoadedFeat, 'id' | 'rawId'>, removeIdx: number): CharacterFeat[] {
    // feats-grezzo: riscrive la lista completa salvata
    const feats = character.feats || [];
    const removed = feats.filter((f, i) => (f.featId === featId || isCopyOf(f, feat)) && (removeIdx >= 0 ? i === removeIdx : !isGrantedFeatEntry(character, f)));
    const leaving = new Set([...removed, ...grantsLeavingWith(feats, removed)]);
    return feats.filter(f => !leaving.has(f));
}
