/**
 * Effects of the effect library suggested for a character: the ones whose source the character owns.
 *
 * An effect names its source in the "Granted by @UUID[...]" reference at the top of its Foundry description
 * (`EffectDef.sources`): a spell (known, prepared, in the repertoire/spellbook, innate, focus...), an item (inventory,
 * daily alchemical items) or a feat / class feature (feats above the current level do not count: builder invariant).
 * Matching is by item name, resolved from the ids stored on the character (spells and items are stored by Foundry
 * `_id`, feats by `_id` or slug: `getFeatById` resolves both). Effects whose source is not an item of the character
 * (Aid, Treat Poison: actions everybody has; "+2 circumstance bonus to AC": no source) are never suggested.
 *
 * Suggesting never switches anything on: the player still activates the effect.
 */

import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { getEffectLibrary, type EffectDef, type EffectSourceRef } from '../data/effectLibrary';
import { isLegacyVersionEffect } from '../data/errataSystem';
import { getArmor, getFeatById, getFeats, getGear, getShields, getSpellById, getWeapons } from '../data/pf2e-loader';
import { getActiveRules, getClassFeatureRules, getReachedClassFeatures } from './activeRules';
import { getCharacterEnhancementPicks } from './featChoiceParsing';
import { archetypeRepertoire, bardView, repertoireBeforePreparation } from './esotericPolymath';
import { getItemGrantedSpellEntries } from './itemGrantedSpellList';

export type EffectSourceType = 'spell' | 'item' | 'feat' | 'classFeature';

export interface EffectSuggestion {
    def: EffectDef;
    /** What the character owns that grants the effect */
    sourceType: EffectSourceType;
    /** Name(s) of the owned source item(s), English (the same one the effect names, or the owned variant) */
    sourceNames: string[];
}

/** Sources an effect needs: every one of them (Inspire Heroics: Fortissimo Composition and the anthem) or any one of them (Guardian's Deflection: Fighter or Swashbuckler version) */
export interface EffectSourceRule {
    kind: 'spell' | 'item' | 'feat';
    names: string[];
    all: boolean;
}

const norm = (name: string): string => name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`]/g, "'").toLowerCase().trim();

/**
 * The source rule of an effect, or undefined when it has no reliable source (action effects, no named source).
 * Spell effects with several sources need all of them; feat and item effects need one.
 */
export function getEffectSourceRule(def: EffectDef): EffectSourceRule | undefined {
    // Pre-remaster effect of a feat the data has in Remaster form (Juvenile Flight): the same-name feat does not grant it
    if (isLegacyVersionEffect(def.name)) return undefined;
    const refs: EffectSourceRef[] = def.sources.filter(s => s.kind !== 'action');
    if (refs.length === 0) {
        // No named source: a feat effect made for the feat of the same name (Mountain Stronghold)
        if (def.category === 'feat' && getFeats().some(f => norm(f.name) === norm(def.name))) return { kind: 'feat', names: [def.name], all: false };
        return undefined;
    }
    const kind = refs[0].kind as EffectSourceRule['kind'];
    const same = refs.filter(r => r.kind === kind).map(r => r.name);
    return { kind, names: same, all: kind === 'spell' };
}

// ---------------------------------------------------------------------------
// What the character owns
// ---------------------------------------------------------------------------

/** Nomi (normalizzati: minuscolo, senza accenti) degli incantesimi del personaggio in qualunque elenco: noti, preparati, innati, focus, repertorio, libro */
export function ownedSpellNames(character: Character): Set<string> {
    const ids = new Set<string>();
    const add = (id: unknown) => { if (typeof id === 'string' && id) ids.add(id); };
    const addAll = (list: unknown) => { if (Array.isArray(list)) list.forEach(add); };
    const sc = character.spellcasting;
    if (sc) {
        addAll(sc.knownSpells);
        addAll(sc.focusSpells);
        addAll(sc.archetypeFocusSpells);
        addAll(sc.devotionFocusSpells);
        addAll(sc.grantedSpells);
        addAll(sc.itemGrantedSpells);
        addAll(sc.rituals);
        addAll(sc.signatureSpells);
        (sc.preparedSpells ?? []).forEach(p => add(p?.spellId));
        (sc.innateSpells ?? []).forEach(p => add(p?.spellId));
        (sc.heightenedSpells ?? []).forEach(p => { if (!p?._esotericPolymath) add(p?.spellId); });
        for (const slots of Object.values(sc.preparedSlots ?? {})) {
            for (const slot of slots ?? []) { add(slot?.spellId); add(slot?.altSpellId); }
        }
        // Dormant entries (dedication above the current level) do not count
        for (const entry of [sc.archetypeEntry, ...(sc.archetypeEntries ?? []), sc.apparitionEntry]) {
            if (entry) addAll(archetypeRepertoire(character, entry).ids);
        }
    }
    getItemGrantedSpellEntries(character).forEach(e => add(e.spellId)); // le righe degli oggetti (Ali di Drago del tatuaggio) non sono salvate tra gli incantesimi
    addAll(repertoireBeforePreparation(bardView(character)));
    (character.wizardSpellbook?.spells ?? []).forEach(s => add(s?.spellId));
    addAll(character.spellbook?.esotericPolymath?.occultSpells);
    addAll(character.spellbook?.esotericPolymath?.manualSpells);
    const names = new Set<string>();
    for (const id of ids) {
        const spell = getSpellById(id);
        if (spell) names.add(norm(spell.name));
    }
    return names;
}

let itemNameById: Map<string, string> | undefined;
function itemNameFor(id: string): string | undefined {
    if (!itemNameById) {
        itemNameById = new Map();
        for (const list of [getGear(), getArmor(), getShields(), getWeapons()] as Array<Array<{ id: string; name: string }>>) {
            for (const item of list) if (!itemNameById.has(item.id)) itemNameById.set(item.id, item.name);
        }
    }
    return itemNameById.get(id);
}

function ownedItemNames(character: Character): Set<string> {
    const names = new Set<string>();
    for (const item of character.equipment ?? []) {
        if (!item || (item.quantity ?? 1) <= 0) continue;
        const own = itemNameFor(item.id);
        if (own) names.add(norm(own));
        if (item.name) names.add(norm(item.name));
    }
    for (const item of character.crafting?.dailyItems ?? []) {
        if (!item || (item.quantity ?? 0) <= 0) continue;
        const own = itemNameFor(item.id);
        if (own) names.add(norm(own));
    }
    return names;
}

function ownedFeatNames(character: Character): { feats: Set<string>; classFeatures: Set<string> } {
    const feats = new Set<string>();
    for (const f of getEffectiveFeats(character)) {
        if (f.level > character.level) continue;
        const feat = getFeatById(f.featId);
        if (feat) feats.add(norm(feat.name));
    }
    const classFeatures = new Set<string>();
    for (const source of getReachedClassFeatures(character)) classFeatures.add(norm(source.name));
    return { feats, classFeatures };
}

/**
 * Effects that the Enhancement (Lesser / Greater Augmentation) already makes permanent: the effect is the 5-minute base version of the
 * feat, so a character who picked the Enhancement does not get it suggested (Arcane Propulsion: «fly whenever you want»).
 */
const EFFECT_SUPERSEDED_BY_ENHANCEMENT: Record<string, string> = { 'Arcane Propulsion': 'arcane-propulsion' };

function hasEnhancement(character: Character, slug: string): boolean {
    const inPlay = getEffectiveFeats(character).filter(cf => cf.level <= character.level);
    return [...getCharacterEnhancementPicks(inPlay).values()].some(picks => picks.includes(slug));
}

/** Effects of the library whose source the character owns, by name (alphabetical by effect name, rank/variant order as in the library) */
export function getSuggestedEffects(character: Character): EffectSuggestion[] {
    const spells = ownedSpellNames(character);
    const items = ownedItemNames(character);
    const { feats, classFeatures } = ownedFeatNames(character);
    // Effects of the character's own auras that the sheet already applies to the creature itself (auraSelfEffects.ts)
    const ownAura = new Set([...getActiveRules(character), ...getClassFeatureRules(character)].flatMap(r => (r.fromAura ? [r.fromAura] : [])));
    const out: EffectSuggestion[] = [];
    for (const def of getEffectLibrary()) {
        // Effects the character suffers from others: found by search or the "Received" filter, never offered by what the character owns
        if (def.received) continue;
        const superseded = EFFECT_SUPERSEDED_BY_ENHANCEMENT[def.name];
        if (superseded && hasEnhancement(character, superseded)) continue;
        const rule = getEffectSourceRule(def);
        if (!rule) continue;
        let owned: string[];
        let sourceType: EffectSourceType = rule.kind;
        if (rule.kind === 'spell') owned = rule.names.filter(n => spells.has(norm(n)));
        else if (rule.kind === 'item') owned = rule.names.filter(n => items.has(norm(n)));
        else {
            owned = rule.names.filter(n => feats.has(norm(n)));
            if (owned.length === 0) {
                owned = rule.names.filter(n => classFeatures.has(norm(n)));
                if (owned.length > 0) sourceType = 'classFeature';
            }
        }
        if (rule.all ? owned.length < rule.names.length : owned.length === 0) continue;
        // Granted by a feat or class feature whose aura the sheet already applies to the creature itself (situational toggle): not offered twice.
        // A spell or item with the same effect (Bless) still is offered; the effect stays searchable by hand (auras of allies).
        if (sourceType !== 'spell' && sourceType !== 'item' && ownAura.has(def.name)) continue;
        out.push({ def, sourceType, sourceNames: owned });
    }
    return out.sort((a, b) => a.def.name.localeCompare(b.def.name));
}
