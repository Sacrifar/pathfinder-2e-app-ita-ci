/**
 * Swashbuckler Strike modifiers the player ticks by hand (the sheet does not track targets):
 * Gymnast Exemplary Finisher (level 9): a finisher Strike against a grabbed, restrained or prone foe gets a
 * circumstance bonus to damage equal to double the number of weapon damage dice.
 * Flamboyant Cruelty: circumstance damage bonus = number of qualifying conditions on the foe (2+), ticked by hand.
 * Deadly Grace: extra deadly dice on a critical hit with an agile or finesse melee weapon (deadly d8 if it has none).
 */

import type { Character } from '../types/character';
import { hasClassFeatureOf } from './classFeatureOf';
import type { WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import type { OptionalRollModifier } from './situationalEffects';
import { getAbilityModifier, getStrikingDice, isRangedWeapon } from './pf2e-math';
import { countStrikeRuleDice } from './strikeRuleDice';
import { getSwashbucklerStyle, getPreciseStrikeFinisherDice } from './swashbucklerPanache';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { FIRST_INCREMENT_ATOM } from './rangeToggles';
import { getEffectiveToggles } from './situationalToggles';
import { revitalizingFinisherNotes } from './strikeOutcomeNotes';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { rollTwiceNote } from './rollTwice';
import { grantTimedTempHp } from './tempHpFromEffect';

function isSwashbuckler(character: Character): boolean {
    return hasClassFeatureOf(character, 'Swashbuckler');
}

// The feat entry stores the loader's slug or the Foundry `_id` (migrateFeatIds rewrites to the slug when a sheet is opened): both are read
// (`characterHasEffectiveFeatId` resolves the slug or the `_id` of both sides: featIdMatch.ts)
const hasFeat = (character: Character, slug: string) => characterHasEffectiveFeatId(character, slug);

export function getSwashbucklerStrikeModifiers(character: Character, weapon: LoadedWeapon, weaponRunes?: WeaponRunes): OptionalRollModifier[] {
    if (!isSwashbuckler(character)) return [];
    const mods: OptionalRollModifier[] = [];
    const diceCount = countStrikeRuleDice(weapon, getStrikingDice(character, weapon, weaponRunes?.strikingRune));
    const melee = !isRangedWeapon(weapon);
    if (character.level >= 9 && getSwashbucklerStyle(character)?.id === 'gymnast' && diceCount) {
        mods.push({
            id: 'swashbuckler:gymnast-exemplary-finisher', name: 'Exemplary Finisher (Gymnast)', bonus: diceCount * 2,
            bonusType: 'circumstance', selectors: ['damage'], conditions: ['finisher', 'target-grabbed-restrained-or-prone'],
            source: 'Exemplary Finisher', sourceIt: 'Finalizzatore Esemplare (Ginnasta)',
        });
    }
    if (melee && hasFeat(character, 'flamboyant-cruelty')) {
        for (const count of [2, 3, 4, 5]) {
            mods.push({
                id: `swashbuckler:flamboyant-cruelty-${count}`, name: `Flamboyant Cruelty (${count} conditions)`, bonus: count,
                bonusType: 'circumstance', selectors: ['damage'], conditions: [`target-conditions-${count}`],
                // Nel registro dei tiri non c'è la riga «solo se»: lì il numero di condizioni sta nel nome
                source: 'Flamboyant Cruelty', sourceIt: 'Crudeltà Sgargiante', nameIt: `Crudeltà Sgargiante (${count} condizioni)`,
            });
        }
    }
    if (melee && hasFeat(character, 'deadly-grace')) {
        const traits = (weapon.traits ?? []).map(t => String(t).toLowerCase());
        if (traits.includes('agile') || traits.includes('finesse')) {
            const deadly = traits.find(t => /^deadly-d(4|6|8|10|12)$/.test(t));
            // Striking runes raise the deadly dice on a critical hit: 1 die, 2 with striking, 3 with greater/major striking
            const dieCount = Math.max(1, diceCount);
            const die = deadly ? deadly.replace('deadly-', '') : 'd8';
            mods.push({
                id: 'swashbuckler:deadly-grace', name: deadly ? 'Deadly Grace (doubled deadly dice)' : 'Deadly Grace (deadly d8)',
                bonus: 0, dice: `${dieCount}${die}`,
                bonusType: 'untyped', selectors: ['damage'], conditions: [], critical: true,
                source: 'Deadly Grace', sourceIt: 'Grazia Mortale',
            });
        }
    }
    if (melee && hasFeat(character, 'dual-finisher') && !(weapon.traits ?? []).some(t => String(t).toLowerCase() === 'agile')) {
        mods.push({
            id: 'swashbuckler:dual-finisher-second', name: 'Dual Finisher (second Strike, non-agile)', bonus: -2,
            bonusType: 'untyped', selectors: ['attack'], conditions: ['finisher', 'dual-finisher-second'],
            source: 'Dual Finisher', sourceIt: 'Finalizzatore Doppio (secondo Colpo, non agile)',
        });
    }
    // Foundry's branch of the finisher rules: `item:melee` OR (Flying Blade, a thrown weapon, first range increment). The thrown Strike of the window (a ranged
    // Strike with a thrown weapon) waits for the first increment, which the window reads from the range choice (thrownStrike.ts); never beyond it, Twirling Throw included
    const finisherStrike = finisherStrikeKind(character, weapon);
    let bleedingOn = false;
    if (finisherStrike && hasFeat(character, 'bleeding-finisher')) {
        const dmgType = String(weapon.damageType ?? '').toLowerCase();
        if (/^(p|s|piercing|slashing)/.test(dmgType)) {
            bleedingOn = true;
            const dice = getPreciseStrikeFinisherDice(character);
            // Bleeding Finisher is a finisher action of its own: a Strike is one finisher or another (the failure effect of Confident Finisher joins any from level 19)
            const alternatives = [
                ...(getProgressionValue('eternal-confidence', character.level) ? [] : ['swashbuckler:confident-finisher:failure']),
                ...(hasFeat(character, 'retreating-finisher') ? ['swashbuckler:retreating-finisher'] : []),
                ...(hasFeat(character, 'revitalizing-finisher') ? ['swashbuckler:revitalizing-finisher'] : []),
                ...(hasFeat(character, 'perfect-finisher') ? ['swashbuckler:perfect-finisher'] : []),
            ];
            // The tick says which finisher the Strike is (exclusive with the others); the persistent damage is a roll of its own (the Strike's «Persistent
            // damage» buttons), taken on every hit with the finisher and so doubled on a critical hit
            mods.push({
                id: 'swashbuckler:bleeding-finisher', name: 'Bleeding Finisher', bonus: 0,
                bonusType: 'untyped', selectors: ['damage'], conditions: finisherConditions(finisherStrike),
                source: 'Bleeding Finisher', sourceIt: 'Finalizzatore Sanguinante',
                ...(alternatives.length ? { exclusiveWith: alternatives } : {}),
            });
            mods.push({
                id: 'swashbuckler:bleeding-finisher:bleed', name: 'Bleeding Finisher (bleed)', bonus: 0,
                bonusType: 'untyped', selectors: ['damage'], conditions: finisherConditions(finisherStrike),
                source: 'Bleeding Finisher', sourceIt: 'Finalizzatore Sanguinante',
                persistentRoll: { base: `${dice}d6`, multiplies: true, damageType: 'bleed', criticalOnly: false, nonCriticalOnly: false },
            });
        }
    }
    mods.push(...getFinisherFailureModifiers(character, finisherStrike, bleedingOn));
    return mods;
}

/**
 * Which Strike of a weapon a finisher can make (Player Core 2: a finisher Strike with an agile or finesse weapon; Flying Blade lets a thrown weapon make the
 * ranged Strike, within the first range increment): `melee`, `thrown` (the ranged Strike of a weapon with the thrown trait, Flying Blade taken) or null.
 * Foundry's branch of every finisher rule: `item:melee` OR (feat:flying-blade, item:thrown, target:range-increment:1).
 */
function finisherStrikeKind(character: Character, weapon: LoadedWeapon): 'melee' | 'thrown' | null {
    const traits = (weapon.traits ?? []).map(t => String(t).toLowerCase());
    if (!traits.includes('agile') && !traits.includes('finesse')) return null;
    if (!isRangedWeapon(weapon)) return 'melee';
    return hasFeat(character, 'flying-blade') && traits.some(t => t === 'thrown' || /^thrown-\d+$/.test(t)) ? 'thrown' : null;
}

/** The conditions of a finisher tick: the finisher itself, and for the thrown Strike the first range increment (the window reads it from the range choice) */
const finisherConditions = (kind: 'melee' | 'thrown', ...extra: string[]): string[] => ['finisher', ...extra, ...(kind === 'thrown' ? [FIRST_INCREMENT_ATOM] : [])];

/**
 * The failure effects of the finishers, as ticks of the roll (every finisher is an action chosen with panache, so these need it; Bleeding Finisher above does not
 * check it: reported, unchanged):
 * - Confident Finisher (a class action of the Swashbuckler from level 1): on a failure you deal HALF your Precise Strike damage (the finisher dice of the
 *   Precise Strike, Nd6) of the weapon's type: a damage tick that rolls only those dice, halved, like Certain Stratagem on a miss (`halfOnMiss`);
 * - Precise Finisher: the same on a failure but the FULL dice (`fullOnMiss`), instead of the half: one tick, never both (the Foundry note of Confident Finisher
 *   has `not feat:precise-finisher`);
 * - Retreating Finisher: on a failure you Step as a free action: a tick on the attack roll with a note for the outcome;
 * - Revitalizing Finisher: temporary Hit Points of half your level, on a failure for you, on a hit for you and your allies: a tick with two notes.
 *   The three are finisher actions of their own, so arming one switches the other two off (`exclusiveWith`).
 * The archetype that gives Confident Finisher to a non-Swashbuckler is out of scope.
 */
function getFinisherFailureModifiers(character: Character, kind: 'melee' | 'thrown' | null, bleeding = false): OptionalRollModifier[] {
    if (!kind || !getEffectiveToggles(character).has('self:effect:panache')) return [];
    const out: OptionalRollModifier[] = [];
    const dice = getPreciseStrikeFinisherDice(character);
    const precise = hasFeat(character, 'precise-finisher');
    const retreating = hasFeat(character, 'retreating-finisher');
    const revitalizing = hasFeat(character, 'revitalizing-finisher');
    // Eternal Confidence (Swashbuckler 19, Player Core 2): «When you Strike as part of a finisher ... you can give the Strike the failure effect from the
    // Confident Finisher action, including the increase from Precise Finisher»; this function only runs for a Swashbuckler
    const eternalConfidence = !!getProgressionValue('eternal-confidence', character.level);
    // Retreating and Revitalizing Finisher are finisher actions of their own (Player Core 2): a Strike is one finisher or another, never two. The failure
    // effect of Confident Finisher (the tick below) is the third alternative only below level 19: from there it can join any finisher
    const CONFIDENT = 'swashbuckler:confident-finisher:failure', RETREATING = 'swashbuckler:retreating-finisher', REVITALIZING = 'swashbuckler:revitalizing-finisher';
    // Perfect Finisher (Player Core 2, level 14) is a finisher action of its own too: «Make a Strike, rolling the attack roll twice and using the better result»
    const PERFECT = 'swashbuckler:perfect-finisher';
    const perfect = hasFeat(character, 'perfect-finisher');
    // Bleeding Finisher (damage tick above) is a finisher of its own as well, on the weapons where its tick exists
    const BLEEDING = 'swashbuckler:bleeding-finisher';
    const others = (self: string) => [
        ...(eternalConfidence || self === CONFIDENT ? [] : [CONFIDENT]),
        ...(self === CONFIDENT ? (eternalConfidence ? [] : [...(retreating ? [RETREATING] : []), ...(revitalizing ? [REVITALIZING] : []), ...(perfect ? [PERFECT] : []), ...(bleeding ? [BLEEDING] : [])])
            : [...(self !== RETREATING && retreating ? [RETREATING] : []), ...(self !== REVITALIZING && revitalizing ? [REVITALIZING] : []), ...(self !== PERFECT && perfect ? [PERFECT] : []), ...(bleeding ? [BLEEDING] : [])]),
    ];
    // `name` is what the roll label names (localized from it): with Precise Finisher the tick says so, since it rolls the full dice
    out.push({
        id: CONFIDENT, name: precise ? 'Precise Finisher' : 'Confident Finisher', bonus: 0, dice: `${dice}d6`, bonusType: 'precision', selectors: ['damage'],
        conditions: finisherConditions(kind, 'attack-failure'), source: 'Confident Finisher', sourceIt: precise ? 'Finalizzatore Preciso' : 'Finalizzatore Sicuro',
        ...(others(CONFIDENT).length ? { exclusiveWith: others(CONFIDENT) } : {}),
        ...(precise ? { fullOnMiss: true } : { halfOnMiss: true }),
        // Finisher trait (Player Core 2): «Effects added on a failure don't apply on a critical failure»
        onFailureOnly: true,
        reminderText: precise
            ? `Failure: you deal your full Precise Strike damage (${dice}d6) of the weapon's damage type (Precise Finisher)`
            : `Failure: you deal half your Precise Strike damage: roll ${dice}d6 and halve it, of the weapon's damage type`,
        reminderTextIt: precise
            ? `Fallimento: infliggi tutto il danno di Colpo Preciso (${dice}d6) del tipo di danno dell'arma (Finalizzatore Preciso)`
            : `Fallimento: infliggi metà del danno di Colpo Preciso: tira ${dice}d6 e dimezza, del tipo di danno dell'arma`,
    });
    // Perfect Finisher: the attack roll of this finisher Strike is rolled twice and the better result is used (a fortune effect: it meets the other fortune and misfortune
    // ticks of the roll, rollTwice.ts). Only on the Strikes a finisher can make (finisherStrikeKind: agile / finesse melee, Flying Blade thrown)
    if (perfect) {
        out.push({
            id: PERFECT, name: 'Perfect Finisher', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: finisherConditions(kind),
            source: 'Perfect Finisher', sourceIt: 'Finalizzatore Perfetto', ...(others(PERFECT).length ? { exclusiveWith: others(PERFECT) } : {}),
            rollTwice: 'higher', degreeNote: rollTwiceNote('higher', 'en'), degreeNoteIt: rollTwiceNote('higher', 'it'),
        });
    }
    if (retreating) {
        out.push({
            id: RETREATING, name: 'Retreating Finisher', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: finisherConditions(kind),
            source: 'Retreating Finisher', sourceIt: 'Finalizzatore in Ritirata', ...(others(RETREATING).length ? { exclusiveWith: others(RETREATING) } : {}),
            // «If your finisher action succeeds, you can still choose to apply the failure effect instead» (PC2, Finisher): a choice on a success, never on a critical failure
            outcomeNotes: [{ outcomes: ['failure'], insteadOn: ['success', 'criticalSuccess'], text: 'You Step as a free action', textIt: 'Fai un Passo come azione gratuita' }],
        });
    }
    // Revitalizing Finisher: a failure gives you temporary HP, a hit gives them to you and to your allies within 30 feet (the amount: half your level)
    if (revitalizing) {
        out.push({
            id: REVITALIZING, name: 'Revitalizing Finisher', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: finisherConditions(kind),
            source: 'Revitalizing Finisher', sourceIt: 'Finalizzatore Rivitalizzante', ...(others(REVITALIZING).length ? { exclusiveWith: others(REVITALIZING) } : {}),
            outcomeNotes: revitalizingFinisherNotes(getRevitalizingFinisherTempHp(character)),
        });
    }
    return out;
}

// Keen Flair (level 15: a natural 19 that succeeds with a master-proficiency weapon is a critical success) is the Foundry rule of the class
// feature, read like Savage Critical (situationalEffects `weaponDegree`, weaponOptionalModifiers `getWeaponDegreeStatics`): one source for
// the critical flag on the die and the outcome against the typed AC. Its old stand-alone threshold function was removed.

/** Temporary HP of Vivacious Bravado: level + Charisma modifier, until the start of your next turn. */
export function getVivaciousBravadoTempHp(character: Character): number {
    return Math.max(0, character.level + getAbilityModifier(character.abilityScores.cha));
}

/** Temporary HP of Revitalizing Finisher: half your level. */
export function getRevitalizingFinisherTempHp(character: Character): number {
    return Math.max(0, Math.floor(character.level / 2));
}

/** The temporary HP of Revitalizing Finisher last for the encounter (the duration of its Foundry effect) */
export function applyRevitalizingFinisher(character: Character): Character {
    return grantTimedTempHp(character, getRevitalizingFinisherTempHp(character), 'revitalizing-finisher', 'encounter');
}
export const hasSwashbucklerFeat = hasFeat;
