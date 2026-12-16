/**
 * Recalculation steps: ability scores and skill proficiencies.
 * Moved out of characterRecalculator.ts (see the builder-mode notes there).
 */

import { getAncestryFreePicks, getEffectiveAncestryBoosts, getForcedBackgroundBoost, sanitizeVoluntaryFlaws } from './ancestryBoosts';
import { getAppliedLevelUpBoosts } from './levelUpBoosts';
import { rogueClassKey } from './classKeyAbility';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getClassTrainedSkills, hasBackgroundClassOverlap } from './classTrainedSkills';
import { Character, CharacterFeat, SkillProficiency, AbilityName } from '../types';
import { ancestries, backgrounds, classes, skills } from '../data';
import { applyChampionDivineSkill } from './championFeatEffects';
import { recalculateSkillsFromFeats, type SheetWithout, type SkillTraining } from './featChoices';
import { getHeritageById, getFeatById } from '../data/pf2e-loader';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { resolveHeritageSkillRanks, resolveLoreSkills, normalizeLoreName, savedSkillName, classLoreRank, rankToProficiency, maxProficiency, type FoundryRule } from './ancestryBackgroundEffects';
import { getAllKineticistJunctionSkills } from '../data/classFeatures';
import { resolveBackgroundSkillChoice } from './characterChoices';
import { getBackgroundPickedSkills, getHeritageSkillPick } from './backgroundPickedSkills';
import { getLoreContext, getSecondClassLore } from './loreSources';
import { getCharacterSkillIncreaseLevels } from './levelingSchedule';
import { apparitionLoreProficiency, getApparitionLoreProficiencies } from './animistApparitionCasting';
import { getDedicationApparition } from './animistApparitions';
import { initializeBardicLore, hasBardicLoreFeat } from './bardicLore';
import { applyApexItem } from './equipmentRules';
import { getTomeSkillRanks, getThaumaturgicSkillIncreases, getThaumaturgicPicksBefore } from './thaumaturgeImplement';
import { applyMagicalKnowledgeRanks, isMagicalKnowledge } from './magicalKnowledge';
import { getStylishTricksIncreases, getStylishTricksPicksBefore } from './swashbucklerStylishTricks';
import { hasOfficersMedicalTraining } from './commanderSimpleFeats';
import { KINETICIST_GATES_THRESHOLD_LEVELS } from '../data/classSpecializationRules';
import { applyClericDivineSkill } from './clericDivineFont';
import { getWarriorOfLegendSkills } from './fighterWarriorOfLegend';
import { getSecondClassTrainedSkills } from './secondClassSkills';
import { hasClassFeatureOf } from './classFeatureOf';
import { getFeatSkillGrantByName, grantRankReading } from '../data/featSkillGrants';
import { buildWalkContext, quahTraining } from './featSkillGrantWalk';
import { applyCustomProficiencies } from './customEffects';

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
    const updated = { ...character };

    // Start with base 10 in all abilities, unless a manual starting score (rolled stats) is set
    const manual = character.abilityBaseScores ?? {};
    const baseOf = (a: AbilityName) => (typeof manual[a] === 'number' && Number.isFinite(manual[a]) ? manual[a]! : 10);
    const baseScores: Record<AbilityName, number> = {
        str: baseOf('str'),
        dex: baseOf('dex'),
        con: baseOf('con'),
        int: baseOf('int'),
        wis: baseOf('wis'),
        cha: baseOf('cha'),
    };

    // Apply ancestry boosts and flaws (Alternate Ancestry Boosts replaces them with two free boosts)
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const effectiveAncestry = getEffectiveAncestryBoosts(ancestry, character.alternateAncestryBoosts);
    if (ancestry) {
        // Apply flaws
        for (const flaw of effectiveAncestry.flaws) {
            baseScores[flaw] -= 2;
        }

        // Apply fixed boosts (non-free)
        for (const boost of effectiveAncestry.boosts) {
            if (boost !== 'free') {
                baseScores[boost as AbilityName] = applyAbilityBoost(baseScores[boost as AbilityName]);
            }
        }
    }

    // Voluntary flaws (optional rule): -2 on attributes that do not already have an ancestry flaw
    for (const flaw of sanitizeVoluntaryFlaws(character.voluntaryFlaws, effectiveAncestry.flaws)) {
        baseScores[flaw] -= 2;
    }

    // The saved list may also hold the fixed boosts (already applied above from the ancestry data): count free picks only
    if (character.abilityBoosts?.ancestry) {
        const freePicks = ancestry
            ? getAncestryFreePicks(character.abilityBoosts.ancestry, effectiveAncestry.boosts)
            : character.abilityBoosts.ancestry;
        for (const boost of freePicks) {
            if (boost) {
                baseScores[boost as AbilityName] = applyAbilityBoost(baseScores[boost as AbilityName]);
            }
        }
    }

    // Apply background boosts
    const background = backgrounds.find((b) => b.id === character.backgroundId);
    if (background && character.abilityBoosts?.background) {
        const bgBoosts = [...character.abilityBoosts.background];
        // A single fixed option is not a choice: it applies even if the slot was never saved
        const forcedBg = getForcedBackgroundBoost(background);
        if (forcedBg && !bgBoosts[0]) bgBoosts[0] = forcedBg;
        for (const boost of bgBoosts) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    // Apply class boost (key ability)
    const classData = classes.find((c) => c.id === character.classId);
    if (classData && character.abilityBoosts?.class) {
        const classBoost = rogueClassKey(character) ?? character.abilityBoosts.class;
        if (classBoost) {
            baseScores[classBoost] = applyAbilityBoost(baseScores[classBoost]);
        }
    }

    // Apply free boosts (level 1)
    if (character.abilityBoosts?.free) {
        for (const boost of character.abilityBoosts.free) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    // Apply level-up boosts (levels reached and valid for the active variant, see getAppliedLevelUpBoosts)
    for (const [, levelBoosts] of getAppliedLevelUpBoosts(character)) {
        for (const boost of levelBoosts) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    // Invested apex item (Belt of Giant Strength): +1 modifier, or up to +4; only one apex item counts
    updated.abilityScores = applyApexItem(baseScores, character).scores;
    return updated;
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
    return Math.max(0, Math.floor((after - 10) / 2) - Math.floor((before - 10) / 2));
}

/**
 * Apply a single ability boost following PF2e rules
 */
function applyAbilityBoost(currentScore: number): number {
    if (currentScore >= 18) {
        return currentScore + 1;
    } else {
        return currentScore + 2;
    }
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
    const increasesBelow = feat && isMagicalKnowledge(feat) ? level + 1 : level;
    const before = <T,>(byLevel?: Record<number, T>) => byLevel && Object.fromEntries(Object.entries(byLevel).filter(([l]) => Number(l) < increasesBelow)) as Record<number, T>;
    const feats = character.feats ?? []; // feats-grezzo: build ipotetica, la filtra il ricalcolo
    const group = judgingGroup(entry);
    const index = feats.indexOf(entry);
    const judgedLater = (f: CharacterFeat, i: number) => {
        const other = Math.max(1, f.level ?? 1) === level ? judgingGroup(f) : undefined;
        return group !== undefined && other !== undefined && (other > group || (other === group && i > index));
    };
    // feats-grezzo: build ipotetica, l'indice conta sull'elenco intero
    const gone = new Set([entry, ...feats.filter(judgedLater)]);
    const ids = [...gone].flatMap(f => { const def = getFeatById(f.featId); return def ? [def.id, def.rawId] : []; });
    // Only what is there at this level: so the build is the same from any build it is asked from
    // feats-grezzo: build ipotetica, la filtra il ricalcolo
    const rest = feats.filter(f => !gone.has(f) && Math.max(1, f.level ?? 1) <= level && !(f.grantedBy && ids.includes(f.grantedBy)));
    // Both the plan and the skill timeline judge Quah Bond without daily training.
    const permanent = feat?.id === 'quah-bond';
    const implementsBefore = getThaumaturgicPicksBefore(character, increasesBelow);
    return {
        ...character, level,
        skillIncreases: before(character.skillIncreases) ?? {}, extraSkillIncreaseChoices: before(character.extraSkillIncreaseChoices),
        swashbucklerStylishTricks: getStylishTricksPicksBefore(character, increasesBelow),
        animistApparitions: permanent ? undefined : character.animistApparitions,
        thaumaturgeImplements: permanent && implementsBefore ? { ...implementsBefore, tomeSkills: [] } : implementsBefore,
        // (a feat without _id must not take away the entries without grantedBy)
        feats: permanent ? rest.flatMap(f => {
            const id = getFeatById(f.featId)?.id;
            if (id === 'flexible-studies') return [];
            if (id === 'animist-dedication' && f.choiceMap?.apparitionAttunement) {
                return [{ ...f, choiceMap: { ...f.choiceMap, apparitionAttunement: 'none' } }];
            }
            return [f];
        }) : rest,
    };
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

export function recalculateSkills(character: Character, { beforeIncreasesOf, baselines = newSkillBaselines() }: { beforeIncreasesOf?: number; baselines?: SkillBaselines } = {}): Character {
    let updated = { ...character };
    const classData = classes.find((c) => c.id === character.classId);
    const backgroundData = backgrounds.find((b) => b.id === character.backgroundId);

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
    if (classData?.skillChoices && character.classSkillChoice &&
        classData.skillChoices.options.some((o: string) => o.toLowerCase() === character.classSkillChoice!.toLowerCase())) {
        const skill = skillMap.get(character.classSkillChoice.toLowerCase());
        if (skill) skill.proficiency = 'trained';
    }

    // Skills trained by the class specialization (Swashbuckler style, Rogue racket, Investigator methodology); with Dual Class also every
    // skill the second class trains for free (GMG p. 192: «apply the skills automatically granted by each class»)
    for (const skillName of [...getSpecializationTrainedSkills(character), ...getBloodlineTrainedSkills(character, { classOnly: true }), ...getEpithetTrainedSkills(character), ...getWarriorOfLegendSkills(character), ...getSecondClassTrainedSkills(character)]) {
        // A named Lore (Oracle's Lore mystery) is not in the base list: it takes its place, once for all its sources
        if (/\slore$/i.test(skillName)) addLore(skillName);
        const skill = skillMap.get(skillName.toLowerCase());
        if (skill && skill.proficiency === 'untrained') skill.proficiency = 'trained';
    }

    // Flexible Studies (Investigator): the skill crammed during daily preparations is temporarily trained
    for (const cf of getActiveFeats(character)) {
        const pick = cf.choiceMap?.flexibleStudies?.toLowerCase();
        if (!pick || cf.level > character.level || (cf.featId !== 'flexible-studies' && getFeatById(cf.featId)?.id !== 'flexible-studies')) continue;
        const skill = skillMap.get(pick);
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
        const lore = chosen?.startsWith('Lore: ') && chosen.slice(6).trim() && !training.trainedSkills.includes(chosen.toLowerCase()) ? chosen : undefined;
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
    for (const lore of resolveLoreSkills(character, getLoreContext(character))) {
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
        const skillKey = skillName.toLowerCase();
        let skill = list.find(s => s.name.toLowerCase() === skillKey);
        if (!skill) {
            // An increase can train a new Lore: it is there from this level, and a later feat finds it trained
            if (!/\slore$/.test(skillKey)) return;
            skill = { name: skillName, ability: 'int', proficiency: 'untrained' };
            list.push(skill);
        }
        return skill;
    };

    const increaseSkill = (list: SkillProficiency[], saved: string, level: number) => {
        // A saved increase can hold the Italian name of a Lore («Spionaggio Lore»): the same row as its English name
        const skill = skillForIncrease(list, savedSkillName(saved));
        if (!skill) return;
        const currentIdx = PROFICIENCY_ORDER.indexOf(skill.proficiency);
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
    const sheetWithout = (key: CharacterFeat | 'heritage', hypothetical: () => Character): SheetWithout => {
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
    };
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
        spend: spendIncreases, trainings,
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

    // Thaumaturge Tome: temporary proficiencies chosen at the daily preparations (upgrade only, applied last)
    for (const { skill: name, proficiency } of getTomeSkillRanks(updated)) {
        const skill = updated.skills.find(s => s.name.toLowerCase() === name.toLowerCase());
        if (skill) skill.proficiency = maxProficiency(skill.proficiency, proficiency);
    }

    // Apply Bardic Lore feat (adds special Lore skill usable only for Recall Knowledge): last, expert only for who is
    // legendary in Occultism, whether by increases, feats or the above
    if (hasBardicLoreFeat(updated)) {
        updated = initializeBardicLore(updated);
    }

    return updated;
}

/**
 * Skill proficiencies as they stand just BEFORE the skill increase of `level` is applied:
 * only increases from earlier levels (and the level-0 overlap bonus) count, and only
 * level-based effects up to `level` apply. Used to re-open an earlier Skill Increase slot
 * without computing from the final state of the character.
 */
export function getSkillProficienciesBeforeIncrease(character: Character, level: number, extraIndex?: number): SkillProficiency[] {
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
    return recalculateSkills({ ...character, level: Math.min(level, character.level), skillIncreases: earlier, extraSkillIncreaseChoices: extraChoices,
        swashbucklerStylishTricks: getStylishTricksPicksBefore(character, level), thaumaturgeImplements: getThaumaturgicPicksBefore(character, level) },
        { beforeIncreasesOf: level }).skills;
}
