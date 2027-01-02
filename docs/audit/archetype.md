# Archetype / multiclass / free archetype audit

Harness: `src/audit/archetype.audit.test.ts` (run: `npm run audit:effects -- src/audit/archetype.audit.test.ts`, ~20 s).
Raw: `archetype-raw.json` (per-feat diffs, flow, spellcasting sims, invariants), `archetype-classified.json` (expected-vs-diff classification), helper scripts `an.py`, `show.py` in the same folder.

Method: 2185 feats with trait `archetype` (234 dedications, 111 of them `category: skill`, the rest `class`). Each one was added at `max(2, feat level)` to a Fighter and a Wizard (Human, with its dedication for non-dedication feats), once via raw `recalculateCharacter` and once through the real UI path (`parseFeatChoices` first option + `calculateDedicationAdditionalChoices` + `parseGrantedItems` + `applyFeatSelection`). The whole recalculated Character was flattened and diffed against the baseline. 1975/2185 produce no diff at all; most of those are legitimately situational (actions/reactions). The groups below are the passive, sheet-visible gaps.

## A. Flow checks (free archetype, dedication restriction, level change)

OK:
- FA slots: none when `freeArchetype` off; 2,4,...,20 when on (`levelingSchedule.ts`). Slot type `archetype`, FeatBrowser `archetypeOnly` shows only class-category feats with trait `archetype`.
- Dedication in a class slot vs an FA slot gives identical recalculated characters (only ids/timestamps differ); effects remain if FA is switched off afterwards (feats kept, nothing deleted).
- Restriction: after one dedication (featsCount 1) a different dedication is refused (`canSelectFeatWithDedicationConstraint`, `isFeatAvailableForCharacter` -> `dedication-constraint`); after dedication + 2 feats it is allowed; `freeArchetypeIgnoreDedicationRestriction` bypasses it.
- Level 8 -> 2 -> 8 with Wizard Dedication + Basic Wizard Spellcasting: feats stay (2/2/2), slots {1,2,3} -> {} -> {1,2,3}. Builder invariant holds.

Problems:

### A1. `isFeatOfArchetype` counts and deletes the character's own class feats (HIGH, data loss)
`src/utils/archetypeDedication.ts:101` `isFeatOfArchetype()` returns true for ANY feat whose traits contain the archetype name. Class feats carry their class trait(s) (e.g. Reach Spell has `wizard, cleric, ...`), so:
- Tracking over-counts: Wizard-class character + Cleric Dedication + class feat Reach Spell -> `archetypeDedications.cleric.featsCount = 2` (should be 1), so the "2 other feats before a new dedication" restriction unlocks early. Same through `updateDedicationTrackingOnAdd` and `recalculateDedicationTracking`.
- Removal destroys feats: `removeDedicationAndArchetypeFeats` (used by `handleRemoveFeat` in CharacterSheetPage.tsx:670) filters with `isFeatOfArchetype(feat, archName)`. Verified in the harness: removing Cleric Dedication from a Wizard that took two shared class feats (`smCDaPlpRDA47xjK`, `BWomK7EVY0WXxWgh`) deleted the Wizard's own class feats. Number of non-archetype feats matching some dedication name: dozens per class archetype (alchemist 72, barbarian 96, champion 102, fighter 117, kineticist 133, monk 129, ...), plus ancestry/skill feats matching by name prefix (Ghost Hunter ancestry feat vs ghost-hunter archetype, Demolitionist, Linguistic Revival, Undead Slayer, Vampire Lore, Viking Shieldbearer, Acrobatic Performer, Medical Researcher). The `startsWith(archetypeName)` rule is also unsafe (`Marshall Fiendish Forces` vs marshal).
- Fix: require trait `archetype` (and category class/skill) in `isFeatOfArchetype`, and match the dedication via the archetype folder/prerequisite text (`<Name> Dedication`) rather than a bare trait; in `removeDedicationAndArchetypeFeats` only remove feats with the `archetype` trait.

### A2. Only ONE caster dedication spellcasting entry is supported (MEDIUM)
`getDedicationSpellcasting()` returns the first matching archetype in `DEDICATION_SPELLCASTING` table order. Fighter + Wizard Dedication + Cleric Dedication + Basic Cleric Spellcasting (possible with FA or after 2 feats) -> slots `{}`, `archetypeCasting: 'Wizard Archetype'`: the Cleric spellcasting is ignored. For caster classes (Wizard class + Cleric Dedication) the `archetypeEntry` works (divine/wis/trained, slots 1,2,3 at level 8), but a second dedication on top is again ignored (Cleric class + Wizard ded + Cleric ded -> only Wizard entry, empty slots). Fix: return a list and render one entry per archetype.

### A3. Casters not in the table (MEDIUM)
`DEDICATION_SPELLCASTING` (`src/utils/dedicationSpellcasting.ts:26`) covers wizard, cleric, druid, animist, magus, witch, sorcerer, bard, oracle, psychic. The data also has `Basic/Expert/Master ... Spellcasting` for Summoner, Necromancer, Captivator, Cathartic Mage, Hedge Mage, Pactbreaker (Infernal), Prophet of Kalistrade, Rivethun Involutionist, Beast Gunner, Eldritch Archer, Bloodrager (`Rising Blood Magic`), Snowcaster, Cascade Bearer, Halcyon Speaker, Esoteric, ... None of these give slots. (Captivator/Cathartic partly handled elsewhere via innate cantrips only.)
Verified correct for the table casters (Fighter base, slots by level): L2 none, L4 {1}, L8 {1,2,3}, L12 expert +{4}, L20 master {1..8}; proficiency trained/expert/master; key wis/int/cha; sorcerer tradition from bloodline, witch from patron. Cantrip count (2, or 1) exists only in `archetypeEntry.cantrips` for caster-class characters; for non-casters the 2 dedication cantrips are not represented in `knownSpells` (UI must add them manually).

### A4. Minor
- Dedication tracking key is the lowercased name stripped of "dedication"; dedication feats do not carry the archetype name as trait (all 234 only have `archetype, dedication[, multiclass]`), so membership relies on the dependents' traits/prereq text. All 234 dedications resolve their dependents, no mismatches found (0 unrecognised dependents).
- 326 "orphan" archetype feats have no dedication of their own folder (Advanced Arcana, Advanced Devotion, ... = class-archetype multiclass follow-ups): they work via the trait of the base class dedication.
- 111 archetype feats have `category: skill`; FeatBrowser only applies the dedication gating when `filterCategory === 'class'`, so these skill-category archetype feats (e.g. Medical Researcher) are offered in skill slots without the dedication check.

## B. Effect gaps (root causes, sorted by priority)

### B1. Rogue Dedication: bogus skill instead of Stealth/Thievery (HIGH, popular)
Rogue Dedication (`bCWieNDC1CD35tin`, `feats/archetype/rogue/level-2/rogue-dedication.json`): ChoiceSet values are rule paths (`system.skills.stealth.rank`) and the ActiveEffectLike path is `{item|flags...rulesSelections.rogueDedication}`. In `applyActiveEffects` (`src/utils/featSkillEffects.ts`) the flag value is used as a skill name -> a junk skill named `System.skills.stealth.rank` with `trained` is created and Stealth stays untrained (confirmed in D: "skills[... System.skills.stealth.rank:trained]"). Fix: when the resolved value matches `system.skills.<slug>.rank` treat it as that skill (also in `extractGrantedSkills` and skill-choice UI). Also no "sneak attack" for non-Rogues, see B8.

### B2. ActiveEffectLike skill rank with FORMULA value is ignored (HIGH, ~11 feats)
`Math.max(currentRank, effect.value)` / `rule.value > 0` with a string value gives NaN, nothing applied. Affected (value is `ternary(gte(@actor.level,15),4,...)`, `@item.flags...rank` or `{item|flags...}`):
- Acrobat Dedication `aFygWxgSv82WyCsl` (expert Acrobatics, master 7, legendary 15), Fan Dancer Dedication `KXPPwGmoKsMa6Ytg` (Performance), Twilight Speaker Dedication `uBr7wHtOS6KIhHnd` (Society), Brilliant Crafter `GV0lOcVgcetsUlLO` (Crafting), Operatic Adventurer (Performance, `match(when(...))`).
- Choice-rank variants (trained, or expert if already trained): Red Mantis Assassin Dedication `UuPZ7drPBnSmI8Eo`, Linguist Dedication `u6SDVWbzHnBBPNMo`, Dandy Dedication `4M5zIlJ8EvjQDtg9`, Aldori Duelist `pI97a5xSg4LbBY1g`, Animal Actor.
Fix: evaluate with `formulaEvaluator.ts` (`evaluateEffectValue`) in `recalculateSkillsFromFeats`, `applyActiveEffects`, `extractGrantedSkills`; handle the "trained, or expert if already trained" pattern generically (already special-cased only for `captivator-dedication`).

### B3. Skill grants that exist only as description text (MEDIUM-HIGH, ~40 dedications)
No ActiveEffectLike/ChoiceSet, no diff on the sheet. Mostly regional/setting archetypes: Butterfly Blade `txo0xFYUfAjdmyjt` (Deception+Stealth), Kitharodian Actor `Xiv87UvRqfLPqvin`, Captain `bw2atPkRJL83Av9G`, Pathfinder Agent `QnB5ArlO4wlRXQ2E` (only a buff, no skill), Rose Warden, Turpin Rowe Lumberjack, Pure Legion Enforcer, Campfire Chronicler, Rivethun Emissary (expert Diplomacy+Religion), Edgewatch Detective, Tattooed Historian, Gladiator, Trick Driver, Loremaster/Wild Mimic (special Lore), Hellbreaker, Demolitionist, Undead Slayer, Ghost Hunter, Hedge Mage, Oatia Skysage, Ostilli Host (Lore skills). The generic fallback `extractSkillsFromDescription()` only matches the literal strings `trained in <skill>` / `become trained in <skill>` and only as UI choice hints, it never applies skills ("trained in Deception and Stealth", "expert in X", Lore skills are not matched). Core class dedications where the skill depends on a class choice are also missing: Swashbuckler (Acrobatics or style skill), Gunslinger (way skill), Thaumaturge (Arcana/Nature/Occultism/Religion), Commander. Those need either a choice step or a parsed-text step.
Where the fix belongs: `dedicationAnalyzer.ts` (`parseDedicationSkillLogic`, `extractSkillsFromDescription`) + `featSkillEffects.ts`; a small curated table `dedicationSkillGrants.ts` (feat id -> skills / lore / rank-if-already-trained) is the pragmatic route.

### B4. `MartialProficiency` / weapon familiarity (MEDIUM)
Archer Dedication `4QFElZoWjg1X0vsg`, Mauler Dedication `AimSmPyiMhJZVZRq`, Gunslinger Dedication (martial crossbows/firearms as simple), Aldori Duelist, Sentinel-like proficiency copy (Sentinel itself OK). 17 archetype feats have `MartialProficiency` rules; 8 have no effect. `weaponProficiencies` has no concept of group/trait-based proficiency. Cheap fix: add weapon-group rows (bow, crossbow, firearm, two-hand/melee) in `initializeWeaponProficiency` driven by the rule's `definition` predicate and let attack-bonus code look them up.

### B5. Senses from feats never applied (MEDIUM)
`recalculateSenses()` (`src/utils/recalcMovementSenses.ts:98`) has `// TODO: Add feat-based senses`; only ancestry vision + heritage Sense rules are used. 7 archetype feats with `Sense` rules produce nothing: Feral Senses `GDYy2HaaTAEWRfGQ`, You Don't Smell Right, Draconic Scent (Dragon Disciple) `vL4Hpb7Soih4oYeV`, Worm Sense `CBJ3GZZsrAXioDNM`, Eyes of Night (Midnight Illusionist), Senses of the Bear, Close Formation. The same gap applies to non-archetype feats (ancestry/class feats). Fix: reuse `resolveSenses(ancestry.vision, rules)` with the Sense rules of all active feats (`charFeat.level <= character.level`); predicate-gated ones (while in a form) can stay out.

### B6. Speeds from feats (BaseSpeed rule) never applied; land-speed bonus ignores feat level (MEDIUM)
`recalculateSpeed()` handles only `FlatModifier land-speed`. 20 archetype feats with `BaseSpeed` produce nothing: Trained Swimmer `w7qyBwVzAAL1ORDd` (swim 15), Clinging Climber `RL4GrJ2vTrdJuzW1`, Like a Fish in Water, Rope Runner, Tunnel `laq0lLCTkszpivxm` (burrow 10), Mortal Ascension / Devil's Wings `4CF5zlYC7WHX8mwG` / Mighty Wings / Sky Master Mask (fly = Speed), Soaring Dynamo, Tunneling Claws, Azure Fins (verified: speed stays `{land:25}` at level 8 with Trained Swimmer). Form-gated ones (Werecreature, Ursine, Vessel's Form) are intentionally situational. Also (by code reading, loop at recalcMovementSenses.ts:27-54) the feat loop has no `charFeat.level <= character.level` check, so Scout's Speed (L6) / Monk Moves (L8) / Swift Sower (L10) add +10/+5 speed when the character is below that level, violating the builder invariant "recalculation ignores effects above the current level". Only the highest bonus is taken (no typing, ok).

### B7. Resistances from feats (MEDIUM, 32 of 44 `Resistance` feats no diff)
Stoney Skin `81jhTqJ4xLJvcZcr`, Fortified Flesh `7vOVPzsVuyE5a3Rp`, Wormskin `7vziuNGHBwN1EKnr` (ChoiceSet), Mortification `gqQK7dDrGPkQDfQQ` (ChoiceSet), Necromantic Resistance (x2), Norgorber's Secret, Armored Resistance, Armor Specialist (Sentinel L6), Scholarly Defense, Death Warden, Hellknight Preferment, Dragon Disciple Dedication (fire/etc. by color), Hellbound Aspirant, Pactbound, Disturbing Defense, Ghostly Resistance. Formulas (`half level`, `@actor.level`) and predicates (armor worn) are used; the recalculator only fills `character.resistances` for the few already handled. Fix: generic `Resistance` rule reader with `formulaEvaluator` and a "static predicate" check (skip anything with `predicate`, or evaluate armor category).

### B8. Rogue / sneak attack for multiclass (MEDIUM)
`isRogue()` (`src/utils/rogueRacket.ts:176`) requires the Rogue class id AND a racket, so a Rogue-archetype character gets no sneak attack entry even with the archetype `Sneak Attack` feat; `getSneakAttackDice` is level-only. Rogue Dedication also grants "Surprise Attack" via GrantItem (class feature, not shown). Needs `hasSneakAttackFromArchetype` (Sneak Attack L4 -> 1d6, Sneak Attack advancement per feat text: 2d6 at 11? read text) wired into `calculateSneakAttack` and the sheet.

### B9. Spell-granting archetype feats not registered (HIGH, ~110 feats)
Only 8 archetype feats are in `DEVOTION_SPELL_SOURCES` (Blessed One, Cultivator, Hallowed Necromancer, Rivethun Emissary, Shadowcaster, Time Mage Dedication, plus Breath of the Dragon (Dragon Disciple), Divine Healing) and 0 in `INNATE_SPELL_SOURCES`; there is no registry for "focus spell from archetype feat given by the dedication's choice". No spell, focus spell or focus point is added by:
- Core class archetypes (popular): Arcane School Spell `QrShJGrvmWPBj4oN` (Wizard; spell depends on the school picked in Wizard Dedication), Basic Bloodline Spell `wBqQsXzqObrZM9Va` (Sorcerer), Order Spell `TaoV7ArAuZjxpeQB` (Druid), Counter Perform `t5zeg3m9rEnWnYXY` + Anthemic Performance (Bard composition), First Revelation `HdhnAm9SNfDqxRSN` (Oracle), Hybrid Study Spell `H2GlPobLyqgBYbd9` (Magus), Psi Development (Psychic), Necrotic Bomber / Thrall Charger (Necromancer), Heal Animal / Spirit of the Beast (Beastmaster), Advanced Hallowed Spell etc.
- Innate/at-will spell feats: Corpse Tender's Font `LQ5YW01UD9hGKk0l`, Infernal Magic `NzxKWwem1M4RmO7W`, Lion's Magic `hh0e2aeFjQOwu51T`, Stonebound Magic, Persistent Creation, Patron's Glamour, Wall of Roses, Pact of Fey Glamour / Huldra's Renewal, Peer Past the Hedge, Wayfinder Resonance Tinkerer, Patron's Whisper, Cycle Spell.
Where: `src/data/devotionSpellSources.ts` (slug-keyed, focus) and `src/data/innateSpellSources.ts` (rawId-keyed) plus a resolver for "spell depends on the choice made in the dedication" (`arcane school`, `bloodline`, `order`, `mystery`, `hybrid study`). `classGrantedSpells.ts` already has class-name based tables for the base classes (reuse their school/bloodline/order -> spell maps).

### B10. Other passive things not applied (LOW-MEDIUM, small counts)
- Hit Points: only real gap is Stonebound (+HP per level, diff exists) - other `hp` flags were temp-HP actions (false positives).
- `FlatModifier` 118/168 no diff - almost all predicate-gated (correctly skipped).
- `ActiveEffectLike` counters like `flags.system.<x>DedicationCount` (Fighter/Barbarian/Champion/...): they only gate follow-up feats ("two feats"); no sheet effect needed.
- GrantItem of feats works through the UI path (Bastion -> Reactive Shield, Dual-Weapon Warrior -> Double Slice, Duelist -> Quick Draw, Beastmaster, Rogue, Summoner granted feats appear in `character.feats`); but a feat added with plain `recalculateCharacter` (import, programmatic) gets no grants.
- Sentinel Dedication works only via the UI path (the ChoiceSet `light-and-medium`/`heavy` is predicate-driven and should be automatic; raw recalc without stored choice leaves armor untrained).

## C. Class dedication effects on the sheet (UI path, base = Wizard, Fighter for Wizard ded)
Working (skills / armor / weapons / class DC): Alchemist (Crafting, bomb, int DC), Barbarian (Athletics, str DC), Bard (Occultism+Performance, spellcasting), Champion (Religion, light+medium armor, str DC), Cleric (Religion, spellcasting), Druid (Nature, spellcasting+language), Fighter (skill, martial weapons, fighter DC), Monk (Acrobatics, DC), Ranger (Survival, DC), Sorcerer (Intimidation+bloodline skill, spellcasting), Wizard (Arcana, spellcasting), Investigator, Oracle, Magus, Psychic, Inventor, Kineticist, Runesmith, Exemplar (martial weapons), Commander/Gunslinger/Swashbuckler/Thaumaturge (class DC only).
Gaps in this group: Rogue (B1), Swashbuckler/Gunslinger/Thaumaturge/Commander skills (B3), Witch/Summoner/Animist (no skills expected; caster entries OK for witch/animist, Summoner has none, A3), Medic/Marshal/Blessed One/Sentinel OK (Medic expert Medicine, Marshal trained/expert, Blessed One devotion spell, Sentinel light+medium).

## D. Suggested order of work
1. A1 (isFeatOfArchetype: data loss, over-count) - small, safe.
2. B1 + B2 (skill ranks: Rogue Dedication path, formula values) - same function.
3. B9 registry for popular class archetype focus spells (Wizard/Sorcerer/Druid/Bard/Oracle/Magus/Psychic) then the long tail.
4. A2/A3 multiple caster entries and extending `DEDICATION_SPELLCASTING`.
5. B5/B6/B7 generic readers for Sense, BaseSpeed (+ level gate), Resistance rules (also fixes ancestry/class feats, see other areas).
6. B3 curated skill-grant table; B4 weapon familiarity; B8 archetype sneak attack.
