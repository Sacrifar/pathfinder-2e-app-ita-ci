/**
 * Runesmith rune mechanics (pure functions).
 *
 * The rune list itself is not part of the bundled data, so the repertoire stores rune names as free text
 * (with the level at which the rune was learned). Everything numeric comes from classAbilityProgressions.
 */
import type { Character } from '../types/character';
import { findRune, isDiacriticRune } from '../data/runesmithRunes';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { calculateClassDCWithConditions, normalizeKeyAbilityOptions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { getFeatRepertoireBonus, getInvocationRangeBonus, hasLivingLexicon, hasRunicTattoo, hasUnboundedInvocations } from './runesmithSimpleFeats';
import { getAutoHeightenRank } from './spellRanks';

export type RunesmithData = NonNullable<Character['runesmithData']>;

export function isRunesmith(character: Character, runesmithClassId?: string): boolean {
    const id = character.classId;
    if (!id) return false;
    return id.toLowerCase() === 'runesmith' || (!!runesmithClassId && id === runesmithClassId);
}

export function getRunesmithData(character: Character): RunesmithData {
    return character.runesmithData ?? { repertoire: [], etched: [] };
}

/** Number of runes in the runic repertoire (class progression + feats). */
export function getRepertoireSize(level: number, character?: Character): number {
    const base = getProgressionValue<number>('runesmith-repertoire-size', level) ?? 0;
    return base + (character ? getFeatRepertoireBonus(character) : 0);
}

/** Maximum number of etched runes (Runic Tattoo does not count towards it). */
export function getMaxEtchedRunes(level: number): number {
    return getProgressionValue<number>('runesmith-max-etched-runes', level) ?? 0;
}

/** Runes carry the character's level (a rune learned at level 1 is level N at level N). */
export function getRuneLevel(characterLevel: number): number {
    return Math.max(1, characterLevel);
}

/** Counteract rank of a rune = half level rounded up. */
export function getRuneCounteractRank(characterLevel: number): number {
    return getAutoHeightenRank(getRuneLevel(characterLevel));
}

/** Rune DC = runesmith class DC (10 + Int + proficiency), also as the Dual Class second class (classFeatureOf.ts). */
export function getRuneDC(character: Character, itemBonus = 0): number | undefined {
    return calculateClassDCWithConditions(viewForClass(character, 'Runesmith'), normalizeKeyAbilityOptions(['int']), { itemBonus })?.value;
}

/** Number of runes that can be invoked with a single Invoke Rune action (Infinity with Unbounded Invocations). */
export function getInvokeRuneCount(character: Character): number {
    return hasUnboundedInvocations(character) ? Infinity : 2;
}

/** Range in feet of Invoke Rune (30 plus Distant Invocation). */
export function getInvokeRange(character: Character): number {
    return 30 + getInvocationRangeBonus(character);
}

/**
 * Runic Optimization (L7) / Greater Runic Optimization (L15): extra damage with a striking weapon.
 * strikingRank: 0 none, 1 striking, 2 greater striking, 3 major striking.
 */
export function getRunicOptimizationDamage(level: number, strikingRank: number): number {
    if (level < 7 || strikingRank < 1) return 0;
    const base = Math.min(1 + strikingRank, 4);
    return level >= 15 ? base * 2 : base;
}

/** Add a rune to the repertoire, respecting size and level limits. Returns the same character if not allowed. */
export function addRepertoireRune(character: Character, name: string, runeLevel: number): Character {
    const trimmed = name.trim();
    const data = getRunesmithData(character);
    if (!trimmed || data.repertoire.some(r => r.name.toLowerCase() === trimmed.toLowerCase())) return character;
    if (data.repertoire.length >= getRepertoireSize(character.level, character)) return character;
    const known = findRune(trimmed);
    const levelCap = getRuneLevel(character.level);
    // Living Lexicon: one extra rune of any level (only the first rune above the cap uses that slot)
    const anyLevelSlot = hasLivingLexicon(character) && !data.repertoire.some(r => r.level > levelCap);
    const maxLevel = anyLevelSlot ? 20 : levelCap;
    if (known && known.level > maxLevel) return character;
    const lvl = Math.min(Math.max(known && known.level > levelCap ? known.level : 1, runeLevel), maxLevel);
    return { ...character, runesmithData: { ...data, repertoire: [...data.repertoire, { name: trimmed, level: lvl }] } };
}

/** Remove a rune from the repertoire (and from the etched list). */
export function removeRepertoireRune(character: Character, name: string): Character {
    const data = getRunesmithData(character);
    return {
        ...character,
        runesmithData: {
            ...data,
            repertoire: data.repertoire.filter(r => r.name !== name),
            etched: data.etched.filter(n => n !== name),
            diacritics: Object.fromEntries(Object.entries(data.diacritics ?? {}).filter(([base, d]) => base !== name && d !== name)),
            tattoo: data.tattoo === name ? undefined : data.tattoo,
        },
    };
}

/** Drop diacritics whose base rune is no longer etched. */
function pruneDiacritics(data: RunesmithData): RunesmithData {
    if (!data.diacritics) return data;
    const kept = Object.fromEntries(Object.entries(data.diacritics).filter(([base]) => data.etched.includes(base)));
    return { ...data, diacritics: kept };
}

/** Etch a known rune; if over the maximum, the oldest etched rune fades. Re-etching moves it to the newest slot. */
export function etchRune(character: Character, name: string): Character {
    const data = getRunesmithData(character);
    if (!data.repertoire.some(r => r.name === name) || isDiacriticRune(name)) return character; // diacritics go on a base rune
    const without = data.etched.filter(n => n !== name);
    const max = getMaxEtchedRunes(character.level);
    const etched = [...without, name].slice(-max);
    return { ...character, runesmithData: pruneDiacritics({ ...data, etched }) };
}

export function removeEtchedRune(character: Character, name: string): Character {
    const data = getRunesmithData(character);
    return { ...character, runesmithData: pruneDiacritics({ ...data, etched: data.etched.filter(n => n !== name) }) };
}

/** Set the Runic Tattoo rune (only with the feat; must be a known rune). */
export function setTattooRune(character: Character, name: string | undefined): Character {
    const data = getRunesmithData(character);
    if (name && (!hasRunicTattoo(character) || !data.repertoire.some(r => r.name === name))) return character;
    return { ...character, runesmithData: { ...data, tattoo: name } };
}

/** Add a rune from the catalogue by id (stores the catalogue name and level). */
export function addCatalogRune(character: Character, runeId: string): Character {
    const rune = findRune(runeId);
    return rune ? addRepertoireRune(character, rune.name, rune.level) : character;
}

/** Diacritic currently applied to an etched base rune. */
export function getDiacriticOn(character: Character, baseName: string): string | undefined {
    return getRunesmithData(character).diacritics?.[baseName];
}

/**
 * Apply a known diacritic rune to an etched base rune (one diacritic per rune, no etched slot used).
 * Diacritics flagged uniqueApplied can be applied to only one rune at a time.
 */
export function applyDiacritic(character: Character, baseName: string, diacriticName: string): Character {
    const data = getRunesmithData(character);
    const dia = findRune(diacriticName);
    if (!dia?.diacritic || isDiacriticRune(baseName)) return character;
    if (!data.etched.includes(baseName)) return character;
    if (!data.repertoire.some(r => r.name === diacriticName)) return character;
    if (dia.uniqueApplied && isDiacriticLockedOut(character, diacriticName)) return character; // invoked <10 min ago
    const current = { ...(data.diacritics ?? {}) };
    if (dia.uniqueApplied) {
        for (const [b, d] of Object.entries(current)) if (d === diacriticName && b !== baseName) delete current[b];
    }
    current[baseName] = diacriticName;
    return { ...character, runesmithData: { ...data, diacritics: current } };
}

export function removeDiacritic(character: Character, baseName: string): Character {
    const data = getRunesmithData(character);
    const current = { ...(data.diacritics ?? {}) };
    delete current[baseName];
    return { ...character, runesmithData: { ...data, diacritics: current } };
}

// ---------------------------------------------------------------------------
// Invoked-diacritic lockout
// ---------------------------------------------------------------------------

/** Diacritics (name) that were invoked and cannot be etched or traced again until reset. */
export function getInvokedDiacritics(character: Character): string[] {
    return getRunesmithData(character).invokedDiacritics ?? [];
}

export function isDiacriticLockedOut(character: Character, diacriticName: string): boolean {
    return getInvokedDiacritics(character).includes(diacriticName);
}

/**
 * Mark a unique diacritic (Av-, Per-, Sun-, Nesh-) as invoked: it leaves its base rune and can't be
 * etched or traced again for 10 minutes (reset manually or on rest). Other diacritics are unaffected.
 */
export function markDiacriticInvoked(character: Character, diacriticName: string): Character {
    const data = getRunesmithData(character);
    if (!findRune(diacriticName)?.uniqueApplied) return character;
    const diacritics = Object.fromEntries(Object.entries(data.diacritics ?? {}).filter(([, d]) => d !== diacriticName));
    const invoked = Array.from(new Set([...(data.invokedDiacritics ?? []), diacriticName]));
    return { ...character, runesmithData: { ...data, diacritics, invokedDiacritics: invoked } };
}

/** Clear the lockout of one diacritic (10 minutes passed). */
export function resetInvokedDiacritic(character: Character, diacriticName: string): Character {
    const data = getRunesmithData(character);
    if (!data.invokedDiacritics?.includes(diacriticName)) return character;
    return { ...character, runesmithData: { ...data, invokedDiacritics: data.invokedDiacritics.filter(d => d !== diacriticName) } };
}

/** Clear every lockout (rest). Leaves characters without runesmith data untouched. */
/** Runic Tattoo: mark it invoked (drained until daily preparations) or restore it. */
export function setTattooInvoked(character: Character, invoked: boolean): Character {
    const data = getRunesmithData(character);
    if (!data.tattoo || !!data.tattooInvoked === invoked) return character;
    return { ...character, runesmithData: { ...data, tattooInvoked: invoked || undefined } };
}

export function resetAllInvokedDiacritics(character: Character): Character {
    if (!character.runesmithData?.invokedDiacritics?.length) return character;
    return { ...character, runesmithData: { ...character.runesmithData, invokedDiacritics: [] } };
}

/** Living Lexicon: once per day swap a repertoire rune for another of the same level. */
export function canSwapLexiconRune(character: Character): boolean {
    return hasLivingLexicon(character) && !getRunesmithData(character).lexiconSwapUsed;
}

export function swapLexiconRune(character: Character, oldName: string, newRuneId: string): Character {
    if (!canSwapLexiconRune(character)) return character;
    const data = getRunesmithData(character);
    const old = data.repertoire.find(r => r.name === oldName);
    const next = findRune(newRuneId);
    if (!old || !next || next.level !== old.level || data.repertoire.some(r => r.name === next.name)) return character;
    const removed = removeRepertoireRune(character, oldName);
    const rd = getRunesmithData(removed);
    return { ...removed, runesmithData: { ...rd, repertoire: [...rd.repertoire, { name: next.name, level: old.level }], lexiconSwapUsed: true } };
}

export function resetLexiconSwap(character: Character): Character {
    const data = getRunesmithData(character);
    return { ...character, runesmithData: { ...data, lexiconSwapUsed: false } };
}
