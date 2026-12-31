/**
 * Visibility rules for optional character sheet tabs (Pets, Crafting, Rituals).
 * Pure helpers: feat names are resolved through an injectable lookup so they can be unit-tested.
 */
import type { Character } from '../types';
import { getFeatById, getSpells } from '../data';
import { getClassNameById } from '../data/classMetadata';
import { getAlchemicalCraftingFeatIndex } from './alchemicalCraftingFormulas';
import { getEffectiveFeats } from './featSlotUsage';
import { buildSpellSlugIndex, resolveSpellSlug, type SpellSlugIndex } from './spellListData';
import { getVisiblePreparedSlots } from './preparedSlots';
import { getInnateSummonLaunch, getSummonRuleForSpell } from './summonRules';
import { getSpelldrinkerSummon, hasItemSummonSource } from './summonSources';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';
import { classViews } from './classFeatureOf';
import { getMaxSlotRank, learnedSpellRank } from './spellRanks';
import { archetypeRepertoire, bardView, getEffectiveRepertoire, polymathPreparation } from './esotericPolymath';

export type FeatNameLookup = (featId: string) => string | undefined;

const COMPANION_CLASSES = ['summoner', 'witch'];
// Archetype dedications that grant a companion/mount/familiar by name alone (checked against every Dedication in the feat data)
const COMPANION_DEDICATION_RE = /unicorn rider dedication|beastmaster dedication|cavalier dedication|apocalypse rider dedication|clockwork reanimator dedication|drake rider dedication|undead master dedication|witch dedication|animal trainer dedication|summoner dedication/i;
const COMPANION_FEAT_RE = new RegExp(`animal companion|familiar|eidolon|beast lord|companion|pet\\b|wild order|animal order|mount|patron|mammoth lord|animal trainer|${COMPANION_DEDICATION_RE.source}`, 'i');
const CRAFT_CLASSES = ['alchemist', 'inventor'];
// Names from the bundled feat descriptions, normalized like slugToWords below.
// These permissions apply only to the listed items, not to every Craft activity.
const ALTERNATIVE_CRAFTING_FEATS: Record<string, { skill: string; requiredClass?: string }> = {
    'herbalist dedication': { skill: 'nature' }, // Alchemical healing consumables.
    'skilled herbalist': { skill: 'nature' }, // Alchemical items with the healing trait.
    'medical researcher': { skill: 'medicine' }, // Non-magical medical/healing items.
    'graft technician': { skill: 'medicine' }, // Four graft formulas even without Crafting training.
    'monster crafting': { skill: 'survival' }, // Craft using monster body parts.
    'rune singer': { skill: 'performance' }, // Crafting checks related to runes.
    'snarecrafter dedication': { skill: 'survival', requiredClass: 'ranger' }, // Snares; ranger-only substitution.
};
const RITUAL_SKILLS =['arcana', 'nature', 'occultism', 'religion'];

function className(character: Character): string {
    return (character.classId ? getClassNameById(character.classId) || '' : '').toLowerCase();
}

function slugToWords(id: string): string {
    return id.replace(/-/g, ' ');
}

// Only the EFFECTIVE feats open a tab: a feat picked by hand in an archetype slot is ignored while Free Archetype is off, and a feat
// taken above the character's level gives nothing yet (builder invariant: it stays in `feats`, the tab appears when the level reaches it)
function featNames(character: Character, lookup?: FeatNameLookup): string[] {
    return getEffectiveFeats(character).map(f => lookup?.(f.featId) ?? slugToWords(f.featId));
}

/** Resolves a stored spell id or name slug to the spell (name + traits are enough). */
export type SpellLookup = (spellId: string) => { name: string; traits?: readonly string[]; rank: number } | undefined;

let defaultSpellIndex: SpellSlugIndex | null = null;
const defaultSpellLookup: SpellLookup = spellId => {
    defaultSpellIndex ??= buildSpellSlugIndex(getSpells());
    return resolveSpellSlug(defaultSpellIndex, spellId);
};

/** Character can cast, right now, a summon spell that picks a creature from the archive (innate, repertoire, prepared, focus). */
export function hasSummonSpell(character: Character, spellLookup: SpellLookup = defaultSpellLookup): boolean {
    const casting = character.spellcasting;
    if (!casting) return false;
    if (getSpelldrinkerSummon(character)) return true;
    const bard = bardView(character);
    if (bard !== character && hasSummonSpell(bard, spellLookup)) return true;
    const isSummon = (spellId: string | null | undefined): boolean => {
        const spell = spellId ? spellLookup(spellId) : undefined;
        return !!spell && !!getSummonRuleForSpell(spell);
    };
    if ((casting.innateSpells ?? []).some(row => {
        const spell = spellLookup(row.spellId);
        return !!spell && !!getInnateSummonLaunch({ spell, heightenedRank: row.heightenedRank, source: row.source });
    })) return true;
    const slotRanks = Object.entries(casting.spellSlots ?? {}).filter(([, slot]) => (slot?.max ?? 0) > 0).map(([rank]) => Number(rank));
    const maxSlotRank = getMaxSlotRank(character);
    const prep = polymathPreparation(character);
    // Spontaneo: solo gli incantesimi del repertorio lanciabili al livello attuale (rango <= massimo con slot); la lista non si accorcia scendendo di livello
    const castableFromRepertoire = (spellId: string, rank?: number): boolean => {
        const spell = spellLookup(spellId);
        return !!spell && !!getSummonRuleForSpell(spell) && (rank ?? learnedSpellRank(casting, { id: spellId, rank: spell.rank }, prep?.id)) <= maxSlotRank;
    };
    if (casting.spellcastingType === 'spontaneous' && (
        getEffectiveRepertoire(character, prep).some(id => castableFromRepertoire(id))
        || (casting.heightenedSpells ?? []).some(h => !h._esotericPolymath && castableFromRepertoire(h.spellId, h.heightenedLevel))
    )) return true;
    if (casting.spellcastingType === 'prepared' && casting.archetypeCasting && casting.knownSpells.some(id =>
        !casting.itemGrantedSpells?.includes(id) && castableFromRepertoire(id))) return true;
    for (const entry of [casting.archetypeEntry, ...(casting.archetypeEntries ?? [])]) {
        if (entry?.archetypeSlug !== 'bard') continue;
        const max = getMaxSlotRank({ spellcasting: entry });
        const { ids, prep } = archetypeRepertoire(character, entry);
        if (ids.some(id => {
            const spell = spellLookup(id);
            return spell && getSummonRuleForSpell(spell) && learnedSpellRank(entry, { id, rank: spell.rank }, prep?.id) <= max;
        })) return true;
    }
    // Preparato: solo gli slot visibili (i primi `max` di ogni rango); preparedSlots grezzo resta lungo dopo un calo di livello
    for (const rank of slotRanks) {
        if (getVisiblePreparedSlots(character, rank).some(slot => isSummon(slot.spellId) || isSummon(slot.altSpellId))) return true;
    }
    return (casting.focusSpells ?? []).some(isSummon);
}

/** Character has something that grants a companion/familiar/eidolon (or already has pets or a summon spell). */
export function hasCompanionSource(character: Character, lookup?: FeatNameLookup, spellLookup?: SpellLookup): boolean {
    if (character.pets && character.pets.length > 0) return true;
    if (COMPANION_SOURCES.some(source => character[COMPANION_FIELDS[source]])) return true;
    // The first class or (Dual Class) the second
    if (classViews(character).some(view => COMPANION_CLASSES.includes(className(view)))) return true;
    if (featNames(character, lookup).some(n => COMPANION_FEAT_RE.test(n))) return true;
    // An item that summons is used from this tab too
    return hasSummonSpell(character, spellLookup) || hasItemSummonSource(character);
}

export function hasCraftingTab(character: Character, lookup: FeatNameLookup = id => getFeatById(id)?.name): boolean {
    // -1 when the Alchemical Crafting entry is in an inactive archetype slot (Free Archetype off)
    if (getAlchemicalCraftingFeatIndex(character) >= 0) return true;
    if (character.formulas && character.formulas.length > 0) return true;
    // The first class or (Dual Class on) the second
    const classNames = classViews(character).map(className);
    if (classNames.some(name => CRAFT_CLASSES.includes(name))) return true;
    const hasTrainedSkill = (name: string) => (character.skills || []).some(
        s => s.name.toLowerCase() === name && s.proficiency !== 'untrained'
    );
    if (hasTrainedSkill('crafting')) return true;
    return featNames(character, lookup).some(name => {
        const rule = ALTERNATIVE_CRAFTING_FEATS[slugToWords(name).toLowerCase()];
        if (!rule || !hasTrainedSkill(rule.skill)) return false;
        return !rule.requiredClass || classNames.includes(rule.requiredClass);
    });
}

export function hasRitualsTab(character: Character): boolean {
    if (character.spellcasting?.rituals && character.spellcasting.rituals.length > 0) return true;
    return (character.skills || []).some(
        s => RITUAL_SKILLS.includes(s.name.toLowerCase()) && s.proficiency !== 'untrained'
    );
}
