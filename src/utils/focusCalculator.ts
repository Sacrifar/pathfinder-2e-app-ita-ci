/**
 * Focus Points Calculator
 * Calculates maximum Focus Points based on character feats and abilities
 */

import type { Character, CharacterFeat } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { getFeats } from '../data/pf2e-loader';
import { DEVOTION_SPELL_SOURCES } from '../data/devotionSpellSources';
import { getGraveSpells } from './necromancerThralls';
import { getConfluxSpellNames } from './magusSpellcasting';
import { getAdvancedSchoolSpell, getCharacterArcaneSchoolId } from './wizardArcaneSchool';
import { getArchetypeFeatFocusPoints, getQiFocusPoints } from './archetypeSpellFeats';
import { getEffectiveFeats, getOwnedFeatEntries, isRepeatableFeatId } from './featSlotUsage';
import { innateFeatSlot } from './innateRows';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { getDomainSpells } from './clericDomainSystem';
import { getDruidOrder, getOrderMagicSpellIds } from './druidOrderSystem';
import { getSummonerLinkSpellIds } from './summonerSpells';
import { getSpellById } from '../data/pf2e-loader';
import { getSorcererBloodlineFocusSpells } from './sorcererBloodlineSpells';
import { getOracleChosenRevelationSpellIds } from './oracleChoices';
import { getWitchSpells } from './witchSpells';
import { ANIMIST_APPARITIONS, getActivePrimaryApparition, getActivePrimaries, getActiveApparitions, getMaxApparitions } from './animistApparitions';
import { hasCircleOfSpirits } from './animistSimpleFeats';
import { secondaryClassModalView } from './secondaryClassView';
import { getChampionDevotionSpellNames } from './championDevotion';
import { getCustomEffectSources, getCustomFocusPoints } from './customEffects';

/**
 * List of classes that grant Focus Points through their class features
 * (Bard Muse, Champion Cause, Cleric Domain, etc.)
 */
const FOCUS_SPELL_CLASS_NAMES: string[] = [
    'Bard',      // Bard Muse
    'Champion',  // Champion Cause
    'Cleric',    // Cleric Domain
    'Druid',     // Druid Order
    'Animist',   // Animist apparition focus spells (starts with 1)
    'Witch',     // Witch hex cantrip (starts with 1)
    'Oracle',    // Oracle Mystery
    'Psychic',   // Psychic Conscious Mind
    'Sorcerer',  // Sorcerer Bloodline
    'Summoner',  // Summoner Eidolon
    'Wizard',    // Wizard school focus spell (only with an arcane school, see classGrantsFocusPoints)
];

/**
 * List of feat names that grant Focus Points
 * Using feat names instead of IDs to handle both UUID and name-based IDs
 */
const FOCUS_FEAT_NAMES: string[] = [
    // Cleric Domains
    'Cleric Domain',

    // Sorcerer Blood Magic
    'Sorcerer Blood Magic',

    // Wizard Focus Spell
    'Wizard Focus Spell',

    // Champion Cause
    'Champion Cause',

    // Druid Order
    'Druid Order',

    // Monk qi spells (a Monk has no focus pool until the Qi Spells feat)
    'Qi Spells',

    // Oracle Mystery
    'Oracle Mystery',

    // Psychic Conscious Mind
    'Psychic Conscious Mind',

    // Summoner Eidolon
    'Summoner Eidolon',

    // Swashbuckler Panache
    'Swashbuckler Panache',

    // Thaumaturge Implement
    'Thaumaturge Implement',

    // Geniekin Versatility
    'Geniekin Versatility',

    // Chosen One
    'Chosen One',

    // Gortle's Yip Sigil
    'Gortle\'s Yip Sigil',

    // Archetype Dedications with Devotion Spells
    // NOTE: These are now automatically handled by DEVOTION_SPELL_SOURCES database
    // Keeping 'Advanced Devotion' here as it doesn't grant an additional point
    'Advanced Devotion',
];

/**
 * List of feat names that grant additional Focus Points (beyond the base)
 */
const ADDITIONAL_FOCUS_FEAT_NAMES: string[] = [
    'Additional Focus',
    'Expanded Focus',
];

/**
 * Cache for feat lookups to avoid repeated getFeats() calls
 */
let allFeatsCache: Map<string, { name: string; id: string; rawId?: string }> | null = null;

function buildFeatCache(): Map<string, { name: string; id: string; rawId?: string }> {
    if (allFeatsCache) {
        return allFeatsCache;
    }

    const cache = new Map<string, { name: string; id: string; rawId?: string }>();
    const allFeats = getFeats();

    for (const feat of allFeats) {
        // Index by both ID and rawId for lookup
        cache.set(feat.id, { name: feat.name, id: feat.id, rawId: feat.rawId });
        if (feat.rawId) {
            cache.set(feat.rawId, { name: feat.name, id: feat.id, rawId: feat.rawId });
        }
    }

    allFeatsCache = cache;
    return cache;
}

/**
 * Check if a feat grants a Focus Point by looking up its name
 * Checks both the manual FOCUS_FEAT_NAMES list and the DEVOTION_SPELL_SOURCES database
 */
function featGrantsFocusPoint(featId: string): boolean {
    const cache = buildFeatCache();
    const feat = cache.get(featId);

    if (!feat) {
        return false;
    }

    // Check if the feat's name matches any focus-granting feat name (class features, etc.)
    if (FOCUS_FEAT_NAMES.some(focusFeatName => feat.name === focusFeatName)) {
        return true;
    }

    // Check if this feat is in the DEVOTION_SPELL_SOURCES database and grants a focus point
    const devotionSource = DEVOTION_SPELL_SOURCES[feat.id] ?? DEVOTION_SPELL_SOURCES[featId];
    if (devotionSource?.grantsFocusPoint) {
        return true;
    }

    return false;
}

/**
 * Check if a feat grants additional Focus Points (beyond the base)
 */
function featGrantsAdditionalFocus(featId: string): number {
    const cache = buildFeatCache();
    const feat = cache.get(featId);

    if (!feat) {
        return 0;
    }

    // Check if the feat's name matches any additional focus-granting feat name
    if (ADDITIONAL_FOCUS_FEAT_NAMES.some(featName => feat.name === featName)) {
        return 1;
    }

    return 0;
}

/**
 * Check if a character's class grants Focus Points
 */
function classGrantsFocusPoints(classId: string, character?: Character): boolean {
    // Try to find class by ID first, then by name
    for (const className of FOCUS_SPELL_CLASS_NAMES) {
        const id = getClassIdByName(className);
        if (id && id === classId) return !character ||classHasOwnFocusSpell(className, character);
    }
    return false;
}

/**
 * Player Core p. 298: "You automatically gain a focus pool the first time you gain an ability that gives you a focus spell". Classes
 * whose focus spell comes from a choice (school, domain, order, bloodline, mystery, apparition) have no pool until it is made.
 * Bard, Psychic and Summoner: their first focus spell comes with the class itself. Champion: with the devotion spell (see below).
 */
function classHasOwnFocusSpell(className: string, character: Character): boolean {
    switch (className) {
        case 'Wizard': return !!getCharacterArcaneSchoolId(character);
        case 'Cleric': return getDomainSpells(character).length > 0; // Domain Initiate (Cloistered Cleric) or a domain feat
        case 'Druid': return !!getDruidOrder(character)?.orderSpell.spellId;
        case 'Sorcerer': return getSorcererBloodlineFocusSpells(character).length > 0;
        case 'Witch': return getWitchSpells(character).focus.length > 0; // Hex Spells: a class feature, there before the patron
        // the active primary apparition (boundApparitions is positional: a parked primary gives no vessel spell, #621)
        case 'Animist': return !!ANIMIST_APPARITIONS.find(a => a.id === getActivePrimaryApparition(character))?.vesselSpellName;
        // Player Core «Devotion Spells»: the focus pool holds as many points as the character has focus spells. The Champion's spell is the font's
        // (needs a deity) or Shields of the Spirit (a pick, also without a deity): with neither there is no spell and so no point yet
        case 'Champion': return getChampionDevotionSpellNames(character).length > 0;
        default: return true;
    }
}

/** Classes whose pool starts with more than 1 Focus Point (Psychic: 2) */
function classExtraFocusPoints(character: Character): number {
    if (character.classId && character.classId === getClassIdByName('Wizard')) return getAdvancedSchoolSpell(character) ? 1 : 0;
    // Cleric: one Focus Point per focus spell (initial and advanced domain spells), the first comes with the class; cap 3 by the caller
    if (character.classId && character.classId === getClassIdByName('Cleric')) return Math.max(0, getDomainSpells(character).length - 1);
    // Sorcerer: one Focus Point per bloodline spell (initial, advanced with Advanced Bloodline, greater with Greater
    // Bloodline), the first comes with the class (Player Core p. 298: each new focus spell adds a point, cap 3 applied by the caller)
    if (character.classId && character.classId === getClassIdByName('Sorcerer')) {
        return Math.max(0, getSorcererBloodlineFocusSpells(character).length - 1);
    }
    // Witch: one Focus Point per hex focus spell (Hex Spells, Cackle, the hex of every lesson), the first comes with the class
    // (Player Core, Hex Spells: the pool holds as many points as the focus spells you have, up to 3). Hex cantrips cost no point.
    // Same list as the Focus tab (witchSpells.ts), so a new source of hexes counts by itself.
    if (character.classId && character.classId === getClassIdByName('Witch')) return Math.max(0, getWitchSpells(character).focus.length - 1);
    // Summoner: every link spell that costs a point (Evolution Surge, then Extend Boost, Unfetter Eidolon, Lifelink Surge, Eidolon's
    // Wrath: "Increase the number of Focus Points in your focus pool by 1"). Link cantrips cost none. Same list as the Focus tab.
    if (character.classId && character.classId === getClassIdByName('Summoner')) {
        return Math.max(0, getSummonerLinkSpellIds(character).filter(id => !getSpellById(id)?.traits?.includes('cantrip')).length - 1);
    }
    // Druid, Order Magic: the initial order spell of another order is one more focus spell (the order feats are in archetypeSpellFeats)
    if (character.classId && character.classId === getClassIdByName('Druid')) {
        return new Set([getDruidOrder(character)?.orderSpell.spellId, ...getOrderMagicSpellIds(character)]).size - 1;
    }
    if (!character.classId || character.classId !== getClassIdByName('Psychic')) return 0;
    // Psychic: 2 PF at level 1; Clarity of Focus (level 5) adds 1 (cap 3 applied by the caller)
    return (character.level ?? 1) >= 5 ? 2 : 1;
}

/**
 * Calculate the maximum Focus Points for a character
 * Base: 1 per Focus feat, maximum of 3
 * Some special feats or abilities may increase this
 */
/**
 * Focus Points the class of `character` gives through its own features. Necromancer and Magus: their pool is the number of their
 * grave / conflux spells. Called for the first class and, with Dual Class, for the projection of the second (secondaryClassView.ts).
 */
function classFocusContribution(character: Character): number {
    // The Focus tab also includes valid revelations from other mysteries. Count each spell once.
    if (character.classId && character.classId === getClassIdByName('Oracle')) {
        return new Set([...getSorcererBloodlineFocusSpells(character), ...getOracleChosenRevelationSpellIds(character)]).size;
    }
    if (character.classId && character.classId === getClassIdByName('Necromancer')) return getGraveSpells(character).focus.length;
    if (character.classId && character.classId === getClassIdByName('Magus')) return getConfluxSpellNames(character).length;
    let points = 0;
    // Check if character's class grants Focus Points (Bard Muse, Champion Cause, etc.)
    if (classGrantsFocusPoints(character.classId, character)) points += 1 + classExtraFocusPoints(character);
    // Animist: Third Apparition (7) and Fourth Apparition (15) each add 1 to the focus pool (once the pool exists: a primary apparition)
    if (character.classId && character.classId === getClassIdByName('Animist') && points > 0) {
        points = getActivePrimaries(character).length + getMaxApparitions(character.level) - 2;
    }
    return points;
}

/** Maximum of 3 Focus Points by default (Player Core p. 298) */
const MAX_FOCUS_POINTS = 3;

export function calculateMaxFocusPoints(character: Character): number {
    return Math.min(countFocusPoints(character), MAX_FOCUS_POINTS);
}

/** The Focus Points of every source, before the maximum of the pool */
function countFocusPoints(character: Character): number {
    // Dual Class (Gamemastery Guide p. 193): "Classes with focus pools get all the Focus Points granted by all of them. These share one
    // focus pool as normal, with the standard cap of 3 maximum Focus Points": the second class's points join the first's, cap 3 below
    // The modal view, not the caster one: the Champion has a focus pool without spell slots
    const secondView = secondaryClassModalView(character);
    const secondClassPoints = secondView ? classFocusContribution(secondView) : 0;
    // Necromancer: pool = number of grave spells (Necrotic Bomb + fascination + feats), max 3
    // Magus: pool = number of conflux spells (hybrid study + conflux feats), at most 3
    const qiPoints = getQiFocusPoints(character);
    if (character.classId && (character.classId === getClassIdByName('Necromancer') || character.classId === getClassIdByName('Magus'))) {
        const pool = classFocusContribution(character) + secondClassPoints + qiPoints;
        return pool + getArchetypeFeatFocusPoints(character, pool) + getCustomFocusPoints(character);
    }
    let focusPoints = classFocusContribution(character) + secondClassPoints + qiPoints;

    // Count Focus feats from the character's feat list
    const focusFeatIds = new Set<string>();

    for (const feat of getEffectiveFeats(character)) {
        // Builder-mode invariant: the feat stays, but its effects only count from its own level
        if ((feat.level ?? 1) > (character.level ?? 1)) continue;
        // Check if this feat grants a focus point (by looking up its name)
        // A Maestro Bard's Lingering Composition counts too: the class's first point is Counter Performance's (p. 298, one per focus spell)
        // (Qi Spells is already in qiPoints, one per spell)
        if (featGrantsFocusPoint(feat.featId) && buildFeatCache().get(feat.featId)?.name !== 'Qi Spells') focusFeatIds.add(feat.featId);
        // Check for additional focus feats
        const additionalPoints = featGrantsAdditionalFocus(feat.featId);
        if (additionalPoints > 0) {
            focusPoints += additionalPoints;
        }
    }

    // Add 1 point per unique Focus feat
    focusPoints += focusFeatIds.size;

    // Archetype spell feats (Arcane School Spell, Order Spell, Counter Perform, ...): see archetypeSpellFeats.ts
    focusPoints += getArchetypeFeatFocusPoints(character, focusPoints);

    // Circle is a minimum on the whole pool, not another source to add to other spells.
    const minimum = character.classId === getClassIdByName('Animist') && hasCircleOfSpirits(character)
        ? new Set(getActiveApparitions(character)).size : 0;
    return Math.max(minimum, focusPoints + getCustomFocusPoints(character));
}

type FocusSources = NonNullable<NonNullable<Character['spellcasting']>['focusSpentSources']>;

/** Copies of a feat that can be taken once are one source: one takes over from the other. The copies of a repeatable feat are told apart by their slot */
function focusFeatKey(feat: CharacterFeat, character: Character): string {
    const id = buildFeatCache().get(feat.featId)?.id ?? feat.featId;
    if (!isRepeatableFeatId(feat.featId)) return id;
    // ensureDomainInitiateGrants rebuilds the child from the pick. The transferred
    // parent is the one that remembers the slot where this point was spent.
    const owner = !feat.innateOrigin && isDomainInitiateFromFeat(feat)
        ? getOwnedFeatEntries(character).find(f => f.level === feat.level && f.slotType === feat.slotType && f.innateOrigin
            && buildFeatCache().get(f.featId)?.id === feat.grantedBy
            && f.choices?.includes(feat.choices?.[0] ?? '')) : undefined;
    return `${id}|${innateFeatSlot(owner ?? feat)}`;
}

// Item points share the persisted list of source keys. A different item must arrive full.
const ITEM_PREFIX = 'item:focus:';
function focusItemKeys(character: Character): string[] {
    return getCustomEffectSources(character).flatMap(source => source.kind === 'item'
        ? source.effects.flatMap(effect => effect.kind === 'focus-point'
            ? Array.from({ length: Math.min(MAX_FOCUS_POINTS, effect.value) }, () => ITEM_PREFIX + source.id) : [])
        : []);
}

/** Source keys at the last spend, plus the number of points from the class and other sources. */
export function getFocusSources(character: Character): FocusSources {
    let feats = character.feats ?? []; // feats-grezzo: ogni voce si toglie per vedere se dà un punto, chi conta legge i talenti attivi
    const points = countFocusPoints(character);
    for (const feat of feats) {
        const others = feats.filter(f => f !== feat);
        if (countFocusPoints({ ...character, feats: others }) === points) feats = others;
    }
    const items = focusItemKeys(character);
    return { feats: [...new Set(feats.map(f => focusFeatKey(f, character))), ...items].sort(), other: Math.max(0, countFocusPoints({ ...character, feats: [] }) - items.length) };
}

/** The Focus Points this sheet has from these sources */
export function getFocusPointsFrom(character: Character, sources: FocusSources): number {
    const feats = (character.feats ?? []).filter(f => sources.feats.includes(focusFeatKey(f, character))); // feats-grezzo: come in getFocusSources
    const rest = countFocusPoints({ ...character, feats: [] });
    const total = countFocusPoints({ ...character, feats });
    // feats-grezzo: chiavi della riserva salvata, non voci di character.feats
    const savedItems = sources.feats.filter(key => key.startsWith(ITEM_PREFIX));
    if (!savedItems.length) return Math.min(total - rest + Math.min(rest, sources.other), MAX_FOCUS_POINTS);
    // With no pool updateFocusPool checks whether to keep the spending reference.
    // Item charges survive putting the item away until recovery, even outside the inventory.
    if (!calculateMaxFocusPoints(character)) return Math.min(savedItems.length, MAX_FOCUS_POINTS);
    const items = focusItemKeys(character);
    let matched = 0;
    for (const key of items) {
        const index = savedItems.indexOf(key);
        if (index < 0) continue;
        savedItems.splice(index, 1);
        matched++;
    }
    return Math.min(total - rest + Math.min(rest - items.length, sources.other) + matched, MAX_FOCUS_POINTS);
}

/**
 * Check if a character has any Focus Point abilities
 */
export function hasFocusAbilities(character: Character): boolean {
    // getEffectiveFeats: come calculateMaxFocusPoints, un talento sopra il livello attuale non dà punti (invariante del builder)
    for (const feat of getEffectiveFeats(character)) {
        if (featGrantsFocusPoint(feat.featId)) {
            return true;
        }
    }
    return false;
}

/**
 * Get the list of Focus-granting feats for a character
 */
export function getFocusFeats(character: Character): Array<{ featId: string; featName: string; points: number }> {
    const focusFeats: Array<{ featId: string; featName: string; points: number }> = [];
    const cache = buildFeatCache();

    for (const feat of getEffectiveFeats(character)) {
        if (featGrantsFocusPoint(feat.featId)) {
            const featData = cache.get(feat.featId);
            focusFeats.push({
                featId: feat.featId,
                featName: featData?.name || feat.featId,
                points: 1,
            });
        }
    }

    return focusFeats;
}
