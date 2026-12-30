/**
 * Eldritch Shot (Eldritch Archer Dedication) bound to the bow / crossbow Strike (pure functions).
 *
 * Rules (Player Core 2, Eldritch Shot, 3 actions): wielding a bow or a loaded crossbow, you Cast a Spell that takes 1 or
 * 2 actions and requires a spell attack roll. Its effects are not applied at once: they ride the ammunition of a Strike
 * with that bow, and the Strike's attack roll decides both. It counts as two attacks for the multiple attack penalty
 * (applied after it) and the Strike and spell damage are combined for resistances and weaknesses.
 *
 * Unlike the Magus Spellstrike there is no charge to recharge: the whole activity is spent each time, so the spell's slot
 * is expended when the damage roll uses the spell dice (cantrips use none). The spell comes from any spellcasting entry
 * of the sheet (class entry or caster archetype entries, the Eldritch Archer repertoire included).
 */

import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getSpellById, getSpells } from '../data/pf2e-loader';
import { bookCantrips } from './spellListData';
import { getEffectiveFeats } from './featSlotUsage';
import type { OptionalRollModifier } from './situationalEffects';
import { describeSpellSave, expendPreparedSpell, imbuedSpellDamage, isSpellstrikeCastTime, withSpellRolls } from './magusSpellstrikeStrike';
import { getAutoHeightenRank, learnedSpellRank } from './spellRanks';
import { archetypeRepertoire } from './esotericPolymath';
import { offersRepertoireRank, repertoireSpellRanks } from './spellHeightening';
import { getSpellcastingStats } from './spellStats';
import { damageTypeIt } from '../data/damageTypes';

export const ELDRITCH_SHOT_MODIFIER_PREFIX = 'eldritch-archer:eldritch-shot-spell:';

const ELDRITCH_ARCHER_DEDICATION_IDS = ['eldritch-archer-dedication', 'oyLkqhDGwGGj40ME']; // slug, Foundry _id

export interface EldritchShotWeapon {
    group?: string | null;
}

/** Identifier of the class spellcasting entry in `EldritchShotOption.source` (archetype entries use their archetype slug) */
export const ELDRITCH_SHOT_MAIN_SOURCE = 'main';

export interface EldritchShotOption {
    spellId: string;
    /** Rank the spell is cast at (cantrips: half the level rounded up) */
    rank: number;
    spell: LoadedSpell;
    /** `main` = the class entry, otherwise the archetype slug of the caster dedication entry */
    source: string;
    /** Name of the entry the spell is cast from */
    sourceLabel: string;
    key: string;
    /** Spell DC of that entry (for the rare attack spell that also asks for a save) */
    dc: number;
}

export interface EldritchShotSelection extends ReturnType<typeof imbuedSpellDamage> {
    option: EldritchShotOption;
    save: string | null;
}

export const eldritchShotOptionKey = (source: string, spellId: string, rank: number): string => `${source}|${spellId}@${rank}`;

/** The Eldritch Archer Dedication (which grants the Eldritch Shot activity) is taken at the current level. */
export function hasEldritchShot(character: Character): boolean {
    const lvl = character.level || 1;
    return getEffectiveFeats(character).some(f => ELDRITCH_ARCHER_DEDICATION_IDS.includes(f.featId) && f.level <= lvl);
}

/** Eldritch Shot needs a bow or a (loaded) crossbow. */
export function isEldritchShotWeapon(weapon: EldritchShotWeapon): boolean {
    const group = String(weapon.group || '').toLowerCase();
    return group === 'bow' || group === 'crossbow';
}

/** A spell attack roll, cast in 1 or 2 actions (no rituals). */
export function isEldritchShotEligible(spell: LoadedSpell): boolean {
    if (spell.isRitual) return false;
    return isSpellstrikeCastTime(spell.castTime) && spell.traits.includes('attack');
}

function resolveSpell(id: string | null | undefined): LoadedSpell | undefined {
    if (!id) return undefined;
    const wanted = id.toLowerCase();
    return getSpellById(id) ?? getSpellById(wanted)
        ?? getSpells().find(s => s.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === wanted);
}

function isCantrip(spell: LoadedSpell): boolean {
    return spell.rank === 0 || spell.traits.includes('cantrip');
}

const slotFree = (slots: { [rank: number]: { max: number; used: number } } | undefined, rank: number): boolean => {
    const s = slots?.[rank];
    return !!s && s.used < s.max;
};

/** Spells that can ride an Eldritch Shot, with the rank they would be cast at (deduplicated). Empty without the Dedication. */
export function getEldritchShotOptions(character: Character): EldritchShotOption[] {
    const sc = character.spellcasting;
    if (!sc || !hasEldritchShot(character)) return [];
    const out = new Map<string, EldritchShotOption>();
    const autoRank = getAutoHeightenRank(character.level);
    const add = (source: string, sourceLabel: string, dc: number, id: string | null | undefined, rank: number) => {
        const spell = resolveSpell(id);
        if (!spell || !isEldritchShotEligible(spell)) return;
        const key = eldritchShotOptionKey(source, spell.id, rank);
        if (!out.has(key)) out.set(key, { spellId: spell.id, rank, spell, source, sourceLabel, key, dc });
    };

    // Class entry (or the Eldritch Archer entry itself when the class does not cast)
    const mainLabel = sc.archetypeCasting || 'Spellcasting';
    // the effective rank (the one base statistic can be above the stored block: spellStats.ts), not the stored field
    const mainDC = getSpellcastingStats(character).spellDC;
    const daily = bookCantrips(character);
    const known = daily ? [...daily.prepared, ...daily.automatic] : (sc.knownSpells || []).map(id => getSpellById(id));
    for (const spell of known) if (spell && isCantrip(spell)) add(ELDRITCH_SHOT_MAIN_SOURCE, mainLabel, mainDC, spell.id, autoRank);
    const repertoire = repertoireSpellRanks(character);
    if (repertoire.size) {
        const free = Object.keys(sc.spellSlots).map(Number).filter(rank => slotFree(sc.spellSlots, rank));
        for (const entry of repertoire.values()) {
            if (!isEldritchShotEligible(entry.spell)) continue;
            for (const rank of free) {
                if (offersRepertoireRank(entry, rank)) add(ELDRITCH_SHOT_MAIN_SOURCE, mainLabel, mainDC, entry.spell.id, rank);
            }
        }
    }
    if (sc.spellcastingType === 'prepared') {
        // Keep explicit preparations from older saves unless the dedication already places that spell.
        const addPrepared = (id: string, rank: number) => {
            if (!repertoire.has(resolveSpell(id)?.id ?? id)) add(ELDRITCH_SHOT_MAIN_SOURCE, mainLabel, mainDC, id, rank);
        };
        for (const [rank, slots] of Object.entries(sc.preparedSlots || {})) {
            if (rank === '0') continue;
            for (const slot of slots) if (slot?.spellId && !slot.expended) addPrepared(slot.spellId, Number(rank));
        }
        for (const p of sc.preparedSpells || []) {
            if (p.uses > 0 && p.slotLevel > 0) addPrepared(p.spellId, p.slotLevel);
        }
    }

    // Caster archetype entries (dedications of a class that already casts)
    const entries = [sc.archetypeEntry, ...(sc.archetypeEntries ?? [])].filter((e): e is ArchetypeSpellcastingEntry => !!e && !e.readOnly);
    for (const e of entries) {
        const dc = getSpellcastingStats(character, { kind: 'archetype', entry: e }).spellDC;
        const { ids, prep } = archetypeRepertoire(character, e);
        const dailyBook = bookCantrips(character, e);
        for (const spell of dailyBook?.prepared ?? []) add(e.archetypeSlug, e.archetype, dc, spell.id, autoRank);
        for (const id of ids) {
            const spell = getSpellById(id);
            if (!spell) continue;
            if (isCantrip(spell)) {
                if (!dailyBook) add(e.archetypeSlug, e.archetype, dc, id, autoRank);
                continue;
            }
            if (prep?.id === id) {
                for (const rank of Object.keys(e.spellSlots).map(Number)) {
                    if ((rank === spell.rank || (prep.signature && rank > spell.rank)) && slotFree(e.spellSlots, rank)) {
                        add(e.archetypeSlug, e.archetype, dc, id, rank);
                    }
                }
                continue;
            }
            const placed = learnedSpellRank(e, spell);
            if (slotFree(e.spellSlots, placed)) add(e.archetypeSlug, e.archetype, dc, id, placed);
        }
    }
    return [...out.values()].sort((a, b) => a.rank - b.rank || a.spell.name.localeCompare(b.spell.name) || a.source.localeCompare(b.source));
}

/** The spell chosen on the sheet, if it is still available. */
export function getSelectedEldritchShot(character: Character): EldritchShotSelection | undefined {
    const sel = character.eldritchShot?.selectedSpell;
    if (!sel) return undefined;
    const option = getEldritchShotOptions(character).find(o => o.key === eldritchShotOptionKey(sel.source, sel.spellId, sel.rank));
    if (!option) return undefined;
    return {
        option,
        ...imbuedSpellDamage(option, character.level || 1),
        save: option.spell.save,
    };
}

export function setSelectedEldritchShot(character: Character, key: string | null): Character {
    const prev = character.eldritchShot ?? {};
    if (!key) return { ...character, eldritchShot: { ...prev, selectedSpell: undefined } };
    const sep = key.indexOf('|');
    const at = key.lastIndexOf('@');
    return { ...character, eldritchShot: { ...prev, selectedSpell: { source: key.slice(0, sep), spellId: key.slice(sep + 1, at), rank: Number(key.slice(at + 1)) } } };
}

/** Expend one slot of the entry the spell was cast from (cantrips use none). */
function expendEntrySlot(character: Character, option: EldritchShotOption): Character {
    const sc = character.spellcasting;
    if (!sc || isCantrip(option.spell)) return character;
    const { rank } = option;
    const bump = (slots: { [rank: number]: { max: number; used: number } }) =>
        slots[rank] ? { ...slots, [rank]: { ...slots[rank], used: Math.min(slots[rank].max, slots[rank].used + 1) } } : slots;
    if (option.source === ELDRITCH_SHOT_MAIN_SOURCE) {
        if (sc.spellcastingType === 'spontaneous' || (sc.archetypeCasting && repertoireSpellRanks(character).has(option.spellId))) {
            return { ...character, spellcasting: { ...sc, spellSlots: bump(sc.spellSlots) } };
        }
        return expendPreparedSpell(character, option.spell, rank);
    }
    const patch = (e: ArchetypeSpellcastingEntry): ArchetypeSpellcastingEntry => (e.archetypeSlug === option.source ? { ...e, spellSlots: bump(e.spellSlots) } : e);
    return {
        ...character,
        spellcasting: {
            ...sc,
            archetypeEntry: sc.archetypeEntry ? patch(sc.archetypeEntry) : sc.archetypeEntry,
            archetypeEntries: sc.archetypeEntries?.map(patch),
        },
    };
}

/** The Eldritch Shot is used: the slot of the chosen spell is expended (nothing for a cantrip or without a selection). */
export function spendEldritchShot(character: Character): Character {
    const sel = getSelectedEldritchShot(character);
    return sel ? expendEntrySlot(character, sel.option) : character;
}

/**
 * The optional damage modifier of the selected Eldritch Shot for a weapon Strike: the spell's dice with its damage type.
 * Empty without the Dedication, without a selection, for weapons outside the bow / crossbow groups or when the spell
 * deals no damage.
 */
export function getEldritchShotStrikeModifiers(character: Character, weapon: EldritchShotWeapon): OptionalRollModifier[] {
    if (!hasEldritchShot(character) || !isEldritchShotWeapon(weapon)) return [];
    const sel = getSelectedEldritchShot(character);
    if (!sel || (!sel.parts.length && !sel.separate.length)) return [];
    const { spell, rank, dc } = sel.option;
    const typeSlugs = [...new Set([...sel.parts, ...sel.separate].map(p => p.damageType))];
    const types = typeSlugs.join(' + ');
    const typesIt = typeSlugs.map(s => damageTypeIt(s) ?? s).join(' + ');
    const saveEn = sel.save ? `, ${describeSpellSave(sel.save, 'en')} DC ${dc}` : '';
    const saveIt = sel.save ? `, ${describeSpellSave(sel.save, 'it')} CD ${dc}` : '';
    return withSpellRolls({
        id: `${ELDRITCH_SHOT_MODIFIER_PREFIX}${sel.option.key}`,
        name: `Eldritch Shot: ${spell.name}`,
        nameIt: `Colpo Arcano: ${spell.nameIt || spell.name}`,
        spellDamage: sel.parts,
        spends: isCantrip(spell) ? undefined : 'eldritch-shot',
        bonus: 0,
        dice: sel.parts.map(p => p.formula).join('+'),
        bonusType: 'untyped',
        selectors: ['damage'],
        conditions: [],
        source: `Eldritch Shot: ${spell.name} (r${rank}, ${types}${saveEn})`,
        sourceIt: `Colpo Arcano: ${spell.nameIt || spell.name} (r${rank}, ${typesIt}${saveIt})`,
        // A save spell is rolled by the target whatever the attack roll: a critical Strike does not double it
        undoubled: !sel.usesAttackRoll,
    }, sel.separate);
}

/** True for the modifier ids produced above (scoped or not). */
export function isEldritchShotModifierId(id: string): boolean {
    return id.includes(ELDRITCH_SHOT_MODIFIER_PREFIX);
}
