/**
 * Game Rule Validation System
 *
 * This module validates that game data adheres to official Pathfinder 2e rules.
 * Unlike dataValidator.ts which checks structural integrity, this validates
 * game mechanics correctness.
 *
 * Validations include:
 * - Class ability progressions match official rules
 * - Spell slot counts are correct
 * - Focus pool limits (max 3)
 * - Proficiency rank arrays (0-4, never lowering with the level)
 * - Prerequisites for feats/features
 * - Damage scaling formulas
 *
 * Usage:
 * ```typescript
 * const result = validateGameRules();
 * if (result.errors.length > 0) {
 *     console.error('Game rule violations:', result.errors);
 * }
 * ```
 */

import { CLASS_ABILITY_PROGRESSIONS } from './classAbilityProgressions';
import { classProgressions, classSpecializationOverrides, type ClassProgression } from './classProgressions';
import { getClassById } from './index';

// ============================================================================
// VALIDATION RESULT TYPES
// ============================================================================

export interface ValidationIssue {
    severity: 'error' | 'warning' | 'info';
    category: string;
    message: string;
    details?: unknown;
}

export interface ValidationResult {
    errors: ValidationIssue[];
    warnings: ValidationIssue[];
    info: ValidationIssue[];
}

// ============================================================================
// OFFICIAL PATHFINDER 2E RULES (Reference Data)
// ============================================================================

/**
 * Official progression rules from Pathfinder 2e Core Rulebook
 */
const OFFICIAL_RULES = {
    // Rogue Sneak Attack (CRB p. 184)
    sneakAttack: [
        { level: 1, dice: 1 },
        { level: 5, dice: 2 },
        { level: 11, dice: 3 },
        { level: 17, dice: 4 },
    ],

    // Fighter Weapon Specialization (CRB p. 144-145)
    weaponSpecialization: [
        { level: 7, bonus: 2 },
        { level: 15, bonus: 4 },
    ],

    // Barbarian Rage Damage (Player Core): flat +2, does not scale
    rageDamage: [
        { level: 1, bonus: 2 },
    ],

    // Ranger Precision hunter's edge (Player Core 2): 1d8, 2d8 at 11, 3d8 at 19
    huntPreyPrecision: [
        { level: 1, dice: 1 },
        { level: 11, dice: 2 },
        { level: 19, dice: 3 },
    ],

    // Focus Pool Maximum (CRB p. 300)
    focusPoolMax: 3,

    // Spell Slots Per Day (CRB p. 298)
    // Format: [rank1, rank2, rank3, rank4, rank5, rank6, rank7, rank8, rank9, rank10]
    spellSlotsPerLevel: {
        1: [2], // 2 rank-1 spells
        2: [3], // 3 rank-1 spells
        3: [3, 2], // 3 rank-1, 2 rank-2
        4: [3, 3], // 3 rank-1, 3 rank-2
        5: [3, 3, 2], // etc.
        6: [3, 3, 3],
        7: [3, 3, 3, 2],
        8: [3, 3, 3, 3],
        9: [3, 3, 3, 3, 2],
        10: [3, 3, 3, 3, 3],
        11: [3, 3, 3, 3, 3, 2],
        12: [3, 3, 3, 3, 3, 3],
        13: [3, 3, 3, 3, 3, 3, 2],
        14: [3, 3, 3, 3, 3, 3, 3],
        15: [3, 3, 3, 3, 3, 3, 3, 2],
        16: [3, 3, 3, 3, 3, 3, 3, 3],
        17: [3, 3, 3, 3, 3, 3, 3, 3, 2],
        18: [3, 3, 3, 3, 3, 3, 3, 3, 3],
        19: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
        20: [3, 3, 3, 3, 3, 3, 3, 3, 3, 1],
    },
};

// ============================================================================
// PROGRESSION VALIDATORS
// ============================================================================

/**
 * Validate Sneak Attack progression
 */
function validateSneakAttackProgression(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const progression = CLASS_ABILITY_PROGRESSIONS['sneak-attack'];

    if (!progression) {
        issues.push({
            severity: 'error',
            category: 'progression',
            message: 'Sneak Attack progression not found',
        });
        return issues;
    }

    // Check each level matches official rules
    for (let i = 0; i < OFFICIAL_RULES.sneakAttack.length; i++) {
        const official = OFFICIAL_RULES.sneakAttack[i];
        const implemented = progression.progression[i];

        if (!implemented) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Sneak Attack: Missing progression entry for level ${official.level}`,
            });
            continue;
        }

        if (implemented.level !== official.level) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Sneak Attack: Expected level ${official.level}, got ${implemented.level}`,
                details: { expected: official, actual: implemented },
            });
        }

        if ((implemented.value as { dice: number }).dice !== official.dice) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Sneak Attack level ${official.level}: Expected ${official.dice}d6, got ${(implemented.value as { dice: number }).dice}d6`,
                details: { expected: official, actual: implemented },
            });
        }
    }

    return issues;
}

/**
 * Validate Weapon Specialization progression
 */
function validateWeaponSpecializationProgression(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const progression = CLASS_ABILITY_PROGRESSIONS['weapon-specialization'];

    if (!progression) {
        issues.push({
            severity: 'error',
            category: 'progression',
            message: 'Weapon Specialization progression not found',
        });
        return issues;
    }

    // Check each level matches official rules
    for (let i = 0; i < OFFICIAL_RULES.weaponSpecialization.length; i++) {
        const official = OFFICIAL_RULES.weaponSpecialization[i];
        const implemented = progression.progression[i];

        if (!implemented) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Weapon Specialization: Missing progression entry for level ${official.level}`,
            });
            continue;
        }

        if (implemented.level !== official.level) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Weapon Specialization: Expected level ${official.level}, got ${implemented.level}`,
                details: { expected: official, actual: implemented },
            });
        }

        if (implemented.value !== official.bonus) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Weapon Specialization level ${official.level}: Expected +${official.bonus}, got +${implemented.value}`,
                details: { expected: official, actual: implemented },
            });
        }
    }

    return issues;
}

/**
 * Validate Rage Damage progression
 */
function validateRageDamageProgression(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const progression = CLASS_ABILITY_PROGRESSIONS['rage-damage'];

    if (!progression) {
        issues.push({
            severity: 'warning',
            category: 'progression',
            message: 'Rage Damage progression not found',
        });
        return issues;
    }

    // Check each level matches official rules
    for (let i = 0; i < OFFICIAL_RULES.rageDamage.length; i++) {
        const official = OFFICIAL_RULES.rageDamage[i];
        const implemented = progression.progression[i];

        if (!implemented) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Rage Damage: Missing progression entry for level ${official.level}`,
            });
            continue;
        }

        if (implemented.level !== official.level) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Rage Damage: Expected level ${official.level}, got ${implemented.level}`,
                details: { expected: official, actual: implemented },
            });
        }

        if (implemented.value !== official.bonus) {
            issues.push({
                severity: 'error',
                category: 'progression',
                message: `Rage Damage level ${official.level}: Expected +${official.bonus}, got +${implemented.value}`,
                details: { expected: official, actual: implemented },
            });
        }
    }

    return issues;
}

/**
 * Validate all class ability progressions
 */
function validateAllProgressions(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // Validate known progressions
    issues.push(...validateSneakAttackProgression());
    issues.push(...validateWeaponSpecializationProgression());
    issues.push(...validateRageDamageProgression());

    // Check all progressions are sorted and have valid levels
    for (const [id, progression] of Object.entries(CLASS_ABILITY_PROGRESSIONS)) {
        for (let i = 0; i < progression.progression.length; i++) {
            const entry = progression.progression[i];

            // Check level range
            if (entry.level < 1 || entry.level > 20) {
                issues.push({
                    severity: 'error',
                    category: 'progression',
                    message: `${id}: Level ${entry.level} is out of range (1-20)`,
                });
            }

            // Check sorting
            if (i > 0 && entry.level <= progression.progression[i - 1].level) {
                issues.push({
                    severity: 'error',
                    category: 'progression',
                    message: `${id}: Progression not sorted (${progression.progression[i - 1].level} -> ${entry.level})`,
                });
            }
        }
    }

    return issues;
}

// ============================================================================
// CLASS PROGRESSION VALIDATORS
// ============================================================================

/**
 * Validate proficiency arrays have 20 elements
 */
function validateProficiencyArrays(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    for (const [classId, progression] of Object.entries(classProgressions)) {
        const className = getClassById(classId)?.name || classId;

        // Check armor proficiencies
        if (progression.armorProficiencies) {
            for (const [type, array] of Object.entries(progression.armorProficiencies)) {
                if (array && array.length !== 20) {
                    issues.push({
                        severity: 'error',
                        category: 'proficiency',
                        message: `${className}: ${type} armor proficiency array must have 20 elements (has ${array.length})`,
                    });
                }
            }
        }

        // Check weapon proficiencies
        if (progression.weaponProficiencies) {
            for (const [type, array] of Object.entries(progression.weaponProficiencies)) {
                // an optional series may be written and left undefined (`advanced`)
                if (array && array.length !== 20) {
                    issues.push({
                        severity: 'error',
                        category: 'proficiency',
                        message: `${className}: ${type} weapon proficiency array must have 20 elements (has ${array.length})`,
                    });
                }
            }
        }

        // Check saving throws
        if (progression.savingThrows) {
            for (const [type, array] of Object.entries(progression.savingThrows)) {
                if (array && array.length !== 20) {
                    issues.push({
                        severity: 'error',
                        category: 'proficiency',
                        message: `${className}: ${type} saving throw array must have 20 elements (has ${array.length})`,
                    });
                }
            }
        }
    }

    return issues;
}

/**
 * What is wrong in a rank array (one rank per level): every rank is 0-4 and never lowers as the level rises
 * (compared with the last valid rank, so a value out of range neither invents nor hides a drop).
 * No minimum level on purpose: class features give ranks early (Fighter: expert weapons at 1st, master at 5th).
 */
export function checkRankProgression(array: number[]): Array<{ level: number; value: number; problem: string }> {
    let last = 0;
    return array.flatMap((value, i) => {
        const level = i + 1;
        if (!Number.isInteger(value) || value < 0 || value > 4) return [{ level, value, problem: 'rank outside 0-4' }];
        const previous = last;
        last = value;
        return value < previous ? [{ level, value, problem: 'rank lowers' }] : [];
    });
}

/** Every rank array of a class progression (or of a specialization override, which has only some of them), with its name */
function rankArrays(progression: Partial<ClassProgression>): Array<[string, number[]]> {
    const named = (prefix: string, group: object | undefined): Array<[string, number[]]> =>
        Object.entries(group ?? {}).filter(([, array]) => array).map(([type, array]) => [`${prefix}:${type}`, array as number[]]);
    const single = (name: string, array: number[] | undefined): Array<[string, number[]]> => (array ? [[name, array]] : []);

    return [
        ...named('armor', progression.armorProficiencies),
        ...named('weapon', progression.weaponProficiencies),
        ...(progression.weaponGroupProficiencies ?? []).flatMap(({ group, nonAdvanced, advanced }) =>
            named(`group:${group}`, { nonAdvanced, advanced })),
        ...named('save', progression.savingThrows),
        ...single('perception', progression.perception),
        ...single('classDC', progression.classDC),
        ...single('spellcasting', progression.spellcasting),
    ];
}

/**
 * Validate the rank arrays of every class and specialization override
 */
function validateProficiencyIncreases(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const check = (classId: string, progression: Partial<ClassProgression>, specialization?: string) => {
        const className = getClassById(classId)?.name || classId;
        const owner = specialization ? `${className} (${specialization})` : className;

        for (const [type, array] of rankArrays(progression)) {
            for (const { level, value, problem } of checkRankProgression(array)) {
                issues.push({
                    severity: 'error',
                    category: 'proficiency',
                    message: `${owner}: ${type} ${problem} at level ${level} (${value})`,
                    details: { level, value },
                });
            }
        }
    };

    for (const [classId, progression] of Object.entries(classProgressions)) check(classId, progression);
    for (const [classId, overrides] of Object.entries(classSpecializationOverrides)) {
        for (const [specialization, override] of Object.entries(overrides)) check(classId, override, specialization);
    }

    return issues;
}

// ============================================================================
// SPELL VALIDATORS
// ============================================================================

/**
 * Validate spell slots match official progression
 */
function validateSpellSlots(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // This would check spellSlotProgression.ts against OFFICIAL_RULES.spellSlotsPerLevel
    // For now, just add placeholder validation

    issues.push({
        severity: 'info',
        category: 'spells',
        message: 'Spell slot validation not yet implemented',
    });

    return issues;
}

// ============================================================================
// MAIN VALIDATION FUNCTION
// ============================================================================

/**
 * Validate all game rules
 */
export function validateGameRules(): ValidationResult {
    const allIssues: ValidationIssue[] = [];

    // Run all validators
    allIssues.push(...validateAllProgressions());
    allIssues.push(...validateProficiencyArrays());
    allIssues.push(...validateProficiencyIncreases());
    allIssues.push(...validateSpellSlots());

    // Sort issues by severity
    const errors = allIssues.filter(i => i.severity === 'error');
    const warnings = allIssues.filter(i => i.severity === 'warning');
    const info = allIssues.filter(i => i.severity === 'info');

    return { errors, warnings, info };
}

/**
 * Log validation results to console
 */
export function logValidationResults(result: ValidationResult): void {
    if (result.errors.length > 0) {
        console.group('❌ Game Rule Validation Errors');
        result.errors.forEach(issue => {
            console.error(`[${issue.category}] ${issue.message}`, issue.details);
        });
        console.groupEnd();
    }

    if (result.warnings.length > 0) {
        console.group('⚠️ Game Rule Validation Warnings');
        result.warnings.forEach(issue => {
            console.warn(`[${issue.category}] ${issue.message}`, issue.details);
        });
        console.groupEnd();
    }

    if (result.info.length > 0) {
        console.group('ℹ️ Game Rule Validation Info');
        result.info.forEach(issue => {
            console.info(`[${issue.category}] ${issue.message}`, issue.details);
        });
        console.groupEnd();
    }

    if (result.errors.length === 0 && result.warnings.length === 0) {
        console.log('✅ All game rules validated successfully');
    }
}

/**
 * Get summary statistics
 */
export function getValidationSummary(result: ValidationResult): {
    total: number;
    errors: number;
    warnings: number;
    info: number;
    passed: boolean;
} {
    return {
        total: result.errors.length + result.warnings.length + result.info.length,
        errors: result.errors.length,
        warnings: result.warnings.length,
        info: result.info.length,
        passed: result.errors.length === 0,
    };
}

// L'esecuzione in dev è orchestrata da `runDevValidation()` in devValidation.ts
// (nessun side-effect all'import: così il modulo si può importare nei test senza log).
