/**
 * Feat choices: parsing of ChoiceSet and GrantItem rules from FoundryVTT feat JSON.
 * Split out of featChoices.ts (see the builder-mode notes there).
 */

import { getWeapons, getHeritages, getAncestries, getFeats, getFeatById } from '../data/pf2e-loader';
import type { CharacterFeat } from '../types';
import { CLASS_SPECIALIZATIONS_BY_NAME } from '../data/classSpecializations';
import { getClassFeatureById, getClassFeatureByName, loadClassFeatures } from '../data/classFeatures';
import { GUNSLINGER_WAYS } from './gunslingerWay';
import { PSYCHIC_CONSCIOUS_MINDS } from './psychicConsciousMind';
import { SWASHBUCKLER_STYLES } from './swashbucklerPanache';
import { THAUMATURGE_IMPLEMENTS } from './thaumaturgeImplement';
import { getWitchLessons } from './witchSpells';
import { getAllArcaneSchools } from './wizardArcaneSchool';
import { getDruidOrderFeatures, getOracleMysteryFeatures, getHybridStudyOptions } from './archetypeChoiceOptions';
import type { LoadedFeat } from '../data/pf2e-loader';
import { hasSpellSelection } from '../data/innateSpellSources';
import { getSpellBySlug, SPELL_SLUG_LABEL_PREFIX } from './spellSlug';
import { defaultChoiceFlag } from './choiceFlag';
import { SPLINTER_FLAGS } from './clericDomainSystem';
import { normalizeLoreName } from './loreNames';
import { listWeaponGroups, weaponGroupLabel } from './characterChoices';
import { eidolonTemplates } from '../data/eidolonTemplates';
import { ARCHETYPE_SPELL_PICKS, ARCHETYPE_SPELL_PICK_FLAG } from './archetypeSpellPicks';
import { ARCHETYPE_DOMAIN_FEATS, CLAIM_CARDINAL_FEAT, CLAIM_CARDINAL_FLAGS, GODLING_DEDICATION_FEAT, GODLING_DOMAIN_FLAG, DEVOUT_MAGIC_FEAT, DEVOUT_MAGIC_FLAG, DEVOUT_MAGIC_SPELLS } from './archetypeDomainFeats';

/** Warden spells each Ranger feat offers (Player Core, Ranger warden spells). */
export const WARDEN_SPELL_OPTIONS: Record<string, string[]> = {
    'Initiate Warden': ['Gravity Weapon', 'Heal Companion', 'Magic Hide'],
    'Advanced Warden': ['Animal Feature', 'Enlarge Companion', "Hunter's Luck", 'Soothing Mist'],
    'Masterful Warden': ['Ephemeral Tracking', "Ranger's Bramble"],
    'Peerless Warden': ["Hunter's Vision", 'Terrain Transposition'],
};

export const FAVORED_TERRAINS = ['aquatic', 'arctic', 'desert', 'forest', 'mountain', 'plains', 'sky', 'swamp', 'underground'] as const;

export interface FeatChoice {
    /** The feat that imbues an existing ikon, as opposed to gaining another one. */
    imbueFeat?: string;
    flag: string;
    prompt: string;
    type: 'skill' | 'feat' | 'spell' | 'string' | 'number' | 'ability' | 'text'; // 'text' = free text input (e.g. Additional Lore)
    count?: number; // For multiple selections (e.g., Natural Skill has 2 skill choices)
    options?: FeatChoiceOption[]; // For predefined choices with labels, values, and predicates
    filter?: {
        level?: number;
        category?: string;
        traits?: string[]; // Any of (OR): spells, and the legacy reading of every trait atom
        allTraits?: string[]; // Top-level `item:trait:*` atoms: ALL must be present (Foundry ANDs the filter atoms; Multitalented = dedication AND multiclass)
        orTraits?: string[]; // `item:trait:*` atoms inside an `or` group: at least one must be present
        orNotTraits?: string[]; // Negative alternatives in that group (Through the Gate)
        itemType?: string; // 'feat', 'spell', etc.
        slugs?: string[]; // For spell slugs
        traditions?: string[]; // For spell tradition filtering (e.g., ['occult'])
        maxLevel?: number; // Highest allowed feat/spell level (e.g. Basic Dogma: 1st- or 2nd-level feat)
        maxLevelHalfCharacterLevel?: boolean; // Advanced multiclass feats: floor(character level / 2)
        belowSlotLevel?: boolean; // `{ lt: ['item:level', 'slot-level'] }`: only feats of a level lower than the slot that took this feat (Elemental Overlap)
        excludeTraits?: string[]; // `{ not: 'item:trait:x' }` atoms: feats with any of these traits are not offered (Animist's Power: wandering)
        maxAtSlotLevel?: boolean; // `lte item:level slot-level`: feat level up to the level at which this feat was taken (Magical Knowledge)
        skillPrereq?: string[]; // custom `item:skillprereq:a|b` atom: only feats whose prerequisites mention one of these skills
        ownImpulses?: boolean; // custom `item:own-impulse` atom: of the impulses, only those of the Kineticist Dedication's element (all of a composite's)
        archetype?: string; // `item:archetype:<name>` atom (lowercase archetype name): only feats of that archetype, Dedication excluded
    };
    optionsSource?: 'deityDomains' | 'splinterDomains' | 'deityAlternateDomains' | 'ownedClericDomains' | 'oracleDomains' | 'archetypeDomains' | 'exemplarIkons' | 'ownedWeapons' | 'designatedWeapon' | 'surkiEvolutions' | 'automatonEnhancements' | 'syncretismDeities' | 'syncretismBenefit'; // Options computed from the character (the deity's domains)
    /** Aristocratic Arms (designatedWeapon): which of the two selected weapons this pick is (0 = first, 1 = second); the second pairs with the first (aristocraticArms.ts) */
    designatedSlot?: 0 | 1;
    enhancementList?: 'lesser' | 'greater'; // automatonEnhancements: which `flags.system.automaton.enhancements.<list>` the options come from (Lesser / Greater Augmentation)
    showWhen?: { flag: string; value: string }; // Only shown when an earlier choice has this value
    rollOption?: string; // If set, this choice sets a roll option flag (e.g., "champion-dedication")
    minLevel?: number; // Minimum character level for this choice to be available (e.g., for spell scaling feats)
    requireTrained?: boolean; // Skill choice restricted to skills the character is trained in (e.g., Assurance)
    saveRank?: number;
    classSpell?: 'parallel-breakthrough' | 'diverse-mystery';
    creatureTraits?: boolean;
    primaryDeity?: boolean;
    raisesRank?: boolean; // Trained skill whose rank the feat raises: the Lores only their own feat raises are not offered (fixedRankLores)
    requireUntrained?: boolean; // Skill choice restricted to skills the character is untrained in (e.g., Natural Skill)
    distinctOwnerFeatId?: string; // Repeatable feat: options already picked by the other copies of this feat (slug) are not offered (Consult the Spirits)
    predicate?: unknown; // Visibility of the ChoiceSet itself, distinct from its options' predicates.
    optional?: boolean; // "up to N": may stay empty without blocking the feat or leaving a grant unresolved (Spell Trickster Dedication)
    featLevelOffset?: number; // Fixed list of feat UUIDs capped at slot level + offset
    ignoreFeatLevel?: boolean; // The grant explicitly waives the chosen feat's level prerequisite
    distinctFromFlags?: string[]; // Options never repeat the value picked in these other choices of the same feat
    baselineRank?: number; // Skill options: only skills at exactly this rank (1 trained .. 4) on the build WITHOUT this feat ("from expert to master")
    associatedSkillFlag?: string; // Feat options: only skill feats whose prerequisites name the skill picked in this other choice (Magical Knowledge)
    anotherLore?: boolean; // The free Lore replaces one already trained: the question says «another» and gives no example
}

export interface FeatChoiceOption {
    label: string;
    value: string;
    predicate?: unknown; // Predicate that must be true for this option to be available
    /** The label is the English name of this kind of content: the menus show it in the sheet's language (namedOptionLabel) */
    nameKind?: 'equipment' | 'heritage' | 'ancestry';
}

interface ChoiceSetConfig {
    itemType?: string;
    config?: string;
    predicate?: unknown;
    filter?: unknown[];
    slugsAsValues?: boolean;
    ownedItems?: boolean;
    types?: string[];
}

interface ChoiceRule {
    key?: string;
    path?: unknown;
    uuid?: string;
    predicate?: unknown;
    preselectChoices?: Record<string, string>;
    allowDuplicate?: boolean;
    flag?: string;
    prompt?: string;
    rollOption?: string;
    minLevel?: number;
    /** Supplement-only: each copy of a repeatable feat must pick a different option */
    distinctAcrossCopies?: boolean;
    /** Supplement-only: the pick may stay empty ("up to two") */
    optional?: boolean;
    featLevelOffset?: number;
    ignoreFeatLevel?: boolean;
    /** Supplement-only: the options exclude the values picked in these other ChoiceSets of the same feat */
    distinctFromFlags?: string[];
    /** Supplement-only: see FeatChoice.baselineRank */
    baselineRank?: number;
    /** Supplement-only: see FeatChoice.associatedSkillFlag */
    associatedSkillFlag?: string;
    choices?: string | ChoiceSetConfig | FeatChoiceOption[];
}

function getRules(feat: LoadedFeat): ChoiceRule[] | undefined {
    return feat.rules as ChoiceRule[] | undefined;
}

export interface GrantedItem {
    uuid: string;
    type: 'feat' | 'spell' | 'item';
    /** Grant only when this predicate holds (Jotunborn Lore: second Additional Lore for Sage Jotunborn) */
    predicate?: unknown;
    /** Choices of the granted feat fixed by the grant (Elemental Trade: Specialty Crafting stonemasonry) */
    preselectChoices?: Record<string, string>;
    /** `false`: nothing is granted to a character who has the feat already, even a repeatable one (Jalmeri's Qi Spells) */
    allowDuplicate?: boolean;
}

/**
 * Kind of a GrantItem uuid. Only the feats compendium gives feats and the spells compendium spells:
 * actions, conditions, ancestry features and effects ('item') have no representation on the sheet.
 * A dynamic `{item|flags...}` reference is resolved later from the choice (usually a feat).
 */
export function grantedItemType(uuid: string): GrantedItem['type'] {
    if (/\{item\|flags\.(?:pf2e|system)\.rulesSelections\./.test(uuid)) return 'feat';
    if (/^Compendium\.pf2e\.feats-srd\./.test(uuid)) return 'feat';
    if (/^Compendium\.pf2e\.spells-srd\./.test(uuid)) return 'spell';
    if (!uuid.includes('.') && !uuid.includes('{')) return 'feat'; // bare feat slug ("unusual-treatment")
    return 'item';
}

// Foundry's default ChoiceSet flag: the item slug in camelCase ("Armor Proficiency" -> armorProficiency). Leaf module: the stored-sheet migration reads it too
export { defaultChoiceFlag };

/** Slug like Foundry's sluggify ("Hill Dwarf" -> hill-dwarf), used for slugsAsValues options. */
export function choiceSlug(name: string): string {
    return name.toLowerCase().replace(/['\u2019]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** A `choiceMap` key of this flag: bare, or with any old prefix, indexed or not. */
export const isAnswerKey = (key: string, flag: string) => key === flag || key.replace(/_\d+$/, '').endsWith(`_${flag}`);

/**
 * Value picked for a ChoiceSet flag of a character feat: choiceMap keys are "{featId}_{flag}_{index}"
 * (or the bare flag); older entries only have the `choices` array, index-mapped to the parsed choices.
 */
export function getFeatChoiceValue(
    charFeat: { choices?: string[]; choiceMap?: Record<string, string> },
    feat: LoadedFeat,
    flag: string,
    choiceIndex?: number
): string | undefined {
    const parsed = parseFeatChoices(feat);
    const idx = choiceIndex ?? parsed.findIndex(c => c.flag === flag);
    const repeated = parsed.filter(c => c.flag === flag).length > 1;
    const map = charFeat.choiceMap;
    if (map) {
        if (choiceIndex !== undefined) {
            const exact = Object.keys(map).find(k => k.endsWith(`_${flag}_${choiceIndex}`));
            if (exact) return map[exact];
            // A curated grant pick is read by position, as the sheet does: an alias with another position is an old save,
            // when the two menus of a grant had the same name
            if (flag.startsWith('grantPick_') && charFeat.choices?.[choiceIndex]) return charFeat.choices[choiceIndex];
        }
        if (repeated && choiceIndex !== undefined && choiceIndex !== parsed.findIndex(c => c.flag === flag)) return charFeat.choices?.[idx];
        if (typeof map[flag] === 'string') return map[flag];
        const key = Object.keys(map).find(k => k.endsWith(`_${flag}`) || new RegExp(`_${flag}_\\d+$`).test(k));
        if (key) return map[key];
    }
    return idx >= 0 ? charFeat.choices?.[idx] : undefined;
}

/**
 * A saved pick whose option needs a level the slot that took the feat does not reach (Precious Alloys: adamantine, `gte self:level 13`):
 * the box flags it and the sheet does not read it; the pick stays saved.
 */
export function pickBelowLevel(choice: FeatChoice | undefined, value: string, slotLevel: number): boolean {
    const predicate = choice?.options?.find(o => o.value === value)?.predicate;
    if (!Array.isArray(predicate)) return false;
    return predicate.some(p => {
        const gte = (p as { gte?: unknown } | undefined)?.gte;
        return Array.isArray(gte) && gte[0] === 'self:level' && slotLevel < Number(gte[1]);
    });
}

/**
 * Swashbuckler Dedication («the skill associated with your style»): a skill saved for a style changed or cleared since is kept but not
 * read. `style` is '' for a feat that asks a style with none picked, undefined for a feat that asks none.
 */
export function pickOutOfStyle(choice: FeatChoice | undefined, value: string, style: string | undefined): boolean {
    const predicate = choice?.options?.find(o => o.value === value)?.predicate;
    if (style === undefined || !Array.isArray(predicate)) return false;
    return predicate.some(p => typeof p === 'string' && p.startsWith('feature:') && p.slice(8) in SWASHBUCKLER_STYLES && p !== `feature:${style}`);
}

type GatedOption = { value?: unknown; predicate?: unknown };

/** A ChoiceSet where every option belongs to one heritage (Sprite's Spark) */
export function isHeritageKeyed(options: GatedOption[]): boolean {
    return options.length > 0 && options.every(o => Array.isArray(o.predicate) && o.predicate.length === 1 && String(o.predicate[0]).startsWith('self:heritage:'));
}

/** `{ damageType, strikeLabel }` of a Sprite's Spark value, as stored (JSON) or as written in the rule */
function sparkOf(value: unknown): { damageType?: string; strikeLabel?: string } {
    if (typeof value !== 'string') return (value ?? {}) as { damageType?: string };
    return value.startsWith('{') ? JSON.parse(value) : {};
}

/**
 * A heritage none of the options names («most sprite heritages not presented in this book also use luminous spark»: a versatile heritage,
 * or none): one option for each damage type, the saved pick standing for its own type.
 */
export function unlistedHeritageOptions<T extends GatedOption>(options: T[], picked?: string): T[] {
    const byType = new Map<string | undefined, T>();
    for (const o of options) {
        const type = sparkOf(o.value).damageType;
        if (!byType.has(type) || (!!picked && o.value === picked)) byType.set(type, o);
    }
    return [...byType.values()];
}

/** The default of such a heritage: luminous spark (the Firefly's) */
export function luminousSpark<T extends GatedOption>(options: T[]): T | undefined {
    return options.find(o => sparkOf(o.value).strikeLabel === 'Firefly');
}

/**
 * Stored value of a static ChoiceSet option. Always a string: Foundry uses numbers (proficiency ranks:
 * Linguist, Dandy), objects (Clan Lore: { clan, skillOne, skillTwo }, stored as their JSON like heritage/background
 * choices) and options that name the skill in `skill` instead of `value` (Captain Dedication: Diplomacy).
 */
export function choiceOptionValue(option: { value?: unknown; skill?: unknown; label?: unknown }): string {
    const raw = option.value ?? option.skill ?? option.label;
    if (raw === undefined || raw === null) return '';
    return typeof raw === 'object' ? JSON.stringify(raw) : String(raw);
}

/** An object option with no label of its own that decides a damage type (Sprite's Spark): its label is that damage type (featChoiceLabels) */
function damageOptionLabel(value: unknown): string | undefined {
    const type = (value as { damageType?: unknown } | undefined)?.damageType;
    return typeof type === 'string' ? `PF2E.Damage.${type.charAt(0).toUpperCase()}${type.slice(1)}` : undefined;
}

/**
 * Parse granted items from feat rules
 * Looks for GrantItem rules in the feat data
 */
export function parseGrantedItems(feat: LoadedFeat): GrantedItem[] {
    const granted: GrantedItem[] = [];

    const rules = getRules(feat);
    if (!rules || !Array.isArray(rules)) {
        return granted;
    }

    for (const rule of rules) {
        if (rule.key === 'GrantItem' && rule.uuid) {
            // Skip grants of class features picked by tag (e.g. the Sorcerer Dedication bloodline):
            // they are not feats and are stored as the choice itself.
            const dyn = /\{item\|flags\.(?:pf2e|system)\.rulesSelections\.([^}]+)\}/.exec(rule.uuid);
            if (dyn) {
                const cs = rules.find((r) => r.key === 'ChoiceSet' && r.flag === dyn[1]);
                const csCfg = cs?.choices && typeof cs.choices === 'object' && !Array.isArray(cs.choices) ? cs.choices : undefined;
                const f = csCfg?.filter;
                if (cs && !csCfg?.itemType && Array.isArray(f) && f.some((x: unknown) => typeof x === 'string' && x.startsWith('item:tag:'))) {
                    continue;
                }
            }
            const type = grantedItemType(rule.uuid);

            granted.push({
                uuid: rule.uuid,
                type,
                ...(rule.predicate !== undefined ? { predicate: rule.predicate } : {}),
                ...(rule.preselectChoices ? { preselectChoices: rule.preselectChoices } : {}),
                ...(rule.allowDuplicate === false ? { allowDuplicate: false } : {}),
            });
        }
    }

    return granted;
}

/** Prompt of the free-text Lore of Additional Lore (translated through CHOICE_PROMPT_KEYS in featPlanChoices) */
/**
 * Enhancements an Automaton feat picks (Lesser / Greater Augmentation: ChoiceSet with `rollOption: enhancement`, one slug
 * per set, e.g. 'magical-resistance'). A feat may pick several (Greater: its own list + the lesser list), so the
 * single-valued roll option map cannot hold them: sheet facts read this list instead.
 */
export function getEnhancementPicks(feat: LoadedFeat, choices: unknown, available?: (slug: string) => boolean): string[] {
    if (!Array.isArray(choices) || choices.length === 0) return [];
    const rules = getRules(feat);
    if (!rules?.some(r => r.key === 'ChoiceSet' && r.rollOption === 'enhancement')) return [];
    const picks: string[] = [];
    parseFeatChoices(feat).forEach((c, i) => {
        const value = choices[i];
        if (c.rollOption !== 'enhancement' || typeof value !== 'string' || !value) return;
        // A pick must come from the list its ChoiceSet reads: Lesser Augmentation only the lesser one (1st/5th-level feats), so a 9th-level
        // enhancement (Arcane Propulsion) stored there is ignored; Greater Augmentation's greater list also has the 9th/13th-level feats
        if (c.enhancementList && !enhancementSlugsOf(c.enhancementList).has(value)) return;
        // Greater Augmentation: the lesser list counts only while its own pick is Lesser Augmentation
        if (needsLesserAugmentation(c.predicate) && !picks.includes('lesser-augmentation')) return;
        if (picks.includes(value) || (available && !available(value))) return;
        picks.push(value);
    });
    return picks;
}

/** The second ChoiceSet of Greater Augmentation, asked only while the first one picks Lesser Augmentation */
export function needsLesserAugmentation(predicate: unknown): boolean {
    return Array.isArray(predicate) && predicate.includes('enhancement:lesser-augmentation');
}

/**
 * The Enhancements each Augmentation of `feats` really gives: of a feat among them, and once only (the Augmentation of the lower
 * slot takes it; a later pick of the same one stays stored and gives nothing). `feats` is what the caller counts: the feats in
 * effect for the sheet, the planned ones too for the plan boxes.
 */
export function getCharacterEnhancementPicks(feats: CharacterFeat[]): Map<CharacterFeat, string[]> {
    const result = new Map<CharacterFeat, string[]>();
    const defs = feats.map(entry => ({ entry, feat: getFeatById(entry.featId) }));
    const augmentations = defs.filter(d => d.feat && getRules(d.feat)?.some(r => r.key === 'ChoiceSet' && r.rollOption === 'enhancement'));
    if (augmentations.length === 0) return result;
    const owned = new Set(defs.map(d => d.feat?.id));
    const taken = new Set<string>();
    for (const { entry, feat } of augmentations.sort((a, b) => (a.entry.level ?? 1) - (b.entry.level ?? 1))) {
        const picks = getEnhancementPicks(feat!, entry.choices, slug => owned.has(slug) && !taken.has(slug));
        for (const pick of picks) taken.add(pick);
        result.set(entry, picks);
    }
    return result;
}

/**
 * A sub-choice (`rollOption: enhancement:<feat>`) of an Enhancement this entry does not give (`picks`): the value stays stored (it
 * comes back with its pick) but is neither read nor asked.
 */
export function isUnpickedEnhancement(rollOption: string | undefined, picks: string[]): boolean {
    const id = /^enhancement:([^:]+)$/.exec(rollOption ?? '')?.[1];
    return !!id && !picks.includes(id);
}

/** Slugs each `flags.system.automaton.enhancements.<list>` holds (the `ActiveEffectLike` adds of the Automaton feats), memoized per loaded feat list */
const enhancementListCache = new WeakMap<object, Record<'lesser' | 'greater', Set<string>>>();
function enhancementSlugsOf(list: 'lesser' | 'greater'): Set<string> {
    const feats = getFeats();
    let lists = enhancementListCache.get(feats);
    if (!lists) {
        lists = { lesser: new Set(), greater: new Set() };
        for (const f of feats) {
            for (const r of (getRules(f) ?? []) as Array<{ key?: string; path?: string; value?: { value?: unknown } }>) {
                const m = r.key === 'ActiveEffectLike' && typeof r.path === 'string' ? /^flags\.system\.automaton\.enhancements\.(lesser|greater)$/.exec(r.path) : null;
                if (m && typeof r.value?.value === 'string') lists[m[1] as 'lesser' | 'greater'].add(r.value.value);
            }
        }
        enhancementListCache.set(feats, lists);
    }
    return lists[list];
}

export const LORE_SUBCATEGORY_PROMPT ='Lore subcategory (e.g. Warfare, Sailing)';

/** Weight of Experience trains the same Lore that its bonus Assurance names. */
export function weightOfExperienceLore(entry: CharacterFeat, feat: LoadedFeat): string | undefined {
    if (getFeatChoiceValue(entry, feat, 'skill')?.toLowerCase() !== 'lore') return;
    const name = normalizeLoreName(getFeatChoiceValue(entry, feat, 'lore') ?? '');
    return name && name !== 'Lore' ? name : undefined;
}

/**
 * Parse feat choices from feat rules
 * Looks for ChoiceSet rules in the feat data
 */
export function parseFeatChoices(feat: LoadedFeat): FeatChoice[] {
    const choices: FeatChoice[] = [];

    // Feats whose choice exists only in the description text (no ChoiceSet rule)
    if (feat.id === 'splinter-faith' || feat.rawId === 'dGFQvkDRmyvvf4IQ') {
        return SPLINTER_FLAGS.map(flag => ({
            flag, prompt: "Deity's Domain", type: 'string', optionsSource: 'splinterDomains',
            distinctFromFlags: SPLINTER_FLAGS.filter(f => f !== flag),
        }));
    }
    if (feat.id === 'additional-lore' || feat.rawId === 'BocFD2KV0qgUC76x') {
        choices.push({ flag: 'lore', prompt: LORE_SUBCATEGORY_PROMPT, type: 'text' });
        return choices;
    }
    if (feat.id === "fane's-fourberie" || feat.rawId === '80CEAB05TP5ki9iW') {
        return [{ flag: 'cardWeapon', type: 'string', prompt: 'Choose', optional: true, options: [
            { label: 'Dagger', value: 'dagger', nameKind: 'equipment' },
            { label: 'Dart', value: 'dart', nameKind: 'equipment' },
        ] }];
    }
    if (feat.id === 'weapon-proficiency') {
        const advanced = getWeapons()
            .filter(w => w.category === 'advanced')
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(w => ({ label: w.name, value: w.name, nameKind: 'equipment' as const }));
        choices.push({ flag: 'advancedWeapon', prompt: 'Advanced weapon (only if you were already trained in all martial weapons)', type: 'string', options: advanced });
        return choices;
    }
    if (feat.id === 'unconventional-weaponry' || feat.rawId === '49mBVNF4SK6iYdJm') {
        const weaponOptions = getWeapons()
            .filter(w => w.rarity !== 'common' && (w.category === 'simple' || w.category === 'martial' || w.category === 'advanced'))
            .sort((a, b) => a.name.localeCompare(b.name))
            .map(w => ({ label: `${w.name} (${w.category})`, value: w.name, nameKind: 'equipment' as const }));
        choices.push({ flag: 'weapon', prompt: 'Uncommon weapon (treated as simple, or martial if advanced)', type: 'string', options: weaponOptions });
        return choices;
    }

    // Verdant Weapon: Foundry asks «new or existing item» and then the weapon, and neither answer reaches the sheet. The sheet asks
    // once, which weapon the seed is (featPlanChoices, saved in druidVerdantWeapon: druidGaps)
    if (feat.id === 'verdant-weapon' || feat.rawId === 'qPFWEyihvbWsCcUv') return choices;

    // Check if feat has rules array (from pf2e system data)
    const featRules = getRules(feat);
    if (!featRules || !Array.isArray(featRules)) {
        return choices;
    }

    for (const rule of featRules) {
        if (rule.key === 'ChoiceSet') {
            const choice: FeatChoice = {
                flag: rule.flag || defaultChoiceFlag(feat.name),
                prompt: rule.prompt || 'Choose',
                type: inferChoiceType(rule),
                ...(rule.predicate ? { predicate: rule.predicate } : {}),
                ...(rule.distinctAcrossCopies ? { distinctOwnerFeatId: feat.id } : {}),
                ...(rule.optional ? { optional: true } : {}),
                ...(rule.featLevelOffset !== undefined ? { featLevelOffset: rule.featLevelOffset } : {}),
                ...(rule.ignoreFeatLevel ? { ignoreFeatLevel: true } : {}),
                ...(rule.distinctFromFlags?.length ? { distinctFromFlags: rule.distinctFromFlags } : {}),
                ...(rule.baselineRank ? { baselineRank: rule.baselineRank } : {}),
                ...(rule.associatedSkillFlag ? { associatedSkillFlag: rule.associatedSkillFlag } : {}),
            };

            // Handle rollOption field (sets a flag based on choice)
            if (rule.rollOption) {
                choice.rollOption = rule.rollOption;
            }

            // Handle minLevel field (for level-gated choices like spell scaling)
            if (rule.minLevel !== undefined) {
                choice.minLevel = rule.minLevel;
            }

            // Predicate skill:{choice|value}:rank:0 (Natural Skill): only untrained skills;
            // { gte: [skill:{choice|value}:rank, 1] } (Assurance): only trained skills
            const choicesCfg = rule.choices && typeof rule.choices === 'object' && !Array.isArray(rule.choices) ? rule.choices : undefined;
            const specializationOptions = !choicesCfg?.itemType && !choicesCfg?.config && Array.isArray(choicesCfg?.filter)
                ? specializationTagOptions(choicesCfg.filter) : undefined;
            if (choicesCfg?.config === 'skills' && choicesCfg.predicate) {
                const pred = JSON.stringify(choicesCfg.predicate);
                if (/"skill:\{choice\|value\}:rank:0"/.test(pred)) {
                    choice.requireUntrained = true;
                } else if (/rank/.test(pred)) {
                    choice.requireTrained = true;
                    // The pick feeds a rank rule of the same feat (Skill Mastery), unlike Assurance
                    if (featRules.some(r => r.key === 'ActiveEffectLike' && String(r.path).endsWith(`rulesSelections.${choice.flag}}.rank`))) {
                        choice.raisesRank = true;
                        // Skill Mastery and Mortal Possibility say "from" a rank even where the predicate says gte.
                        const rank = /"skill:\{choice\|value\}:rank(?::|",)([1-4])/.exec(pred);
                        if (rank) choice.baselineRank = Number(rank[1]);
                    }
                }
            }

            // Parse choices configuration
            if (rule.choices) {
                if (rule.choices === 'flags.system.exemplar.ikons') {
                    choice.imbueFeat = feat.id;
                    choice.optionsSource = 'exemplarIkons';
                    choice.type = 'string';
                } else if (choicesCfg?.filter?.includes('item:tag:exemplar-ikon')) {
                    // Additional Ikon already has a fourth class slot in featurePlanChoices.
                    if (feat.id === 'additional-ikon') continue;
                    choice.type = 'string';
                    choice.options = ikonOptions();
                } else if (rule.choices === 'flags.system.surki.evolutions') {
                    // Grand Metamorphosis: pick one of the evolutions of the surki heritage
                    choice.optionsSource = 'surkiEvolutions';
                    choice.type = 'string';
                } else if (rule.choices === 'flags.system.automaton.enhancements.lesser' || rule.choices === 'flags.system.automaton.enhancements.greater') {
                    // Lesser / Greater Augmentation: pick the Automaton ancestry feat whose Enhancement the character gains
                    choice.optionsSource = 'automatonEnhancements';
                    choice.enhancementList = rule.choices.endsWith('.lesser') ? 'lesser' : 'greater';
                    choice.type = 'string';
                } else if (rule.choices === 'system.details.deities.domains') {
                    // Domain Initiate: pick one of the deity's domains
                    choice.optionsSource = 'deityDomains';
                    choice.type = 'string';
                } else if (!Array.isArray(rule.choices) && !choicesCfg?.itemType && !choicesCfg?.config &&
                    Array.isArray(choicesCfg?.filter) && choicesCfg?.filter.includes('item:tag:sorcerer-bloodline')) {
                    // Sorcerer Dedication: pick a bloodline
                    choice.type = 'string';
                    // Same Remaster list as the class (18 bloodlines); the value is the bare slug ('angelic', 'fey', ...)
                    choice.options = (CLASS_SPECIALIZATIONS_BY_NAME['Sorcerer'] || [])
                        .flatMap(t => t.options)
                        .map(o => ({ label: o.name, value: o.id.replace(/^bloodline[_-]/, '') }));
                } else if (!Array.isArray(rule.choices) && !choicesCfg?.itemType && !choicesCfg?.config &&
                    Array.isArray(choicesCfg?.filter) && choicesCfg?.filter.includes('item:tag:bard-muse')) {
                    // Bard Dedication: pick a muse. Same list as the class; the value is the bare slug ('enigma', 'maestro', ...)
                    choice.type = 'string';
                    choice.options = (CLASS_SPECIALIZATIONS_BY_NAME['Bard'] || [])
                        .flatMap(t => t.options)
                        .map(o => ({ label: o.name, value: o.id.replace(/^muse[_-]/, '') }));
                } else if (!Array.isArray(rule.choices) && !choicesCfg?.itemType && !choicesCfg?.config &&
                    Array.isArray(choicesCfg?.filter) && choicesCfg?.filter.includes('item:tag:druid-order')) {
                    // Druid Dedication: pick an order (value = Foundry _id of the order class feature)
                    choice.type = 'string';
                    choice.options = getDruidOrderFeatures().map(o => ({ label: o.name, value: o.id }));
                } else if (!Array.isArray(rule.choices) && !choicesCfg?.itemType && !choicesCfg?.config &&
                    Array.isArray(choicesCfg?.filter) && choicesCfg?.filter.includes('item:tag:oracle-mystery')) {
                    // Oracle Dedication: pick a mystery (value = Foundry _id of the mystery class feature)
                    choice.type = 'string';
                    choice.options = getOracleMysteryFeatures().map(o => ({ label: o.name, value: o.id }));
                } else if (!Array.isArray(rule.choices) && !choicesCfg?.itemType && !choicesCfg?.config &&
                    Array.isArray(choicesCfg?.filter) && choicesCfg?.filter.includes('item:tag:witch-lesson')) {
                    // Basic / Greater / Major Lesson: pick a witch lesson up to the feat's lesson level
                    const f = JSON.stringify(choicesCfg?.filter);
                    const exact = f.match(/"item:level:(\d+)"/);
                    const lte = f.match(/"lte":\["item:level",(\d+)\]/);
                    const maxLevel = lte ? Number(lte[1]) : exact ? Number(exact[1]) : 10;
                    const minLevel = !lte && exact ? Number(exact[1]) : 0;
                    choice.type = 'string';
                    choice.options = getWitchLessons()
                        .filter(l => l.level <= maxLevel && l.level >= minLevel)
                        .map(l => ({ label: l.name, value: l.id }));
                } else if (specializationOptions) {
                    choice.type = 'string';
                    choice.options = specializationOptions;
                } else
                // Check if choices is a direct array (like Champion Dedication armor choice)
                if (Array.isArray(rule.choices)) {
                    choice.options = rule.choices.map((c) => ({
                        label: c.label ?? damageOptionLabel(c.value),
                        value: choiceOptionValue(c),
                        predicate: c.predicate,
                    }));
                    choice.type = 'string';
                } else if (choicesCfg?.config === 'skills') {
                    choice.type = 'skill';
                } else if (choicesCfg?.config === 'creatureTraits') {
                    choice.type = 'string';
                    choice.creatureTraits = true;
                    if (choice.flag === 'traitTwo') choice.distinctFromFlags = ['traitOne'];
                } else if (choicesCfg?.itemType === 'deity') {
                    choice.type = 'string';
                    choice.primaryDeity = true;
                } else if (choicesCfg?.config === 'saves') {
                    choice.type = 'string';
                    const rank = /save:\{choice\|value\}:rank:(\d)/.exec(JSON.stringify(choicesCfg.predicate));
                    if (rank) choice.saveRank = Number(rank[1]);
                    choice.options = ['Fortitude', 'Reflex', 'Will'].map(name => ({
                        value: name.toLowerCase(), label: 'PF2E.Saves' + name,
                    }));
                } else if (choicesCfg?.itemType === 'feat') {
                    choice.type = 'feat';
                    // Parse filter for feat selection
                    if (choicesCfg?.filter && Array.isArray(choicesCfg?.filter)) {
                        choice.filter = {};
                        parseFilterArray(choicesCfg?.filter, choice);
                    }
                } else if (choicesCfg?.itemType === 'spell') {
                    choice.type = 'spell';
                    if (feat.id === 'parallel-breakthrough' || feat.id === 'diverse-mystery') {
                        // The class picker owns the list, including the exclusion of the current mind or mystery.
                        choice.classSpell = feat.id;
                        choices.push(choice);
                        continue;
                    }
                    choice.filter = { itemType: 'spell' };
                    // Parse filter for spell selection
                    if (choicesCfg?.filter && Array.isArray(choicesCfg?.filter)) {
                        parseFilterArray(choicesCfg?.filter, choice);
                    }
                    // Spells listed by slug (Arcane Tattoos, Dragon Spit...): the option values are slugs, labelled with the spell name
                    if (choice.filter.slugs?.length) {
                        // A slug with no spell in the data (Dragon Spit's pre-Remaster Produce Flame, listed beside Ignition) would grant nothing
                        choice.options = choice.filter.slugs.filter(slug => getSpellBySlug(slug)).map(slug => ({ value: slug, label: `${SPELL_SLUG_LABEL_PREFIX}${slug}` }));
                    }
                } else if (choicesCfg?.itemType === 'heritage') {
                    // Elf Atavism, Late Awakener, Secondary Adaptation...: a heritage of the filtered ancestry
                    choice.type = 'string';
                    choice.options = heritageOptions(choicesCfg);
                } else if (choicesCfg?.itemType === 'ancestry') {
                    // Adopted Ancestry: any ancestry other than the character's own
                    choice.type = 'string';
                    choice.options = getAncestries()
                        .slice()
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map(a => ({ label: a.name, value: choicesCfg.slugsAsValues ? choiceSlug(a.name) : a.id, predicate: { not: `ancestry:${choiceSlug(a.name)}` }, nameKind: 'ancestry' as const }));
                } else if (choicesCfg?.config === 'weaponGroups') {
                    // Advanced Weapon Training: a weapon group (value = group slug, as read by the MartialProficiency definition)
                    choice.type = 'string';
                    choice.options = listWeaponGroups(getWeapons()).map(g => ({ label: weaponGroupLabel(g, 'en'), value: g }));
                } else if (choicesCfg?.config === 'baseWeaponTypes' || choicesCfg?.itemType === 'weapon') {
                    // Samsaran Weapon Memory (any base weapon), Surki Weapon Familiarity / Student of Archery (filtered)
                    choice.type = 'string';
                    choice.options = weaponOptions(choicesCfg);
                } else if (choicesCfg?.ownedItems && (choicesCfg.types || []).includes('weapon')) {
                    // Signature Weapon: ONE object of the inventory (value = its instanceId: designatedItems.ts), not every weapon with that name
                    choice.type = 'string';
                    choice.optionsSource = feat.id === 'signature-weapon' || feat.rawId === 'yiZwGVErxzWCJOlW' ? 'designatedWeapon' : 'ownedWeapons';
                } else if (!choicesCfg?.itemType && !choicesCfg?.config && Array.isArray(choicesCfg?.filter) &&
                    choicesCfg.filter.some(f => typeof f === 'string' && /^item:(level|trait|category|type:feat)/.test(f))) {
                    // A filter without itemType selects feats (Cultural Adaptability, Scion of Many Planes)
                    choice.type = 'feat';
                    choice.filter = {};
                    parseFilterArray(choicesCfg.filter, choice);
                }
            }

            choices.push(choice);
        }
    }

    // Same progression as Basic Captivator Spellcasting. Some sources only encode the
    // first ChoiceSet. Inherit its actual tradition and trait filters for each missing rank.
    const first = choices.find(c => c.type === 'spell' && c.flag === 'spell1' && c.filter?.level === 1);
    if (first && /6th level.*2nd-rank.*8th level.*3rd-rank/s.test(feat.description)) {
        for (const [rank, ordinal, minLevel] of [[2, '2nd', 6], [3, '3rd', 8]] as const) {
            const flag = 'spell' + rank;
            if (!choices.some(c => c.flag === flag)) choices.push({
                ...first, flag, minLevel, prompt: first.prompt.replace('1st-rank', ordinal + '-rank'),
                filter: { ...first.filter, level: rank },
            });
        }
    }

    // Aristocratic Arms: «familiarity with... the selected weapons» has no ChoiceSet rule in the data: two designated weapons (aristocraticArms.ts)
    if (feat.id === 'aristocratic-arms') {
        choices.push(
            { flag: 'arms1', prompt: 'Selected weapon (first)', type: 'string', optionsSource: 'designatedWeapon', designatedSlot: 0 },
            { flag: 'arms2', prompt: 'Selected weapon (second)', type: 'string', optionsSource: 'designatedWeapon', designatedSlot: 1 },
        );
    }

    // Wizard Dedication: "Select a school" has no ChoiceSet rule in the data
    if (feat.id === 'wizard-dedication' || feat.rawId === 'oQ6EZRFXbHWCx08C') {
        choices.push({
            flag: 'school',
            prompt: 'Arcane School',
            type: 'string',
            options: getAllArcaneSchools().map(sc => ({ label: sc.name, value: sc.id })),
        });
    }

    // Cathartic Mage / Eldritch Archer / Beast Gunner / Eldritch Researcher Dedication: "a spell list / tradition of your choice" (or
    // «a single arcane or occult cantrip») has no ChoiceSet rule (dedicationSpellcasting.ts reads the picked tradition from the choice value)
    const dedicationTraditions: Record<string, string[]> = {
        // Append after the spells: existing saves keep spell1 at index zero.
        'esoteric-spellcasting': ['occult', 'divine'],
        'greater-esoteric-spellcasting': ['occult', 'divine'],
        'cathartic-mage-dedication': ['arcane', 'divine', 'occult', 'primal'],
        'eldritch-archer-dedication': ['arcane', 'divine', 'occult', 'primal'],
        'beast-gunner-dedication': ['arcane', 'primal'],
        'eldritch-researcher-dedication': ['arcane', 'occult'],
    };
    if (dedicationTraditions[feat.id] && !choices.some(c => c.flag === 'tradition')) {
        choices.push({
            flag: 'tradition',
            prompt: 'Tradition',
            type: 'string',
            options: dedicationTraditions[feat.id].map(t => ({ label: t.charAt(0).toUpperCase() + t.slice(1), value: t })),
        });
    }

    // Append after tradition: old Greater Esoteric saves have [spell4, tradition].
    const fourth = choices.find(c => c.type === 'spell' && c.flag === 'spell4' && c.filter?.level === 4);
    if (fourth && /12th level.*5th-rank.*14th level.*6th-rank/s.test(feat.description)) {
        for (const [rank, minLevel] of [[5, 12], [6, 14]]) {
            const flag = 'spell' + rank;
            if (!choices.some(c => c.flag === flag)) choices.push({
                ...fourth, flag, minLevel, prompt: fourth.prompt.replace('4th-rank', rank + 'th-rank'),
                filter: { ...fourth.filter, level: rank },
            });
        }
    }

    // Spellshot Dedication: "trained in Arcana; if already trained, a skill of your choice" has no ChoiceSet rule, and the
    // already-trained case (Way of the Spellshot) is handled by the generic dedication skill analyzer (conditionalSkill_N card)

    // Hybrid Study Spell: "a hybrid study of your choice" has no ChoiceSet rule in the data
    if (feat.id === 'hybrid-study-spell' || feat.rawId === 'H2GlPobLyqgBYbd9') {
        choices.push({ flag: 'hybridStudy', prompt: 'Hybrid Study (conflux spell)', type: 'string', options: getHybridStudyOptions() });
    }

    // Order Magic: "choose an order you selected with Order Explorer" has no ChoiceSet rule in the data
    if (feat.id === 'order-magic' || feat.rawId === 'oHdUwzUUblg3neCT') {
        choices.push({ flag: 'orderMagic', prompt: 'Druidic Order', type: 'string', options: getDruidOrderFeatures().map(o => ({ label: o.name, value: o.id })) });
    }

    // Shadow Magic / Additional Shadow Magic (Shadowdancer): "a shadowdancer focus spell of your choice" has no ChoiceSet rule
    if (feat.name === 'Shadow Magic' || feat.name === 'Additional Shadow Magic') {
        choices.push({
            flag: 'shadowMagicSpell',
            prompt: 'Shadowdancer focus spell',
            type: 'string',
            options: [{ label: 'Dance of Darkness', value: 'Dance of Darkness' }, { label: 'Shadow Jump', value: 'Shadow Jump' }],
        });
    }

    // The prey category is fixed when taking the feat, before any initiative roll.
    if (feat.id === 'favored-prey' || feat.rawId === 'oGu9AtUAx0SpRXy8') {
        choices.push({
            flag: 'favoredPrey', prompt: 'Prey category', type: 'string',
            options: ['animals', 'beasts', 'dragons', 'fungi-plants'].map(value => ({ value, label: value })),
        });
    }

    // Favored Terrain: "Choose aquatic, arctic, ..." has no ChoiceSet rule
    if (feat.id === 'favored-terrain') {
        choices.push({
            flag: 'terrain',
            prompt: 'Favored terrain',
            type: 'string',
            options: FAVORED_TERRAINS.map(v => ({ label: v, value: v })),
        });
    }

    // Ranger warden feats: "your choice of one warden spell" from the lists in the feat text (no ChoiceSet rule)
    const wardenOptions = WARDEN_SPELL_OPTIONS[feat.name];
    if (wardenOptions) {
        choices.push({
            flag: 'wardenSpell',
            prompt: 'Warden spell',
            type: 'string',
            options: wardenOptions.map(n => ({ label: n, value: n })),
        });
    }

    // Archetype feats "you learn either X or Y focus spell": the spell is picked on the feat (no ChoiceSet rule in the data)
    const spellPicks = ARCHETYPE_SPELL_PICKS[feat.name];
    if (spellPicks && feat.traits.includes('archetype') && !choices.some(c => c.flag === ARCHETYPE_SPELL_PICK_FLAG)) {
        choices.push({
            flag: ARCHETYPE_SPELL_PICK_FLAG,
            prompt: 'Focus spell',
            type: 'string',
            options: spellPicks.map(n => ({ label: n, value: n })),
        });
    }

    // Monk Qi Spells family: "Inner Upheaval, Qi Rush, or another monk qi spell of that rank" has no ChoiceSet rule
    const qiSpellOptions: Record<string, string[]> = {
        'Qi Spells': ['Inner Upheaval', 'Qi Rush'],
        'Advanced Qi Spells': ['Qi Blast', 'Shrink the Span'],
        'Master Qi Spells': ["Medusa's Wrath", 'Touch of Death'],
        'Grandmaster Qi Spells': ['Embrace Nothingness', 'Qi Form'],
    };
    if (qiSpellOptions[feat.name]) {
        choices.push({
            flag: 'qiSpell',
            prompt: 'Monk qi spell',
            type: 'string',
            options: qiSpellOptions[feat.name].map(n => ({ label: n, value: n })),
        });
    }

    // Expanded Domain Initiate / Advanced Domain have no ChoiceSet: the domain is picked from the deity's alternate / owned domains
    if (feat.id === 'expanded-domain-initiate' || feat.rawId === 'vQ4DNfpktmaqdgdM') {
        choices.push({ flag: 'expandedDomain', prompt: "Deity's alternate domain", type: 'string', optionsSource: 'deityAlternateDomains' });
    }
    // Syncretism: second deity, then its domain (Cloistered) or favored weapon (other doctrines)
    if (feat.id === 'syncretism' || feat.rawId === 'yVC5pVZaWczYWGTa') {
        choices.push({ flag: 'syncretismDeity', prompt: 'Second deity', type: 'string', optionsSource: 'syncretismDeities' });
        choices.push({ flag: 'syncretismBenefit', prompt: "Second deity's domain (or favored weapon)", type: 'string', optionsSource: 'syncretismBenefit' });
    }
    if (feat.id === 'advanced-domain' || feat.rawId === 'uR44wELN9OlU68cL') {
        choices.push({ flag: 'advancedDomain', prompt: 'Domain (advanced domain spell)', type: 'string', optionsSource: 'ownedClericDomains' });
    }

    // Oracle Domain Acumen / Domain Fluency: "choose one of the domains associated with your mystery" has no ChoiceSet rule
    if (feat.name === 'Domain Acumen' || feat.name === 'Domain Fluency') {
        choices.push({
            flag: feat.name === 'Domain Acumen' ? 'domainAcumen' : 'domainFluency',
            prompt: "Mystery's Domain",
            type: 'string',
            optionsSource: 'oracleDomains',
        });
    }

    // Archetype feats with a domain picked on the feat itself (Blessing of the Sun Gods, Listener's Boon, Advanced Seeker of Truths, ...)
    const archetypeDomainDef = ARCHETYPE_DOMAIN_FEATS.find(d => d.feat === feat.name);
    if (archetypeDomainDef) {
        choices.push({
            flag: archetypeDomainDef.flag,
            prompt: archetypeDomainDef.kind === 'advanced' ? 'Domain (advanced domain spell)' : "Deity's Domain",
            type: 'string',
            optionsSource: 'archetypeDomains',
        });
    }
    if (feat.name === CLAIM_CARDINAL_FEAT) {
        CLAIM_CARDINAL_FLAGS.forEach(flag => choices.push({ flag, prompt: 'Domain (advanced domain spell)', type: 'string', optionsSource: 'archetypeDomains' }));
    }

    // Godling Dedication: "Choose one domain to claim" (Claim Cardinal Domains cannot claim it again)
    if (feat.name === GODLING_DEDICATION_FEAT) {
        choices.push({ flag: GODLING_DOMAIN_FLAG, prompt: "Deity's Domain", type: 'string', optionsSource: 'archetypeDomains' });
    }

    // Divine Spark and Ikons is nested in the Dedication. Only its first pick is for archetype characters.
    if (feat.id === 'exemplar-dedication') {
        choices.push({
            flag: 'firstIkon', prompt: 'PF2E.SpecificRule.Exemplar.Ikon.Prompt', type: 'string',
            options: ikonOptions(),
        });
    }

    // Summoner Dedication: "Choose an eidolon type" has no ChoiceSet rule; only the dragon also chooses its tradition
    if (feat.name === 'Summoner Dedication') {
        const pascal = (id: string) => id.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join('');
        choices.push({
            flag: 'eidolonType',
            prompt: 'Eidolon type',
            type: 'string',
            options: eidolonTemplates.map(e => ({ label: `PF2E.SpecificRule.Eidolon.${pascal(e.id)}`, value: e.id })),
        }, {
            flag: 'eidolonTradition',
            prompt: 'Eidolon tradition',
            type: 'string',
            options: ['arcane', 'divine', 'occult', 'primal'].map(v => ({ label: `PF2E.SpecificRule.Eidolon.Tradition.${pascal(v)}`, value: v })),
            showWhen: { flag: 'eidolonType', value: 'dragon' },
        });
    }

    // Devout Magic: a champion devotion spell (the deity's font restriction is applied by getChoiceOptions)
    if (feat.name === DEVOUT_MAGIC_FEAT) {
        choices.push({ flag: DEVOUT_MAGIC_FLAG, prompt: 'Focus spell', type: 'string', options: DEVOUT_MAGIC_SPELLS.map(n => ({ label: n, value: n })) });
    }

    if (feat.id === 'weight-of-experience') {
        choices.push({ flag: 'lore', prompt: LORE_SUBCATEGORY_PROMPT, type: 'text', showWhen: { flag: 'skill', value: 'Lore' } });
    }

    // Basic Dogma can grant Domain Initiate, which needs its own domain pick
    if (feat.id === 'basic-dogma' || feat.rawId === '7Pb1WL8abrPBTPrH') {
        const grantFlag = choices[0]?.flag || 'basicDogma';
        choices.push({
            flag: 'domainInitiate',
            prompt: "Deity's Domain",
            type: 'string',
            optionsSource: 'deityDomains',
            showWhen: { flag: grantFlag, value: 'domain-initiate' },
        });
    }

    // Feats registered in the innate-spell registry pick their spells (and tradition) in the Plan (getFeatPlanChoices);
    // their spell ChoiceSets must not be asked a second time by the generic choice UI
    if (hasSpellSelection(feat.rawId || feat.id)) return choices.filter(c => c.type !== 'spell');

    return choices;
}

function ikonOptions(): FeatChoiceOption[] {
    return [...new Set(loadClassFeatures().values())].filter(f => f.otherTags?.includes('exemplar-ikon'))
        .map(ikon => ({ value: ikon.id, label: ikon.name }));
}

/** Class-feature choices are stored on the dedication, not granted as full class features. */
function specializationTagOptions(filter: unknown[]): FeatChoiceOption[] | undefined {
    const classByTag: Record<string, string> = {
        'barbarian-instinct': 'Barbarian',
        'gunslinger-way': 'Gunslinger',
        'inventor-innovation': 'Inventor',
        'psychic-conscious-mind': 'Psychic',
        'swashbuckler-style': 'Swashbuckler',
        'witch-patron': 'Witch',
        'champion-cause': 'Champion',
        'kineticist-kinetic-gate': 'Kineticist',
        'thaumaturge-implement': 'Thaumaturge',
    };
    const tag = Object.keys(classByTag).find(t => filter.includes(`item:tag:${t}`));
    if (!tag) return undefined;

    // These modules also supply the dedication's class-specific controls and expect bare slugs.
    const options = tag === 'gunslinger-way' ? Object.values(GUNSLINGER_WAYS)
        : tag === 'psychic-conscious-mind' ? PSYCHIC_CONSCIOUS_MINDS
        : tag === 'swashbuckler-style' ? Object.values(SWASHBUCKLER_STYLES)
        : tag === 'thaumaturge-implement' ? THAUMATURGE_IMPLEMENTS
        : (CLASS_SPECIALIZATIONS_BY_NAME[classByTag[tag]] || [])
            // Single and dual gates share elements; threshold options are not elements.
            .filter(t => tag !== 'kineticist-kinetic-gate' || t.tag === 'kineticist-single-gate')
            .flatMap(t => t.options);
    const excludeArchetypes = filter.some(f => typeof f === 'object' && f !== null &&
        'not' in f && f.not === 'item:tag:class-archetype');
    const filterText = JSON.stringify(filter);
    return options.flatMap(o => {
        const feature = getClassFeatureById(o.id) || getClassFeatureByName(o.name);
        if (excludeArchetypes && feature?.otherTags?.includes('class-archetype')) return [];
        const sanctification = tag === 'champion-cause'
            ? feature?.otherTags?.find(t => (t === 'holy' || t === 'unholy') && filterText.includes(`"sanctification:${t}"`))
            : undefined;
        return [{
            label: o.name,
            // Hand-written instinct ids follow the same bare-slug convention as bloodlines/muses.
            // Foundry-backed innovations, causes and gates keep their ids (like orders/mysteries).
            value: tag === 'barbarian-instinct' ? o.id.replace(/^instinct[_-]/, '') : o.id,
            ...(sanctification ? { predicate: [`sanctification:${sanctification}`] } : {}),
        }];
    });
}

function heritageOptions(cfg: ChoiceSetConfig): FeatChoiceOption[] {
    const ancestries = (cfg.filter || [])
        .filter((f): f is string => typeof f === 'string' && f.startsWith('item:ancestry:'))
        .map(f => f.slice('item:ancestry:'.length));
    return getHeritages()
        .filter(h => ancestries.includes(h.ancestrySlug || ''))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(h => ({ label: h.name, value: cfg.slugsAsValues ? choiceSlug(h.name) : h.id, nameKind: 'heritage' as const }));
}

export function weaponOptions(cfg: ChoiceSetConfig): FeatChoiceOption[] {
    const filter = JSON.stringify(cfg.filter || []);
    const groups = [...filter.matchAll(/"item:group:([a-z-]+)"/g)].map(m => m[1]);
    const excludedBases = [...filter.matchAll(/"item:base:([a-z-]+)"/g)].map(m => m[1]);
    const common = filter.includes('"item:rarity:common"');
    const ranged = filter.includes('"item:ranged"');
    return getWeapons()
        .filter(w => w.category !== 'unarmed')
        .filter(w => !common || w.rarity === 'common')
        .filter(w => groups.length === 0 || groups.includes(w.group))
        .filter(w => !ranged || (w.range ?? 0) > 0)
        .filter(w => !excludedBases.includes(choiceSlug(w.name)))
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(w => ({ label: w.name, value: choiceSlug(w.name), nameKind: 'equipment' as const }));
}

/**
 * Parse filter array for choice filters
 */
interface FilterObject {
    lte?: [string, number | string];
    lt?: [string, number | string];
    or?: unknown[];
    not?: unknown;
}

function parseFilterArray(filterArray: unknown[], choice: FeatChoice) {
    for (const rawItem of filterArray) {
        const filterItem = rawItem as string | FilterObject | null;
        if (typeof filterItem === 'string') {
            // Parse filters like "item:level:1", "item:trait:general"
            const parts = filterItem.split(':');
            if (parts[0] === 'item') {
                if (parts[1] === 'level') {
                    choice.filter!.level = parseInt(parts[2]);
                } else if (parts[1] === 'trait') {
                    choice.filter!.traits = choice.filter!.traits || [];
                    choice.filter!.traits.push(parts[2]);
                    choice.filter!.allTraits = choice.filter!.allTraits || [];
                    choice.filter!.allTraits.push(parts[2]);
                } else if (parts[1] === 'category') {
                    choice.filter!.category = parts[2];
                } else if (parts[1] === 'slug') {
                    choice.filter!.slugs = choice.filter!.slugs || [];
                    choice.filter!.slugs.push(parts[2]);
                } else if (parts[1] === 'archetype') {
                    choice.filter!.archetype = parts.slice(2).join(':');
                } else if (parts[1] === 'own-impulse') {
                    choice.filter!.ownImpulses = true;
                } else if (parts[1] === 'skillprereq') {
                    // custom atom: feats whose prerequisites name one of these skills (`a|b|c`), i.e. skill feats "associated with" them
                    choice.filter!.skillPrereq = parts.slice(2).join(':').split('|').filter(Boolean);
                } else if (parts[1] === 'tradition') {
                    choice.filter!.traditions = choice.filter!.traditions || [];
                    choice.filter!.traditions.push(parts[2]);
                }
            }
        } else if (typeof filterItem === 'object' && filterItem !== null && (filterItem.lte || filterItem.lt) && !filterItem.or) {
            // { lte: ['item:level', 2] } -> highest allowed level
            const [path, value] = (filterItem.lte || filterItem.lt) as [string, number | string];
            if (path === 'item:level' && typeof value === 'number') {
                choice.filter!.maxLevel = filterItem.lte ? value : value - 1;
            } else if (path === 'item:level' && value === 'half-character-level' && filterItem.lte) {
                choice.filter!.maxLevelHalfCharacterLevel = true;
            } else if (path === 'item:level' && value === 'slot-level' && filterItem.lte) {
                choice.filter!.maxAtSlotLevel = true;
            } else if (path === 'item:level' && value === 'slot-level' && filterItem.lt) {
                choice.filter!.belowSlotLevel = true;
            }
        } else if (typeof filterItem === 'object' && filterItem !== null && typeof filterItem.not === 'string' && filterItem.not.startsWith('item:trait:')) {
            choice.filter!.excludeTraits = [...(choice.filter!.excludeTraits || []), filterItem.not.slice('item:trait:'.length)];
        } else if (typeof filterItem === 'object' && filterItem !== null && filterItem.or) {
            // Handle OR filters (like in Arcane Tattoos and Captivator Dedication)
            for (const orItem of filterItem.or) {
                if (typeof orItem === 'object' && orItem && 'not' in orItem && typeof orItem.not === 'string' && orItem.not.startsWith('item:trait:')) {
                    (choice.filter!.orNotTraits ??= []).push(orItem.not.slice('item:trait:'.length));
                }
                if (typeof orItem === 'string') {
                    const parts = orItem.split(':');
                    if (parts[0] === 'item') {
                        if (parts[1] === 'slug') {
                            choice.filter!.slugs = choice.filter!.slugs || [];
                            choice.filter!.slugs.push(parts[2]);
                        } else if (parts[1] === 'tradition') {
                            (choice.filter!.traditions ??= []).push(parts[2]);
                        } else if (parts[1] === 'trait') {
                            choice.filter!.traits = choice.filter!.traits || [];
                            choice.filter!.traits.push(parts[2]);
                            choice.filter!.orTraits = choice.filter!.orTraits || [];
                            choice.filter!.orTraits.push(parts[2]);
                        }
                    }
                }
            }
        }
    }
}

/**
 * A choice asking for cantrips (`item:trait:cantrip`) takes only those; one with a rank takes none («a 1st-rank spell» is `item:level:1`,
 * the level cantrips have in the data too). The other trait atoms of a spell choice are alternatives («illusion or mental»), so this one is
 * checked apart: a saved pick that fails it grants nothing and is asked again.
 */
export function fitsCantripChoice(choice: Pick<FeatChoice, 'filter'>, traits: readonly string[]): boolean {
    const cantrip = traits.includes('cantrip');
    return choice.filter?.allTraits?.includes('cantrip') ? cantrip : !cantrip || !choice.filter?.level;
}

/** A question the character's level has reached (`minLevel`): below it the saved answer stays in the plan and gives nothing. */
export const isChoiceOpen = (choice: Pick<FeatChoice, 'minLevel'>, level: number): boolean => (choice.minLevel ?? 0) <= level;

/**
 * Infer the type of choice based on the rule configuration
 */
function inferChoiceType(rule: ChoiceRule): FeatChoice['type'] {
    const cfg = rule.choices && typeof rule.choices === 'object' && !Array.isArray(rule.choices) ? rule.choices : undefined;
    if (cfg?.config === 'skills') {
        return 'skill';
    }
    if (cfg?.itemType === 'feat') {
        return 'feat';
    }
    if (cfg?.itemType === 'spell') {
        return 'spell';
    }
    return 'string';
}
