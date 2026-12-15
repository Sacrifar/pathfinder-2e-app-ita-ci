# Audit "general": general feats, skill feats, backgrounds

Harness: `src/audit/general.audit.test.ts` (run: `npm run audit:effects -- src/audit/general.audit.test.ts`).
Raw: `general-feats-raw.json` (383 general+skill feats, diff of recalculated Wizard/Fighter vs baseline), `general-bg-raw.json` (540 backgrounds via `applyBackgroundSelection`), `general-targeted.json`, `general-targeted2.json`.

## Working (verified)
Toughness (+level HP), Fleet (+5 land), Skill Training, Canny Acumen (perception verified; saves share the code path, not separately verified), Incredible Initiative (+2 buff), Untrained Improvisation (buff), Multilingual (+slots), Additional Lore (lore skill, text choice), Sanguine Tenacity HP, Legendary Tattoo Artist.
Backgrounds: all 540 resolve; trained skills 0 missing, background feat(s) 0 missing/unknown slug, skill-ChoiceSet feats (Martial Disciple style) ok, lore ok.

## Gaps, by root cause (priority order)

### G1. Armor Proficiency writes a bogus proficiency category (BUG, Player Core, popular)
Rule: ChoiceSet (light/medium/heavy, no `flag`; Foundry defaults the flag to the camelCased feat slug `armorProficiency`) + `ActiveEffectLike system.proficiencies.defenses.{item|flags.system.rulesSelections.armorProficiency}.rank` (ternary level>=13 -> expert).
Result: `character.armorProficiencies` gets `{category: "{item|flags.system.rulesSelections.armorProficiency}", proficiency: trained}`; the real light/medium/heavy rank never changes (not even with choice 'light' passed in choices and choiceMap).
Fix: `parseFeatChoices` (src/utils/featChoiceParsing.ts) must default `flag` to the camelCase feat slug when the ChoiceSet has none; the armor proficiency step must resolve `{item|flags...armorProficiency}` from `choiceMap` and upgrade light/medium/heavy, expert at level 13; the predicates (`defense:light:rank:0`) should limit options (next tier only).

### G2. Weapon Proficiency ignores its level predicate (BUG, popular)
Rule: `ActiveEffectLike ...attacks.martial.rank upgrade 2` with predicate `self:level >= 11`. A Wizard gets martial EXPERT at level 1 and 5 (should be trained; expert only from 11). The "one advanced weapon" choice (already trained in all martial) is not offered either.
Fix: honour `predicate` (`gte self:level`) in the weapon-proficiency ActiveEffectLike handler; rank = level>=11 ? expert : trained; add the advanced-weapon pick.

### G3. Ancestral Paragon grants nothing (ChoiceSet feat + GrantItem)
ChoiceSet type 'feat' (filter: level 1 ancestry feats of the ancestry/adopted/heritage) + `GrantItem {item|flags...ancestralParagon}`. With a chosen feat id in choices/choiceMap, no feat is added to `character.feats`. Fix: in featChoices.ts grant resolution, resolve GrantItem placeholder from choiceMap and add the chosen feat as 'bonus' with grantedBy (so it is removed with the source feat).

### G4. Adopted Ancestry: choice has 0 options and no effect
ChoiceSet flag `ancestry` gives `type: string` with no options (cannot be picked); `system.details.ancestry.adopted/countsAs` is not modelled, so ancestry feat prerequisites/filters (and Ancestral Paragon) never treat the character as the adopted ancestry. Fix: options = ancestry list; store `character.adoptedAncestry`; use it in the ancestry-feat filter.

### G5. Passive stats with no field/model on the character (no diff at all)
- Diehard (dying max 5), Toughness 2nd rule (recovery DC -1), Fast Recovery (recoveryMultiplier): no dying/recovery fields exist.
- Incredible Investiture (investiture max 12): no investiture-limit computation.
- Hefty Hauler (+2 Bulk limits): src/utils/bulk.ts has no feat hook.
- Robust Health / Godless Healing (healing-received FlatModifier): text only.
Fix: small `generalFeatEffects.ts` (dying max, bulk addends, investiture max) hooked into recalc, or show as sheet notes if no field.

### G6. Senses / resistances / speeds from skill and general feats not applied
- Bloodsense (L7, `Sense bloodsense imprecise 15`): senses stay [].
- Sanguine Tenacity (L11, `Resistance bleed 5`): resistances stay [].
- Quick Climb / Quick Swim (L7, `BaseSpeed climb|swim = land speed`, predicate Athletics legendary): speed.climb/swim never set. Also Canopy Predator, Rope Runner (BaseSpeed climb, predicated).
Fix: generic `Sense`, `Resistance`, `BaseSpeed` handling for feat rules in recalcMovementSenses/recalcDefenses (heritage machinery `resolveSenses` in ancestryBackgroundEffects.ts exists), with predicate support (`skill:athletics:rank:4`).

### G7. Background rule elements not applied (about 25 backgrounds)
- `Sense`: Feral Child (low-light vision + imprecise scent 30 ft), Magical Experiment: senses stay [].
- `Resistance` + ChoiceSet: Energy Scarred (resistance max(1, level/2) to the chosen energy), Magical Experiment: resistances stay [], no energy choice offered.
- `MartialProficiency`: Sword Scion, Student of Archery (specific weapon + crit spec): weaponProficiencies unchanged.
- `system.build.languages.granted/max`: Isgeri Reclaimer, Osprey Spellcaster, Azlanti Researcher: no extra language (unassigned slots unchanged).
- Brevic Noble (lineage ChoiceSet + six skill rules): no extra skills. Other unoffered ChoiceSets: Mechanical Symbiosis, Toymaker, Conservator, Historical Reenactor, Child of Notoriety, Dedicated Delver, Close Ties, Beast Seeker, Glory Hound, Child of the Polis.
- ChoiceSet:feat (10 backgrounds, e.g. Corpse Stitcher: Risky Surgery or Stitch Flesh; also Dreams of Vengeance, Lost Loved One): Corpse Stitcher ends with no feat; Dreams of Vengeance gets one option automatically without a choice.
- Revenant: negativeHealing not applied (no field).
Fix: keep generic `rules` in `LoadedBackground` (pf2e-loader.ts transformBackground), apply Sense/Resistance/MartialProficiency/languages in ancestryBackgroundEffects.ts + recalc steps; add a background choices map (e.g. `character.backgroundChoices`) with UI reusing the parseFeatChoices-style parsing.

### G8. Minor / uncertain
- Assurance: skill ChoiceSet works (requireTrained), but `SkillProficiency.assuranceRanks` is never written; no assurance value is shown.
- Additional Lore: Lore becomes expert at L3, master L7, legendary L15 (additionalLoreProficiency); not checked against the book text.
- Multilingual: adds slots correctly; chosen language is not auto-added (assigned manually).
- Pet, Pilgrim's Token, Operatic Adventurer (L12 Performance rank + initiative): no diff; low priority.
- Shield Block, Feather Step, Breath Control, Ride: no passive effect (reaction/text) - fine.
- Many skill feats are predicated circumstance FlatModifiers (Natural Medicine, Seasoned, Terrain Expertise...): situational, text only, not flagged.

## Counts
383 general+skill feats audited; 11 produce a sheet diff; of the 372 without diff, about 20 have real missing passive effects (G1-G6), the rest are situational or actions. Backgrounds: 540, 100% skills/feat/lore ok; about 25 with unapplied rules (G7).
