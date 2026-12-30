/**
 * Ranks of the Thaumaturge's Tome. Apart from thaumaturgeImplement.ts: the feat choices import that module, and fixedRankLores
 * reaches the feat choices (importing it there closes an import cycle, importCycles.test.ts).
 */
import type { Character } from '../types';
import { viewForClass } from './classFeatureOf';
import { hasFixedRankLore } from './fixedRankLores';
import { savedSkillName } from './loreNames';
import { hasImplement, hasImplementAdeptBenefit, hasParagonBenefit } from './thaumaturgeImplement';

/** The saved picks by the name of their row; a Lore can be saved with the name its row had before («Lore: Warfare Lore») */
export const getTomeSkillPicks = (character: Character): string[] => (character.thaumaturgeImplements?.tomeSkills || []).map(savedSkillName);

/**
 * Tome: temporary skill proficiencies chosen at the daily preparations (Initiate Benefit + Adept + Paragon).
 * First skill: trained, expert at 3rd level, master with the adept benefit, legendary with the paragon benefit.
 * Second skill: trained, expert at 5th level, master with the adept benefit from 9th level, legendary with the paragon.
 * The ranks are upgrades: a skill already higher keeps its rank. A Lore whose rank a feat of the character fixes (Gossip Lore,
 * fixedRankLores) gets none: a saved pick of it stays saved.
 */
export function getTomeSkillRanks(character: Character): Array<{ skill: string; proficiency: 'trained' | 'expert' | 'master' | 'legendary' }> {
    // The implements of the Thaumaturge class, first or (Dual Class) second
    const thaumaturge = viewForClass(character, 'Thaumaturge');
    if (!hasImplement(thaumaturge, 'tome')) return [];
    const level = character.level || 0;
    const adept = hasImplementAdeptBenefit(thaumaturge, 'tome');
    const paragon = hasParagonBenefit(thaumaturge, 'tome');
    const chosen = getTomeSkillPicks(character);
    const out: Array<{ skill: string; proficiency: 'trained' | 'expert' | 'master' | 'legendary' }> = [];
    if (chosen[0]) out.push({ skill: chosen[0], proficiency: paragon ? 'legendary' : adept ? 'master' : level >= 3 ? 'expert' : 'trained' });
    if (chosen[1] && chosen[1].toLowerCase() !== chosen[0]?.toLowerCase()) {
        out.push({ skill: chosen[1], proficiency: paragon ? 'legendary' : adept && level >= 9 ? 'master' : level >= 5 ? 'expert' : 'trained' });
    }
    return out.filter(r => !hasFixedRankLore(character, r.skill));
}
