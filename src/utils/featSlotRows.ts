// Which feat sits in which slot of each level, shared by the level sidebar (components/desktop/levelSections.ts) and the
// print sheet. Moved out of buildLevelSections without changing behaviour: both call these functions, so the slot ->
// feat match (slotType, source fallback, heritage and specialization exclusions, class archetype Dedication first) has ONE
// source. Pure: no React, no hooks.
import type { Character, CharacterFeat } from '../types';
import { getCharacterFeatSlots } from './levelingSchedule';
import { isClassArchetypeDedicationGrant } from './classArchetypeDedication';
import { getActiveRules } from './activeRules';
import { occupiesFeatSlot } from './featSlotUsage';
import { isBackgroundOwnEntry } from './backgroundItemFeats';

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
        && !isBackgroundOwnEntry(character.backgroundId, f)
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

/** The slots of one level in plan order, each with the feat entry that fills it. */
export function getFeatSlotRows(character: Character, level: number, slotsByLevel: Record<number, FeatSlotInfo[]> = getFeatSlotsByLevel(character)): FeatSlotRow[] {
    const feats = character.feats || [];
    const levelFeatSlots = [...(slotsByLevel[level] || [])].sort((a, b) => slotRank(a.type) - slotRank(b.type));
    return levelFeatSlots.map((slot, idx) => {
        // Count how many slots of this type exist before this one (to get the correct feat index)
        const slotIndex = levelFeatSlots.slice(0, idx).filter(s => s.type === slot.type).length;

        // Find the feat for this slot
        const featsOfSlotTypeAtLevel = feats.filter(f => {
            // Match by level
            if (f.level !== level) return false;

            // Feats granted or picked by the heritage have their own row (they are not the ancestry feat)
            if (f.source === 'heritage') return false;

            // Feats granted for free (class specialization, bonus grants such as Lengthy Diversion) have their own free row (they do not use the slot)
            if (!occupiesFeatSlot(f)) return false;

            // For archetype slots, match feats with slotType='archetype'; the second class's slots only take their own entries
            if (slot.type === 'archetype' || slot.type === 'secondClass') {
                return f.slotType === slot.type;
            }

            // For other slots, match by slotType or fall back to source for backwards compatibility
            if (f.slotType === slot.type) return true;

            // Backwards compatibility: if slotType is undefined, check source
            if (!f.slotType && f.source === slot.type) return true;

            return false;
        })
            // The Dedication imposed by a class archetype always owns its slot (a feat it granted can sit before it in the list)
            .sort((a, b) => Number(isClassArchetypeDedicationGrant(b.grantedBy)) - Number(isClassArchetypeDedicationGrant(a.grantedBy)));
        return { slot, idx, slotIndex, feat: featsOfSlotTypeAtLevel[slotIndex] };
    });
}
