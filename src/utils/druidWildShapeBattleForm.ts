/**
 * Druid Untamed Form -> Form tab (decision D3 of docs/analisi/forme-battaglia.md: the two states are not merged).
 *
 * `druidWildShape` keeps the family, the duration and the feat bonuses/resistances (Ferocious/Soaring/Elemental/Plant/Dragon
 * Shape); `battleForm` carries the variant, the rank and the picks that the Form tab turns into statistics and attacks. Taking
 * an Untamed Form shape from the Druid modal switches BOTH on, ending it (from the modal or from the tab) switches BOTH off.
 *
 * Rules (Untamed Form spell): the polymorph spell is cast at Untamed Form's rank (ceil(level / 2)), so a variant is taken at
 * that rank only; Pest Form lasts 10 minutes, every other shape 1 minute (Form Control: 1 hour; Perfect Form Control: no
 * expiry); using one's own attack modifier while polymorphed gives +2 status (the Form tab view applies it from
 * `source: 'untamed-form'`, battleFormView.ts).
 *
 * All state changes are immutable and the caller recalculates afterwards.
 */

import type { Character } from '../types/character';
import { getBattleFormsByFamily, type BattleFormDef } from '../data/battleForms';
import { activateBattleForm, deactivateBattleForm } from './battleFormState';
import {
    WILD_SHAPE_FORMS,
    activateWildShape,
    calculateWildShapeDuration,
    deactivateWildShape,
    getAvailableWildShapeForms,
    getUntamedFormRank,
    hasTrueShapeshifter,
    isWildShaped,
} from './druidWildShape';

export interface TakeUntamedFormOptions {
    /** Foundry `_id` of the chosen variant (Animal Form (Bear)...); default: the first of the family */
    variantId?: string;
    /** ChoiceSet picks of the variant (element, dragon...); default: the first option of each */
    choices?: Record<string, string>;
    formControl?: boolean;
    dragonResistance?: 'bludgeoning' | 'poison';
    startedAt?: string;
}

/** The Wild Shape family can be taken: no battle form from another source (a spell, a feat) is on, a previous Untamed Form shape is replaced */
export function canTakeUntamedForm(character: Character): boolean {
    return !character.battleForm || character.battleForm.source === 'untamed-form';
}

/**
 * Variants of a Wild Shape family the character can be at its Untamed Form rank (never a variant made for a higher rank),
 * published forms first. With `formControl` the rank is two lower (Form Control, minimum 1st).
 */
export function getUntamedFormVariants(character: Character, wildShapeFormId: string, formControl = false): BattleFormDef[] {
    const form = WILD_SHAPE_FORMS[wildShapeFormId];
    if (!form) return [];
    const rank = getUntamedFormRank(character, formControl);
    return getBattleFormsByFamily(form.spellName)
        .filter(def => def.rank <= rank)
        .sort((a, b) => Number(a.legacy) - Number(b.legacy));
}

/** The first option of every ChoiceSet of the variant, as the Form tab's picker preselects them */
export function defaultBattleFormChoices(def: BattleFormDef): Record<string, string> {
    return Object.fromEntries(def.choices.map(c => [c.flag, c.options[0].key]));
}

/**
 * Both off: the battle form (its temporary HP go with it) and the Wild Shape (with the feat bonuses and resistances). A state
 * that is not on is left alone, so a battle form from a spell does not touch the Druid fields and the other way round.
 */
export function endBattleFormAndWildShape(character: Character): Character {
    const withoutForm = deactivateBattleForm(character);
    return isWildShaped(withoutForm) ? { ...withoutForm, ...deactivateWildShape(withoutForm) } : withoutForm;
}

/**
 * A long rest (8 hours) outlasts every timed form: a battle form with rounds left (its temporary HP go with it) and a Wild Shape
 * with a duration. Forms with no expiry («until you shift back», unlimited Untamed Form) stay. Same object when none is timed.
 */
export function endTimedFormsOnRest(character: Character): Character {
    const out = character.battleForm?.roundsRemaining !== undefined ? deactivateBattleForm(character) : character;
    return isWildShaped(out) && (out.druidWildShape?.durationRemaining ?? 0) > 0 ? { ...out, ...deactivateWildShape(out) } : out;
}

/**
 * True Shapeshift (the activity True Shapeshifter gives, 2 actions): «Requirements You're under the effects of untamed form;
 * Effect You change into any other shape on your untamed form list.» Both states on, from Untamed Form.
 */
export function canTrueShapeshift(character: Character): boolean {
    return hasTrueShapeshifter(character) && isWildShaped(character) && character.battleForm?.source === 'untamed-form';
}

/** Was the shape on cast two ranks lower (Form Control)? The state keeps the rank */
export function untamedFormUsesFormControl(character: Character): boolean {
    return !!character.battleForm && character.battleForm.rank < getUntamedFormRank(character);
}

/**
 * The duration left after changing into a shape of this family: «If the duration of that shape is different from the one you
 * were previously in, use the shorter duration to determine your duration remaining», so the shorter of the two minus the rounds
 * already gone. `left` -1 = no expiry; `left` 0 or less = that shape has no time left, the change can't be made.
 */
export function trueShapeshiftDuration(character: Character, wildShapeFormId: string): { total: number; left: number } {
    const formControl = untamedFormUsesFormControl(character);
    const state = character.druidWildShape;
    const total = state?.durationTotal ?? calculateWildShapeDuration(character, state?.currentFormId ?? '', formControl);
    const remaining = state?.durationRemaining ?? total;
    const gone = total < 0 || remaining < 0 ? 0 : Math.max(0, total - remaining);
    const next = calculateWildShapeDuration(character, wildShapeFormId, formControl);
    const shorter = total < 0 ? next : next < 0 ? total : Math.min(total, next);
    return { total: shorter, left: shorter < 0 ? -1 : shorter - gone };
}

/**
 * Change shape with True Shapeshift. It is not a new casting: same rank (Form Control included), the time already gone counts,
 * and the temporary HP stay as they are (the new shape grants none). Same object when the change can't be made.
 */
export function trueShapeshift(character: Character, wildShapeFormId: string, options: Pick<TakeUntamedFormOptions, 'variantId' | 'choices'> = {}): Character {
    if (!canTrueShapeshift(character)) return character;
    const { total, left } = trueShapeshiftDuration(character, wildShapeFormId);
    if (total >= 0 && left <= 0) return character;
    const previous = character.battleForm!;
    // Dragon Shape: the resistance chosen at the casting stays. Plant Shape gives poison too, so read Dragon Shape's own entry
    const poison = (character.resistances ?? []).some(r => r.type === 'poison' && r.source?.name === 'Dragon Shape');
    const taken = takeUntamedForm(character, wildShapeFormId, {
        ...options,
        formControl: untamedFormUsesFormControl(character),
        dragonResistance: poison ? 'poison' : 'bludgeoning',
        startedAt: previous.startedAt,
    });
    if (taken === character || !taken.battleForm || !taken.druidWildShape) return character;
    return {
        ...taken,
        hitPoints: character.hitPoints,
        battleForm: { ...taken.battleForm, tempHpGranted: previous.tempHpGranted, roundsRemaining: left < 0 ? undefined : left, shapeshifted: true },
        druidWildShape: { ...taken.druidWildShape, durationRemaining: left, durationTotal: total, extendedDuration: left < 0 },
    };
}

/**
 * Take an Untamed Form shape: Wild Shape on (duration, feat bonuses and resistances) plus the battle form of the variant at
 * Untamed Form's rank (two lower with Form Control: the family must reach it, the variants and the battle form use it),
 * `source: 'untamed-form'`, the same duration (no expiry when it is unlimited). A shape the Druid does not
 * have, or another battle form being on, leaves the character as it is. When the catalog has no variant for the family
 * the Wild Shape alone is switched on (the previous behaviour).
 */
export function takeUntamedForm(character: Character, wildShapeFormId: string, options: TakeUntamedFormOptions = {}): Character {
    const formControl = !!options.formControl;
    if (!getAvailableWildShapeForms(character, formControl).some(f => f.id === wildShapeFormId)) return character;
    if (!canTakeUntamedForm(character)) return character;
    const clean = endBattleFormAndWildShape(character);
    const wild: Character = {
        ...clean,
        ...activateWildShape(clean, wildShapeFormId, { dragonResistance: options.dragonResistance, formControl: options.formControl }),
    };
    const variants = getUntamedFormVariants(character, wildShapeFormId, formControl);
    const def = variants.find(v => v.id === options.variantId) ?? variants[0];
    if (!def) return wild;
    const rounds = calculateWildShapeDuration(character, wildShapeFormId, formControl);
    return activateBattleForm(wild, {
        formId: def.id,
        rank: getUntamedFormRank(character, formControl),
        source: 'untamed-form',
        choices: options.choices ?? defaultBattleFormChoices(def),
        rounds: rounds < 0 ? null : rounds,
        ...(options.startedAt ? { startedAt: options.startedAt } : {}),
    });
}
