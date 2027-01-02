/**
 * Investigator Devise a Stratagem System
 * Handles the core Devise a Stratagem mechanic
 */

import type { Character } from '@/types/character';
import type { OptionalRollModifier } from './situationalEffects';
import { getProgressionValue } from '../data/classAbilityProgressions';
import { getClassIdByName } from '../data/classMetadata';
import { attackContribution, getAbilityModifier, getWeaponAttackAbility, isRangedWeapon } from './pf2e-math';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { certainStratagemNotes } from './strikeOutcomeNotes';
import { getInvestigatorMethodology } from './investigatorMethodology';

// ============================================
 // DEVISE A STRATAGEM STATE
// ============================================

export interface DeviseStratagemState {
    isActive: boolean;           // Whether a stratagem is currently active
    attackRoll?: number;         // The attack roll result (before substitution)
    targetId?: string;           // The target creature ID
    roundUsed?: number;          // Round when the stratagem was devised
    intModApplied: boolean;      // Whether Intelligence modifier has been applied
}

// ============================================
// DEVISE A STRATAGEM HELPER FUNCTIONS
// ============================================

/**
 * Get the character's Devise a Stratagem state
 */
export function getDeviseStratagemState(character: Character): DeviseStratagemState {
    return character.investigatorDeviseStratagem || {
        isActive: false,
        intModApplied: false,
    };
}

/**
 * Get the Intelligence modifier for Devise a Stratagem
 */
export function getIntModForStratagem(character: Character): number {
    return getAbilityModifier(character.abilityScores?.int || 10);
}

/**
 * Strategic Strike: Nd6 precision damage (1d6, +1 die at 5, 9, 13, 17), from the class progression.
 * It is not the Intelligence modifier. 0 when the character is not an Investigator.
 */
export function getStrategicStrikeDice(character: Character): number {
    if (!isInvestigator(character)) return 0;
    const v = getProgressionValue<{ dice: number }>('strategic-strike', character.level || 1);
    return v?.dice ?? 0;
}

function isInvestigator(character: Character): boolean {
    const id = getClassIdByName('Investigator');
    return !!id && character.classId === id;
}

/** Weapon data needed to know whether a Strike can use Int for the Devise a Stratagem attack. */
export interface StratagemWeapon {
    name?: string;
    traits: string[];
    range: number | null;
    /** Weapon group (club) and hands needed: Takedown Expert */
    group?: string;
    hands?: number;
}

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

const hasTrait = (traits: string[] | undefined, t: string) =>
    (traits || []).some(x => { const l = String(x).toLowerCase(); return l === t || l.startsWith(t + '-'); });

/**
 * Player Core 2: Int replaces Str/Dex on the Devise a Stratagem Strike only with an agile or finesse
 * melee weapon or unarmed attack, a ranged weapon (agile or finesse if it is a thrown melee weapon), or a sap.
 */
export function canUseIntForStratagemStrike(weapon: StratagemWeapon, takedownExpert = false): boolean {
    if ((weapon.name || '').trim().toLowerCase() === 'sap') return true;
    // Takedown Expert: a club-group weapon held in one hand (club, staff) also qualifies
    if (takedownExpert && String(weapon.group || '').toLowerCase() === 'club' && (weapon.hands ?? 1) <= 1) return true;
    const agileOrFinesse = hasTrait(weapon.traits, 'agile') || hasTrait(weapon.traits, 'finesse');
    if (isRangedWeapon(weapon)) return hasTrait(weapon.traits, 'thrown') ? agileOrFinesse : true;
    return agileOrFinesse;
}

/**
 * Optional roll modifiers for a Strike made with Devise a Stratagem (attack stratagem): Int instead of the usual
 * ability on the attack roll and the Strategic Strike precision dice.
 * Known Weaknesses needs the action, not the Intelligence substitution or precision dice.
 */
export function getStratagemStrikeModifiers(character: Character, weapon: StratagemWeapon, abilityOverride?: string,
    potency?: number, exclusiveGroup = 'strategic-strike'): OptionalRollModifier[] {
    const dice = getStrategicStrikeDice(character);
    const out: OptionalRollModifier[] = [];
    if (!dice && !hasEffectiveFeat(character, "investigator's-stratagem")) return out;
    const ranged = isRangedWeapon(weapon);
    if (hasKnownWeaknesses(character)) {
        out.push({
            id: 'investigator:known-weaknesses', name: 'Known Weaknesses', bonus: 1, bonusType: 'circumstance',
            selectors: ranged ? ['attack', 'ranged-attack'] : ['attack'], conditions: ['investigator-known-weaknesses-critical'],
            source: 'Known Weaknesses', sourceIt: 'Debolezze Note', untilTurnStart: true,
        });
    }
    const takedownExpert = hasEffectiveFeat(character, 'takedown-expert');
    if (dice <= 0 || !canUseIntForStratagemStrike(weapon, takedownExpert)) return out;
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const ability = getWeaponAttackAbility(character, weapon, abilityOverride, penalties, potency);
    const current = attackContribution(character, weapon, ability, penalties, potency);
    const intelligence = attackContribution(character, weapon, 'int', penalties, potency);
    // A missed attack reserves these options only until its damage or the next Strike.
    const precision = { singleStrike: 'this-weapon' as const, sharedAcross: ['attack', 'damage'], exclusiveGroup, untilTurnStart: true };
    // PC2 103, 107: Int is a choice even at a loss. Only the tick switches the stacking
    // sources and carries the miss note. The ordinary attack keeps its original ability.
    const bonus = intelligence.total - current.total;
    const certain = hasEffectiveFeat(character, 'certain-stratagem');
    const deviseNotes = certain ? { outcomeNotes: certainStratagemNotes(`${dice}d6`) } : {};
    if (ability !== 'int' || certain) out.push({
        id: 'investigator:devise-a-stratagem:attack', name: 'Devise a Stratagem (Int)', bonus, bonusType: 'untyped',
        replacementAttackBonuses: intelligence.existing, untilTurnStart: true,
        selectors: ranged ? ['attack', 'ranged-attack'] : ['attack'], conditions: ['devise-a-stratagem'], source: 'Devise a Stratagem (Int)', ...deviseNotes,
    });
    out.push({
        id: 'investigator:strategic-strike:damage', name: 'Strategic Strike', bonus: 0, dice: `${dice}d6`, bonusType: 'precision',
        selectors: ['damage'], conditions: ['devise-a-stratagem'], source: 'Strategic Strike', sourceIt: 'Colpo Strategico', ...precision,
    });
    if (hasEffectiveFeat(character, 'palatine-strike')) {
        out.push({
            id: 'investigator:palatine-strike:damage', name: 'Palatine Strike', bonus: 0, dice: `${dice + 2}d6`, bonusType: 'precision',
            selectors: ['damage'], conditions: ['investigator-palatine-strike-knowledge'], source: 'Palatine Strike', sourceIt: 'Colpo Palatino', ...precision,
        });
    }
    // Strategic Repose: the Strategic Strike precision damage may be vitality instead (reminder, the damage type is not rolled per die)
    if (hasEffectiveFeat(character, 'strategic-repose')) {
        out.push({
            id: 'investigator:strategic-repose', name: 'Strategic Repose', bonus: 0, bonusType: 'untyped',
            selectors: ['damage'], conditions: ['devise-a-stratagem'], source: 'Strategic Repose', sourceIt: 'Riposo Strategico',
            degreeNote: 'Strategic Strike precision damage becomes vitality', degreeNoteIt: 'Il danno di precisione del Colpo Strategico diventa vitalità',
        });
    }
    // Certain Stratagem: on a miss only half the Strategic Strike dice are dealt (the roll is these dice alone, halved). Armed for the Damage AFTER the miss
    // (the note on the outcome comes from the attack tick above); the Damage button ignores it when the attack is known to have hit
    if (certain) {
        out.push({
            id: 'investigator:certain-stratagem:damage', name: 'Certain Stratagem', bonus: 0, dice: `${dice}d6`, bonusType: 'untyped',
            selectors: ['damage'], conditions: ['devise-a-stratagem', 'miss'], source: 'Certain Stratagem', sourceIt: 'Stratagemma Certo',
            halfOnMiss: true, requiresAttackNote: true, untilTurnStart: true,
        });
    }
    // Ongoing Strategy: a Strike without a stratagem still deals flat precision damage equal to the number of
    // Strategic Strike dice (same qualifying weapons). Alternative to the stratagem dice: tick one or the other.
    if (hasEffectiveFeat(character, 'ongoing-strategy')) {
        out.push({
            id: 'investigator:ongoing-strategy:damage', name: 'Ongoing Strategy', bonus: dice, bonusType: 'precision',
            selectors: ['damage'], conditions: ['no-stratagem'], source: 'Ongoing Strategy', sourceIt: 'Strategia Continua', ...precision,
        });
    }
    return out;
}

/**
 * Check if character has an active Devise a Stratagem
 */
export function hasActiveStratagem(character: Character): boolean {
    const state = getDeviseStratagemState(character);
    return state.isActive;
}

/**
 * Check if character can use Strategic Strike this round
 * (Only once per round, on first attack)
 */
export function canUseStrategicStrike(_character: Character): boolean {
    // Strategic Strike applies to first attack each round
    // This would need to be tracked per round
    return true; // Simplified - would need round tracking
}

/**
 * Devise a Stratagem - activate the stratagem state
 */
export function deviseStratagem(
    character: Character,
    targetId?: string,
    attackRoll?: number,
): Character {
    if (attackRoll !== undefined && (!Number.isInteger(attackRoll) || attackRoll < 1 || attackRoll > 20)) return character;
    return {
        ...character,
        investigatorDeviseStratagem: {
            isActive: true,
            targetId,
            attackRoll,
            roundUsed: new Date().getTime(), // Simplified round tracking
            intModApplied: false,
        },
    };
}

/**
 * Consume Devise a Stratagem (after making the attack)
 */
export function consumeStratagem(character: Character): Character {
    return {
        ...character,
        investigatorDeviseStratagem: {
            isActive: false,
            intModApplied: false,
        },
    };
}

/**
 * Get the Pursue a Lead bonus
 * Base: +1, increases to +2 at level 9 with Investigator Expertise
 */
export function getPursueALeadBonus(character: Character): number {
    const level = character.level || 1;
    // Investigator Expertise is a 9th-level CLASS FEATURE, not a feat (Player Core 2: "Your circumstance bonus from Pursue a Lead increases to +2"):
    // the level is the whole rule, there is no feat to look for.
    return level >= 9 ? 2 : 1;
}

/**
 * Check if character has the Known Weaknesses feat
 */
export function hasKnownWeaknesses(character: Character): boolean {
    return hasEffectiveFeat(character, 'known-weaknesses');
}

/**
 * Check if character has the Shared Stratagem feat
 */
export function hasSharedStratagem(character: Character): boolean {
    return hasEffectiveFeat(character, 'shared-stratagem');
}

/**
 * Check if character has the Strategic Assessment feat
 */
export function hasStrategicAssessment(character: Character): boolean {
    return hasEffectiveFeat(character, 'strategic-assessment');
}

/**
 * Check if character has the Certain Stratagem feat
 */
export function hasCertainStratagem(character: Character): boolean {
    return hasEffectiveFeat(character, 'certain-stratagem');
}

/**
 * Check if character has the Exploit Blunder feat
 */
export function hasExploitBlunder(character: Character): boolean {
    return hasEffectiveFeat(character, 'exploit-blunder');
}

/**
 * Get the number of alchemical items that can be created with Alchemical Sciences Methodology
 */
export function getAlchemicalSciencesItems(character: Character): number {
    const intMod = getIntModForStratagem(character);
    return Math.max(0, intMod);
}

/**
 * Check if character has the Alchemical Sciences Methodology
 */
export function hasAlchemicalSciencesMethodology(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'alchemical-sciences';
}

/**
 * Check if character has the Empiricism Methodology
 */
export function hasEmpiricismMethodology(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'empiricism';
}

/**
 * Check if character has the Forensic Medicine Methodology
 */
export function hasForensicMedicineMethodology(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'forensic-medicine';
}

/**
 * Check if character has the Interrogation Methodology
 */
export function hasInterrogationMethodology(character: Character): boolean {
    return getInvestigatorMethodology(character)?.id === 'interrogation';
}

/**
 * Get investigation bonus from Pursue a Lead
 */
export function getInvestigationBonus(character: Character): number {
    return getPursueALeadBonus(character);
}

/**
 * Check if Detective's Readiness applies to a saving throw
 */
export function detectivesReadinessApplies(character: Character): boolean {
    return hasEffectiveFeat(character, 'detective\'s-readiness');
}
