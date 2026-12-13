/**
 * Magus Simple Feats Utility Functions
 * Feat detection and helper functions for all 51 Magus class feats
 */

import { Character } from '@/types/character';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';

// ============================================
// LEVEL 1 FEATS
// ============================================

/**
 * Check for Arcane Fists feat
 * Unarmed combat training, increases fist damage to 1d6
 */
export function hasArcaneFists(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'arcane-fists' || feat.featId === 'L5nSP8CkHWSLp2vV'
    ) || false;
}

/**
 * Check for Raise a Tome feat
 * Use book as shield with +2 AC bonus
 */
export function hasRaiseATome(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'raise-a-tome' || feat.featId === 'JoxEspM0kbCop7og'
    ) || false;
}

// ============================================
// LEVEL 2 FEATS
// ============================================

/**
 * Check for Convergent Tides feat
 * Ignore difficult terrain caused by water in Arcane Cascade
 */
export function hasConvergentTides(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'convergent-tides' || feat.featId === 'P3eKgdsIVYhsFbYs'
    ) || false;
}

/**
 * Check for Expansive Spellstrike feat
 * Spellstrike creates area effect with burst/cone/line spells
 */
export function hasExpansiveSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'expansive-spellstrike' || feat.featId === '84n92oBsRVCxjifM'
    ) || false;
}

/**
 * Check for Force Fang feat
 * Learn Force Fang conflux spell
 */
export function hasForceFang(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'force-fang' || feat.featId === 'mzpLIuRQ81DCYdKU'
    ) || false;
}

/**
 * Check for Spell Parry feat
 * +1 circumstance bonus to AC and saves against spells
 */
export function hasSpellParry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'spell-parry' || feat.featId === 'X9AkydrMdFwg7qIn'
    ) || false;
}

/**
 * Check for Spirit Sheath feat
 * Extradimensional weapon sheath for quick drawing during Spellstrike
 */
export function hasSpiritSheath(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'spirit-sheath' || feat.featId === '2AeGnjk4EAqFDvK8'
    ) || false;
}

// ============================================
// LEVEL 4 FEATS
// ============================================

/**
 * Check for Devastating Spellstrike feat
 * Spellstrike deals splash damage to adjacent foes
 */
export function hasDevastatingSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'devastating-spellstrike' || feat.featId === 'amPQHO9O86G6AC4P'
    ) || false;
}

/**
 * Check for Distant Waterbird's Poise feat
 * After successful Spellstrike, Leap without triggering reactions, walk on water
 */
export function hasDistantWaterbirdsPoise(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'distant-waterbird\'s-poise' || feat.featId === '3HaftIWhhxIGWzE7'
    ) || false;
}

/**
 * Check for Distracting Spellstrike feat
 * Spellstrike with Feint, arcane/illusion/visual traits
 */
export function hasDistractingSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'distracting-spellstrike' || feat.featId === 'tIeVe9jOmxW7NgCK'
    ) || false;
}

/**
 * Check for Emergency Targe feat
 * Reaction: Raise shield or cast shield when hit
 */
export function hasEmergencyTarge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'emergency-targe' || feat.featId === 'uY03kVQBA81gbTj9'
    ) || false;
}

/**
 * Check for Heaven-Earth Encompassing Sleeves feat
 * Turn clothing into Sleeves of Storage
 */
export function hasHeavenEarthEncompassingSleeves(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'heaven-earth-encompassing-sleeves' || feat.featId === 'ndjGUomHdBdyEhwZ'
    ) || false;
}

/**
 * Check for Shattering Spellstrike feat
 * Break improvised weapon for extra force damage
 */
export function hasShatteringSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'shattering-spellstrike' || feat.featId === '0PiyHEuxpB5zPctX'
    ) || false;
}

/**
 * Check for Starlit Eyes feat
 * Lower DC to target concealed/hidden creatures with ranged attacks
 */
export function hasStarlitEyes(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'starlit-eyes' || feat.featId === 'bLj5ufeOdVWDx8Aw'
    ) || false;
}

/**
 * Check for Steady Spellcasting (Magus) feat
 * Flat DC 15 check to avoid being disrupted
 */
export function hasSteadySpellcastingMagus(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'steady-spellcasting-magus' || feat.featId === 'FoJd0oiEQ9mF5KS9'
    ) || false;
}

/**
 * Check for Striker's Scroll feat
 * Attach scroll to weapon for Spellstrike
 */
export function hasStrikersScroll(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'striker\'s-scroll' || feat.featId === 'Gz9NQBjSDRQP8YTY'
    ) || false;
}

/**
 * Check for Student of the Staff feat
 * Staff critical specialization and deadly d6 in Arcane Cascade
 */
export function hasStudentOfTheStaff(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'student-of-the-staff' || feat.featId === '3R9l2t1ycN8iwmdU'
    ) || false;
}

// ============================================
// LEVEL 6 FEATS
// ============================================

/**
 * Check for Conjurer's Countermeasure feat (Impossible Magic; was "Cascade Countermeasure").
 * Learn Conjurer's Countermeasure conflux spell. Same Foundry _id before/after the remaster.
 */
export function hasConjurersCountermeasure(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'conjurer\'s-countermeasure' ||
        feat.featId === 'cascade-countermeasure' || // legacy slug (characters saved before the update)
        feat.featId === 'hJlLmjW0NNeV1Ous'
    ) || false;
}

/** @deprecated renamed in Impossible Magic; use hasConjurersCountermeasure */
export const hasCascadeCountermeasure = hasConjurersCountermeasure;

/**
 * Check for Knowledge is Power feat
 * +1 circumstance bonus after successful Recall Knowledge
 */
export function hasKnowledgeIsPower(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'knowledge-is-power' || feat.featId === 'ZOr1FUlpJj1q6q3H'
    ) || false;
}

/**
 * Check for Shielded Tome feat
 * Fuse shield into book, can switch between forms
 */
export function hasShieldedTome(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'shielded-tome' || feat.featId === 'gv7PJVrnODu3qYB0'
    ) || false;
}

/**
 * Check for Surface Tension feat
 * Suppress broken condition on weapon, add bludgeoning damage
 */
export function hasSurfaceTension(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'surface-tension' || feat.featId === 'flTkVUibGyxkJWHV'
    ) || false;
}

// ============================================
// LEVEL 8 FEATS
// ============================================

/**
 * Check for Capture Magic feat
 * Enter Arcane Cascade or gain +2 damage on successful spell save
 */
export function hasCaptureMagic(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'capture-magic' || feat.featId === 'nlXyh7828TgZIewv'
    ) || false;
}

/**
 * Check for Crosscurrent Counter feat
 * When Grabbed/Restrained, counter-grapple to pull enemy adjacent
 */
export function hasCrosscurrentCounter(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'crosscurrent-counter' || feat.featId === 'sI4f0xdCVulyK9sn'
    ) || false;
}

/**
 * Check for Fused Staff feat
 * Merge staff with weapon, share fundamental runes
 */
export function hasFusedStaff(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'fused-staff' || feat.featId === 'enxzAkPICXT4sSFU'
    ) || false;
}

/**
 * Check for Runic Impression feat
 * Learn Runic Impression conflux spell
 */
export function hasRunicImpression(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'runic-impression' || feat.featId === 'ZlL18xGsa76isqkX'
    ) || false;
}

/**
 * Check for Spell Swipe feat
 * Strike two adjacent creatures, affect all with spell
 */
export function hasSpellSwipe(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'spell-swipe' || feat.featId === 'Fs88vjez9px2mmrC'
    ) || false;
}

/**
 * Check for Standby Spell feat
 * Prepare one spell to cast without preparation
 */
export function hasStandbySpell(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'standby-spell' || feat.featId === 'Zn2uUL5i3MAZ0Zwc'
    ) || false;
}

/**
 * Check for Whirlpool's Pull feat
 * Conjure water tendril to grab improvised weapon and cast cantrip/conflux
 */
export function hasWhirlpoolsPull(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'whirlpool\'s-pull' || feat.featId === '0eOrhBrIPbRvPhNd'
    ) || false;
}

// ============================================
// LEVEL 10 FEATS
// ============================================

/**
 * Check for Cascading Ray feat
 * Create energy ray after successful energy-damage Spellstrike
 */
export function hasCascadingRay(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'cascading-ray' || feat.featId === 'oiauCibmdgJ91kNI'
    ) || false;
}

/**
 * Check for Dazzling Block feat
 * Shield block creates cone of brilliant light
 */
export function hasDazzlingBlock(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'dazzling-block' || feat.featId === '9uvymmdphxsD3yEd'
    ) || false;
}

/**
 * Check for Dimensional Disappearance feat
 * Cast Dimensional Assault with Invisibility
 */
export function hasDimensionalDisappearance(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'dimensional-disappearance' || feat.featId === 'o8qiAUuDHfurmgpP'
    ) || false;
}

/**
 * Check for Lunging Spellstrike feat
 * Increase staff reach by 5 feet × spell rank
 */
export function hasLungingSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'lunging-spellstrike' || feat.featId === '5tlTRfyPXkGS9Coq'
    ) || false;
}

/**
 * Check for Maelstrom Flow feat
 * Grant astral/corrosive/extending/frost rune to improvised weapon
 */
export function hasMaelstromFlow(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'maelstrom-flow' || feat.featId === 'yzBlvtPcjhRHFvp0'
    ) || false;
}

/**
 * Check for Meteoric Spellstrike feat
 * Ranged Spellstrike with line damage
 */
export function hasMeteoricSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'meteoric-spellstrike' || feat.featId === 'stwRJTOKUru9AmQC'
    ) || false;
}

/**
 * Check for Rapid Recharge feat
 * Once per day, recharge Spellstrike
 */
export function hasRapidRecharge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'rapid-recharge' || feat.featId === 'DZcy4sY07w0zPsDb'
    ) || false;
}

/**
 * Check for Sustaining Steel feat
 * Regain HP and end persistent void damage when casting in Arcane Cascade
 */
export function hasSustainingSteel(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'sustaining-steel' || feat.featId === 'lTwi4lyVk1UXomhK'
    ) || false;
}

/**
 * Check for Unsheathing the Sword-Light feat
 * Melee Spellstrike with sword copies in emanation
 */
export function hasUnsheathingTheSwordLight(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'unsheathing-the-sword-light' || feat.featId === 'RtT7r61Yytpe2RlF'
    ) || false;
}

/**
 * Check for Vermillion Threads feat
 * Create web of strings in burst, walk on strings, damage to movers
 */
export function hasVermillionThreads(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'vermillion-threads' || feat.featId === 'gcDnshdIZVfp9bbz'
    ) || false;
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/**
 * Check for Conflux Focus feat
 * Whenever you Refocus, completely refill your focus pool
 */
export function hasConfluxFocus(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'conflux-focus' || feat.featId === 'YTHsakqXumdMU0dn'
    ) || false;
}

/**
 * Check for Magic Sense (Magus) feat
 * Detect magic auras, enhanced Seek
 */
export function hasMagicSenseMagus(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'magic-sense-magus' || feat.featId === 'JfLIWyqgEVggWaBL'
    ) || false;
}

/**
 * Check for Overwhelming Spellstrike feat
 * Ignore resistance equal to level
 */
export function hasOverwhelmingSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'overwhelming-spellstrike' || feat.featId === 'pmVaj53saxLE28Pl'
    ) || false;
}

// ============================================
// LEVEL 14 FEATS
// ============================================

/**
 * Check for Arcane Shroud feat
 * Cast spell with Arcane Cascade for additional aftereffect
 */
export function hasArcaneShroud(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'arcane-shroud' || feat.featId === 'XydqgTE4J119J5JV'
    ) || false;
}

/**
 * Check for Hasted Assault feat
 * Learn Hasted Assault conflux spell
 */
export function hasHastedAssault(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'hasted-assault' || feat.featId === 'l5nqNPmZPG6lYFnZ'
    ) || false;
}

/**
 * Check for Preternatural Parry feat
 * Reaction: +2 circumstance bonus to AC and saves
 */
export function hasPreternaturalParry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'preternatural-parry' || feat.featId === 'EeSP1SNlgAuASvkP'
    ) || false;
}

// ============================================
// LEVEL 16 FEATS
// ============================================

/**
 * Check for Dispelling Spellstrike feat
 * Spellstrike also counteracts spell on target
 */
export function hasDispellingSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'dispelling-spellstrike' || feat.featId === 'Ndxu9YVGgenYmZSb'
    ) || false;
}

/**
 * Check for Resounding Cascade feat
 * Allies in emanation gain Arcane Cascade damage bonus
 */
export function hasResoundingCascade(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'resounding-cascade' || feat.featId === 'mB7ENhF10qoOwQyG'
    ) || false;
}

// ============================================
// LEVEL 18 FEATS
// ============================================

/**
 * Check for Conflux Wellspring feat
 * Recover 3 Focus Points when Refocus if spent at least 3
 */
export function hasConfluxWellspring(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'conflux-wellspring' || feat.featId === 'o1Vo4PvU09UY8sj7'
    ) || false;
}

/**
 * Check for Versatile Spellstrike feat
 * Hold infinite potential to cast any spellbook spell 2 levels lower
 */
export function hasVersatileSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'versatile-spellstrike' || feat.featId === '6A1WTVY1PUlXy3rW'
    ) || false;
}

// ============================================
// LEVEL 20 FEATS
// ============================================

/**
 * Check for Supreme Spellstrike feat
 * Permanently Quickened, extra action for Strike or recharge
 */
export function hasSupremeSpellstrike(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'supreme-spellstrike' || feat.featId === 'zy7lx4SWkfDxqH6m'
    ) || false;
}

/**
 * Check for Whirlwind Spell feat
 * Melee Strike against each enemy in reach
 */
export function hasWhirlwindSpell(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'whirlwind-spell' || feat.featId === 'iHUuWrvkT2uR0PnK'
    ) || false;
}

// ============================================
// FEAT COUNT AND SUMMARY
// ============================================

/**
 * Get count of Magus feats possessed by character
 */
export function getMagusFeatCount(character: Character): number {
    const magusFeatIds = new Set([
        'arcane-fists', 'L5nSP8CkHWSLp2vV',
        'magus\'s-analysis', '0yPbPVEESwB6Bdfw',
        'raise-a-tome', 'JoxEspM0kbCop7og',
        'convergent-tides', 'P3eKgdsIVYhsFbYs',
        'expansive-spellstrike', '84n92oBsRVCxjifM',
        'force-fang', 'mzpLIuRQ81DCYdKU',
        'spell-parry', 'X9AkydrMdFwg7qIn',
        'spirit-sheath', '2AeGnjk4EAqFDvK8',
        'devastating-spellstrike', 'amPQHO9O86G6AC4P',
        'distant-waterbird\'s-poise', '3HaftIWhhxIGWzE7',
        'distracting-spellstrike', 'tIeVe9jOmxW7NgCK',
        'emergency-targe', 'uY03kVQBA81gbTj9',
        'heaven-earth-encompassing-sleeves', 'ndjGUomHdBdyEhwZ',
        'shattering-spellstrike', '0PiyHEuxpB5zPctX',
        'starlit-eyes', 'bLj5ufeOdVWDx8Aw',
        'steady-spellcasting-magus', 'FoJd0oiEQ9mF5KS9',
        'striker\'s-scroll', 'Gz9NQBjSDRQP8YTY',
        'student-of-the-staff', '3R9l2t1ycN8iwmdU',
        'cascade-countermeasure', 'conjurer\'s-countermeasure', 'hJlLmjW0NNeV1Ous',
        'spell-crash', 'l0VB9sqKxmkWvvaA',
        'knowledge-is-power', 'ZOr1FUlpJj1q6q3H',
        'shielded-tome', 'gv7PJVrnODu3qYB0',
        'surface-tension', 'flTkVUibGyxkJWHV',
        'capture-magic', 'nlXyh7828TgZIewv',
        'crosscurrent-counter', 'sI4f0xdCVulyK9sn',
        'fused-staff', 'enxzAkPICXT4sSFU',
        'runic-impression', 'ZlL18xGsa76isqkX',
        'spell-swipe', 'Fs88vjez9px2mmrC',
        'standby-spell', 'Zn2uUL5i3MAZ0Zwc',
        'whirlpool\'s-pull', '0eOrhBrIPbRvPhNd',
        'cascading-ray', 'oiauCibmdgJ91kNI',
        'dazzling-block', '9uvymmdphxsD3yEd',
        'dimensional-disappearance', 'o8qiAUuDHfurmgpP',
        'lunging-spellstrike', '5tlTRfyPXkGS9Coq',
        'maelstrom-flow', 'yzBlvtPcjhRHFvp0',
        'meteoric-spellstrike', 'stwRJTOKUru9AmQC',
        'rapid-recharge', 'DZcy4sY07w0zPsDb',
        'sustaining-steel', 'lTwi4lyVk1UXomhK',
        'unsheathing-the-sword-light', 'RtT7r61Yytpe2RlF',
        'vermillion-threads', 'gcDnshdIZVfp9bbz',
        'conflux-focus', 'YTHsakqXumdMU0dn',
        'magic-sense-magus', 'JfLIWyqgEVggWaBL',
        'overwhelming-spellstrike', 'pmVaj53saxLE28Pl',
        'arcane-shroud', 'XydqgTE4J119J5JV',
        'hasted-assault', 'l5nqNPmZPG6lYFnZ',
        'preternatural-parry', 'EeSP1SNlgAuASvkP',
        'dispelling-spellstrike', 'Ndxu9YVGgenYmZSb',
        'resounding-cascade', 'mB7ENhF10qoOwQyG',
        'conflux-wellspring', 'o1Vo4PvU09UY8sj7',
        'versatile-spellstrike', '6A1WTVY1PUlXy3rW',
        'supreme-spellstrike', 'zy7lx4SWkfDxqH6m',
        'whirlwind-spell', 'iHUuWrvkT2uR0PnK',
    ]);

    // getActiveFeats (senza filtro di livello): contatore dei talenti di classe, vede anche le voci pianificate
    return getActiveFeats(character).filter(feat => magusFeatIds.has(feat.featId)).length;
}

/**
 * Get Magus feat summary by level
 */
export function getMagusFeatSummary(character: Character): {
    level1: number;
    level2: number;
    level4: number;
    level6: number;
    level8: number;
    level10: number;
    level12: number;
    level14: number;
    level16: number;
    level18: number;
    level20: number;
    total: number;
} {
    return {
        level1: [hasArcaneFists, hasMagusAnalysis, hasRaiseATome].filter(fn => fn(character)).length,
        level2: [hasConvergentTides, hasExpansiveSpellstrike, hasForceFang, hasSpellParry, hasSpiritSheath]
            .filter(fn => fn(character)).length,
        level4: [hasDevastatingSpellstrike, hasDistantWaterbirdsPoise, hasDistractingSpellstrike, hasEmergencyTarge,
            hasHeavenEarthEncompassingSleeves, hasShatteringSpellstrike, hasStarlitEyes, hasSteadySpellcastingMagus,
            hasStrikersScroll, hasStudentOfTheStaff].filter(fn => fn(character)).length,
        level6: [hasConjurersCountermeasure, hasKnowledgeIsPower, hasShieldedTome, hasSurfaceTension]
            .filter(fn => fn(character)).length,
        level8: [hasCaptureMagic, hasCrosscurrentCounter, hasFusedStaff, hasRunicImpression, hasSpellSwipe,
            hasStandbySpell, hasWhirlpoolsPull].filter(fn => fn(character)).length,
        level10: [hasCascadingRay, hasDazzlingBlock, hasDimensionalDisappearance, hasLungingSpellstrike,
            hasMaelstromFlow, hasMeteoricSpellstrike, hasRapidRecharge, hasSustainingSteel,
            hasUnsheathingTheSwordLight, hasVermillionThreads].filter(fn => fn(character)).length,
        level12: [hasConfluxFocus, hasMagicSenseMagus, hasOverwhelmingSpellstrike].filter(fn => fn(character)).length,
        level14: [hasArcaneShroud, hasHastedAssault, hasPreternaturalParry].filter(fn => fn(character)).length,
        level16: [hasDispellingSpellstrike, hasResoundingCascade].filter(fn => fn(character)).length,
        level18: [hasConfluxWellspring, hasVersatileSpellstrike].filter(fn => fn(character)).length,
        level20: [hasSupremeSpellstrike, hasWhirlwindSpell].filter(fn => fn(character)).length,
        total: getMagusFeatCount(character),
    };
}

/**
 * Check for Magus's Analysis feat
 * Recall Knowledge check to recharge Spellstrike
 */
export function hasMagusAnalysis(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'magus\'s-analysis' || feat.featId === '0yPbPVEESwB6Bdfw'
    ) || false;
}

/** Recharging Flurry (level 4): two Strikes, then recharge Spellstrike. */
export function hasRechargingFlurry(character: Character): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === 'recharging-flurry' || feat.featId === '8uyo7y5zqRUT1kbt') || false;
}

/** Running Recharge: Stride then recharge Spellstrike. */
export function hasRunningRecharge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === 'running-recharge' || feat.featId === 'Q47qXtK2cevjYUXe') || false;
}

/** Spell Retaliation: reaction that recharges Spellstrike. */
export function hasSpellRetaliation(character: Character): boolean {
    return getEffectiveFeats(character).some(feat => feat.featId === 'spell-retaliation' || feat.featId === 'F3FJal7SffTQlmFm') || false;
}
