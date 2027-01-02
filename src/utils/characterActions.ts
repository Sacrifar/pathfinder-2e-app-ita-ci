// The actions a character can take, shared by the Actions panel (components/desktop/ActionsPanel.tsx) and the print sheet.
// Moved out of the panel without changing behaviour: the panel calls getCharacterActions, so the list has ONE source.
// Pure: no React, no hooks.
import type { Character, Proficiency } from '../types';
import { fusedStance } from './fuseStance';
import { cleanDescriptionForDisplay, getActions, getFeatById, getFeats, getActionsByClass, type LoadedSpell } from '../data/pf2e-loader';
import { getSpellBySlug, getSpellByStoredId } from './spellSlug';
import { skillActivityKey } from './skillActivity';
import { MESMERIZING_PERFORMANCE } from '../data/pets';
import { getEffectiveRepertoire, archetypeRepertoire } from './esotericPolymath';
import { getSpellcasterConfig } from '../data/spellSlotProgression';
import { getAutoHeightenRank, getMaxSlotRank, learnedSpellRank } from './spellRanks';
import { dirgeCantrips, getArchetypeEntries } from './spellListData';
import { classes } from '../data';
import { isInvestigatorActionAvailable } from './investigatorMethodology';
import { getFeatGrantedActions, getAncestryGrantedActionNames, getHeritageGrantedActionNames, getClassFeatureGrantedActionNames, getBackgroundGrantedActionNames, withArcaneThesis } from './featGrantedActions';
import { energyEmanationDescription } from './dwarfEnergyEmanation';
import { getEnvenomDebilitationsHtml } from './vishkanyaVenom';
import { getSummonerTradition } from './summonerSpells';
import { hasInstantManifestation } from './summonerSimpleFeats';
import { getDedicationEidolon } from './summonerDedication';
import { getSwingTheCenserInfo } from './thaumaturgeImplement';
import { getInvalidAncestryFeats } from './characterRecalculator';
import { getEffectiveFeats } from './featSlotUsage';
import { getUnmetDedicationFeats } from './unmetFeatPrereqs';
import { actionWithLevelDamage, actionWithPickedDamageType, descriptionWithLevelDamage } from './featInlineDamage';
import { hasCompanionFeat } from './animalCompanion';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';
import { classViewOf, classViews, viewForClass } from './classFeatureOf';
import { crossoverPicks } from './kreightonCrossover';
import { blessingOfTheFiveRoll } from './hellknightOrderBenefits';
import { getPreparedTacticIds } from './commanderTactics';
import { canUseDeceptiveTactics } from './commanderSimpleFeats';
import { hasLevelDiceWithAddend } from './pf2eAnnotationParser';
import { CLASS_FEATURE_FEAT_GRANT_PREFIX } from './redundantFeatCopies';
import { SECOND_CLASS_GRANT_PREFIX, isSpecializationGrantTag } from './grantTags';
import { subordinateActions } from './actionCategories';

export type ActionCost = 'free' | 'reaction' | '1' | '2' | '3';
export type ActionSource = 'basic' | 'feat' | 'skill' | 'pet';

interface PetAction {
    id: string;
    name: string;
    nameIt?: string;
    cost: ActionCost;
    description: string;
    descriptionIt?: string;
    traits: string[];
    petType: 'familiar' | 'animal-companion' | 'eidolon';
}

// Pet-specific actions
export const PET_ACTIONS: PetAction[] = [
    {
        id: 'pet-command-animal',
        name: 'Command an Animal',
        nameIt: 'Comandare Animali',
        cost: '1',
        description: 'You issue an instruction to an animal. Attempt a Nature check against the animal\'s Will DC.',
        descriptionIt: 'Dai un\'istruzione a un animale. Tenta un tiro Natura contro la CD su Volontà dell\'animale.',
        traits: ['auditory', 'concentrate'],
        petType: 'animal-companion',
    },
    {
        id: 'pet-sustain-eidolon',
        name: 'Sustain Eidolon',
        nameIt: 'Mantenere Eidolon',
        cost: '1',
        description: 'You sustain a spell or effect your eidolon created. This allows you to extend the duration of certain spells.',
        descriptionIt: 'Mantieni un incantesimo o effetto che il tuo eidolon ha creato. Questo ti permette di estendere la durata di certi incantesimi.',
        traits: ['concentrate'],
        petType: 'eidolon',
    },
    {
        id: 'pet-act-together',
        name: 'Act Together',
        nameIt: 'Agire Insieme',
        cost: '1', // da 1 a 3 azioni (vedi descrizione)
        description: 'Once per round, you and your eidolon act as one. Spend 1 to 3 actions: either you or your eidolon takes an action or activity of that same number of actions, and the other takes a single action.',
        descriptionIt: 'Una volta per round, tu e il tuo eidolon agite come uno solo. Spendi da 1 a 3 azioni: uno dei due compie un\'azione o attività con lo stesso numero di azioni, l\'altro compie una singola azione.',
        traits: ['concentrate'],
        petType: 'eidolon',
    },
    {
        id: 'pet-manifest-eidolon',
        name: 'Manifest Eidolon',
        nameIt: "Manifestare l'Eidolon",
        cost: '3', // 1 azione con Instant Manifestation (19° livello)
        description: 'Your eidolon appears in an open space adjacent to you and can then take a single action. If it was already manifested, you unmanifest it instead. It must stay within 100 feet of you; if forced beyond that distance, or if you are reduced to 0 HP, it unmanifests. A three-action activity (single action with Instant Manifestation).',
        descriptionIt: 'Il tuo eidolon appare in uno spazio libero adiacente a te e può poi compiere una singola azione. Se era già manifestato, lo de-manifesti. Deve restare entro 30 m da te; se viene spinto oltre, o se scendi a 0 PF, si de-manifesta. Attività da tre azioni (azione singola con Manifestazione Istantanea).',
        traits: ['concentrate', 'manipulate', 'summoner', 'teleportation'],
        petType: 'eidolon',
    },
    {
        id: 'pet-share-senses',
        name: 'Share Senses',
        nameIt: 'Condividere i Sensi',
        cost: '1',
        description: 'Requirement: your eidolon is manifested. You project your senses into your eidolon for up to 1 minute (you lose the sensory information from your own body); you can Dismiss it. Your eidolon can also use this ability, projecting its senses into your body.',
        descriptionIt: "Requisito: il tuo eidolon è manifestato. Proietti i tuoi sensi nell'eidolon per un massimo di 1 minuto (perdi le informazioni sensoriali del tuo corpo); puoi Interrompere l'effetto. Anche l'eidolon può usare questa capacità, proiettando i suoi sensi nel tuo corpo.",
        traits: ['concentrate'],
        petType: 'eidolon',
    },
    {
        id: 'pet-familiar-ability',
        name: 'Familiar Ability',
        nameIt: 'Abilità del Famiglio',
        cost: 'free',
        description: 'Your familiar uses one of its granted abilities.',
        descriptionIt: 'Il tuo famiglio usa una delle sue abilità concesse.',
        traits: [],
        petType: 'familiar',
    },
];

// Basic action names that are always available
export const BASIC_ACTION_NAMES = [
    'Strike', 'Stride', 'Step', 'Interact', 'Seek', 'Raise a Shield',
    'Take Cover', 'Ready', 'Sustain', 'Sustain a Spell', 'Delay', 'Drop Prone', 'Stand',
    'Escape', 'Aid', 'Crawl', 'Leap', 'Release', 'Point Out', 'Avert Gaze',
    'Mount', 'Dismiss', 'Arrest a Fall', 'Grab an Edge', 'Maneuver in Flight',
    'Squeeze', 'Burrow', 'Fly', 'Swim'
];

// Skill actions mapped to their required skill and minimum proficiency
const SKILL_ACTION_REQUIREMENTS: Record<string, { skill: string; minProficiency: Proficiency }> = {
    // Acrobatics
    'Balance': { skill: 'acrobatics', minProficiency: 'untrained' },
    'Tumble Through': { skill: 'acrobatics', minProficiency: 'untrained' },
    'Maneuver in Flight': { skill: 'acrobatics', minProficiency: 'trained' },
    'Squeeze': { skill: 'acrobatics', minProficiency: 'trained' },
    // Athletics
    'Climb': { skill: 'athletics', minProficiency: 'untrained' },
    'Force Open': { skill: 'athletics', minProficiency: 'untrained' },
    'Grapple': { skill: 'athletics', minProficiency: 'untrained' },
    'High Jump': { skill: 'athletics', minProficiency: 'untrained' },
    'Long Jump': { skill: 'athletics', minProficiency: 'untrained' },
    'Shove': { skill: 'athletics', minProficiency: 'untrained' },
    'Swim': { skill: 'athletics', minProficiency: 'untrained' },
    'Trip': { skill: 'athletics', minProficiency: 'untrained' },
    'Disarm': { skill: 'athletics', minProficiency: 'trained' },
    // Stealth
    'Hide': { skill: 'stealth', minProficiency: 'untrained' },
    'Sneak': { skill: 'stealth', minProficiency: 'untrained' },
    'Conceal an Object': { skill: 'stealth', minProficiency: 'untrained' },
    // Thievery
    'Palm an Object': { skill: 'thievery', minProficiency: 'untrained' },
    'Steal': { skill: 'thievery', minProficiency: 'untrained' },
    'Disable a Device': { skill: 'thievery', minProficiency: 'trained' },
    'Pick a Lock': { skill: 'thievery', minProficiency: 'trained' },
    // Deception
    'Create a Diversion': { skill: 'deception', minProficiency: 'untrained' },
    'Feint': { skill: 'deception', minProficiency: 'trained' },
    'Lie': { skill: 'deception', minProficiency: 'untrained' },
    'Impersonate': { skill: 'deception', minProficiency: 'untrained' },
    // Diplomacy
    'Gather Information': { skill: 'diplomacy', minProficiency: 'untrained' },
    'Make an Impression': { skill: 'diplomacy', minProficiency: 'untrained' },
    'Request': { skill: 'diplomacy', minProficiency: 'untrained' },
    // Intimidation
    'Coerce': { skill: 'intimidation', minProficiency: 'untrained' },
    'Demoralize': { skill: 'intimidation', minProficiency: 'untrained' },
    // Medicine
    'Administer First Aid': { skill: 'medicine', minProficiency: 'untrained' },
    'Treat Disease': { skill: 'medicine', minProficiency: 'trained' },
    'Treat Poison': { skill: 'medicine', minProficiency: 'trained' },
    'Treat Wounds': { skill: 'medicine', minProficiency: 'trained' },
    // Nature
    'Command an Animal': { skill: 'nature', minProficiency: 'untrained' },
    // Performance
    'Perform': { skill: 'performance', minProficiency: 'untrained' },
    // Crafting
    'Repair': { skill: 'crafting', minProficiency: 'untrained' },
    'Craft': { skill: 'crafting', minProficiency: 'trained' },
    // Survival
    'Sense Direction': { skill: 'survival', minProficiency: 'untrained' },
    'Track': { skill: 'survival', minProficiency: 'trained' },
    'Cover Tracks': { skill: 'survival', minProficiency: 'trained' },
    'Subsist': { skill: 'survival', minProficiency: 'untrained' },
};

// Proficiency order for comparison
const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

export interface CharacterAction {
    id: string;
    name: string;
    nameIt?: string;
    cost: ActionCost;
    skill?: string;
    description: string;
    rawDescription?: string;
    traits: string[];
    source: ActionSource;
    category?: string;
    /** Intrinsic or granted by a class feature, class feat or archetype. */
    classFeature?: boolean;
    performsStrike?: boolean;
    performsMove?: boolean;
    /** A passive ability granted as an action (Host Spirit): it has no cost to show; `cost` is only the loader's default */
    passive?: boolean;
    activityKey?: string;
}

type ActionFeat = ReturnType<typeof getFeats>[number];
const isClassActionFeat = (feat: ActionFeat) => feat.category === 'class' || feat.category === 'archetype';
let featNameIndex: { feats: ActionFeat[]; lower: Map<string, number>; dashed: Map<string, number> } | undefined;
/** First feat (in data order) whose name equals the action name, case-insensitively or with spaces read as dashes. Indexed once per data set: a linear scan per action was the cost of opening the tab. */
export const findFeatForActionName = (name: string): ActionFeat | undefined => {
    const feats = getFeats();
    if (!featNameIndex || featNameIndex.feats !== feats) {
        const lower = new Map<string, number>();
        const dashed = new Map<string, number>();
        feats.forEach((f, i) => {
            const l = f.name.toLowerCase();
            if (!lower.has(l)) lower.set(l, i);
            const d = l.replace(/\s+/g, '-');
            if (!dashed.has(d)) dashed.set(d, i);
        });
        featNameIndex = { feats, lower, dashed };
    }
    const l = name.toLowerCase();
    const a = featNameIndex.lower.get(l);
    const b = featNameIndex.dashed.get(l.replace(/\s+/g, '-'));
    const i = a === undefined ? b : b === undefined ? a : Math.min(a, b);
    return i === undefined ? undefined : feats[i];
};

// Helper to check if character meets proficiency requirement
const meetsSkillRequirement = (
    character: Character,
    skillName: string,
    minProficiency: Proficiency
): boolean => {
    const charSkill = character.skills.find(
        s => s.name.toLowerCase() === skillName.toLowerCase()
    );
    const charProfLevel = PROFICIENCY_ORDER.indexOf(charSkill?.proficiency || 'untrained');
    const requiredLevel = PROFICIENCY_ORDER.indexOf(minProficiency);
    return charProfLevel >= requiredLevel;
};

/**
 * The feat entries whose actions the character can use now. An entry does not count when it sits above the character level,
 * is an ancestry feat of the wrong ancestry (invalid, no effect), is an archetype feat whose Dedication is missing, or is
 * inactive (hand-picked in an archetype slot with Free Archetype off, or granted by one).
 * The entries stay in character.feats (builder invariant): back at their level they count again.
 */
function getEffectiveFeatEntries(character: Character): NonNullable<Character['feats']> {
    const invalid = new Set<unknown>([...getInvalidAncestryFeats(character), ...getUnmetDedicationFeats(character).map(u => u.feat)]);
    return getEffectiveFeats(character).filter(f => !invalid.has(f));
}

/** Ids (slug or Foundry _id, as stored) of the effective feat entries. */
function getEffectiveFeatIds(character: Character): Set<string> {
    return new Set(getEffectiveFeatEntries(character).map(f => f.featId));
}

// Only named actions granted by a spell, not actions it merely mentions.
const SPELL_ACTIONS = new Map([
    ["Summoner's Precaution", 'Sever Conduit'],
    ['Life Connection', 'Defend Life'],
    ['Protect Companion', 'Life Block'],
    ['Instant Armor', 'Armor Up!'],
    ['Lucky Number', "That's My Number"],
    ['Mind of Menace', 'Fight with Fear'],
    ['Ocular Overload', 'Overload Vision'],
    ["Divine Dragon's Watch", "Dragon's Protection"],
    ['Foresight', 'Foresight'],
    ['Thundering Dominance', 'Thundering Roar'],
    ['Bone Flense', 'Erupting Spurs'],
    ['Embodiment of Battle', 'Reactive Strike'],
    ['Revel in Retribution', 'Reactive Strike'],
    ['Bone Shield', 'Shield Block'],
    ['Rewrite Possibility', 'Rewrite Possibility'],
]);

function addSpellActions(view: Character, names: Set<string>) {
    const sc = view.spellcasting;
    if (!sc) return;
    const add = (id?: string | null, accepts?: (spell: LoadedSpell) => boolean) => {
        if (!id || id.startsWith('custom:')) return;
        const spell = getSpellByStoredId(id) ?? getSpellBySlug(id);
        const action = spell && SPELL_ACTIONS.get(spell.name);
        if (spell && action && (!accepts || accepts(spell))) names.add(action.toLowerCase());
    };
    for (const id of sc.focusSpells ?? []) add(id);
    for (const id of sc.rituals ?? []) add(id);
    for (const row of sc.innateSpells ?? []) if (row.sourceType !== 'item') add(row.spellId);
    for (const slot of sc.restrictedSlots ?? []) {
        if (slot.max > 0) for (const id of slot.allowed) add(id, spell => spell.rank <= slot.rank);
    }
    const levelRank = getAutoHeightenRank(view.level);
    for (const entry of [sc, ...getArchetypeEntries(sc)]) {
        const separate = 'archetypeSlug' in entry;
        // Class books and the Necromancer Dedication have daily choices.
        const dirge = dirgeCantrips(view, separate ? entry : undefined);
        if (dirge) for (const spell of [...dirge.prepared, ...dirge.automatic]) add(spell.id);
        const prepared = !separate && !sc.archetypeCasting && getSpellcasterConfig(view.classId)?.type === 'prepared';
        // A class repertoire can be read before the slots have been initialized.
        // A dedication with no slots only has its cantrips.
        const maxRank = !separate && !sc.archetypeCasting && !Object.keys(entry.spellSlots ?? {}).length
            ? levelRank : Math.min(levelRank, getMaxSlotRank({ spellcasting: entry }));
        const repertoire = separate ? archetypeRepertoire(view, entry).ids : getEffectiveRepertoire(view);
        const accepts = (spell: LoadedSpell) => {
            if (spell.rank === 0) return !dirge;
            return !prepared && learnedSpellRank(entry, spell) <= maxRank;
        };
        for (const id of repertoire) add(id, accepts);
        for (const id of entry.grantedSpells ?? []) add(id, accepts);
        if (entry.spellcastingType === 'spontaneous') {
            for (const h of entry.heightenedSpells ?? []) {
                if (!h._esotericPolymath && h.heightenedLevel <= maxRank) add(h.spellId, spell => spell.rank < h.heightenedLevel);
            }
        }
        for (const p of entry.preparedSpells ?? []) if (!p.slotLevel || entry.spellSlots?.[p.slotLevel]?.max) add(p.spellId);
        for (const [rank, slots] of Object.entries(entry.preparedSlots ?? {})) {
            if (dirge && Number(rank) === 0) continue;
            // A smaller rank leaves its extra preparations saved for the next level-up.
            const max = Number(rank) && entry.spellSlots ? entry.spellSlots[Number(rank)]?.max ?? 0 : slots.length;
            for (const slot of slots.slice(0, max)) {
                add(slot.spellId);
                add(slot.altSpellId);
            }
        }
    }
}

/** Only the actions relevant to this character: basic, skill (with the required rank), class, feat-granted, virtual feat actions and pet actions. */
export function getCharacterActions(character: Character, language: string): CharacterAction[] {
    const actions: CharacterAction[] = [];

    // Class-specific actions (intrinsic class actions) of each class: the first and, with Dual Class, the second
    const classSpecificActions: string[] = [];
    const spellGrantedActions = new Set<string>();
    for (const view of classViews(character)) {
        // A non-casting second class shares the main block, including its book.
        if (view === character || view.spellcasting !== character.spellcasting) addSpellActions(view, spellGrantedActions);
        const className = classes.find(c => c.id === view.classId)?.name?.toLowerCase().replace(/\s+/g, '-');
        if (className) classSpecificActions.push(...getActionsByClass(className).map(a => a.id));
    }
    const investigator = classViewOf(character, 'Investigator');

    // Get all actions from the database
    const loaded = getActions();

    // Feat ids that count today: owned at or below the character level (builder mode keeps the rest, it just does not use it),
    // not an ancestry feat of another ancestry, not an archetype feat whose Dedication is gone (the same flags the level sidebar shows)
    const entries = getEffectiveFeatEntries(character);
    const characterFeatIds = new Set(entries.map(f => f.featId));
    const classGrants = new Set(entries.filter(entry => {
        const tag = entry.grantedBy?.replace(SECOND_CLASS_GRANT_PREFIX, '');
        return tag?.startsWith(CLASS_FEATURE_FEAT_GRANT_PREFIX) || tag?.startsWith('class-feature:')
            || tag?.startsWith('class:') || tag?.startsWith('doctrine:') || isSpecializationGrantTag(tag);
    }).map(entry => getFeatById(entry.featId)));

    // Resolve each entry only once, including names shared by different feats.
    const characterFeats = [...new Set([...characterFeatIds].map(getFeatById).filter((f): f is ActionFeat => !!f))];

    // Only these Stamina feats are represented by the catalog action itself.
    // A name match alone can instead select an unrelated action (Worm Caller's Shake It Off).
    const catalogByFeat: Record<string, string> = {
        'steel-your-resolve': 'D2PNfIw7U6Ks0VY4',
        'encouraging-words': 'e2ePMDa7ixbLRryj',
    };
    const catalogIds = new Set(characterFeats.map(f => catalogByFeat[f.id]).filter(Boolean));
    // Passive feats that grant an action by rule (Palatine Detective Dedication -> Mystic Aegis)
    // (only from the feats that count today: not above the level, not invalid)
    const { names: featGrantedActions, classNames } = getFeatGrantedActions({ feats: entries, level: character.level, variantRules: character.variantRules });
    spellGrantedActions.forEach(name => featGrantedActions.add(name));
    // Actions of the ancestry features (Vishkanya Innate Venom -> Envenom)
    getAncestryGrantedActionNames(character).forEach(name => featGrantedActions.add(name));
    // Actions of the heritage (Elemental Heart Dwarf -> Energy Emanation)
    getHeritageGrantedActionNames(character).forEach(name => featGrantedActions.add(name));
    // Actions of the background (Favored -> Name Drop)
    getBackgroundGrantedActionNames(character).forEach(name => featGrantedActions.add(name));
    // Actions of a class feature outside the class's action folder (Fighter -> Reactive Strike)
    const featureActions = getClassFeatureGrantedActionNames(character);
    featureActions.forEach(name => featGrantedActions.add(name));

    const includedActionIds = new Set<string>();

    const preparedTactics = new Set(getPreparedTacticIds(character));
    const swingCenser = getSwingTheCenserInfo(viewForClass(character, 'Thaumaturge'));
    // Envenom: the debilitations chosen with Debilitating / Stronger Debilitating Venom, listed under the action text
    const envenomHtml = getEnvenomDebilitationsHtml(character, language as Parameters<typeof getEnvenomDebilitationsHtml>[1]);
    for (let a of loaded) {
        if (investigator && !isInvestigatorActionAvailable(investigator, a.name)) continue;
        // Commander tactics (class or Dedication): only the prepared ones can be used, so only those are listed (and printed)
        const isTactic = a.traits.includes('commander') && a.traits.includes('tactic');
        if (isTactic && !preparedTactics.has(a.id)) continue;
        let source: ActionSource = 'basic';
        let skill: string | undefined;
        let shouldInclude = false;

        if (isTactic) {
            shouldInclude = true;
            source = 'feat';
        }
        // 1. Basic actions - always include
        else if (BASIC_ACTION_NAMES.includes(a.name)) {
            shouldInclude = true;
            source = 'basic';
        }
        // 2. Skill actions - include if character has the skill with required proficiency
        else if (SKILL_ACTION_REQUIREMENTS[a.name]) {
            const req = SKILL_ACTION_REQUIREMENTS[a.name];
            const charSkill = character.skills.find(
                s => s.name.toLowerCase() === req.skill.toLowerCase()
            );
            if ((charSkill && meetsSkillRequirement(character, req.skill, req.minProficiency)) || canUseDeceptiveTactics(character, a.name)) {
                shouldInclude = true;
                source = 'skill';
                skill = req.skill;
            }
        }
        // 3. Class-specific actions (intrinsic class actions from actions/class/{className}/)
        else if (classSpecificActions.includes(a.id)) {
            shouldInclude = true;
            source = 'feat';  // Use 'feat' source for class actions
        }
        // 4. Actions from character's feats (including archetypes, etc.)
        else if (catalogIds.has(a.id) || featGrantedActions.has(a.name.toLowerCase())) {
            shouldInclude = true;
            source = 'feat';
        }

        if (shouldInclude) {
            a = withArcaneThesis(character, a);
            const rawText = (() => {
                const raw = language === 'it' && (a.rawDescriptionIt || a.descriptionIt) ? (a.rawDescriptionIt || a.descriptionIt) : a.rawDescription;
                if (a.name === 'Energy Emanation') return raw ? energyEmanationDescription(raw, character) : raw;
                return a.name === 'Envenom' && envenomHtml ? `${raw || a.description}${envenomHtml}` : raw;
            })();
            // Spit Ambient Magic with the damage type picked by Versatile Mutation
            // (its dice come from the level: «1d6 at 4th, 2d6 at 6th…», not the words of the formula; QA wave 3, DIF-2)
            const scaled = a.name === 'Spit Ambient Magic' || a.name === 'Fling Magic';
            const picked = actionWithPickedDamageType(scaled ? actionWithLevelDamage(rawText, character) : rawText, a.traits, character, a.name);
            const activityKey = skillActivityKey(a);
            actions.push({
                id: a.id,
                name: a.name,
                nameIt: a.nameIt,
                cost: a.cost,
                skill,
                description: picked.html && hasLevelDiceWithAddend(rawText ?? '') ? cleanDescriptionForDisplay(picked.html, language === 'it' ? 'it' : 'en', character.level)
                    : a.name === 'Swing the Censer' && swingCenser.paragon
                    ? `${language === 'it' && a.descriptionIt ? a.descriptionIt : a.description} ${language === 'it' ? '[Paragone: frequenza una volta per round.]' : '[Paragon: frequency once per round.]'}`
                    : (language === 'it' && a.descriptionIt ? a.descriptionIt : a.description),
                rawDescription: picked.html,
                traits: picked.traits,
                source,
                category: a.category,
                ...(source === 'feat' ? subordinateActions(a.rawDescription || a.description, a.traits) : {}),
                ...(classSpecificActions.includes(a.id) || featureActions.has(a.name.toLowerCase()) || classNames.has(a.name.toLowerCase()) ? { classFeature: true } : {}),
                ...(a.passive ? { passive: true, activityKey } : {}),
            });
            includedActionIds.add(a.id);
        }
    }

    // 5. Add virtual actions from feats that don't exist in the actions database
    const fusion = fusedStance(character);
    if (fusion) actions.push({
        id: 'feat-fuse-stance', name: fusion.name, nameIt: fusion.nameIt, cost: fusion.cost,
        description: language === 'it' ? fusion.descriptionIt : fusion.description,
        traits: fusion.traits, source: 'feat', category: 'class',
    });
    // These are typically class abilities, impulses, etc.
    for (const feat of characterFeats) {
        if (feat.actionType !== 'passive') {
            // Same reaction from the feat, a Fighter feature or a spell. Keep the feat row when it is the only source.
            if (feat.id === 'reactive-strike' && actions.some(a => a.name === feat.name)) continue;
            if (!includedActionIds.has(catalogByFeat[feat.id])) {
                let cost: ActionCost = '1';
                if (feat.actionType === 'free') cost = 'free';
                else if (feat.actionType === 'reaction') cost = 'reaction';
                else if (feat.actionCost === 2) cost = '2';
                else if (feat.actionCost === 3) cost = '3';

                const crossover = feat.id === "kreighton's-cognitive-crossover"
                    ? getEffectiveFeatEntries(character).find(f => f.featId === feat.id || f.featId === feat.rawId) : undefined;
                const pair = crossover && crossoverPicks(crossover, language).picks;
                const reminder = pair?.every(p => p.label) ? pair.map(p => p.label).join(' ↔ ') : '';
                // The Lore subject can be free text. Keep it literal in the formatted action, too.
                const safeReminder = reminder.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const raw = language === 'it' && (feat.rawDescriptionIt || feat.descriptionIt) ? (feat.rawDescriptionIt || feat.descriptionIt) as string : feat.rawDescription ?? '';
                const leveled = descriptionWithLevelDamage(raw, character, { featId: feat.rawId || feat.id });
                const plain = hasLevelDiceWithAddend(raw)
                    ? cleanDescriptionForDisplay(leveled, language === 'it' ? 'it' : 'en', character.level, feat.level)
                    : language === 'it' && feat.descriptionIt ? feat.descriptionIt : feat.description;
                actions.push({
                    id: `feat-${characterFeats.some(other => other !== feat && other.id === feat.id) ? feat.rawId || feat.id : feat.id}`,
                    name: feat.name,
                    nameIt: feat.nameIt,
                    cost: cost,
                    description: (reminder ? reminder + ' — ' : '') + plain,
                    rawDescription: ((safeReminder ? `<p><strong>${safeReminder}</strong></p>` : '') + leveled
                        + (feat.id === 'blessing-of-the-five' ? blessingOfTheFiveRoll(character, language === 'it' ? 'it' : 'en') : '')) || undefined,
                    traits: feat.traits,
                    source: 'feat',
                    category: isClassActionFeat(feat) ? 'class' : undefined,
                    ...subordinateActions(feat.rawDescription || feat.description, feat.traits),
                    // Vertical Leap, intentional Leap, and a Stride inside the Requirements paragraph.
                    // These are subordinate actions, not the move trait on the activity itself.
                    ...(['one-toed-hop', 'perfect-dive', 'scampering-sabotage'].includes(feat.id) ? { performsMove: true } : {}),
                    ...(classGrants.has(feat) ? { classFeature: true } : {}),
                });
            }
        }
    }

    // Two reactions without a separate action in the catalog. Keep the spell's
    // restriction for Bone Shield, unless the character can already block normally.
    if (spellGrantedActions.has('shield block') && !actions.some(a => a.name === 'Shield Block')) {
        const block = getFeatById('shield-block');
        const bone = getSpellBySlug('bone-shield');
        if (block && bone) {
            const text = language === 'it' && bone.descriptionIt || bone.description;
            const description = text.match(/(?:While this spell is in effect|Mentre questo incantesimo è attivo)[^.]+\./i)?.[0] ?? text;
            actions.push({ id: 'spell-' + bone.id, name: block.name, nameIt: block.nameIt, cost: 'reaction',
                description, source: 'feat', traits: [] });
        }
    }
    if (spellGrantedActions.has('rewrite possibility') && !actions.some(a => a.name === 'Rewrite Possibility')) {
        const spell = getSpellBySlug('rewrite-possibility');
        if (spell) {
            const text = language === 'it' && spell.descriptionIt || spell.description;
            const description = text.slice(Math.max(0, text.search(/\b(?:Trigger|Innesco)\b/)));
            actions.push({ id: 'spell-' + spell.id, name: spell.name, nameIt: spell.nameIt, cost: 'reaction',
                description, source: 'feat', traits: [] });
        }
    }

    // Add pet-specific actions
    if (characterFeats.some(f => f.id === 'mature-trained-companion')) {
        const { id, name, nameIt, description, descriptionIt } = MESMERIZING_PERFORMANCE;
        actions.push({ id, name, nameIt, cost: '1', source: 'pet', traits: ['concentrate', 'emotion'],
            description: language === 'it' && descriptionIt ? descriptionIt : description });
    }
    const characterPetTypes = new Set<'familiar' | 'animal-companion' | 'eidolon'>();
    character.pets?.forEach(pet => {
        if (pet.type === 'familiar') characterPetTypes.add('familiar');
        if (pet.type === 'animal-companion') characterPetTypes.add('animal-companion');
        if (pet.type === 'eidolon') characterPetTypes.add('eidolon');
    });

    // The class companions live in the class fields, not in pets[]
    if (COMPANION_SOURCES.some(source => character[COMPANION_FIELDS[source]] && hasCompanionFeat(character, source))) characterPetTypes.add('animal-companion');

    // Summoner Dedication: the eidolon (Share Senses) and Manifest Eidolon come with the feat, Act Together does not
    const dedicationEidolon = !!getDedicationEidolon(character);
    if (dedicationEidolon) characterPetTypes.add('eidolon');

    for (const petAction of PET_ACTIONS) {
        if (dedicationEidolon && petAction.id === 'pet-act-together') continue;
        if (characterPetTypes.has(petAction.petType)) {
            // Instant Manifestation (19th level) makes Manifest Eidolon a single action
            const instant = petAction.id === 'pet-manifest-eidolon' && hasInstantManifestation(viewForClass(character, 'Summoner'));
            // Manifest Eidolon and Share Senses carry the trait of the eidolon's tradition
            const traditionTrait = petAction.petType === 'eidolon' && (petAction.id === 'pet-manifest-eidolon' || petAction.id === 'pet-share-senses')
                ? getSummonerTradition(character) : undefined;
            // The class already lists the same action from the Foundry data (Summoner: Manifest Eidolon,
            // Act Together, Share Senses): one card only, the data one, with the tradition trait and the
            // 19th-level cost (QA wave 3 round 2, 3E7/FL-3)
            const listed = actions.find(a => a.source !== 'pet' && a.name === petAction.name);
            if (listed) {
                if (instant) listed.cost = '1';
                if (traditionTrait && !listed.traits.includes(traditionTrait)) listed.traits = [...listed.traits, traditionTrait];
                continue;
            }
            // A dedication has no class action list. Use the same catalog texts as the class, keeping the pet source.
            const catalog = petAction.petType === 'eidolon' && getActionsByClass('Summoner').find(a => a.name === petAction.name);
            if (catalog) {
                actions.push({
                    id: petAction.id, name: catalog.name, nameIt: catalog.nameIt,
                    cost: instant ? '1' : catalog.cost,
                    description: language === 'it' && catalog.descriptionIt || catalog.description,
                    rawDescription: language === 'it' && (catalog.rawDescriptionIt || catalog.descriptionIt) || catalog.rawDescription,
                    traits: traditionTrait && !catalog.traits.includes(traditionTrait) ? [...catalog.traits, traditionTrait] : catalog.traits,
                    source: 'pet', category: 'basic',
                });
                continue;
            }
            actions.push({
                id: petAction.id,
                name: language === 'it' && petAction.nameIt ? petAction.nameIt : petAction.name,
                cost: instant ? '1' : petAction.cost,
                description: language === 'it' && petAction.descriptionIt ? petAction.descriptionIt : petAction.description,
                traits: traditionTrait ? [...petAction.traits, traditionTrait] : petAction.traits,
                source: 'pet',
                category: 'basic',
            });
        }
    }

    return actions;
}

/** Whether the character has the class feat the action comes from (the panel's "Class" filter and counter). */
export function isOwnedClassFeatAction(character: Character, actionName: string): boolean {
    // Same source as the action list: a feat above the level or invalid does not count
    const characterFeatIds = getEffectiveFeatIds(character);
    const matchingFeat = findFeatForActionName(actionName);
    if (!matchingFeat || !isClassActionFeat(matchingFeat)) return false;
    if (characterFeatIds.has(matchingFeat.id) || (matchingFeat.rawId && characterFeatIds.has(matchingFeat.rawId))) return true;
    // The name index can point to the other Keep Up the Good Fight.
    return matchingFeat.id === 'keep-up-the-good-fight' && [...characterFeatIds].some(id => getFeatById(id)?.id === matchingFeat.id);
}

