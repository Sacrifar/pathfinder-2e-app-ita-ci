# PF2E Special Annotations Reference

This document lists all special annotation patterns found in PF2E data descriptions (FoundryVTT format).

---

## @UUID

**Pattern**: `@UUID[Compendium.pf2e.category.Item.ID]` or `@UUID[Compendium.pf2e.category.Item.Effect: NAME]`

**Examples**:
- `@UUID[Compendium.pf2e.spell-effects.Item.Spell Effect: Ray of Frost]`
- `@UUID[Compendium.pf2e.conditionitems.Item.Prone]`
- `@UUID[Compendium.pf2e.equipment-srd.Item.Wand of Scorching Ray]`

**Purpose**: References specific game objects from the compendium (spells, effects, conditions, items, etc.)

---

## @Damage

**Pattern**: `@Damage[XdY[type]|options:...]`

**Examples**:
- `@Damage[8d6[void]]`
- `@Damage[6d12[cold]|options:area-damage]`
- `@Damage[4d8[fire,slashing]]`
- `@Damage[2d6[poison]]`

**Purpose**: Defines damage formulas with damage types and optional modifiers

**Damage Types**: physical (bludgeoning, piercing, slashing), elemental (acid, cold, electricity, fire, sonic), energy (negative, positive), magical (force, mental, poison, void)

**Options**: `area-damage`, `basic-save`, etc.

---

## @Check

**Pattern**: `@Check[ability|dc:X|basic|options:...]`

**Examples**:
- `@Check[fortitude|dc:31|basic]`
- `@Check[will|dc:33|options:inflicts:doomed]`
- `@Check[reflex|dc:25]`
- `@Check[fortitude|dc:20|basic|options:poison]`

**Purpose**: Defines saving throws with ability, difficulty class, and optional effects

**Abilities**: `fortitude`, `reflex`, `will`

**Modifiers**: `basic` (for basic saves - double damage on crit fail, half on success)

**Options**: `inflicts:condition`, `poison`, etc.

---

## @Template

**Pattern**: `@Template[shape|distance:X]` or `@Template[shape|distance:X]{description}`

**Examples**:
- `@Template[cone|distance:30]`
- `@Template[emanation|distance:20]{20-foot area}`
- `@Template[burst|distance:10]`
- `@Template[line|distance:60]`

**Purpose**: Defines area of effect shapes and distances for spells and abilities

**Shapes**: `cone`, `burst`, `emanation`, `line`, `square`

---

## @Localize

**Pattern**: `@Localize[PF2E.NPC.Abilities.Glossary.TermName]`

**Examples**:
- `@Localize[PF2E.NPC.Abilities.Glossary.NegativeHealing]`
- `@Localize[PF2E.NPC.Abilities.Glossary.AttackOfOpportunity]`
- `@Localize[PF2E.NPC.Abilities.Glossary.Ranged]`

**Purpose**: References localization keys for standardized game terminology

---

## Usage Context

These annotations are primarily found in:

- **Spells** (`src/data/pf2e/spells/`): Damage, saving throws, area effects, linked conditions
- **Creatures/NPCs** (`src/data/pf2e/npc-actions/`): Abilities, attacks, special traits
- **Equipment** (`src/data/pf2e/equipment/`): Special effects and activation requirements
- **Conditions** (`src/data/pf2e/conditionitems/`): Mechanical descriptions and save requirements
- **Actions** (`src/data/pf2e/actions/`): Action descriptions with mechanical effects
- **Feats** (`src/data/pf2e/feats/`): Feat descriptions with mechanical references

---

## Pattern Categories

| Category | Annotations |
|----------|-------------|
| **References** | `@UUID` |
| **Mechanical** | `@Damage`, `@Check` |
| **Spatial** | `@Template` |
| **Localization** | `@Localize` |

---

*Generated from PF2E data files analysis*
