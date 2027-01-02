/**
 * Commander Tactics System
 *
 * Il Commander ha un folio di tattiche (5 al livello 1, +2 ai livelli 7/15/19 e +2 per ogni
 * Tactical Expansion) e ne prepara 3 (4/5/6 ai livelli 7/15/19, +1 con Efficient Preparation).
 * Con la sola Dedizione (Battlecry! p. 52): 2 nel folio e 1 preparata, +2 e +1 per ogni Eccellenza Tattica (la seconda apre
 * fino a 2 esperte), senza crescita ai livelli 7/15/19. Tactical Expansion ed Efficient Preparation valgono per entrambi.
 * Le tattiche sono dati Foundry (data/tactics.ts); lo stato (known/prepared) sta in character.tactics: quello che il personaggio
 * non può usare ora non si cancella, si nasconde (getFolioTacticIds / getPreparedTacticIds).
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { getTactics } from '../data/tactics';

// ============================================
// TYPE DEFINITIONS
// ============================================

export type TacticCategory =
    | 'mobility'
    | 'offensive';

export type TacticTier =
    | 'basic'      // Level 1
    | 'expert'     // Expert Tactician (level 7)
    | 'master'     // Master Tactician (level 15)
    | 'legendary'; // Legendary Tactician (level 19)

export interface TacticFrequency {
    max: number;
    per: 'day' | 'PT10M' | 'PT1H'; // day, 10 minutes, 1 hour
}

export interface CommanderTactic {
    id: string;
    name: string;
    nameIt?: string;
    category: TacticCategory;
    tier: TacticTier;
    actions: number;
    /** Costo Foundry: '1' | '2' | '3' | 'free' | 'reaction' */
    cost?: string;
    frequency?: TacticFrequency;
    description: string;
    descriptionIt?: string;
    traits?: string[];
}


// ============================================
// TACTICS DATA
// ============================================

/** Livelli a cui il folio guadagna +2 tattiche (Expert/Master/Legendary Tactician) */
export const TACTIC_TIER_MIN_LEVEL: Record<TacticTier, number> = {
    basic: 1,
    expert: 7,
    master: 15,
    legendary: 19,
};
const TIER_LEVELS = Object.values(TACTIC_TIER_MIN_LEVEL).sort((a, b) => a - b);

let cachedTactics: CommanderTactic[] | null = null;

/**
 * Tutte le tattiche del Commander, derivate dalle azioni Foundry (nessun dato duplicato a mano).
 * Tier e categoria vengono dai tag Foundry (commander-expert-tactic, commander-mobility-tactic, ...).
 */
export function getCommanderTactics(): CommanderTactic[] {
    if (cachedTactics) return cachedTactics;
    cachedTactics = getTactics().map(t => ({
        id: t.id,
        name: t.name,
        nameIt: t.nameIt,
        category: t.tacticCategory,
        tier: t.tacticTier,
        actions: t.cost === '2' ? 2 : t.cost === '3' ? 3 : 1,
        cost: t.cost,
        description: t.description,
        descriptionIt: t.descriptionIt,
        traits: t.traits,
    }));
    return cachedTactics;
}

// ============================================
// HELPER FUNCTIONS
// ============================================

const TACTICAL_EXPANSION_IDS = ['tactical-expansion', '7CbjQCIEiGRp9Q2n'];
const EFFICIENT_PREPARATION_IDS = ['efficient-preparation', 'UvQjCHNAQVhKvTWb'];
const DEDICATION_IDS = ['commander-dedication', 'e9iVLfL7KIfUG3NV'];
const TACTICAL_EXCELLENCE_IDS = ['tactical-excellence', 'a7sCZ2ehfsLQutvO'];

function countFeat(character: Character, ids: string[], maxLevel?: number): number {
    return getEffectiveFeats({ ...character, level: maxLevel ?? character.level }).filter(
        f => ids.includes(f.featId) && (maxLevel === undefined || f.level <= maxLevel)
    ).length;
}

/**
 * Tattiche disponibili al livello dato (tier sbloccati da Expert/Master/Legendary Tactician)
 */
export function getAvailableTacticsByLevel(level: number): CommanderTactic[] {
    return getCommanderTactics().filter(t => level >= TACTIC_TIER_MIN_LEVEL[t.tier]);
}

export function getTacticsByTier(tier: TacticTier): CommanderTactic[] {
    return getCommanderTactics().filter(tactic => tactic.tier === tier);
}

export function getTacticsByCategory(category: TacticCategory): CommanderTactic[] {
    return getCommanderTactics().filter(tactic => tactic.category === category);
}

export function getTacticById(id: string): CommanderTactic | undefined {
    return getCommanderTactics().find(tactic => tactic.id === id);
}

export function getTacticsByIds(ids: string[]): CommanderTactic[] {
    return ids.map(id => getTacticById(id)).filter((t): t is CommanderTactic => t !== undefined);
}

/**
 * Check if a character is a Commander
 */
export function isCommander(character: Character): boolean {
    // Dual Class: the Commander may be the second class
    return hasClassFeatureOf(character, 'Commander');
}

/**
 * Dimensione del folio: 5 tattiche al liv. 1, +2 ai liv. 7/15/19 (Expert/Master/Legendary Tactician)
 * e +2 per ogni Tactical Expansion preso (entro il livello dato).
 */
export function getTacticsFolioSize(character: Character, level: number = character.level): number {
    let size = 5;
    if (hasDedicationTactics(character)) {
        size = 2 + 2 * countFeat(character, TACTICAL_EXCELLENCE_IDS, level);
    } else {
        if (level >= 7) size += 2;
        if (level >= 15) size += 2;
        if (level >= 19) size += 2;
    }
    size += 2 * countFeat(character, TACTICAL_EXPANSION_IDS, level);
    return size;
}

/**
 * Tattiche preparabili: 3 (4/5/6 con Expert/Master/Legendary Tactician ai liv. 7/15/19),
 * +1 con Efficient Preparation. Con la sola Dedizione: 1, +1 per ogni Eccellenza Tattica.
 */
export function getMaxPreparedTactics(character: Character, level: number = character.level): number {
    let max = 3;
    if (hasDedicationTactics(character)) {
        max = 1 + countFeat(character, TACTICAL_EXCELLENCE_IDS, level);
    } else {
        if (level >= 7) max += 1;
        if (level >= 15) max += 1;
        if (level >= 19) max += 1;
    }
    if (countFeat(character, EFFICIENT_PREPARATION_IDS, level) > 0) max += 1;
    return max;
}

// ============================================
// DEDICATION (Commander archetype)
// ============================================

/** Expert tactics the second Tactical Excellence can put in the folio */
const DEDICATION_MAX_EXPERT = 2;

/** Tactics from the Commander Dedication alone: no class features, and the dedication taken at a level up to the character's */
export function hasDedicationTactics(character: Character): boolean {
    return !isCommander(character) && countFeat(character, DEDICATION_IDS, character.level) > 0;
}

/** Whether the character has a folio of tactics: Commander (first or second class) or Commander Dedication */
export function hasTactics(character: Character): boolean {
    return isCommander(character) || hasDedicationTactics(character);
}

/** Whether the folio of the Dedication grows with a feat taken at `level` (the dedication, a Tactical Excellence or a Tactical Expansion) */
export function dedicationFolioGrowsAt(character: Character, level: number): boolean {
    const ids = [...DEDICATION_IDS, ...TACTICAL_EXCELLENCE_IDS, ...TACTICAL_EXPANSION_IDS];
    return hasDedicationTactics(character) && getActiveFeats(character).some(f => f.level === level && ids.includes(f.featId));
}

/** Tiers open at `level` */
export function getAllowedTacticTiers(character: Character, level: number = character.level): TacticTier[] {
    if (hasDedicationTactics(character)) {
        return countFeat(character, TACTICAL_EXCELLENCE_IDS, level) >= 2 ? ['basic', 'expert'] : ['basic'];
    }
    return (Object.keys(TACTIC_TIER_MIN_LEVEL) as TacticTier[]).filter(tier => level >= TACTIC_TIER_MIN_LEVEL[tier]);
}

/** What the folio picker offers at `level`: the tiers and, for the Dedication, how many expert tactics */
export function getTacticsPickerLimits(character: Character, level: number = character.level): { tiers: TacticTier[]; maxExpert?: number } {
    const tiers = getAllowedTacticTiers(character, level);
    return hasDedicationTactics(character) ? { tiers, maxExpert: tiers.includes('expert') ? DEDICATION_MAX_EXPERT : 0 } : { tiers };
}

function tacticMinLevel(id: string): number {
    return TACTIC_TIER_MIN_LEVEL[getTacticById(id)?.tier ?? 'basic'];
}

/** Slots occupied in the plan and picker, including retrained slots. Never use this list for play. */
export function getLearnedTacticIds(character: Character, level: number = character.level): string[] {
    const visible = getFolioTacticIds(character, level);
    const known = character.tactics?.known ?? [];
    if (!isCommander(character) || visible.length === known.length) return visible;

    // Allocate future slots in tier order. A spare slot at 19 cannot pay for a third expert at 7.
    // At each threshold the excess over the cumulative growth must already fit in this row.
    const capacity = getTacticsFolioSize(character, level);
    const occupied = [...visible];
    let allocated = 0;
    for (const threshold of TIER_LEVELS) {
        if (threshold <= level) continue;
        const tier = known.filter(id => tacticMinLevel(id) === threshold);
        if (!tier.length) continue;
        const available = getTacticsFolioSize(character, threshold) - capacity - allocated;
        const placed = Math.min(tier.length, available);
        allocated += placed;
        occupied.push(...tier.slice(placed));
    }
    return occupied;
}

/** Earlier class rows edit today's folio. Future rows and the Dedication use the selected row. */
export function getTacticsFolioChoice(character: Character, row: number) {
    const level = isCommander(character) ? Math.max(character.level, row) : row;
    return {
        level,
        known: getLearnedTacticIds(character, level),
        capacity: getTacticsFolioSize(character, level),
    };
}

/** A basic tactic can be learned at any tier. Only the current and future slots matter. */
export function canLearnCommanderTactic(character: Character, tier: TacticTier, row: number): boolean {
    const { level, known, capacity } = getTacticsFolioChoice(character, row);
    return level >= TACTIC_TIER_MIN_LEVEL[tier] && known.length < capacity;
}

/** Only the tactics usable at this level, for daily preparation and play. */
export function getFolioTacticIds(character: Character, level: number = character.level): string[] {
    const known = character.tactics?.known || [];
    if (isCommander(character)) return known.filter(id => level >= tacticMinLevel(id));
    if (!hasDedicationTactics(character)) return [];
    const tiers = getAllowedTacticTiers(character, level);
    let expert = 0;
    return known.filter(id => {
        const tier = getTacticById(id)?.tier;
        if (!tier || !tiers.includes(tier)) return false;
        return tier !== 'expert' || ++expert <= DEDICATION_MAX_EXPERT;
    }).slice(0, getTacticsFolioSize(character, level));
}

/** i18n key of a tier's label: the Dedication opens the expert tactics at 8th level, the class at 7th */
export function tacticTierKey(dedication: boolean, tier: string): string {
    return dedication && tier === 'expert' ? 'commander.expertArchetype' : `commander.${tier}`;
}

/** The prepared tactics that hold now: those of the folio, up to the maximum. The others stay saved and come back with the level */
export function getPreparedTacticIds(character: Character): string[] {
    const prepared = character.tactics?.prepared || [];
    const folio = getFolioTacticIds(character);
    const usable = prepared.filter(id => folio.includes(id));
    return usable.slice(0, getMaxPreparedTactics(character));
}

/** The tactic with that English name, when the character has it prepared */
export function getPreparedTacticByName(character: Character, name: string) {
    const prepared = getPreparedTacticIds(character);
    return getTactics().find(t => t.name === name && prepared.includes(t.id));
}

/** Adds a tactic to the folio from the choice of `level`; it is prepared too when it can be used now and there is room now */
export function addTacticToFolio(character: Character, tacticId: string, level: number = character.level): Character {
    const current = character.tactics || { known: [], prepared: [] };
    let known: string[];
    if (isCommander(character)) {
        const tactic = getTacticById(tacticId);
        if (!tactic || current.known.includes(tacticId) || !canLearnCommanderTactic(character, tactic.tier, level)) return character;
        known = [...current.known, tacticId];
    } else {
        // For the Dedication, insert before hidden choices.
        const folio = getFolioTacticIds(character, level);
        if (folio.includes(tacticId) || folio.length >= getTacticsFolioSize(character, level)) return character;
        known = [...new Set([...folio, tacticId, ...current.known])];
    }
    const prepared = [...current.prepared];
    const updated = { ...character, tactics: { ...current, known, prepared } };
    if (!prepared.includes(tacticId) && getFolioTacticIds(updated).includes(tacticId)
        && getPreparedTacticIds(character).length < getMaxPreparedTactics(character)) prepared.push(tacticId);
    return updated;
}

/**
 * Tattiche preparate (character.tactics.prepared, la stessa lista usata da scheda e WeaponsPanel)
 */
export function getPreparedTactics(character: Character): CommanderTactic[] {
    return getTacticsByIds(getPreparedTacticIds(character));
}

/** Tattiche del folio (character.tactics.known) */
export function getKnownTactics(character: Character): CommanderTactic[] {
    return getTacticsByIds(getFolioTacticIds(character));
}

export function getTacticName(tactic: CommanderTactic, language: string): string {
    return language === 'it' && tactic.nameIt ? tactic.nameIt : tactic.name;
}

export function getTacticDescription(tactic: CommanderTactic, language: string): string {
    return language === 'it' && tactic.descriptionIt ? tactic.descriptionIt : tactic.description;
}

/**
 * Format a tactic's action cost for display
 */
export function formatTacticActions(tactic: CommanderTactic, language: string): string {
    if (tactic.cost === 'free') return language === 'it' ? 'Azione gratuita' : 'Free action';
    if (tactic.cost === 'reaction') return language === 'it' ? 'Reazione' : 'Reaction';
    const single = tactic.actions === 1;
    const word = language === 'it' ? (single ? 'Azione' : 'Azioni') : (single ? 'Action' : 'Actions');
    return `${tactic.actions} ${word}`;
}

/**
 * Imposta le tattiche preparate (nel limite consentito, solo tra quelle del folio)
 */
export function setPreparedTactics(character: Character, tacticIds: string[]): Character {
    const folio = getFolioTacticIds(character);
    const limitedIds = tacticIds.filter(id => folio.includes(id)).slice(0, getMaxPreparedTactics(character));
    return {
        ...character,
        tactics: {
            ...character.tactics,
            known: character.tactics?.known || [],
            prepared: [...limitedIds, ...hiddenTierPreparations(character)],
        },
    };
}

/** Re-preparing lower-tier tactics must not erase the higher tiers parked by a level change. */
export function hiddenTierPreparations(character: Character): string[] {
    if (!isCommander(character)) return [];
    return (character.tactics?.prepared ?? []).filter(id => character.level < TACTIC_TIER_MIN_LEVEL[getTacticById(id)?.tier ?? 'basic']);
}

/**
 * Get Commander tactics summary for UI display
 */
export function getTacticsSummary(character: Character, _language: string): {
    prepared: CommanderTactic[];
    known: CommanderTactic[];
    maxPrepared: number;
    folioSize: number;
} {
    return {
        prepared: getPreparedTactics(character),
        known: getKnownTactics(character),
        maxPrepared: getMaxPreparedTactics(character),
        folioSize: getTacticsFolioSize(character),
    };
}
