# Equipment audit report

Harness: `src/audit/equipment.audit.test.ts` (run with `npm run audit:effects -- src/audit/equipment.audit.test.ts`). Raw data: `equipment-raw.json` (1391 gear items equipped worn+invested on a level 20 Fighter), `equipment-scen.json` (numeric scenarios).
Code reviewed: `processEquipmentBonuses` (src/utils/recalcModifiers.ts:148), `processSpellGrantingItems` (recalcSpells.ts), `pf2e-math.ts` (AC, saves, weapon attack/damage), `sheetStats.ts` (getAC, skills), `recalcMovementSenses.ts`, `armorPenalties.ts`.

## P0 - recalculateCharacter throws for 145 items
**Cause:** `processEquipmentBonuses` assumes `rule.selector` is a string (line ~227, `rule.selector.startsWith`) and `orCondition` is a string (line ~257). In the data `selector` is an array on 203 equipment files (e.g. `["ac","saving-throw"]`, `["stealth","deception"]`). 143 items throw `rule.selector.startsWith is not a function`; 2 throw `orCondition.startsWith is not a function` (predicates with nested `{or:[{and:[...]}]}` objects). `recalculateCharacter` has no try/catch, so wearing or investing one of these items breaks the whole recalculation.
**Examples (level <= 10, 90 items):** Aeon Stone (Polished Pebble / Western Star / Eastern Star), Boots of Free Running (Lesser), Clandestine Cloak, Cassisian Helmet, Convincing, Conundrum Spectacles, Ring of the Tiger, Ring of Torag, Warding Tattoo (+ Fiend/Trail/Wave), Specialist's Ring (all schools), Parade Armor, Sparkwarden, Signifer's Mask, Whip Tail, Sunweave, Sash of Prowess.
**Fix:** normalise `const selectors = Array.isArray(rule.selector) ? rule.selector : [rule.selector]` and create one buff per mapped selector; guard `typeof orCondition === 'string'`; also wrap each item in try/catch so a bad item cannot break the sheet. Add a regression test that equips every gear item and asserts no throw (the harness already does this).

## P1 - Non-stacking violated (item bonuses)
1. **Resilient rune + item save bonus add up.** `calculateSavingThrow` (pf2e-math.ts:~590) returns `profBonus + abilityMod + resilientRune + ... + getBuffBonus(saves)`. Scenario: Studded Leather +1 resilient, plus Heartstone (+2 item to all saves). Fortitude went 9 -> 10 (rune) -> 12 (rune + Heartstone). Correct is max(1,2) = 11.
2. **Armor potency + item AC buffs add** (`calculateACWithABP` adds potency; `getAC` then adds `getBuffBonus(buffs,'ac')`). Same fix.
3. **Weapon potency + item attack buffs add** (`calculateWeaponAttack` / WeaponsPanel: itemBonus + getBuffBonus 'attack').
**Fix:** treat the rune as an `item` bonus entry in the same pool and take max(item) only (build a helper `combineItemBonus(runeValue, buffs, selector)`). Same issue for ABP item bonuses vs equipment buffs.

## P1 - Apex items do nothing (47 items, level 17+)
Belt of Giant Strength, Headwrap of Wisdom, Armbands of the Gorgon, Mantle of Amazing Health, Crown of Intellect, Mask of Allure, Cloak of Swiftness, etc. `processEquipmentBonuses` only pushes a `circumstance +1` buff with selector `ability-<attr>`, which nothing reads (scenario: Belt of Giant Strength invested at level 17 left Str unchanged, AC/skills/attack/damage unchanged). Rule: invested apex item gives +1 attribute (to 18 minimum? Remaster: increase the attribute modifier by 1 / score +2, or to 18 if lower) as an item-style bonus, not stacking with other apex items.
**Fix:** apply in `recalcAbilitiesSkills.ts` (after base scores, before skills) using `gear.apex` for invested items: `score = max(score + 2, 18)`; only the best apex per attribute; remove the bogus circumstance buff. Note the apex skill/perception +3 FlatModifier items already work.

## P1 - Rule types in equipment that are never applied
| Rule | Items (all gear) | Examples (<= L10) | Where to fix |
|---|---|---|---|
| `Resistance` | ~54 | Energy Robe (Acid/Cold/Electricity/Fire), Charm of Resistance (+Greater), Channel Protection Amulet, Fireproof Gloves, Cindergrass Cloak, Wyrm's Wingspan, Resolute Mind Wrap | add a recalc step writing `character.resistances` with source tag (UI only has manual entries, DefensePanel.tsx:516) |
| `Sense` | 14 | Eyes of the Cat (low-light), Diviner's Nose Chain (scent), Echo Receptors, Belt of the Five Kings, Tome of Dripping Shadows, Umbral Wings | `recalculateSenses` in recalcMovementSenses.ts (only ancestry/heritage handled); also armor/weapon items |
| `BaseSpeed` / `land-speed` / `all-speeds` FlatModifier | Boots of Bounding (+5 item), Sandals of the Stag, Amphibious Chair, Diver's Gloves | a `speed` buff is created but `recalculateSpeed` never reads buffs, so the sheet Speed (character.speed.land) is unchanged. Add item bonus + status/circumstance handling |
| `FlatModifier hp` | Belt of Good Health (+4 max HP) | scenario: max HP 58 -> 58 | `recalculateHP` only reads feat rules |
| `ActiveEffectLike system.build.languages.max` | Choker of Elocution (+Greater), Bort's Blessing | language slots | `computeLanguages` |
| `ActiveEffectLike inventory.bulk.*` | Lifting Belt (Bulk limit +1/encumbered), Roll of ... | bulk limits | bulk calc |
| `DexterityModifierCap` | Bands of Force, Assassin's Bracers (items with armor-like AC) | AC dex cap | armorClass.dexCap |
| `TempHP`, `FastHealing`, `Weakness`, `Immunity` | few | | |
| `DamageDice`, `Strike` on weapon/armor/shield | 69 DamageDice in weapon-type files (property runes / special weapons) | handled via rune tables (see below), rule data not read | n/a |

## P1 - Selectors created but not consumed
- `skill-check` (all skill checks, e.g. Crown of Intellect, Genius Diadem, Artificer Spectacles, Animal Call, Cape of Justice, Astrolabe of the Falling Stars) and `lore-skill-check` map to buffs with selector `skill-check` but `calculateSkills` only reads `skill-<id>` / `skill-*`. Fix: also match `skill-check`, and make it respect lore for `lore-skill-check`.
- Selectors silently dropped: `fortitude-dc`, `reflex-dc`, `will-dc`, `perception-dc`, `*-lore`, `travel-speed`, `ranged-strike-attack-roll`, `strike-attack-roll`, `attack-roll,survival` (array), `{item|flags...rulesSelections.*}` (choice-dependent items: Druid's Crown, Entertainer's Cincture, Essence Charm, Eidolon cape, Hexing Jar, Stage Magician's Cloak, Orc Warmask, Fulcrum Lenses).
- Impulse attack Gate Attenuator bonus is predicated and ignored (fine).

## P2 - Conditional bonuses applied unconditionally
Predicate handling only evaluates `{or:["class:x","feat:y"]}`; any other predicate (e.g. `action:climb`, `target:trait:...`, `self:condition:...`) is ignored, so conditional bonuses become always-on. 265 items create a buff despite having a predicate. Examples: Aerial Cloak (+1 Athletics only to Fly...), Bedroll of Deep Slumber (all saves status +1 only while resting), Boots of the Dead (+1 saves only vs. ...), Belt of the Five Kings (circumstance Diplomacy only vs. dwarves), Eyes of the Cat (+2 Perception only for scent/smell), Bagpipes of Turmoil, Alchemist's Lab, toolkits (Crafting). Also `{or:[...]}` that fails is a skip, which is the opposite behaviour (inconsistent: or-predicates skip, all other predicates apply).
**Fix:** treat any non-class/feat predicate as "situational": skip the rule from base totals and expose as a toggleable buff (or a note), not an always-on number.

## P2 - Spell-granting items
Only 2 items are registered in `spellGrantingItems.ts` (Gate Attenuator and Gate Attenuator (Greater)). No staff/wand/other innate-spell items. Staves, wands, scrolls aside, items that give "you can cast X once per day" as an innate spell (e.g. Ring of Minor Arcana, Boots of Bounding no, Ring of Counterspells, Bracers of Missile Deflection (reaction), Ring of the Ram, Ring of Torag, Hunter's Brooch, Winged Sandals) are not modelled. Suggest a registry like `innateSpellSources.ts` keyed by `_id` and a recalc step for invested items.

## Things verified OK
- Armor: AC = 10 + capped Dex + armor bonus + proficiency + potency; Full Plate with Str 14 gives Speed 25 -> 15, check penalty -3 and `getArmorPenalties` Str requirement logic (including -5 reduction when met) are correct. Resilient rune adds to saves when no other item bonus exists (9 -> 10).
- Weapons: potency adds to attack (10 -> 12 for +2 longsword), greater striking gives 3d8 + mod; property rune damage comes from `PROPERTY_RUNES` in `damageBreakdown.ts`.
- Invested-only gating: Boots of Elvenkind give +1 Acrobatics (item) only when invested (worn-only does nothing), good. Skill and initiative buff aggregation already takes the highest item bonus per type.
- Apex skill/perception FlatModifiers (+3 Athletics etc.) are applied.

## Not covered / follow-ups
- Armor property runes: `ARMOR_PROPERTY_RUNES` has resistances as description strings only; with propertyRunes ['fireResistant'] `character.resistances` stays empty (confirmed).
- Shield reinforcing rune HP/hardness is applied in GearPanel only; `getAC` uses base shield maxHp for the broken check.
- Weapon materials, wands/staves, and Handwraps runes were not exercised numerically.
- Level <= 10 priority: most common items (Boots of Elvenkind, Cloak of Elvenkind, Lifting Belt, Killer's Belt, Pendant of the Occult, Armbands of Athleticism) work; Bracers of Missile Deflection, Ring of Counterspells and Wayfinder have no rules (text only).
