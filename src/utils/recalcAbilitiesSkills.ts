/**
 * Recalculation steps: ability scores and skill proficiencies.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { abilityScoresBeforeGear } from './abilityScoresBeforeGear';
import { rogueClassKey } from './classKeyAbility';
import { psychicClassBoost, withPsychicMindBoost } from './psychicKeyBoost';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getClassSkillChoice, getClassTrainedSkills, hasBackgroundClassOverlap } from './classTrainedSkills';
import { Character, CharacterFeat, SkillProficiency } from '../types';
import { classes, skills } from '../data';
import { applyChampionDivineSkill } from './championFeatEffects';
import { evaluateLoreRank, recalculateSkillsFromFeats, type SheetWithout, type SkillTraining } from './featSkillEffects';
import { getHeritageById, getFeatById } from '../data/pf2e-loader';
import { armorStepOrder, getEffectiveFeats } from './featSlotUsage';
import { resolveHeritageSkillRanks, resolveLoreSkills, normalizeLoreName, savedSkillName, classLoreRank, rankToProficiency, maxProficiency, type FoundryRule } from './ancestryBackgroundEffects';
import { getAllKineticistJunctionSkills } from '../data/classFeatures';
import { resolveBackgroundSkillChoice } from './characterChoices';
import { getBackgroundPickedSkills, getHeritageSkillPick } from './backgroundPickedSkills';
import { getBoostBackground } from './backgroundBoosts';
import { backgroundBoostRule } from './backgroundBoostRule';
import { getLoreContext, getSecondClassLore, increasedRow, loreKey, ownedLoreKeys } from './loreSources';
import { getCharacterSkillIncreaseLevels } from './levelingSchedule';
import { apparitionLoreProficiency, getApparitionLoreProficiencies } from './animistApparitionCasting';
import { getDedicationApparition } from './animistApparitions';
import { getFixedRankLores, hasFixedRankLore, increaseCounts, type SkillBeforeIncrease } from './fixedRankLores';
import { applyApexItem } from './equipmentRules';
import { hasStanceCard } from './stanceState';
import { getThaumaturgicSkillIncreases, getThaumaturgicPicksBefore } from './thaumaturgeImplement';
import { getTomeSkillRanks } from './tomeSkillRanks';
import { applyMagicalKnowledgeRanks, isMagicalKnowledge } from './magicalKnowledge';
import { getStylishTricksIncreases, getStylishTricksPicksBefore } from './swashbucklerStylishTricks';
import { hasOfficersMedicalTraining } from './commanderSimpleFeats';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';
import { applyClericDivineSkill } from './clericDivineFont';
import { getSecondClassTrainedSkills } from './secondClassSkills';
import { hasClassFeatureOf } from './classFeatureOf';
import { getFeatSkillGrantByName, grantRankReading } from '../data/featSkillGrants';
import { buildWalkContext, isGrantLoreChoice, quahTraining } from './featSkillGrantWalk';
import { applyCustomProficiencies } from './customEffects';
import { withValidFeats } from './ignoredFeats';
import { getAbilityModifier } from './abilityModifier';

/** Training before this junction: later choices must never consume its replacement grant. */
export function getKineticistJunctionSkillTraining(character: Character, level: number) {
    const junction = character.kineticistJunctions?.[level];
    if (junction?.choice !== 'expand_the_portal' || !junction.junctionIds?.some(id => id.endsWith('_gate_skill_junction'))) return undefined;
    const skill = getAllKineticistJunctionSkills({ level, kineticistJunctions: { [level]: junction } })[0];
    if (!skill) return undefined;
    // Recursion only visits earlier thresholds, so each snapshot excludes its own grant.
    const earlierJunctions = { ...character.kineticistJunctions };
    for (const key of Object.keys(earlierJunctions)) {
        if (key !== 'baseJunctions' && Number(key) >= level) delete earlierJunctions[Number(key)];
    }
    const before = recalculateSkills({ ...character, level, kineticistJunctions: earlierJunctions,
        skillIncreases: Object.fromEntries(Object.entries(character.skillIncreases || {}).filter(([key]) => Number(key) < level)),
        // feats-grezzo: istantanea del personaggio senza le concessioni di giunzione di livello pari o superiore; l'insieme resta quello del chiamante (gia' filtrato dal ricalcolo)
        feats: character.feats.filter(f => !f.grantedBy?.startsWith('kineticist-junction-')
            || Number(f.grantedBy.slice('kineticist-junction-'.length)) < level),
    }).skills;
    return { skill, overlap: before.some(s => s.name === skill && s.proficiency !== 'untrained'),
        trainedSkills: before.filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase()),
        options: before.filter(s => s.proficiency === 'untrained' && s.name !== 'Lore') };
}

/**
 * Recalculate ability scores from ancestry, background, class, and level
 */
export function recalculateAbilityScores(character: Character): Character {
    const abilityBoosts = withPsychicMindBoost(character, character.psychicSubconsciousMind);
    const scores = abilityScoresBeforeGear(character, rogueClassKey(character));
    const abilityScores = applyApexItem(scores, character).scores;
    if (hasStanceCard(character, 'assume-earths-mantle')) {
        // The mantle and an apex item both grant an item bonus. Compare both to the score before gear.
        const str = Math.max(abilityScores.str, scores.str < 18 ? 18 : scores.str + 2);
        return { ...character, abilityBoosts, abilityScores: { ...abilityScores, str } };
    }
    return { ...character, abilityBoosts, abilityScores };
}

/**
 * Skills the level-up Intelligence boosts of `level` let the character train (Player Core: "if an attribute boost
 * increases your Intelligence modifier, you can become trained in an additional skill and language").
 * A boost at 18+ is a "half" boost (+1): the modifier only rises on every second one, so it grants a skill only then.
 * Counted as the modifier gain between the scores before and after this level's boosts (gear/apex items ignored).
 */
export function getIntBonusSkillSlots(character: Character, level: number): number {
    if (level <= 1) return 0;
    const intBoosts = (character.abilityBoosts?.levelUp?.[level] ?? []).filter(b => b === 'int').length;
    if (intBoosts === 0) return 0;
    const base = { ...character, equipment: [] };
    const before = recalculateAbilityScores({ ...base, level: level - 1 }).abilityScores.int;
    const after = recalculateAbilityScores({ ...base, level }).abilityScores.int;
    return Math.max(0, getAbilityModifier(after) - getAbilityModifier(before));
}

/**
 * How many saved Intelligence picks of `level` a confirmation keeps: those paid now or with Gradual Ability Boosts switched the
 * other way. A pick that only the dormant boosts pay (the variant off: a gradual level, or a later level whose 18+ step depends on
 * one) stays saved and counts again with the variant back on (builder invariant); the recalculation applies only the paid ones
 * (getIntBonusSkillSlots). One no rule pays goes.
 */
export function getKeptIntBonusSlots(character: Character, level: number): number {
    const eitherVariant = (c: Character) => {
        const other = { ...c, variantRules: { ...c.variantRules, gradualAbilityBoosts: !c.variantRules?.gradualAbilityBoosts } };
        return Math.max(getIntBonusSkillSlots(c, level), getIntBonusSkillSlots(other, level));
    };
    if (!character.abilityBoosts?.levelUp?.[level]?.includes('int')) return 0;
    // At 18+ a different mind, sign or deity can move the modifier gain to another level.
    // Keep the pick for either starting Int, but only the actual choices grant training.
    const eitherMind = (c: Character) => {
        const slots = eitherVariant(c);
        const mind = psychicClassBoost(c);
        if (mind === undefined) return slots;
        return Math.max(slots, eitherVariant({ ...c, psychicSubconsciousMind: mind === 'int' ? undefined : 'gathered-lore' }));
    };
    const slots = eitherMind(character);
    const [first, second] = character.abilityBoosts.background ?? [];
    if (slots || first !== 'int' || !second || second === first) return slots;
    const rule = backgroundBoostRule(character.backgroundId);
    if (!rule || rule === 'The Hunted') return slots;
    // With neither pick eligible only the second survives. With no constraint both count.
    const both = { ...character, backgroundChoice: undefined, backgroundChoices: undefined, deityId: undefined };
    const freeOnly = { ...character, abilityBoosts: { ...character.abilityBoosts, background: [second] } };
    return Math.max(eitherMind(both), eitherMind(freeOnly));
}

/**
 * Recalculate all skills including:
 * - Class trained skills
 * - Background trained skills
 * - Feat effects
 * - Skill increases from level-ups
 */
/*
 * «Already trained», ONE criterion for the sheet and the level plan: a feat of level L is judged on the sheet WITHOUT it (and
 * without what it grants), at level L, before the skill increase of L (after it for Magical Knowledge). Whatever else arrives
 * at L or below counts, in any order; what comes later does not.
 * One exception, or two feats of a level would each find a skill «already trained» thanks to the other: the feats of one level
 * with a curated grant are judged in a fixed order, and none sees the ones after it. First those that only give fixed ranks,
 * then those whose rank depends on the one the character has («trained, or expert if already trained»), last those that give a
 * pick instead («if already trained, another skill»); in the list order within each group.
 */

/** The group of a feat's curated grant in that order. Without a grant only a Dedication whose text says «already trained» has
 * one, that of the picks: two of them at one level would each see the other. The test is on those words only: it expects a
 * replacement («another skill») and would also take «or expert if already trained». Captivator and Marshal, which say that, have
 * a grant with no steps marked `readsRank` (second group): their menu offers the rank that follows from the sheet. */
function judgingGroup(entry: CharacterFeat): number | undefined {
    const feat = getFeatById(entry.featId);
    const grant = getFeatSkillGrantByName(feat?.name);
    if (grant) return grantRankReading(grant);
    return feat?.traits.includes('dedication') && /already trained/i.test(feat.description ?? '') ? 2 : undefined;
}

/**
 * The build that criterion judges the feat `entry` on (the level plan recalculates it too). `atLeast` raises that level when
 * what the feat reads comes later than its slot (an Augmentation of a feat taken higher up).
 */
export function characterWithoutEntry(character: Character, entry: CharacterFeat, atLeast = 1): Character {
    const feat = getFeatById(entry.featId);
    const level = Math.max(atLeast, entry.level ?? 1);
    // An upgrade can use a rank gained by the skill increase of this very level.
    const upgrades = feat && (isMagicalKnowledge(feat) || ['skill-mastery', 'mortal-possibility', "officer's-education"].includes(feat.id));
    const increasesBelow = upgrades ? level + 1 : level;
    const before = <T,>(byLevel?: Record<number, T>) => byLevel && Object.fromEntries(Object.entries(byLevel).filter(([l]) => Number(l) < increasesBelow)) as Record<number, T>;
    const feats = character.feats ?? []; // feats-grezzo: build ipotetica, la filtra il ricalcolo
    const group = judgingGroup(entry);
    const armorStep = armorStepOrder(entry);
    const index = feats.indexOf(entry);
    const judgedLater = (f: CharacterFeat, i: number) => {
        if (armorStep && f.level === level) return armorStepOrder(f) > armorStep;
        const other = Math.max(1, f.level ?? 1) === level ? judgingGroup(f) : undefined;
        return group !== undefined && other !== undefined && (other > group || (other === group && i > index));
    };
    // feats-grezzo: build ipotetica, l'indice conta sull'elenco intero
    const gone = new Set([entry, ...feats.filter(judgedLater)]);
    const ids = [...gone].flatMap(f => { const def = getFeatById(f.featId); return def ? [def.id, def.rawId] : []; });
    // Only what is there at this level: so the build is the same from any build it is asked from
    // feats-grezzo: build ipotetica, la filtra il ricalcolo
    const rest = feats.filter(f => !gone.has(f) && Math.max(1, f.level ?? 1) <= level && !(f.grantedBy && ids.includes(f.grantedBy)));
    // Quah Bond is also judged without the apparition attunement.
    const permanent = feat?.id === 'quah-bond';
    // Every feat is judged without the daily preparations' temporary ranks (Flexible Studies, the Tome): they are no prerequisite
    // for a permanent option (Player Core 2 and Dark Archive Remastered), so a feat's «if already trained» never reads them
    return withoutTemporaryPreparations({
        ...character, level,
        // Otherwise the plan's recalculation grants this very dedication again.
        ...(entry.grantedBy === 'eldritch-trickster' ? { eldritchTricksterArchetype: undefined } : {}),
        skillIncreases: before(character.skillIncreases) ?? {}, extraSkillIncreaseChoices: before(character.extraSkillIncreaseChoices),
        swashbucklerStylishTricks: getStylishTricksPicksBefore(character, increasesBelow),
        animistApparitions: permanent ? undefined : character.animistApparitions,
        thaumaturgeImplements: getThaumaturgicPicksBefore(character, increasesBelow),
        // (a feat without _id must not take away the entries without grantedBy)
        feats: permanent ? rest.map(f => getFeatById(f.featId)?.id === 'animist-dedication' && f.choiceMap?.apparitionAttunement
            ? { ...f, choiceMap: { ...f.choiceMap, apparitionAttunement: 'none' } } : f) : rest,
    });
}

const isFlexibleStudies = (f: CharacterFeat) => f.featId === 'flexible-studies' || getFeatById(f.featId)?.id === 'flexible-studies';

/** The build without the daily preparations' temporary skill ranks (Flexible Studies, the Tome's skills); the same object when it has none */
export function withoutTemporaryPreparations(character: Character): Character {
    // feats-grezzo: build ipotetica, solo le voci di Studi Flessibili escono
    const flexible = (character.feats ?? []).some(isFlexibleStudies);
    const tome = !!character.thaumaturgeImplements?.tomeSkills?.length;
    if (!flexible && !tome) return character;
    return {
        ...character,
        // feats-grezzo: build ipotetica, la filtra il ricalcolo
        feats: flexible ? character.feats.filter(f => !isFlexibleStudies(f)) : character.feats,
        thaumaturgeImplements: tome ? { ...character.thaumaturgeImplements!, tomeSkills: [] } : character.thaumaturgeImplements,
    };
}

const permanentRanksCache = new WeakMap<Character, Character>();

/**
 * The sheet with the permanent rank of the skills the daily preparations raise for the day (Flexible Studies, the Tome), and of the
 * Lores that follow the rank of one of them (Gossip Lore, expert for who is legendary in Society): what feat
 * prerequisites read (Player Core 2 and Dark Archive Remastered: a temporary rank is no prerequisite for a feat). Feats and every
 * other skill stay as they are; the same object when there are no such preparations.
 */
export function withPermanentSkillRanks(character: Character): Character {
    const build = withoutTemporaryPreparations(character);
    if (build === character) return character;
    // Same view for the same sheet: one skill recalculation, and the prerequisite caches keyed by the character keep working
    const cached = permanentRanksCache.get(character);
    if (cached) return cached;
    const temporary = new Set([
        // feats-grezzo: un talento inattivo non ha alzato il grado, e rimettere il permanente non cambia nulla
        ...character.feats.filter(f => isFlexibleStudies(f) && f.level <= character.level).map(f => f.choiceMap?.flexibleStudies?.toLowerCase()),
        ...getTomeSkillRanks(character).map(r => r.skill.toLowerCase()),
    ].filter((s): s is string => !!s));
    let view = character;
    if (temporary.size > 0) {
        // Bardic Lore, Gossip Lore...: expert for the day too, while the preparations make their skill legendary
        for (const { name } of getFixedRankLores(character)) temporary.add(name.toLowerCase());
        const valid = withValidFeats(build);
        const permanent = applyCustomProficiencies({ ...valid, skills: recalculateSkills(valid).skills }).skills;
        view = {
            ...character,
            skills: character.skills.map(s => temporary.has(s.name.toLowerCase())
                ? { ...s, proficiency: permanent.find(p => p.name.toLowerCase() === s.name.toLowerCase())?.proficiency ?? 'untrained' } : s),
        };
    }
    permanentRanksCache.set(character, view);
    return view;
}

/** The same for the heritage's own picks: given at 1st level, before the feats and the increases (the overlap bonus stays) */
export function characterBeforeHeritage(character: Character): Character {
    const bonusSkill = character.skillIncreases?.[0];
    return { ...character, level: 1, heritageId: '', heritageGrantPicks: undefined, feats: [],
        skillIncreases: bonusSkill ? { 0: bonusSkill } : {}, extraSkillIncreaseChoices: {} };
}

/**
 * The sheets without each feat (and before the heritage), shared by the nested recalculations and by those the level plan makes
 * of one character; a sheet serves only a request for a build with the same feats (sameFeats), so a feat has one for each
 * such build. Without sharing, every grant feat would double the work. Never keep one beyond the character it was made for.
 */
export type SkillBaselines = Pick<Map<CharacterFeat | 'heritage', SheetWithout[]>, 'get' | 'set'>;
export const newSkillBaselines = (): SkillBaselines => new Map();
/** Same entries, same order: what a build taken from one character can differ in (level and increases follow the judged feat) */
// feats-grezzo: confronta due build ipotetiche voce per voce, non decide se un talento è posseduto
const sameFeats = (a: Character, b: Character) => a.feats.length === b.feats.length && a.feats.every((f, i) => f === b.feats[i]);

/** `trainedByIncrease` collects (lowercase) the skills an applied increase took from untrained to trained */
export function recalculateSkills(character: Character, { beforeIncreasesOf, baselines = newSkillBaselines(), trainedByIncrease }: { beforeIncreasesOf?: number; baselines?: SkillBaselines; trainedByIncrease?: Set<string> } = {}): Character {
    const updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);
    const backgroundData = getBoostBackground(character.backgroundId);

    // Start with all skills as untrained
    const skillMap = new Map<string, SkillProficiency>();
    // Ranks that arrive at a given level (Intelligence, kinetic gate, heritage): given by the level-by-level pass below, so
    // that neither the feats nor the skill increases of earlier levels see them
    const trainings: SkillTraining[] = [];
    /** A Lore the character does not have yet takes its place on the sheet now, untrained until its level */
    const addLore = (name: string) => {
        if (!skillMap.has(name.toLowerCase())) skillMap.set(name.toLowerCase(), { name, ability: 'int', proficiency: 'untrained' });
    };

    for (const skill of skills) {
        // Lore is a choice/category label; only named Lore grants are character skills.
        if (skill.id === 'lore') continue;
        skillMap.set(skill.name.toLowerCase(), {
            name: skill.name,
            ability: skill.ability,
            proficiency: 'untrained' as const,
        });
    }

    // Apply class trained skills
    if (classData?.trainedSkills) {
        for (const skillName of getClassTrainedSkills(classData, character)) {
            const skillKey = skillName.toLowerCase();
            const skill = skillMap.get(skillKey);
            if (skill) {
                skill.proficiency = 'trained';
            }
        }
    }

    // Apply the class's level-1 skill choice (Fighter: Acrobatics or Athletics, Animist: Nature or Occultism)
    const classChoice = getClassSkillChoice(classData, character).selected;
    if (classChoice) {
        const skill = skillMap.get(classChoice.toLowerCase());
        if (skill) skill.proficiency = 'trained';
    }

    // Skills trained by the class specialization (Swashbuckler style, Rogue racket, Investigator methodology); with Dual Class also every
    // skill the second class trains for free (GMG p. 192: «apply the skills automatically granted by each class»)
    for (const skillName of [...getSpecializationTrainedSkills(character), ...getBloodlineTrainedSkills(character, { classOnly: true }), ...getEpithetTrainedSkills(character), ...getSecondClassTrainedSkills(character)]) {
        // A named Lore (Oracle's Lore mystery) is not in the base list: it takes its place, once for all its sources
        if (/\slore$/i.test(skillName)) addLore(skillName);
        const skill = skillMap.get(skillName.toLowerCase());
        if (skill && skill.proficiency === 'untrained') skill.proficiency = 'trained';
    }

    // Apply background trained skills
    if (backgroundData?.trainedSkills) {
        for (const skillName of backgroundData.trainedSkills) {
            const skillKey = skillName.toLowerCase();
            const skill = skillMap.get(skillKey);
            if (skill) {
                skill.proficiency = 'trained';
            }
        }
    }

    // Background skill ChoiceSet (e.g. Martial Disciple: Acrobatics or Athletics)
    const bgSkillChoice = resolveBackgroundSkillChoice((backgroundData as { skillChoices?: string[] } | undefined)?.skillChoices, character.backgroundSkillChoice);
    if (bgSkillChoice) {
        const skill = skillMap.get(bgSkillChoice);
        if (skill && skill.proficiency === 'untrained') skill.proficiency = 'trained';
    }

    // The skill picked through another ChoiceSet of the background (Mechanical Symbiosis, Beast Seeker…)
    for (const { skill: key, rank } of getBackgroundPickedSkills(character)) {
        const skill = skillMap.get(key);
        if (skill) skill.proficiency = maxProficiency(skill.proficiency, rankToProficiency(rank));
    }

    // Apply bonus skill from overlap (skillIncreases[0]), only while the background really overlaps the class skills
    // of this character (a Vindicator does not train Nature: the stored pick stays dormant, not applied)
    if (character.skillIncreases?.[0] && hasBackgroundClassOverlap(classData, character, backgroundData?.trainedSkills)) {
        const bonusSkill = character.skillIncreases[0].toLowerCase();
        const skill = skillMap.get(bonusSkill);
        if (skill) {
            skill.proficiency = 'trained';
        }
    }

    // Apply level 1 manual skill training selections (from SkillTrainingModal)
    // Use manualSkillTraining array which stores just the skill NAMES (not calculated proficiencies)
    if (character.manualSkillTraining && character.manualSkillTraining.length > 0) {
        for (const skillName of character.manualSkillTraining) {
            const skillKey = skillName.toLowerCase();
            const skill = skillMap.get(skillKey);
            // Set to trained if currently untrained
            if (skill && skill.proficiency === 'untrained') {
                skill.proficiency = 'trained';
            }
        }
    }

    // Apply INT bonus skills (from Intelligence increases at various levels)
    if (character.intBonusSkills) {
        for (const [levelStr, skillNames] of Object.entries(character.intBonusSkills)) {
            const level = parseInt(levelStr);
            // Only apply INT bonus skills for levels the character has reached
            if (level <= character.level && Array.isArray(skillNames)) {
                // Only the picks the Intelligence modifier gain of that level pays for (a half boost at 18+ gives none)
                for (const skillName of skillNames.slice(0, getIntBonusSkillSlots(character, level))) {
                    const skillKey = skillName.toLowerCase();
                    const skill = skillMap.get(skillKey);
                    if (skill) {
                        trainings.push({ skill: skill.name, level });
                    } else if (skillKey !== 'lore') {
                        // A named Lore ("Terrain Lore"): not in the base skill list
                        const lore = normalizeLoreName(skillName);
                        if (lore && lore.toLowerCase() !== 'lore') {
                            addLore(lore);
                            trainings.push({ skill: lore, level });
                        }
                    }
                }
            }
        }
    }

    // A skill junction trains its listed skill, or another untrained skill on overlap.
    for (const level of KINETICIST_GATES_THRESHOLD_LEVELS.filter(l => l <= character.level)) {
        const training = getKineticistJunctionSkillTraining(character, level);
        if (!training) continue;
        const chosen = character.kineticistJunctions?.[level]?.skillChoice;
        // Saved as «Lore: X»: on the sheet it is the row «X Lore», the same one a background or an increase gives
        const named = chosen?.startsWith('Lore: ') ? normalizeLoreName(chosen.slice(6)) : '';
        const lore = named && named !== 'Lore' && !training.trainedSkills.includes(named.toLowerCase()) ? named : undefined;
        const name = training.overlap ? training.options.find(s => s.name === chosen)?.name || lore : training.skill;
        if (name && lore === name) addLore(name);
        const skill = name ? skillMap.get(name.toLowerCase()) : undefined;
        if (skill) trainings.push({ skill: skill.name, level });
    }

    // Heritage skill effects (e.g. Skilled Human: chosen skill trained, expert at level 5), each rank from its level
    const heritageRules = (character.heritageId ? getHeritageById(character.heritageId)?.rules : undefined) as FoundryRule[] | undefined;
    for (let level = 1; level <= Math.max(1, character.level); level++) {
        for (const { skill: skillKey, rank } of resolveHeritageSkillRanks(heritageRules, level, getHeritageSkillPick(character))) {
            if (skillMap.has(skillKey)) trainings.push({ skill: skillKey, level, rank });
        }
    }

    // Lore skills: background lore + Additional Lore feats
    // A granted subject follows the parent's open picks. A saved duplicate
    // stays in the plan, but cannot advance the parent's training.
    const acceptsLore = (entry: CharacterFeat, name: string) => !isGrantLoreChoice(entry)
        || !ownedLoreKeys(sheetWithout(entry, () => characterWithoutEntry(character, entry)).skills).has(loreKey(name));
    for (const lore of resolveLoreSkills(character, getLoreContext(character), acceptsLore)) {
        const key = lore.name.toLowerCase();
        const existing = skillMap.get(key);
        if (existing) existing.proficiency = maxProficiency(existing.proficiency, lore.proficiency);
        else skillMap.set(key, lore);
    }

    // Dual Class: the second class's fixed Lore (Commander: Warfare Lore), at the same rank it has for that class
    const secondClassLore = getSecondClassLore(character);
    const secondLoreName = secondClassLore ? normalizeLoreName(secondClassLore) : '';
    if (secondClassLore && secondLoreName) {
        const lore: SkillProficiency = { name: secondLoreName, ability: 'int', proficiency: classLoreRank(character, secondClassLore) };
        const existing = skillMap.get(secondLoreName.toLowerCase());
        if (existing) existing.proficiency = maxProficiency(existing.proficiency, lore.proficiency);
        else skillMap.set(secondLoreName.toLowerCase(), lore);
    }

    // Convert map back to array
    updated.skills = Array.from(skillMap.values());

    // Cleric class: the deity's divine skill is trained
    // (also as the second class: «the skills automatically granted by each class», GMG p. 192)
    // Before the feats, so that «already trained, pick another one» (Champion / Cleric Dedication) sees it
    updated.skills = applyClericDivineSkill(updated, hasClassFeatureOf(updated, 'Cleric'));

    // Champion class: the deity's divine skill is trained
    if (hasClassFeatureOf(updated, 'Champion')) updated.skills = applyChampionDivineSkill(updated);

    // Skill increases from level-ups, spent level by level together with the feat effects (below), so that a feat reads the
    // ranks of its own level and an earlier increase does not add up on top of the rank a later feat gives
    const PROFICIENCY_ORDER = ['untrained', 'trained', 'expert', 'master', 'legendary'] as const;
    const skillIncreaseLevels = getCharacterSkillIncreaseLevels(character);

    // Both the preview and the increase start a new named Lore at untrained.
    const skillForIncrease = (list: SkillProficiency[], skillName: string) => {
        let skill = increasedRow(list, skillName);
        if (!skill) {
            // An increase can train a new Lore: it is there from this level, and a later feat finds it trained
            if (!/\slore$/i.test(skillName)) return;
            skill = { name: skillName, ability: 'int', proficiency: 'untrained' };
            list.push(skill);
        }
        return skill;
    };

    const increaseSkill = (list: SkillProficiency[], saved: string, level: number) => {
        // Bardic Lore and the like rise only as their feat says: an increase saved on them is as if never made
        if (!increaseCounts(character, saved, () => list)) return;
        // A saved increase can hold the Italian name of a Lore («Spionaggio Lore»): the same row as its English name
        const skill = skillForIncrease(list, savedSkillName(saved));
        if (!skill) return;
        const currentIdx = PROFICIENCY_ORDER.indexOf(skill.proficiency);
        if (currentIdx === 0) trainedByIncrease?.add(skill.name.toLowerCase());
        // PF2e Remaster: Skill increases can be used to become Trained or to upgrade Trained → Expert → Master → Legendary
        let maxIdx = 2; // expert by default
        if (level >= 15) maxIdx = 4; // legendary
        else if (level >= 7) maxIdx = 3; // master
        if (currentIdx < maxIdx && currentIdx < PROFICIENCY_ORDER.length - 1) {
            skill.proficiency = PROFICIENCY_ORDER[currentIdx + 1];
        }
    };

    // Thaumaturgic Expertise / Mastery: one extra skill increase each (Arcana, Nature, Occultism, Religion), same limits as a normal increase
    // Swashbuckler Stylish Tricks (3rd / 7th / 15th): one extra skill increase each, Acrobatics or the style skill, same limits as a normal increase
    const bonusIncreases = [...getThaumaturgicSkillIncreases(updated), ...getStylishTricksIncreases(updated)];
    const spendIncreases = (list: SkillProficiency[], level: number) => {
        const extraCount = character.extraSkillIncreases?.[level] ?? 0;
        // Chronological: the level's standard increase first, then its Custom ones (extra increases, same rank limits)
        const names = [
            ...(skillIncreaseLevels.includes(level) ? [character.skillIncreases?.[level]] : []),
            ...Array.from({ length: extraCount }, (_, i) => character.extraSkillIncreaseChoices?.[level]?.[i]),
            ...bonusIncreases.filter(b => b.level === level).map(b => b.skill),
        ];
        for (const name of names) if (name) increaseSkill(list, name, level);
        // Magical Knowledge (expert -> master, trained -> expert) reads the ranks reached after the increases of its level
        if (beforeIncreasesOf === undefined || level < beforeIncreasesOf) applyMagicalKnowledgeRanks(updated, list, level);
    };

    // Apply feat effects (this may upgrade skills, e.g., Herbalism Dedication -> Nature Expert), level by level with the increases
    function sheetWithout(key: CharacterFeat | 'heritage', hypothetical: () => Character): SheetWithout {
        // Reused only for the very same feats: the plan also asks from builds without a feat that has no curated grant, and
        // those lack a feat of the level that the build asked from the whole sheet keeps
        const build = hypothetical();
        const known = baselines.get(key) ?? [];
        let sheet = known.find(s => sameFeats(s.build, build));
        if (!sheet) {
            // With the Custom Pack's trained skills, as the level plan (a full recalculation) sees the same build
            sheet = { build, skills: applyCustomProficiencies({ ...build, skills: recalculateSkills(build, { baselines }).skills }).skills };
            baselines.set(key, [...known, sheet]);
        }
        return sheet;
    }
    // Quah Bond grants Assurance in the skill actually trained. Revisit the same baseline on every
    // recalculation: an earlier training can appear or disappear without an edit to the feat itself.
    const effective = getEffectiveFeats(updated);
    const granted = effective.filter(f => f.grantedBy && getFeatById(f.grantedBy)?.id === 'quah-bond' && getFeatById(f.featId)?.id === 'assurance');
    if (granted.length) {
        const bond = effective.find(f => getFeatById(f.featId)?.id === 'quah-bond');
        const child = granted.find(f => f.level === bond?.level && f.choiceParentId === bond?.planChoiceId)
            ?? granted.find(f => f.level === bond?.level);
        let value: string | undefined;
        if (bond && child) {
            const before = sheetWithout(bond, () => characterWithoutEntry(character, bond));
            const ctx = buildWalkContext(before.build, before.skills, bond.choices, bond.featId, updated);
            const { skill } = quahTraining(ctx);
            // Assurance may precede the grant in a save. Reserve the row, leaving the rank to the timeline.
            if (skill?.endsWith(' Lore')) skillForIncrease(updated.skills, skill);
            value = skill?.toLowerCase();
        }
        // feats-grezzo: aggiorna in posizione solo la copia concessa, lasciando intatte le altre.
        updated.feats = updated.feats.map(f => {
            if (!granted.includes(f)) return f;
            if (!value || f !== child) return { ...f, choices: undefined, choiceMap: undefined };
            return { ...f, choices: [value], choiceMap: { assurance_assurance_0: value } };
        });
    }
    updated.skills = recalculateSkillsFromFeats(updated, {
        spend: spendIncreases, trainings, beforeIncreasesOf,
        without: entry => sheetWithout(entry, () => characterWithoutEntry(character, entry)),
        beforeHeritage: () => sheetWithout('heritage', () => characterBeforeHeritage(character)),
    });

    // Commander - Officer's Medical Training: «can use your Intelligence modifier in place of your Wisdom modifier» for Medicine: the
    // better of the two (Wisdom when Intelligence is not higher), never worse than the normal Wisdom check
    if (hasOfficersMedicalTraining(updated) && updated.abilityScores.int > updated.abilityScores.wis) {
        updated.skills = updated.skills.map(s => s.name.toLowerCase() === 'medicine' ? { ...s, ability: 'int' as const } : s);
    }

    // Offer attuned Lores in the preview, but apply their temporary ranks only on the final sheet.
    const apparitionLores = getApparitionLoreProficiencies(character);
    const attuned = getDedicationApparition(character, true);
    if (attuned) {
        const proficiency = apparitionLoreProficiency(character.level);
        for (const name of attuned.loreSkills) apparitionLores.push({ name, ability: 'int', proficiency });
    }
    for (const lore of apparitionLores) {
        const skill = skillForIncrease(updated.skills, lore.name);
        if (skill && beforeIncreasesOf === undefined) skill.proficiency = maxProficiency(skill.proficiency, lore.proficiency);
    }

    // Flexible Studies (Investigator): the skill crammed during daily preparations is temporarily trained. Only on the final sheet,
    // after the skill increases and the feats: the temporary rank is no prerequisite for permanent options such as a skill increase
    // (Player Core 2, Flexible Studies), so it is never the starting rank of an increase nor in the view before one
    if (beforeIncreasesOf === undefined) {
        for (const cf of getEffectiveFeats(character)) {
            const pick = cf.choiceMap?.flexibleStudies?.toLowerCase();
            if (!pick || cf.level > character.level || (cf.featId !== 'flexible-studies' && getFeatById(cf.featId)?.id !== 'flexible-studies')) continue;
            const skill = updated.skills.find(s => s.name.toLowerCase() === pick);
            if (skill && skill.proficiency === 'untrained') skill.proficiency = 'trained';
        }
    }

    // Thaumaturge Tome: temporary proficiencies chosen at the daily preparations (upgrade only, applied last). Only on the final
    // sheet, like Flexible Studies: no prerequisite for a skill increase (Dark Archive Remastered, Tome), so not in the view before one
    if (beforeIncreasesOf === undefined) {
        for (const { skill: name, proficiency } of getTomeSkillRanks(updated)) {
            const skill = updated.skills.find(s => s.name.toLowerCase() === name.toLowerCase());
            if (skill) skill.proficiency = maxProficiency(skill.proficiency, proficiency);
        }
    }

    // Bardic Lore, Gossip Lore...: last, exactly the rank of their feat's rule on the final skills (Bardic: expert only for who is
    // legendary in Occultism), whatever else named the same Lore
    updated.skills = withFixedLoreRanks(updated);

    return updated;
}

function withFixedLoreRanks(character: Character): SkillProficiency[] {
    let list = character.skills;
    for (const { name, feat } of getFixedRankLores(character)) {
        const rule = getFeatById(feat)?.rules?.find(r => r.key === 'ActiveEffectLike' && r.path === `system.skills.${name.toLowerCase().replaceAll(' ', '-')}`);
        const rank = evaluateLoreRank((rule?.value as { rank?: unknown } | undefined)?.rank, character);
        if (rank === undefined) continue;
        const proficiency = rankToProficiency(rank);
        const isThis = (s: SkillProficiency) => loreKey(s.name) === loreKey(name);
        list = list.some(isThis) ? list.map(s => (isThis(s) ? { ...s, proficiency } : s)) : [...list, { name, ability: 'int', proficiency }];
    }
    return list;
}

/**
 * Skill proficiencies as they stand just BEFORE the skill increase of `level` is applied:
 * only increases from earlier levels (and the level-0 overlap bonus) count, and only
 * level-based effects up to `level` apply. Used to re-open an earlier Skill Increase slot
 * without computing from the final state of the character.
 * The Lores whose rank only their feat sets are marked `fixedRank`, also when that feat comes after the slot: the increase would
 * have no effect on the sheet of today.
 */
export function getSkillProficienciesBeforeIncrease(character: Character, level: number, extraIndex?: number): SkillBeforeIncrease[] {
    const isExtra = extraIndex !== undefined;
    const earlier: Record<number, string> = {};
    for (const [lvl, name] of Object.entries(character.skillIncreases || {})) {
        // An extra increase comes after the level's standard one
        if (Number(lvl) < level || (isExtra && Number(lvl) === level)) earlier[Number(lvl)] = name as string;
    }
    // Custom skill increases: earlier levels, plus the previous slots of this level when asked for an extra slot
    const extraChoices: Record<number, string[]> = {};
    for (const [lvl, names] of Object.entries(character.extraSkillIncreaseChoices || {})) {
        if (Number(lvl) < level) extraChoices[Number(lvl)] = names;
        else if (isExtra && Number(lvl) === level) extraChoices[Number(lvl)] = names.slice(0, extraIndex);
    }
    // At the slot's level, also above the character's (the plan opens future levels): the increases in between count
    return recalculateSkills(withValidFeats({ ...character, level, skillIncreases: earlier, extraSkillIncreaseChoices: extraChoices,
        swashbucklerStylishTricks: getStylishTricksPicksBefore(character, level), thaumaturgeImplements: getThaumaturgicPicksBefore(character, level) }),
        { beforeIncreasesOf: level }).skills
        .map(s => (hasFixedRankLore(character, s.name, Math.max(character.level, level)) ? { ...s, fixedRank: true } : s));
}
