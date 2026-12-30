/**
 * Spell Heightening Utility Functions
 * Handles calculation of heightened spell effects for spontaneous casters (Bard, Sorcerer, etc.)
 */

import { LoadedSpell, SpellHeightening } from '@/data/pf2e-loader';
import { Character } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveRepertoire, polymathPreparation } from './esotericPolymath';
import { isArcaneEvolutionSignature, isArcaneLoan } from './sorcererEvolutions';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getSpellById, spellDamagePartial } from '../data/pf2e-loader';
import { resolveItemRankInDice } from './itemRankDice';
import { isFacelessTricksterSpell } from './facelessTrickster';
import { isSacredSignature } from './sacredSpells';
import { isReanimatorSignature } from './reanimatorFeats';
import { getEffectiveFeats } from './featSlotUsage';
import { hasUltimatePolymath } from './ultimatePolymath';
import { getBardMuseSpell } from '../data/classGrantedSpells';
import { getSpellByStoredId } from './spellSlug';
import { getAutoHeightenRank, getMaxSlotRank, learnedSpellRank } from './spellRanks';
import { sorcererGiftRanks } from './sorcererCrossblood';
import { getSummonRuleForSpell } from './summonSpellTable'; // non da summonRules: questo modulo e' nell'avvio

/**
 * Spells whose heightening is only in the text, not in system.heightening
 * (Force Barrage: +1 shard per action every 2 ranks, see spellVariants.ts).
 */
const HEIGHTEN_WITHOUT_DATA: Record<string, SpellHeightening> = {
    'Force Barrage': { type: 'interval', interval: 2 },
};

/**
 * Le evocazioni di creature non hanno `system.heightening`: il testo dice «Heightened As listed in the summon trait»
 * (Player Core p. 360, il livello massimo della creatura cresce col rango). Potenziabili a ogni rango superiore.
 */
const SUMMON_HEIGHTENING: SpellHeightening = { type: 'interval', interval: 1 };

export function getEffectiveHeightening(spell: LoadedSpell): SpellHeightening | undefined {
    return spell.heightening ?? HEIGHTEN_WITHOUT_DATA[spell.name]
        ?? (getSummonRuleForSpell(spell) ? SUMMON_HEIGHTENING : undefined);
}

/**
 * Ranghi con gli slot d'evocazione di Master Summoner (e Legendary Summoner, 10°): vi si lanciano solo incantesimi
 * summon / incarnate, anche quando di quel rango non resta nessuno slot normale.
 */
export function getSummoningSlotRanks(character: Character): number[] {
    return (character.spellcasting?.restrictedSlots ?? [])
        .filter(s => s.source === 'master-summoner' && s.max > 0)
        .map(s => s.rank);
}

export { getAutoHeightenRank, getMaxSlotRank };

/** Incantesimo che si può lanciare dagli slot d'evocazione di Master Summoner. */
const fitsSummoningSlot = (spell: LoadedSpell): boolean => spell.traits.some(t => t === 'summon' || t === 'incarnate');

/** Rango più alto a cui il repertorio può avere QUESTO incantesimo: slot normali, o d'evocazione per summon / incarnate. */
export function getMaxCastRank(character: Character, spell: LoadedSpell): number {
    const summoning = fitsSummoningSlot(spell) ? getSummoningSlotRanks(character).filter(rank => rank < 10) : [];
    return Math.max(getMaxSlotRank(character), ...summoning);
}

/** A restricted summoning slot can replace the last ordinary slot even below the highest rank. */
export function hasRepertoireSlot(character: Character, spell: LoadedSpell, rank: number): boolean {
    return (character.spellcasting?.spellSlots[rank]?.max ?? 0) > 0
        || (rank < 10 && fitsSummoningSlot(spell) && getSummoningSlotRanks(character).includes(rank));
}

/** Player Core p. 297: a higher slot raises the rank even without an additional effect. */
function isSlotSpell(spell: LoadedSpell): boolean {
    return spell.rank > 0 && !spell.isRitual && !spell.traits?.includes('focus') && !spell.traits?.includes('cantrip');
}

/**
 * Get the available heightened levels for a spell based on character level
 * Returns an array of levels at which the spell can be heightened
 */
export function getAvailableHeightenedLevels(
    spell: LoadedSpell,
    characterLevel: number,
    knownHeightenedLevels: number[],
    maxSlotRank?: number
): number[] {
    const baseRank = spell.rank;
    // A spell can only be heightened to a rank the caster actually has slots for
    const cap = maxSlotRank !== undefined ? Math.min(characterLevel, maxSlotRank) : characterLevel;
    const availableLevels: number[] = [];

    // Cantrips can be heightened starting from level 3 (typically)
    if (baseRank === 0) {
        const heightening = getEffectiveHeightening(spell);
        // Cantrips heighten at specific levels based on their heightening data
        if (heightening?.type === 'fixed') {
            Object.keys(heightening.levels || {}).forEach(level => {
                const levelNum = parseInt(level);
                if (levelNum <= characterLevel && !knownHeightenedLevels.includes(levelNum)) {
                    availableLevels.push(levelNum);
                }
            });
        } else if (heightening?.type === 'interval' && heightening.interval && heightening.interval > 0) {
            // For interval-based heightening (like fireball)
            let level = heightening.interval;
            while (level <= characterLevel) {
                if (!knownHeightenedLevels.includes(level)) {
                    availableLevels.push(level);
                }
                level += heightening.interval!;
            }
        }
    } else {
        // Fixed thresholds change the effect, not which slot ranks can be learned.
        const slot = isSlotSpell(spell);
        const heightening = slot ? undefined : getEffectiveHeightening(spell);
        for (let level = baseRank + 1; level <= cap; level++) {
            if (knownHeightenedLevels.includes(level)) continue;
            if (slot || heightening?.type === 'interval' || heightening?.levels?.[level]) availableLevels.push(level);
        }
    }

    return availableLevels;
}

/**
 * Apply `intervals` heightening steps to a damage string made of one or more partials
 * joined with " + " (e.g. "1d12 electricity + 1d4 sonic"). `increments` is keyed by the
 * partial index ('0', '1', ...) and holds the per-step increase ("1d4", "4", "1d6+2").
 * Partials without an increment are left untouched.
 */
export function heightenDamageString(
    damage: string | null,
    increments: Record<string, string>,
    intervals: number
): string | null {
    if (!damage || intervals <= 0) return damage;
    const parse = (f: string) => {
        const m = f.trim().match(/^(\d+)d(\d+)(?:\s*\+\s*(\d+))?$|^(\d+)$/);
        if (!m) return null;
        if (m[4] !== undefined) return { count: 0, sides: 0, flat: parseInt(m[4], 10) };
        return { count: parseInt(m[1], 10), sides: parseInt(m[2], 10), flat: m[3] ? parseInt(m[3], 10) : 0 };
    };
    const partials = damage.split(/\s+\+\s+/);
    return partials.map((partial, i) => {
        const inc = increments[String(i)];
        if (!inc) return partial;
        const tokens = partial.trim().split(/\s+/);
        const formula = tokens[0];
        const type = tokens.slice(1).join(' ');
        const base = parse(formula);
        const add = parse(inc);
        if (!base || !add) return partial;
        const sides = base.sides || add.sides;
        const count = base.count + add.count * intervals;
        const flat = base.flat + add.flat * intervals;
        let out = count > 0 ? `${count}d${sides}` : '';
        if (flat > 0) out += out ? `+${flat}` : `${flat}`;
        // A bare "0" initial partial is "damage equal to the spellcasting modifier" (Foundry applyMod, Ancient Dust):
        // when it gains dice keep it as an explicit "+0" placeholder that applySpellcastingModifier turns into the
        // modifier ("1d6+0" -> "1d6+3"), so the heightened hit stays "dice + modifier" at every rank
        if (count > 0 && flat === 0 && base.count === 0 && base.flat === 0 && /^0$/.test(formula)) out += '+0';
        return `${out}${type ? ' ' + type : ''}`.trim();
    }).join(' + ');
}

/**
 * Get the heightened spell data for a specific level
 * Returns the modified damage, area, etc. for the heightened spell
 */
export function getHeightenedSpellData(
    spell: LoadedSpell,
    heightenedLevel: number
): {
    damage: string | null;
    area: string | null;
    description: string;
} {
    const baseRank = spell.rank;
    const levelsAbove = heightenedLevel - baseRank;

    // If not heightened, return base data
    if (levelsAbove <= 0) {
        return {
            damage: spell.damage,
            area: spell.area,
            description: spell.description,
        };
    }

    // Default to base values
    let heightenedDamage = spell.rankDamageFormula ? resolveItemRankInDice(spell.rankDamageFormula, heightenedLevel) : spell.damage;
    let heightenedArea = spell.area;
    const heightenedDescription = spell.description;

    if (spell.heightening) {
        if (spell.heightening.type === 'fixed') {
            // Fixed heightening: "at rank N the effect is X", valid until a higher listed rank replaces it
            // (levels apply cumulatively, per field: a level without damage keeps the previous level's damage)
            const levels = spell.heightening.levels ?? {};
            const applicable = Object.keys(levels)
                .map(Number)
                .filter(l => Number.isFinite(l) && l <= heightenedLevel)
                .sort((a, b) => a - b);
            for (const lvl of applicable) {
                const levelData = levels[String(lvl)];
                if (!levelData) continue;
                if (levelData.damage) {
                    const parts = Object.values(levelData.damage)
                        .filter(d => d && d.formula)
                        .map(d => spellDamagePartial(d));
                    if (parts.length > 0) heightenedDamage = parts.join(' + ');
                }
                if (levelData.area) {
                    heightenedArea = `${levelData.area.value}-foot ${levelData.area.type}`;
                }
            }
        } else if (spell.heightening.type === 'interval') {
            // Interval heightening: calculate based on intervals
            const interval = spell.heightening.interval || 2;
            const intervals = Math.floor(levelsAbove / interval);

            if (intervals > 0) {
                // Apply damage increase to every damage partial
                if (spell.heightening.damage && Object.keys(spell.heightening.damage).length > 0) {
                    heightenedDamage = heightenDamageString(heightenedDamage, spell.heightening.damage, intervals);
                }

                // Apply area increase
                if (spell.heightening.area) {
                    const baseArea = spell.area?.match(/(\d+)/)?.[1] || '0';
                    const newArea = parseInt(baseArea) + (spell.heightening.area * intervals);
                    const areaType = spell.area?.match(/(\w+)$/)?.[1] || 'burst';
                    heightenedArea = `${newArea}-foot ${areaType}`;
                }
            }
        }
    }

    return {
        damage: heightenedDamage,
        area: heightenedArea,
        description: heightenedDescription,
    };
}

/**
 * Eligibility for a higher rank is independent of the data used to calculate its effects.
 */
export function canSpellBeHeightened(spell: LoadedSpell): boolean {
    return isSlotSpell(spell) || !!getEffectiveHeightening(spell);
}

/**
 * Check if a spell is a signature spell (can be heightened freely)
 * Includes Esoteric Polymath daily preparation if applicable
 */
export function isSignatureSpell(character: Character, spellId: string): boolean {
    if (character.spellcasting?.spellcastingType === 'prepared' && character.spellcasting.archetypeCasting) return false;
    // A saved choice for a forgotten spell cannot turn a loan into a signature spell.
    const prep = polymathPreparation(character, spellId);
    if (prep) return prep.signature;
    if (isArcaneLoan(character, spellId)) return false;

    // Check base signature spells
    const isBaseSignature = character.spellcasting?.signatureSpells?.includes(spellId) || false;
    if (isBaseSignature) return true;

    // Ultimate Polymath (Bard 20°): tutto il repertorio, senza riscrivere le scelte salvate (tornano se si scende di livello)
    if (hasUltimatePolymath(character)) {
        if (character.classId === getClassIdByName('Bard') && getBardMuseSpell(character) === spellId) return true;
        if (character.spellcasting?.knownSpells?.some(v => v === spellId || getSpellByStoredId(v)?.id === spellId)) return true;
    }

    // Faceless Trickster (Bard): Pest Form and Animal Form are signature in addition to the chosen ones
    if (isFacelessTricksterSpell(character, spellId)) return true;

    // Sacred Spells: i due scelti sono di firma oltre a quelli del limite
    if (isSacredSignature(character, spellId)) return true;

    // Reanimator Dedication: Summon Undead nel repertorio e' una firma in piu'
    if (isReanimatorSignature(character, spellId)) return true;

    // Arcane Evolution (Stregone): firma del giorno
    return isArcaneEvolutionSignature(character, spellId);
}

/** Learned ranks occupy places. A signature adds free casts down to the original minimum
 * only while at least one of its learned ranks is accessible. A book loan ignores old choices. */
interface RepertoireSpell {
    spell: LoadedSpell;
    placed?: number;
    learned: Set<number>;
    signature: boolean;
}

export function repertoireSpellRanks(character: Character, resolve: (id: string) => LoadedSpell | undefined = getSpellByStoredId, knownSpells?: LoadedSpell[]) {
    const sc = character.spellcasting;
    const entries = new Map<string, RepertoireSpell>();
    if (!sc || (sc.spellcastingType !== 'spontaneous' && !sc.archetypeCasting)) return entries;
    const prep = sc.spellcastingType === 'spontaneous' ? polymathPreparation(character) : undefined;
    const loan = prep?.isInRepertoire ? undefined : prep?.id;
    const gifts = sorcererGiftRanks(character);
    for (const spell of knownSpells ?? getEffectiveRepertoire(character, prep).map(resolve)) {
        if (!spell || spell.rank < 1) continue;
        const ranks = gifts.get(spell.id) ?? [];
        const placed = ranks.length && sc.grantedSpells?.includes(spell.id) ? ranks[0] : learnedSpellRank(sc, spell, loan);
        entries.set(spell.id, { spell, placed, learned: new Set([placed, ...ranks]), signature: false });
    }
    // A prepared dedication has one placed row per known spell, with no extra versions or signatures.
    if (sc.spellcastingType !== 'spontaneous') return entries;
    for (const h of sc.heightenedSpells ?? []) {
        if (h._esotericPolymath) continue;
        const spell = entries.get(h.spellId)?.spell ?? resolve(h.spellId);
        if (!spell || spell.id === loan || spell.rank < 1 || h.heightenedLevel <= spell.rank) continue;
        const entry = entries.get(spell.id) ?? { spell, learned: new Set<number>(), signature: false };
        entry.learned.add(h.heightenedLevel);
        entries.set(spell.id, entry);
    }
    const maxRank = getMaxSlotRank(character);
    for (const entry of entries.values()) {
        const { spell, learned } = entry;
        const minimum = Math.min(...learned);
        if (minimum > maxRank && minimum > getMaxCastRank(character, spell)) entries.delete(spell.id);
        else entry.signature = isSignatureSpell(character, spell.id)
            && (spell.id === prep?.id || canSpellBeHeightened(spell) || Math.max(...learned) > spell.rank);
    }
    return entries;
}

export function offersRepertoireRank(entry: RepertoireSpell, rank: number): boolean {
    return entry.learned.has(rank) || (entry.signature && rank >= entry.spell.rank);
}

/** Rows in addition to the placed spell, always calculated from the original. */
export function getSpontaneousHeightenedSpells(character: Character, known: LoadedSpell[] | Map<string, RepertoireSpell>, rank: number): LoadedSpell[] {
    if (character.spellcasting?.spellcastingType !== 'spontaneous') return [];
    const hasSlot = !!character.spellcasting.spellSlots[rank]?.max;
    if (!hasSlot && !getSummoningSlotRanks(character).includes(rank)) return [];
    const entries = Array.isArray(known) ? repertoireSpellRanks(character, getSpellByStoredId, known) : known;
    return [...entries.values()].filter(entry => entry.placed !== rank && (hasSlot || fitsSummoningSlot(entry.spell))
        && offersRepertoireRank(entry, rank))
        .map(({ spell }) => rank === spell.rank ? spell
            : { ...spell, ...getHeightenedSpellData(spell, rank), baseRank: spell.rank, rank, heightenedLevel: rank });
}

/**
 * Check if a character can cast a spell at a heightened level
 * Takes into account signature spells and known heightened versions
 */
export function canCastAtLevel(
    character: Character,
    spellId: string,
    targetLevel: number,
    spellBaseRank: number,
    _allSpells: LoadedSpell[]
): boolean {
    // Must have spell slots of the target level
    if (!character.spellcasting?.spellSlots[targetLevel]) {
        return false;
    }

    const slots = character.spellcasting.spellSlots[targetLevel];
    if (slots.used >= slots.max) {
        return false;
    }

    const spell = getSpellById(spellId);
    if (!spell) return false;

    // Cantrips can always be heightened (they don't use spell slots)
    if (spellBaseRank === 0) {
        return true;
    }

    // Check if signature spell (can be heightened freely)
    if (isSignatureSpell(character, spellId)) {
        return true;
    }

    // Check if the heightened version is in the repertoire
    const knownHeightened = character.spellcasting?.heightenedSpells || [];
    const hasHeightenedVersion = knownHeightened.some(
        h => !h._esotericPolymath && h.spellId === spellId && h.heightenedLevel === targetLevel
    );

    return hasHeightenedVersion;
}

/**
 * Get the effective cast level for a spell
 * This is the level at which the spell is actually being cast
 * For signature spells, this can be any level up to character level
 * For non-signature spells, must be in heightenedSpells
 */
export function getEffectiveCastLevel(
    character: Character,
    spellId: string,
    baseRank: number,
    _allSpells: LoadedSpell[]
): number {
    const spell = getSpellById(spellId);
    if (!spell || !canSpellBeHeightened(spell)) {
        return baseRank;
    }

    // If it's a signature spell, return the highest available slot level
    if (isSignatureSpell(character, spellId)) {
        const slotLevels = Object.keys(character.spellcasting?.spellSlots || {})
            .map(Number)
            .filter(level => level >= baseRank)
            .sort((a, b) => b - a); // Sort descending

        // Find highest level with available slots
        for (const level of slotLevels) {
            const slots = character.spellcasting!.spellSlots[level];
            if (slots.used < slots.max) {
                return level;
            }
        }
    }

    // Check known heightened versions
    const knownHeightened = character.spellcasting?.heightenedSpells || [];
    const heightenedEntry = knownHeightened.find(h => !h._esotericPolymath && h.spellId === spellId);

    if (heightenedEntry) {
        return heightenedEntry.heightenedLevel;
    }

    return baseRank;
}

/**
 * Get the number of available spell ranks for a character
 * This determines the base number of signature spells (1 per rank)
 * Based on PF2e rule: "For each spell rank you have access to, choose one spell of that rank"
 */
export function getAvailableSpellRanks(character: Character): number {
    if (!character.spellcasting?.spellSlots) return 0;

    // Count ranks that have spell slots available
    const ranks = new Set(Object.keys(character.spellcasting.spellSlots).map(Number)
        .filter(rank => (character.spellcasting!.spellSlots[rank]?.max ?? 0) > 0));
    // Master Summoner: il rango il cui unico slot è diventato due slot d'evocazione resta un rango che si può lanciare
    // (il 10° di Legendary Summoner no: non è un rango del repertorio)
    getSummoningSlotRanks(character).filter(rank => rank < 10).forEach(rank => ranks.add(rank));
    return ranks.size;
}

/**
 * La dedica che dà il blocco incantesimi principale (es. Ladro con Bard Dedication), se c'è: i suoi incantesimi distintivi
 * vengono dai benefici base / esperto / maestro, non dai ranghi.
 */
export function getSignatureDedicationEntry(character: Character) {
    const archetypeCasting = character.spellcasting?.archetypeCasting;
    return archetypeCasting ? getDedicationSpellcastingList(character).find(d => `${d.archetype} Archetype` === archetypeCasting) : undefined;
}

/**
 * Quanti incantesimi distintivi può avere il personaggio: base + extra, i numeri del badge del pannello Incantesimi.
 * Privilegio Signature Spells (3° livello, uguale per Bardo, Oracolo, Psichico, Stregone ed Evocatore):
 * «For each spell rank you have access to, choose one spell of that rank». Nessuna classe ne dà altri da sé.
 */
export function getSignatureSpellBreakdown(character: Character): { base: number; extra: number; total: number } {
    const entry = getSignatureDedicationEntry(character);
    if (entry) return { base: entry.signatureSpells, extra: 0, total: entry.signatureSpells };
    if ((character.level || 1) < 3) return { base: 0, extra: 0, total: 0 };
    const base = getAvailableSpellRanks(character);
    const extra = getExtraSignatureSpells(character);
    return { base, extra, total: base + extra };
}

export function getSignatureSpellLimit(character: Character): number {
    return getSignatureSpellBreakdown(character).total;
}

/**
 * Incantesimi distintivi oltre a 1 per rango: solo Signature Spell Expansion (talento di 10° dello Stregone e dello
 * Psichico), «two additional signature spells», di rango base 3 o meno.
 */
export function getExtraSignatureSpells(character: Character): number {
    const ids = !character.classId ? undefined
        : character.classId === getClassIdByName('Sorcerer') ? ['signature-spell-expansion', 'UjYHf7rlWTFJ0v0A']
            : character.classId === getClassIdByName('Psychic') ? ['signature-spell-expansion-psychic', 'C6BIHPqYiWM0wlvv']
                : undefined;
    // getEffectiveFeats: il `>= 10` non basta, la voce può stare in uno slot più alto (invariante del builder)
    if (!ids || (character.level || 1) < 10) return 0;
    return getEffectiveFeats(character).some(f => ids.includes(f.featId)) ? 2 : 0;
}

/**
 * A cantrip or focus spell cast at a rank an item states (Dawnlight: 3rd-rank Vitality Lash): the copy to show and roll,
 * which no longer heightens with the character level (`fixedRank`, read by getSpellDamageRank).
 */
export function getFixedRankSpell(base: LoadedSpell, rank: number): LoadedSpell {
    const isCantrip = base.rank === 0 || (base.traits || []).includes('cantrip');
    const data = getHeightenedSpellData(isCantrip ? { ...base, rank: 1 } : base, rank);
    return { ...base, ...data, baseRank: base.rank, rank, heightenedLevel: rank, fixedRank: rank };
}

/**
 * Get the automatically heightened data of a cantrip / focus spell.
 * Cantrips are stored with rank 0 by the loader, while their heightening data is
 * written for rank 1 as base, so they are normalised to base rank 1 here.
 */
export function getAutoHeightenedSpellData(
    spell: LoadedSpell,
    characterLevel: number
): { damage: string | null; area: string | null; description: string; rank: number } {
    const rank = spell.fixedRank ?? getAutoHeightenRank(characterLevel);
    const isCantrip = spell.rank === 0 || (spell.traits || []).includes('cantrip');
    const baseRank = isCantrip ? 1 : spell.rank;
    if (rank <= baseRank) {
        return { damage: spell.damage, area: spell.area, description: spell.description, rank: Math.max(rank, baseRank) };
    }
    const data = getHeightenedSpellData({ ...spell, rank: baseRank }, rank);
    return { ...data, rank };
}
