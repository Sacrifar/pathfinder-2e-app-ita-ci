# Modularity and Data-Driven Architecture Guide

This document explains the modular systems implemented to make the Pathfinder 2e app easy to update when errata, remaster updates, or balance changes are released.

**Last Updated**: 2026-02-01

---

## Table of Contents

1. [Overview](#overview)
2. [Class Ability Progressions](#class-ability-progressions)
3. [Errata and Patch System](#errata-and-patch-system)
4. [Formula Evaluator](#formula-evaluator)
5. [Game Rule Validation](#game-rule-validation)
6. [Class Metadata System](#class-metadata-system)
7. [Migration Guide](#migration-guide)

---

## Overview

### Problem

Previously, game mechanics were hard-coded throughout the codebase:
- 236 instances of `character.level >= X` checks
- Class-specific damage values scattered across utility files
- Foundry IDs hard-coded in multiple places
- No single source of truth for progressions

### Solution

New data-driven architecture:
- **Centralized progression tables** (`classAbilityProgressions.ts`)
- **Errata/patch system** (`errataSystem.ts`)
- **Formula evaluator** (`formulaEvaluator.ts`)
- **Game rule validation** (`gameRuleValidator.ts`)
- **Class metadata** (`classMetadata.ts`)

### Benefits

✅ **Easy errata updates** - Change data, not code
✅ **Better validation** - Catch errors automatically
✅ **Simpler testing** - Test data, not implementation
✅ **Reduced coupling** - Game rules separate from logic
✅ **Non-developer contributions** - Update game data without coding

---

## Class Ability Progressions

### File: `src/data/classAbilityProgressions.ts`

Centralized tables for all level-based class abilities that scale with character level.

### Structure

```typescript
export interface AbilityProgression<T = any> {
    id: string;                  // Unique identifier
    className: string;           // Human-readable class name
    abilityName: string;         // Ability name (English)
    abilityNameIt?: string;      // Ability name (Italian)
    progression: ProgressionEntry<T>[];
    description?: string;
    descriptionIt?: string;
}

export interface ProgressionEntry<T = any> {
    level: number;               // Character level
    value: T;                    // Ability value at this level
}
```

### Examples

#### Rogue Sneak Attack

```typescript
'sneak-attack': {
    id: 'sneak-attack',
    className: 'Rogue',
    abilityName: 'Sneak Attack',
    abilityNameIt: 'Attacco Furtivo',
    progression: [
        { level: 1, value: { dice: 1, formula: '1d6' } },
        { level: 5, value: { dice: 2, formula: '2d6' } },
        { level: 11, value: { dice: 3, formula: '3d6' } },
        { level: 17, value: { dice: 4, formula: '4d6' } },
    ],
}
```

#### Fighter Weapon Specialization

```typescript
'weapon-specialization': {
    id: 'weapon-specialization',
    className: 'Fighter',
    abilityName: 'Weapon Specialization',
    progression: [
        { level: 6, value: 2 },   // +2 damage
        { level: 12, value: 4 },  // +4 damage
        { level: 16, value: 6 },  // +6 damage
        { level: 19, value: 8 },  // +8 damage
    ],
}
```

### Usage

```typescript
import { getProgressionValue } from '@/data/classAbilityProgressions';

// Get current value for character level
const bonus = getProgressionValue<number>('weapon-specialization', character.level);
// Returns: 2 at level 6-11, 4 at level 12-15, etc.

// Get entire progression
const progression = getAbilityProgression('sneak-attack');
console.log(progression.progression);
```

### Helper Functions

```typescript
// Get value for specific level
getProgressionValue<T>(progressionId: string, level: number): T | undefined

// Get progression object
getAbilityProgression(id: string): AbilityProgression | undefined

// Check if character reached a specific level
hasReachedProgressionLevel(id: string, charLevel: number, targetLevel: number): boolean

// Get all progression levels
getProgressionLevels(id: string): number[]

// Get progressions for a class
getProgressionsForClass(className: string): AbilityProgression[]

// Validate all progressions
validateProgressions(): { errors: string[]; warnings: string[] }
```

### Adding New Progressions

1. Add entry to `CLASS_ABILITY_PROGRESSIONS`:

```typescript
'your-ability-id': {
    id: 'your-ability-id',
    className: 'YourClass',
    abilityName: 'Your Ability',
    abilityNameIt: 'La Tua Abilità',
    progression: [
        { level: 1, value: /* initial value */ },
        { level: 7, value: /* increased value */ },
        // ... more levels
    ],
    description: 'English description',
    descriptionIt: 'Descrizione italiana',
}
```

2. Update utility to use progression:

```typescript
// ❌ OLD WAY
export function getAbilityBonus(character: Character): number {
    if (character.level >= 1 && character.level < 7) return 2;
    if (character.level >= 7 && character.level < 15) return 4;
    if (character.level >= 15) return 6;
    return 0;
}

// ✅ NEW WAY
export function getAbilityBonus(character: Character): number {
    const bonus = getProgressionValue<number>('your-ability-id', character.level);
    return bonus ?? 0;
}
```

### Applying Errata

When Paizo releases errata that changes a progression:

```typescript
// BEFORE (if errata changes sneak attack to 2d6 at level 3)
'sneak-attack': {
    progression: [
        { level: 1, value: { dice: 1, formula: '1d6' } },
        { level: 5, value: { dice: 2, formula: '2d6' } },  // Changed from level 5
        // ...
    ],
}

// AFTER
'sneak-attack': {
    progression: [
        { level: 1, value: { dice: 1, formula: '1d6' } },
        { level: 3, value: { dice: 2, formula: '2d6' } },  // Updated to level 3
        { level: 11, value: { dice: 3, formula: '3d6' } },
        { level: 17, value: { dice: 4, formula: '4d6' } },
    ],
}
```

**That's it!** No code changes needed - just update the data.

---

## Errata and Patch System

### File: `src/data/errataSystem.ts`

> **Current state (checked 2026-11-23):** the patch API described in this section (`ERRATA_REGISTRY`, `PATCHES`, `applyErrata`, `applyErrataToArray`, `getActivePatches`, `validatePatches`) has **no callers**: the loader never applies it. The corrections actually in use are the `fixKnown*` functions of the same file (`fixKnownFeatRules`, `fixKnownRuleTypos`, `fixKnownEffectRules`, `fixKnownTypos`, `fixKnownFeatDescription`, `fixKnownFeatPrerequisites`), called by `pf2e-loader.ts` and `effectLibrary.ts`, plus the hand-written rules of `src/data/featSupplementRules.ts`. Add new data corrections there. Path of a rule: `docs/MAPPA-APP.md` §1.1.

Apply corrections to game data without modifying original JSON files.

### Use Cases

- Official errata from Paizo
- Remaster updates
- Homebrew modifications
- Temporary fixes before upstream updates

### Structure

```typescript
export interface ErrataEntry {
    id: string;
    version: string;
    date: string;
    source: 'paizo-errata' | 'remaster' | 'homebrew' | 'bugfix';
    active: boolean;
    description: string;
    descriptionIt?: string;
}

export interface Patch<T = any> {
    patchId: string;
    errataId: string;           // References ErrataEntry
    target: PatchTarget;        // 'spell', 'feat', 'equipment', etc.
    targetId: string;           // ID of item to patch
    operation: PatchOperation;  // 'replace', 'merge', 'delete', 'insert'
    path?: string;              // JSON path for nested properties
    value?: T;
    condition?: (item: any) => boolean;
}
```

### Examples

#### Fix Heal Spell (Remaster)

```typescript
{
    patchId: 'heal-remaster-fix',
    errataId: 'paizo-2024-remaster',
    target: 'spell',
    targetId: 'zNN9212H2FGfM7VS', // Heal spell ID
    operation: 'merge',
    value: {
        heightening: {
            interval: 1,
            damage: '1d8 vitality', // Updated from 1d8 positive
        },
    },
}
```

#### Fix Feat Prerequisite

```typescript
{
    patchId: 'battle-medicine-fix',
    errataId: 'bugfix-2026-01',
    target: 'feat',
    targetId: 'battle-medicine',
    operation: 'merge',
    value: {
        prerequisites: 'trained in Medicine', // Corrected text
    },
}
```

#### Delete Deprecated Item

```typescript
{
    patchId: 'remove-old-feat',
    errataId: 'paizo-2024-remaster',
    target: 'feat',
    targetId: 'deprecated-feat-id',
    operation: 'delete', // Item will be filtered out
}
```

### Usage

```typescript
import { applyErrata, applyErrataToArray } from '@/data/errataSystem';

// Apply errata to single item
const spell = getSpellById('heal-spell-id');
const correctedSpell = applyErrata('spell', spell);

// Apply errata to array
const spells = getAllSpells();
const correctedSpells = applyErrataToArray('spell', spells);

// Enable/disable errata
setErrataActive('homebrew-balance', true);

// Get active errata
const activeErrata = getActiveErrata();
```

### Adding New Errata

1. Register errata entry:

```typescript
export const ERRATA_REGISTRY: Record<string, ErrataEntry> = {
    'paizo-2025-errata-1': {
        id: 'paizo-2025-errata-1',
        version: '1.0.0',
        date: '2025-03-15',
        source: 'paizo-errata',
        active: true,
        description: 'March 2025 errata from Paizo',
    },
};
```

2. Add patches:

```typescript
export const PATCHES: Patch[] = [
    {
        patchId: 'your-patch-id',
        errataId: 'paizo-2025-errata-1',
        target: 'feat',
        targetId: 'feat-to-fix',
        operation: 'merge',
        value: {
            // Updated values
        },
    },
];
```

### Patch Operations

- **`replace`**: Completely replace the item
- **`merge`**: Merge values into existing item (shallow merge)
- **`delete`**: Remove the item (returns null)
- **`insert`**: Insert value at specific path

### Managing Errata

```typescript
// Enable errata
setErrataActive('paizo-2025-errata-1', true);

// Disable homebrew
setErrataActive('homebrew-balance', false);

// Export patches to JSON
const json = exportPatchesToJSON();
// Save to file or share with other developers

// Import patches
importPatchesFromJSON(json);
```

---

## Formula Evaluator

### File: `src/utils/formulaEvaluator.ts`

Centralized evaluation of FoundryVTT-style formulas.

### Supported Patterns

```typescript
// Variables
'@actor.level'                    // Character level
'@actor.abilities.str.mod'        // STR modifier
'@item.level'                     // Item level

// Arithmetic
'@actor.level + 2'                // Addition
'@actor.level * 2'                // Multiplication
'floor(@actor.level / 2)'         // Division with floor

// Functions
'ternary(condition, true, false)' // Conditional
'gte(a, b)'                       // Greater than or equal (>=)
'lte(a, b)'                       // Less than or equal (<=)
'gt(a, b)'                        // Greater than (>)
'lt(a, b)'                        // Less than (<)
'floor(x)', 'ceil(x)', 'round(x)' // Rounding
'max(a, b, c)', 'min(a, b, c)'    // Min/max
'clamp(value, min, max)'          // Clamp to range
```

### Examples

#### Simple Formula

```typescript
import { evaluateFormulaWithCharacter } from '@/utils/formulaEvaluator';

const character = { level: 10, /* ... */ };

// Character level
const result = evaluateFormulaWithCharacter('@actor.level', character);
// Returns: 10

// Half level
const halfLevel = evaluateFormulaWithCharacter('floor(@actor.level / 2)', character);
// Returns: 5
```

#### Complex Formula

```typescript
// Toughness feat: HP bonus = character level
const formula = '@actor.level';
const hpBonus = evaluateFormulaWithCharacter(formula, character);
// Returns: 10

// Advanced formula with conditionals
const formula2 = 'ternary(gte(@actor.level, 17), 3, 2)';
const value = evaluateFormulaWithCharacter(formula2, character);
// Returns: 2 (since level 10 < 17)
```

#### With Abilities

```typescript
const character = {
    level: 5,
    abilityModifiers: { str: 4, dex: 2 },
    // ...
};

// Ability modifier
const bonus = evaluateFormulaWithCharacter('@actor.abilities.str.mod', character);
// Returns: 4

// Clamp ability modifier
const clamped = evaluateFormulaWithCharacter(
    'clamp(@actor.abilities.str.mod, 0, 5)',
    character
);
// Returns: 4
```

### Context Building

```typescript
import { buildCharacterContext, buildItemContext } from '@/utils/formulaEvaluator';

// Build context from character
const context = buildCharacterContext(character);

// Build context with item
const contextWithItem = buildItemContext(character, itemLevel);

// Manual context
const customContext = {
    actor: { level: 10, abilities: { str: { mod: 4 } } },
    item: { level: 5 },
};

// Evaluate with custom context
const result = evaluateFormula('@actor.level + @item.level', customContext);
// Returns: 15
```

### Common Formulas

```typescript
import { COMMON_FORMULAS } from '@/utils/formulaEvaluator';

// Pre-defined formulas
COMMON_FORMULAS.LEVEL           // '@actor.level'
COMMON_FORMULAS.HALF_LEVEL      // 'floor(@actor.level / 2)'
COMMON_FORMULAS.STR_MOD         // '@actor.abilities.str.mod'
COMMON_FORMULAS.ITEM_LEVEL      // '@item.level'
```

### Damage Formulas

```typescript
import { parseDamageFormula } from '@/utils/formulaEvaluator';

const formula = '1d6+@actor.level';
const context = buildCharacterContext(character);

const result = parseDamageFormula(formula, context);
// Returns: { dice: '1d6', bonus: 10, total: '1d6+10' }
```

### Validation

```typescript
import { validateFormula, isFormula } from '@/utils/formulaEvaluator';

// Check if string is a formula
if (isFormula(value)) {
    const result = evaluateFormula(value, context);
}

// Validate syntax
const validation = validateFormula('@actor.level + 2');
if (!validation.valid) {
    console.error(validation.error);
}
```

### Migration Example

```typescript
// ❌ OLD WAY - Manual parsing
if (rule.value.includes('@actor.level')) {
    hpBonus = character.level; // Hard-coded interpretation
}

// ✅ NEW WAY - Use evaluator
const context = buildCharacterContext(character);
const hpBonus = evaluateFormula(rule.value, context);
```

---

## Game Rule Validation

### File: `src/data/gameRuleValidator.ts`

Validates game data against official Pathfinder 2e rules.

### What It Validates

✅ **Class ability progressions** match official rules
✅ **Proficiency arrays** have 20 elements
✅ **Proficiency ranks** stay 0-4 and never lower with the level
✅ **Progression sorting** (levels must be ascending)
✅ **Level ranges** (1-20)

### Usage

```typescript
import { validateGameRules, logValidationResults } from '@/data/gameRuleValidator';

// Run validation
const result = validateGameRules();

// Log to console
logValidationResults(result);

// Get summary
const summary = getValidationSummary(result);
console.log(`${summary.errors} errors, ${summary.warnings} warnings`);
```

### Validation Results

```typescript
export interface ValidationResult {
    errors: ValidationIssue[];    // Critical issues
    warnings: ValidationIssue[];  // Non-critical issues
    info: ValidationIssue[];      // Informational messages
}

export interface ValidationIssue {
    severity: 'error' | 'warning' | 'info';
    category: string;             // 'progression', 'proficiency', etc.
    message: string;
    details?: any;
}
```

### Example Output

```
✅ All game rules validated successfully

❌ Game Rule Validation Errors:
  [progression] Sneak Attack level 5: Expected 2d6, got 3d6
  [proficiency] Fighter: armor:light rank lowers at level 9 (1)
```

### Validated Rules

#### Sneak Attack (Rogue)

- Level 1: 1d6
- Level 5: 2d6
- Level 11: 3d6
- Level 17: 4d6

#### Weapon Specialization (Fighter)

- Level 6: +2
- Level 12: +4
- Level 16: +6
- Level 19: +8

#### Rage Damage (Barbarian)

- Level 1: +2
- Level 7: +3
- Level 15: +4

#### Proficiency Ranks

- Every rank array of a class progression and of a specialization override: 0-4, never lowering with the level
- No minimum level: class features give ranks early

### Auto-Validation in Dev Mode

Validation runs automatically when dev server starts:

```typescript
// In gameRuleValidator.ts
if (import.meta.env.DEV) {
    setTimeout(() => {
        const result = validateGameRules();
        logValidationResults(result);
    }, 200);
}
```

### Adding New Validators

```typescript
// In gameRuleValidator.ts
function validateYourRule(): ValidationIssue[] {
    const issues: ValidationIssue[] = [];

    // Check your rule
    if (/* rule violated */) {
        issues.push({
            severity: 'error',
            category: 'your-category',
            message: 'Describe the issue',
            details: { /* additional info */ },
        });
    }

    return issues;
}

// Add to validateGameRules()
export function validateGameRules(): ValidationResult {
    const allIssues: ValidationIssue[] = [];

    // ... existing validators
    allIssues.push(...validateYourRule());

    // ...
}
```

---

## Class Metadata System

### File: `src/data/classMetadata.ts`

Auto-generates mappings between class names and Foundry IDs.

### Problem

```typescript
// ❌ Hard-coded Foundry ID (what class is this?)
if (character.classId === '8zn3cD6GSmoo1LW4') {
    // Fighter-specific code
}
```

### Solution

```typescript
// ✅ Readable class name
import { getClassIdByName } from '@/data/classMetadata';

const fighterId = getClassIdByName('Fighter');
if (character.classId === fighterId) {
    // Fighter-specific code
}
```

### Usage

```typescript
import { getClassIdByName, getClassNameById } from '@/data/classMetadata';

// Get ID from name
const bardId = getClassIdByName('Bard');
const wizardId = getClassIdByName('Wizard');

// Get name from ID
const className = getClassNameById('8zn3cD6GSmoo1LW4');
// Returns: 'Fighter'

// Case-insensitive, whitespace-insensitive
const id1 = getClassIdByName('Bard');
const id2 = getClassIdByName('bard');
const id3 = getClassIdByName(' BARD ');
// All return the same ID
```

### Benefits

- ✅ **Readable code** - No magic IDs
- ✅ **Searchable** - Find all Fighter code easily
- ✅ **Maintainable** - Change class name in one place
- ✅ **Type-safe** - TypeScript knows it's a string

### Core files (merged from the former `docs/MODULARITY.md`)

| File | Purpose |
|------|---------|
| `classMetadata.ts` | Auto-maps class names ↔ Foundry IDs; `STANDARD_FEAT_PROGRESSION`, `fillArray`, `setFromLevel` |
| `classProgressionsBuilder.ts` | `createClassProgressions(...)` (line ~62): progressions written with class names, converted to IDs |
| `classGrantedFeats.ts` | Class-granted feats (uses names) |
| `classGrantedSpells.ts` | Class-granted spells (uses names) |
| `classSpecializationRules.ts` | Level-based specialization rules (`filterSpecializationsByLevel`, line ~193) |

### Standard feat progression

```typescript
import { STANDARD_FEAT_PROGRESSION } from '@/data/classMetadata'; // type-only imports may use @/; value imports need relative paths (see AGENTS.md)

const progression = {
    armorProficiencies: { /* ... */ },
    featProgression: STANDARD_FEAT_PROGRESSION, // most classes use this
};

// STANDARD_FEAT_PROGRESSION = {
//     classFeats: [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20],
//     generalFeats: [3, 7, 11, 15, 19],
//     skillFeats: [2, 4, 6, 8, 10, 12, 14, 16, 18, 20],
//     skillIncreases: [3, 5, 7, 9, 11, 13, 15, 17, 19],
//     ancestryFeats: [1, 5, 9, 13, 17],
// }
```

### Proficiency arrays

```typescript
import { fillArray, setFromLevel } from './classMetadata';

// Trained at level 1, Expert from level 7
const lightArmor = setFromLevel(fillArray(20, 1), 6, 2);
// [1,1,1,1,1,1,2,2,2,2,2,2,2,2,2,2,2,2,2,2]
```

### Adding a class

1. Add the class JSON under `src/data/pf2e/classes/` (data updates replace this folder: for a hand-written class use `src/data/custom-items/`).
2. Add the progression through `createClassProgressions({ 'ClassName': { armorProficiencies, weaponProficiencies, featProgression: STANDARD_FEAT_PROGRESSION, hitPointsPerLevel } })` (class **names**, never IDs).
3. Class-granted feats/spells in `classGrantedFeats.ts` / `classGrantedSpells.ts`, again by class name.
4. Italian names/descriptions in `translations.ts` (see `docs/GLOSSARIO-IT.md`).
5. In dev, check the console: `dataValidator` / `gameRuleValidator` report broken references and progression mismatches.

### Level-gated specializations

```typescript
// src/data/classSpecializationRules.ts
{
    className: 'Wizard',
    rules: [
        { specializationTypeId: 'advanced_school', minLevel: 10 },
        { specializationTypeId: 'basic_school', maxLevel: 9 },
    ],
}

import { filterSpecializationsByLevel } from './classSpecializationRules';
const filtered = filterSpecializationsByLevel(allTypes, classId, level); // filters by the rules above
```

### Translation coverage (dev console)

`translationChecker.ts` exposes, in dev: `checkTranslationCoverage()` (per-category report of translated names and descriptions), `getMissingTranslations('Spells')` (`{ missingNames, missingDescriptions }`) and `exportMissingTranslations()` (all missing entries as JSON, to hand to translators).

---

## Migration Guide

### Migrating Hard-Coded Level Checks

#### Before

```typescript
export function getDamageBonus(character: Character): number {
    if (character.level >= 1 && character.level < 5) return 1;
    if (character.level >= 5 && character.level < 11) return 2;
    if (character.level >= 11 && character.level < 17) return 3;
    if (character.level >= 17) return 4;
    return 0;
}
```

#### After

1. Add progression to `classAbilityProgressions.ts`:

```typescript
'your-damage-bonus': {
    id: 'your-damage-bonus',
    className: 'YourClass',
    abilityName: 'Your Damage Bonus',
    progression: [
        { level: 1, value: 1 },
        { level: 5, value: 2 },
        { level: 11, value: 3 },
        { level: 17, value: 4 },
    ],
}
```

2. Update function:

```typescript
import { getProgressionValue } from '@/data/classAbilityProgressions';

export function getDamageBonus(character: Character): number {
    const bonus = getProgressionValue<number>('your-damage-bonus', character.level);
    return bonus ?? 0;
}
```

### Migrating Hard-Coded Class IDs

#### Before

```typescript
if (character.classId === '8zn3cD6GSmoo1LW4') {
    // Fighter code
}
```

#### After

```typescript
import { getClassIdByName } from '@/data/classMetadata';

const fighterId = getClassIdByName('Fighter');
if (character.classId === fighterId) {
    // Fighter code
}
```

### Migrating Formula Parsing

#### Before

```typescript
if (rule.value.includes('@actor.level')) {
    const bonus = character.level;
} else if (rule.value.includes('floor')) {
    const bonus = Math.floor(character.level / 2);
}
```

#### After

```typescript
import { evaluateFormulaWithCharacter } from '@/utils/formulaEvaluator';

const bonus = evaluateFormulaWithCharacter(rule.value, character);
```

---

## Best Practices

### 1. Always Use Progression Tables

❌ **Don't:**
```typescript
if (character.level >= 5) {
    damage = 2;
}
```

✅ **Do:**
```typescript
const damage = getProgressionValue('ability-name', character.level);
```

### 2. Use Class Metadata for IDs

❌ **Don't:**
```typescript
if (character.classId === 'abc123') { }
```

✅ **Do:**
```typescript
const rogueId = getClassIdByName('Rogue');
if (character.classId === rogueId) { }
```

### 3. Use Formula Evaluator

❌ **Don't:**
```typescript
if (formula.includes('@actor.level')) {
    value = character.level;
}
```

✅ **Do:**
```typescript
value = evaluateFormulaWithCharacter(formula, character);
```

### 4. Validate Before Deploying

```typescript
// Always run validation
const result = validateGameRules();
if (result.errors.length > 0) {
    console.error('Fix errors before deploying!');
}
```

### 5. Use Errata for Fixes

❌ **Don't** modify original JSON files

✅ **Do** create patches in `errataSystem.ts`

---

## Workflow Examples

### Applying Official Errata

1. Paizo releases errata changing Heal spell
2. Add errata entry:

```typescript
'paizo-2026-errata-1': {
    id: 'paizo-2026-errata-1',
    version: '1.0.0',
    date: '2026-02-01',
    source: 'paizo-errata',
    active: true,
    description: 'February 2026 errata',
}
```

3. Add patch:

```typescript
{
    patchId: 'heal-damage-fix',
    errataId: 'paizo-2026-errata-1',
    target: 'spell',
    targetId: 'heal-spell-id',
    operation: 'merge',
    value: {
        damage: '1d8+8 vitality', // Updated value
    },
}
```

4. Done! App automatically applies patch.

### Adding New Class Ability

1. Add progression:

```typescript
'new-ability': {
    id: 'new-ability',
    className: 'NewClass',
    abilityName: 'New Ability',
    progression: [
        { level: 1, value: 10 },
        { level: 10, value: 20 },
    ],
}
```

2. Create utility:

```typescript
export function getNewAbilityBonus(character: Character): number {
    const classId = getClassIdByName('NewClass');
    if (character.classId !== classId) return 0;

    return getProgressionValue('new-ability', character.level) ?? 0;
}
```

3. Validation runs automatically in dev mode.

### Updating for Remaster

1. Create remaster errata entry
2. Add patches for all changed items
3. Enable errata
4. Test changes
5. Deploy

---

## Summary

The new modular architecture makes the app:

- **Easy to update** - Change data, not code
- **Easy to validate** - Automatic rule checking
- **Easy to test** - Test data separately from logic
- **Easy to contribute to** - Non-developers can update game data

All level-based progressions, formulas, and errata are now data-driven and centrally managed.

For questions or issues, see:
- `src/data/classAbilityProgressions.ts` - Progression tables
- `src/data/errataSystem.ts` - Patch system
- `src/utils/formulaEvaluator.ts` - Formula evaluation
- `src/data/gameRuleValidator.ts` - Validation system
