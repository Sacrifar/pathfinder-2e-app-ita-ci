/**
 * Commander Tactics System
 *
 * Il Commander ha un folio di tattiche (5 al livello 1, +2 ai livelli 7/15/19 e +2 per ogni
 * Tactical Expansion) e ne prepara 3 (4/5/6 ai livelli 7/15/19, +1 con Efficient Preparation).
 * Le tattiche sono dati Foundry (data/tactics.ts); lo stato (known/prepared) sta in character.tactics.
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import { getActiveFeats } from './featSlotUsage';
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

function countFeat(character: Character, ids: string[], maxLevel?: number): number {
    return getActiveFeats(character).filter(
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
    if (level >= 7) size += 2;
    if (level >= 15) size += 2;
    if (level >= 19) size += 2;
    size += 2 * countFeat(character, TACTICAL_EXPANSION_IDS, level);
    return size;
}

/**
 * Tattiche preparabili: 3 (4/5/6 con Expert/Master/Legendary Tactician ai liv. 7/15/19),
 * +1 con Efficient Preparation.
 */
export function getMaxPreparedTactics(character: Character, level: number = character.level): number {
    let max = 3;
    if (level >= 7) max += 1;
    if (level >= 15) max += 1;
    if (level >= 19) max += 1;
    if (countFeat(character, EFFICIENT_PREPARATION_IDS, level) > 0) max += 1;
    return max;
}

/**
 * Tattiche preparate (character.tactics.prepared, la stessa lista usata da scheda e WeaponsPanel)
 */
export function getPreparedTactics(character: Character): CommanderTactic[] {
    return getTacticsByIds(character.tactics?.prepared || []);
}

/** Tattiche del folio (character.tactics.known) */
export function getKnownTactics(character: Character): CommanderTactic[] {
    return getTacticsByIds(character.tactics?.known || []);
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
    const known = character.tactics?.known || [];
    const limitedIds = tacticIds.filter(id => known.includes(id)).slice(0, getMaxPreparedTactics(character));
    return {
        ...character,
        tactics: {
            ...character.tactics,
            known,
            prepared: limitedIds,
        },
    };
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
