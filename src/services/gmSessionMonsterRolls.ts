import type { GMMonster } from '../data/gmMonsters';
import type { DiceRoll } from '../types/dice';
import type { RollLabelPart } from '../utils/rollLabel';
import { multipliedTotal } from '../utils/diceFormula';
import { monsterInitiativeEntry, npcField, type InitiativeEntry, type SessionRoll } from './gmSessionLogic';
import { rollTimeAfterClear } from './gmRollTime';

export interface MonsterSkillCheck { text: string; name: string; bonus: number }
/** `note`: why the bonus is not the printed one (F6 L5, conditions applied), appended to the label of the roll in the session log. */
export interface MonsterInitiativeCheck { skill: string; bonus: number; note?: RollLabelPart[] }
export interface MonsterRollMetadata {
    monsterId: string;
    monsterName: string;
    monsterDex: number;
    /** Only present when the creature is marked PNG (never `false`): the table entry created from this roll starts as a PNG. */
    monsterIsNpc?: true;
    visibility: 'gm' | 'public';
}

/** Free-form skills remain readable; only explicit base bonuses become buttons.
 * Parenthesized situational bonuses are displayed, never applied automatically.
 */
export function parseMonsterSkills(text: string): Array<{ text: string; check?: MonsterSkillCheck }> {
    const parts: string[] = [];
    let start = 0, depth = 0;
    for (let i = 0; i < text.length; i++) {
        if ('(['.includes(text[i])) depth++;
        if (')]'.includes(text[i])) depth = Math.max(0, depth - 1);
        if (depth === 0 && /[,;\n]/.test(text[i])) {
            parts.push(text.slice(start, i));
            start = i + 1;
        }
    }
    parts.push(text.slice(start));
    return parts.map(part => part.trim()).filter(Boolean).map(text => {
        const match = /^(.+?)\s+([+\-−–]\s*\d+)(\s*(?:[([][\s\S]*)?)$/.exec(text);
        if (!match) return { text };
        const bonus = Number(match[2].replace(/[−–]/g, '-').replace(/\s/g, ''));
        return { text, check: { text, name: match[1].trim(), bonus } };
    });
}

const sameSkill = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Canonical id of a group initiative skill: Perception and Stealth are always the lowercase ids; any other skill keeps the name of the stat block. */
export function normalizeGroupSkill(skill: string | undefined): string {
    if (!skill || sameSkill(skill, 'perception')) return 'perception';
    return sameSkill(skill, 'stealth') || sameSkill(skill, 'furtività') || sameSkill(skill, 'furtivita') ? 'stealth' : skill.trim();
}

/**
 * Initiative modifier of a monster type for the group throw, with the skill the GM chose (default Perception):
 * - Perception: the stat block's Perception; Stealth: the Stealth listed in the stat block or, when it is NOT listed, the Dexterity
 *   modifier (an untrained skill uses the ability modifier alone, no level: Monster Core); another skill: the one in the skills line,
 *   or Perception when this monster does not have it.
 * - No bestiary monster (quick combatant): +0 whatever the skill (Perception or Stealth).
 * The returned `skill` is the skill that was really used.
 */
export function groupInitiativeModifier(monster: (Pick<GMMonster, 'perception' | 'skills'> & Partial<Pick<GMMonster, 'dex'>>) | undefined, skill?: string): MonsterInitiativeCheck {
    const id = normalizeGroupSkill(skill);
    if (!monster) return { skill: id === 'stealth' ? 'stealth' : 'perception', bonus: 0 };
    if (id === 'perception') return { skill: 'perception', bonus: monster.perception };
    const check = parseMonsterSkills(monster.skills).find(entry => entry.check && sameSkill(normalizeGroupSkill(entry.check.name), id))?.check;
    if (check) return { skill: id, bonus: check.bonus };
    if (id === 'stealth') return { skill: 'stealth', bonus: monster.dex ?? 0 };
    return { skill: 'perception', bonus: monster.perception };
}

/** Skills the GM can pick for a group throw: Perception and Stealth always, then every skill listed in the stat blocks of the selected monsters. */
export function groupInitiativeSkillOptions(monsters: ReadonlyArray<Pick<GMMonster, 'skills'>>): string[] {
    const options = ['perception', 'stealth'];
    for (const monster of monsters) {
        for (const { check } of parseMonsterSkills(monster.skills)) {
            if (check && !options.some(option => sameSkill(option, normalizeGroupSkill(check.name)))) options.push(check.name);
        }
    }
    return options;
}

/** Preselected skill: the one every selected type already has (chosen in the stat block when it rolled alone); otherwise Perception. */
export function defaultGroupSkill(groups: ReadonlyArray<{ skill?: string }>): string {
    if (groups.length === 0 || groups.some(group => !group.skill)) return 'perception';
    const first = normalizeGroupSkill(groups[0].skill);
    return groups.every(group => sameSkill(normalizeGroupSkill(group.skill), first)) ? first : 'perception';
}

export const monsterCheckFormula = (bonus: number) => `1d20${bonus >= 0 ? '+' : ''}${bonus}`;

/**
 * Bonuses of the 1st, 2nd and 3rd attack of a turn with the multiple attack penalty (Player Core: -5 / -10, -4 / -8 with an agile attack).
 * The penalty is applied to the attack bonus shown on the stat block; it never goes below the penalty itself (no clamping needed: bonuses may be negative).
 */
export function attackBonuses(bonus: number, options: { agile: boolean }): [number, number, number] {
    const step = options.agile ? 4 : 5;
    return [bonus, bonus - step, bonus - step * 2];
}

/** The `agile` trait of a stat block attack ("agile, reach-10, finesse": comma separated, any case). */
export const isAgileAttack = (traits: string | undefined): boolean =>
    (traits ?? '').split(',').some(trait => trait.trim().toLowerCase() === 'agile');

export type TextSegment = { text: string } | { dice: string };

// "3d6", "2d8+4", "1d4-1": the modifier only counts when it is glued to the dice (no spaces), so "3d6 + 2 fire" yields just 3d6
const DICE_IN_TEXT = /\b\d+d\d+(?:[+-]\d+)?(?![\w])/gi;

/** The text cut into plain pieces and dice expressions, in order (used to render dice as buttons inside action texts). */
export function splitTextWithDice(text: string): TextSegment[] {
    const segments: TextSegment[] = [];
    let last = 0;
    for (const match of text.matchAll(DICE_IN_TEXT)) {
        const index = match.index ?? 0;
        if (index > last) segments.push({ text: text.slice(last, index) });
        segments.push({ dice: match[0].toLowerCase() });
        last = index + match[0].length;
    }
    if (last < text.length) segments.push({ text: text.slice(last) });
    return segments;
}

/** The dice expressions found in a text, in order: `findDiceInText('infligge 3d6 danni e 1d4 round')` → `['3d6', '1d4']`. */
export const findDiceInText = (text: string): string[] =>
    splitTextWithDice(text).flatMap(segment => 'dice' in segment ? [segment.dice] : []);

/** Flat check: the d20 meets or beats the DC (no natural 1 / 20 rule on a flat check). */
export const flatCheckSucceeds = (natural: number, dc: number): boolean => natural >= dc;

/** Natural value of the single d20 of a flat check roll. */
export const flatCheckNatural = (roll: Pick<DiceRoll, 'rolls' | 'total'>): number => roll.rolls.find(die => die.sides === 20)?.results[0] ?? roll.total;

/**
 * Critical hit: the damage ROLLED is doubled (Player Core, "Damage" rules: a critical hit doubles the damage), not the dice thrown twice.
 * The roll keeps the original formula and dice; only the total is doubled and the roll is flagged `doubled`, so a later correction by the 3D dice
 * doubles again the recomputed total (useDiceRoller).
 */
export function doubleRollTotal<T extends DiceRoll>(roll: T, undoubledDice = 0, factor: 2 | 3 = 2, undoubledText = ''): T {
    const extra = undoubledDice > 0 ? roll.rolls.slice(-undoubledDice).reduce((sum, die) => sum + die.total, 0) : 0;
    // `undoubledText` («+1d10») is what the breakdown «(1d8+4) ×2 + 1d10 = 31» writes after the multiplied part
    return { ...roll, total: multipliedTotal(roll.total, extra, factor), doubled: true, ...(factor === 3 ? { damageFactor: 3 as const } : {}), ...(undoubledDice > 0 ? { undoubledDice } : {}), ...(undoubledDice > 0 && undoubledText ? { undoubledText } : {}) };
}

/** The roller handed to `rollSessionMonster` so that the roll it makes is a critical one (total ×2; the last `undoubledDice` dice are added after the doubling). */
export function criticalRoller<T extends { rollDiceWithResults: (formula: string, label?: string) => DiceRoll }>(dice: T, undoubledDice = 0, factor: 2 | 3 = 2, undoubledText = ''): T {
    return { ...dice, rollDiceWithResults: (formula: string, label?: string) => doubleRollTotal(dice.rollDiceWithResults(formula, label), undoubledDice, factor, undoubledText) };
}

export interface CriticalDamage {
    /** Formula to roll (its total is doubled, except the `extra` die which comes last and is added after the doubling). */
    formula: string;
    /** The deadly / fatal die added after the doubling ("1d10"), empty when the Strike has neither trait. */
    extra: string;
    /** `dice` is the trait's die as written ("d10", "2d8" for deadly-2d8: the extra dice of a deadly Strike with more than one die). */
    trait?: { kind: 'deadly' | 'fatal'; die: number; count: number; dice: string };
}

/**
 * Critical hit damage of a Strike, from its damage formula and traits ("deadly-d10", "fatal-d12", any case; comma separated).
 * Player Core 1 (`PF 2e - Player Core 1.txt`, weapon traits, p. 282, lines ~21678-21680 and ~21697-21699):
 * - Deadly: "On a critical hit, the weapon adds a weapon damage die of the listed size. Roll this after doubling the weapon's damage."
 *   (two / three dice with greater / major striking runes: a creature's Strike has no runes, so one die).
 * - Fatal: "the weapon's damage die increases to that die size instead of the normal die size, and the weapon adds one additional damage
 *   die of the listed size" (the extra die is added after the doubling like the deadly one). Only the first dice term of the formula (the
 *   weapon's own dice) changes size; a second term (fire damage...) stays as it is.
 * Fatal wins when a Strike somehow has both.
 */
export function criticalDamage(formula: string, traits: string | undefined): CriticalDamage {
    const found = (traits ?? '').split(',').flatMap(trait => {
        // "deadly-d10", and the creatures' "deadly-2d8" / "deadly-3d10" (more than one extra die); fatal always adds one die
        const match = /^(deadly|fatal)[-\s]?(\d*)d(\d+)$/i.exec(trait.trim());
        if (!match) return [];
        const kind = match[1].toLowerCase() as 'deadly' | 'fatal';
        const count = kind === 'deadly' ? Number(match[2] || 1) : 1;
        const die = Number(match[3]);
        return [{ kind, die, count, dice: `${count > 1 ? count : ''}d${die}` }];
    });
    const trait = found.find(entry => entry.kind === 'fatal') ?? found[0];
    if (!trait || !/\d+d\d+/i.test(formula)) return { formula, extra: '' };
    const base = trait.kind === 'fatal' ? formula.replace(/(\d+)d\d+/i, (_all, count: string) => `${count}d${trait.die}`) : formula;
    const extra = `${trait.count}d${trait.die}`;
    return { formula: `${base}+${extra}`, extra, trait };
}

/** Metadata travels with the roll, including subsequent corrections by the 3D dice. */
export function prepareMonsterRoll(
    roll: DiceRoll,
    monster: GMMonster,
    name: string,
    visibility: 'gm' | 'public',
    initiative?: MonsterInitiativeCheck
): DiceRoll & MonsterRollMetadata {
    return {
        ...roll, monsterId: monster.id, monsterName: name, monsterDex: monster.dex, ...(monster.isNpc === true ? { monsterIsNpc: true as const } : {}), visibility,
        kind: initiative ? 'initiative' : 'roll',
        ...(initiative ? { initiativeSkill: initiative.skill } : {}),
    };
}

/** A roll of a creature the player owns (summon on the sheet): a player's roll, without `monsterId` (the session drops monster rolls of non-GMs),
 * labelled with the creature name. It is shared with the default visibility of the player (public). */
export function prepareOwnerRoll(roll: DiceRoll, labelParts?: DiceRoll['labelParts']): DiceRoll {
    return labelParts ? { ...roll, labelParts } : roll;
}

/** Rolls and publishes it as a player's roll (see `prepareOwnerRoll`); `addRoll` shares it once. */
export function rollOwnerCreature(
    dice: { rollDiceWithResults: (formula: string, label?: string) => DiceRoll; addRoll: (roll: DiceRoll) => void },
    formula: string,
    label: string,
    labelParts?: DiceRoll['labelParts']
): DiceRoll {
    const result = prepareOwnerRoll(dice.rollDiceWithResults(formula, label), labelParts);
    dice.addRoll(result);
    return result;
}

/** Public initiative enters the table; secret initiative only updates a previously
 * revealed roll. A clear prevents a late 3D callback from restoring old entries.
 */
export function syncMonsterInitiative(
    monsters: InitiativeEntry[],
    roll: SessionRoll,
    initiativeClearedAt?: number,
    server?: number | null
): InitiativeEntry[] {
    if (!roll.monsterId || roll.kind !== 'initiative' || rollTimeAfterClear(roll, initiativeClearedAt, server) === undefined) return monsters;
    const existing = monsters.find(entry => entry.id === roll.id);
    if (!existing && roll.visibility === 'gm') return monsters;
    // A late correction of the dice must not wipe the public conditions the GM put on the combatant (F6 L4), nor its published health band (F6 L3)
    // ... nor the PNG mark: an entry already in the table keeps the GM's current choice (it may have been switched since the roll), a new one starts as the creature is
    const { isNpc: fromRoll, ...fresh } = monsterInitiativeEntry(roll);
    const next = {
        ...fresh, ...npcField(existing ? existing.isNpc : fromRoll), order: existing?.order ?? roll.timestamp,
        ...(existing?.conditions ? { conditions: existing.conditions } : {}),
        ...(existing?.healthBand ? { healthBand: existing.healthBand } : {}),
        ...(existing?.healthHidden ? { healthHidden: true } : {}),
    };
    return existing ? monsters.map(entry => entry.id === roll.id ? next : entry) : [...monsters, next];
}
