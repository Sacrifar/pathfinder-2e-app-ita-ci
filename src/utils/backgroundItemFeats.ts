/**
 * The feats a background gives outright (`featIds`, its system.items). The background's own copy is a bonus entry WITHOUT a
 * `grantedBy` tag: every other source tags its entries, so this copy can be told apart, added and removed on its own.
 * Like the other grants it is guaranteed by the recalculation. A repeatable feat («you can select it more than once», each time
 * with another terrain / skill / Lore) gets its own copy even when another source already gave one. Any other feat has one entry
 * for all the origins, and the player's copy stands for it only when it is already in play at level 1; the background grants it
 * again when the other copy goes.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById, type LoadedFeat } from '../data/pf2e-loader';
import { resolveBackgroundFeatId } from '../data/customPackLoaded';
import { isCustomId } from './customPack';
import { normalizeLoreName } from './loreNames';
import { isRepeatableFeat } from './featAvailability';
import { entryHasChoices, playerCopiesAtLevelOne } from './originGrants';
import { isHeritagePickFeat } from './heritageFeatChoices';
import { planGrantedFeatRemoval } from './grantOwnership';
import { getOwnedFeatEntries } from './featSlotUsage';
import { backgroundItemFeatIds, canonicalFeatId, findBackground, isBackgroundOwnEntry, isOwnEntryOf } from './backgroundOwnEntry';
import { BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX, HERITAGE_GRANT_PREFIX } from './redundantFeatCopies';

export { backgroundItemFeatIds, isBackgroundOwnEntry };

/** The entries that the rules of an origin or the background's skill pick rebuild at every recalculation */
const ORIGIN_RULE_PREFIXES = [HERITAGE_GRANT_PREFIX, BACKGROUND_GRANT_PREFIX, BACKGROUND_SKILL_GRANT_PREFIX];

/** Before customBackgroundGrant, a pack's single grant was a level-one bonus with no owner.
 * Once the sheet has used tags, untagged copies belong to the player even after a pack edit. */
export function adoptLegacyBackgroundGrant(character: Character): Character {
    if (character.customBackgroundGrantMigrated) return character;
    const migrated = { ...character, customBackgroundGrantMigrated: true };
    if (!isCustomId(character.backgroundId)) return migrated;
    // feats-grezzo: anche una concessione sospesa prova che la scheda usava già i segni.
    const feats = character.feats;
    if (feats.some(f => f.customBackgroundGrant)) return migrated;
    const background = findBackground(character.backgroundId);
    if (!background) return character; // retry when the missing pack is installed
    const id = background.featId;
    if (!id) return migrated;
    let chosen = -1;
    for (const [index, entry] of feats.entries()) {
        if (entry.level !== 1 || entry.source !== 'bonus' || entry.grantedBy || entry.choiceParentId) continue;
        if (resolveBackgroundFeatId(entry.featId) !== id) continue;
        if (chosen < 0) chosen = index;
        if (entryHasChoices(entry)) {
            chosen = index;
            break;
        }
    }
    if (chosen < 0) return migrated;
    return {
        ...migrated,
        feats: feats.map((entry, index) => index === chosen
            ? { ...entry, featId: id, customBackgroundGrant: { id: background.id } }
            : entry),
    };
}

/** Adds the copies the current background is missing. Pure: returns the same object when nothing changes. */
export function ensureBackgroundItemFeats(character: Character): Character {
    const background = findBackground(character.backgroundId);
    let changed = false;
    // feats-grezzo: conserva la scelta del talento anche quando il pacchetto non è installato.
    const feats = (character.feats || []).map(entry => {
        const grant = entry.customBackgroundGrant;
        // Old sheets pre-filled the feat with the background's own training.
        // Only that answer is invalid. Keep the row, other copies and distinct answers.
        if (background && background.name !== 'Returned' && background.loreOptions?.length === 1
            && (isOwnEntryOf(background, entry) || entry.grantedBy === BACKGROUND_GRANT_PREFIX + background.id)
            && canonicalFeatId(entry.featId) === 'additional-lore' && entry.choices?.[0]
            && normalizeLoreName(entry.choices[0]).toLowerCase() === normalizeLoreName(background.loreOptions[0]).toLowerCase()) {
            const choiceMap = Object.fromEntries(Object.entries(entry.choiceMap ?? {}).filter(([key]) => !/(^|_)lore(_\d+)?$/.test(key)));
            changed = true;
            entry = { ...entry, choices: [], choiceMap };
        }
        // Old packs saved an unresolved Italian name on the bonus row itself.
        // Keep that row (and its answers) instead of suspending it and adding a duplicate.
        if (background && isCustomId(background.id) && entry.source === 'bonus' && !entry.grantedBy
            && grant?.id === background.id && !getFeatById(entry.featId)) {
            const featId = resolveBackgroundFeatId(entry.featId);
            if (featId !== entry.featId && backgroundItemFeatIds(background).some(id => canonicalFeatId(id) === featId)) {
                changed = true;
                return { ...entry, featId, customBackgroundGrant: { id: background.id } };
            }
        }
        const active = isCustomId(character.backgroundId) && (!grant || grant.id === character.backgroundId) && isOwnEntryOf(background, entry);
        if (!grant && !active) return entry;
        if (grant && !!grant.inactive === !active) return entry;
        changed = true;
        return { ...entry, customBackgroundGrant: active ? { id: character.backgroundId! } : { id: grant!.id, inactive: true } };
    });
    if (!background) return changed ? { ...character, feats } : character;
    const before = feats.length;
    const granted = backgroundItemFeatIds(background);
    for (const id of new Set(granted.map(canonicalFeatId))) {
        const sources = granted.filter(key => canonicalFeatId(key) === id);
        const featId = sources[0];
        const copies = feats.filter(f => canonicalFeatId(f.featId) === id && !f.customBackgroundGrant?.inactive);
        const feat = getFeatById(featId);
        const repeatable = feat && isRepeatableFeat(feat);
        const count = repeatable ? sources.length : 1;
        // Prefer saved answers over empty placeholders, without reordering the sheet.
        const grants = copies.filter(f => isOwnEntryOf(background, f))
            .sort((a, b) => Number(entryHasChoices(b)) - Number(entryHasChoices(a)));
        if (feat && isCustomId(background.id)) {
            for (const surplus of grants.slice(count)) {
                feats.splice(feats.lastIndexOf(surplus), 1);
                changed = true;
            }
        }
        const own = grants[0];
        if (feat && !repeatable) {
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
            const manualBonus = isCustomId(background.id) && copies.some(f => f.source === 'bonus'
                && !f.grantedBy && !f.customBackgroundGrant && f.level <= 1);
            if (manualBonus || playerCopiesAtLevelOne(character, feats, id) > 0) {
                if (own && !entryHasChoices(own)) {
                    feats.splice(feats.indexOf(own), 1);
                    changed = true;
                }
                continue;
            }
        }
        // Returned fixes its Lore through originFeatPresets. Every other grant asks for a new subject.
        for (let i = grants.length; i < count; i++) {
            // slotType = source, as migrateCharacter writes on load: migration and recalculation give the same entry (B723)
            feats.push({ featId, level: 1, source: 'bonus', ...(isCustomId(background.id) ? { customBackgroundGrant: { id: background.id } } : {}), slotType: 'bonus' as unknown as CharacterFeat['slotType'] });
        }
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
export function isGrantedFeatEntry(character: Pick<Character, 'backgroundId' | 'feats' | 'variantRules'>, entry: CharacterFeat): boolean {
    if (isOriginFeatEntry(character, entry)) return true;
    if (!entry.grantedBy || isHeritagePickFeat(entry)) return false;
    const granter = getFeatById(entry.grantedBy);
    return !granter || getOwnedFeatEntries(character).some(f => canonicalFeatId(f.featId) === granter.id);
}

const isCopyOf = (entry: CharacterFeat, feat: Pick<LoadedFeat, 'id' | 'rawId'>) => entry.featId === feat.id || (!!feat.rawId && entry.featId === feat.rawId);

/** «Remove» is not offered when the sheet holds only granted copies. A copy the player took can always be removed. */
export function hasOnlyGrantedCopies(character: Pick<Character, 'backgroundId' | 'feats' | 'variantRules'> | undefined, feat: Pick<LoadedFeat, 'id' | 'rawId'>): boolean {
    if (!character) return false;
    const copies = getOwnedFeatEntries(character).filter(f => isCopyOf(f, feat));
    return copies.length > 0 && copies.every(f => isGrantedFeatEntry(character, f));
}

/** A missing slot match (undefined) leaves the sheet alone. Only an explicit slotless removal
 * ('no-slot', historically -1) takes every personal copy and its grants. */
export function withoutRemovedFeat(character: Character, featId: string, feat: Pick<LoadedFeat, 'id' | 'rawId'>, target: number | 'no-slot' | undefined): CharacterFeat[] {
    // feats-grezzo: riscrive la lista completa salvata
    const feats = character.feats || [];
    if (target === undefined) return feats;
    const noSlot = target === 'no-slot' || target === -1;
    const removed = feats.filter((f, i) => (noSlot || i === target)
        && (f.featId === featId || isCopyOf(f, feat)) && !isGrantedFeatEntry(character, f));
    if (!removed.length) return feats;
    return planGrantedFeatRemoval(character, removed).feats;
}
