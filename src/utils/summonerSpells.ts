/**
 * Summoner spellcasting derived from the eidolon and the class feats (Impossible Magic, Summoner Core):
 * tradition of the eidolon, the skills it trains, link spells (focus), and the Master / Legendary Summoner slots.
 * Pure; classSpellExtras rebuilds the results from scratch on every recalculation.
 */

import type { Character, RestrictedSlot, InnateSpell } from '../types/character';
import { parseFeatChoices } from './featChoiceParsing';
import { getFeatById } from '../data/pf2e-loader';
import { skills as skillDefinitions } from '../data/skills';
import { canonicalSkillName } from './featSkillGrantWalk';
import { getEidolonType } from './summonerEidolon';
import { getDedicationEidolon, getDedicationEidolonSkills } from './summonerDedication';
import { getEidolonById } from '../data/pets';
import { hasEvolutionFeat } from './eidolonFeats';
import { getEffectiveFeats } from './featSlotUsage';
import { getSpellIdByName } from './magusSpellcasting';
import { getSpells } from '../data';
import { getClassIdByName } from '../data/classMetadata';
import { calculateSpellSlots } from '../data/spellSlotProgression';

export type SummonerTradition = 'arcane' | 'divine' | 'occult' | 'primal';

const DRAGON_TRADITION_SKILL: Record<SummonerTradition, string> = {
    arcane: 'Arcana', divine: 'Religion', occult: 'Occultism', primal: 'Nature',
};

/** Tradition of the eidolon type; the dragon uses the stored choice (arcane by default). Undefined without an eidolon type. */
export function getSummonerTradition(character: Character): SummonerTradition | undefined {
    const type = getEidolonType(character);
    if (!type) return undefined;
    const fixed = getEidolonById(type.id)?.tradition || type.tradition;
    if (fixed) return fixed as SummonerTradition;
    const dedication = getDedicationEidolon(character); // the dragon of a Summoner Dedication: the tradition picked on the feat
    return (dedication ? dedication.tradition : character.eidolonTradition) ?? 'arcane';
}

/** Skills the eidolon type trains the summoner in (the dragon adds the skill of its tradition) */
export function getEidolonTrainedSkills(character: Character): string[] {
    const type = getEidolonType(character);
    if (!type) return [];
    const template = getEidolonById(type.id);
    if (!template) return [];
    const skills = [...template.skills];
    if (type.id === 'dragon') skills.push(DRAGON_TRADITION_SKILL[character.eidolonTradition ?? 'arcane']);
    return skills;
}

/** The listed skills the eidolon card names for a pet of this type: the ones the summoner is trained in, by Dedication or class */
export function getEidolonCardSkills(character: Character, templateId: string): string[] {
    const own = getEidolonType(character)?.id === templateId;
    if (own) return getDedicationEidolon(character) ? getDedicationEidolonSkills(character) : getEidolonTrainedSkills(character);
    return getEidolonById(templateId)?.skills ?? [];
}

/** The tradition the eidolon card names: the type's own; the dragon's is the player's choice, known only for the character's own eidolon */
export function getEidolonCardTradition(character: Character, templateId: string): SummonerTradition | undefined {
    const fixed = getEidolonById(templateId)?.tradition;
    if (fixed) return fixed;
    if (getEidolonType(character)?.id !== templateId) return undefined;
    const dedication = getDedicationEidolon(character);
    // A Dedication without the pick trains no tradition skill: no default there (the class one is arcane, like the skills and the modal)
    return dedication ? dedication.tradition : getSummonerTradition(character);
}

/** Link spells (focus) granted by the class and by the feats at or below the level; names in English */
export function getSummonerLinkSpellNames(character: Character): string[] {
    const names = ['Evolution Surge', 'Boost Eidolon'];
    const has = (slug: string) => hasEvolutionFeat(character, slug);
    if (has('reinforce-eidolon')) names.push('Reinforce Eidolon');
    if (has('extend-boost')) names.push('Extend Boost');
    if (has('unfetter-eidolon')) names.push('Unfetter Eidolon');
    if (has('lifelink-surge')) names.push('Lifelink Surge');
    if (has("eidolon's-wrath")) names.push("Eidolon's Wrath"); // the feat slug keeps the apostrophe
    return names;
}

export function getSummonerLinkSpellIds(character: Character): string[] {
    return getSummonerLinkSpellNames(character).map(getSpellIdByName).filter((id): id is string => !!id);
}

/** Every link spell id the class can manage (removed first, so a feat change drops its spell) */
export function getAllSummonerLinkSpellIds(): string[] {
    return ['Evolution Surge', 'Boost Eidolon', 'Reinforce Eidolon', 'Extend Boost', 'Unfetter Eidolon', 'Lifelink Surge', "Eidolon's Wrath"]
        .map(getSpellIdByName).filter((id): id is string => !!id);
}

let summonSlugs: string[] | null = null;
/** Slugs of the spells with the summon or incarnate trait (the only ones Master Summoner slots can hold) */
export function getSummonIncarnateSlugs(): string[] {
    if (!summonSlugs) {
        summonSlugs = getSpells()
            .filter(s => !s.isRitual && s.traits.some(tr => tr === 'summon' || tr === 'incarnate'))
            .map(s => s.id);
    }
    return summonSlugs;
}

/**
 * Ranks of the Summoner slot table at this level: the ones a slot can be sacrificed from. From the table (not from the
 * sheet's slots), so the sacrificed rank stays listed and a Summoner as second class gets its own ranks.
 */
export function getMasterSummonerRanks(level: number): number[] {
    return Object.entries(calculateSpellSlots(getClassIdByName('Summoner')!, level))
        .filter(([rank, slot]) => Number(rank) >= 1 && slot.max > 0)
        .map(([rank]) => Number(rank));
}

/**
 * Master Summoner (6): one slot of the chosen rank becomes two summon / incarnate slots of the same rank.
 * Legendary Summoner (20): sacrificing a 9th-rank slot gives slots usable at 10th rank for those spells.
 * Returns the base slots minus the sacrificed one, and the restricted slots. Pure.
 */
export function applyMasterSummoner(
    character: Character,
    spellSlots: Record<number, { max: number; used: number }>,
    previous: RestrictedSlot[] | undefined
): { spellSlots: Record<number, { max: number; used: number }>; restricted: RestrictedSlot[] } {
    const level = character.level || 1;
    const rank = character.masterSummonerRank;
    const none = { spellSlots, restricted: [] as RestrictedSlot[] };
    if (level < 6 || !rank || !hasEvolutionFeat(character, 'master-summoner')) return none;
    const current = spellSlots[rank];
    if (!current || current.max < 1) return none;
    const legendary = rank === 9 && level >= 20 && hasEvolutionFeat(character, 'legendary-summoner');
    const slotRank = legendary ? 10 : rank;
    const prevUsed = previous?.find(p => p.source === 'master-summoner')?.used ?? 0;
    const newSlots = { ...spellSlots, [rank]: { max: current.max - 1, used: Math.min(current.used, current.max - 1) } };
    return {
        spellSlots: newSlots,
        restricted: [{ source: 'master-summoner', rank: slotRank, max: 2, used: Math.min(prevUsed, 2), allowed: getSummonIncarnateSlugs() }],
    };
}

// ============ Dual Studies ============

/** Dual Studies: the two skills picked (the summoner's, then the eidolon's), trained and expert from 7th level. Pure. */
export function getDualStudiesPicks(character: Character): { summoner?: string; eidolon?: string; rank: 'trained' | 'expert' } | undefined {
    const level = character.level || 1;
    for (const entry of getEffectiveFeats(character)) {
        const feat = getFeatById(entry.featId);
        if (!feat || feat.name.toLowerCase() !== 'dual studies') continue;
        // Picks follow the feat's own choices, in slot order: the summoner's skill first, then the eidolon's
        const [summoner, eidolon] = (entry.choices ?? []).slice(parseFeatChoices(feat).length)
            .map(raw => (raw?.trim() ? canonicalSkillName(raw.trim()) : undefined));
        return { summoner, eidolon, rank: level >= 7 ? 'expert' : 'trained' };
    }
    return undefined;
}

/** Dual Studies: the skill the eidolon (not the summoner) is trained in, expert at 7th level. Pure. */
export function getEidolonDualStudiesSkill(character: Character): { skill: string; ability: string; rank: 'trained' | 'expert' } | undefined {
    const picks = getDualStudiesPicks(character);
    const skill = picks?.eidolon;
    if (!picks || !skill) return undefined;
    const def = skillDefinitions.find(d => d.name.toLowerCase() === skill.toLowerCase());
    return { skill, ability: def?.ability ?? 'int', rank: picks.rank };
}

// ============ Link Focus ============

/** Link Focus: Refocus refills the whole focus pool */
export function hasLinkFocus(character: Character): boolean {
    return hasEvolutionFeat(character, 'link-focus');
}

// ============ Eidolon innate spells (Magical Understudy / Adept / Master, Share Eidolon Magic) ============

export interface EidolonSpellSlot {
    key: string;
    /** 0 = cantrip */
    rank: number;
    feat: 'magical-understudy' | 'magical-adept' | 'magical-master';
}

/** Innate spell slots the eidolon has through the summoner's feats (Adept covers ranks 1-2, Master ranks 3-7) */
export function getEidolonSpellSlots(character: Character): EidolonSpellSlot[] {
    const slots: EidolonSpellSlot[] = [];
    if (hasEvolutionFeat(character, 'magical-understudy')) slots.push({ key: 'c1', rank: 0, feat: 'magical-understudy' }, { key: 'c2', rank: 0, feat: 'magical-understudy' });
    if (hasEvolutionFeat(character, 'magical-adept')) slots.push({ key: 'a1', rank: 1, feat: 'magical-adept' }, { key: 'a2', rank: 2, feat: 'magical-adept' });
    if (hasEvolutionFeat(character, 'magical-master')) for (let r = 3; r <= 7; r++) slots.push({ key: `m${r}`, rank: r, feat: 'magical-master' });
    return slots;
}

/** Chosen innate spells of the eidolon whose slot exists (feats at the current level) */
export function getEidolonInnateSpells(character: Character): Array<{ key: string; rank: number; spellId: string }> {
    const eidolon = (character.pets ?? []).find(p => p.type === 'eidolon');
    const chosen = (eidolon?.data as { innateSpells?: Record<string, string> } | undefined)?.innateSpells ?? {};
    return getEidolonSpellSlots(character)
        .filter(slot => !!chosen[slot.key])
        .map(slot => ({ key: slot.key, rank: slot.rank, spellId: chosen[slot.key] }));
}

/** Share Eidolon Magic: the summoner casts the eidolon's innate spells, sharing the same daily uses. Pure. */
export function getShareEidolonMagicSpells(character: Character): Array<InnateSpell> {
    if (!hasEvolutionFeat(character, 'share-eidolon-magic')) return [];
    const tradition = getSummonerTradition(character);
    return getEidolonInnateSpells(character).map(s => ({
        spellId: s.spellId,
        uses: s.rank === 0 ? 0 : 1,
        maxUses: s.rank === 0 ? 0 : 1,
        source: 'Share Eidolon Magic',
        sourceType: 'feat' as const,
        ...(tradition ? { tradition } : {}),
        keyAbility: 'cha' as const,
    }));
}
