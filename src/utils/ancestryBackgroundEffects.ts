/**
 * Ancestry / heritage / background / lore / language / sense effects.
 *
 * Pure helpers (no data loading) so they can be unit-tested. The recalculator
 * feeds them the Foundry `rules` of the selected heritage and the character.
 */

import type { Character, Proficiency, SkillProficiency } from '../types';
import { evaluateFormula } from './formulaEvaluator';
import { canonicalLanguageName, languageSlug } from '../data/languages';
import { englishLoreSubject } from '../data/translations';
import { fixedGrantedLore } from './grantedLore';
import { getActiveFeats } from './featSlotUsage';
import { foundrySlug } from './foundrySlug';

export const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export function rankToProficiency(rank: number): Proficiency {
    return PROFICIENCY_ORDER[Math.min(Math.max(Math.floor(rank) || 0, 0), 4)];
}

export function maxProficiency(a: Proficiency, b: Proficiency): Proficiency {
    return PROFICIENCY_ORDER.indexOf(a) >= PROFICIENCY_ORDER.indexOf(b) ? a : b;
}

export interface FoundryRule {
    key?: string;
    [k: string]: unknown;
}

function evalRuleValue(value: unknown, level: number, extra: Record<string, unknown> = {}): number {
    if (typeof value === 'number') return value;
    if (typeof value === 'string') {
        const n = Number(value);
        if (!isNaN(n)) return n;
        // Flags such as @actor.flags.pf2e.multilingualTaken are supplied through `extra`
        const flagMatch = value.match(/^@actor\.flags\.(?:pf2e|system)\.(\w+)$/);
        if (flagMatch) return Number(extra[flagMatch[1]] ?? 0);
        const r = evaluateFormula(value, { actor: { level } });
        const num = Number(r);
        return isNaN(num) ? 0 : num;
    }
    return 0;
}

// ---------------------------------------------------------------------------
// Hit points
// ---------------------------------------------------------------------------

/** Apply `system.attributes.ancestryhp` rules (override / upgrade) to the ancestry's base HP. */
export function resolveAncestryHP(baseHp: number, heritageRules: FoundryRule[] = [], level = 1): number {
    let hp = baseHp;
    for (const rule of heritageRules) {
        if (rule.key !== 'ActiveEffectLike' || rule.path !== 'system.attributes.ancestryhp') continue;
        const value = evalRuleValue(rule.value, level);
        if (rule.mode === 'override') hp = value;
        else if (rule.mode === 'upgrade') hp = Math.max(hp, value);
        else if (rule.mode === 'add') hp += value;
    }
    return hp;
}

// ---------------------------------------------------------------------------
// Senses
// ---------------------------------------------------------------------------

/**
 * Compute senses from the ancestry vision ('normal' | 'low-light-vision' | 'darkvision')
 * plus Sense rules of the heritage. Darkvision supersedes low-light vision.
 */
export function resolveSenses(ancestryVision: string | undefined, heritageRules: FoundryRule[] = []): string[] {
    const senses = new Set<string>();
    const vision = (ancestryVision || 'normal').toLowerCase().replace(/[\s_]/g, '-');
    const fromAncestryLowLight = vision === 'low-light-vision' || vision === 'lowlightvision';
    if (fromAncestryLowLight) senses.add('low-light-vision');
    else if (vision === 'darkvision') senses.add('darkvision');

    for (const rule of heritageRules) {
        if (rule.key !== 'Sense' || !rule.selector) continue;
        const predicate: unknown[] = Array.isArray(rule.predicate) ? rule.predicate : [];
        // Heritages like Changeling/Dhampir: darkvision only if the ancestry already has low-light vision
        if (predicate.includes('self:low-light-vision:from-ancestry') && !fromAncestryLowLight) continue;
        if (predicate.some(p => typeof p === 'string' && p !== 'self:low-light-vision:from-ancestry')) continue;
        senses.add(String(rule.selector));
    }

    if (senses.has('darkvision')) senses.delete('low-light-vision');
    return Array.from(senses);
}

// ---------------------------------------------------------------------------
// Heritage skill / weapon effects
// ---------------------------------------------------------------------------

const SKILL_PATH = /^system\.skills\.([^.]+)\.rank$/;

/** True if the heritage asks the player to choose a skill (Skilled Human, Ancient Ash, ...). */
export function heritageNeedsSkillChoice(heritageRules: FoundryRule[] = []): boolean {
    return heritageRules.some(r => r.key === 'ChoiceSet' && r.flag === 'skill' && (r.choices as { config?: string } | undefined)?.config === 'skills') &&
        heritageRules.some(r => r.key === 'ActiveEffectLike' && typeof r.path === 'string' && /\{item\|flags\.(?:pf2e|system)\.rulesSelections\.skill\}/.test(r.path));
}

/** Skill ranks granted by the heritage (rank 1 = trained, formulas supported). */
export function resolveHeritageSkillRanks(
    heritageRules: FoundryRule[] = [],
    level: number,
    skillChoice?: string
): Array<{ skill: string; rank: number }> {
    const out: Array<{ skill: string; rank: number }> = [];
    for (const rule of heritageRules) {
        if (rule.key !== 'ActiveEffectLike' || typeof rule.path !== 'string') continue;
        if (rule.mode !== 'upgrade' && rule.mode !== 'override') continue;
        if (Array.isArray(rule.predicate) && rule.predicate.length > 0) continue;
        let skill: string | undefined;
        if (/\{item\|flags\.(?:pf2e|system)\.rulesSelections\.skill\}/.test(rule.path)) {
            skill = skillChoice;
        } else {
            skill = rule.path.match(SKILL_PATH)?.[1];
        }
        if (!skill) continue;
        out.push({ skill: skill.toLowerCase(), rank: evalRuleValue(rule.value, level) });
    }
    return out;
}

/** Weapon category proficiency upgrades granted by the heritage (e.g. Warrior Android). */
export function resolveHeritageWeaponRanks(
    heritageRules: FoundryRule[] = [],
    level: number
): Array<{ category: string; rank: number }> {
    const out: Array<{ category: string; rank: number }> = [];
    for (const rule of heritageRules) {
        if (rule.key !== 'ActiveEffectLike' || rule.mode !== 'upgrade' || typeof rule.path !== 'string') continue;
        const m = rule.path.match(/^system\.proficiencies\.attacks\.([^.]+)\.rank$/);
        if (m) out.push({ category: m[1], rank: evalRuleValue(rule.value, level) });
    }
    return out;
}

// ---------------------------------------------------------------------------
// Languages
// ---------------------------------------------------------------------------

/** Stored form of a language: its English display name ("ancient-osiriani" -> "Ancient Osiriani"). */
function capitalizeLanguage(l: string): string {
    return canonicalLanguageName(l);
}

/** Dedupe case-insensitively (and across slug/name spellings), keep first-seen order, normalise to display names. */
export function dedupeLanguages(list: string[]): string[] {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const l of list) {
        if (!l || !l.trim()) continue;
        const key = languageSlug(l);
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(capitalizeLanguage(l));
    }
    return out;
}

export function resolveHeritageLanguages(
    heritageRules: FoundryRule[] = [],
    level: number,
    multilingualCount = 0
): { granted: string[]; extraSlots: number } {
    const granted: string[] = [];
    let extraSlots = 0;
    for (const rule of heritageRules) {
        if (rule.key !== 'ActiveEffectLike' || typeof rule.path !== 'string') continue;
        const ruleSlug = (rule.value as { slug?: unknown } | null | undefined)?.slug;
        if (rule.path === 'system.build.languages.granted' && ruleSlug) {
            granted.push(String(ruleSlug));
        } else if (rule.path === 'system.build.languages.max' && rule.mode === 'add') {
            extraSlots += evalRuleValue(rule.value, level, { multilingualTaken: multilingualCount });
        }
    }
    return { granted, extraSlots };
}

export interface LanguageInput {
    ancestryLanguages: string[];
    heritageGranted: string[];
    featGranted: string[];
    backgroundLanguages?: string[];
    chosenLanguages?: string[];
    /** Ancestry-provided extra language slots (additionalLanguages.count) */
    ancestryExtraSlots?: number;
    heritageExtraSlots?: number;
    intMod: number;
    /** Number of Multilingual feats and the Society rank (for the extra languages) */
    multilingualCount?: number;
    societyRank?: Proficiency;
}

/**
 * Compute known languages and how many free slots remain unassigned.
 * No placeholder languages are invented: free slots must be chosen by the player.
 */
export function computeLanguages(input: LanguageInput): { languages: string[]; fixedLanguages: string[]; chosenLanguages: string[]; unassignedSlots: number; totalSlots: number } {
    const fixed = dedupeLanguages([
        ...input.ancestryLanguages,
        ...input.heritageGranted,
        ...input.featGranted,
        ...(input.backgroundLanguages || []),
    ]);

    let slots = Math.max(0, input.intMod) + (input.ancestryExtraSlots || 0) + (input.heritageExtraSlots || 0);
    const multi = input.multilingualCount || 0;
    if (multi > 0) {
        const societyBonus = input.societyRank === 'legendary' ? 2 : input.societyRank === 'master' ? 1 : 0;
        slots += multi * 2 + societyBonus;
    }

    const chosen = dedupeLanguages(input.chosenLanguages || []).filter(
        l => !fixed.some(f => languageSlug(f) === languageSlug(l))
    ).slice(0, slots);
    const languages = dedupeLanguages([...fixed, ...chosen]);
    return { languages, fixedLanguages: fixed, chosenLanguages: chosen, unassignedSlots: Math.max(0, slots - chosen.length), totalSlots: slots };
}

// ---------------------------------------------------------------------------
// Lore skills
// ---------------------------------------------------------------------------

export function normalizeLoreName(name: string): string {
    // «Conoscenza» in front says the subject is Italian, also for a word that is English too («Fate»)
    const italian = /^\s*conoscenza\b/i.test(name);
    // «Conoscenza (Guerra)», the label the sheet shows: the subject is what the brackets hold, not a note to drop
    const written = name.replace(/\*+/g, '').replace(/^\s*conoscenza\s*\(([^()]*)\)(\s*lore)?\s*$/i, '$1');
    const clean = written.replace(/\(.*?\)/g, '').replace(/^\s*or\s+/i, '').trim().replace(/\s+/g, ' ');
    if (!clean) return '';
    // A name the app knows as a whole («Conoscenza Esoterica»), else without the skill's own name in front of the subject
    // ("Lore of the Sea" / "Lore del Gelato" / "Conoscenza dell'Inferno")
    const bare = englishLoreSubject(clean, italian) ? clean
        : clean.replace(/^(?:lore|conoscenza)\s+(?:(?:of|della|dello|delle|degli|del|dei|di)\s+|d(?:ell)?['’]\s*)?(?:the\s+)?(?=\S)/i, '').trim() || clean;
    // Written in Italian («Spionaggio»): the same skill as its English name
    const subject = englishLoreSubject(bare, italian) ?? bare;
    const titled = subject.replace(/\b\w/g, c => c.toUpperCase());
    return /\blore$/i.test(titled) ? titled.replace(/\blore$/i, 'Lore') : `${titled} Lore`;
}

/**
 * A skill name as a sheet may have saved it: a Lore written in Italian («Spionaggio Lore») is the skill of its English name.
 * Other names (base skills, the Kineticist's «Lore: X») stay as they are.
 */
export function savedSkillName(name: string): string {
    if (!/\slore$/i.test(name)) return name;
    const lore = normalizeLoreName(name);
    // Only the capitals differ («Plane of Earth Lore»): an English name, shown as it was saved
    return lore.toLowerCase() === name.toLowerCase() ? name : lore;
}

export const ADDITIONAL_LORE_FEAT_IDS = ['additional-lore', 'BocFD2KV0qgUC76x'];

/** Skill increases granted by Additional Lore: 3rd, 7th and 15th level. */
export function additionalLoreProficiency(level: number): Proficiency {
    let rank = 1;
    if (level >= 3) rank++;
    if (level >= 7) rank++;
    if (level >= 15) rank++;
    return rankToProficiency(rank);
}

/**
 * True when a background trains one Lore skill the player names freely ("a Lore skill of your choice",
 * "a Lore skill related to the terrain you worked in"): no fixed options in the data, a single generic Lore
 * in the trained-skills sentence, nothing named. Backgrounds granting several Lores are left out.
 */
export function backgroundHasFreeLoreChoice(description: string | undefined, loreOptions: string[] | undefined): boolean {
    if ((loreOptions?.length ?? 0) > 0 || !description) return false;
    const text = description.replace(/<[^>]+>/g, ' ').replace(/@\w+\[[^\]]*\](\{[^}]*\})?/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ');
    const sentence = /trained in[^.]*\blore\b[^.]*/i.exec(text)?.[0];
    if (!sentence || /\b(two|three|four|five)\b/i.test(sentence)) return false;
    if (/[A-Z][A-Za-z'-]+\s+Lore\b/.test(sentence)) return false; // a named Lore: not free
    return /\b(?:a|any one|the)\s+(?:\w+\s+)?lore\s+(?:skill|about)\b|\ba\s+lore\b|\bthe\s+lore\b/i.test(sentence);
}

export interface LoreContext {
    /** Background names its Lore freely (see backgroundHasFreeLoreChoice): lore comes from backgroundLoreChoice */
    backgroundFreeLore?: boolean;
    /** Lore options of the character's background (already normalised or raw) */
    backgroundLoreOptions?: string[];
    /** A choice of the background decides its Lore (backgroundPickedSkills.ts): only that one, none while it is not made */
    backgroundPickedLore?: { lore?: string };
    /** The background text lets the player pick its Lores (backgroundPickedSkills.ts): only these, possibly none */
    backgroundRuleLores?: string[];
    /** One more Lore a pick of the background adds to its own (Curtain Call persona trait) */
    backgroundExtraLore?: string;
    /** Background grants Additional Lore itself (e.g. Returned): lore comes from the feat choice */
    backgroundGrantsAdditionalLore?: boolean;
    /** Fixed Lore trained by the class (Thaumaturge: Esoteric Lore) */
    classLore?: string;
}

/** Rank of a class's fixed Lore at the character's level (also the second class's, Dual Class). */
export function classLoreRank(character: Pick<Character, 'level'>, classLore: string): Proficiency {
    // Warfare Lore (Commander): expert at 3 (Warfare Expertise), master at 7 (Expert Tactician), legendary at 15 (Master Tactician)
    if (classLore !== 'Warfare Lore') return 'trained';
    if (character.level >= 15) return 'legendary';
    if (character.level >= 7) return 'master';
    if (character.level >= 3) return 'expert';
    return 'trained';
}

/**
 * Lore skills the character owns: background lore (trained) + Additional Lore feats
 * (trained, expert at 3, master at 7, legendary at 15).
 */
export function resolveLoreSkills(character: Character, ctx: LoreContext = {}): SkillProficiency[] {
    const result = new Map<string, SkillProficiency>();
    const add = (rawName: string, proficiency: Proficiency) => {
        const name = normalizeLoreName(rawName);
        if (!name) return;
        const key = name.toLowerCase();
        const existing = result.get(key);
        if (existing) {
            existing.proficiency = maxProficiency(existing.proficiency, proficiency);
        } else {
            result.set(key, { name, ability: 'int', proficiency });
        }
    };

    if (ctx.classLore) add(ctx.classLore, classLoreRank(character, ctx.classLore));

    const options = (ctx.backgroundLoreOptions || []).map(normalizeLoreName).filter(Boolean);
    if (ctx.backgroundPickedLore) {
        add(ctx.backgroundPickedLore.lore ?? '', 'trained');
    } else if (ctx.backgroundRuleLores) {
        ctx.backgroundRuleLores.forEach(lore => add(lore, 'trained'));
    } else if (options.length > 0 && !ctx.backgroundGrantsAdditionalLore) {
        const chosen = character.backgroundLoreChoice ? normalizeLoreName(character.backgroundLoreChoice) : '';
        add(options.includes(chosen) ? chosen : options[0], 'trained');
    } else if (options.length === 0 && ctx.backgroundFreeLore && !ctx.backgroundGrantsAdditionalLore && character.backgroundLoreChoice?.trim()) {
        add(character.backgroundLoreChoice, 'trained');
    }
    if (ctx.backgroundExtraLore) add(ctx.backgroundExtraLore, 'trained');

    for (const feat of getActiveFeats(character)) {
        if (!ADDITIONAL_LORE_FEAT_IDS.includes(feat.featId)) continue;
        if (feat.level > character.level) continue; // builder invariant: kept, but inactive above current level
        const raw = (feat.choices && feat.choices[0]) || (feat.source === 'bonus' && fixedGrantedLore(feat.grantedBy)) || (ctx.backgroundGrantsAdditionalLore && options[0]) || '';
        if (!raw) continue;
        add(raw, additionalLoreProficiency(character.level));
    }

    return Array.from(result.values());
}

// ---------------------------------------------------------------------------
// Ancestry feat validity
// ---------------------------------------------------------------------------

/**
 * An ancestry feat is invalid when it carries an ancestry trait (e.g. "goblin") that matches
 * neither the current ancestry nor the current heritage (versatile heritages such as Dhampir).
 * Feats without any ancestry trait are never flagged.
 */
export function isAncestryFeatInvalid(
    category: string,
    featTraits: string[],
    ancestryName: string,
    heritageNames: string[],
    allAncestryNames: string[]
): boolean {
    if (category !== 'ancestry') return false;
    // Traits are Foundry slugs and ancestries come by name («Awakened Animal» / «awakened-animal»): compare slugs
    const known = allAncestryNames.map(foundrySlug);
    const ancestryTraits = featTraits.map(foundrySlug).filter(t => known.includes(t));
    if (ancestryTraits.length === 0) return false;
    const allowed = [ancestryName, ...heritageNames].map(foundrySlug);
    return !ancestryTraits.some(t => allowed.includes(t));
}
