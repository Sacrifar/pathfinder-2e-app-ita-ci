/**
 * Feat effects applied by recalculateCharacter: skills from feats and dedications, innate spells.
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { skills } from '../data';
import { getActiveFeats } from './featSlotUsage';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import { getDeityById } from '../data/deities';
import type { LoadedFeat } from '../data/pf2e-loader';
import type { SkillProficiency, Character, CharacterFeat, AbilityName } from '../types';
import {
    calculateDedicationAdditionalChoices as genericCalculateAdditionalChoices
} from './dedicationAnalyzer';
import { FeatChoice, parseFeatChoices } from './featChoiceParsing';
import { getFeatSkillGrantByName, getHeritageSkillGrantByName, ESOTERIC_LORE_PROGRESSION, UNDEAD_LORE_NAME } from '../data/featSkillGrants';
import { getHeritageById } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { getActiveSecondaryClassId } from './secondaryClassView';
import { walkSkillGrant, buildWalkContext, canonicalSkillName, type GrantOp } from './featSkillGrantWalk';
import { getCharacterSkillIncreaseLevels } from './levelingSchedule';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, getClassFeatureRules, resolveSelectionRef } from './activeRules';

/** Class features whose ActiveEffectLike skill-rank upgrades are applied (Inventor: Expert/Master/Legendary Overdrive raise Crafting) */
const RANK_CLASS_FEATURES = new Set(['expert-overdrive', 'master-overdrive', 'legendary-overdrive']);

/**
 * Apply additional skill choices from dedication feats
 * Handles "additionalSkill" and "conditionalSkill_*" flags that are dynamically calculated
 * These choices grant training in a selected skill
 */
export function applyAdditionalSkillChoices(
    character: Character,
    choices: Record<string, string>
): SkillProficiency[] {
    const updatedSkills = [...(character.skills || [])];

    console.log('[applyAdditionalSkillChoices] Applying additional skill choices:', choices);

    // Find all additional skill choice flags
    const additionalSkillFlags = Object.keys(choices).filter(key =>
        key === 'additionalSkill' || key.startsWith('conditionalSkill_')
    );

    if (additionalSkillFlags.length === 0) {
        return updatedSkills;
    }

    for (const flag of additionalSkillFlags) {
        const choiceValue = choices[flag];
        if (!choiceValue) continue;

        // The choice value is the skill name (e.g., "Acrobatics", "Athletics", etc.)
        // Find or create the skill
        const capitalizedName = choiceValue.charAt(0).toUpperCase() + choiceValue.slice(1).toLowerCase();
        let skill = updatedSkills.find(s => s.name.toLowerCase() === capitalizedName.toLowerCase());

        if (!skill) {
            // Create new skill entry
            skill = {
                name: capitalizedName,
                ability: 'int', // Default ability, will be determined by system
                proficiency: 'untrained'
            };
            updatedSkills.push(skill);
        }

        // Upgrade to trained if currently untrained
        if (skill.proficiency === 'untrained') {
            skill.proficiency = 'trained';
        }
    }
    return updatedSkills;
}

/**
 * Recalculate all skills by applying effects from all character feats
 * This ensures that only active feat effects are applied
 */
export function recalculateSkillsFromFeats(
    character: Character
): SkillProficiency[] {
    // Start with current skills as base
    let updatedSkills = [...(character.skills || [])];

    // Apply effects from all feats
    if (character.feats) { // feats-grezzo: solo controllo di presenza della lista, il filtro e' getActiveFeats nel ciclo

        for (const charFeat of getActiveFeats(character)) {
            // Only process feats at or below current level
            if (charFeat.level > character.level) {
                continue;
            }

            // Look up by both id and rawId (UUID)
            const feat = getFeatById(charFeat.featId);
            if (!feat || !feat.rules) continue;
            // Curated grants (data/featSkillGrants.ts) read their own picks in applyFeatSkillGrants
            if (getFeatSkillGrantByName(feat.name)) continue;

            // Build choices object from feat's choices
            const choices: Record<string, string> = {};
            if (charFeat.choices && Array.isArray(charFeat.choices)) {
                // Map choices to flag format
                const featChoices = parseFeatChoices(feat);

                // First, map ChoiceSet choices to their flags
                charFeat.choices.forEach((choiceValue: string, index: number) => {
                    if (featChoices[index]) {
                        choices[featChoices[index].flag] = choiceValue;
                    } else if (feat.id === 'natural-skill') {
                        // Its extra choices are the Lore names (resolved in activeRules.ts), not additional skills
                    } else {
                        // This choice doesn't have a corresponding ChoiceSet
                        // It might be an additional skill choice (additionalSkill, conditionalSkill_*)
                        // These are added at the end of the choices array
                        const remainingChoiceCount = (charFeat.choices?.length ?? 0) - featChoices.length;
                        if (index >= featChoices.length && remainingChoiceCount > 0) {
                            // Calculate which additional skill choice this is
                            const additionalIndex = index - featChoices.length;

                            // Map additional choices to flags based on order
                            // For dedication feats, additional choices are typically: additionalSkill, conditionalSkill_0, etc.
                            const additionalSkillFlags = ['additionalSkill'];
                            for (let i = 0; i < 10; i++) {
                                additionalSkillFlags.push(`conditionalSkill_${i}`);
                            }

                            if (additionalIndex < additionalSkillFlags.length) {
                                const flag = additionalSkillFlags[additionalIndex];
                                choices[flag] = choiceValue;
                            }
                        }
                    }
                });
            }

            // Apply effects that require choices
            if (Object.keys(choices).length > 0) {
                // Apply additional skill choices (additionalSkill, conditionalSkill_*)
                // These choices grant training in selected skills but don't have ActiveEffectLike rules
                const additionalSkillFlags = Object.keys(choices).filter(key =>
                    key === 'additionalSkill' || key.startsWith('conditionalSkill_')
                );
                if (additionalSkillFlags.length > 0) {
                    const additionalChoices: Record<string, string> = {};
                    for (const flag of additionalSkillFlags) {
                        additionalChoices[flag] = choices[flag];
                    }
                    updatedSkills = applyAdditionalSkillChoices(
                        { ...character, skills: updatedSkills },
                        additionalChoices
                    );
                }
            }
        }
    }

    return applyRuleSkillRanks(character, applyFeatSkillGrants(character, updatedSkills));
}

const GRANT_RANKS: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const GROWING_CLASS_LORES: Array<{ className: string; lore: string; ability: AbilityName }> = [
    { className: 'Thaumaturge', lore: 'Esoteric Lore', ability: 'cha' },
    { className: 'Necromancer', lore: UNDEAD_LORE_NAME, ability: 'int' },
];

/** Raise (never lower) a skill or Lore to `rank`; creates the entry when the character has none */
function raiseSkill(list: SkillProficiency[], name: string, rank: number, ability?: AbilityName): void {
    const target = GRANT_RANKS[Math.max(0, Math.min(4, rank))];
    let skill = list.find(s => s.name.toLowerCase() === name.toLowerCase());
    if (!skill) {
        const def = skills.find(s => s.id !== 'lore' && s.name.toLowerCase() === name.toLowerCase());
        skill = { name, ability: ability ?? (def?.ability as AbilityName | undefined) ?? 'int', proficiency: 'untrained' };
        list.push(skill);
    }
    if (GRANT_RANKS.indexOf(skill.proficiency) < GRANT_RANKS.indexOf(target)) skill.proficiency = target;
}

/**
 * The saved picks of a curated grant: the choices after the feat's own ones. With a conditional choice of its own (showWhen:
 * the dragon's tradition in Summoner Dedication) the feat browser does not save the hidden one and the positions shift, so
 * those picks are read by their flag (`grantPick_N`) when the choice map has them.
 */
function storedGrantPicks(charFeat: CharacterFeat, own: Array<{ showWhen?: unknown }>): string[] {
    if (own.some(c => c.showWhen)) {
        const picks: string[] = [];
        for (const [key, value] of Object.entries(charFeat.choiceMap ?? {})) {
            const slot = /(?:^|_)grantPick_(\d+)(?:_\d+)?$/.exec(key)?.[1];
            if (slot !== undefined) picks[Number(slot)] = value;
        }
        if (picks.length > 0) return picks;
    }
    return (charFeat.choices || []).slice(own.length);
}

/**
 * Skills and Lores from the curated grants (data/featSkillGrants.ts): feats whose Foundry data only has the
 * text ("become trained in Deception and Stealth; if already trained, expert instead"), heritages with Lore
 * picks, Dual Studies, plus Esoteric Lore's level progression and the Assurance marker.
 *
 * Builder invariant: feats above the current level are skipped (kept on the character, effects return when the
 * level does). Picks are the feat's stored choices after the ones of its own ChoiceSets, in slot order.
 */
export function applyFeatSkillGrants(character: Character, skillsIn: SkillProficiency[]): SkillProficiency[] {
    const list = skillsIn.map(s => ({ ...s }));
    const increaseLevels = getCharacterSkillIncreaseLevels(character);
    // Rank after the increases spent on `name` before `level` (the recalculation applies them after these grants; same limits)
    const withIncreasesBefore = (level: number) => (name: string, rank: number) => {
        let reached = rank;
        for (let l = 1; l < level && l <= character.level; l++) {
            const spent = [...(increaseLevels.includes(l) ? [character.skillIncreases?.[l]] : []),
                ...(character.extraSkillIncreaseChoices?.[l] ?? []).slice(0, character.extraSkillIncreases?.[l] ?? 0)];
            for (const s of spent) if (s?.toLowerCase() === name.toLowerCase() && reached < (l >= 15 ? 4 : l >= 7 ? 3 : 2)) reached++;
        }
        return reached;
    };
    const run = (grant: NonNullable<ReturnType<typeof getFeatSkillGrantByName>>, picks: string[] | undefined, grantingId?: string, level?: number) => {
        const ctx = buildWalkContext(character, list, picks, grantingId);
        const ops: GrantOp[] = walkSkillGrant(grant, level ? { ...ctx, withIncreases: withIncreasesBefore(level) } : ctx).ops;
        for (const op of ops) raiseSkill(list, op.skill, op.rank);
    };

    // By level: «already expert» must not see what a later feat gives, however the feats are saved
    for (const charFeat of [...getActiveFeats(character)].sort((a, b) => a.level - b.level)) {
        if (charFeat.level > character.level) continue;
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;

        const grant = getFeatSkillGrantByName(feat.name);
        if (grant) {
            run(grant, storedGrantPicks(charFeat, parseFeatChoices(feat)), feat.rawId || feat.id, charFeat.level);
        }

        if (feat.name === 'Assurance') {
            // One Assurance feat per skill: marks the skill (the result is 10 + proficiency bonus, no other modifiers)
            const picked = charFeat.choices?.[0];
            const skill = picked ? list.find(s => s.name.toLowerCase() === canonicalSkillName(picked).toLowerCase()) : undefined;
            if (skill) skill.assuranceRanks = (skill.assuranceRanks ?? 0) + 1;
        }
    }

    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const heritageGrant = getHeritageSkillGrantByName(heritage?.name);
    if (heritageGrant) run(heritageGrant, character.heritageGrantPicks);

    // Class Lores that are trained at 1st level and grow with level, from either class of a Dual Class character:
    // Esoteric Lore (Thaumaturge, Charisma) and Undead Lore (Necromancer; special Lore for undead and haunts only)
    const classNames = [character.classId, getActiveSecondaryClassId(character)].map(id => (id ? getClassNameById(id) : undefined));
    for (const { className, lore, ability } of GROWING_CLASS_LORES) {
        if (!classNames.includes(className)) continue;
        raiseSkill(list, lore, 1, ability);
        list.find(s => s.name.toLowerCase() === lore.toLowerCase())!.ability = ability;
        for (const [lvl, rank] of ESOTERIC_LORE_PROGRESSION) {
            if (character.level >= lvl) raiseSkill(list, lore, GRANT_RANKS.indexOf(rank));
        }
    }
    return list;
}

const RANK_NAMES: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];
const SKILL_RANK_PATH = /^system\.skills\.(.+)\.rank$/;
const SELECTION_TOKEN = /(?:\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+)\}|@item\.flags\.(?:pf2e|system)\.rulesSelections\.([\w.-]+))/g;

/** Replace selection references embedded in a rule string by the (string) selection; undefined if one is unmade. */
function substituteSelections(text: string, selections: Record<string, unknown>): string | undefined {
    let missing = false;
    const out = text.replace(SELECTION_TOKEN, (_m, a: string | undefined, b: string | undefined) => {
        const v = resolveSelectionRef(`{item|flags.system.rulesSelections.${a ?? b}}`, selections);
        if (typeof v === 'string' || typeof v === 'number') return String(v);
        missing = true;
        return '';
    });
    return missing ? undefined : out;
}

const LORE_OBJECT_PATH = /^system\.skills\.([a-z0-9]+(?:-[a-z0-9]+)*-lore)$/;

/** Split `a, f(b, c), d` at the commas outside parentheses. */
function splitTopLevel(text: string): string[] {
    const parts: string[] = [];
    let depth = 0, start = 0;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (c === '(') depth++;
        else if (c === ')') depth--;
        else if (c === ',' && depth === 0) { parts.push(text.slice(start, i).trim()); start = i + 1; }
    }
    parts.push(text.slice(start).trim());
    return parts.filter(p => p !== '');
}

/**
 * Rank of a rule-defined Lore: a number or `match(when(cond, rank), …, default)`. Of the cases whose condition holds the
 * highest rank wins (the data lists them from the top, Hellbreaker, or from the bottom, Gossip Lore); `default` otherwise.
 */
export function evaluateLoreRank(value: unknown, character: Character): number | undefined {
    const clamp = (n: number | undefined) => (n === undefined || isNaN(n) ? undefined : Math.max(0, Math.min(4, Math.floor(n))));
    if (typeof value !== 'string') return clamp(evaluateRuleNumber(value, character));
    const m = /^\s*match\((.*)\)\s*$/s.exec(value);
    if (!m) return clamp(evaluateRuleNumber(value, character));
    let best: number | undefined;
    let fallback: number | undefined;
    for (const part of splitTopLevel(m[1])) {
        const w = /^when\((.*)\)$/s.exec(part);
        if (!w) { fallback = evaluateRuleNumber(part, character); continue; }
        const [cond, res] = splitTopLevel(w[1]);
        if (cond === undefined || res === undefined) continue;
        if (!evaluateRuleNumber(cond, character)) continue;
        const r = evaluateRuleNumber(res, character);
        if (r !== undefined && (best === undefined || r > best)) best = r;
    }
    return clamp(best ?? fallback);
}

/** Skill rank path -> skill, also when the path itself comes from a choice (`system.skills.stealth.rank` as the choice value) */
function resolveSkillRankPath(path: string, selections: Record<string, unknown>): string | undefined {
    const resolved = substituteSelections(path, selections);
    const m = resolved?.match(SKILL_RANK_PATH);
    return m?.[1];
}

/**
 * Ranks from the ActiveEffectLike rules of the active feats that target `system.skills.<slug>.rank`:
 * numeric or formula values (`ternary(gte(@actor.level,15),4,…)`), values and paths read from the feat's
 * choices ("trained, or expert if already trained", Rogue Dedication's Stealth/Thievery), and predicates
 * (levels, choice roll options). Upgrades only; the skill is created when the character does not have it.
 */
export function applyRuleSkillRanks(character: Character, skillsIn: SkillProficiency[]): SkillProficiency[] {
    const updated = skillsIn.map(s => ({ ...s }));
    const rules = [
        ...getActiveRules(character, ['ActiveEffectLike']).filter(r => r.source.kind === 'feat'),
        ...getClassFeatureRules(character, ['ActiveEffectLike']).filter(r => RANK_CLASS_FEATURES.has(r.source.slug)),
    ];
    if (rules.length === 0) return updated;

    for (const { rule, selections } of rules) {
        if (typeof rule.path !== 'string' || rule.mode === 'subtract') continue;
        // Special Lore defined by the rule itself: `system.skills.devil-lore` = { attribute, label, rank: "match(when(...),1)" }
        const loreSlug = LORE_OBJECT_PATH.exec(rule.path)?.[1];
        if (loreSlug && rule.value && typeof rule.value === 'object') {
            const lore = rule.value as { attribute?: string; rank?: unknown };
            if (rule.predicate !== undefined) {
                const facts = buildSheetFacts({ ...character, skills: updated });
                if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
            }
            const rank = evaluateLoreRank(lore.rank, { ...character, skills: updated });
            if (rank === undefined) continue;
            const name = loreSlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
            const ability = (['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).find(a => a === lore.attribute) ?? 'int';
            raiseSkill(updated, name, rank, ability);
            continue;
        }
        const picked = resolveSkillRankPath(rule.path, selections);
        if (!picked) continue;
        // A Lore pick is stored as "Lore: <name>" (Natural Skill); skills as slug or display name
        const loreName = picked.match(/^lore:\s*(.+)$/i)?.[1].trim();
        const lower = picked.toLowerCase();
        const def = loreName ? undefined : skills.find(s => s.id !== 'lore' && (s.id === lower || s.name.toLowerCase() === lower));
        if (!def && !loreName) continue;

        if (rule.predicate !== undefined) {
            // Rank predicates see the skills as updated by the previous rules
            const facts = buildSheetFacts({ ...character, skills: updated });
            if (evaluateSheetPredicate(rule.predicate, facts) !== 'pass') continue;
        }

        const raw = typeof rule.value === 'string' ? substituteSelections(rule.value, selections) : rule.value;
        const value = evaluateRuleNumber(raw, character);
        if (value === undefined || isNaN(value)) continue;
        const rank = Math.max(0, Math.min(4, Math.floor(value)));

        const targetName = def ? def.name : (updated.find(s => [loreName!.toLowerCase(), `${loreName!.toLowerCase()} lore`].includes(s.name.toLowerCase()))?.name ?? loreName!);
        let skill = updated.find(s => s.name.toLowerCase() === targetName.toLowerCase());
        if (!skill) {
            skill = { name: targetName, ability: def ? def.ability : 'int', proficiency: 'untrained' };
            updated.push(skill);
        }
        const current = RANK_NAMES.indexOf(skill.proficiency);
        if (rule.mode === 'override' || rule.mode === 'set') skill.proficiency = RANK_NAMES[rank];
        else if (rank > current) skill.proficiency = RANK_NAMES[rank];
    }
    return updated;
}

/**
 * Process innate spells from feat choices
 * Adds spells selected through feat ChoiceSet rules to the character's innate spells
 * Handles feats like Captivator Dedication that grant cantrips as innate spells
 *
 * IMPORTANT: This function REBUILDS the innateSpells array from scratch based on current feats.
 * Spells from removed feats are automatically excluded since those feats are no longer in character.feats
 */
export function processInnateSpellsFromFeats(
    character: Character
): Character {
    if (!character.feats) { // feats-grezzo: solo controllo di presenza della lista, il filtro e' getActiveFeats nel ciclo
        return character;
    }

    const updated = { ...character };

    // Initialize spellcasting if not present
    if (!updated.spellcasting) {
        updated.spellcasting = {
            tradition: 'arcane',
            spellcastingType: 'spontaneous',
            keyAbility: 'int',
            proficiency: 'untrained',
            spellSlots: {},
            knownSpells: [],
            focusPool: { current: 1, max: 1 },
            focusSpells: [],
            rituals: [],
            innateSpells: [],
        };
    }

    // REBUILD innateSpells array from scratch (don't preserve old entries).
    // Every row starts full: the spent uses go back on it in processInnateSpells (keepInnateUses), source by source.
    const newInnateSpells: Array<{
        spellId: string;
        uses: number;
        maxUses: number;
        source: string;
        sourceKey: string;
        sourceType: 'feat';
    }> = [];

    for (const charFeat of getActiveFeats(character)) {
        // Only process feats at or below current level
        if (charFeat.level > character.level) {
            continue;
        }

        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat || !feat.rules || !Array.isArray(feat.rules)) {
            continue;
        }

        // Parse feat choices to find spell selections
        const featChoices = parseFeatChoices(feat);
        const spellChoices = featChoices.filter(c => c.type === 'spell');

        if (spellChoices.length === 0) {
            continue;
        }

        // Build choices map from feat's choices array
        const choices: Record<string, string> = {};
        if (charFeat.choices && Array.isArray(charFeat.choices)) {
            charFeat.choices.forEach((choiceValue: string, index: number) => {
                if (featChoices[index]) {
                    choices[featChoices[index].flag] = choiceValue;
                }
            });
        }

        // Add each selected spell as an innate spell
        for (const spellChoice of spellChoices) {
            const picked = choices[spellChoice.flag];
            if (!picked) continue;
            // The question saves a slug: the same spell as the registry's _id, so the two sources stay one row
            const spellId = getSpellById(picked) ? picked : getSpellBySlug(picked)?.id ?? picked;

            // For cantrips (level 0 spells), grant unlimited uses (-1)
            // For higher level innate spells (level 1+), grant 1 use per day
            const spellLevel = spellChoice.filter?.level ?? 1;
            const isCantrip = spellLevel === 0;
            const maxUses = isCantrip ? -1 : 1;

            newInnateSpells.push({
                spellId,
                uses: maxUses,
                maxUses: maxUses,
                source: `Feat: ${feat.name}`,
                sourceKey: feat.rawId || feat.id,
                sourceType: 'feat',
            });
        }
    }

    updated.spellcasting.innateSpells = newInnateSpells;

    return updated;
}

/**
 * Calculate additional choices needed for archetype dedication feats
 *
 * This is now a GENERIC system that automatically analyzes all dedication feats
 * by parsing their ActiveEffectLike rules and descriptions.
 *
 * No more hardcoding - this works for ALL dedications including:
 * - Core class dedications (Barbarian, Bard, Champion, Cleric, Druid, Fighter, etc.)
 * - Hybrid class dedications (Magus, Summoner, etc.)
 * - Archetype dedications (Alkenstar Agent, Bright Lion, etc.)
 * - ANY dedication that grants skills with "if already trained" logic
 *
 * The system:
 * 1. Extracts granted skills from ActiveEffectLike rules
 * 2. Parses description for conditional logic patterns
 * 3. Checks character's current skills to determine additional choices needed
 */
export function calculateDedicationAdditionalChoices(
    feat: LoadedFeat,
    character: Character
): FeatChoice[] {
    // Use the generic analyzer system
    return genericCalculateAdditionalChoices(feat, character);
}

/**
 * Check if a feat requires additional choices based on character's current skills
 */
export function needsAdditionalSkillChoice(feat: LoadedFeat, character: Character): boolean {
    const additionalChoices = calculateDedicationAdditionalChoices(feat, character);
    return additionalChoices.length > 0;
}

/**
 * Apply special skills from archetype dedication feats
 * Handles:
 * - Deity skills (Cleric, Champion)
 * - Muse/Order/Instinct skills (Bard, Druid, Barbarian, etc.)
 * - Additional conditional skill choices stored in feat choices
 */
export function applyDeitySkillsFromDedications(character: Character): SkillProficiency[] {
    const updatedSkills = [...(character.skills || [])];

    for (const charFeat of getActiveFeats(character)) {
        // Only process feats at or below current level
        if (charFeat.level > character.level) {
            continue;
        }

        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;

        // Build choices map from feat's choices array
        const choices: Record<string, string> = {};
        if (charFeat.choices && Array.isArray(charFeat.choices)) {
            const featChoices = parseFeatChoices(feat);
            charFeat.choices.forEach((choiceValue: string, index: number) => {
                if (featChoices[index]) {
                    choices[featChoices[index].flag] = choiceValue;
                }
            });
        }

        // Handle deity skills (Cleric, Champion)
        if (feat.name === 'Cleric Dedication' || feat.name === 'Champion Dedication') {
            const deityChoice = choices.deity;
            if (!deityChoice) continue;

            const deity = getDeityById(deityChoice);
            if (!deity?.skill) continue;

            // Apply the deity's skill as trained
            const skillName = deity.skill.name;
            const skillKey = skillName.toLowerCase();
            let skill = updatedSkills.find(s => s.name.toLowerCase() === skillKey);

            if (!skill) {
                skill = {
                    name: skillName,
                    ability: getAbilityForSkill(skillName),
                    proficiency: 'untrained'
                };
                updatedSkills.push(skill);
            }

            // Upgrade to trained if currently untrained
            if (skill.proficiency === 'untrained') {
                skill.proficiency = 'trained';
            }
        }

        // Handle conditional additional skills (from "if already trained, gain additional skill")
        // These are stored with the "additionalSkill" flag in choices
        const additionalSkillChoice = choices.additionalSkill;
        if (additionalSkillChoice) {
            // Find the skill by name
            let skill = updatedSkills.find(s =>
                s.name.toLowerCase() === additionalSkillChoice.toLowerCase() ||
                s.name.toLowerCase() === additionalSkillChoice.toLowerCase().replace(/-/g, ' ')
            );

            if (!skill) {
                // Create new skill entry
                skill = {
                    name: additionalSkillChoice, // Assume it's already the proper name
                    ability: 'int', // Will be corrected by recalculation
                    proficiency: 'untrained'
                };
                updatedSkills.push(skill);
            }

            // Upgrade to trained
            if (skill.proficiency === 'untrained') {
                skill.proficiency = 'trained';
            }
        }
    }

    return updatedSkills;
}

/**
 * Get the ability score associated with a skill
 */
function getAbilityForSkill(skillName: string): AbilityName {
    const skillLower = skillName.toLowerCase();
    const skill = skills.find(s => s.name.toLowerCase() === skillLower);
    return (skill?.ability || 'int') as AbilityName;
}
