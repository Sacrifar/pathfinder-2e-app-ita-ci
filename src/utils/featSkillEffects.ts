/**
 * Feat effects applied by recalculateCharacter: skills from feats and dedications, innate spells.
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { skills } from '../data';
import { compareFeatSlots, getEffectiveFeats } from './featSlotUsage';
import { innateFeatSlot } from './innateRows';
import { isRepeatableFeat } from './repeatableFeat';
import { getFeatById, getSpellById } from '../data/pf2e-loader';
import { getSpellBySlug } from './spellSlug';
import { getDeityById } from '../data/deities';
import type { LoadedFeat } from '../data/pf2e-loader';
import type { SkillProficiency, Character, CharacterFeat, AbilityName } from '../types';
import {
    calculateDedicationAdditionalChoices as genericCalculateAdditionalChoices
} from './dedicationAnalyzer';
import { FeatChoice, parseFeatChoices, fitsCantripChoice, isChoiceOpen } from './featChoiceParsing';
import { getFeatSkillGrantByName, getHeritageSkillGrantByName, grantRankReading, ESOTERIC_LORE_PROGRESSION, UNDEAD_LORE_NAME } from '../data/featSkillGrants';
import { getHeritageById } from '../data/pf2e-loader';
import { getClassNameById } from '../data/classMetadata';
import { getActiveSecondaryClassId } from './secondaryClassView';
import { walkSkillGrant, buildWalkContext, canonicalSkillName } from './featSkillGrantWalk';
import { buildSheetFacts, evaluateRuleNumber, evaluateSheetPredicate, getActiveRules, getClassFeatureRules, resolveSelectionRef } from './activeRules';

/** Class features whose ActiveEffectLike skill-rank upgrades are applied (Inventor: Expert/Master/Legendary Overdrive raise Crafting) */
const RANK_CLASS_FEATURES = new Set(['expert-overdrive', 'master-overdrive', 'legendary-overdrive']);

/**
 * A Dedication without a curated grant whose text gives a replacement («already trained»): its extra picks count only as far
 * as the level plan offers their boxes.
 */
export function hasConditionalSkillPicks(feat: LoadedFeat): boolean {
    return feat.traits.includes('dedication') && !getFeatSkillGrantByName(feat.name) && /already trained/i.test(feat.description ?? '');
}

/**
 * How many of the choices saved after the feat's own ones train a skill. For the Dedications above it is the number of boxes
 * the level plan asks on the same build (the sheet without the feat); undefined = all of them.
 */
function offeredPickCount(character: Character, charFeat: CharacterFeat, feat: LoadedFeat, own: FeatChoice[], without: SkillTimeline['without']): number | undefined {
    if (!without || !hasConditionalSkillPicks(feat)) return undefined;
    const { build, skills: trained } = without(charFeat);
    const owner = { ...character, level: Math.max(1, charFeat.level ?? 1) };
    return genericCalculateAdditionalChoices(feat, { ...build, skills: trained }, owner).filter(c => !own.some(o => o.flag === c.flag)).length;
}

/**
 * The skills the feats train through their own picks, each at the feat's level: the deity of Cleric / Champion Dedication
 * and the extra «already trained, pick another one» skills saved after the feat's ChoiceSet ones.
 */
export function getFeatChoiceTrainings(character: Character, without?: SkillTimeline['without']): SkillTraining[] {
    const trainings: SkillTraining[] = [];
    for (const charFeat of getEffectiveFeats(character)) {
        // Only process feats at or below current level
        if (charFeat.level > character.level) continue;

        // Look up by both id and rawId (UUID)
        const feat = getFeatById(charFeat.featId);
        if (!feat) continue;
        const level = Math.max(1, charFeat.level ?? 1);
        const featChoices = parseFeatChoices(feat);
        const saved = Array.isArray(charFeat.choices) ? charFeat.choices : [];
        const byFlag: Record<string, string> = {};
        saved.forEach((value: string, index: number) => {
            if (featChoices[index]) byFlag[featChoices[index].flag] = value;
        });

        if ((feat.name === 'Cleric Dedication' || feat.name === 'Champion Dedication') && byFlag.deity) {
            const skill = getDeityById(byFlag.deity)?.skill;
            if (skill) trainings.push({ skill: skill.name, level });
        }

        const extra = byFlag.additionalSkill ? [byFlag.additionalSkill] : [];
        // Picks without a ChoiceSet of their own are additional skills. Not for curated grants (data/featSkillGrants.ts,
        // which read their picks themselves) nor Natural Skill (its extra choices are Lore names, see activeRules.ts)
        if (feat.rules && !getFeatSkillGrantByName(feat.name) && feat.id !== 'natural-skill') {
            const after = saved.slice(featChoices.length);
            for (const [key, value] of Object.entries(charFeat.choiceMap ?? {})) {
                const match = /(?:^|_)conditionalSkill_(both|\d+)(?:_(\d+))?$/.exec(key);
                if (!match) continue;
                const index = match[2] ? Number(match[2]) - featChoices.length : Number(match[1]) || 0;
                if (index >= 0) after[index] = value;
            }
            extra.push(...after.slice(0, after.some(Boolean) ? offeredPickCount(character, charFeat, feat, featChoices, without) : undefined));
        }
        for (const value of extra) {
            if (value) trainings.push({ skill: value.charAt(0).toUpperCase() + value.slice(1).toLowerCase(), level });
        }
    }
    return trainings;
}

/**
 * Recalculate all skills by applying effects from all character feats
 * This ensures that only active feat effects are applied
 */
export function recalculateSkillsFromFeats(
    character: Character,
    timeline: SkillTimeline = {}
): SkillProficiency[] {
    return applyFeatSkillGrants(character, character.skills || [], {
        ...timeline,
        trainings: [...(timeline.trainings ?? []), ...getFeatChoiceTrainings(character, timeline.without)],
    });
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
export function storedGrantPicks(charFeat: CharacterFeat, own: Array<{ showWhen?: unknown }>): string[] {
    if (own.some(c => c.showWhen)) {
        const picks: string[] = [];
        let planSaved = false; // an alias with a position: the level plan wrote it, and `choices` keeps the positions
        for (const [key, value] of Object.entries(charFeat.choiceMap ?? {})) {
            const alias = /(?:^|_)grantPick_(\d+)(?:_(\d+))?$/.exec(key);
            if (!alias) continue;
            let slot = Number(alias[1]);
            const position = alias[2] === undefined ? undefined : Number(alias[2]) - own.length;
            // Old saves: every menu of a grant was `grantPick_0`, only its position tells which one it is
            if (slot === 0 && position !== undefined && position > 0) slot = position;
            planSaved ||= position !== undefined;
            picks[slot] = value;
        }
        // …and setting one menu erased the alias of the other: that pick is read by position
        if (planSaved) (charFeat.choices ?? []).slice(own.length).forEach((value, slot) => { picks[slot] ??= value; });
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
export function applyFeatSkillGrants(character: Character, skillsIn: SkillProficiency[], timeline: SkillTimeline = {}): SkillProficiency[] {
    let list = skillsIn.map(s => ({ ...s }));
    // Ranks that arrive at a given level: the timeline's ones, plus what the class Lores and the grants give later on
    const trainings: SkillTraining[] = [...(timeline.trainings ?? [])];
    const train = (level: number) => {
        for (const t of trainings) if (t.level === level) raiseSkill(list, t.skill, t.rank ?? 1);
    };
    // «Already trained» is read on the sheet without the feat (see recalcAbilitiesSkills), as the level plan does; without a
    // timeline, on the ranks reached so far. That sheet is computed only for a grant that reads a rank
    const run = (grant: NonNullable<ReturnType<typeof getFeatSkillGrantByName>>, picks: string[] | undefined, grantingId: string | undefined, level: number, sheetWithout?: () => SheetWithout | undefined) => {
        const owner = { ...character, level };
        const without = grantRankReading(grant) ? sheetWithout?.() : undefined;
        const { ops, later } = walkSkillGrant(grant, buildWalkContext(without?.build ?? owner, without?.skills ?? list, picks, grantingId, owner));
        for (const op of ops) raiseSkill(list, op.skill, op.rank);
        trainings.push(...(later ?? []));
    };

    // Class Lores that are trained at 1st level and grow with level, from either class of a Dual Class character:
    // Esoteric Lore (Thaumaturge, Charisma) and Undead Lore (Necromancer; special Lore for undead and haunts only)
    const classNames = [character.classId, getActiveSecondaryClassId(character)].map(id => (id ? getClassNameById(id) : undefined));
    for (const { className, lore, ability } of GROWING_CLASS_LORES) {
        if (!classNames.includes(className)) continue;
        raiseSkill(list, lore, 1, ability);
        list.find(s => s.name.toLowerCase() === lore.toLowerCase())!.ability = ability;
        for (const [lvl, rank] of ESOTERIC_LORE_PROGRESSION) trainings.push({ skill: lore, level: lvl, rank: GRANT_RANKS.indexOf(rank) });
    }

    // What the character has from the start: 1st-level trainings and the heritage picks
    train(1);
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    const heritageGrant = getHeritageSkillGrantByName(heritage?.name);
    if (heritageGrant) {
        run(heritageGrant, character.heritageGrantPicks, undefined, 1, timeline.beforeHeritage);
    }

    // Then level by level, so that every feat reads the ranks of its own level: the level's trainings, the feats' curated
    // grants and rank rules, then the level's skill increases.
    // «Feat before increase» within a level is the single rule, chosen so that plan, increase menu and sheet agree: Player Core
    // p. 29 lets the player take the steps of a level in any order, and it does not always give the higher rank (an «or another
    // skill, if already expert» feat). A feat that asks for a starting rank (Magical Knowledge) is applied after the increases.
    const levelOf = (level?: number) => Math.max(1, level ?? 1);
    const feats = getEffectiveFeats(character);
    const rules = skillRankRules(character);
    // Rules that follow the level or other ranks are read again at every later level; «already trained» ones only once
    const growing = rules.filter(r => growsWithLevel(r.rule) && !isEnhancementRankRule(r.rule));
    // An Enhancement's ranks («to expert; if already expert, to master») are judged once, where the Enhancement arrives: after that
    // level's grants and before its increases. Whichever of the two is saved, the rank follows what the skill holds there
    const enhancements = rules.filter(r => isEnhancementRankRule(r.rule));
    const judged = new Map<object, number>();
    for (let level = 1; level <= Math.max(1, character.level); level++) {
        const atLevel = { ...character, level };
        if (level > 1) train(level);
        list = applyRuleSkillRanks(atLevel, list, growing.filter(r => levelOf(r.source.level) < level));
        for (const charFeat of feats) {
            if (levelOf(charFeat.level) !== level) continue;
            const feat = getFeatById(charFeat.featId);
            if (!feat) continue;

            const grant = getFeatSkillGrantByName(feat.name);
            if (grant) {
                run(grant, storedGrantPicks(charFeat, parseFeatChoices(feat)), feat.rawId || feat.id, level, () => timeline.without?.(charFeat));
            }

            if (feat.name === 'Assurance') {
                // One Assurance feat per skill: marks the skill (the result is 10 + proficiency bonus, no other modifiers)
                const picked = charFeat.choices?.[0];
                const skill = picked ? list.find(s => s.name.toLowerCase() === canonicalSkillName(picked).toLowerCase()) : undefined;
                if (skill) skill.assuranceRanks = (skill.assuranceRanks ?? 0) + 1;
            }
        }
        list = applyRuleSkillRanks(atLevel, list, [
            ...rules.filter(r => levelOf(r.source.level) === level && !enhancements.includes(r)
                && (level !== timeline.beforeIncreasesOf || !deferSkillUpgrade(r, list, feats))),
            ...enhancements.filter(r => levelOf(r.source.level) <= level),
        ], judged);
        // What this level's increases buy (standard, Custom and bonus ones) counts for the later levels only
        timeline.spend?.(list, level);
    }
    // The increases of the last level can meet a condition too (Loremaster at the level of the legendary increase)
    return applyRuleSkillRanks(character, list, [...growing, ...enhancements], judged);
}

/** A rank that a pick or a progression gives at `level` (never lowers): 1 = trained (default) .. 4 = legendary */
export interface SkillTraining {
    skill: string;
    level: number;
    rank?: number;
}

/** A build without one feat and its skills: what «already trained» is judged on */
export interface SheetWithout {
    build: Character;
    skills: SkillProficiency[];
}

/** What the level-by-level pass of the feat skills takes from the rest of the skill recalculation */
export interface SkillTimeline {
    beforeIncreasesOf?: number;
    /** Spends the skill increases of one level, after that level's feats */
    spend?: (list: SkillProficiency[], level: number) => void;
    /** Ranks not there from the start (Intelligence, kinetic gate, heritage): each one arrives at its level */
    trainings?: SkillTraining[];
    /** The sheet without a feat entry */
    without?: (entry: CharacterFeat) => SheetWithout;
    /** The sheet the heritage picks are judged on */
    beforeHeritage?: () => SheetWithout;
}

/**
 * A rank rule that follows the level or other ranks (a Lore object, a formula on @actor), or waits for a pick a later feat
 * makes (`enhancement:…`: Automaton Lore's Enhancement, chosen by Lesser / Greater Augmentation): read again at every level.
 * No rank rule of the data has a level or feat threshold in its predicate (guarded in skillIncreaseOrder.test.ts).
 */
export function growsWithLevel(rule: { path?: unknown; value?: unknown; predicate?: unknown }): boolean {
    return typeof rule.path === 'string' &&
        (LORE_OBJECT_PATH.test(rule.path) || (typeof rule.value === 'string' && rule.value.includes('@actor.')) || isEnhancementRankRule(rule));
}

const SKILL_RANK_PATH = /^system\.skills\.(.+)\.rank$/;

/** A skill rank that waits for an Automaton Enhancement (`enhancement:…` in its predicate) */
function isEnhancementRankRule(rule: { path?: unknown; predicate?: unknown }): boolean {
    return typeof rule.path === 'string' && SKILL_RANK_PATH.test(rule.path) && JSON.stringify(rule.predicate ?? '').includes('"enhancement:');
}

/** Feats whose rank is temporary (daily preparations): no starting rank for an increase or a feat, applied by recalculateSkills
 * on the final sheet only (Flexible Studies, Player Core 2) */
const TEMPORARY_RANK_FEATS = new Set(['flexible-studies']);

/** The `system.skills.*.rank` rules of the feats and of the few class features that have them */
function skillRankRules(character: Character) {
    return [
        ...getActiveRules(character, ['ActiveEffectLike']).filter(r => r.source.kind === 'feat' && !TEMPORARY_RANK_FEATS.has(r.source.slug)),
        ...getClassFeatureRules(character, ['ActiveEffectLike']).filter(r => RANK_CLASS_FEATURES.has(r.source.slug)),
    ];
}

const RANK_NAMES: SkillProficiency['proficiency'][] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

/** Player Core p. 29: if the skill is still untrained, the increase can train it
 * before every feat taken at this level, including prerequisites of the upgrade.
 * With prior training, the upgrade comes first. A prerequisite that presupposes
 * training but isn't taken at this level cannot use this level's increase. */
function deferSkillUpgrade({ source, rule }: ReturnType<typeof skillRankRules>[number], list: SkillProficiency[], feats: CharacterFeat[]): boolean {
    if (source.kind !== 'feat' || (rule.value !== 2 && rule.value !== 3 && rule.value !== 4) || growsWithLevel(rule)) return false;
    const skill = typeof rule.path === 'string' && SKILL_RANK_PATH.exec(rule.path)?.[1]?.toLowerCase();
    if (!skill) return false;
    const required = RANK_NAMES[rule.value - 1] + ' in ' + skill;
    const prerequisites = getFeatById(source.id)?.prerequisites ?? [];
    if (!prerequisites.some(p => p.toLowerCase() === required)) return false;
    if (rule.value > 2) return true;
    if (list.some(s => s.name.toLowerCase() === skill && s.proficiency !== 'untrained')) return false;
    return prerequisites.every(p => {
        const prerequisite = getFeatById(p.toLowerCase().replace(/\s+/g, '-'));
        if (!prerequisite?.prerequisites.some(other => other.toLowerCase() === required)) return true;
        return feats.some(f => f.level === source.level && getFeatById(f.featId)?.id === prerequisite.id);
    });
}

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
export function applyRuleSkillRanks(character: Character, skillsIn: SkillProficiency[], rules = skillRankRules(character),
    /** The rank each Enhancement rule gives, fixed the first time its predicate passes: expert, or master over an expert */
    judged?: Map<object, number>): SkillProficiency[] {
    const updated = skillsIn.map(s => ({ ...s }));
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
        let rank = Math.max(0, Math.min(4, Math.floor(value)));

        const targetName = def ? def.name : (updated.find(s => [loreName!.toLowerCase(), `${loreName!.toLowerCase()} lore`].includes(s.name.toLowerCase()))?.name ?? loreName!);
        let skill = updated.find(s => s.name.toLowerCase() === targetName.toLowerCase());
        if (!skill) {
            skill = { name: targetName, ability: def ? def.ability : 'int', proficiency: 'untrained' };
            updated.push(skill);
        }
        const current = RANK_NAMES.indexOf(skill.proficiency);
        if (judged && isEnhancementRankRule(rule)) {
            // The saved pick only names the skill: «to expert, or to master if already expert» is read off the skill itself
            if (!judged.has(rule)) judged.set(rule, current >= 2 ? 3 : 2);
            rank = judged.get(rule)!;
        }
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
    if (!character.feats) { // feats-grezzo: solo controllo di presenza della lista, il filtro e' getEffectiveFeats nel ciclo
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

    for (const charFeat of getEffectiveFeats(character).sort(compareFeatSlots)) {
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
            // Basic / Expert / Master Captivator Spellcasting: the later spells of the feat come at the levels its text gives
            if (!picked || !isChoiceOpen(spellChoice, character.level || 1)) continue;
            // The question saves a slug: the same spell as the registry's _id, so the two sources stay one row
            const spellId = getSpellById(picked) ? picked : getSpellBySlug(picked)?.id ?? picked;
            // A 1st-rank spell saved where a cantrip is asked grants nothing (the plan box asks again)
            const traits = getSpellById(spellId)?.traits;
            if (traits && !fitsCantripChoice(spellChoice, traits)) continue;

            // For cantrips (level 0 spells), grant unlimited uses (-1)
            // For higher level innate spells (level 1+), grant 1 use per day
            const spellLevel = spellChoice.filter?.level ?? 1;
            // (a cantrip is at will also when the question asks for «level 1», as the Captivator's does)
            const isCantrip = spellLevel === 0 || !!traits?.includes('cantrip');
            const maxUses = isCantrip ? -1 : 1;

            newInnateSpells.push({
                spellId,
                uses: maxUses,
                maxUses: maxUses,
                source: `Feat: ${feat.name}`,
                sourceKey: feat.rawId || feat.id,
                ...(!isCantrip && isRepeatableFeat(feat) ? { copyKey: innateFeatSlot(charFeat) } : {}),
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

