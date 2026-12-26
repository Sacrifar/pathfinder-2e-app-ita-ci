/**
 * Druid Wild Shape System (Untamed Form)
 *
 * Untamed Form (focus spell) lets you take any shape in a list: Pest Form at the start, Animal Form from level 3
 * (rank 2), plus the polymorph spells added by druid feats (Insect, Aerial, Dinosaur, Humanoid, Elemental, Plant,
 * Dragon and Monstrosity Form). The form is cast at untamed form's rank = ceil(level / 2), so a family is
 * available when that rank reaches the polymorph spell's rank. Pest Form lasts 10 minutes, every other shape 1 minute.
 * The battle-form statistics (AC, attacks, speeds...) are in the polymorph spell's description: the sheet tracks which
 * family is active, the duration (in rounds, 1 minute = 10), the status bonuses and the resistances of the feats; the
 * specific shape (which animal, element, dragon...) is chosen at the table.
 */

import type { Buff, Character, Resistance } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeats } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { getAutoHeightenRank } from './spellRanks';

// ============================================
// WILD SHAPE DATA TYPES
// ============================================

export type WildShapeFormType = 'pest' | 'animal' | 'humanoid' | 'insect' | 'aerial' | 'dinosaur' | 'elemental' | 'plant' | 'dragon' | 'monstrosity';

export interface WildShapeForm {
    id: string;
    name: string;
    nameIt: string;
    formType: WildShapeFormType;
    /** Name of the polymorph spell (the battle-form statistics are in its description) */
    spellName: string;
    /** Rank of the polymorph spell: untamed form must reach it */
    spellRank: number;
    /** Level from which the form can be used (untamed form rank = ceil(level / 2)) */
    minLevel: number;
    /** Duration in rounds (10 minutes = 100, 1 minute = 10) */
    durationRounds: number;
    /** Feat (slug) that adds this family to the list; undefined = always (Pest, Animal) */
    requiresFeat?: string;
    grantsFlight?: boolean;
    size?: 'tiny' | 'small' | 'medium' | 'large' | 'huge';
    /** Battle forms of this family give a specific Athletics / Acrobatics modifier (Ferocious / Soaring Shape +1 status) */
    athletics?: boolean;
    acrobatics?: boolean;
}

export interface WildShapeState {
    isActive: boolean;
    currentForm?: WildShapeForm;
    startedAt?: string; // ISO timestamp
    durationRemaining?: number; // Rounds remaining (-1 = no expiry)
    extendedDuration?: boolean; // True when the duration doesn't run out
}

const form = (
    id: string, name: string, nameIt: string, formType: WildShapeFormType, spellRank: number, durationRounds: number,
    extra: Partial<WildShapeForm> = {},
): WildShapeForm => ({ id, name, nameIt, formType, spellName: name, spellRank, minLevel: 2 * spellRank - 1, durationRounds, ...extra });

// All Wild Shape forms available through Untamed Form and feats
export const WILD_SHAPE_FORMS: Record<string, WildShapeForm> = {
    'pest-form': form('pest-form', 'Pest Form', 'Forma Minuscola', 'pest', 1, 100, { size: 'tiny', acrobatics: true }),
    'animal-form': form('animal-form', 'Animal Form', 'Forma di Animale', 'animal', 2, 10, { size: 'medium', athletics: true, acrobatics: true }),
    'humanoid-form': form('humanoid-form', 'Humanoid Form', 'Forma Umanoide', 'humanoid', 2, 100, { requiresFeat: 'anthropomorphic-shape', size: 'medium' }),
    'insect-form': form('insect-form', 'Insect Form', 'Forma Insettoide', 'insect', 3, 10, { requiresFeat: 'insect-shape', size: 'medium', athletics: true, acrobatics: true }),
    'aerial-form': form('aerial-form', 'Aerial Form', 'Forma Volante', 'aerial', 4, 10, { requiresFeat: 'soaring-shape', size: 'medium', grantsFlight: true, acrobatics: true }),
    'dinosaur-form': form('dinosaur-form', 'Dinosaur Form', 'Forma di Dinosauro', 'dinosaur', 4, 10, { requiresFeat: 'ferocious-shape', size: 'large', athletics: true }),
    'elemental-form': form('elemental-form', 'Elemental Form', 'Forma Elementale', 'elemental', 5, 10, { requiresFeat: 'elemental-shape', size: 'medium', athletics: true }),
    'plant-form': form('plant-form', 'Plant Form', 'Forma Vegetale', 'plant', 5, 10, { requiresFeat: 'plant-shape', size: 'large', athletics: true }),
    'dragon-form': form('dragon-form', 'Dragon Form', 'Forma di Drago', 'dragon', 6, 10, { requiresFeat: 'dragon-shape', size: 'large', grantsFlight: true, athletics: true }),
    'monstrosity-form': form('monstrosity-form', 'Monstrosity Form', 'Forma di Mostruosità', 'monstrosity', 8, 10, { requiresFeat: 'monstrosity-shape', size: 'huge', athletics: true }),
};

// ============================================
// WILD SHAPE STATE MANAGEMENT
// ============================================

const SOURCE = 'druid:wildshape';
const RES_PREFIX = 'druid:wildshape:';

const rawIdBySlug = new Map<string, string>();

/** The feat is on the sheet: `featId` is its slug or its Foundry `_id` (rawId), both are saved by different code paths */
const hasFeatSlug = (character: Character, slug: string) => {
    // Con effetto: la forma (Insect Shape...) si apre dal livello del talento, non prima (invariante del builder)
    const feats = getEffectiveFeats(character);
    if (feats.length === 0) return false;
    if (!rawIdBySlug.has(slug)) rawIdBySlug.set(slug, getFeats().find(x => x.id === slug)?.rawId ?? '');
    const raw = rawIdBySlug.get(slug);
    return feats.some(f => f.featId === slug || (!!raw && f.featId === raw));
};

export function getWildShapeState(character: Character): WildShapeState | undefined {
    return character.druidWildShape;
}

/** Wild Shape can be turned on: a battle form from the Form tab being on forbids a second polymorph at the same time */
export function canActivateWildShape(character: Character): boolean {
    return !character.battleForm;
}

export function isWildShaped(character: Character): boolean {
    return character.druidWildShape?.isActive ?? false;
}

export function getActiveWildShapeForm(character: Character): WildShapeForm | undefined {
    const formId = character.druidWildShape?.currentFormId;
    if (!formId) return undefined;
    return WILD_SHAPE_FORMS[formId];
}

/**
 * Untamed form's rank: half the level rounded up. With `formControl` (and the Form Control feat) the spell is cast two ranks
 * lower, minimum 1st.
 */
export function getUntamedFormRank(character: Character, formControl = false): number {
    const base = getAutoHeightenRank(character.level);
    return formControl && hasFormControl(character) ? Math.max(1, base - 2) : base;
}

function stripWildShapeEffects(character: Character): Pick<Character, 'buffs' | 'resistances'> {
    return {
        buffs: (character.buffs || []).filter(b => b.source !== SOURCE),
        resistances: (character.resistances || []).filter(r => !r.id.startsWith(RES_PREFIX)),
    };
}

/** Status bonuses and resistances from the druid feats while the shape lasts (Ferocious/Soaring Shape, Elemental/Plant/Dragon Shape) */
function wildShapeEffects(character: Character, f: WildShapeForm, dragonResistance: 'bludgeoning' | 'poison'): { buffs: Buff[]; resistances: Resistance[] } {
    const buffs: Buff[] = [];
    const resistances: Resistance[] = [];
    if (f.athletics && hasFeatSlug(character, 'ferocious-shape')) {
        buffs.push({ id: `${SOURCE}:athletics`, name: 'Ferocious Shape', bonus: 1, type: 'status', selector: 'skill-athletics', source: SOURCE,
            condition: 'form with a specific Athletics modifier' });
    }
    if (f.acrobatics && hasFeatSlug(character, 'soaring-shape')) {
        buffs.push({ id: `${SOURCE}:acrobatics`, name: 'Soaring Shape', bonus: 1, type: 'status', selector: 'skill-acrobatics', source: SOURCE,
            condition: 'form with a specific Acrobatics modifier' });
    }
    const res = (type: string, name: string, nameIt: string) => resistances.push({
        id: `${RES_PREFIX}${type}`, type, value: 5, origin: 'manual', source: { kind: 'feat', name, nameIt },
    });
    if (hasFeatSlug(character, 'elemental-shape') && f.formType !== 'elemental') res('fire', 'Elemental Shape', 'Forma Elementale');
    if (hasFeatSlug(character, 'plant-shape') && f.formType !== 'plant') res('poison', 'Plant Shape', 'Forma Vegetale');
    if (hasFeatSlug(character, 'dragon-shape')) res(dragonResistance, 'Dragon Shape', 'Forma di Drago');
    return { buffs, resistances };
}

/**
 * Activate wild shape (transform into a form). The duration is the form's own (Pest 10 minutes, others 1 minute);
 * with `formControl` (Form Control cast two ranks lower) it lasts 1 hour or the listed duration, unlimited with
 * Perfect Form Control. Returns a Partial<Character>: druidWildShape plus the buffs / resistances of the feats.
 */
export function activateWildShape(
    character: Character,
    formId: string,
    options: { dragonResistance?: 'bludgeoning' | 'poison'; formControl?: boolean } = {},
): Partial<Character> {
    const f = WILD_SHAPE_FORMS[formId];
    if (!f) return {};
    // One polymorph at a time: with a battle form from the Form tab on, Wild Shape does not turn on (the caller merges {} = unchanged)
    if (!canActivateWildShape(character)) return {};
    const base = stripWildShapeEffects(character);
    const fx = wildShapeEffects(character, f, options.dragonResistance ?? 'bludgeoning');
    const duration = calculateWildShapeDuration(character, formId, !!options.formControl);
    return {
        druidWildShape: {
            isActive: true,
            currentFormId: formId,
            startedAt: new Date().toISOString(),
            durationRemaining: duration,
            extendedDuration: duration < 0,
        },
        buffs: [...(base.buffs || []), ...fx.buffs],
        resistances: [...(base.resistances || []), ...fx.resistances],
    };
}

/** Deactivate wild shape (return to normal form): removes the feats' bonuses too */
export function deactivateWildShape(character: Character): Partial<Character> {
    return {
        druidWildShape: { isActive: false, currentFormId: undefined, durationRemaining: 0 },
        ...stripWildShapeEffects(character),
    };
}

/** Update wild shape duration (advance time, in rounds) */
export function advanceWildShapeDuration(
    character: Character,
    rounds: number
): Partial<Character> {
    if (!character.druidWildShape?.isActive) return {};
    if (character.druidWildShape.extendedDuration) return {}; // Unlimited forms don't expire

    const newDuration = Math.max(0, (character.druidWildShape.durationRemaining || 0) - rounds);
    if (newDuration === 0) return deactivateWildShape(character);

    return { druidWildShape: { ...character.druidWildShape, durationRemaining: newDuration } };
}

// ============================================
// FORM AVAILABILITY
// ============================================

/**
 * Get all wild shape forms available to a character based on level and feats. With `formControl` the spell rank is two lower,
 * so a family whose spell rank is above it is not available.
 */
export function getAvailableWildShapeForms(character: Character, formControl = false): WildShapeForm[] {
    if (!character.classId || character.classId !== getClassIdByName('Druid')) return []; // Not a Druid
    if (!hasUntamedForm(character)) return [];
    const rank = getUntamedFormRank(character, formControl);
    return Object.values(WILD_SHAPE_FORMS)
        .filter(f => f.spellRank <= rank && (!f.requiresFeat || hasFeatSlug(character, f.requiresFeat)))
        .sort((a, b) => a.spellRank - b.spellRank || a.name.localeCompare(b.name));
}

export function getWildShapeFormsByType(character: Character, formType: WildShapeFormType): WildShapeForm[] {
    return getAvailableWildShapeForms(character).filter(f => f.formType === formType);
}

export function getWildShapeFormCount(character: Character): number {
    return getAvailableWildShapeForms(character).length;
}

// ============================================
// WILD SHAPE BONUSES
// ============================================

/** Resistances of the active shape from the druid feats (the active entries are also manual resistances on the sheet) */
export function getWildShapeResistances(character: Character): Array<{type: string; value: number}> {
    if (!isWildShaped(character)) return [];
    return (character.resistances || []).filter(r => r.id.startsWith(RES_PREFIX)).map(r => ({ type: r.type, value: r.value }));
}

export function getWildShapeMovementBonuses(character: Character): {
    flySpeed?: number;
    swimSpeed?: number;
    climbSpeed?: number;
} {
    const f = getActiveWildShapeForm(character);
    if (!isWildShaped(character) || !f) return {};
    return f.grantsFlight ? { flySpeed: character.speed?.land } : {};
}

/** Battle-form AC comes from the polymorph spell (AC = base + level): not computed here */
export function getWildShapeACBonus(_character: Character): number {
    return 0;
}

// ============================================
// FEAT DETECTION FUNCTIONS
// ============================================

export const hasUntamedForm = (c: Character) => hasFeatSlug(c, 'untamed-form');
export const hasInsectShape = (c: Character) => hasFeatSlug(c, 'insect-shape');
export const hasElementalShape = (c: Character) => hasFeatSlug(c, 'elemental-shape');
export const hasDragonShape = (c: Character) => hasFeatSlug(c, 'dragon-shape');
export const hasPlantShape = (c: Character) => hasFeatSlug(c, 'plant-shape');
export const hasMonstrosityShape = (c: Character) => hasFeatSlug(c, 'monstrosity-shape');
export const hasSoaringShape = (c: Character) => hasFeatSlug(c, 'soaring-shape');
export const hasFerociousShape = (c: Character) => hasFeatSlug(c, 'ferocious-shape');
export const hasFormControl = (c: Character) => hasFeatSlug(c, 'form-control');
export const hasPerfectFormControl = (c: Character) => hasFeatSlug(c, 'perfect-form-control');
export const hasTrueShapeshifter = (c: Character) => hasFeatSlug(c, 'true-shapeshifter');

// ============================================
// DURATION CALCULATION
// ============================================

/**
 * Duration in rounds (-1 = unlimited). Pest 10 minutes, the other shapes 1 minute. Form Control (the cast is two
 * ranks lower, min 1st) allows 1 hour or the listed duration (whichever is longer); with Perfect Form Control it is
 * unlimited. The 24 hours of Insect Shape (non-flying pest shapes) are handled at the table (dismiss when done).
 */
export function calculateWildShapeDuration(character: Character, formId: string, formControl = false): number {
    const f = WILD_SHAPE_FORMS[formId];
    if (!f) return 0;
    if (!formControl || !hasFormControl(character)) return f.durationRounds;
    return hasPerfectFormControl(character) ? -1 : Math.max(f.durationRounds, 600);
}

/** Format duration (rounds) for display */
export function formatWildShapeDuration(duration: number): string {
    if (duration < 0) return 'unlimited';
    if (duration >= 600 && duration % 600 === 0) return `${duration / 600} h`;
    if (duration >= 10 && duration % 10 === 0) return `${duration / 10} min`;
    return duration === 1 ? '1 round' : `${duration} rounds`;
}
