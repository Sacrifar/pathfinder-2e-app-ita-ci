import type { Character } from '../types';
import { classes, skills, heritages } from '../data';
import { getBoostBackground } from './backgroundBoosts';
import { HARROW_CHOSEN_ID, HARROW_LED_ID, SIGN_BOUND_ID, ZODIAC_BOUND_ID } from './backgroundBoostRule';
import { CARAVAN_SIGNS, HARROW_SUITS } from '../data/backgroundSigns';
import { getSpellBySlug } from './spellSlug';
import { getCurriculumChoices, initializeSpellbookWithCurriculum, selectCurriculumSpell } from './wizardSpellbook';
import { keepReadyCantrips } from './spellListData';
import { getSpells, getFeatById, getWeapons } from '../data/pf2e-loader';
import { weaponOptions } from './featChoiceParsing';
import { foundrySlug } from './foundrySlug';
import { getClassNameById } from '../data/classMetadata';
import { classFeatSlotOf, hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { getEffectiveFeats, isSuspendedFeatGrant } from './featSlotUsage';
import { getOwnQiSpellFeats, hasStudentOfPerfection } from './archetypeSpellFeats';
import { getSpecializationsForClass, getSpecializationById } from '../data/classSpecializations';
import { getAllWitchPatrons, WITCH_PATRONS } from './witchPatron';
import { witchFamiliarChoices } from './witchSpells';
import { getWitchLesson } from './witchLessons';
import { getClassFeatureByName } from '../data/classFeatures';
import { getClassFeatureDescriptionIt } from '../data/classFeatureDescriptionsIt';
import { getDeityById } from '../data/deities';
import { getOriginChoices, visibleOriginChoices } from './originGrants';
import { originOptionLabel } from './originOptionLabel';
import { foundryChoiceLabel } from './featChoiceLabels';
import { heritageNeedsSkillChoice, backgroundHasFreeLoreChoice, normalizeLoreName } from './ancestryBackgroundEffects';
import { getHeritageSkillGrantByName } from '../data/featSkillGrants';
import { walkSkillGrant, buildWalkContext } from './featSkillGrantWalk';
import { getDragonbloodLineageTradition, getInnateSpellSource, getSpellSelections, filterSpellsByConfig, SINGLE_SPELL_KEY, ZODIAC_SIGNS } from '../data/innateSpellSources';
import { getSorcererBloodline } from './sorcererBloodline';
import { isArcaneLoan, getArcaneEvolutionOptions, getOccultEvolutionOptions, getEvolutionPick, EVOLUTION_SPELL_KEY, getBlessedBloodOptions, getBlessedBloodSpellNames, BLESSED_BLOOD_SLOTS } from './sorcererEvolutions';
import { getSecondaryBloodline, getSecondaryExemplar, getCrossbloodGiftOptions, getCrossbloodGiftPicks, exemplarValuesFor, EXEMPLAR_BLOODLINES, CROSSBLOOD_GIFT_SLOTS } from './sorcererCrossblood';
import { ANIMISTIC_PRACTICES } from './animistApparitions';
import { hasSacredSignatureBenefit, getSacredPickOptions, getSacredPicks, SACRED_PICK_KEYS, needsSacredBenefitChoice, getSacredBenefitChoice, SACRED_BENEFIT_KEY } from './sacredSpells';
import { EXEMPLAR_IKONS } from './exemplarIkons';
import { EPITHET_LEVELS, getEpithetsForTier, type EpithetTier } from './exemplarEpithets';
import { FATAL_METHODS, GRIM_FASCINATIONS } from '../data/necromancerData';
import { getFatalMethod, getGrimFascination, getWidespreadFeatSlots, setWidespreadFascination, mergeNecromancerSelection } from './necromancerThralls';
import { DRAGON_TYPES, getBloodlineDragonTypes } from './dragonDisciple';
import { recalculateCharacter } from './characterRecalculator';
import { characterBeforeHeritage } from './recalcAbilitiesSkills';
import type { PlanChoice, PlanChoiceLabels } from './planChoiceTypes';
import { recordEnglishNames } from './planOptionOrder';
import { findBackgroundClassSkillOverlap, getClassSkillChoice, getClassTrainedSkills } from './classTrainedSkills';
import { applyClassSpecializationSelection, applySecondaryClassSpecializationSelection } from './characterSelections';
import { getActiveSecondaryClassId, secondaryClassModalView, secondaryClassView } from './secondaryClassView';
import { getMysteryById } from './oracleMystery';
import { getPsychicSubconsciousMind, PSYCHIC_SUBCONSCIOUS_MINDS } from './characterChoices';
import { abilityShortLabel } from './customPackLabels';
import { getRageInstinct } from './barbarianRage';
import { ANIMAL_INSTINCT_IDS, getAnimalChoice } from './barbarianAnimalInstinct';
import { getAllArcaneTheses } from './wizardArcaneThesis';
import { wizardSchoolOptions, getCharacterArcaneSchool, getCharacterArcaneSchoolId, ELEMENTAL_SCHOOL_ID, WIZARD_ELEMENTS, ELEMENT_NAME_IT } from './wizardArcaneSchool';
import { getAvailableSpellsForDeepLore, versionsAfterLearningBase } from './deepLore';
import { hasExperimentalSpellshaping, getSpellshapeFeatOptions, getDailySpellshapeOptions, setDailySpellshape } from './wizardThesisTools';
import { hasUnifiedMagicalTheory, getUmtFeatOptions, getUmtSpellOptions, getUmtFeatEntry, setUmtFeat, setUmtSpell, clearUmtExtras, umtFeatKey } from './wizardUnifiedTheory';
import { COMPANION_FEAT_IDS, getSelectableCompanionTypes, chooseCompanionType, chooseIncredibleAdvancement } from './animalCompanion';
import { canBeMount } from './companionStage';
import { setTattooRune } from './runesmithRunes';
import { setSkillTrainingSlotPick } from './skillTrainingSlots';
import { getSkillTrainingBoxes } from './skillActions';
import { keptPicksOfOtherLevels } from './intBonusSkills';
import { getLoreLabel } from './knownLore';
import { getFixedRankLores } from './fixedRankLores';
import { addFreeSkillLore, getLoreSuggestions, getTerrainLoreOptions, backgroundLoreIsTerrain, savedLorePick } from './loreSuggestions';
import { getBackgroundPickedLore, getBackgroundLoreRule, getBackgroundLorePick, backgroundLoreFlag, getBackgroundWeaponChoice, backgroundAsksPersona, PERSONA_FLAG, PERSONA_TRAITS } from './backgroundPickedSkills';

import {
    getCombatFlexibilityFeatCount, getCombatFlexibilityMaxLevel, getCombatFlexibilitySlotLevel,
    getFighterFlexibilityState, getEligibleFlexibilityFeats, setTemporaryFeat,
} from './fighterCombatFlexibility';

/** Feat pickers list options alphabetically by displayed (localized) name, not in data/level order. */
export function sortOptionsByLabel<T extends { label: string }>(options: T[], language: string): T[] {
    return [...options].sort((a, b) => a.label.localeCompare(b.label, language === 'it' ? 'it' : 'en', { sensitivity: 'base' }));
}

const EXPERIMENTAL_SPELLSHAPING_ID = 'experimental-spellshaping';

/** Genie kinds (janni, ifrit…): the same words in both languages, written as names */
const genieLabel = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

/** Choices whose existing storage is a character field or a legacy prefixed feat choice. */
export function getFeaturePlanChoices(character: Character, shown: PlanChoiceLabels): PlanChoice[] {
    const names = recordEnglishNames(shown);
    const labels = names.labels;
    const { t, getName, language } = labels;
    const slots: PlanChoice[] = [];
    const describe = (entity: { description?: string; descriptionIt?: string; rawDescription?: string; rawDescriptionIt?: string }) => language === 'it' ? entity.rawDescriptionIt || entity.descriptionIt || entity.rawDescription || entity.description : entity.rawDescription || entity.description;
    const entityOption = (entity: { id: string; name: string; nameIt?: string; description?: string; descriptionIt?: string }) => ({ value: entity.id, label: getName(entity), description: describe(entity) });
    /** Plain description of an entity in the UI language (Italian text first, English as fallback). */
    const localizedText = (entity?: { description?: string; descriptionIt?: string }) => language === 'it' ? entity?.descriptionIt || entity?.description : entity?.description;
    /** Class-feature description in the UI language: Italian from classFeatureDescriptionsIt (key = displayed name, e.g. "Hexes" for the Foundry "Hex Spells"), English Foundry text as fallback. */
    const classFeatureText = (name: string, italianKey = name) => language === 'it' ? getClassFeatureDescriptionIt(italianKey) || getClassFeatureByName(name)?.description : getClassFeatureByName(name)?.description;
    // A Lore subtype ("Warfare Lore") is not in the skills list: label it as the sheet does ("Sapienza (Guerra)"); the stored value stays English.
    const skillLabel = (value: string) => {
        const skill = skills.find(s => s.id === value || s.name.toLowerCase() === value.toLowerCase());
        if (skill) return getName(skill);
        const lore = getLoreLabel(value, language);
        return lore !== value ? lore : getName({ name: value });
    };
    const optionList = (values: string[]) => values.map(value => ({ value, label: skillLabel(value) }));
    const spellOption = (value: string, name = value) => {
        const spell = getSpells().find(s => s.id === name || s.name === name || s.name.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === name);
        return { value, label: spell ? getName(spell) : name, description: spell && describe(spell) };
    };
    const add = (id: string, parentId: string, label: string, prompt: string, value: string | undefined, options: PlanChoice['options'], select: PlanChoice['select'], level = 1, text = false, description?: string, display?: Pick<PlanChoice, 'preserveOptionOrder'>) => {
        if (value && !text && !options.some(o => o.value === value)) {
            // Stored value can be the slug of a feat while the options carry its Foundry _id (or vice versa,
            // see migrateFeatIds): resolve it to the matching option, else show the localized feat name, never the raw slug.
            const feat = getFeatById(value);
            const sameFeat = feat && options.find(o => o.value === feat.id || o.value === feat.rawId || getFeatById(o.value) === feat);
            if (sameFeat) value = sameFeat.value;
            else options = [{ value, label: feat ? getName(feat) : skillLabel(value) }, ...options];
        }
        // The box belongs to the background / heritage it was built for: a window still open after that one changed (another device)
        // must not write its answer on the new one
        const origin = parentId === 'background' ? 'backgroundId' : parentId === 'heritage' ? 'heritageId' : undefined;
        slots.push({ id, parentId, label, prompt, value: value || '', options, level, text, description, ...display,
            select: (current, picked) => origin && current[origin] !== character[origin] ? current : recalculateCharacter(select(current, picked)),
        });
    };
    /** A box that trains a Lore: without the Lores whose rank a feat of the character fixes (Gossip Lore), a saved one is to pick again */
    const addLore: typeof add = (id, parentId, label, prompt, saved, options, ...rest) => {
        const fixed = getFixedRankLores(character).map(lore => lore.name);
        const { value, stalePick } = savedLorePick(character, saved, language);
        add(id, parentId, label, prompt, value, options.filter(o => !fixed.includes(o.value)), ...rest);
        if (stalePick) slots[slots.length - 1].stalePick = stalePick;
    };
    const className = getClassNameById(character.classId);
    const classData = classes.find(c => c.id === character.classId);
    // Each specialization is a plan child. Multi-part classes have dedicated slots below.
    if (!['Wizard', 'Animist', 'Necromancer', 'Kineticist'].includes(className || '')) {
        for (const type of getSpecializationsForClass(character.classId)) {
            if (className === 'Witch' && character.classSpecializationId === 'seneschal') continue;
            const selected = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : [character.classSpecializationId];
            add('classSpecialization', 'class', getName(type), t('builder.choice'), type.options.find(o => selected.includes(o.id))?.id,
                type.options.filter(o => className !== 'Witch' || o.id !== 'seneschal').map(entityOption),
                (c, value) => applyClassSpecializationSelection(c, value));
        }
    }
    // Dual Class: the second class's specialization (bloodline, doctrine, muse, school…) under the second class's row, stored in
    // secondaryClassSpecializationId. Classes with several parts (Animist practice, Necromancer, Kineticist gates) are not here yet
    const secondClassId = getActiveSecondaryClassId(character);
    const secondClassName = secondClassId ? getClassNameById(secondClassId) : undefined;
    if (secondClassId && !['Animist', 'Necromancer', 'Kineticist'].includes(secondClassName || '')) {
        const storedSecond = [character.secondaryClassSpecializationId ?? []].flat();
        const secondTypes = secondClassName === 'Wizard'
            ? [{ name: t('featChoice.arcaneSchool'), options: wizardSchoolOptions(character, storedSecond[0]) }]
            : getSpecializationsForClass(secondClassId).map(type => ({ name: getName(type), options: type.options }));
        for (const type of secondTypes) {
            add('secondaryClassSpecialization', 'secondaryClass', type.name, t('builder.choice'), type.options.find(o => storedSecond.includes(o.id))?.id,
                type.options.map(entityOption), (c, value) => secondClassName === 'Wizard' && value && !wizardSchoolOptions(c).some(s => s.id === value)
                    ? c : applySecondaryClassSpecializationSelection(c, value));
        }
    }
    /** Lore mystery: «one Lore skill of your choice», under the class that is the Oracle */
    const addOracleLore = (mystery: Character['classSpecializationId'], id: string, parentId: string) => {
        if (!getMysteryById(String(mystery ?? ''))?.loreOfChoice) return;
        addLore(id, parentId, t('oracle.mysterySkills'), t('featChoice.grantLore'), character.oracleMysteryLore,
            getLoreSuggestions(character, language, character.oracleMysteryLore), (c, value) => {
                const next: Character = { ...c, oracleMysteryLore: value };
                if (!value) delete next.oracleMysteryLore;
                return next;
            }, 1, true);
    };
    if (className === 'Oracle') addOracleLore(character.classSpecializationId, 'oracle-mystery-lore', 'classSpecialization');
    if (secondClassName === 'Oracle') addOracleLore(character.secondaryClassSpecializationId, 'second-oracle-mystery-lore', 'secondaryClassSpecialization');
    /** Sorcerer exemplar (draconic tradition, genie type, element): the bloodline is read from `owner` (the character, or the second class's projection) */
    const addSorcererExemplar = (owner: Character, id: string, parentId: string) => {
        const bloodline = getSorcererBloodline(owner);
        if (bloodline !== 'draconic' && bloodline !== 'genie' && bloodline !== 'elemental') return;
        const values = bloodline === 'draconic' ? ['arcane', 'divine', 'occult', 'primal']
            : bloodline === 'elemental' ? ['air', 'earth', 'fire', 'metal', 'water', 'wood']
            : ['janni', 'jaathoom', 'ifrit', 'faydhaan', 'jabali'];
        // A Dragonblood lineage binds the draconic exemplar to its tradition; a saved one it forbids stays saved and is noted
        const lineage = bloodline === 'draconic' ? getDragonbloodLineageTradition(character) : undefined;
        const saved = character.sorcererExemplar;
        const forbidden = !!lineage && !!saved && saved !== lineage && values.includes(saved);
        add(id, parentId, t('builder.exemplar'), t('builder.choice'), forbidden ? undefined : saved,
            values.filter(value => !lineage || value === lineage)
                .map(value => ({ value, label: bloodline === 'draconic' ? t(`traditions.${value}`) : bloodline === 'elemental' ? t(`traits.${value}`) : genieLabel(value) })),
            (c, value) => ({ ...c, sorcererExemplar: value }));
        if (forbidden) slots[slots.length - 1].stalePick = { label: t(`traditions.${saved}`), reason: 'heritage' };
    };
    /** Element of the Wizard's elemental school: the school is read from `owner` (the character, or the second class's projection) */
    const addWizardElement = (owner: Character, id: string, parentId: string) => {
        if (getCharacterArcaneSchoolId(owner) !== ELEMENTAL_SCHOOL_ID) return;
        add(id, parentId, t('wizard.element'), t('builder.choice'), character.wizardElement,
            WIZARD_ELEMENTS.map(el => ({ value: el, label: language === 'it' ? ELEMENT_NAME_IT[el] : el.charAt(0).toUpperCase() + el.slice(1) })),
            (c, value) => ({ ...c, wizardElement: value }));
    };
    // Dual Class: the second class's parts that live in the same top-level fields as the first class's (the first class is another class)
    const secondView = secondaryClassModalView(character);
    const addCurriculum = (owner: Character, second = false) => {
        for (const choice of getCurriculumChoices(owner)) {
            const grade = choice.rank ? `${t('stats.spellRank')} ${choice.rank}` : t('builder.cantrip');
            const label = `${t('wizard.curriculum')} · ${grade}${choice.rank === 1 ? ' (' + (choice.index + 1) + '/2)' : ''}`;
            add(second ? 'second-' + choice.id : choice.id, second ? 'secondaryClassSpecialization' : 'wizard-school',
                label, t('builder.choice'), choice.value, choice.options.map(entityOption), (c, value) => {
                    const view = second ? secondaryClassView(c) : c;
                    if (!view) return c;
                    const selected = selectCurriculumSpell(view, choice, value);
                    const updated = { ...c, wizardSpellbook: selected.wizardSpellbook };
                    if (choice.rank || selected === view || view.spellcasting?.preparedSlots?.[0]?.length) return updated;
                    // Preview the new book, but leave the previous rows for the normal withdrawal step.
                    const preview = initializeSpellbookWithCurriculum(selected);
                    const kept = keepReadyCantrips(view, preview);
                    if (kept === preview) return updated;
                    return { ...updated, [second ? 'secondarySpellcasting' : 'spellcasting']: {
                        ...(second ? c.secondarySpellcasting : c.spellcasting), preparedSlots: kept.spellcasting!.preparedSlots,
                    } };
                }, Math.max(1, choice.rank * 2 - 1));
        }
    };
    if (secondView && secondClassName === 'Sorcerer') addSorcererExemplar(secondView, 'second-sorcerer-exemplar', 'secondaryClassSpecialization');
    if (secondView && secondClassName === 'Wizard') {
        addWizardElement(secondView, 'second-wizard-element', 'secondaryClassSpecialization');
        addCurriculum(secondView, true);
    }
    // Psychic as second class: the subconscious mind (key attribute Int or Cha) is a top-level field, as for the first class (CharacterChoiceModal).
    // The class boost belongs to the first class. This choice only sets the second class's key.
    if (secondClassName === 'Psychic') {
        add('second-psychic-subconscious', 'secondaryClassSpecialization', t('choice.psychicSubconscious'), t('builder.choice'), getPsychicSubconsciousMind(character)?.id,
            PSYCHIC_SUBCONSCIOUS_MINDS.map(m => ({ value: m.id, label: `${language === 'it' ? m.nameIt : m.name} (${t('choice.keyAttribute')}: ${abilityShortLabel(t, m.keyAbility)})` })),
            (c, value) => ({ ...c, psychicSubconsciousMind: value }));
    }
    // Dual Class: the second class's level-1 skill choice (Fighter: Acrobatics or Athletics) in its own field, under the second class's row
    // (GMG p. 192: «apply the skills automatically granted by each class»)
    const secondClassData = secondClassId ? classes.find(c => c.id === secondClassId) : undefined;
    const secondOptions = secondView ? getClassSkillChoice(secondClassData, secondView).options : [];
    if (secondClassData && secondOptions.length) {
        add('second-class-skill', 'secondaryClass', getName(secondClassData), t('builder.classSkillChoice'), character.secondaryClassSkillChoice,
            optionList(secondOptions.map(s => s.toLowerCase())), (c, value) => ({ ...c, secondaryClassSkillChoice: value }));
    }

    if (classData) {
        // Calculated skills also include feat grants: only stored manual picks belong here. Same offer as the training window
        getSkillTrainingBoxes(character).forEach(({ value, options }, index) => {
            add(`class-training-${index}`, 'class-skill-training', t('builder.skillTraining'), `${t('builder.choice')} ${index + 1}`, value || undefined,
                options.map(s => ({ value: s.name, label: getName(s) })),
                (c, value) => ({ ...c, manualSkillTraining: setSkillTrainingSlotPick(c, index, value) }));
        });
    }
    const classChoice = getClassSkillChoice(classData, character);
    if (classData && classChoice.options.length) {
        // Only a choice among this class's options fills the box: one kept from another class stays saved (it counts again
        // switching back) but the box asks for an answer, as the recalculation ignores it
        add('class-skill', 'class', getName(classData), t('builder.classSkillChoice'), classChoice.selected,
            optionList(classChoice.options.map(s => s.toLowerCase())), (c, value) => ({ ...c, classSkillChoice: value }));
    }
    // Cleric / Champion (first or second class) with a deity of two divine skills (Shelyn): which one it trains
    const god = character.deityId ? getDeityById(character.deityId) : undefined;
    if (god && god.skills.length > 1 && (hasClassFeatureOf(character, 'Cleric') || hasClassFeatureOf(character, 'Champion'))) {
        const first = classFeatSlotOf(character, 'Cleric') === 'class' || classFeatSlotOf(character, 'Champion') === 'class';
        add('deity-skill', first ? 'class' : 'secondaryClass', getName(god), t('builder.deitySkillChoice'), character.deitySkillChoice,
            optionList(god.skills.map(s => s.id)), (c, value) => ({ ...c, deitySkillChoice: value }));
    }
    // Fighter Combat Flexibility (9), Improved Flexibility (15), Ultimate Flexibility (feat): one daily fighter-feat slot each
    // (Dual Class: also when the Fighter is the second class; the choices are the character's, one set)
    if (getCombatFlexibilityFeatCount(character) > 0) {
        const slotCount = getCombatFlexibilityFeatCount(character);
        for (let position = 0; position < slotCount; position++) {
            const max = getCombatFlexibilityMaxLevel(character, position);
            const eligible = getEligibleFlexibilityFeats(character, position);
            const saved = getFighterFlexibilityState(character).temporaryFeats[position]?.featId;
            const selected = saved && eligible.find(f => f.id === saved || f.rawId === saved);
            add(`fighter-flexibility-${position}`, 'class', t('fighter.combatFlexibility'),
                t('fighter.flexibilitySlot').replace('{n}', String(position + 1)).replace('{max}', String(max)),
                selected ? selected.rawId || selected.id : undefined,
                sortOptionsByLabel(eligible.map(f => ({ ...entityOption(f), value: f.rawId || f.id })), language),
                (c, value) => setTemporaryFeat(c, position, value), getCombatFlexibilitySlotLevel(character, position), false,
                classFeatureText(position === 1 ? 'Improved Flexibility' : 'Combat Flexibility'));
            const stale = saved && !selected && getFeatById(saved);
            if (stale) slots[slots.length - 1].stalePick = { label: getName(stale), reason: 'unavailable' };
        }
    }
    if (className === 'Witch') {
        const seneschal = character.classSpecializationId === 'seneschal';
        add('witch-archetype', 'class', t('feats.kind.classArchetype'), t('builder.choice'), seneschal ? 'seneschal' : 'none',
            [{ value: 'none', label: t('common.none') }, entityOption(WITCH_PATRONS.seneschal)],
            (c, value) => {
                if (value === 'seneschal') return applyClassSpecializationSelection(c, value);
                if (c.classSpecializationId !== 'seneschal') return c;
                const patron = getAllWitchPatrons().find(p => p.id === c.witchPatron)?.id;
                return applyClassSpecializationSelection({ ...c, witchPatron: undefined }, patron ?? '');
            });
        if (seneschal) {
            const patrons = getAllWitchPatrons();
            add('seneschal-patron', 'class', t('witch.patron'), t('builder.choice'),
                patrons.find(p => p.id === character.witchPatron)?.id, patrons.map(entityOption),
                (c, value) => c.classSpecializationId === 'seneschal' && (!value || patrons.some(p => p.id === value))
                    ? { ...c, witchPatron: value } : c);
        }
        for (const { key, level, options, value } of witchFamiliarChoices(character)) {
            const lesson = getWitchLesson(key);
            const label = t('witch.lessonFamiliarSpell') + (lesson ? ' · ' + getName(lesson) : '');
            add('witch-spell-' + key, 'class', label, t('builder.choice'), value, sortOptionsByLabel(options.map(entityOption), language),
                (c, id) => {
                    const current = witchFamiliarChoices(c).find(row => row.key === key);
                    if (!current || (id && !current.options.some(o => o.id === id))) return c;
                    return { ...c, witchFamiliarSpells: { ...c.witchFamiliarSpells, [key]: id } };
                }, level);
        }
    }
    const witchSlot = classFeatSlotOf(character, 'Witch');
    if (witchSlot) add('witch-hex', witchSlot === 'secondClass' ? 'secondaryClass' : 'class', t('witch.hexes'), t('builder.choice'), character.witchHexSpell || 'patrons-puppet',
        ['patrons-puppet', 'phase-familiar'].map(value => spellOption(value)),
        (c, value) => ({ ...c, witchHexSpell: value as Character['witchHexSpell'] }), 1, false, classFeatureText('Hex Spells', 'Hexes'));
    // Animal Instinct (Bestial Rage): the animal is part of the instinct, so it is asked under the instinct's row (first class, or the second
    // class's row with Dual Class). No default: with no animal Rage gives no attacks and the sheet says so (the Barbarian window keeps its select).
    const barbarianSlot = classFeatSlotOf(character, 'Barbarian');
    if (barbarianSlot && getRageInstinct(character) === 'animal') add('barbarian-animal', barbarianSlot === 'secondClass' ? 'secondaryClassSpecialization' : 'classSpecialization',
        t('barbarian.animalTitle'), t('builder.choice'), getAnimalChoice(character),
        ANIMAL_INSTINCT_IDS.map(value => ({ value, label: t(`barbarian.animal.${value}`) })),
        (c, value) => ({ ...c, barbarianInstinctChoice: { ...c.barbarianInstinctChoice, animal: value } }), 1, false, t('barbarian.animalHint'));
    if (className === 'Druid') add('druid-voice-of-nature', 'class', t('druid.voiceOfNature'), t('builder.choice'), character.druidVoiceOfNature,
        ['animal-empathy', 'plant-empathy'].map(value => ({ value, label: t(value === 'animal-empathy' ? 'druid.animalEmpathy' : 'druid.plantEmpathy') })),
        (c, value) => ({ ...c, druidVoiceOfNature: value as Character['druidVoiceOfNature'] }), 1, false, language === 'it' ? t('druid.voiceOfNatureDescription') : classFeatureText('Voice of Nature'));
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    // Player Core «Devotion Spells»: the deity is required, but only the font's spell depends on it; Shields of the Spirit is always a
    // choice, also for the Champion as second class (Dual Class) and without a deity yet (QA #663-7 / F-14)
    const championSlot = classFeatSlotOf(character, 'Champion');
    if (championSlot) {
        const values = ['shields', ...(deity?.font === 'heal' || deity?.font === 'both' ? ['heal'] : []), ...(deity?.font === 'harm' || deity?.font === 'both' ? ['harm'] : [])];
        add('champion-devotion', championSlot === 'secondClass' ? 'secondaryClass' : 'class', t('builder.devotionSpell'), t('builder.choice'), character.championDevotionChoice,
            values.map(value => spellOption(value, value === 'shields' ? 'Shields of the Spirit' : value === 'heal' ? 'Lay on Hands' : 'Touch of the Void')),
            (c, value) => ({ ...c, championDevotionChoice: value as Character['championDevotionChoice'] }), 1, false, classFeatureText('Devotion Spells'));
    }
    // Qi spells (Player Core 2): «When you gain your first qi spell, you decide whether your qi spells are divine or occult»,
    // one choice under the lowest-level qi feat (Qi Spells is repeatable). A Monk (first or second class) or anyone with the feat from
    // an archetype; not for the spells of Student of Perfection, which are occult
    if (classFeatSlotOf(character, 'Monk') || !hasStudentOfPerfection(character)) {
        const first = getOwnQiSpellFeats(character).sort((a, b) => (a.level ?? 1) - (b.level ?? 1))[0];
        const qiFeat = first && getFeatById(first.featId);
        if (first && qiFeat) add('monk-qi-tradition', `feat-${character.feats.indexOf(first)}`, getName(qiFeat), t('spellcasting.tradition'), character.monkQiTradition,
            (['divine', 'occult'] as const).map(value => ({ value, label: t(`traditions.${value}`) })),
            (c, value) => ({ ...c, monkQiTradition: value as Character['monkQiTradition'] }), first.level ?? 1, false, t('monk.qiTraditionHint'));
    }
    if (className === 'Cleric' && deity?.font === 'both') add('cleric-font', 'class', t('cleric.divineFont'), t('builder.choice'), character.divineFontChoice,
        ['heal', 'harm'].map(value => spellOption(value)), (c, value) => ({ ...c, divineFontChoice: value as Character['divineFontChoice'] }),
        1, false, classFeatureText('Divine Font'));
    if (className === 'Sorcerer') addSorcererExemplar(character, 'sorcerer-exemplar', 'classSpecialization');
    if (className === 'Investigator' && character.classSpecializationId === 'method_empiricism') {
        add('empiricism-skill', 'classSpecialization', t('builder.empiricism'), t('builder.skillTraining'), character.empiricismSkill,
            optionList(['arcana', 'crafting', 'occultism', 'society']), (c, value) => ({ ...c, empiricismSkill: value as Character['empiricismSkill'] }));
    }
    if (className === 'Investigator' && character.classSpecializationId === 'method_esoterica') {
        add('esoterica-skill', 'classSpecialization', t('builder.esoterica'), t('builder.skillTraining'), character.esoterica?.skill,
            optionList(['occultism', 'religion']), (c, value) => ({ ...c, esoterica: { ...c.esoterica, skill: value as 'occultism' | 'religion' } }));
        for (const tradition of ['divine', 'occult'] as const) {
            const field = tradition === 'divine' ? 'divineCantrip' : 'occultCantrip';
            add(`esoterica-${tradition}`, 'classSpecialization', t('builder.esoterica'), `${t(`traditions.${tradition}`)} — ${t('builder.cantrip')}`, character.esoterica?.[field],
                getSpells().filter(s => s.rank === 0 && s.rarity === 'common' && !s.isRitual && s.traditions.includes(tradition)).map(entityOption),
                (c, value) => ({ ...c, esoterica: { ...c.esoterica, [field]: value } }));
        }
    }
    if (className === 'Wizard') {
        const selectedSpec = typeof character.classSpecializationId === 'string' ? getSpecializationById(character.classSpecializationId) : undefined;
        const theses = getAllArcaneTheses();
        const savedThesis = character.wizardArcaneThesis || theses.find(o => o.name === selectedSpec?.name)?.id;
        add('wizard-school', 'class', t('featChoice.arcaneSchool'), t('builder.choice'), getCharacterArcaneSchool(character)?.id,
            wizardSchoolOptions(character, getCharacterArcaneSchoolId(character)).map(entityOption),
            (c, value) => {
                if (value === getCharacterArcaneSchoolId(c)) return c;
                if (value && !wizardSchoolOptions(c).some(s => s.id === value)) return c;
                const next = { ...applyClassSpecializationSelection(c, value), wizardArcaneSchool: undefined, wizardElement: undefined };
                return hasUnifiedMagicalTheory(next) ? next : clearUmtExtras(next);
            });
        addWizardElement(character, 'wizard-element', 'wizard-school');
        addCurriculum(character);
        add('wizard-thesis', 'class', t('builder.arcaneThesis'), t('builder.choice'), savedThesis,
            theses.map(entityOption), (c, value) => ({ ...c, wizardArcaneThesis: value }));
        if (hasExperimentalSpellshaping(character)) {
            const entry = character.feats.find(f => f.grantedBy === EXPERIMENTAL_SPELLSHAPING_ID);
            add('wizard-exp-feat', 'wizard-thesis', t('wizard.expFeat'), t('builder.choice'), entry?.featId,
                sortOptionsByLabel(getSpellshapeFeatOptions(1).map(f => ({ ...entityOption(f), value: f.rawId || f.id })), language),
                (c, value) => ({ ...c, feats: [...c.feats.filter(f => f.grantedBy !== EXPERIMENTAL_SPELLSHAPING_ID),
                    { featId: value, level: 1, source: 'bonus', slotType: 'class', grantedBy: EXPERIMENTAL_SPELLSHAPING_ID, planChoiceId: 'wizard-exp-feat' }] }));
            const daily = getDailySpellshapeOptions(character);
            if (daily.length) add('wizard-exp-daily', 'wizard-thesis', t('wizard.expDaily'), t('builder.choice'), character.wizardDailySpellshape?.selectedFeatId,
                sortOptionsByLabel(daily.map(f => ({ ...entityOption(f), value: f.rawId || f.id })), language), (c, value) => setDailySpellshape(c, value), 4);
        }
        if (hasUnifiedMagicalTheory(character)) {
            const umtFeat = getUmtFeatEntry(character);
            add('wizard-umt-feat', 'wizard-school', t('wizard.umtFeat'), t('builder.choice'), umtFeat?.featId,
                sortOptionsByLabel(getUmtFeatOptions().map(f => ({ ...entityOption(f), value: umtFeatKey(f) })), language),
                (c, value) => setUmtFeat(c, value));
            add('wizard-umt-spell', 'wizard-school', t('wizard.umtSpell'), t('builder.choice'), character.wizardUmtSpell,
                getUmtSpellOptions().map(entityOption), (c, value) => setUmtSpell(c, value));
        }
    }
    const practiceSpec = typeof character.classSpecializationId === 'string' ? getSpecializationById(character.classSpecializationId) : undefined;
    const practiceValue = character.animistApparitions?.animisticPractice || Object.values(ANIMISTIC_PRACTICES).find(o => o.name === practiceSpec?.name)?.id;
    if (className === 'Animist') add('animist-practice', 'class', t('builder.animisticPractice'), t('builder.choice'), practiceValue,
        Object.values(ANIMISTIC_PRACTICES).map(entityOption),
        (c, value) => {
            const spec = getSpecializationsForClass(c.classId).flatMap(s => s.options).find(o => o.name === ANIMISTIC_PRACTICES[value as keyof typeof ANIMISTIC_PRACTICES]?.name);
            return applyClassSpecializationSelection({ ...c, animistApparitions: { boundApparitions: [], ...c.animistApparitions, animisticPractice: value as NonNullable<Character['animistApparitions']>['animisticPractice'] } }, spec?.id || value);
        },
        1, false, classFeatureText('Animistic Practice'));
    if (className === 'Necromancer') {
        for (const [id, options, value] of [
            ['fatalMethod', FATAL_METHODS, getFatalMethod(character)], ['grimFascination', GRIM_FASCINATIONS, getGrimFascination(character)],
        ] as const) add(`necromancer-${id}`, 'class', t(`necromancer.${id}`), t('builder.choice'), options.find(o => o.key === value)?.id,
            options.map(entityOption), (c, value) => ({ ...c, classSpecializationId: mergeNecromancerSelection(c.classSpecializationId, value) }));
    }
    getWidespreadFeatSlots(character).forEach(slot => add(`widespread-${slot.index}`, `feat-${slot.index}`, t('necromancer.widespreadFascination'), t('builder.choice'), slot.fascination,
        GRIM_FASCINATIONS.filter(o => o.key === slot.fascination || o.key !== getGrimFascination(character) && !getWidespreadFeatSlots(character).some(s => s.fascination === o.key))
            .map(o => ({ ...entityOption(o), value: o.key })), (c, value) => setWidespreadFascination(c, slot.index, value as typeof slot.fascination & string), slot.level));
    if (className === 'Exemplar') {
        const extra = character.feats.find(f => !isSuspendedFeatGrant(character, f) && getFeatById(f.featId)?.id === 'additional-ikon');
        for (let i = 0; i < (extra ? 4 : 3); i++) {
            const selected = character.exemplarIkons?.selectedIkons || [];
            add(`exemplar-ikon-${i}`, i === 3 ? `feat-${character.feats.indexOf(extra!)}` : 'class', t('exemplar.ikons'), `${t('builder.choice')} ${i + 1}`, selected[i],
                EXEMPLAR_IKONS.filter(o => o.id === selected[i] || !selected.includes(o.id)).map(entityOption),
                (c, value) => {
                    const picks = [...(c.exemplarIkons?.selectedIkons || [])]; picks[i] = value;
                    return { ...c, exemplarIkons: { ...c.exemplarIkons, selectedIkons: picks } };
                }, i === 3 ? extra!.level : 1);
        }
        // Epiteti (Root 3, Dominion 7, Sovereignty 15): la scelta resta salvata anche sotto il livello della feature
        for (const tier of ['root', 'dominion', 'sovereignty'] as EpithetTier[]) {
            add(`exemplar-epithet-${tier}`, 'class', t(`exemplar.${tier}Epithet`), t('builder.choice'), character.exemplarEpithets?.[tier],
                getEpithetsForTier(tier).map(e => ({ value: e.id, label: language === 'it' ? e.nameIt : e.name, description: language === 'it' ? e.descriptionIt : e.description })),
                (c, value) => ({ ...c, exemplarEpithets: { ...c.exemplarEpithets, [tier]: value } }), EPITHET_LEVELS[tier]);
        }
    }

    const background = getBoostBackground(character.backgroundId);
    if (background) {
        // Old sheets can still hold a sign from another background. Only a current option completes a box.
        const pick = (id: string, prompt: string, { options, preserveOptionOrder }: Pick<PlanChoice, 'options' | 'preserveOptionOrder'>, flag?: string) => {
            const stored = flag ? character.backgroundChoices?.[flag] : character.backgroundChoice;
            const value = flag === SINGLE_SPELL_KEY && typeof stored === 'string' && !options.some(o => o.value === stored)
                ? getSpellBySlug(stored)?.id : stored;
            add('background-' + id, 'background', getName(background), t(prompt), options.find(o => o.value === value)?.value, options,
                (c, answer) => flag ? { ...c, backgroundChoices: { ...c.backgroundChoices, [flag]: answer } }
                    : { ...c, backgroundChoice: answer }, 1, false, localizedText(background), { preserveOptionOrder });
        };
        const named = (table: Record<string, { name: string; nameIt: string }>) => ({
            options: Object.entries(table).map(([value, entry]) => ({ value, label: getName(entry) })),
            preserveOptionOrder: true,
        });
        switch (background.id) {
            case ZODIAC_BOUND_ID: pick('zodiac', 'builder.zodiacSign', named(ZODIAC_SIGNS)); break;
            case SIGN_BOUND_ID: pick('sign', 'builder.constellation', named(CARAVAN_SIGNS)); break;
            case HARROW_CHOSEN_ID: {
                pick('suit', 'builder.harrowSuit', named(HARROW_SUITS));
                const config = getInnateSpellSource(background.id)?.spellSelection;
                if (config) {
                    const ids = new Set(filterSpellsByConfig(getSpells(), config.filter));
                    pick(SINGLE_SPELL_KEY, 'builder.cantrip', { options: getSpells().filter(s => ids.has(s.id)).map(entityOption) }, SINGLE_SPELL_KEY);
                }
                break;
            }
            case HARROW_LED_ID:
                for (const flag of ['alignedSuit', 'misalignedSuit']) pick(flag, 'builder.' + flag, named(HARROW_SUITS), flag);
                break;
        }
    }
    if (findBackgroundClassSkillOverlap(background?.trainedSkills, getClassTrainedSkills(classData, character), undefined)) {
        const replacement = character.skillIncreases?.[0]?.toLowerCase();
        // As the other 1st-level trainings: not a skill an Intelligence pick of another level keeps, or one of the two is wasted
        const kept = keptPicksOfOtherLevels(character);
        add('background-overlap', 'background', background ? getName(background) : '', t('featChoice.grantSkill'), character.skillIncreases?.[0],
            optionList(skills.filter(s => s.id !== 'lore' && (s.name.toLowerCase() === replacement
                || !kept.has(s.name.toLowerCase()) && !character.skills.some(p => p.name === s.name && p.proficiency !== 'untrained'))).map(s => s.name)),
            (c, value) => ({ ...c, skillIncreases: { ...c.skillIncreases, 0: value } }), 1, false, localizedText(background));
    }
    const lores = background?.loreOptions || [];
    const additionalLore = (background?.featIds || []).includes('additional-lore');
    const freeLore = backgroundHasFreeLoreChoice(background?.description, lores);
    // Scout and the like: "a Lore skill related to one terrain" is a closed list of terrains, not free text
    const terrainLore = freeLore && backgroundLoreIsTerrain(background?.description);
    const terrainOptions = terrainLore ? getTerrainLoreOptions(character, language, background?.description, character.backgroundLoreChoice) : [];
    // A saved terrain written short ("Forest") selects its list entry; any other saved value is kept as the current one
    const savedLore = character.backgroundLoreChoice?.trim();
    const savedTerrain = savedLore ? terrainOptions.find(o => o.value === normalizeLoreName(savedLore)) : undefined;
    // The Lore the background text lets the player pick (a closed list or free text, one box for each pick)
    const loreRule = getBackgroundLoreRule(character.backgroundId);
    if (loreRule) {
        const count = loreRule.picks ?? 1;
        const taken = Array.from({ length: count }, (_, index) => getBackgroundLorePick(character, index));
        taken.forEach((saved, index) => {
            const others = taken.filter((value, i) => i !== index && !!value);
            // Free text: the Lore the text names comes first, then the ones the sheet knows
            const suggestions = loreRule.options ? [] : getLoreSuggestions(character, language, saved);
            const options = loreRule.options ? optionList(loreRule.options.filter(o => !others.includes(o)))
                : [...(loreRule.suggested ? optionList([loreRule.suggested]) : []), ...suggestions.filter(o => o.value !== loreRule.suggested)];
            const prompt = t(loreRule.options ? 'featChoice.grantLoreListed' : 'featChoice.grantLore');
            addLore(index ? `background-lore-${index + 1}` : 'background-lore', 'background', background ? getName(background) : '',
                count > 1 ? `${prompt} ${index + 1}` : prompt, saved, options,
                (c, value) => index ? { ...c, backgroundChoices: { ...c.backgroundChoices, [backgroundLoreFlag(index)]: value } } : { ...c, backgroundLoreChoice: value },
                1, !loreRule.options, localizedText(background), { preserveOptionOrder: !!loreRule.suggested });
        });
    }
    // Brevic Noble, Child Of Notoriety: no Lore box, the choice of the origin decides it
    if (!loreRule && !additionalLore && !getBackgroundPickedLore(character) && (freeLore || lores.length > 1)) addLore('background-lore', 'background', background ? getName(background) : '', t(terrainLore ? 'featChoice.grantTerrainLore' : freeLore ? 'featChoice.grantLore' : 'featChoice.grantLoreListed'), savedTerrain?.value ?? character.backgroundLoreChoice,
        terrainLore ? terrainOptions : freeLore ? getLoreSuggestions(character, language, character.backgroundLoreChoice) : optionList(lores),
        (c, value) => ({ ...c, backgroundLoreChoice: value }), 1, freeLore && !terrainLore, localizedText(background));
    // Student of Archery: a ranged weapon of the list the data filter. One option for each kind of weapon (its base): the rules read `item:base:<pick>`
    const weaponSet = getBackgroundWeaponChoice(character.backgroundId);
    if (weaponSet) {
        const allowed = new Set(weaponOptions(weaponSet.choices as Parameters<typeof weaponOptions>[0]).map(o => o.value));
        const kinds = getWeapons().filter(w => !!w.baseItem && w.baseItem === foundrySlug(w.name) && allowed.has(w.baseItem));
        const flag = String(weaponSet.flag);
        add(`background-${flag}`, 'background', background ? getName(background) : '', foundryChoiceLabel(String(weaponSet.prompt ?? ''), language === 'it' ? 'it' : 'en', t, getName),
            character.backgroundChoices?.[flag], sortOptionsByLabel(kinds.map(w => ({ value: w.baseItem!, label: getName(w), description: describe(w) })), language),
            (c, value) => ({ ...c, backgroundChoices: { ...c.backgroundChoices, [flag]: value } }), 1, false, localizedText(background));
    }
    if (backgroundAsksPersona(character.backgroundId)) {
        const keyText = (key: string) => foundryChoiceLabel(key, language === 'it' ? 'it' : 'en', t, getName);
        add(`background-${PERSONA_FLAG}`, 'background', background ? getName(background) : '', keyText('PF2E.SpecificRule.Prompt.Persona'),
            character.backgroundChoices?.[PERSONA_FLAG], PERSONA_TRAITS.map(o => ({ value: o.value, label: keyText(o.label) })),
            (c, value) => ({ ...c, backgroundChoices: { ...c.backgroundChoices, [PERSONA_FLAG]: value } }), 1, false, localizedText(background));
    }
    const heritage = heritages.find(h => h.id === character.heritageId);
    if (heritageNeedsSkillChoice(heritage?.rules)) add('heritage-skill', 'heritage', heritage ? getName(heritage) : '', t('builder.heritageSkillChoice'), character.heritageSkillChoice,
        optionList(skills.filter(s => s.id !== 'lore').map(s => s.id)), (c, value) => ({ ...c, heritageSkillChoice: value }), 1, false, localizedText(heritage));
    const grant = getHeritageSkillGrantByName(heritage?.name);
    if (grant) {
        // As the sheet gives it: at 1st level, before the feats and the skill increases («if already trained» of the heritage)
        const baseline = recalculateCharacter(characterBeforeHeritage(character));
        const picks = character.heritageGrantPicks || [];
        walkSkillGrant(grant, buildWalkContext(baseline, baseline.skills)).slots.forEach(slot => {
            const values = slot.options || skills.filter(s => s.id !== 'lore' && !picks.some((p, i) => i !== slot.index && p.toLowerCase() === s.name.toLowerCase())).map(s => s.name);
            const freeSkill = values.includes('Lore');
            const saved = picks[slot.index] ?? '';
            const save = (c: Character, value: string) => {
                const next = [...(c.heritageGrantPicks || [])];
                next[slot.index] = value;
                return { ...c, heritageGrantPicks: next };
            };
            addLore(`heritage-grant-${slot.index}`, 'heritage', heritage ? getName(heritage) : '', t(slot.kind === 'skill' ? 'featChoice.grantSkill' : slot.options ? 'featChoice.grantLoreListed' : 'featChoice.grantLore'), freeSkill && saved.endsWith(' Lore') ? 'Lore' : saved,
                slot.kind === 'lore' && !slot.options ? getLoreSuggestions(character, language, picks[slot.index]) : optionList(values),
                save, 1, slot.kind === 'lore', localizedText(heritage));
            if (freeSkill) addFreeSkillLore(slots, baseline, labels, saved, slots[slots.length - 1].select);
        });
    }
    const innate = character.heritageId && getInnateSpellSource(character.heritageId);
    if (innate) {
        if (innate.spellSelection) {
            const config = innate.spellSelection;
            const ids = filterSpellsByConfig(getSpells(), config.filter || {});
            add('heritage-spell', 'heritage', getName(innate), t('builder.cantrip'), character.heritageChoice,
                getSpells().filter(s => ids.includes(s.id)).map(entityOption), (c, value) => ({ ...c, heritageChoice: value }));
        } else if (innate.traditionChoice?.length && getSpellSelections(character.heritageId || '').length === 0) {
            add('heritage-tradition', 'heritage', getName(innate), t('featChoice.tradition'), character.heritageChoice,
                innate.traditionChoice.map(value => ({ value, label: t(`traditions.${value}`) })), (c, value) => ({ ...c, heritageChoice: value }));
        }
    }
    for (const kind of ['heritage', 'background'] as const) {
        const field = kind === 'heritage' ? 'heritageChoices' : 'backgroundChoices';
        const origin = kind === 'heritage' ? heritage : background;
        const choices = getOriginChoices(kind, kind === 'heritage' ? character.heritageId : character.backgroundId);
        const visible = visibleOriginChoices(choices, character[field] || {});
        // Two boxes under the same origin are told apart by their questions («Origine», «Da trovatello»), as in the choice modal
        const question = (prompt?: string) => visible.length > 1 && prompt ? foundryChoiceLabel(prompt, language === 'it' ? 'it' : 'en', t, getName) : t('builder.choice');
        visible.forEach(choice => add(`${kind}-${choice.flag}`, kind, origin ? getName(origin) : '', question(choice.prompt), character[field]?.[choice.flag],
            // A Foundry key («PF2E.TraitFire») goes through the one translator of the choice labels; a plain label may be a skill or Lore
            // A { feat, skill } option («trained in either Crafting or Thievery») says the skill and the feat it brings, as the choice window does
            choice.options.map(o => ({ value: o.value, label: o.featId ? (o.value.startsWith('{') ? originOptionLabel(o, language === 'it' ? 'it' : 'en', t, getName, choice.prompt) : getName(getFeatById(o.featId) || { name: o.label })) : o.label.startsWith('PF2E.') ? foundryChoiceLabel(o.label, language === 'it' ? 'it' : 'en', t, getName, choice.prompt) : skillLabel(o.label), description: o.featId ? describe(getFeatById(o.featId) || {}) : undefined })),
            (c, value) => ({ ...c, [field]: { ...c[field], [choice.flag]: value } }), 1, false, localizedText(origin)));
    }
    character.feats.forEach((entry, index) => {
        if (isSuspendedFeatGrant(character, entry)) return;
        const feat = getFeatById(entry.featId);
        if (!feat) return;
        if (feat.id === 'eternal-guide') add(`eternal-guide-${index}`, `feat-${index}`, getName(feat), t('builder.settlement'), character.animistApparitions?.eternalGuideSettlement,
            [], (c, value) => ({ ...c, animistApparitions: { boundApparitions: [], ...c.animistApparitions, eternalGuideSettlement: value } }), entry.level, true, localizedText(feat));
        if (feat.id === 'runic-tattoo') add(`runic-tattoo-${index}`, `feat-${index}`, getName(feat), t('builder.choice'), character.runesmithData?.tattoo || '__none',
            [{ value: '__none', label: t('runesmith.tattooNone') }, ...(character.runesmithData?.repertoire || []).map(r => ({ value: r.name, label: r.name }))],
            (c, value) => setTattooRune(c, value === '__none' ? undefined : value), entry.level, false, localizedText(feat));
        if (feat.id === 'deep-lore') {
            const bard = secondClassName === 'Bard' ? secondaryClassView(character) : undefined;
            for (let rank = 1; rank <= 10; rank++) {
                const saved = character.spellbook?.deepLore?.extraSpells?.[rank];
                const options = getAvailableSpellsForDeepLore(bard ?? character, rank);
                const savedSpell = getSpells().find(s => s.id === saved);
                if (savedSpell && !options.includes(savedSpell)) options.unshift(savedSpell);
                // Rank explainer: shown for every option (the modal otherwise only shows the picked spell's own text)
                const rankText = t('deepLore.rankDescription').replace(/\{rank\}/g, String(rank));
                add(`deep-lore-${rank}`, `feat-${index}`, getName(feat), `${t('spell.rank')} ${rank}`, saved,
                    options.map(spell => ({ ...entityOption(spell), description: `<p><em>${rankText}</em></p>${describe(spell) || ''}` })), (c, value) => {
                        const previous = c.spellbook?.deepLore?.extraSpells?.[rank];
                        if (previous === value) return c;
                        const owner = secondClassName === 'Bard' ? secondaryClassView(c) : undefined;
                        const block = owner ? 'secondarySpellcasting' : 'spellcasting';
                        const casting = c[block];
                        return { ...c,
                            spellbook: { ...c.spellbook, deepLore: { ...c.spellbook?.deepLore, extraSpells: { ...c.spellbook?.deepLore?.extraSpells, [rank]: value } } },
                            [block]: casting ? {
                                ...casting,
                                knownSpells: casting.knownSpells?.filter(id => id !== previous),
                                heightenedSpells: versionsAfterLearningBase(owner ?? c, value)?.filter(h => h.spellId !== previous),
                            } : undefined,
                        };
                    }, Math.max(entry.level, rank * 2 - 1), false, rankText);
            }
        }
        // Sorcerer Crossblooded Evolution: scelta variabile del lignaggio secondario (il lignaggio stesso e' il ChoiceSet generico del talento)
        const setFeatMap = (c: Character, key: string, value: string) => ({ ...c, feats: c.feats.map((f, i) => i !== index ? f : { ...f, choiceMap: { ...f.choiceMap, [key]: value } }) });
        if (feat.id === 'blessed-blood-sorcerer') {
            const sorcerer = viewForClass(character, 'Sorcerer');
            const names = getBlessedBloodOptions(sorcerer);
            const picked = getBlessedBloodSpellNames(sorcerer);
            for (let slot = 0; slot < BLESSED_BLOOD_SLOTS; slot++) {
                const saved = character.feats[index].choiceMap?.[`blessed${slot}`];
                add(`blessed-blood-${index}-${slot}`, `feat-${index}`, getName(feat), `${t('builder.choice')} ${slot + 1}`, saved,
                    names.filter(n => n === saved || !picked.includes(n)).map(n => spellOption(n, n)),
                    (c, value) => setFeatMap(c, `blessed${slot}`, value), entry.level, false, localizedText(feat));
            }
        }
        if (feat.id === 'arcane-evolution' || feat.id === 'occult-evolution') {
            const arcane = feat.id === 'arcane-evolution';
            const options = arcane ? getArcaneEvolutionOptions(character) : getOccultEvolutionOptions(character);
            const selected = getEvolutionPick(character, arcane ? 'arcane' : 'occult');
            add(`${feat.id}-spell-${index}`, `feat-${index}`, getName(feat), t(arcane ? 'sorcerer.evolution.arcaneSignature' : 'sorcerer.evolution.occultSpell'),
                selected,
                options.map(s => ({ ...entityOption(s), label: `${getName(s)} (${t('spell.rank')} ${s.rank})` })),
                (c, value) => setFeatMap(arcane ? setFeatMap(c, 'dailyRank', '') : c, EVOLUTION_SPELL_KEY, value), entry.level, false, localizedText(feat));
            const pick = arcane && selected && options.find(s => s.id === selected);
            if (pick && isArcaneLoan(character, pick.id)) {
                const ranks = Object.entries(character.spellcasting?.spellSlots ?? {})
                    .filter(([rank, slot]) => Number(rank) >= pick.rank && slot.max > 0)
                    .map(([rank]) => ({ value: rank, label: `${t('spell.rank')} ${rank}` }));
                add(`arcane-evolution-rank-${index}`, `feat-${index}`, getName(pick), t('spell.rank'),
                    entry.choiceMap?.dailyRank || String(pick.rank), ranks,
                    (c, value) => setFeatMap(c, 'dailyRank', value), entry.level, false, localizedText(feat));
            }
        }
        if (feat.id === 'crossblooded-evolution') {
            const secondary = getSecondaryBloodline(character);
            if (secondary && (EXEMPLAR_BLOODLINES as readonly string[]).includes(secondary)) {
                // As for the class's box: a Dragonblood lineage binds this draconic exemplar too
                const lineage = secondary === 'draconic' ? getDragonbloodLineageTradition(character) : undefined;
                const saved = character.feats[index].choiceMap?.secondaryExemplar;
                const values = exemplarValuesFor(secondary);
                const forbidden = !!lineage && !!saved && saved !== lineage && values.includes(saved);
                add(`crossblooded-exemplar-${index}`, `feat-${index}`, getName(feat), t('builder.exemplar'), getSecondaryExemplar(character),
                    values.filter(value => !lineage || value === lineage)
                        .map(value => ({ value, label: secondary === 'draconic' ? t(`traditions.${value}`) : secondary === 'elemental' ? t(`traits.${value}`) : genieLabel(value) })),
                    (c, value) => setFeatMap(c, 'secondaryExemplar', value), entry.level, false, localizedText(feat));
                if (forbidden) slots[slots.length - 1].stalePick = { label: t(`traditions.${saved}`), reason: 'heritage' };
            }
        }
        // Sacred Spells con Doppia Classe preparata + spontanea: quale dei due benefici
        if (feat.id === 'sacred-spells' && needsSacredBenefitChoice(character)) {
            add(`sacred-spells-benefit-${index}`, `feat-${index}`, getName(feat), t('builder.sacredBenefit'), getSacredBenefitChoice(character),
                [{ value: 'prepared', label: t('builder.sacredBenefitPrepared') }, { value: 'signature', label: t('builder.sacredBenefitSignature') }],
                (c, value) => setFeatMap(c, SACRED_BENEFIT_KEY, value), entry.level, false, localizedText(feat));
        }
        // Sacred Spells, spontaneo con gli incantesimi firma: i due sacri che entrano nel repertorio (della prima classe, altrimenti della seconda)
        const sacredCaster = feat.id !== 'sacred-spells' ? undefined
            : hasSacredSignatureBenefit(character) ? character : secondaryClassView(character);
        if (sacredCaster && hasSacredSignatureBenefit(sacredCaster)) {
            const options = getSacredPickOptions(sacredCaster);
            const picks = getSacredPicks(sacredCaster);
            SACRED_PICK_KEYS.forEach((key, slot) => {
                const saved = entry.choiceMap?.[key];
                const taken = picks.map(p => p.id).filter(id => id !== saved);
                add(`sacred-spells-${index}-${slot}`, `feat-${index}`, getName(feat), `${t('builder.choice')} ${slot + 1}`, saved,
                    options.filter(o => !taken.includes(o.id)).map(o => spellOption(o.id)),
                    (c, value) => setFeatMap(c, key, value), entry.level, false, localizedText(feat));
            });
        }
        if (feat.id === 'greater-crossblooded-evolution' && getSecondaryBloodline(character)) {
            const picks = getCrossbloodGiftPicks(character);
            const options = getCrossbloodGiftOptions(character);
            for (let slot = 0; slot < CROSSBLOOD_GIFT_SLOTS; slot++) {
                const saved = character.feats[index].choiceMap?.[`crossGift${slot}`];
                const taken = picks.map(p => p.spellId).filter(id => id !== saved);
                add(`greater-crossblooded-gift-${index}-${slot}`, `feat-${index}`, getName(feat), `${t('builder.choice')} ${slot + 1}`, saved,
                    options.filter(o => !taken.includes(o.spellId)).map(o => spellOption(o.spellId)),
                    (c, value) => setFeatMap(c, `crossGift${slot}`, value), entry.level, false, localizedText(feat));
            }
        }
        const fields = feat.id === 'ghost-dedication' ? ['boundSite', 'unfinishedBusiness'] : feat.id === 'beast-lord-dedication' ? ['unitedCompanion'] : feat.id === 'dragon-disciple-dedication' ? ['dragonType'] : [];
        for (const field of fields) {
            const old = entry.choices?.find(s => s.startsWith(`${field}:`))?.slice(field.length + 1);
            const saved = field === 'dragonType' ? [entry.choiceMap?.[field], old].find(v => v && DRAGON_TYPES[v]) : entry.choiceMap?.[field] || old;
            // Lo stregone di stirpe draconica: solo i draghi della sua stirpe; un drago salvato che non lo è resta, con la nota
            const bloodline = field === 'dragonType' ? getBloodlineDragonTypes(character) : undefined;
            const forbidden = !!bloodline && !!saved && !bloodline.has(saved);
            add(`legacy-${index}-${field}`, `feat-${index}`, getName(feat), t(`builder.${field}`), forbidden ? undefined : saved,
                field === 'dragonType' ? Object.entries(DRAGON_TYPES).filter(([value]) => !bloodline || bloodline.has(value)).map(([value, dragon]) => ({ value, label: getName(dragon) })) : [],
                (c, value) => ({ ...c, feats: c.feats.map((f, i) => {
                    if (i !== index) return f;
                    const choices = (f.choices || []).filter(s => !s.startsWith(`${field}:`));
                    const choiceMap = { ...f.choiceMap, [field]: value };
                    if (field === 'dragonType' && DRAGON_TYPES[value]) {
                        for (const key of Object.keys(choiceMap)) if (key === 'damageType' || /_damageType(?:_\d+)?$/.test(key)) delete choiceMap[key];
                        choiceMap.damageType = DRAGON_TYPES[value].damageType;
                        choices[0] = DRAGON_TYPES[value].damageType;
                    }
                    return { ...f, choices: [...choices, `${field}:${value}`], choiceMap };
                }) }), entry.level, field !== 'dragonType', localizedText(feat));
            if (forbidden) slots[slots.length - 1].stalePick = { label: getName(DRAGON_TYPES[saved!]), reason: 'bloodline' };
        }
    });
    // A companion has one shared question. Attaching it to a redundant
    // copy would hide the prompt even when the effective copy needs it.
    let planned: Character['feats'] | undefined;
    const indexOf = (id: string) => {
        const matches = (f: Character['feats'][number]) => !isSuspendedFeatGrant(character, f)
            && (f.featId === id || getFeatById(f.featId)?.rawId === id);
        const first = character.feats.findIndex(matches);
        if (first < 0 || !character.feats.some((f, i) => i > first && matches(f))) return first;
        planned ??= getEffectiveFeats({ ...character, level: 20 });
        const active = planned.find(matches);
        return active ? character.feats.indexOf(active) : first;
    };
    for (const source of ['ranger', 'druid', 'commander', 'champion'] as const) {
        const ids = COMPANION_FEAT_IDS[source];
        const index = indexOf(ids.companion);
        const state = source === 'ranger' ? character.rangerCompanion : source === 'commander' ? character.commanderCompanion : source === 'champion' ? character.championCompanion : character.druidCompanion;
        if (index >= 0) add(`companion-${source}-type`, `feat-${index}`, t('companion.chooseType'), t('builder.choice'), state?.companionTypeId,
            getSelectableCompanionTypes().map(entityOption),
            (c, value) => ({ ...c, ...chooseCompanionType(c, source, value) }), character.feats[index].level);
        // The class feat, or the Apocalypse Rider Dedication on a chosen class mount: the earliest one. Planned like the class feat,
        // also above the current level
        const apocalypse = index >= 0 && state && canBeMount({ companionType: state.companionTypeId }) ? indexOf('dpkGYM2QObR5QbBH') : -1;
        const incredible = [indexOf(ids.incredible), apocalypse]
            .filter(i => i >= 0)
            .sort((a, b) => character.feats[a].level - character.feats[b].level)[0] ?? -1;
        if (incredible >= 0) add(`companion-${source}-advancement`, `feat-${incredible}`, t('companion.chooseAdvancement'), t('builder.choice'), state?.incredibleChoice,
            ['nimble', 'savage'].map(value => ({ value, label: t(`companion.stage.${value}`) })),
            (c, value) => ({ ...c, ...chooseIncredibleAdvancement(c, source, value as 'nimble' | 'savage') }), character.feats[incredible].level);
    }
    return names.order(slots);
}
