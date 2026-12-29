/**
 * Rogue helpers used by RogueModal.
 *
 * Rimossi (audit Rogue): detector di talenti inesistenti o con livelli sbagliati
 * (Slippery Mind, Follow the Leader, Misdirection, Devastating Misdirection, ...) e la regola inventata
 * di Underhanded Assault. Gli effetti reali passano dalla pipeline generica delle regole di talento
 * (activeRules) e da rogueSneakAttack.ts.
 */

import type { Character } from '../types';
import { getSneakAttackDice } from './rogueSneakAttack';
import { hasAvengerRacket } from './rogueAvenger';
import { getClassFeatIds } from './classFeatEntries';
import { getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId } from './featIdMatch';

/** The character has the feat (by slug or Foundry `_id`) among its effective feats (named `hasEffectiveFeat` so the audit scanners recognise it). */
const hasEffectiveFeat = characterHasEffectiveFeatId;

/** Minor Magic (livello 2): tradizione, 2 trucchetti, addestramento incantesimi. Prerequisito di Magical Trickster. */
export function hasMinorMagic(character: Character): boolean {
    return hasEffectiveFeat(character, 'minor-magic');
}

/** Magical Trickster (livello 4): sneak attack anche sugli incantesimi (solo testo, non calcolato). */
export function hasMagicalTrickster(character: Character): boolean {
    return getEffectiveFeats(character).some(f => f.featId === 'magical-trickster' || f.featId === 'mxO7u59ms58q7zyj');
}

/** Tutti i talenti di classe posseduti */
export function getAllRogueFeats(character: Character): string[] {
    return getClassFeatIds(character, { trait: 'rogue' });
}

export function canUseRogueSpells(character: Character): boolean {
    return hasMinorMagic(character) || hasMagicalTrickster(character);
}

/** Dadi di sneak attack: nessun talento Rogue ne aggiunge (Devastating Misdirection non esiste). */
export function getTotalSneakAttackDice(character: Character): number {
    return getSneakAttackDice(character);
}

/** Class feature del Rogue per livello (Player Core). */
export function getRogueClassFeatures(character: Character): string[] {
    const isAvenger = hasAvengerRacket(character);
    const byLevel: Array<[number, string[]]> = [
        [1, ['Sneak Attack', 'Surprise Attack', "Rogue's Racket"]],
        [3, ['Deny Advantage']],
        [5, ['Weapon Tricks']],
        [7, ['Evasive Reflexes', 'Perception Mastery', 'Weapon Specialization']],
        [9, ['Debilitating Strikes', 'Rogue Resilience']],
        [11, ['Rogue Expertise']],
        [13, ['Master Tricks', 'Light Armor Expertise', 'Greater Rogue Reflexes', 'Perception Legend']],
        [15, ['Greater Weapon Specialization', 'Double Debilitation']],
        [17, ['Agile Mind']],
        [19, ['Light Armor Mastery', 'Master Strike']],
    ];
    return byLevel
        .filter(([lvl]) => character.level >= lvl)
        .flatMap(([, names]) => names)
        // L'Avenger non ha Surprise Attack (ha Hunt Prey)
        .filter(name => !(isAvenger && name === 'Surprise Attack'));
}
