/**
 * Ancestry feats whose ancestry no longer matches the character's ancestry/heritage.
 * They are kept in character.feats but flagged invalid and ignored by recalculation (and by the situational panel, B499).
 * Leaf module: characterRecalculator.ts re-exports it, situationalEffects.ts imports it without closing a cycle.
 */
import type { Character } from '../types';
import { ancestries, getHeritageById, heritages, type TranslatedHeritage } from '../data';
import { getFeatById } from '../data/pf2e-loader';
import { isAncestryFeatInvalid } from './ancestryBackgroundEffects';
import { originTrait, originTraits } from './customTerms';
import { isCustomId } from './customPack';
import { getAdoptedAncestrySlugs } from './originGrants';
import { getRedundantFeats, invalidMuseGrants, isInactiveArchetypeFeat, withoutDedication } from './featSlotUsage';

/**
 * The saved entries the calculation sets aside: feats of a previous ancestry, archetype / second class entries while their variant
 * is off (and the muse grants of another pick), extra copies of a non-repeatable feat. They stay in character.feats (builder
 * invariant) and give nothing. ONE rule for `recalculateCharacter` and for every view that computes ranks or scores on its own
 * (withValidFeats). Entries above the level are not here: every step skips them by itself.
 */
export function getSetAsideFeats(character: Character): NonNullable<Character['feats']> {
    // feats-grezzo: decide quali voci salvate restano fuori dal calcolo, deve vederle tutte
    const feats = character.feats ?? [];
    const ignored = new Set([
        // feats-grezzo: cerca proprio le voci inattive, per escluderle
        ...getInvalidAncestryFeats(character), ...feats.filter(f => isInactiveArchetypeFeat(character, f)), ...invalidMuseGrants(feats),
    ]);
    // The extra copies of a non-repeatable feat that an origin grants too: both stay listed, the effect applies once
    const inPlay = feats.filter(f => !ignored.has(f) && (f.level ?? 1) <= (character.level || 1));
    for (const entry of withoutDedication(inPlay, character)) ignored.add(entry);
    return [...ignored, ...getRedundantFeats(inPlay.filter(f => !ignored.has(f)))];
}

/** The build a view calculates on: the saved sheet without the set-aside entries; the same object when there are none */
export function withValidFeats(character: Character): Character {
    const aside = getSetAsideFeats(character);
    // feats-grezzo: toglie solo le voci messe da parte, il livello lo filtra il ricalcolo
    return aside.length ? { ...character, feats: character.feats.filter(f => !aside.includes(f)) } : character;
}

// These lines gain the character's ancestry trait. The latter requires a plant, wood or ardande trait.
const feyLine = new Set(['fey-influence', 'fey-ascension', 'drain-emotion', 'cannibalize-magic',
    'eldritch-calm', 'glamour', 'fey-transcendence']);
const plantLine = new Set(['caustic-nectar', 'wilderness-born', 'quick-root', 'grow-tool', 'pollinate',
    'unfettered-growth', 'irresistible-bloom', 'one-with-the-wild', 'potent-nectar']);

export function gainsAncestryTrait(id: string, plant: boolean, owned?: ReadonlySet<string>) {
    // The two upgrades require only their respective feats, even if the original trait has since changed.
    return feyLine.has(id) || (plant && plantLine.has(id))
        || (id === 'one-with-the-wild' && !!owned?.has('wilderness-born'))
        || (id === 'potent-nectar' && !!owned?.has('caustic-nectar'));
}

/** Only explicit "counts as" traits of a pack heritage can offer new official feats. */
export function heritageFeatTraits(heritage?: TranslatedHeritage) {
    if (!heritage) return { custom: [], official: [] };
    const declared = heritage.traits.map(originTrait);
    if (!isCustomId(heritage.id)) {
        const traits = [originTrait(heritage.name), ...declared];
        // A plant or wood trait can meet a prerequisite, but isn't a second ancestry (Respite of Loam and Leaf).
        return { custom: traits, official: traits.filter(t => t !== 'plant' && t !== 'wood') };
    }
    const official = declared.filter(t => [...ancestries, ...heritages].some(origin =>
        !isCustomId(origin.id) && originTraits(origin).includes(t)));
    return { custom: [...originTraits(heritage), ...declared], official };
}

export function getInvalidAncestryFeats(character: Character): NonNullable<Character['feats']> {
    if (!character.feats || character.feats.length === 0 || !character.ancestryId) return [];
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    if (!ancestry) return [];
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const pack = heritage && isCustomId(heritage.id) ? heritage : undefined;
    const ancestryNames = ancestries.map(a => a.name.toLowerCase());
    // Adopted Ancestry: feats of the adopted ancestry stay valid
    const adopted = getAdoptedAncestrySlugs(character);
    // Saved picks predate the stricter offer filter: keep both origin names and every declared heritage trait.
    const other = [...(heritage ? [heritage.name, ...heritage.traits] : []), ...adopted];
    // feats-grezzo: decide quali talenti di antenato sono invalidi, deve vederli tutti
    return character.feats.filter(cf => {
        if (cf.source !== 'ancestry') return false;
        const feat = getFeatById(cf.featId);
        if (!feat) return false;
        if (isCustomId(feat.id)) {
            return isAncestryFeatInvalid(feat.category, feat.traits.map(originTrait), originTrait(ancestry.name),
                [...originTraits(ancestry), ...other.map(originTrait), ...(pack?.nameIt ? [originTrait(pack.nameIt)] : [])], ancestries.flatMap(originTraits));
        }
        if (pack && feat.category === 'ancestry') {
            if (gainsAncestryTrait(feat.id, true)) return false;
            const allowed = [...originTraits(ancestry), ...other.map(originTrait)];
            return !feat.traits.some(t => allowed.includes(originTrait(t)));
        }
        return isAncestryFeatInvalid(feat.category, feat.traits, ancestry.name, other, ancestryNames);
    });
}
