// Which feat sits in which slot of each level, shared by the level sidebar (components/desktop/levelSections.ts) and the
// print sheet. Moved out of buildLevelSections without changing behaviour: both call these functions, so the slot ->
// feat match (slotType, source fallback, heritage and specialization exclusions, class archetype Dedication first) has ONE
// source. Pure: no React, no hooks.
import type { Character, CharacterFeat } from '../types';
import { getCharacterFeatSlots } from './levelingSchedule';
import { isClassArchetypeDedicationGrant } from './classArchetypeDedication';
import { getActiveRules } from './activeRules';
import { isSupersededBackgroundTypo, occupiesFeatSlot } from './featSlotUsage';
import { isBackgroundOwnEntry } from './backgroundItemFeats';
import { nextCustomSlotId } from './customSlots';

export interface FeatSlotInfo {
    type: string;
    index: number;
    custom?: boolean;
}

/** One feat slot of a level, with the feat entry that fills it (undefined while the slot is empty). */
export interface FeatSlotRow {
    slot: FeatSlotInfo;
    /** Position of the slot in the level's list (stable id of the plan row) */
    idx: number;
    /** Position among the slots of the same type at this level (which feat of that type it takes) */
    slotIndex: number;
    feat: CharacterFeat | undefined;
}

/**
 * Class features granted by a feat of another class (Rogue Dedication -> Surprise Attack), listed at the feat's level.
 * A feature the character's own class already has is not repeated. `ownClassFeatureNames` = names of the class's own features.
 */
export function getGrantedClassFeatures(character: Character, ownClassFeatureNames: Set<string>): Array<{ name: string; level: number }> {
    return getActiveRules(character, ['GrantItem']).flatMap(({ rule, source }) => {
        const uuid = String((rule as { uuid?: unknown }).uuid ?? '');
        const marker = '.classfeatures.Item.';
        const at = uuid.indexOf(marker);
        if (source.kind !== 'feat' || source.level === undefined || at < 0) return [];
        const name = uuid.slice(at + marker.length);
        return ownClassFeatureNames.has(name) ? [] : [{ name, level: source.level }];
    });
}

/** Plan order: ancestry, class, the Dual Class second class, general, archetype, skill (stable, so slots of one type keep their order) */
const SLOT_ORDER = ['ancestry', 'class', 'secondClass', 'general', 'archetype', 'skill'];
const slotRank = (type: string) => SLOT_ORDER.includes(type) ? SLOT_ORDER.indexOf(type) : SLOT_ORDER.length;

/**
 * A player's feat that no slot takes: added with "Browse feats" while the slot was full, or left without its slot (Free
 * Archetype off, custom slot removed, class changed). It gets a row of its own, on screen and on paper (never deleted).
 * Decided from the slot rows of its level, NOT from a missing slotType: `migrateCharacter` fills it on every load.
 */
export function isFeatWithoutSlot(character: Pick<Character, 'backgroundId'>, f: CharacterFeat, slotRows: FeatSlotRow[]): boolean {
    return !f.grantedBy && f.source !== 'heritage' && f.slotType !== 'impulse'
        && !isSupersededBackgroundTypo(f)
        && (f.customBackgroundGrant?.inactive || !isBackgroundOwnEntry(character.backgroundId, f))
        && !slotRows.some(row => row.feat === f);
}

/** Every feat slot of levels 1-20 grouped by level (variant-aware: free archetype, ancestry paragon, gradual boosts, custom slots). */
export function getFeatSlotsByLevel(character: Character): Record<number, FeatSlotInfo[]> {
    const allFeatSlots = getCharacterFeatSlots(character);
    const byLevel: Record<number, FeatSlotInfo[]> = {};
    allFeatSlots.forEach(slot => {
        if (!byLevel[slot.level]) byLevel[slot.level] = [];
        // Track multiple feats of same type with index
        const existingOfType = byLevel[slot.level].filter(s => s.type === slot.type).length;
        byLevel[slot.level].push({ type: slot.type, index: existingOfType, ...(slot.custom ? { custom: true } : {}) });
    });
    return byLevel;
}

/** In plan order, including older entries without slotType. An imposed Dedication owns the first slot. */
export function featsForSlots(character: Character, level: number, type: string): (CharacterFeat | undefined)[] {
    const entries = (character.feats ?? []).filter(f => f.level === level && occupiesFeatSlot(f) && (f.slotType ?? f.source) === type)
        .sort((a, b) => Number(isClassArchetypeDedicationGrant(b.grantedBy)) - Number(isClassArchetypeDedicationGrant(a.grantedBy)));
    const extras = character.extraFeatSlots?.filter(s => s.level === level && s.type === type);
    if (!extras?.length || !entries.some(f => f.customSlot)) return entries;

    // Leave an empty standard slot open even if the player filled a custom slot first.
    // Unmarked entries beyond the standard slots are legacy custom picks.
    const count = getCharacterFeatSlots(character, false).filter(s => s.level === level && s.type === type).length;
    const regular = entries.filter(f => !f.customSlot);
    const legacy = [...entries.filter(f => f.customSlot && !extras.some(s => s.slotId && s.slotId === f.customSlotId)), ...regular.slice(count)];
    return [...Array.from({ length: count }, (_, i) => regular[i]), ...extras.map(s =>
        entries.find(f => s.slotId && f.customSlot && f.customSlotId === s.slotId) ?? legacy.shift()), ...legacy];
}

/** Freeze the positions shown by the old plan before replacing or clearing a pick. */
export function bindCustomSlots(c: Character, level: number, type?: string): Character {
    const slots = c.extraFeatSlots;
    if (!slots || slots.filter(s => s.level === level && s.type === type).length < 2) return c;
    const rows = getFeatSlotRows(c, level).filter(r => r.slot.custom && r.slot.type === type);
    const feats = [...c.feats];
    let id = nextCustomSlotId(slots);
    const extraFeatSlots = slots.map(s => {
        if (s.level !== level || s.type !== type) return s;
        const slotId = s.slotId ?? id++;
        const f = rows.shift()?.feat;
        if (f && !f.grantedBy) feats[c.feats.indexOf(f)] = { ...f, customSlot: true, customSlotId: slotId };
        return { ...s, slotId };
    });
    return { ...c, feats, extraFeatSlots };
}

/** The slots of one level in plan order, each with the feat entry that fills it. */
export function getFeatSlotRows(character: Character, level: number, slotsByLevel: Record<number, FeatSlotInfo[]> = getFeatSlotsByLevel(character)): FeatSlotRow[] {
    const levelFeatSlots = [...(slotsByLevel[level] || [])].sort((a, b) => slotRank(a.type) - slotRank(b.type));
    return levelFeatSlots.map((slot, idx) => {
        // Count how many slots of this type exist before this one (to get the correct feat index)
        const slotIndex = levelFeatSlots.slice(0, idx).filter(s => s.type === slot.type).length;

        const featsOfSlotTypeAtLevel = featsForSlots(character, level, slot.type);
        return { slot, idx, slotIndex, feat: featsOfSlotTypeAtLevel[slotIndex] };
    });
}
