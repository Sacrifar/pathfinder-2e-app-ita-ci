/**
 * Spellstrike applied to the weapon Strike (pure functions).
 *
 * Rules (Magus, Spellstrike): cast a spell of 1 or 2 actions that needs a spell attack roll or a saving throw and
 * imbue it into a melee Strike (a ranged one with the Starlit Span study). Spell attack roll: the Strike's result
 * decides both (so a critical hit doubles the spell damage too). Saving throw: the target saves normally whatever the
 * attack roll (the spell damage is NOT doubled by a critical Strike; a critical failure disrupts the spell). Strike
 * and spell damage are combined for resistances and weaknesses. After the Strike the Spellstrike is spent until it is
 * recharged (single action, or a conflux spell).
 *
 * The spell comes from the Magus or a separate dedication: cantrips, available dedication slots or prepared slots
 * (cast at the slot rank). When the Strike's damage roll uses the dice the charge is spent and the slot expended
 * (spendSpellstrike); a cantrip uses no slot. The Spellstrike counts as two attacks for the multiple attack penalty
 * (applied after it). Double Spellstrike (level 19, once per day): two spells, combined rank at most 10.
 */

import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import { getArchetypeEntryView, bookCantrips } from './spellListData';
import { damageTypeIt } from '../data/damageTypes';
import { getSpellByStoredId } from './spellSlug';
import { isReanimatorArchetypeSignature } from './reanimatorFeats';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import type { OptionalRollModifier } from './situationalEffects';
import { getAutoHeightenedSpellData, getAutoHeightenRank, getHeightenedSpellData } from './spellHeightening';
import { getSpellVariant, hasActionVariants } from './spellVariants';
import { getMagusStudyData } from './magusSpellcasting';
import { hasOverwhelmingSpellstrike, hasRapidRecharge, hasRechargingFlurry, hasRunningRecharge, hasSpellRetaliation } from './magusSimpleFeats';
import { getBuffBonus } from './conditionModifiers';
import type { ConditionPenaltyParts } from './conditionModifiers';
import { applySpellDamageRestrictions, getSpellDCConditionParts } from './spellRollModifiers';
import { getSpellcastingStats } from './spellStats';
import { snapshotPreparationOnFirstUse } from './preparedSlots';
import { getSpellPersistentRolls, persistentCriticalNote } from './spellFailurePersistent';

export const SPELLSTRIKE_MODIFIER_PREFIX = 'magus:spellstrike:';

export interface SpellstrikeOption {
    source?: string;
    spellId: string;
    /** Rank the spell is cast at (cantrips: half the level rounded up) */
    rank: number;
    spell: LoadedSpell;
    key: string;
}

export interface SpellstrikeDamagePart {
    /** Dice and flat of the part, e.g. "2d4" or "1d6+2" */
    formula: string;
    damageType: string;
}

export const spellstrikeOptionKey = (spellId: string, rank: number, source?: string): string =>
    `${source ? source + ':' : ''}${spellId}@${rank}`;

export function isMagus(character: Pick<Character, 'classId'>): boolean {
    const id = getClassIdByName('Magus');
    return !!id && character.classId === id;
}

/**
 * Can the Strike carry the spell: melee, or ranged with the Starlit Span hybrid study (any ranged weapon/unarmed),
 * or with Volatile Spark (ranged firearm only; `firearm` = the weapon is in the firearm group).
 */
export function canSpellstrikeWithWeapon(character: Character, ranged: boolean, firearm = false): boolean {
    if (!ranged) return true;
    const slug = getMagusStudyData(character)?.slug;
    return slug === 'starlit-span' || (slug === 'volatile-spark' && firearm);
}

/** Damage types Overwhelming Spellstrike pierces. */
const OVERWHELMING_TYPES = ['acid', 'cold', 'electricity', 'fire', 'sonic'];

/** Overwhelming Spellstrike: resistance to acid/cold/electricity/fire/sonic ignored by the spell = character level (0 without the feat). */
export function getOverwhelmingResistanceIgnored(character: Character, damageTypes: string[]): number {
    if (!hasOverwhelmingSpellstrike(character)) return 0;
    return damageTypes.some(t => OVERWHELMING_TYPES.includes(t.toLowerCase())) ? character.level || 1 : 0;
}

/** Feats that recharge the Spellstrike as part of their action (the table confirms the action; the button recharges). */
export function getSpellstrikeRechargeSources(character: Character): Array<{ id: string; name: string; nameIt: string }> {
    const out: Array<{ id: string; name: string; nameIt: string }> = [];
    if (hasRechargingFlurry(character)) out.push({ id: 'recharging-flurry', name: 'Recharging Flurry', nameIt: 'Raffica di Ricarica' });
    if (hasRunningRecharge(character)) out.push({ id: 'running-recharge', name: 'Running Recharge', nameIt: 'Riattivazione in Corsa' });
    if (hasSpellRetaliation(character)) out.push({ id: 'spell-retaliation', name: 'Spell Retaliation', nameIt: 'Ritorsione Magica' });
    if (hasRapidRecharge(character)) out.push({ id: 'rapid-recharge', name: 'Rapid Recharge', nameIt: 'Ricarica Rapida' });
    return out;
}

/** Spell cast time ("2", "1 or 2", "1 to 3", "2 or 3"): can it be cast with exactly 1 or 2 actions? */
export function isSpellstrikeCastTime(castTime: string | undefined): boolean {
    const m = String(castTime ?? '').trim().toLowerCase().match(/^(\d)(?:\s+(?:to|or)\s+(\d))?$/);
    if (!m) return false;
    return parseInt(m[1], 10) <= 2;
}

/** Spell attack roll or saving throw required; cast time 1 or 2 actions. */
export function isSpellstrikeEligible(spell: LoadedSpell): boolean {
    if (spell.isRitual) return false;
    if (!isSpellstrikeCastTime(spell.castTime)) return false;
    return spell.traits.includes('attack') || !!spell.save;
}

/**
 * Spell DC of the Magus's entry (10 + key ability + proficiency + spell-dc buffs), WITHOUT the character's conditions.
 * Also used for the Eidolon's DC (PetsPanel): a separate creature, the Summoner's Frightened / Stupefied do not lower it.
 */
export function getMagusSpellDC(character: Character, condition?: ConditionPenaltyParts): number | undefined {
    if (!character.spellcasting) return undefined;
    // the effective rank (the one base spell statistic can be above the stored block: spellStats.ts), not the stored field
    return getSpellcastingStats(character).baseSpellDC + getBuffBonus(character.buffs, 'spell-dc', undefined, condition);
}

/**
 * DC of the spell imbued in a Spellstrike: the entry's spell DC with the caster's own conditions (Frightened, Stupefied...);
 * a condition's status penalty and a status penalty from a `spell-dc` buff never add up (the worst applies).
 */
export function getMagusSpellstrikeDC(character: Character): number | undefined {
    const sc = character.spellcasting;
    return sc ? getMagusSpellDC(character, getSpellDCConditionParts(character, sc.keyAbility)) : undefined;
}

/** Spells that can be channelled into a Spellstrike, with the rank they would be cast at (deduplicated). */
export function getSpellstrikeOptions(character: Character, second = false): SpellstrikeOption[] {
    // Reserve the first cast on a copy. The menu and saved choices use the same
    // slot pools and individual preparations as the actual expenditure.
    if (second) {
        const first = getSelectedSpellstrike(character);
        if (first) character = expendSpellSlot(character, first);
    }
    const sc = character.spellcasting;
    if (!sc) return [];
    const out = new Map<string, SpellstrikeOption>();
    const add = (id: string | null | undefined, rank: number, source?: string) => {
        if (!id) return;
        const spell = getSpellByStoredId(id);
        if (!spell || !isSpellstrikeEligible(spell)) return;
        const key = spellstrikeOptionKey(spell.id, rank, source);
        if (!out.has(key)) out.set(key, { spellId: spell.id, rank, spell, key, source });
    };
    const autoRank = getAutoHeightenRank(character.level);
    const daily = bookCantrips(character);
    for (const id of daily ? [...daily.prepared, ...daily.automatic].map(s => s.id) : sc.knownSpells || []) {
        const spell = getSpellByStoredId(id);
        if (spell && (spell.rank === 0 || spell.traits.includes('cantrip'))) add(id, autoRank);
    }
    for (const [rank, slots] of Object.entries(sc.preparedSlots || {})) {
        if (rank === '0') continue;
        for (const slot of slots) if (slot?.spellId && !slot.expended) add(slot.spellId, Number(rank));
    }
    for (const p of sc.preparedSpells || []) {
        if (p.uses > 0 && p.slotLevel > 0) add(p.spellId, p.slotLevel);
    }
    for (const entry of [sc.archetypeEntry, ...(sc.archetypeEntries ?? [])]) {
        if (!entry || entry.readOnly) continue;
        const view = getArchetypeEntryView(entry, getSpellByStoredId,
            id => isReanimatorArchetypeSignature(character, entry, id), character);
        for (const spell of view.cantrips) add(spell.id, autoRank, entry.archetypeSlug);
        for (const rank of view.ranks) {
            const slot = entry.spellSlots[rank];
            if (slot.used >= slot.max) continue;
            for (const spell of view.spellsAtRank(rank)) add(spell.id, rank, entry.archetypeSlug);
        }
    }
    return [...out.values()].sort((a, b) => a.rank - b.rank || a.spell.name.localeCompare(b.spell.name));
}

/** Damage string of the spell at a cast rank (cantrips: auto-heightened for the level). */
export function getSpellstrikeSpellDamage(spell: LoadedSpell, castRank: number, characterLevel: number): string | null {
    const isCantrip = spell.rank === 0 || spell.traits.includes('cantrip');
    if (isCantrip) return getAutoHeightenedSpellData(spell, characterLevel).damage;
    if (hasActionVariants(spell)) return getSpellVariant(spell, 2, castRank).damage;
    return getHeightenedSpellData(spell, Math.max(castRank, spell.rank)).damage;
}

/**
 * Split "2d4 cold + 1d6 fire" into typed parts. Persistent / splash / healing partials are left out of the Strike damage dice.
 */
export function parseSpellstrikeDamage(damage: string | null, aside?: (part: SpellstrikeDamagePart, splash: boolean) => void): SpellstrikeDamagePart[] {
    const parts: SpellstrikeDamagePart[] = [];
    for (const partial of damage?.split(/\s+\+\s+/) ?? []) {
        const m = partial.trim().match(/^(\d+d\d+(?:\s*[+-]\s*\d+)?|\d+)\s*(.*)$/);
        if (!m) continue;
        const type = m[2].trim().toLowerCase();
        if (type.includes('healing')) continue;
        const part = { formula: m[1].replace(/\s+/g, ''), damageType: type.replace(/\b(?:splash|persistent)\b/g, '').trim() || 'untyped' };
        if (/\b(?:persistent|splash)\b/.test(type)) aside?.(part, type.includes('splash'));
        else parts.push(part);
    }
    return parts;
}

type SeparateRoll = NonNullable<OptionalRollModifier['persistentRoll']>;

/** Both imbued Strikes use the same cast rank, including riders gated by the spell's outcome. */
export function imbuedSpellDamage({ spell, rank }: Pick<SpellstrikeOption, 'spell' | 'rank'>, character: Character) {
    const separate: SeparateRoll[] = [];
    const usesAttackRoll = spell.traits.includes('attack');
    const criticalNote = persistentCriticalNote(spell.name);
    const multiplies = usesAttackRoll && !criticalNote;
    const damage = applySpellDamageRestrictions(character, getSpellstrikeSpellDamage(spell, rank, character.level || 1));
    const parts = parseSpellstrikeDamage(damage, ({ formula, damageType }, splash) => {
        separate.push({ base: formula, damageType, splash, multiplies: multiplies && !splash, criticalOnly: false, nonCriticalOnly: false,
            trigger: 'always', requirement: criticalNote });
    });
    for (const roll of getSpellPersistentRolls(spell, rank, character)) {
        parseSpellstrikeDamage(roll.damage, ({ formula, damageType }) => {
            const requirement = criticalNote && roll.note ? {
                en: roll.note.en + '. ' + criticalNote.en,
                it: roll.note.it + '. ' + criticalNote.it,
            } : roll.note ?? criticalNote;
            separate.push({ base: formula, damageType, multiplies: multiplies && roll.on === 'hit', criticalOnly: roll.on === 'criticalHit',
                nonCriticalOnly: false, trigger: roll.on, requirement });
        });
    }
    return { parts, separate, usesAttackRoll };
}

/** Only the tick spends the cast. The separate buttons stay available in the open window afterwards. */
export function withSpellRolls(tick: OptionalRollModifier, rolls: SeparateRoll[]): OptionalRollModifier[] {
    return [tick, ...rolls.map((persistentRoll, i): OptionalRollModifier => ({
        id: tick.id + ':roll:' + i, name: tick.name, nameIt: tick.nameIt, source: tick.name, sourceIt: tick.nameIt,
        bonus: 0, bonusType: 'untyped', conditions: [], selectors: ['damage'], persistentRoll,
    }))];
}

export interface SpellstrikeSelection {
    option: SpellstrikeOption;
    parts: SpellstrikeDamagePart[];
    separate: SeparateRoll[];
    /** Attack-roll spell: the damage follows the Strike's critical (doubled) */
    usesAttackRoll: boolean;
    save: string | null;
    dc: number | undefined;
}

export function isSpellstrikeCharged(character: Character): boolean {
    return character.magusSpellstrike?.isCharged !== false;
}

type SpellstrikeSlotKey = 'selectedSpell' | 'selectedSpell2';

/** The spell chosen on the sheet, if it is still available (prepared, not expended). `second` = the Double Spellstrike one. */
export function getSelectedSpellstrike(character: Character, second = false): SpellstrikeSelection | undefined {
    const sel = character.magusSpellstrike?.[second ? 'selectedSpell2' : 'selectedSpell'];
    if (!sel) return undefined;
    const option = getSpellstrikeOptions(character, second).find(o => o.key === spellstrikeOptionKey(sel.spellId, sel.rank));
    if (!option) return undefined;
    const sc = character.spellcasting;
    const entry = option.source && [sc?.archetypeEntry, ...(sc?.archetypeEntries ?? [])].find(e => e?.archetypeSlug === option.source);
    return {
        option,
        ...imbuedSpellDamage(option, character),
        save: option.spell.save,
        dc: entry ? getSpellcastingStats(character, { kind: 'archetype', entry }).spellDC : getMagusSpellstrikeDC(character),
    };
}

/** Double Spellstrike class feature (level 19): once per day. */
export function hasDoubleSpellstrike(character: Character): boolean {
    return isMagus(character) && (character.level || 1) >= 19;
}

export function isDoubleSpellstrikeArmed(character: Character): boolean {
    return hasDoubleSpellstrike(character) && !!character.magusSpellstrike?.doubleActive && !character.magusSpellstrike?.doubleUsed;
}

/** Combined rank of the two spells of a Double Spellstrike is at most 10 */
export const DOUBLE_SPELLSTRIKE_MAX_RANK = 10;

/** The spells of the next Spellstrike: one, or two when Double Spellstrike is armed and the combined rank is legal. */
export function getSpellstrikeSelections(character: Character): SpellstrikeSelection[] {
    const first = getSelectedSpellstrike(character);
    if (!first) return [];
    if (!isDoubleSpellstrikeArmed(character)) return [first];
    const second = getSelectedSpellstrike(character, true);
    if (!second || first.option.rank + second.option.rank > DOUBLE_SPELLSTRIKE_MAX_RANK) return [first];
    return [first, second];
}

export function setSelectedSpellstrike(character: Character, key: string | null, second = false): Character {
    const prev = character.magusSpellstrike ?? { isCharged: true };
    const field: SpellstrikeSlotKey = second ? 'selectedSpell2' : 'selectedSpell';
    if (!key) return { ...character, magusSpellstrike: { ...prev, [field]: undefined } };
    const at = key.lastIndexOf('@');
    // The part before @ includes the dedication slug for separate entries. Old selections have no prefix.
    return { ...character, magusSpellstrike: { ...prev, [field]: { spellId: key.slice(0, at), rank: Number(key.slice(at + 1)) } } };
}

/** Arm / disarm the Double Spellstrike for the next Spellstrike. */
export function setDoubleSpellstrikeArmed(character: Character, armed: boolean): Character {
    const prev = character.magusSpellstrike ?? { isCharged: true };
    return { ...character, magusSpellstrike: { ...prev, doubleActive: armed } };
}

/** Long rest: Spellstrike recharged, Double Spellstrike available again (once per day). No-op without Spellstrike state. */
export function resetSpellstrikeOnRest(character: Character): Character {
    const prev = character.magusSpellstrike;
    if (!prev) return character;
    return { ...character, magusSpellstrike: { ...prev, isCharged: true, doubleUsed: false, doubleActive: false } };
}

/** "Used today" mark of the Double Spellstrike (also reset by the long rest). */
export function setDoubleSpellstrikeUsed(character: Character, used: boolean): Character {
    const prev = character.magusSpellstrike ?? { isCharged: true };
    return { ...character, magusSpellstrike: { ...prev, doubleUsed: used } };
}

/** Expend one prepared slot (or prepared-spell use) of the chosen spell; cantrips use none. */
function expendSpellSlot(character: Character, sel: SpellstrikeSelection): Character {
    const { source, spell, rank } = sel.option;
    const sc = character.spellcasting;
    if (!source || !sc) return expendPreparedSpell(character, spell, rank);
    if (!spell.rank || spell.traits.includes('cantrip')) return character;
    const spend = (entry: ArchetypeSpellcastingEntry) => {
        const slot = entry.spellSlots[rank];
        if (entry.archetypeSlug !== source || !slot || slot.used >= slot.max) return entry;
        return { ...entry, spellSlots: { ...entry.spellSlots, [rank]: { ...slot, used: slot.used + 1 } } };
    };
    return { ...character, spellcasting: { ...sc,
        archetypeEntry: sc.archetypeEntry && spend(sc.archetypeEntry),
        archetypeEntries: sc.archetypeEntries?.map(spend),
    } };
}

/** Expend one prepared slot (or prepared-spell use) holding `spell` at `rank`; cantrips use none. Shared with Eldritch Shot. */
export function expendPreparedSpell(character: Character, spell: LoadedSpell, rank: number): Character {
    const sc = character.spellcasting;
    if (!sc) return character;
    if (spell.rank === 0 || spell.traits.includes('cantrip')) return character;
    const slots = sc.preparedSlots?.[rank];
    if (slots) {
        const idx = slots.findIndex(sl => !!sl?.spellId && !sl.expended && getSpellByStoredId(sl.spellId)?.id === spell.id);
        if (idx >= 0) {
            const next = slots.map((sl, i) => (i === idx ? { ...sl, expended: true } : sl));
            const snap = snapshotPreparationOnFirstUse(character).spellcasting ?? sc;
            return { ...character, spellcasting: { ...snap, preparedSlots: { ...sc.preparedSlots, [rank]: next } } };
        }
    }
    const list = sc.preparedSpells;
    const at = list?.findIndex(p => p.slotLevel === rank && p.uses > 0 && getSpellByStoredId(p.spellId)?.id === spell.id) ?? -1;
    if (list && at >= 0) {
        return { ...character, spellcasting: { ...sc, preparedSpells: list.map((p, i) => (i === at ? { ...p, uses: p.uses - 1 } : p)) } };
    }
    return character;
}

/**
 * The Spellstrike is used: the charge is spent and the slot(s) of the spell(s) expended. A Double Spellstrike also
 * marks its once-per-day use and disarms.
 */
export function spendSpellstrike(character: Character): Character {
    const selections = getSpellstrikeSelections(character);
    let next = character;
    for (const sel of selections) next = expendSpellSlot(next, sel);
    const double = selections.length === 2;
    const prev = next.magusSpellstrike ?? { isCharged: true };
    return { ...next, magusSpellstrike: { ...prev, isCharged: false, ...(double ? { doubleUsed: true, doubleActive: false } : {}) } };
}

export function setSpellstrikeCharged(character: Character, charged: boolean): Character {
    const prev = character.magusSpellstrike ?? { isCharged: true };
    return {
        ...character,
        magusSpellstrike: {
            ...prev,
            isCharged: charged,
            ...(charged ? { lastRecharged: new Date().toISOString(), rechargeCount: (prev.rechargeCount ?? 0) + 1 } : {}),
        },
    };
}

const SAVE_NAMES: Record<string, { en: string; it: string }> = {
    fortitude: { en: 'Fortitude', it: 'Tempra' },
    reflex: { en: 'Reflex', it: 'Riflessi' },
    will: { en: 'Will', it: 'Volontà' },
};

/** "basic reflex" -> { name, basic } */
export function describeSpellSave(save: string | null, language: 'en' | 'it' = 'en'): string {
    if (!save) return '';
    const basic = save.startsWith('basic ');
    const key = save.replace(/^basic\s+/, '');
    const name = SAVE_NAMES[key]?.[language] ?? key;
    return basic ? (language === 'it' ? `${name} base` : `basic ${name}`) : name;
}

/**
 * The optional damage modifier of the selected Spellstrike for a weapon Strike: the spell's dice with its damage type.
 * Empty when not a Magus, not charged, nothing selected, the weapon cannot carry it or the spell deals no damage.
 */
export function getSpellstrikeStrikeModifiers(character: Character, ranged: boolean, firearm = false, concussive = false): OptionalRollModifier[] {
    if (!isMagus(character) || !isSpellstrikeCharged(character) || !canSpellstrikeWithWeapon(character, ranged, firearm)) return [];
    const out: OptionalRollModifier[] = [];
    getSpellstrikeSelections(character).forEach((sel, i) => {
        if (!sel.parts.length && !sel.separate.length) return;
        const { spell } = sel.option;
        const typeSlugs = [...new Set([...sel.parts, ...sel.separate].map(p => p.damageType))];
        const types = typeSlugs.join(' + ');
        const typesIt = typeSlugs.map(type => damageTypeIt(type) ?? type).join(' + ');
        const saveEn = sel.save ? `, ${describeSpellSave(sel.save, 'en')}${sel.dc !== undefined ? ` DC ${sel.dc}` : ''}` : '';
        const saveIt = sel.save ? `, ${describeSpellSave(sel.save, 'it')}${sel.dc !== undefined ? ` CD ${sel.dc}` : ''}` : '';
        const rank = sel.option.rank;
        const ignored = getOverwhelmingResistanceIgnored(character, typeSlugs);
        const ovEn = ignored ? `; Overwhelming Spellstrike: ignore resistance ${ignored} (acid/cold/electricity/fire/sonic)` : '';
        const ovIt = ignored ? `; Colpo Magico Travolgente: ignora resistenza ${ignored} (acido/freddo/elettricità/fuoco/sonoro)` : '';
        const conc = firearm && concussive && getMagusStudyData(character)?.slug === 'volatile-spark';
        out.push(...withSpellRolls({
            id: `${SPELLSTRIKE_MODIFIER_PREFIX}${sel.option.key}${i > 0 ? `#${i + 1}` : ''}`,
            name: `Spellstrike: ${spell.name}`,
            nameIt: `Colpo Magico: ${spell.nameIt || spell.name}`,
            spellDamage: sel.parts,
            spends: 'spellstrike',
            bonus: 0,
            dice: sel.parts.map(p => p.formula).join('+'),
            bonusType: 'untyped',
            selectors: ['damage'],
            conditions: [],
            source: `Spellstrike: ${spell.name} (r${rank}, ${types}${saveEn}${ovEn}${conc ? '; Volatile Spark (concussive): use the weakest resistance among the spell type, piercing, bludgeoning' : ''})`,
            sourceIt: `Colpo Magico: ${spell.nameIt || spell.name} (r${rank}, ${typesIt}${saveIt}${ovIt}${conc ? '; Scintilla Volatile (concussivo): usa la resistenza più debole fra tipo dell’incantesimo, perforante, contundente' : ''})`,
            // Save spell: the target saves whatever the attack roll, so a critical Strike does not double the spell damage
            undoubled: !sel.usesAttackRoll,
        }, sel.separate));
    });
    return out;
}

/** True for the modifier ids produced above (scoped or not). */
export function isSpellstrikeModifierId(id: string): boolean {
    return id.includes(SPELLSTRIKE_MODIFIER_PREFIX);
}
