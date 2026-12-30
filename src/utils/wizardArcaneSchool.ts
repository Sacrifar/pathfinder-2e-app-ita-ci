/**
 * Wizard Arcane School Utility Functions
 * Handles arcane school mechanics, school spells, and curriculum spells
 *
 * Wizard arcane schools provide:
 * - Curriculum spells (added to spellbook)
 * - School spells (initial and advanced focus spells)
 * - School-specific abilities
 */

import type { Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import { fixKnownClassFeatureDescription } from '../data/errataSystem';
import { getClassFeatureFiles, anyOf, filesInFolder, filesNamed } from '../data/classFeatureFiles';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../data/classSpecializationDescriptionsIt';
import { convertFeetInItalianText } from './formatDistance';
import { parsePF2EAnnotations } from './pf2eAnnotationParser';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { WIZARD_EXTRA_SCHOOL_NAMES_IT, WIZARD_EXTRA_SCHOOL_DESCRIPTIONS_IT } from '../data/wizardSchoolDescriptionsIt';

// ============================================
// ARCANE SCHOOL DATA
// ============================================

export interface WizardSchool {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    /** Italian description (unofficial translation), shown instead of `description` when the UI is Italian. */
    descriptionIt?: string;
    source: string;
    curriculumSpells: SchoolCurriculum;
    schoolSpells: SchoolSpellData;
}

export interface SchoolCurriculum {
    cantrips: string[];
    rank1: string[];
    rank2: string[];
    rank3: string[];
    rank4: string[];
    rank5: string[];
    rank6: string[];
    rank7: string[];
    rank8: string[];
    rank9: string[];
}

export interface SchoolSpellData {
    initial: string; // Spell ID for initial school spell (focus spell)
    advanced: string; // Spell ID for advanced school spell (gained at level 8)
}

// Italian names: the Italian Remaster wiki where it has them (docs/report/nomi-lotto3.md), our own translation for the others
const SCHOOL_NAME_IT: Record<string, string> = {
    'School of Battle Magic': 'Scuola della Magia Bellica',
    'School of Civic Wizardry': 'Scuola della Magia Civile',
    'School of Kalistrade': 'Scuola di Kalistrade',
    'School of Mentalism': 'Scuola del Mentalismo',
    'School of Protean Form': 'Scuola della Forma Protean',
    'School of Rooted Wisdom': 'Scuola della Saggezza Radicata',
    'School of Ars Grammatica': "Scuola dell'Ars Grammatica",
    'School of Gates': 'Scuola dei Portali',
    'School of the Boundary': 'Scuola del Confine',
    'School of the Reclamation': 'Scuola della Riconquista',
    'School of Unified Magical Theory': 'Scuola della Teoria Magica Unificata',
    'School of Magical Technologies': 'Scuola delle Tecnologie Magiche',
    'Elemental School': 'Scuola Elementale',
    'Red Mantis Magic School': 'Scuola di Magia della Mantide Rossa',
};

// Schools come straight from the Foundry class-feature JSON (curriculum + school spells are in the text)
/** Partial shape of a Foundry class-feature JSON (only the fields read here) */
interface RawClassFeature {
    _id?: string;
    name?: string;
    system?: {
        description?: { value?: string };
        level?: { value?: number };
        traits?: { otherTags?: string[] };
        publication?: { title?: string };
    };
}

// Class-feature files from the game-data blob (read inside the functions: they throw before loadGameData() resolves)
const schoolModules = () => getClassFeatureFiles<RawClassFeature>('getWizardArcaneSchools', anyOf(
    filesInFolder('wizard'),
    filesNamed('elemental-school.json', 'red-mantis-magic-school.json'),
), 'wizard-schools');

/** Secondary branches of the School of Rooted Wisdom (Magaambya): each adds curriculum spells. */
const rootedBranchModules = () => getClassFeatureFiles<RawClassFeature>('getRootedWisdomBranches', filesNamed(
    'cascade-bearers.json', 'emerald-boughs.json', 'rain-scribes.json', 'tempest-sun-mages.json', 'uzunjati.json',
), 'rooted-branches');

const RANK_KEYS: Array<keyof SchoolCurriculum> = ['cantrips', 'rank1', 'rank2', 'rank3', 'rank4', 'rank5', 'rank6', 'rank7', 'rank8', 'rank9'];
const UUID_RE = /@UUID\[Compendium\.pf2e\.spells-srd\.Item\.([^\]]+)\](?:\{[^}]*\})?/g;

function spellNames(html: string): string[] {
    const out: string[] = [];
    for (const m of html.matchAll(UUID_RE)) out.push(m[1].trim());
    return out;
}

/**
 * Parse a school's Foundry description into curriculum and school spells (spell names, not yet resolved).
 * Exported for tests.
 */
export function parseSchoolDescription(html: string): {
    description: string;
    curriculum: Record<keyof SchoolCurriculum, string[]>;
    initial: string | null;
    advanced: string | null;
} {
    const ci = html.search(/<p>\s*<strong>\s*Curriculum/i);
    const intro = ci >= 0 ? html.slice(0, ci) : html;
    const rest = ci >= 0 ? html.slice(ci) : html;
    const si = rest.search(/<strong>\s*School Spells/i);
    const curPart = si >= 0 ? rest.slice(0, si) : rest;
    const schoolPart = si >= 0 ? rest.slice(si) : '';

    const curriculum = parseBranchCurriculum(curPart);

    const ai = schoolPart.search(/advanced:/i);
    const initial = spellNames(ai >= 0 ? schoolPart.slice(0, ai) : schoolPart)[0] ?? null;
    const advanced = ai >= 0 ? spellNames(schoolPart.slice(ai))[0] ?? null : null;

    // The annotation parser, not a local regex: a link without label (Unified Magical Theory) becomes the item name too
    const description = parsePF2EAnnotations(intro.replace(/<[^>]*>/g, ' '), 'en');
    return { description, curriculum, initial, advanced };
}

let schoolCache: Record<string, WizardSchool> | null = null;

function resolveSpellId(name: string): string {
    const lower = name.toLowerCase();
    const spell = getSpells().find(sp => sp.name.toLowerCase() === lower);
    return spell ? spell.id : lower.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

/** All wizard arcane schools, keyed by Foundry _id (the value stored in classSpecializationId). */
export function getWizardArcaneSchools(): Record<string, WizardSchool> {
    if (schoolCache) return schoolCache;
    const result: Record<string, WizardSchool> = {};
    for (const mod of Object.values(schoolModules())) {
        const data = mod.default;
        if (!data?._id || !data?.name) continue;
        const parsed = parseSchoolDescription(fixKnownClassFeatureDescription(data.name, data.system?.description?.value || ''));
        const curriculumSpells = resolveCurriculum(parsed.curriculum);
        const pub = data.system?.publication?.title || '';
        result[data._id] = {
            id: data._id,
            name: data.name,
            nameIt: SCHOOL_NAME_IT[data.name] || WIZARD_EXTRA_SCHOOL_NAMES_IT[data.name] || data.name,
            description: parsed.description,
            descriptionIt: convertFeetInItalianText(FOUNDRY_SPEC_DESCRIPTIONS_IT[`Wizard/${data.name}`] || WIZARD_EXTRA_SCHOOL_DESCRIPTIONS_IT[data.name]),
            source: pub || 'Player Core',
            curriculumSpells,
            schoolSpells: {
                initial: parsed.initial ? resolveSpellId(parsed.initial) : '',
                advanced: parsed.advanced ? resolveSpellId(parsed.advanced) : '',
            },
        };
    }
    schoolCache = result;
    return result;
}

// ============================================
// ROOTED WISDOM BRANCHES
// ============================================

export interface RootedWisdomBranch {
    id: string;
    name: string;
    nameIt: string;
    curriculumSpells: SchoolCurriculum;
}

const BRANCH_NAME_IT: Record<string, string> = {
    'Cascade Bearers': 'Portatori della Cascata',
    'Emerald Boughs': 'Rami di Smeraldo',
    'Rain-Scribes': 'Scrivani della Pioggia',
    'Tempest-Sun Mages': 'Maghi del Sole-Tempesta',
    'Uzunjati': 'Uzunjati',
};

/** Foundry _id of the School of Rooted Wisdom (the only school with a secondary branch). */
export const ROOTED_WISDOM_SCHOOL_ID = 'KGkWSv9rARpwWzXW';

/** Both schools and branches use labelled ranks, in paragraphs or list items, with optional links. */
export function parseBranchCurriculum(html: string): Record<keyof SchoolCurriculum, string[]> {
    const curriculum = Object.fromEntries(RANK_KEYS.map(k => [k, [] as string[]])) as Record<keyof SchoolCurriculum, string[]>;
    const rows = /<strong>\s*(cantrips?|[1-9](?:st|nd|rd|th))\s*:?\s*<\/strong>\s*:?([\s\S]*?)<\/(?:li|p)>/gi;
    for (const [, label, body] of html.matchAll(rows)) {
        const key = RANK_KEYS[parseInt(label, 10) || 0];
        const names = body.replace(UUID_RE, '$1').replace(/<[^>]+>/g, '').split(',');
        for (const name of names.map(n => n.trim())) {
            if (name && name !== '—' && !name.startsWith('@') && !curriculum[key].includes(name)) curriculum[key].push(name);
        }
    }
    return curriculum;
}

/** Unlinked names still need a real spell. Do not generate a selectable placeholder for Aquatic Arsenal. */
function resolveCurriculum(parsed: SchoolCurriculum): SchoolCurriculum {
    const spells = getSpells();
    return Object.fromEntries(RANK_KEYS.map(key => [key, parsed[key].flatMap(name => {
        const match = spells.find(s => s.name.toLowerCase() === name.toLowerCase());
        return match ? [match.id] : [];
    })])) as unknown as SchoolCurriculum;
}

let branchCache: RootedWisdomBranch[] | null = null;

export function getRootedWisdomBranches(): RootedWisdomBranch[] {
    if (branchCache) return branchCache;
    branchCache = Object.values(rootedBranchModules()).map(m => m.default).filter(d => d?._id && d?.name).map(d => {
        const parsed = parseBranchCurriculum(d.system?.description?.value || '');
        return {
            id: d._id as string,
            name: d.name as string,
            nameIt: BRANCH_NAME_IT[d.name as string] || (d.name as string),
            curriculumSpells: resolveCurriculum(parsed),
        };
    });
    return branchCache;
}

/** The chosen secondary branch, only while the character's school is Rooted Wisdom. */
export function getCharacterRootedBranch(character: Character): RootedWisdomBranch | null {
    if (getCharacterArcaneSchoolId(character) !== ROOTED_WISDOM_SCHOOL_ID || !character.wizardRootedBranch) return null;
    return getRootedWisdomBranches().find(b => b.id === character.wizardRootedBranch) || null;
}

// ============================================
// ELEMENTAL SCHOOL (Rage of Elements, Elementalist)
// ============================================

/** Foundry _id of the Elemental School. */
export const ELEMENTAL_SCHOOL_ID = '5rFzX6JK6CXLFxUP';

export const WIZARD_ELEMENTS = ['air', 'earth', 'fire', 'metal', 'water', 'wood'] as const;
export type WizardElement = typeof WIZARD_ELEMENTS[number];

export const ELEMENT_NAME_IT: Record<WizardElement, string> = {
    air: 'Aria', earth: 'Terra', fire: 'Fuoco', metal: 'Metallo', water: 'Acqua', wood: 'Legno',
};

/** Elemental focus spells (Rage of Elements, "Elemental Focus Spells"): initial and advanced school spell per element. */
export const ELEMENTAL_SCHOOL_SPELLS: Record<WizardElement, { initial: string; advanced: string }> = {
    air: { initial: 'Updraft', advanced: 'Powerful Inhalation' },
    earth: { initial: 'Crushing Ground', advanced: 'Stone Lance' },
    fire: { initial: 'Wildfire', advanced: 'Combustion' },
    metal: { initial: 'Serrate', advanced: 'Repel Metal' },
    water: { initial: 'Rising Surf', advanced: 'Pulverizing Cascade' },
    wood: { initial: 'Arms of Nature', advanced: 'Wood Walk' },
};

/** The chosen element, only while the character's school is the Elemental School. */
export function getCharacterElement(character: Character): WizardElement | null {
    if (getCharacterArcaneSchoolId(character) !== ELEMENTAL_SCHOOL_ID) return null;
    const el = character.wizardElement as WizardElement | undefined;
    return el && (WIZARD_ELEMENTS as readonly string[]).includes(el) ? el : null;
}

const RANK_KEY_BY_NUMBER: Array<keyof SchoolCurriculum> = RANK_KEYS;

/** Curriculum of an element: any non-focus, non-ritual spell carrying the element trait, grouped by rank. */
function getElementCurriculum(element: WizardElement): SchoolCurriculum {
    const out = Object.fromEntries(RANK_KEYS.map(k => [k, [] as string[]])) as unknown as SchoolCurriculum;
    for (const sp of getSpells()) {
        if (!sp.traits.includes(element) || sp.traits.includes('focus') || sp.isRitual) continue;
        const key = RANK_KEY_BY_NUMBER[sp.rank];
        if (key) out[key].push(sp.id);
    }
    return out;
}

const elementCurriculumCache: Partial<Record<WizardElement, SchoolCurriculum>> = {};
function elementCurriculum(element: WizardElement): SchoolCurriculum {
    return (elementCurriculumCache[element] ||= getElementCurriculum(element));
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get arcane school data by school ID
 */
export function getArcaneSchoolById(schoolId: string): WizardSchool | null {
    return getWizardArcaneSchools()[schoolId] || null;
}

/**
 * Get all arcane schools
 */
export function getAllArcaneSchools(): WizardSchool[] {
    return Object.values(getWizardArcaneSchools());
}

/** Class and Dedication pickers share the restrictions, while keeping legacy answers readable. */
export function wizardSchoolOptions(character?: Character, saved?: string) {
    return getAllArcaneSchools().filter(school => {
        if (school.id === saved) return true;
        if (school.id === ELEMENTAL_SCHOOL_ID) return character && characterHasEffectiveFeatId(character, 'elementalist-dedication');
        if (school.name === 'School of Thassilonian Rune Magic') return character && characterHasEffectiveFeatId(character, 'runelord-dedication');
        return true;
    });
}

/** Rebuild the school spells on a change of school, element, feat or level. */
export function getSchoolFocusIds(): Set<string> {
    const ids = getAllArcaneSchools().flatMap(s => [s.schoolSpells.initial, s.schoolSpells.advanced]);
    for (const pair of Object.values(ELEMENTAL_SCHOOL_SPELLS)) {
        ids.push(resolveSpellId(pair.initial), resolveSpellId(pair.advanced));
    }
    return new Set(ids.filter(Boolean));
}

/**
 * The character's arcane school id. The builder stores a Wizard's school in `classSpecializationId`;
 * `wizardArcaneSchool` is kept as an explicit override for imported/legacy data.
 */
export function getCharacterArcaneSchoolId(character: Character): string | undefined {
    if (character.wizardArcaneSchool && getWizardArcaneSchools()[character.wizardArcaneSchool]) return character.wizardArcaneSchool;
    const spec = Array.isArray(character.classSpecializationId) ? character.classSpecializationId[0] : character.classSpecializationId;
    if (spec && getWizardArcaneSchools()[spec]) return spec;
    return undefined;
}

/**
 * Get arcane school for a character
 */
export function getCharacterArcaneSchool(character: Character): WizardSchool | null {
    return getArcaneSchoolById(getCharacterArcaneSchoolId(character) || '');
}

/**
 * Check if character has a specific arcane school
 */
export function hasArcaneSchool(character: Character, schoolId: string): boolean {
    return getCharacterArcaneSchoolId(character) === schoolId;
}

/**
 * Get curriculum spells for a character's school at a specific rank
 */
export function getCurriculumSpellsForRank(character: Character, rank: number): string[] {
    const school = getCharacterArcaneSchool(character);
    if (!school) return [];

    const rankMap: Record<number, keyof SchoolCurriculum> = {
        0: 'cantrips',
        1: 'rank1',
        2: 'rank2',
        3: 'rank3',
        4: 'rank4',
        5: 'rank5',
        6: 'rank6',
        7: 'rank7',
        8: 'rank8',
        9: 'rank9',
    };

    const key = rankMap[rank];
    if (!key) return [];

    const branch = getCharacterRootedBranch(character);
    const element = getCharacterElement(character);
    return [...(school.curriculumSpells[key] || []), ...(branch?.curriculumSpells[key] || []), ...(element ? elementCurriculum(element)[key] : [])];
}

/**
 * Get initial school spell (focus spell) for a character
 */
export function getInitialSchoolSpell(character: Character): string | null {
    const school = getCharacterArcaneSchool(character);
    if (!school) return null;
    const element = getCharacterElement(character);
    if (element) return resolveSpellId(ELEMENTAL_SCHOOL_SPELLS[element].initial);
    return school.schoolSpells.initial;
}

/**
 * Get advanced school spell for a character (requires level 8+)
 */
export function getAdvancedSchoolSpell(character: Character): string | null {
    if (character.level < 8) return null;

    const school = getCharacterArcaneSchool(character);
    if (!school) return null;

    // Check if character has Advanced School Spell feat
    const hasAdvancedFeat = getEffectiveFeats(character).some(f =>
        f.featId === 'advanced-school-spell' || f.featId === '5hUj7glY8YnO5sBI'
    );

    if (!hasAdvancedFeat) return null;
    const element = getCharacterElement(character);
    if (element) return resolveSpellId(ELEMENTAL_SCHOOL_SPELLS[element].advanced);
    return school.schoolSpells.advanced;
}

/**
 * Get all curriculum spells for a character's school
 */
export function getAllCurriculumSpells(character: Character): string[] {
    const school = getCharacterArcaneSchool(character);
    if (!school) return [];

    const allSpells: string[] = [];
    Object.values(school.curriculumSpells).forEach(spells => {
        allSpells.push(...spells);
    });
    const branch = getCharacterRootedBranch(character);
    if (branch) Object.values(branch.curriculumSpells).forEach(spells => allSpells.push(...spells));
    const element = getCharacterElement(character);
    if (element) Object.values(elementCurriculum(element)).forEach(spells => allSpells.push(...spells));

    return allSpells;
}

/**
 * Check if a spell is in the character's school curriculum
 */
export function isSpellInCurriculum(character: Character, spellId: string): boolean {
    const curriculumSpells = getAllCurriculumSpells(character);
    return curriculumSpells.includes(spellId);
}

/**
 * Get school name in Italian or English
 */
export function getArcaneSchoolName(schoolId: string, language: 'en' | 'it' = 'en'): string {
    const school = getArcaneSchoolById(schoolId);
    if (!school) return '';
    return language === 'it' ? school.nameIt : school.name;
}

/**
 * Get school description
 */
export function getArcaneSchoolDescription(schoolId: string, language: 'en' | 'it' = 'en'): string {
    const school = getArcaneSchoolById(schoolId);
    if (language === 'it') return school?.descriptionIt || school?.description || '';
    return school?.description || '';
}
