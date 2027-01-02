import { formatMessage } from './formatMessage';
import { MUNITIONS_FLAGS, munitionFormulaOptions } from './alchemicalCraftingFormulas';
import { FUSE_ID, fusionChoices, fusionFields, fusionWarning, knownStances, STANCE_FLAGS, stancePair, stancePick } from './fuseStance';
import type { Character } from '../types';
import { getWitchLesson } from './witchLessons';
import { compareFeatSlots, getActiveFeats, getFeatsInPlay, getRedundantFeats, isSuspendedFeatGrant, matchesMuse } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';
import { getClassFeatureByName } from '../data/classFeatures';
import { isVindicator } from './rangerHuntersEdge';
import { canImportPsychicChoices, clearDerivedAssurance, isAssurancePreset, linkedAssurance } from './featChoiceMigration';
import { restrictedChoiceSkills } from './skillFeatRestrictions';
import { getBackgroundById } from '../data/pf2e-loader';
import { getFamiliarCatalog } from '../data/familiarCatalog';
import { recordEnglishNames } from './planOptionOrder';
import { englishOptionText } from './englishOptionText';
import { skills } from '../data/skills';
import {
    getDraconicExemplarTradition, getDragonbloodLineageTradition, getInnateSpellSource, getSpellSelections,
    getPoolAnswer, getSavedSelection, getTraditionFromFeat, INNATE_TRADITION_KEY, INNATE_VARIANT_KEY, isPickInPool, isPickOnTradition, resolveInnateSourceKey, resolveSourceTradition, selectionSpellIds,
} from '../data/innateSpellSources';
import { getSpellBySlug } from './spellSlug';
import { ANIMIST_APPARITIONS, getApparitionById } from './animistApparitions';
import { choiceSlug, parseFeatChoices, parseGrantedItems, getFeatChoiceValue, pickBelowLevel, pickOutOfStyle, isHeritageKeyed, isUnpickedEnhancement, needsLesserAugmentation, getCharacterEnhancementPicks, luminousSpark, LORE_SUBCATEGORY_PROMPT, FAVORED_TERRAINS, type FeatChoice } from './featChoiceParsing';
import { choiceSpell, esotericChoices, fitsSpellChoice, isEsotericCasting, sameSpellChoice } from './featSpellChoices';
import { getChoiceOptions, prerequisitesNameSkill } from './featChoiceOptions';
import { getChoiceOptionText, localizeFoundryOptionLabel, removedSpellName } from './featChoiceLabels';
import { namedOptionLabel } from './namedOptionLabel';
import { spellQuestionIt } from './spellQuestionIt';
import { DOMAINS, splinterFaith, getSelectedDomains, keepsDeityDomain } from './clericDomainSystem';
import { SYNCRETISM_FAVORED_WEAPON } from './clericSyncretism';
import { getDeityById } from '../data/deities';
import { getDeityText } from '../data/deityTranslations';
import { WEAPON_GROUP_NAMES_IT, weaponGroupLabel } from './characterChoices';
import { localizeTrait } from './traitLabel';
import { calculateDedicationAdditionalChoices, grantSlotToChoice, GRANT_PICK_PROMPTS } from './dedicationAnalyzer';
import { addFreeSkillLore, getLoreSuggestions, restrictLorePick, savedLorePick } from './loreSuggestions';
import { hasFixedRankLore } from './fixedRankLores';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { applyGrantedFeats, grantedChoiceFlag } from './featSelection';
import { branchFor, copyGroups, grantsLeavingWith, linkCopies } from './grantOwnership';
import { isDomainInitiateFromFeat } from './archetypeDomainFeats';
import { reconcileDedicationTracking, localizeArchetypeName } from './archetypeDedication';
import { classes, getAncestryById, getFeatById, getHeritageById, getHeritages, getSpellById, getSpells, getWeapons, heritages } from '../data';
import { isPresetGrantedLore } from './grantedLore';
import { getInvalidAncestryFeats, recalculateCharacter } from './characterRecalculator';
import { keepReadyCantrips } from './spellListData';
import { DRACONIC_EXEMPLARS, getDedicationBloodlineKey, isSorcererClass } from './bloodlineSkills';
import { additionalLoreCopiesOf, buildWalkContext, isGrantLoreChoice, canonicalSkillName, getDedicationMystery, QUAH_SKILLS, quahSkill, quahTraining, replacesEarlierLore } from './featSkillGrantWalk';
import { getMysteryById } from './oracleMystery';
import { checkPrerequisites } from './prereqValidator';
import { planCharacterAtLevel, recalculateForPlan, sizeBranchMemo } from './planRecalc';
import { isFeatTaken, isRepeatableFeat } from './featAvailability';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';
import { GUNSLINGER_WAYS } from './gunslingerWay';
import { PSYCHIC_CONSCIOUS_MINDS } from './psychicConsciousMind';
import { SWASHBUCKLER_STYLES } from './swashbucklerPanache';
import { THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';
import { characterWithoutEntry, newSkillBaselines, withPermanentSkillRanks } from './recalcAbilitiesSkills';
import { getGunslingerArchetype } from './gunslingerArchetype';
import { getPsychicArchetype } from './psychicArchetype';
import { getSwashbucklerArchetype } from './swashbucklerArchetype';
import { getThaumaturgeArchetype } from './thaumaturgeArchetype';
import { getAllWerecreatureTypes, savedWerecreatureState } from './werecreatureArchetype';
import { getFeatSkillGrantByName } from '../data/featSkillGrants';
import { BACKGROUND_GRANT_PREFIX, HERITAGE_GRANT_PREFIX, grantedAncestryPreset, resolveGrantedFeat } from './originGrants';
import { ARCHETYPE_SPELL_PICK_FLAG } from './archetypeSpellPicks';
import { getHellknightOrder, needsHellknightOrder, HELLKNIGHT_ORDER_FLAG, HELLKNIGHT_CROSS_ORDER_FLAG } from './hellknightOrderBenefits';
import { buildSheetFacts, evaluateSheetPredicate, NATURAL_SKILL_LORE_PICKS } from './activeRules';
import { designatedLabel, resolveDesignated } from './designatedItems';
import { rememberedTypeName } from './aristocraticArmsPicks';
import { CLASS_SPECIALIZATIONS_BY_NAME, getSpecializationById, getKineticistElementFromGateId } from '../data/classSpecializations';
import { getLoreNameIt } from '../data/translations';
import { getClassFeatureNameIt } from '../data/classFeatureNamesIt';
import { getInventorSlotOptions, getUnfitModification, modificationName, withInventorModification } from './inventorModificationSlots';
import { LIGHT_MORTAR_MODIFICATIONS } from './inventorLightMortar';
import { getSelectedBlessings, blessingOfPick } from './championBlessingChoice';
import { getArcaneSchoolById, getArcaneSchoolName, wizardSchoolOptions } from './wizardArcaneSchool';
import { getVerdantWeaponOptions, isVerdantWeaponFeatId, legacyVerdantPick } from './druidGaps';
import { getIkonById } from './exemplarIkons';
import { EPITHET_SPARK_GRANT } from './exemplarEpithets';
import { getOriginFeatPreset } from './originFeatPresets';
import { gateFixedChoice, heldByOtherCopies, isChoiceAsked, spellsPickedByOtherCopies } from './repeatableChoiceCopies';
import { CROSSOVER_FLAGS, CROSSOVER_SKILLS, crossoverLore, crossoverPicks } from './kreightonCrossover';

/** Dependent keys stored directly in choiceMap. Check the old value before replacing the flag. */
export const FEAT_CHOICE_CLEANUPS: readonly {
    featId: string;
    flags: readonly string[];
    when: (previous: string | undefined, next: string) => boolean;
    remove: readonly string[];
}[] = [
    {
        featId: 'animist-dedication', flags: ['apparition'],
        when: (previous, next) => previous !== next, remove: ['apparitionAttunement'],
    },
    {
        featId: "kreighton's-cognitive-crossover", flags: CROSSOVER_FLAGS,
        when: (previous, next) => previous === 'lore' && next !== 'lore', remove: ['crossoverLore'],
    },
];

/** Replace one entry in place: repeated feats (even at the same level) never edit their neighbour. */
export function setFeatPlanChoice(character: Character, entryIndex: number, flag: string, value: string, choiceIndex?: number): Character {
    const entry = character.feats[entryIndex];
    if (entry && isSuspendedFeatGrant(character, entry)) return character;
    const feat = entry && getFeatById(entry.featId);
    if (!feat) return character;
    const parsed = parseFeatChoices(feat);
    const allowed = restrictedChoiceSkills(character, entry, feat.id);
    if (allowed && value && !allowed.some(s => s.toLowerCase() === value.toLowerCase())) return character;
    if (feat.id === 'wizard-dedication' && flag === 'school' && value && !wizardSchoolOptions(character).some(s => s.id === value)) return character;
    const quahSubject = feat.id === 'quah-bond' && flag === 'quahLore';
    if (quahSubject) {
        // Only the subject field can clear a named Lore while keeping the category selected.
        flag = 'grantPick_0';
        value = normalizeLoreName(value) || 'Lore';
    }
    const index = choiceIndex ?? (feat.id === 'quah-bond' && flag === 'grantPick_0' ? 0 : parsed.findIndex(c => c.flag === flag));
    const classSpell = parsed[index]?.classSpell;
    if (flag === 'animalSenses' && value === 'darkvision') {
        const before = recalculateForPlan(characterWithoutEntry(character, entry));
        if (!parsed[index] || !getChoiceOptions(parsed[index], before).includes(value)) return character;
    }
    if (parsed[index]?.primaryDeity) {
        if (character.deityId || !getChoiceOptions(parsed[index], character).includes(value)) return character;
        return recalculateCharacter({ ...character, deityId: value });
    }
    if (classSpell && value && !getChoiceOptions(parsed[index], character).includes(value)) return character;
    if (value && parsed[index]?.optionsSource === 'splinterDomains') {
        const held = Object.fromEntries(parsed.map((c, i) => [c.flag, getFeatChoiceValue(entry, feat, c.flag, i) ?? '']));
        if (!getChoiceOptions(parsed[index], character, held).includes(value)) return character;
    }
    // The first ikon or the class supplying the ikons may have changed while the picker was open.
    if (value && ((feat.id === 'second-ikon' && flag === 'ikon') || parsed[index]?.optionsSource === 'exemplarIkons')
        && (!parsed[index] || !getChoiceOptions(parsed[index], character).includes(value))) return character;
    if (value && parsed[index]?.distinctFromFlags?.some(other => {
        const held = getFeatChoiceValue(entry, feat, other);
        return held && (parsed[index].type === 'feat' ? featIdMatches(held, value)
            : parsed[index].type === 'spell' ? sameSpellChoice(held, value) : held === value);
    })) {
        if (parsed[index].type !== 'feat' || !parsed[index].optional || !getFeatChoiceValue(entry, feat, flag, index)) return character;
        value = '';
    }
    const map = { ...entry.choiceMap };
    if (feat.id === FUSE_ID && flag !== 'fusedName') {
        const known = knownStances(character, entry.level);
        const fields = fusionChoices(stancePair(known, entry));
        if (STANCE_FLAGS.some(key => key === flag)) {
            const other = flag === 'stance1' ? 'stance2' : 'stance1';
            if (value && (value === stancePick(map[other]) || !known.some(s => s.id === value))) return character;
            if (value !== stancePick(map[flag])) {
                for (const { part, choice } of fields) if (part.id === stancePick(map[flag])) delete map[choice.flag];
            }
        } else if (!fields.some(({ choice }) => choice.flag === flag && (!value || choice.options.some(o => o.value === value)))) return character;
    }
    if (linkedAssurance(entry, character.feats)) return character;
    if (feat.id === 'weight-of-experience' && flag === 'lore' && getFeatChoiceValue(entry, feat, 'skill')?.toLowerCase() !== 'lore') return character;
    if (feat.id === 'quah-bond' && flag === 'quahSkill' && value && !QUAH_SKILLS.some(([, id]) => id === value)) return character;
    if (feat.id === 'quah-bond' && flag === 'grantPick_0' && value) {
        const baseline = recalculateForPlan(characterWithoutEntry(character, entry));
        const saved = canonicalSkillName(textPick(entry.choices?.[0]));
        const picks = !quahSubject && value === 'Lore' && saved.endsWith(' Lore') ? [saved] : [value];
        const { options, skill } = quahTraining(buildWalkContext(baseline, baseline.skills, picks, entry.featId, { ...character, level: entry.level }));
        if (!options || (!skill && value !== 'Lore')) return character;
        value = skill ?? 'Lore';
    }
    if (feat.id === 'secret-speech' && flag === 'secretSociety') {
        value = societyName(value);
        if (societyChoices(character, entryIndex).taken(value)) return character;
    }
    if (feat.id === 'specialty-crafting' && value && otherSpecialties(character, entryIndex).includes(value)) return character;
    if (feat.id === 'pet') {
        const pet = petRules(entry.grantedBy, map);
        if (!pet || flag.startsWith('petFixed') || (flag === 'petType' && pet.eagle) || (flag === 'petHabitat' && pet.aquatic)) return character;
        value = textPick(value);
        if (flag === 'petHabitat' && value && !PET_HABITATS.includes(value)) return character;
        if (flag === 'petSpeed' && (!pet.speeds.length || value && !pet.speeds.includes(value))) return character;
        if (PET_FLAGS.includes(flag) && (!pet.flags.includes(flag) || value && !pet.options(flag).includes(value))) return character;
    }
    if (feat.id === 'animist-dedication') {
        if (flag === 'apparition' && map.apparition !== value && value && !getApparitionById(value)) return character;
        if (flag === 'apparitionAttunement' && value !== 'none' && value !== map.apparition) return character;
    }
    if (feat.id === "kreighton's-cognitive-crossover" && CROSSOVER_FLAGS.includes(flag)) {
        if (value && (!CROSSOVER_SKILLS.includes(value) || CROSSOVER_FLAGS.some(other => other !== flag && map[other] === value))) return character;
    }
    for (const rule of FEAT_CHOICE_CLEANUPS) {
        if (rule.featId !== feat.id || !rule.flags.includes(flag) || !rule.when(map[flag], value)) continue;
        for (const key of rule.remove) delete map[key];
    }
    // Remove old aliases of the edited answer and of any dependent answers.
    const clearAnswer = (name: string, position: number) => {
        const repeated = parsed.filter(c => c.flag === name).length > 1;
        for (const key of Object.keys(map)) {
            if (repeated && key !== name && !key.endsWith(`_${name}_${position}`)) continue;
            if (key === name || key.replace(/_\d+$/, '').endsWith(`_${name}`) || key.endsWith(`_${name}`)) delete map[key];
        }
    };
    clearAnswer(flag, index);
    map[index >= 0 ? `${feat.id}_${flag}_${index}` : flag] = value;
    const choices = [...(entry.choices || [])];
    if (index >= 0) choices[index] = value;
    if (feat.id === 'bloodline-mutation') {
        const option = parsed[index]?.rollOption;
        if (option === 'bloodline-mutation-benefit') {
            // Both questions share Foundry's default flag. Reserve the first answer even when its menu is hidden.
            const first = parsed.findIndex(c => c.rollOption === 'bloodline-mutation-traits');
            const count = getFeatChoiceValue(entry, feat, flag, first);
            choices[first] = count === 'second-trait' || count === 'no-second-trait' ? count : '';
            map[`${feat.id}_${flag}_${first}`] = choices[first];
        }
        const hidden = option === 'bloodline-mutation-benefit' && value !== 'resistance' ? 'damageType'
            : option === 'bloodline-mutation-traits' && value !== 'second-trait' ? 'traitTwo' : undefined;
        if (hidden) {
            const position = parsed.findIndex(c => c.flag === hidden);
            clearAnswer(hidden, position);
            if (position === choices.length - 1) choices.pop();
            else if (position < choices.length) choices[position] = '';
        }
    }
    const changedValue = getFeatChoiceValue(entry, feat, flag, index) !== value;
    if (changedValue && feat.id === 'psychic-dedication' && flag === 'consciousMind') delete map.psiCantrip;
    // The Lore names follow the two ChoiceSets. A legacy save may already have a hidden name.
    if (changedValue && feat.id === 'natural-skill') {
        NATURAL_SKILL_LORE_PICKS.forEach(({ skillFlag, loreFlag }, i) => {
            if (skillFlag !== flag) return;
            const position = parsed.length + i;
            if (position < choices.length) choices[position] = '';
            clearAnswer(loreFlag, position);
        });
    }
    for (const [i, choice] of parsed.entries()) {
        const dependent = choice.showWhen?.flag === flag && choice.showWhen.value !== value
            || changedValue && feat.id === 'multifarious-muse' && flag === 'muse' && choice.flag === 'feat'
                && !!getFeatChoiceValue(entry, feat, choice.flag, i)
            || changedValue && feat.id === 'skill-mastery' && ['skillMaster', 'skillExpert'].includes(flag) && choice.flag === 'skillMastery'
            || changedValue && choice.associatedSkillFlag === flag; // the skill feat tied to a skill whose pick changed (Magical Knowledge)
        if (!dependent) continue;
        choices[i] = '';
        clearAnswer(choice.flag, i);
    }
    const grants = parseGrantedItems(feat);
    // On older sheets the other grant may only be in choices[]. Rebuild it too when editing this one.
    for (const other of parsed[index]?.distinctFromFlags ?? []) {
        const held = getFeatChoiceValue(entry, feat, other);
        if (held && !getFeatChoiceValue({ choiceMap: map }, feat, other)) map[other] = held;
    }
    // Identify children using the OLD answers, before changing a dynamic grant.
    const linked = grants.some(g => g.type === 'feat') ? linkCopies(character.feats, entry).rows : character.feats;
    // A replacement or dependent answer can skip earlier questions. Array.from visits
    // sparse positions too, so JSON keeps the indices without serializing holes as null.
    const answers = Array.from(choices, answer => answer ?? '');
    const feats = linked.map((f, i) => i === entryIndex ? { ...f, choiceMap: map, choices: answers } : f);
    const granted = applyGrantedFeats(character, feats, feat, grants, map, entry.level, entry.slotType, feat.id, feats[entryIndex].planChoiceId);
    const clearsLinked = changedValue && !value && (feat.id === 'weight-of-experience'
        || (feat.id === 'additional-lore' && getFeatById(entry.grantedBy)?.id === 'gnome-obsession'));
    let updated = { ...character, feats: clearsLinked ? clearDerivedAssurance(linked, granted) : granted };
    if (classSpell === 'parallel-breakthrough') updated.psychicParallelBreakthrough = choiceSpell(value)?.name;
    if (classSpell === 'diverse-mystery') updated.oracleChoices = { ...character.oracleChoices, diverseMysterySpell: value || undefined };
    if (feat.id === 'gunslinger-dedication' && flag === 'way') updated = { ...updated, gunslingerArchetype: { ...getGunslingerArchetype(character), selectedWay: value as keyof typeof GUNSLINGER_WAYS } };
    if (feat.id === 'psychic-dedication' && flag === 'consciousMind') updated = { ...updated, psychicArchetype: { ...getPsychicArchetype(character), selectedConsciousMind: value, ...(changedValue ? { selectedPsiCantrips: [] } : {}) } };
    if (feat.id === 'psychic-dedication' && flag === 'psiCantrip') updated = { ...updated, psychicArchetype: { ...getPsychicArchetype(character), selectedPsiCantrips: [value] } };
    if (feat.id === 'swashbuckler-dedication' && flag === 'swashbucklersStyle') updated = { ...updated, swashbucklerArchetype: { ...getSwashbucklerArchetype(character), selectedStyle: value as keyof typeof SWASHBUCKLER_STYLES } };
    if (feat.id === 'thaumaturge-dedication' && flag === 'implement') updated = { ...updated, thaumaturgeArchetype: { ...getThaumaturgeArchetype(character), selectedImplement: value } };
    // The second blessing also takes its place in the Champion window's list, once the first is there
    const firstBlessing = character.championData?.blessingSelections?.[0];
    if (feat.id === 'second-blessing' && flag === 'blessing' && firstBlessing) {
        const second = value ? [blessingOfPick(value)] : [];
        updated = { ...updated, championData: { ...character.championData, blessingSelections: [firstBlessing, ...second,
            ...character.championData!.blessingSelections!.slice(2).filter(b => !second.includes(b))] } };
    }
    // The choice is the type; the flags and the silver weakness saved with it are only a cache (getWerecreatureArchetype always derives them)
    if (feat.id === 'werecreature-dedication' && flag === 'werecreatureDedication') updated = { ...updated, werecreatureArchetype: { ...savedWerecreatureState(character), selectedType: value as NonNullable<Character['werecreatureArchetype']>['selectedType'] } };
    // A Dedication this choice grants (Multitalented picks one) must be tracked, or its archetype feats stay hidden
    return keepReadyCantrips(character, recalculateCharacter(reconcileDedicationTracking(updated)));
}

const SECRET_SOCIETIES = [
    { value: 'lacunafex', labelKey: 'featChoice.lacunafex' },
    { value: 'bellflower-network', labelKey: 'featChoice.bellflower-network' },
];
const PET_HABITATS = ['land', 'aquatic'];
const PET_ABILITIES = ['amphibious', 'burrower', 'climber', 'darkvision', 'echolocation', 'fast-movement', 'flier', 'manual-dexterity', 'scent', 'tough'];
const PET_FLAGS = ['petAbility1', 'petAbility2', 'petAbility3'];
const PIRATE_ABILITIES = [...PET_ABILITIES, 'accompanist', 'damage-avoidance', 'independent', 'partner-in-crime', 'speech', 'valet'].sort();

// Anvil Dwarf grants two copies under the same tag. Check the original plan also when a menu was opened before an edit.
function otherSpecialties(character: Character, index: number) {
    const tag = character.feats[index]?.grantedBy;
    if (!tag?.startsWith(HERITAGE_GRANT_PREFIX)) return [];
    return character.feats.flatMap((f, i) => {
        const def = i !== index && f.grantedBy === tag && getFeatById(f.featId);
        return def && def.id === 'specialty-crafting' ? [getFeatChoiceValue(f, def, 'specialtyCrafting')] : [];
    });
}

function textPick(value: unknown): string {
    return typeof value === 'string' ? value.trim() : '';
}

function societyName(raw: unknown): string {
    const name = textPick(raw).replace(/\s+/g, ' ');
    if (/^(bellflower[ -]network|rete della campanula|rete del campanulino)$/i.test(name)) return 'bellflower-network';
    return /^lacunafex$/i.test(name) ? 'lacunafex' : name;
}

function societyChoices(character: Character, index: number) {
    const entry = character.feats[index]; // feats-grezzo: posizione della casella nel piano completo
    const saved = societyName(entry.choiceMap?.secretSociety);
    // feats-grezzo: anche una copia pianificata a un livello futuro riserva la sua società.
    const others = new Set(character.feats.flatMap((f, i) => {
        if (isSuspendedFeatGrant(character, f)) return [];
        const value = societyName(f.choiceMap?.secretSociety);
        return value && i !== index && getFeatById(f.featId)?.id === 'secret-speech' ? [value.toLowerCase()] : [];
    }));
    return { saved, taken: (name: string) => others.has(name.toLowerCase()) };
}

/** Familiar and Elver Pet use Pet internally. Only these two fixed feat grants keep the ordinary picks. */
export function petRules(grantedBy?: string, picks: Record<string, string> = {}) {
    const giver = getFeatById(grantedBy);
    const aquatic = giver?.id === 'friend-of-the-sea';
    if (!aquatic && giver?.id !== "pirate's-pet" && giver?.rules?.some(r => r.key === 'GrantItem' && r.uuid === 'Compendium.pf2e.feats-srd.Item.Pet')) return;
    const eagle = !!grantedBy?.startsWith(BACKGROUND_GRANT_PREFIX) && getBackgroundById(grantedBy.slice(BACKGROUND_GRANT_PREFIX.length))?.name === 'Eagle Hunter';
    const fixed = aquatic ? ['darkvision', 'tough'] : [];
    const flags = giver?.id === "pirate's-pet" ? PET_FLAGS : PET_FLAGS.slice(0, 2);
    const pool = (flag: string) => flag === 'petAbility3' ? PIRATE_ABILITIES : PET_ABILITIES;
    const options = (flag: string) => pool(flag).filter(v => !fixed.includes(v)
        && !flags.some(other => other !== flag && textPick(picks[other]) === v));
    const chosen = flags.map(flag => textPick(picks[flag]));
    const habitat = aquatic ? 'aquatic' : picks.petHabitat;
    const speeds: string[] = [];
    if (chosen.includes('fast-movement')) {
        if (habitat === 'land' || chosen.includes('amphibious')) speeds.push('land');
        if (habitat === 'aquatic' || chosen.includes('amphibious')) speeds.push('swim');
        if (chosen.includes('climber')) speeds.push('climb');
        if (chosen.includes('flier')) speeds.push('fly');
    }
    return { aquatic, eagle, fixed, flags, pool, options, speeds };
}

/** An Inventor modification's name, as the Inventor window writes it */
function modificationLabel(name: string, labels: PlanChoiceLabels): string {
    return (labels.language === 'it' ? LIGHT_MORTAR_MODIFICATIONS.find(m => m.name === name)?.nameIt ?? getClassFeatureNameIt(name) : undefined) || name;
}

function choicePrompt(choice: FeatChoice, labels: PlanChoiceLabels): string {
    if (choice.primaryDeity) return labels.t('grantedFlag.deity');
    if (choice.rollOption === 'sanctification') return labels.t('deity.sanctification');
    if (choice.creatureTraits) return labels.t('ui.traits');
    if (choice.saveRank) return labels.t('stats.savingThrows');
    if (choice.flag === 'cardWeapon') return labels.t('featChoice.cardWeapon');
    if (choice.flag === 'skillMaster') return labels.t('featChoice.skillMaster');
    if (choice.flag === 'skillExpert') return labels.t('featChoice.skillExpert');
    if (choice.flag === 'mkFeatMaster') return labels.t('featChoice.skillFeatMaster');
    if (choice.flag === 'mkFeatExpert') return labels.t('featChoice.skillFeatExpert');
    if (choice.flag === 'arms1') return labels.t('designated.arms1');
    if (choice.flag === 'arms2') return labels.t('designated.arms2');
    if (choice.prompt === 'Performance skill feat (7th level or lower)') return labels.t('featChoice.performanceSkillFeat');
    if (choice.prompt === 'Choose') return labels.t('builder.choice');
    if (choice.anotherLore) return labels.t('featChoice.grantLoreOther');
    if (choice.prompt === GRANT_PICK_PROMPTS.lore && choice.type !== 'text') return labels.t('featChoice.grantLoreListed');
    const keys: Record<string, string> = {
        'Arcane School': 'featChoice.arcaneSchool', 'Tradition': 'featChoice.tradition',
        "Deity's Domain": 'featChoice.deityDomain', "Mystery's Domain": 'featChoice.mysteryDomain',
        'Trained skill (Arcana is already trained by your way)': 'featChoice.spellshotSkill',
        [GRANT_PICK_PROMPTS.skill]: 'featChoice.grantSkill', [GRANT_PICK_PROMPTS.lore]: 'featChoice.grantLore',
        [GRANT_PICK_PROMPTS.eidolon]: 'featChoice.grantEidolonSkill',
        [LORE_SUBCATEGORY_PROMPT]: 'featChoice.loreSubcategory',
        'Advanced weapon (only if you were already trained in all martial weapons)': 'featChoice.advancedWeapon',
        'Uncommon weapon (treated as simple, or martial if advanced)': 'featChoice.uncommonWeapon',
        // Prompts of choices built by hand in featChoiceParsing.ts (no ChoiceSet in the data)
        'Favored terrain': 'ranger.terrain.title', 'Warden spell': 'featChoice.wardenSpell', 'Focus spell': 'featChoice.focusSpell',
        'Prey category': 'ranger.favoredPrey.category',
        'Monk qi spell': 'featChoice.qiSpell', 'Shadowdancer focus spell': 'featChoice.shadowdancerSpell',
        'Druidic Order': 'featChoice.druidicOrder', 'Hybrid Study (conflux spell)': 'featChoice.hybridStudy',
        "Deity's alternate domain": 'featChoice.altDomain', 'Domain (advanced domain spell)': 'featChoice.advancedDomain',
        'Evolution feat': 'featChoice.evolutionFeat', 'Spell Trickster feat (4th level)': 'featChoice.spellTricksterFeat',
        'Composite impulse feat': 'featChoice.compositeImpulseFeat',
        'Mind weapon shape': 'featChoice.mindWeaponShape', 'Mind weapon damage type (daily)': 'featChoice.mindWeaponDamage',
        'Animal Shape: form spell (permanent choice)': 'featChoice.animalShapeForm',
        'Mental Forge: first weapon trait': 'featChoice.mentalForgeTrait1', 'Mental Forge: second weapon trait': 'featChoice.mentalForgeTrait2',
        'Metallic Envisionment: metal': 'featChoice.metallicEnvisionmentMaterial',
        'Dynamo configuration': 'featChoice.modularDynamoConfig',
        'Hellknight order': 'featChoice.hellknightOrder', 'Cross-Training order': 'featChoice.hellknightCrossOrder',
        'Second deity': 'featChoice.secondDeity', "Second deity's domain (or favored weapon)": 'featChoice.secondDeityBenefit',
        'Eidolon type': 'featChoice.eidolonType', 'Eidolon tradition': 'summoner.eidolonTraditionChoice',
    };
    if (keys[choice.prompt]) return labels.t(keys[choice.prompt]);
    // Advanced <X> multiclass feats (featSupplementRules.ts): "<Class or archetype> feat (up to half your character level)"
    const advanced = /^(.+) feat \(up to half your character level\)$/.exec(choice.prompt);
    if (advanced) {
        const name = advanced[1];
        const cls = choice.filter?.archetype ? undefined : classes.find(c => c.name.toLowerCase() === name.toLowerCase());
        if (cls) return formatMessage(labels.t('featChoice.advancedClassFeat'), { class: labels.language === 'it' ? (cls.nameIt || cls.name).toLowerCase() : cls.name });
        const archetype = localizeArchetypeName(name.toLowerCase(), labels.getName, labels.language);
        return labels.t('featChoice.advancedArchetypeFeat').replace('{archetype}', archetype);
    }
    if (!choice.prompt.startsWith('PF2E.')) return (labels.language === 'it' && spellQuestionIt(choice.prompt)) || choice.prompt;
    // Foundry prompt keys that say WHAT is picked: the row already starts with the parent feat's name ("Assurance — Skill",
    // "General Training — General Feat"), so "Skill Training" (the name of another feat) or a bare "Feat" would mislead.
    const foundryKeys: Record<string, string> = {
        'PF2E.SpecificRule.Prompt.Skill': 'label.skill',
        'PF2E.SpecificRule.Exemplar.Ikon.Prompt': 'exemplar.ikons',
        'PF2E.SpecificRule.Prompt.SkillFeat': 'builder.skillFeat',
        'PF2E.SpecificRule.GeneralTraining.Prompt': 'builder.generalFeat',
        'PF2E.SpecificRule.Prompt.LevelOneClassFeat': 'builder.classFeat',
        'PF2E.SpecificRule.Prompt.LevelOneOrTwoClassFeat': 'builder.classFeat',
        'PF2E.SpecificRule.Prompt.LevelOneAncestryFeat': 'builder.ancestryFeat',
    };
    if (foundryKeys[choice.prompt]) return labels.t(foundryKeys[choice.prompt]);
    if (choice.type === 'skill') return labels.t('label.skill');
    if (choice.type === 'feat') return labels.t('feats.title');
    if (choice.type === 'spell') return labels.t('spells.title');
    return labels.t('builder.choice');
}

/** Hand-built choices whose option value is the English name of a spell */
const SPELL_NAME_FLAGS = ['wardenSpell', 'shadowMagicSpell', 'qiSpell', 'devoutMagicSpell'];
const TRADITIONS = ['arcane', 'divine', 'occult', 'primal'];
const PROFICIENCY_BY_RANK = ['', 'trained', 'expert', 'master', 'legendary'];

/**
 * Label of a numeric proficiency-rank option (value "1".."4"): the skill its predicate tests plus the rank reached
 * ("Società: Addestrato"), or just the rank when the option names no skill. Undefined for any other option.
 */
export function proficiencyRankOptionLabel(
    value: string,
    option: { label?: string; predicate?: unknown } | undefined,
    labels: PlanChoiceLabels,
): string | undefined {
    if (!/^[1-4]$/.test(value)) return undefined;
    const rank = labels.t(`proficiency.${PROFICIENCY_BY_RANK[Number(value)]}`);
    // The skill tested by the option predicate is authoritative (Red Mantis Assassin labels its Stealth option "Diplomacy")
    const slug = /skill:([a-z-]+):rank/.exec(JSON.stringify(option?.predicate ?? ''))?.[1]
        ?? /^PF2E\.Skill\.(\w+)$/.exec(option?.label ?? '')?.[1]?.toLowerCase();
    const skill = slug ? skills.find(s => s.id === slug || s.name?.toLowerCase() === slug) : undefined;
    return skill ? `${labels.getName(skill)}: ${rank}` : rank;
}

/**
 * The facts a box is asked with. Its own predicate often says «not picked yet» (`not iruxi-armaments:claw`, «no sanctification
 * already»): the wait of the rules for an empty box (`featChoiceOptions`) must not apply to the box itself, or it would never be asked.
 */
const boxFacts = (character: Character) => ({ ...buildSheetFacts(character), featChoiceOptions: undefined });

/**
 * The level of the feat whose Enhancement a box picks for (`enhancement:automaton-lore` -> Automaton Lore's slot): a 1st-level
 * feat can sit in a later slot than the Augmentation that enhances it, and its ranks are the ones the box reads.
 */
function enhancedFeatLevel(character: Character, rollOption: string | undefined): number | undefined {
    const id = /^enhancement:([^:]+)$/.exec(rollOption ?? '')?.[1];
    return id ? getActiveFeats(character).find(f => getFeatById(f.featId)?.id === id)?.level : undefined;
}

/**
 * All permanent feat choices, answered or unanswered. One ChoiceSet = one child slot.
 * `onlyEntryIndex` limits the work to one entry of `character.feats` (same slot ids and indexes): previews that only
 * ask about the feat being picked must not rebuild the choices of every feat the character owns.
 */
export function getFeatPlanChoices(plan: Character, shown: PlanChoiceLabels, onlyEntryIndex?: number): PlanChoice[] {
    const names = recordEnglishNames(shown);
    const labels = names.labels;
    // The sheets without a feat, shared by the recalculations below
    const skillBaselines = newSkillBaselines();
    const recalculateBranch = (input: Character) => recalculateForPlan(input, skillBaselines, true);
    const slots: PlanChoice[] = [];
    const factsByLevel = new Map<number, ReturnType<typeof buildSheetFacts>>();
    // What each Augmentation really gives (the planned feats count: the plan shows future levels too), built when first needed
    let augmentationPicks: ReturnType<typeof getCharacterEnhancementPicks> | undefined;
    const describe =(entity?: { description?: string; descriptionIt?: string; rawDescription?: string; rawDescriptionIt?: string }) => labels.language === 'it' ? entity?.rawDescriptionIt || entity?.descriptionIt || entity?.rawDescription || entity?.description : entity?.rawDescription || entity?.description;
    const redundant = getRedundantFeats(getFeatsInPlay(plan));
    const { shared } = copyGroups(plan.feats);
    // Counted on the whole plan, also when a single entry is read
    sizeBranchMemo(plan.feats.filter(f => { const def = getFeatById(f.featId); return !!def && (shared.has(def) || !!f.choiceParentId); }).length);
    const optional = new Set<string>();
    plan.feats.forEach((entry, entryIndex) => {
        if (onlyEntryIndex !== undefined && entryIndex !== onlyEntryIndex) return;
        if (isSuspendedFeatGrant(plan, entry)) return;
        if (redundant.has(entry)) optional.add(`feat-${entryIndex}`);
        // Options are local to the branch, but callbacks and row IDs always
        // refer to the unfiltered saved plan.
        const feat = getFeatById(entry.featId);
        if (!feat) return;
        if (entry.grantedBy === EPITHET_SPARK_GRANT) return; // Choice limited by the epithet in ExemplarModal.
        const feats = shared.has(feat) || entry.choiceParentId ? branchFor(plan.feats, entry) : plan.feats;
        const slotLevel = Math.max(1, entry.level ?? 1);
        const character = feats === plan.feats ? plan : recalculateBranch({ ...plan, level: slotLevel, feats });
        const recalculate = character === plan ? (input: Character) => recalculateForPlan(input, skillBaselines) : recalculateBranch;
        const withoutEntry = (atLeast?: number) => recalculate(characterWithoutEntry(character, entry, atLeast));
        const position = character === plan ? entryIndex : feats.indexOf(entry);
        if (linkedAssurance(entry, character.feats)) return;
        const innate = getInnateSpellSource(feat.rawId || feat.id);
        const innateSelections = innate ? getSpellSelections(feat.rawId || feat.id, character) : [];
        const choiceSource = (flag: string) => feat.id === 'gunslinger-dedication' && flag === 'way' ? Object.values(GUNSLINGER_WAYS)
                : feat.id === 'wizard-dedication' && flag === 'school' ? wizardSchoolOptions(character, getFeatChoiceValue(entry, feat, flag))
                : feat.id === 'psychic-dedication' && flag === 'consciousMind' ? PSYCHIC_CONSCIOUS_MINDS
                : feat.id === 'swashbuckler-dedication' && flag === 'swashbucklersStyle' ? Object.values(SWASHBUCKLER_STYLES)
                : feat.id === 'thaumaturge-dedication' && flag === 'implement' ? THAUMATURGE_IMPLEMENTS
                : feat.id === 'werecreature-dedication' && flag === 'werecreatureDedication' ? getAllWerecreatureTypes() : undefined;
        const parsed = parseFeatChoices(feat).map((choice): FeatChoice => {
            const source = choiceSource(choice.flag);
            return source ? { ...choice, options: source.map(o => ({ value: o.id, label: labels.getName(o) })) } : choice;
        });
        if (feat.id === 'dragon-disciple-dedication') return; // Dragon type + resistance share one bespoke slot.
        // Calculate "already trained" against the build BEFORE this feat's effects, never against itself.
        const armorStep = feat.id === 'armor-proficiency' && !!character.armorProficiencies?.length;
        const skillGrant = getFeatSkillGrantByName(feat.name);
        const needsBaseline = armorStep || feat.id === 'animal-senses' || parsed.some(c => c.requireUntrained || c.baselineRank || c.saveRank) || feat.traits.includes('dedication') || !!skillGrant;
        // Everything this feat's choices depend on (baseline, facts, ranks) is the build AT the slot's level, never the current
        // level (same bound as the offered feats below), so lowering and raising the level leaves options and saved picks unchanged.
        const baseline = needsBaseline ? withoutEntry() : character;
        const owner = { ...character, level: slotLevel };
        const additional = feat.id === 'quah-bond' ? [] : calculateDedicationAdditionalChoices(feat, baseline, owner);
        if (feat.id === 'additional-lore' && replacesEarlierLore(owner, entry, f => recalculate(characterWithoutEntry(character, f)).skills)) {
            additional.push(grantSlotToChoice({ index: 0, kind: 'lore', another: true }));
        }
        const esoteric = isEsotericCasting(feat)
            ? esotericChoices(feat, entry, getActiveFeats(character).sort(compareFeatSlots), parsed, Math.max(plan.level, slotLevel)) : undefined;
        const choices = [...(esoteric?.choices ?? parsed), ...additional.filter(c => !parsed.some(p => p.flag === c.flag))];
        const grantingFlags = new Set(parseGrantedItems(feat).filter(g => g.type === 'feat').map(g => grantedChoiceFlag(g.uuid)));
        // The visible order can change. Read and write the same reserved position that the grant walks.
        const positions = choices.map((c, i) => skillGrant?.picksByStep && c.flag.startsWith('grantPick_')
            ? parsed.length + Number(c.flag.slice('grantPick_'.length)) : i);
        const indexedValues = choices.map((c, i) => getFeatChoiceValue(entry, feat, c.flag, positions[i]) ?? entry.choices?.[positions[i]] ?? '');
        if (feat.id === 'assurance' && isAssurancePreset(entry, indexedValues[0])) indexedValues[0] = '';
        if (feat.id === 'weight-of-experience' && indexedValues[0]?.toLowerCase() === 'lore') indexedValues[0] = 'Lore';
        const values = Object.fromEntries(choices.map((c, i) => [c.flag, indexedValues[i]]));
        // Only step-indexed training grants share the feat's original skill ChoiceSet
        // (Foundry parses it as a string) with the free replacement menus.
        const stepSkill = (c: FeatChoice) => skillGrant?.picksByStep && (c.flag === 'skill'
            || c.flag.startsWith('grantPick_') && c.prompt === GRANT_PICK_PROMPTS.skill);
        const unknown = (value: string) => !baseline.skills.some(s => s.name.toLowerCase() === value.toLowerCase() && s.proficiency !== 'untrained');
        const restricted = choices.find(c => stepSkill(c) && c.flag === 'skill');
        const available = restricted ? getChoiceOptions(restricted, baseline, values).filter(unknown) : [];
        const parentId = `feat-${entryIndex}`;
        const common = { parentId, label: labels.getName(feat), description: describe(feat) };
        if (feat.id === "shooter's-camouflage") {
            const options = ['natural', 'urban'].map(value => ({ value, label: labels.t(`situational.terrain.${value}`) }));
            slots.push({
                ...common, id: `${parentId}-camouflageTerrain`, level: slotLevel, options,
                prompt: labels.t('situational.atom.terrain'), value: entry.choiceMap?.camouflageTerrain ?? '',
                select: (current, value) => getFeatById(current.feats[entryIndex]?.featId)?.id === feat.id
                    && (!value || options.some(o => o.value === value))
                    ? setFeatPlanChoice(current, entryIndex, 'camouflageTerrain', value) : current,
            });
        }
        if (feat.id === 'munitions-crafter') MUNITIONS_FLAGS.forEach((flag, i) => {
            const options = munitionFormulaOptions(plan, entryIndex, flag).map(item => ({
                value: item.id, label: labels.getName(item), description: describe(item),
            }));
            slots.push({
                ...common, id: `${parentId}-${flag}`, level: slotLevel, options,
                prompt: `${labels.t('crafting.formulaSlot')} ${i + 1}`, value: entry.choiceMap?.[flag] ?? '',
                select: (current, value) => {
                    const row = current.feats[entryIndex];
                    if (!row || getFeatById(row.featId)?.id !== feat.id || isSuspendedFeatGrant(current, row)
                        || (value && !munitionFormulaOptions(current, entryIndex, flag).some(o => o.id === value))) return current;
                    return { ...current, feats: current.feats.map((f, j) => j === entryIndex
                        ? { ...f, choiceMap: { ...f.choiceMap, [flag]: value } } : f) };
                },
            });
        });
        // War of Immortals p. 64: la risposta appartiene al Giustiziere ma si sceglie al livello del privilegio.
        if (feat.id === 'vindicator-dedication' && isVindicator(plan) && !redundant.has(entry)) {
            const feature = getClassFeatureByName('Trackless Journey');
            const options = [
                { value: 'natural', label: labels.t('ranger.trackless.natural') },
                { value: 'urban', label: labels.t('situational.terrain.urban') },
            ];
            if (feature?.level) slots.push({
                parentId, id: `${parentId}-tracklessTerrain`, level: feature.level,
                label: labels.getName({ name: feature.name, nameIt: getClassFeatureNameIt(feature.name) }),
                prompt: labels.t('ranger.trackless.terrain'), description: labels.t('ranger.trackless.description'),
                options, value: options.find(o => o.value === entry.choiceMap?.tracklessTerrain)?.value ?? '',
                select: (current, value) => isVindicator(current) && getFeatById(current.feats[entryIndex]?.featId)?.id === feat.id
                    && (!value || options.some(o => o.value === value))
                    ? setFeatPlanChoice(current, entryIndex, 'tracklessTerrain', value) : current,
            });
        }
        if (feat.id === FUSE_ID) {
            const known = knownStances(character, slotLevel);
            const parts = stancePair(known, entry);
            const warning = fusionWarning(parts, labels.t, labels.getName);
            STANCE_FLAGS.forEach((flag, i) => {
                const pick = stancePick(entry.choiceMap?.[flag]);
                const other = stancePick(entry.choiceMap?.[STANCE_FLAGS[1 - i]]);
                const options = known.filter(s => s.id !== other).map(s => ({
                    value: s.id, label: labels.getName(s), description: describe(s),
                }));
                const stale = pick && !options.some(o => o.value === pick);
                const old = stale && (known.find(s => s.id === pick) ?? getFeatById(pick) ?? getSpellBySlug(pick));
                slots.push({ ...common, id: `${parentId}-${flag}`, level: slotLevel,
                    prompt: labels.t(`featChoice.${flag}`) + (i && warning ? ' — ' + warning : ''), options, value: stale ? '' : pick,
                    ...(stale ? { stalePick: { label: old ? labels.getName(old) : labels.t(`featChoice.${flag}`), reason: 'unavailable' as const } } : {}),
                    select: (current, value) => setFeatPlanChoice(current, entryIndex, flag, value),
                });
            });
            for (const { flag, prompt, options } of fusionFields(parts, labels)) {
                const value = entry.choiceMap?.[flag];
                slots.push({ ...common, id: `${parentId}-${flag}`, level: slotLevel,
                    prompt, options, value: options.find(o => o.value === value)?.value ?? '',
                    select: (current, next) => setFeatPlanChoice(current, entryIndex, flag, next),
                });
            }
            const name = textPick(entry.choiceMap?.fusedName);
            slots.push({ ...common, id: `${parentId}-fusedName`, level: slotLevel, prompt: labels.t('featChoice.fusedName'),
                value: name, valueLabel: name, text: true, optional: true, options: [],
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'fusedName', value.trim()),
            });
            return;
        }
        if (feat.id === 'quah-bond') {
            const valid = !getInvalidAncestryFeats(owner).includes(entry);
            slots.push({ ...common, id: `${parentId}-quahSkill`, level: entry.level, prompt: labels.t('featChoice.quahSkill'),
                value: quahSkill(entry), optional: !valid,
                options: QUAH_SKILLS.map(([quah, value]) => ({ value, label: `${quah} — ${labels.getName(skills.find(s => s.id === value)!)}` })),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'quahSkill', value),
            });
            if (!valid) return;
            const { options, skill } = quahTraining(buildWalkContext(baseline, baseline.skills, entry.choices, entry.featId, owner));
            if (!options) return;
            const lore = skill?.endsWith(' Lore') || entry.choices?.[0] === 'Lore';
            const select = (current: Character, value: string) => setFeatPlanChoice(current, entryIndex, 'grantPick_0', value, 0);
            slots.push({ ...common, id: `${parentId}-grantPick_0`, level: entry.level, prompt: labels.t('featChoice.grantSkill'),
                choiceIndex: 0, value: lore ? 'Lore' : skill ?? '', select,
                options: options.map(value => ({ value, label: labels.getName(skills.find(s => s.name === value)!) })),
            });
            if (lore) slots.push({ ...common, id: `${parentId}-quahLore`, level: entry.level, prompt: labels.t('featChoice.grantLore'),
                text: true, value: skill ?? '', options: getLoreSuggestions(baseline, labels.language, skill),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'quahLore', value),
            });
            return;
        }
        if (feat.id === 'secret-speech') {
            const { saved, taken } = societyChoices(character, position);
            const labelOf = (value: string) => {
                const known = SECRET_SOCIETIES.find(s => s.value === value);
                return known ? labels.t(known.labelKey) : value;
            };
            const options = SECRET_SOCIETIES.filter(s => !taken(s.value)).map(({ value }) => ({ value, label: labelOf(value) }));
            slots.push({ ...common, id: `${parentId}-secretSociety`, level: entry.level, prompt: labels.t('featChoice.secretSociety'),
                text: true, value: taken(saved) ? '' : saved, duplicate: taken(saved), valueLabel: labelOf(saved), options,
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'secretSociety', value),
            });
        }
        if (feat.id === 'pet') {
            const pet = petRules(entry.grantedBy, entry.choiceMap);
            if (!pet) return;
            const add = (flag: string, prompt: string, ids: string[], fixed?: string) => {
                const raw = fixed ?? textPick(entry.choiceMap?.[flag]);
                const text = flag === 'petType' && !fixed;
                const duplicate = pet.flags.includes(flag) && pet.pool(flag).includes(raw) && !ids.includes(raw);
                const value = !duplicate && (text || ids.includes(raw)) ? raw : '';
                const options = ids.map(value => ({
                    value, label: labels.t(flag === 'petSpeed' ? `battleForm.speed.${value}` : `featChoice.pet.${value}`),
                    // The ordinary abilities are explained by Pet. Pirate's Pet also offers six familiar abilities.
                    ...(flag === 'petAbility3' && !PET_ABILITIES.includes(value)
                        ? { description: describe(getFamiliarCatalog().find(a => a.id === `fam-${value}`)) } : {}),
                }));
                slots.push({ ...common, id: `${parentId}-${flag}`, level: entry.level, prompt, value, options, text,
                    ...(text ? { valueLabel: options.find(o => o.value === value)?.label ?? value } : {}),
                    ...(duplicate ? { duplicate, valueLabel: labels.t(`featChoice.pet.${raw}`) } : {}),
                    select: (current, value) => setFeatPlanChoice(current, entryIndex, flag, value),
                });
            };
            add('petType', labels.t('featChoice.petType'), pet.eagle ? ['eagle'] : ['cat', 'bird', 'rodent'], pet.eagle ? 'eagle' : undefined);
            add('petHabitat', labels.t('featChoice.petHabitat'), pet.aquatic ? ['aquatic'] : PET_HABITATS, pet.aquatic ? 'aquatic' : undefined);
            pet.fixed.forEach(id => add('petFixed-' + id, labels.t('featChoice.petFixed'), [id], id));
            pet.flags.forEach((flag, i) => add(flag, `${labels.t('featChoice.petAbility')} ${i + 1}`, pet.options(flag)));
            if (pet.speeds.length) add('petSpeed', labels.t('featChoice.petSpeed'), pet.speeds);
        }
        if (feat.id === 'animist-dedication') {
            const bound = getApparitionById(entry.choiceMap?.apparition ?? '');
            slots.push({ ...common, id: `${parentId}-apparition`, level: entry.level,
                prompt: labels.t('builder.apparitionBond'), value: bound?.id ?? '',
                options: ANIMIST_APPARITIONS.map(a => {
                    const cantrip = a.spells.find(s => s.rank === 0);
                    const spell = cantrip && labels.getName(getSpellBySlug(cantrip.id) ?? cantrip);
                    const lores = a.loreSkills.map(name => labels.language === 'it' ? getLoreNameIt(name) ?? name : name);
                    const description = [describe(a), spell && `${labels.t('builder.cantrip')} — ${spell}`, lores.join(', ')].join('<br>');
                    return { value: a.id, label: labels.getName(a), description };
                }),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'apparition', value),
            });
            if (bound) slots.push({ ...common, id: `${parentId}-apparitionAttunement`, level: entry.level, optional: true,
                prompt: labels.t('builder.apparitionAttunement'),
                value: entry.choiceMap?.apparitionAttunement === bound.id ? bound.id : 'none',
                options: [{ value: bound.id, label: labels.getName(bound) }, { value: 'none', label: labels.t('common.none') }],
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'apparitionAttunement', value),
            });
        }
        if (feat.id === "kreighton's-cognitive-crossover") {
            // These are the two directions of a reaction, never grants of skill training.
            const { picks, lore } = crossoverPicks(entry, labels.language);
            const allowed = skills.filter(s => CROSSOVER_SKILLS.includes(s.id));
            CROSSOVER_FLAGS.forEach((flag, i) => {
                const { value: other, label: trigger } = picks[1 - i];
                slots.push({ ...common, id: `${parentId}-${flag}`, level: entry.level,
                    prompt: trigger ? labels.t('featChoice.crossoverRetry').replace('{skill}', () => trigger) : `${labels.t('label.skill')} ${i + 1}`,
                    value: picks[i].value,
                    options: allowed.filter(s => s.id !== other)
                        .map(s => ({ value: s.id, label: labels.getName(s) })),
                    select: (current, value) => setFeatPlanChoice(current, entryIndex, flag, value),
                });
            });
            if (CROSSOVER_FLAGS.some(flag => entry.choiceMap?.[flag] === 'lore')) {
                // A skill already known is a valid choice too.
                slots.push({ ...common, id: `${parentId}-crossoverLore`, level: entry.level, text: true,
                    prompt: labels.t('featChoice.grantLore'), value: lore,
                    options: getLoreSuggestions({ ...character, skills: [] }, labels.language, lore),
                    select: (current, value) => setFeatPlanChoice(current, entryIndex, 'crossoverLore', crossoverLore(value)),
                });
            }
        }
        // Only the predicates read the facts, and they depend on the level alone: built once per level, when first needed
        const factsLevel = slotLevel;
        const getFacts = () => {
            if (character !== plan) return boxFacts({ ...character, level: factsLevel });
            let found = factsByLevel.get(factsLevel);
            if (!found) factsByLevel.set(factsLevel, found = boxFacts({ ...character, level: factsLevel }));
            return found;
        };
        // «If you already have the Qi Spells feat» (Jalmeri Heavenseeker): what this very copy grants is not «already had», as for its GrantItems
        let factsBefore: ReturnType<typeof getFacts> | undefined;
        const getFactsBefore = () => {
            if (factsBefore) return factsBefore;
            const own = new Set(grantsLeavingWith(character.feats, [character.feats[position]]));
            return factsBefore = own.size ? boxFacts({ ...character, level: factsLevel, feats: character.feats.filter(f => !own.has(f)) }) : getFacts();
        };
        const originFixed = getOriginFeatPreset(character, entry).flags;
        const enhancementPicks = () => (augmentationPicks ??= getCharacterEnhancementPicks(getActiveFeats(character))).get(entry) ?? [];
        choices.forEach((choice, index) => {
            // A heritage or background can fix the choice of the feat it grants («Assurance (Thievery)»): nothing to ask
            if (originFixed.includes(choice.flag)) return;
            // Tactical Excellence / Expansion: their two tactics are picked in the «Tactics» row of the plan (they enlarge the folio); Foundry's
            // ChoiceSets of actions have no list here and would stay as two empty rows that can never be filled
            if ((feat.id === 'tactical-excellence' || feat.id === 'tactical-expansion') && (choice.flag === 'firstTactic' || choice.flag === 'secondTactic')) return;
            // These answers live in the Barbarian, Thaumaturge and Psychic archetype windows.
            if ((feat.id === 'elemental-evolution' && choice.flag === 'damage')
                || (feat.id === 'intense-implement' && choice.flag === 'thirdAdept')
                || (feat.id === 'psi-development' && choice.flag === 'dedicationCantrip')) return;
            if (choice.primaryDeity && character.deityId) return;
            if (feat.id === 'bloodline-mutation' && (choice.rollOption === 'bloodline-mutation-traits' || choice.flag === 'traitTwo')) {
                const first = choices.find(c => c.flag === 'traitOne');
                if (first && getChoiceOptions(first, character).length < 2) return;
            }
            if (choice.rollOption === 'sanctification' && feat.id === 'mortal-herald-dedication') {
                const rule = getDeityById(character.deityId ?? '')?.sanctification;
                if (!rule?.what.length || rule.modal === 'must' || rule.what.some(t => t === character.sanctification)) return;
            }
            // Adopted Ancestry granted by a feat that fixes the ancestry (Elemental Existence: oread) on a sheet saved with no pick: the feat has decided, the box would offer 54
            // ancestries without it (and a pick there would hide the fixed one); getAdoptedAncestrySlugs reads the fixed value
            if (feat.name === 'Adopted Ancestry' && choice.flag === 'ancestry' && !getFeatChoiceValue(entry, feat, 'ancestry') && grantedAncestryPreset(entry)) return;
            // A gate can fix a granted feat's choice (Wood: Terrain Expertise, forest).
            if (gateFixedChoice(character, entry, feat, choice.flag)) return;
            // Additional Lore granted for a fixed Lore (Eagle Knight Dedication: Politics): nothing to ask
            if (feat.id === 'additional-lore' && entry.source === 'bonus' && isPresetGrantedLore(entry.grantedBy, entry.choices?.[0])) return;
            if (feat.id === 'specialty-crafting' && entry.source === 'bonus' && getFeatById(entry.grantedBy)?.id === 'woodworker') return;
            // First acquisition: one energy type. Second acquisition: two more (description, not level alone).
            if (!isChoiceAsked(character, position, feat, index)) return;
            if (isUnpickedEnhancement(choice.rollOption, enhancementPicks())) return;
            // The lesser list of Greater Augmentation goes away with its first pick, saved value or not
            if (needsLesserAugmentation(choice.predicate) && !enhancementPicks().includes('lesser-augmentation')) return;
            // A sub-choice of an Enhancement is already decided above, with the planned feats: the enhanced feat can sit in a later slot than
            // the Augmentation (reconfiguring takes it), and the facts of the Augmentation's level would not have it yet
            // A saved answer keeps its box, unless only the feat's own grant seems to meet the condition: there it gives nothing
            if (choice.predicate && !choice.rollOption?.startsWith('enhancement:') && feat.id !== 'versatile-mutation' && evaluateSheetPredicate(choice.predicate, getFactsBefore()) === 'fail'
                && (!indexedValues[index] || evaluateSheetPredicate(choice.predicate, getFacts()) !== 'fail')) return;
            if (innateSelections.some(s => s.key === choice.flag) || choice.flag === 'tradition' && innate?.traditionChoice?.length) return;
            if (choice.showWhen && values[choice.showWhen.flag] !== choice.showWhen.value) return;
            // "Trained in X or Y; if already trained in both, a skill of your choice" (Monk Dedication): once every listed
            // skill is already trained the fixed pick is moot and only the free-skill fallback stays. A saved value is kept.
            if (choice.flag === 'skill' && !indexedValues[index] && !additional.some(c => c.flag === choice.flag)
                && additional.some(c => c.type === 'skill' && /^(conditionalSkill_both|conditionalSkill_\d+|grantPick_\d+)$/.test(c.flag))) {
                const listed = getChoiceOptions(choice, baseline, values);
                const isTrained = (n: string) => (baseline.skills || []).some(s => (s.name.toLowerCase() === n.toLowerCase()) && s.proficiency !== 'untrained');
                if (listed.length > 0 && listed.every(isTrained)) return;
            }
            // Basic Dogma's Domain Initiate has its own granted feat and domain slot.
            if (feat.id === 'basic-dogma' && choice.flag === 'domainInitiate') return;
            // Dedication to the Five and the like pick the domain of the Domain Initiate they grant: no second menu on that copy
            if (isDomainInitiateFromFeat(entry)) return;
            // Manifold Modifications: the same slot as the Inventor window («modifica iniziale aggiuntiva»), saved in the same place
            if (feat.id === 'manifold-modifications' && choice.flag === 'modification') {
                // Armatura e arma: il valore è quello della ChoiceSet; costrutto e mortaio non ne hanno una, è il nome
                const valueOf = (name: string) => choice.options?.find(o => modificationName(o.value) === name)?.value ?? name;
                const taken = (character.inventorModifications || []).find(m => m.level === 8)?.name;
                const offered = getInventorSlotOptions(character, 8);
                // Cambiata innovazione: la modifica salvata non è di questa, resta salvata e la casella lo dice
                const foreign = !!taken && !offered.some(o => o.name === taken);
                slots.push({ ...common, id: `${parentId}-${choice.flag}`, level: entry.level, choiceIndex: index, prompt: choicePrompt(choice, labels),
                    value: taken && !foreign ? valueOf(taken) : '',
                    ...(getUnfitModification(character, 8) ? { stalePick: { label: modificationLabel(taken!, labels), reason: 'innovation' as const } } : {}),
                    options: offered.map(({ name }) => ({ value: valueOf(name), label: modificationLabel(name, labels) })),
                    select: (current, value) => recalculateCharacter(withInventorModification(current, 8, modificationName(value))),
                });
                return;
            }
            // A saved spell slug with no spell in the data grants nothing: the question is asked again
            let stored = indexedValues[index];
            const freeSkill = choice.flag.startsWith('grantPick_') && choice.options?.some(o => o.value === 'Lore');
            if (freeSkill && stored.endsWith(' Lore')) stored = 'Lore';
            if (choice.classSpell === 'parallel-breakthrough' && character.psychicParallelBreakthrough !== undefined) {
                stored = choiceSlug(character.psychicParallelBreakthrough);
            }
            if (choice.classSpell === 'diverse-mystery') stored = character.oracleChoices?.diverseMysterySpell ?? stored;
            // Second Blessing: the second of the Champion's blessings, wherever it was picked (this box or the Champion window)
            let takenFirst = false;
            if (feat.id === 'second-blessing' && choice.flag === 'blessing') {
                const second = getSelectedBlessings(character)[1];
                stored = choice.options?.find(o => blessingOfPick(o.value) === second)?.value ?? stored;
                // La scelta di questa casella è diventata la prima (presa poi nella finestra a un livello più basso): non vale
                takenFirst = !second && !!stored && blessingOfPick(stored) === character.championData?.blessingSelections?.[0];
            }
            if (choice.flag === 'tradition' && esoteric?.selected) stored = esoteric.selected;
            const storedSpell = choice.type === 'spell' && stored ? choiceSpell(stored) : undefined;
            // Keep the first of two identical cantrips. The second box names the old answer in its warning.
            const repeatedSpell = storedSpell && choice.distinctFromFlags?.some(flag =>
                choices.findIndex(c => c.flag === flag) < index && values[flag] && sameSpellChoice(values[flag], stored));
            // Use the option's own identity (explicit lists use slugs, filtered lists use ids).
            const raw = choice.type !== 'spell' || !stored ? stored
                : choice.classSpell === 'parallel-breakthrough' && storedSpell ? choiceSlug(storedSpell.name)
                : storedSpell && !repeatedSpell && fitsSpellChoice(choice, storedSpell)
                    ? choice.filter?.slugs?.find(s => choiceSpell(s)?.id === storedSpell.id) ?? storedSpell.id : '';
            // "If already trained, a skill of your choice" (Spellshot Dedication...): offering an already-trained skill would waste the pick
            const untrainedOnly = choice.requireUntrained || /^conditionalSkill_/.test(choice.flag);
            const menuChoice = untrainedOnly ? { ...choice, requireUntrained: true } : esoteric?.menuChoice(choice) ?? choice;
            let options = getChoiceOptions(menuChoice, untrainedOnly || armorStep || choice.flag === 'animalSenses' || choice.baselineRank || choice.saveRank ? baseline : character, values, entry.level);
            if (feat.id === 'second-ikon' && choice.flag === 'ikon' && raw && !options.includes(raw)) takenFirst = true;
            if (stepSkill(choice)) {
                if (choice === restricted && !available.length) return;
                // An old duplicate leaves the first answer valid. Ignore closed or stale
                // replacements, especially one now reserved for the last restricted option.
                const others = choices.flatMap((c, i) => {
                    const value = indexedValues[i].toLowerCase();
                    if (i === index || !stepSkill(c) || !value || (i > index && value === raw.toLowerCase())) return [];
                    return c.options?.some(o => o.value.toLowerCase() === value) ? [value] : [];
                });
                options = options.filter(o => o === 'Lore' || unknown(o) && !others.includes(o.toLowerCase()));
            } else if (choice.type === 'skill') {
                const allowed = restrictedChoiceSkills(character, entry, feat.id);
                if (allowed) options = options.filter(skill => allowed.includes(skill));
                // "Lore" is a family, not one skill (Natural Skill: two different Lores are allowed)
                const others = choices.filter(c => c.type === 'skill' && c.flag !== choice.flag).map(c => String(values[c.flag] ?? '').toLowerCase()).filter(v => v !== 'lore');
                options = options.filter(o => !others.includes(String(o).toLowerCase()));
            }
            if (choice.associatedSkillFlag) {
                // A skill feat "associated with" the skill picked in the other choice; nothing to pick until that skill is chosen
                const skill = values[choice.associatedSkillFlag];
                options = skill ? options.filter(id => prerequisitesNameSkill(getFeatById(id)?.prerequisites, skill)) : [];
            }
            let unmetPrerequisites = false;
            if (choice.type === 'feat') {
                // Prerequisites of the picked feat are judged on the build at the level the choice is made (once per level)
                let atEntryLevel: Character | undefined;
                // A waiver changes only the feat's minimum level. Read all other requirements at the slot.
                const featSlotLevel = Math.max(slotLevel, choice.minLevel ?? 0);
                // A class feat granted through a multiclass archetype can use that Dedication
                // for the class branch of a shared prerequisite. This also applies to a saved pick.
                const grantTraits = grantingFlags.has(choice.flag) && feat.traits.includes('archetype')
                    ? choice.filter?.traits : undefined;
                const acquired = feat.id === 'multifarious-muse'
                    ? { feats: getFeatsInPlay({ ...character, level: slotLevel }), variantRules: character.variantRules } : character;
                const meets = (option: NonNullable<ReturnType<typeof getFeatById>>) => {
                    // Temporary ranks do not satisfy a permanent feat prerequisite.
                    atEntryLevel ??= withPermanentSkillRanks(planCharacterAtLevel(character, featSlotLevel, recalculate));
                    return checkPrerequisites(choice.ignoreFeatLevel ? { ...option, level: featSlotLevel } : option, atEntryLevel, undefined, grantTraits).met;
                };
                // The granted feat already belongs to the character. Check its
                // requirements separately from the ownership filter for new picks.
                const saved = raw && grantingFlags.has(choice.flag) && getFeatById(raw);
                if (saved) unmetPrerequisites = !meets(saved);
                options = options.filter(id => {
                    const option = getFeatById(id);
                    if (!option || (!choice.ignoreFeatLevel && option.level > featSlotLevel)) return false;
                    if (feat.id === 'multifarious-muse' && !matchesMuse(option, values.muse)) return false;
                    // Already taken and not repeatable: not offered (a saved pick is kept below)
                    if (!isRepeatableFeat(option) && isFeatTaken(acquired, option)) return false;
                    if (feat.id === 'skill-mastery') {
                        const pickedSkills = [values.skillMaster, values.skillExpert].filter(Boolean).map(s => s.toLowerCase());
                        if (!pickedSkills.some(s => option.prerequisites.some(p => p.toLowerCase().includes(s)))) return false;
                    }
                    return meets(option);
                });
            }
            // The same skill offered at two ranks, each gated by its own predicate (Aldori Duelist Dedication: untrained -> trained,
            // trained -> expert): only the options that apply to the build before this feat are offered
            const optionDefs: Array<{ value: string; label: string; predicate?: unknown }> = choice.options ?? [];
            // (not Sprite's Spark, whose options share a damage type's label and are decided by the heritage)
            const rankGated = isHeritageKeyed(optionDefs) ? [] : optionDefs.filter(o => o.predicate && optionDefs.some(p => p !== o && p.label === o.label));
            // A saved pick whose rank the skill is already past gives nothing: it stays in the box and is named so
            let spentPick = '';
            if (rankGated.length) {
                // Ranks are always read without this feat (Automaton Augmentation: the whole sheet already has the picked one)
                const before = needsBaseline ? baseline : withoutEntry(enhancedFeatLevel(character, choice.rollOption));
                const atLeastFacts = boxFacts({ ...before, level: slotLevel });
                // Exact rank: «trained» for who is untrained, «expert» for who is trained, neither past that
                const exactFacts = { ...atLeastFacts, exactSkillRank: true };
                const gatedBy = (v: unknown) => rankGated.find(o => o.value === v);
                options = options.filter(v => {
                    const gated = gatedBy(v);
                    return !gated || evaluateSheetPredicate(gated.predicate, exactFacts) !== 'fail';
                });
                const saved = gatedBy(raw);
                if (saved && !options.includes(raw)) {
                    // An Enhancement's pick only names the skill (its rank follows the skill): the saved one stands in the box for its twin
                    if (choice.rollOption?.startsWith('enhancement:')) options = options.filter(v => gatedBy(v)?.label !== saved.label);
                    else if (evaluateSheetPredicate(saved.predicate, atLeastFacts) !== 'fail') spentPick = raw;
                }
                // Both skills past every offered rank and nothing saved: nothing to ask
                if (!raw && options.length === 0) return;
            }
            // An Enhancement the character does not have, or one a lower Augmentation already gives: the pick stays, named as inactive
            if (choice.rollOption === 'enhancement' && raw && !enhancementPicks().includes(raw)) spentPick = raw;
            // A repeatable feat takes something different each time: what the other copies hold is not offered
            const held = heldByOtherCopies(character, position, feat, choices, index);
            const specialties = feat.id === 'specialty-crafting' ? otherSpecialties(plan, entryIndex) : [];
            const heldElsewhere = (value: string) => held(value) || specialties.includes(value);
            options = options.filter(o => !heldElsewhere(o));
            // (Order Cross-Training: a pick that has become your own order gives nothing, like one another copy holds)
            const duplicate = !!raw && (heldElsewhere(raw) || (choice.flag === HELLKNIGHT_CROSS_ORDER_FLAG && raw === getHellknightOrder(character)));
            // Rank-gated skill and associated-feat picks with nothing to offer and nothing saved (no skill at the starting rank yet, or no skill
            // chosen above): no slot, not an empty menu
            if (((choice.baselineRank && !choice.raisesRank) || choice.associatedSkillFlag) && !raw && options.length === 0) return;
            // A choice the heritage decides (Foxfire, Sprite's Spark): the box says what the sheet does (grantedUnarmedStrikes, withHeritageDefault):
            // a saved pick the heritage no longer allows is not shown as the value, and the only option left is the value with nothing picked
            const byHeritage = optionDefs.some(o => JSON.stringify(o.predicate ?? '').includes('self:heritage:'));
            // Same for a pick the slot level does not reach (Precious Alloys: adamantine below 13th)
            const belowLevel = !!raw && pickBelowLevel(choice, raw, slotLevel);
            const style = choices.some(c => c.flag === 'swashbucklersStyle') ? String(values.swashbucklersStyle ?? '') : undefined;
            const outOfStyle = !!raw && pickOutOfStyle(choice, raw, style);
            // Free-text Lore (Additional Lore, Natural Skill, curated Lore grants)
            const loreText = choice.type === 'text' && (choice.prompt === GRANT_PICK_PROMPTS.lore || choice.prompt === LORE_SUBCATEGORY_PROMPT);
            // A rank given to a Lore only its own feat raises does nothing: not offered, and a saved one is to pick again
            const givesRank = loreText || !!choice.raisesRank || choice.flag.startsWith('grantPick_');
            const isFixedRank = (value: string) => givesRank && hasFixedRankLore(character, value, Math.max(character.level, slotLevel));
            options = options.filter(o => !isFixedRank(o));
            // A replacement may now be granted by the chosen order, bloodline, etc.
            // Check the grant's own menu before restoring saved options for display.
            const excludedPick = skillGrant?.excludeGranted && choice.flag.startsWith('grantPick_')
                && choice.options && !choice.options.some(o => o.value === canonicalSkillName(raw));
            const faith = raw && ['deityDomains', 'deityAlternateDomains', 'ownedClericDomains'].includes(choice.optionsSource ?? '')
                ? splinterFaith(character) : undefined;
            const excludedDomain = faith && (choice.optionsSource === 'ownedClericDomains' ? !getSelectedDomains(character).includes(raw)
                : !keepsDeityDomain(faith, raw, choice.optionsSource === 'deityAlternateDomains'));
            const unavailable = !!raw && (excludedPick || isFixedRank(raw) || excludedDomain
                || (stepSkill(choice) && !options.includes(raw))
                || ((choice.creatureTraits || choice.rollOption === 'sanctification') && !options.includes(raw))
                || (choice.classSpell && !options.includes(raw))
                || (choice.optionsSource === 'splinterDomains' && !options.includes(raw))
                || ((armorStep || choice.flag === 'animalSenses' || choice.optionsSource === 'exemplarIkons') && !options.includes(raw))
                || (esoteric && choice.flag === 'tradition' && !choice.options?.some(o => o.value === raw))
                || (feat.id === 'multifarious-muse' && choice.type === 'feat'
                    && !matchesMuse(getFeatById(raw), values.muse)));
            const stale = unavailable || belowLevel || outOfStyle || takenFirst || (byHeritage && raw && !options.includes(raw)) ? raw : '';
            // What the sheet does with nothing picked: the only option of the heritage, or luminous spark for a heritage outside the list
            const heritageDefault = !byHeritage ? '' : options.length === 1 ? options[0]
                : options.length > 1 && isHeritageKeyed(optionDefs) ? luminousSpark(choice.options ?? [])?.value ?? '' : '';
            const shown = stale ? (outOfStyle || takenFirst ? '' : heritageDefault) : raw || heritageDefault;
            if (outOfStyle || takenFirst) options = options.filter(o => o !== raw);
            // Keep saved values visible, including values no longer available after changing another build choice.
            if (shown && !options.includes(shown)) options = [shown, ...options];
            const deity = choice.optionsSource === 'splinterDomains' && character.deityId ? getDeityById(character.deityId) : undefined;
            const external = (id: string) => deity && !deity.domains.includes(id) && !deity.alternateDomains?.includes(id);
            // Resolve the kind of content from the choice, not just its spelling: a domain, weapon or sense
            // can have the same slug as a spell. A Foundry id, on the other hand, identifies a single entry.
            const namedSpell = choice.flag === ARCHETYPE_SPELL_PICK_FLAG || SPELL_NAME_FLAGS.includes(choice.flag);
            const optionSource = (value: string) => {
                if (choice.optionsSource === 'automatonEnhancements') return getFeatById(value);
                if (choice.type === 'feat') return getFeatById(value);
                if (choice.type === 'spell' || choice.flag === 'animalShapeForm') return getSpellById(value) ?? getSpellBySlug(value);
                if (namedSpell) return getSpells().find(s => s.name === value);
                const source = choiceSource(choice.flag)?.find(o => o.id === value);
                if (source) return source;
                if (choice.flag === 'school') return getSpecializationById(value) ?? getArcaneSchoolById(value) ?? undefined;
                const option = choice.options?.find(o => o.value === value);
                if (option?.nameKind === 'heritage') return getHeritageById(value) ?? heritages.find(h => h.name === option.label);
                if (option?.nameKind === 'ancestry') return getAncestryById(value) ?? getAncestryById(option.label);
                if (/^[A-Za-z0-9]{16}$/.test(value)) {
                    return getSpellById(value) ?? getFeatById(value) ?? getHeritageById(value) ?? getSpecializationById(value) ?? undefined;
                }
                if (choice.type === 'string' && option && !option.nameKind) {
                    const spec = getSpecializationById(value);
                    if (spec?.name === option.label) return spec;
                }
            };
            const optionLabel = (rawValue: string) => {
                const value = String(rawValue ?? '');
                if (choice.creatureTraits) return localizeTrait(value, labels.language, labels.t, true);
                if (choice.primaryDeity || choice.optionsSource === 'syncretismDeities') {
                    const god = getDeityById(value);
                    return god ? labels.getName(god) : labels.t('featChoice.unknownValue');
                }
                if (choice.optionsSource === 'surkiEvolutions') {
                    const key = 'featChoice.surki.' + value;
                    const name = labels.t(key);
                    if (name && name !== key) return name;
                }
                const entity = choice.type === 'feat' ? getFeatById(value) : choice.type === 'spell'
                    ? (choice.classSpell ? choiceSpell(value) : getSpellById(value)) : undefined;
                if (entity) return labels.getName(entity);
                const named = choice.options?.find(o => o.value === value);
                if (named?.nameKind) return namedOptionLabel(named, labels.language, labels.t);
                // Adopted Ancestry filled by another feat with a versatile heritage's trait (Elemental Existence: «oread»): its name
                if (choice.options?.some(o => o.nameKind === 'ancestry')) {
                    const heritage = getHeritages().find(h => !h.ancestrySlug && choiceSlug(h.name) === value);
                    if (heritage) return namedOptionLabel({ label: heritage.name, value, nameKind: 'heritage' }, labels.language, labels.t);
                }
                // Feat options given as compendium uuids (Captain Dedication: Group Coercion / Group Impression)
                const granted = value.startsWith('Compendium.') ? resolveGrantedFeat(value) : undefined;
                if (granted) return labels.getName(granted);
                // Class features given as compendium uuids (Second Blessing: Blessed Armament / Shield / Swiftness): the class feature's name
                const classFeatureRef = /^Compendium\.pf2e\.classfeatures\.Item\.(.+)$/.exec(value)?.[1];
                if (classFeatureRef) return (labels.language === 'it' && getClassFeatureNameIt(classFeatureRef)) || classFeatureRef;
                // Same choice, value saved as a slug by old or hand-written data ("blessed-shield"): never the raw slug
                if (/^[a-z]+(-[a-z]+)*$/.test(value) && choice.options?.some(o => o.value.startsWith('Compendium.pf2e.classfeatures.'))) {
                    const name = value.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
                    if (labels.language !== 'it') return name;
                    return getClassFeatureNameIt(name) || labels.t('featChoice.unknownValue');
                }
                // Proficiency-rank options (Linguist, Dandy, Red Mantis Assassin): "Society: Trained"
                const rankLabel = proficiencyRankOptionLabel(value, choice.options?.find(o => o.value === value), labels);
                if (rankLabel) return rankLabel;
                // Cleric / Champion / Oracle domains (value = domain id): the Italian domain name
                if (choice.optionsSource?.endsWith('Domains') || choice.optionsSource === 'syncretismBenefit') {
                    if (labels.language === 'it' && choice.optionsSource === 'syncretismBenefit' && value === SYNCRETISM_FAVORED_WEAPON) return labels.t('deity.favoredWeapon');
                    const domain = DOMAINS[value];
                    if (domain && external(value)) return `${labels.getName(domain)} — ${labels.t('featChoice.externalDomain')}`;
                    if (domain) return labels.getName(domain);
                }
                // Designated weapon (Signature Weapon...): the value is the inventory object's instanceId; an object that is gone shows «no weapon designated»
                if (choice.optionsSource === 'designatedWeapon') {
                    // Aristocratic Arms keeps the weapon of a pick: with the copy gone the row still says which type is selected
                    const type = resolveDesignated(character, value) ? undefined : rememberedTypeName(entry, value, labels.language);
                    return type ? labels.t('designated.typeOnly').replace('{weapon}', type) : designatedLabel(character, value, labels.t('designated.none'), labels.language);
                }
                // Owned weapons: the value is the slug of a catalogue weapon (the raw label is its English name)
                if (choice.optionsSource === 'ownedWeapons') {
                    const weapon = getWeapons().find(w => choiceSlug(w.name) === value);
                    if (weapon) return labels.getName(weapon);
                }
                // Advanced Weapon Training (ChoiceSet weaponGroups): the weapon group, as in the Fighter weapon-group picks
                if (choice.flag === 'group' && value in WEAPON_GROUP_NAMES_IT) return weaponGroupLabel(value, labels.language);
                // Twin Stars / Hurl at the Horizon (value = ikon id): the ikon's Italian name (nameIt), as in the Exemplar modal and plan slots
                if (choice.optionsSource === 'exemplarIkons' || choice.flag === 'firstIkon' || choice.flag === 'ikon') {
                    const ikon = getIkonById(value);
                    if (ikon) return labels.getName(ikon);
                }
                // Lesser / Greater Augmentation (value = slug of the Automaton feat whose Enhancement is gained): the feat's localized name
                if (choice.optionsSource === 'automatonEnhancements') {
                    const enhanced = getFeatById(value);
                    if (enhanced) return labels.getName(enhanced);
                }
                // Witch lessons (value = lesson slug): same Italian name as the Witch modal
                if (labels.language === 'it') {
                    const lesson = getWitchLesson(value);
                    if (lesson) return lesson.nameIt;
                }
                // Options labelled with a Foundry key (skill / trait / none): Eldritch Researcher, Spellmaster's Resilience, Red Mantis Assassin
                const foundryLabel = localizeFoundryOptionLabel(choice.options?.find(o => o.value === value)?.label, labels.language, labels.t, labels.getName, choice.prompt);
                if (foundryLabel) return foundryLabel;
                // "You learn either X or Y focus spell" archetype feats: the value is the English spell name
                if (namedSpell) {
                    const spell = getSpells().find(sp => sp.name === value);
                    if (spell) return labels.getName(spell);
                }
                // Favored Terrain (Ranger): the value is the English slug, the label comes from the Ranger terrain names
                if (choice.flag === 'terrain' && (FAVORED_TERRAINS as readonly string[]).includes(value)) return labels.t(`ranger.terrain.${value}`);
                if (choice.flag === 'favoredPrey') return labels.t(`ranger.favoredPrey.${value}`);
                // Spellcasting tradition options (Eldritch Archer / Cathartic Mage Dedication...): the tradition trait, localized
                if (choice.flag === 'tradition' && TRADITIONS.includes(value.toLowerCase())) return localizeTrait(value.toLowerCase(), labels.language, labels.t, true);
                // Sorcerer bloodlines (Crossblooded Evolution, Sorcerer Dedication): the class's Italian bloodline names
                if (labels.language === 'it' && choice.flag === 'bloodline') {
                    const bloodline = (CLASS_SPECIALIZATIONS_BY_NAME['Sorcerer'] || []).flatMap(t => t.options).find(o => o.id.replace(/^bloodline[_-]/, '') === value);
                    if (bloodline?.nameIt) return bloodline.nameIt;
                }
                // Wizard Dedication arcane school (value = Foundry id): same Italian school names as the Wizard class
                if (labels.language === 'it' && choice.flag === 'school') {
                    const schoolName = getArcaneSchoolName(value, 'it');
                    if (schoolName) return schoolName;
                }
                // Kineticist Dedication gate: the element name, as in the Kineticist class plan
                const gateElement = choice.flag === 'elementOne' ? getKineticistElementFromGateId(value) : null;
                if (gateElement) return labels.t(`traits.${gateElement}`);
                // Fighter / Monk / Ranger... Dedication "Strength or Dexterity" choice
                if (choice.flag === 'attribute' && /^(str|dex|con|int|wis|cha)$/.test(value)) return labels.t(`ability.${value}`);
                // Ghost Hunter / Oatia Skysage... Lore options
                if (labels.language === 'it' && /\sLore$/.test(value)) {
                    const loreIt = getLoreNameIt(value);
                    if (loreIt) return loreIt;
                }
                // Class sub-choices of a Dedication (Barbarian instinct, Druid order, Witch patron, Inventor innovation, Kineticist gate...):
                // the Italian name of the class's own specialization; the label must be that specialization's English name
                if (labels.language === 'it') {
                    const optionLabelEn = choice.options?.find(o => o.value === value)?.label;
                    const spec = [value, `instinct_${value}`, `instinct-${value}`].map(getSpecializationById).find(Boolean);
                    if (spec?.nameIt && optionLabelEn === spec.name) return spec.nameIt;
                    // Foundry-id entries without an Italian name (Druid orders): the hand-written entry with the same English name
                    const sameName = optionLabelEn
                        ? Object.values(CLASS_SPECIALIZATIONS_BY_NAME).flat().flatMap(t => t.options).find(o => o.name === optionLabelEn && o.nameIt)
                        : undefined;
                    if (sameName?.nameIt) return sameName.nameIt;
                }
                const skill = skills.find(s => s.name?.toLowerCase() === value.toLowerCase() || s.id === value);
                return skill ? labels.getName(skill) : getChoiceOptionText(value, choice, labels.t);
            };
            // The menu order needs the English name too: the one the data lists the option by (of this pick: flags can repeat)
            const sourceNames = new Map(choiceSource(choice.flag)?.map(o => [o.id, o.name]));
            const listedLabels = new Map(choice.options?.map(o => [o.value, o.label]));
            const englishNoted = (value: string, shown: string) => {
                if (labels.language !== 'it') return shown;
                const listed = listedLabels.get(value);
                // A Foundry key («PF2E....») as the data label: its English words
                names.note(shown, sourceNames.get(value)
                    ?? localizeFoundryOptionLabel(listed, 'en', englishOptionText, entity => entity.name, choice.prompt)
                    ?? (listed?.startsWith('PF2E.') ? getChoiceOptionText(value, choice, englishOptionText) : listed));
                return shown;
            };
            // Domain choices (Domain Initiate, Advanced Domain...): describe the picked domain and its initial focus spell, not the generic feat text
            const isDomainChoice = !!choice.optionsSource?.endsWith('Domains') || choice.optionsSource === 'syncretismBenefit';
            const domainDescription = (value: string): string | undefined => {
                const domain = DOMAINS[value];
                if (!domain) return undefined;
                const spell = getSpellById(domain.initialSpellId);
                const domainText = labels.language === 'it' ? domain.descriptionIt : domain.description;
                const parts = [`<p>${domainText}</p>`];
                if (deity && external(value)) {
                    const taboo = getDeityText(deity, 'anathema', labels.language);
                    parts.push(`<p><strong>${labels.t('featChoice.confirmDomain')}</strong></p>`);
                    if (taboo) parts.push(`<p>${labels.t('deity.anathema')} (${deity.name}) — ${taboo}</p>`);
                }
                if (spell) parts.push(`<p><strong>${labels.t('featChoice.domainSpell')}: ${labels.getName(spell)}</strong></p>`, describe(spell) || '');
                return parts.join('');
            };
            const repeated = choices.filter(c => c.flag === choice.flag).length > 1;
            const number = choices.filter(c => c.prompt === choice.prompt).length > 1
                ? ` ${choices.slice(0, index + 1).filter(c => c.prompt === choice.prompt).length}` : '';
            // The free-text box takes the existing Lores as suggestions, minus the ones the character already has and the ones other
            // copies of this feat name; any other name can still be typed
            const otherLores = !loreText ? [] : character.feats.filter((f, i) => i !== position
                && !isSuspendedFeatGrant(character, f) && getFeatById(f.featId)?.id === feat.id)
                .map(f => getFeatChoiceValue(f, feat, choice.flag, positions[index])).filter((v): v is string => !!v?.trim()).map(v => normalizeLoreName(v).toLowerCase());
            const loreOptions = loreText ? getLoreSuggestions(character, labels.language, raw).filter(o => !otherLores.includes(o.value.toLowerCase()) && !heldElsewhere(o.value) && !isFixedRank(o.value)) : [];
            // A grant's closed menu with nothing left to pick (both already expert) is no box; a saved value keeps it in the list
            // (the same when the other boxes of the grant have taken all of them: nothing saved here, nothing left to offer)
            if (choice.flag.startsWith('grantPick_') && choice.options && !options.length && !raw) return;
            const prerequisite = esoteric?.needsBase
                ? ` — ${labels.getName(getFeatById('esoteric-spellcasting')!)}. ${labels.t('situational.needsChoiceHint')}` : '';
            slots.push({ ...common, id: `${parentId}-${choice.flag}${repeated ? `-${index}` : ''}`, level: Math.max(entry.level, choice.minLevel ?? entry.level), choiceIndex: positions[index],
                // The Dedication's own prompt is generic ("Choice"): the summary would head the row with the feat's name
                prompt: feat.id === 'thaumaturge-dedication' && choice.flag === 'implement' ? labels.t('featChoice.implement') : feat.id === 'swashbuckler-dedication' && choice.flag === 'swashbucklersStyle' ? labels.t('featChoice.style') : `${choicePrompt(choice, labels)}${number}${prerequisite}`, value: shown, text: choice.type === 'text',
                ...(stale ? { stalePick: { label: optionLabel(stale), reason: unavailable ? 'unavailable' as const : belowLevel ? 'level' as const : outOfStyle ? 'style' as const : takenFirst ? 'chosen' as const : 'heritage' as const } } : {}),
                // Hellknight order: optional on its own, required when a feat gives a benefit of your order
                ...((choice.optional || choice.rollOption === 'sanctification') && !(choice.flag === HELLKNIGHT_ORDER_FLAG && needsHellknightOrder(character)) ? { optional: true } : {}),
                ...(duplicate ? { duplicate: true } : {}),
                // A saved spell the data no longer has, or that this choice does not allow: the box is to pick again, the note says what was saved
                ...(stored && !raw ? { stalePick: { label: storedSpell ? labels.getName(storedSpell) : removedSpellName(stored, labels.language), reason: 'unavailable' as const } } : {}),
                ...(choice.type === 'feat' && grantingFlags.has(choice.flag) ? { grantsFeat: true } : {}),
                ...(unmetPrerequisites ? { unmetPrerequisites: true } : {}),
                options: loreText ? loreOptions : options.map(value => ({ value, label: englishNoted(value, optionLabel(value)),
                    description: isDomainChoice ? domainDescription(value) : describe(optionSource(value)) }))
                    .map(o => (spentPick && o.value === spentPick ? { ...o, label: formatMessage(labels.t('featChoice.inactivePick'), { name: o.label }) } : o))
                    // Feat pickers and lists of content names: alphabetical by localized name, not data/level order.
                    .sort((a, b) => choice.type !== 'feat' && !choice.options?.some(o => o.nameKind) ? 0 : a.label.localeCompare(b.label, labels.language === 'it' ? 'it' : 'en', { sensitivity: 'base' })),
                select: (current, value) => {
                    if (value && stepSkill(choice)) {
                        if (current !== plan) {
                            // A second menu may have been open while the first answer changed.
                            const live = getFeatPlanChoices(current, labels, entryIndex).find(b => b.id === `${parentId}-${choice.flag}`);
                            return live?.select(current, value) ?? current;
                        }
                        if (!options.includes(value)) return current;
                    }
                    return setFeatPlanChoice(current, entryIndex, choice.flag, value, positions[index]);
                },
            });
            const child = loreText && isGrantLoreChoice(entry);
            const replacement = loreText && choice.anotherLore && (skillGrant?.picksByStep || feat.id === 'additional-lore');
            if (freeSkill || replacement || child) {
                // A parent's baseline omits its children. The child's own baseline
                // already includes the parent, including only its open answers.
                const before = child || !skillGrant ? withoutEntry() : baseline;
                const earlier = (skillGrant?.steps ?? []).flatMap(s => s.skill?.endsWith(' Lore') ? [s.skill] : []);
                const later: string[] = [];
                choices.forEach((c, i) => {
                    const value = indexedValues[i];
                    if (i === index || !value || value === 'Lore') return;
                    if (c.prompt === GRANT_PICK_PROMPTS.lore || c.prompt === LORE_SUBCATEGORY_PROMPT || value.endsWith(' Lore')) {
                        (i < index ? earlier : later).push(value);
                    }
                });
                for (const copy of additionalLoreCopiesOf(feats, entry.featId)) {
                    if (copy.choices?.[0] && !isSuspendedFeatGrant(character, copy)) later.push(copy.choices[0]);
                }
                const box = freeSkill ? addFreeSkillLore(slots, before, labels, indexedValues[index],
                    (current, value) => setFeatPlanChoice(current, entryIndex, choice.flag, value, positions[index]), earlier, later)
                    : slots[slots.length - 1];
                if (!box) return;
                if (!freeSkill) restrictLorePick(box, before, earlier, later);
                const save = box.select;
                box.select = (current, value) => current === plan ? save(current, value)
                    : getFeatPlanChoices(current, labels, entryIndex).find(b => b.id === box.id)?.select(current, value) ?? current;
            }
        });
        // Verdant Weapon: the one question of the feat, which weapon the seed is (saved apart from `choices`: druidGaps)
        if (isVerdantWeaponFeatId(entry.featId)) {
            // (an inactive entry is set aside by the recalculation, so its old answer is read here)
            const value = character.druidVerdantWeapon ?? legacyVerdantPick(character) ?? '';
            const weapons = getVerdantWeaponOptions(character);
            // A saved weapon the list no longer offers (training lost) stays named in its box
            const kept = value && !weapons.some(w => w.id === value) ? getWeapons().filter(w => w.id === value) : [];
            const options = [...kept, ...weapons].map(w => ({ value: w.id, label: labels.getName(w) }))
                .sort((a, b) => a.label.localeCompare(b.label, labels.language === 'it' ? 'it' : 'en', { sensitivity: 'base' }));
            // «No seed» empties the box. Its value is a word, not '': an option matching an empty box would read as a pick
            const noSeed = 'none';
            slots.push({ ...common, id: `${parentId}-seed`, level: entry.level, prompt: labels.t('druid.verdantWeapon'), value,
                options: value ? [{ value: noSeed, label: labels.t('druid.verdantNoSeed') }, ...options] : options,
                select: (current, picked) => recalculateCharacter({ ...current, druidVerdantWeapon: picked === noSeed ? '' : picked }),
            });
        }
        if (feat.id === 'psychic-dedication') {
            const mind = PSYCHIC_CONSCIOUS_MINDS.find(m => m.id === values.consciousMind);
            slots.push({ ...common, id: `${parentId}-psiCantrip`, level: entry.level,
                prompt: labels.t('builder.psiCantrip'), value: entry.choiceMap?.psiCantrip
                    || (canImportPsychicChoices(character, entry) && character.psychicArchetype?.selectedPsiCantrips?.[0]) || '',
                options: (mind?.standardCantrips || []).map(value => {
                    const spell = getSpells().find(s => s.name === value || s.id === value);
                    return { value, label: labels.getName(spell || { name: value }), description: describe(spell) };
                }),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'psiCantrip', value),
            });
        }
        // Lore mystery: «one Lore skill of your choice», kept apart from the replacement picks so that their slots never move
        if (feat.id === 'oracle-dedication' && getMysteryById(getDedicationMystery(entry))?.loreOfChoice) {
            const pick = savedLorePick(character, entry.choiceMap?.mysteryLore, labels.language, Math.max(character.level, entry.level));
            slots.push({ ...common, id: `${parentId}-mysteryLore`, level: entry.level,
                prompt: labels.t('featChoice.grantLore'), ...pick, text: true, options: getLoreSuggestions(character, labels.language, pick.value),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'mysteryLore', value),
            });
        }
        // Draconic bloodline: the second trained skill and the spell tradition follow the dragon exemplar (a Sorcerer's is the class's)
        if (feat.id === 'sorcerer-dedication' && !isSorcererClass(character) && getDedicationBloodlineKey(entry) === 'draconic') {
            // As for the class's box (featurePlanChoices): a Dragonblood lineage binds the exemplar to its tradition
            const lineage = getDragonbloodLineageTradition(character);
            // The saved pick, not getDedicationExemplar: a forbidden one is not on the sheet, but the box must name it
            const saved = DRACONIC_EXEMPLARS.find(value => value === entry.choiceMap?.draconicExemplar);
            const forbidden = !!lineage && !!saved && saved !== lineage;
            slots.push({ ...common, id: `${parentId}-exemplar`, level: entry.level,
                prompt: labels.t('builder.draconicExemplar'), value: forbidden ? '' : saved ?? '',
                options: DRACONIC_EXEMPLARS.filter(value => !lineage || value === lineage).map(value => ({ value, label: labels.t(`traditions.${value}`) })),
                ...(forbidden ? { stalePick: { label: labels.t(`traditions.${saved}`), reason: 'heritage' as const } } : {}),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, 'draconicExemplar', value),
            });
        }
        if (!innate) return;
        const autoTradition = innate.traditionFromDragonblood ? getDraconicExemplarTradition(character) : getTraditionFromFeat(innate, getActiveFeats(character));
        // The sin or the benefactor's dragon: asked here, unless the feat this one follows is there to answer it
        const pool = innate.pool;
        const poolFeats = getActiveFeats(character).filter(f => f.level <= slotLevel);
        const poolAnswer = getPoolAnswer(innate, entry.choiceMap, poolFeats);
        if (pool && !poolFeats.some(f => resolveInnateSourceKey(f.featId) === pool.fromFeat)) {
            slots.push({ ...common, id: `${parentId}-${pool.key}`, level: entry.level,
                prompt: labels.t(pool.promptKey), value: entry.choiceMap?.[pool.key] || '',
                options: pool.options.map(o => ({ value: o.value, label: labels.getName(o) })),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, pool.key, value),
            });
        }
        // Same fallback as the recalculation: a stored tradition that is not among the options counts as the first option
        const savedPick = innate.spellsFollowTradition && innate.traditionFromFeat ? entry.choiceMap?.spell ?? entry.choices?.[0] : undefined;
        const tradition = autoTradition || resolveSourceTradition(innate, savedPick, { choiceMap: entry.choiceMap, poolAnswer });
        if (!autoTradition && innate.traditionChoice?.length && !(poolAnswer && pool?.tradition)) {
            slots.push({ ...common, id: `${parentId}-tradition`, level: entry.level,
                prompt: labels.t('featChoice.tradition'), value: entry.choiceMap?.[INNATE_TRADITION_KEY] || '',
                options: innate.traditionChoice.map(value => ({ value, label: labels.t(`traditions.${value}`) })),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, INNATE_TRADITION_KEY, value),
            });
        }
        if (innate.variants?.length) {
            slots.push({ ...common, id: `${parentId}-${INNATE_VARIANT_KEY}`, level: entry.level,
                prompt: labels.t('featChoice.innateVariant'), value: entry.choiceMap?.[INNATE_VARIANT_KEY] || '',
                options: innate.variants.map(v => ({ value: v.value, label: labels.t(v.labelKey) })),
                select: (current, value) => setFeatPlanChoice(current, entryIndex, INNATE_VARIANT_KEY, value),
            });
        }
        innateSelections.forEach((selection, selectionIndex) => {
            // The old single question saved only `choices[0]`; on a feat with a question of its own there (a skill) that is not the spell
            const bare = entry.choices?.[0];
            const raw = (innateSelections.length === 1 ? entry.choiceMap?.[selection.key] || (bare && (getSpellById(bare) ?? getSpellBySlug(bare)) ? bare : '')
                : getSavedSelection(entry, selection.key, selectionIndex)) || '';
            // A spell the source no longer offers under that name (Kitsune's Ghost Sound) is the one of today, as in the recalculation
            const stored = innate.renamedPicks?.[raw] ?? raw;
            // A pick made by the old generic question is the spell's slug (Arcane Tattoos, Merge with the Source): same spell
            const savedValue = stored && !getSpellById(stored) ? getSpellBySlug(stored)?.id ?? stored : stored;
            // A pick made on another tradition stays saved but is not valid now: the slot is unanswered and the recalculation grants nothing
            const savedSpell = savedValue ? getSpellById(savedValue) : undefined;
            const offTradition = !!savedSpell && (!isPickOnTradition(innate, tradition, savedValue) || !isPickInPool(innate, selection.key, poolAnswer, savedValue));
            const value = offTradition ? '' : savedValue;
            const ids = selectionSpellIds(innate, selection, poolAnswer);
            const copyPicks = spellsPickedByOtherCopies(character, position, feat, innateSelections.map(s => s.key));
            const otherPicks = [...innateSelections.filter(s => s.key !== selection.key).map(s => choiceSpell(entry.choiceMap?.[s.key])?.id), ...copyPicks];
            const options = getSpells().filter(s => ids.includes(s.id) && !otherPicks.includes(s.id) && (!innate.spellsFollowTradition || !tradition || s.traditions.includes(tradition)));
            const saved = value && getSpellById(value);
            if (saved && !options.includes(saved)) options.unshift(saved);
            slots.push({ ...common, id: `${parentId}-${selection.key}`, level: entry.level,
                prompt: feat.id === 'methodical-magic' ? `${labels.t('featChoice.methodicalSpell')} ${selectionIndex + 1}`
                    : labels.language === 'it' ? selection.labelIt || spellQuestionIt(selection.label) || selection.label : selection.label,
                value, ...(offTradition && savedSpell ? { staleLabel: labels.getName(savedSpell) } : {}),
                ...(value && copyPicks.includes(value) ? { duplicate: true } : {}),
                options: options.map(s => ({ value: s.id, label: labels.getName(s), description: describe(s) })),
                select: (current, picked) => setFeatPlanChoice(current, entryIndex, selection.key, picked),
            });
        });
    });
    for (const slot of slots) if (optional.has(slot.parentId)) slot.optional = true;
    return names.order(slots);
}
