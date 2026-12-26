/**
 * Character Recalculation System
 *
 * This system recalculates all character statistics from scratch based on:
 * - Base attributes (ancestry, background, class, level)
 * - Active feats
 * - Active choices
 *
 * IMPORTANT: BUILDER vs CHARACTER SHEET MODE
 * ===========================================
 * The sidebar functions as BOTH a character builder AND a character sheet:
 *
 * BUILDER MODE (retraining enabled):
 * - Users can change level up/down to retrain choices
 * - ALL selections (feats, choices, boosts) MUST persist regardless of current level
 * - recalculateCharacter() applies ONLY effects valid at current level
 * - Choices remain in character data even if their level > character.level
 *
 * CHARACTER SHEET MODE (view-only):
 * - Shows only active effects at current level
 * - Same recalculation logic, just without UI for retraining
 *
 * KEY PRINCIPLE: Never remove data when level decreases!
 * - Feats at level 10 stay in character.feats when going to level 5
 * - Choices at level 10 stay when going to level 5
 * - recalculateCharacter() will simply not apply their effects
 *
 * This ensures proper support for retraining - when anything changes,
 * all dependent values are correctly recalculated.
 */

import { pruneBloodragerDrained, pruneHarvestBloodToggle } from './bloodragerSpellFeatures';
import { pruneOrphanedToggles } from './activeRules';
import { Character, normalizeFeatEntries } from '../types';
import { dropRemovedDedicationChoices, migrateFeatPlanChoices } from './featChoiceMigration';
import { backgrounds } from '../data';
import { applySubfeaturesProficiencies } from './featChoices';
import { getInvalidAncestryFeats, getSetAsideFeats } from './ignoredFeats';
import { applyPsychicMindKeyAbility } from './characterChoices';
import { ensureEldritchTricksterDedication } from './rogueEldritchTrickster';
import { ensureClassArchetypeDedication } from './classArchetypeDedication';
import { pruneGrantedDedicationTracking, reconcileDedicationTracking } from './archetypeDedication';
import { ensureRogueGrantedFeats } from './rogueGrantedFeats';
import { ensureSpecializationGrantedFeats } from './specializationGrantedFeats';
import { ensureSecondaryClassGrantedFeats } from './secondaryClassGrantedFeats';
import { mergeArmorProficiencies, mergeSavesAndPerception, mergeWeaponProficiencies, refreshSecondClassDCAbility, secondClassDCEntries, withSecondClass } from './secondClassStats';
import { isProjection } from './projectionMark';
import { ensureBackgroundSkillFeat, type BackgroundSkillGrantSource } from './backgroundSkillFeat';
import { ensureOriginGrantedFeats } from './originGrants';
import { completeFeatGrants } from './grantOwnership';
import { ensureOriginFeatPresets } from './originFeatPresets';
import { ensureBackgroundItemFeats } from './backgroundItemFeats';
import { ensureClassSpellFeats, processClassSpellExtras } from './classSpellExtras';
import { applyReanimatorRitual } from './reanimator';
import { applySorcererFreeCasts, applyAncestralMage, applySorcererEvolutionSpells } from './sorcererEvolutions';
import { applyDeepLoreEffects } from './deepLore';
import { reconcileEsotericPolymath } from './esotericPolymath';
import { recalculateAbilityScores, recalculateSkills, type SkillBaselines } from './recalcAbilitiesSkills';
import { applyExemplarImmanenceBuffs, ensureExemplarShieldBlock, ensureExemplarLeapFeats } from './exemplarImmanence';
import { recalculateHP, recalculateResistances, recalculateClassDC, recalculateSpellcastingProficiency, recalculateSavesAndPerception, initializeArmorProficiency, syncArmorClassProficiency, initializeWeaponProficiency } from './recalcDefenses';
import { applyGeneralFeatEffects } from './generalFeatEffects';
import { applyOracleCurseBuffs, applyOracleCurseWeaknesses } from './oracleCurseEffects';
import { ensureWarriorOfLegendFeat, applyWarriorOfLegendWeakness } from './fighterWarriorOfLegend';
import { applyBardStudiousCapacity } from './bardFeatEffects';
import { applyOracleResources } from './oracleExtras';
import { applyWizardBondResources } from './wizardBond';
import { resourceSourcePlan } from './resourceSourcePlan';
import { recalculateOracleCurse } from './oracleCurse';
import { ensureOracleMysteryFeat } from './oracleMysteryFeat';
import { ensureFuryBonusFeat } from './barbarianFuryFeat';
import { ensureRunesmithGrantedFeats } from './runesmithGrantedFeats';
import { ensureHellknightOrderFeats } from './hellknightOrderBenefits';
import { ensureDomainInitiateGrants } from './archetypeDomainFeats';
import { recalculateSpeed, recalculateSenses, recalculateLanguages } from './recalcMovementSenses';
import { applyPhysicalMutagenBuffs } from './alchemistPhysicalMutagens';
import { processFeatFlatModifiers, processEquipmentBonuses, processClassFeatureFlatModifiers, resetItemDailyUses } from './recalcModifiers';
import { processEffectBonuses } from './recalcEffects';
import { applyAdjustModifierBuffs, applyConditionPenaltyRelief } from './adjustModifierRules';
import { processApparitionSpellcasting } from './animistApparitionCasting';
import { processSecondaryClassSpellcasting } from './secondaryClassSpellcasting';
import { distinguishInnateCopies, prepareSpellGrants, addItemSpells, migratePreparedSlotsStep, processDedicationSpellcasting, processInnateSpells, processDevotionSpells, updateFocusPool } from './recalcSpells';
import { ensureCommanderShieldBlock } from './commanderSimpleFeats';
import { applyCustomAbilityModifiers, applyCustomProficiencies, applyCustomBuffs, applyCustomDefenseAndSenses, applyCustomSpellEffects, applyCustomSpellProficiency } from './customEffects';
import { applyExtraAbilityIncreases } from './customSlots';
import { ensureDruidGrants, ensureVerdantSeed, shelveVerdantSeed } from './druidGaps';
import { ensureClassFeatureFeats } from './classFeatureGrantedFeats';
import { syncTemporaryFeats } from './fighterCombatFlexibility';
import { ensureThaumaturgeShieldBlock } from './thaumaturgeImplement';
import { applyBaseRunesToEquipment } from './baseRunes';
import { reconcileHardlightBarrier } from './hardlightBuckler';
import { syncShieldHpAfterBaseRunes } from './defenseEquip';
import { markCorrectedShields } from './shieldStats';
import { syncBlessedShieldHp } from './blessedShieldHp';
import { dropTakeCoverWhenLowered } from './itemToggleStats';
import { dropAllyOffersWithoutShield } from './allyOffers';
import { activeEquipment, applyGrantedArmorAlterations, syncGrantedItems } from './grantedItems';
import './grantedConditions'; // registers the conditions granted by GrantItem rules in getEffectiveConditions (lotto F3)
import { isInactiveArchetypeFeat, separateFeatEntries } from './featSlotUsage';
import { reconcileRageTempHp } from './rageTempHp';
import { reconcileEffectTempHp } from './tempHpFromEffect';
import { hasActiveRageState, isKnockedOut, stopRaging } from './barbarianRage';

// Recalculation steps live in per-step modules, re-exported so importers are unchanged
export * from './recalcAbilitiesSkills';
export * from './recalcDefenses';
export * from './recalcMovementSenses';
export * from './recalcModifiers';
export * from './recalcSpells';
export * from './recalcEffects';

/**
 * Recalculate ALL character data from scratch
 * This is the main entry point for character recalculation
 */
export function recalculateCharacter(rawCharacter: Character, { skillBaselines, grantsResolved }: {
    skillBaselines?: SkillBaselines;
    /** A choice preview has already isolated its grants. Replaying their sources would restore the competing copy. */
    grantsResolved?: boolean;
} = {}): Character {
    // Dual Class: a projection of the second class (its class modal, its spells tab) is not recalculated as a character; the host
    // recalculates the character after writing the projection back (projectionMark.ts)
    if (isProjection(rawCharacter)) return rawCharacter;
    if (grantsResolved) return recalculatePreparedPlan(rawCharacter, skillBaselines);
    // Take Cover with a tower shield only lasts while the shield is raised
    // A feat entry whose `choices` is not an array (imported or old sheet: `{}`) is read as an array everywhere below
    // Old saves still identify repeatable innates by their slot before a Dedication moves it.
    const normalized = distinguishInnateCopies(normalizeFeatEntries(rawCharacter));
    const entries = separateFeatEntries(normalized.feats ?? []);
    const inputCharacter = dropAllyOffersWithoutShield(dropTakeCoverWhenLowered(
        entries === normalized.feats ? normalized : { ...normalized, feats: entries },
    ));
    // Skill-dependent background feat (Martial Disciple: Cat Fall / Quick Jump)
    // Feats granted by the heritage / background rules and their choices (Ambitious Human: Fleet)
    // The background's own feats come AFTER the origin grants are rebuilt: a copy of a heritage just changed must not count as owned
    // Fighter Combat Flexibility: the chosen daily feats are mirrored into character.feats (only the slots the level allows)
    // The feats of the class features come right BEFORE that mirror, which is rewritten at the end of the list every time:
    // added after it, they would change the order of the entries at the second recalculation (B723: the sheet must settle at once)
    // The feat of the background's skill pick comes after the heritage and background rules: their copy of the same feat covers it
    // Dual Class: the second class's specialization / doctrine grants (second-class: tags) come after every first-class grant
    // (a copy the first class grants covers them) and before the mirror, like the class feature feats
    // Hellknight order benefits (Order Training and the like): after the other grants, before the mirror; then the Domain
    // Initiate that Dedication to the Five and the other restricted-domain feats give
    const prepared = syncTemporaryFeats(ensureDomainInitiateGrants(ensureHellknightOrderFeats(ensureSecondaryClassGrantedFeats(ensureClassFeatureFeats(pruneGrantedDedicationTracking(reconcileDedicationTracking(ensureFuryBonusFeat(ensureOracleMysteryFeat(ensureOriginFeatPresets(ensureBackgroundItemFeats(migrateFeatPlanChoices(ensureBackgroundSkillFeat(ensureOriginGrantedFeats(ensureRogueGrantedFeats(ensureSpecializationGrantedFeats(ensureClassArchetypeDedication(ensureEldritchTricksterDedication(ensureRunesmithGrantedFeats(inputCharacter)))))), backgrounds as unknown as BackgroundSkillGrantSource[])))))))))))));
    // Feats of a previous ancestry stay in character.feats (builder invariant) but must not
    // apply any effect: compute on a view without them, then restore the full list.
    // Same for hand-picked archetype-slot feats (and what they grant) while Free Archetype is off: shown as "Inactive", no effect,
    // and for extra copies. The views that compute ranks or scores on their own use the same list (withValidFeats)
    // Include grants added above. The active view and the full plan must use the same identities.
    const automatic = ensureDruidGrants(ensureThaumaturgeShieldBlock(ensureCommanderShieldBlock(ensureExemplarLeapFeats(ensureExemplarShieldBlock(prepared)))));
    const classGrants = ensureWarriorOfLegendFeat(ensureClassSpellFeats(automatic));
    const grants = completeFeatGrants(classGrants, inputCharacter.feats);
    // Keep the temporary mirror last even when opening a save restored a permanent grant.
    const completed = grants === automatic ? grants : syncTemporaryFeats(grants);
    const plan = dropRemovedDedicationChoices(completed.feats === inputCharacter.feats ? completed
        : reconcileDedicationTracking(distinguishInnateCopies(completed)));
    return recalculatePreparedPlan(plan, skillBaselines);
}

function recalculatePreparedPlan(plan: Character, skillBaselines?: SkillBaselines): Character {
    const invalidFeats = getSetAsideFeats(plan);
    // Items granted by feats / heritage / background (Clan Pistol, Orc Warmask, Tough Skin): granted once, kept inactive below the level
    const character = shelveVerdantSeed(applyGrantedArmorAlterations(syncGrantedItems(plan, invalidFeats)), invalidFeats);
    // Inactive granted items keep their state but take no part in the recalculation: same view trick as the invalid feats
    const inactiveItems = (character.equipment || []).filter(e => e.grantedInactive);
    // The inactive entries go back where they were (index in the original inventory), not at the tail
    const originalOrder = character.equipment || [];
    const restoreInactive = (c: Character): Character => {
        if (inactiveItems.length === 0) return c;
        const merged = [...(c.equipment || [])];
        originalOrder.forEach((e, index) => { if (e.grantedInactive) merged.splice(Math.min(index, merged.length), 0, e); });
        return { ...c, equipment: merged };
    };
    const view: Character = inactiveItems.length > 0 ? { ...character, equipment: activeEquipment(character.equipment) } : character;
    if (invalidFeats.length > 0) {
        const effectiveFeats = (view.feats || []).filter(f => !invalidFeats.includes(f));
        const result = recalculateCharacterInner({ ...view, feats: effectiveFeats }, skillBaselines, character);
        // The set-aside entries go back where they were (original index), not at the tail: slot order is positional
        const mergedFeats = [...(result.feats || [])];
        (view.feats || []).forEach((f, index) => { if (invalidFeats.includes(f)) mergedFeats.splice(Math.min(index, mergedFeats.length), 0, f); });
        return restoreInactive({
            ...result,
            feats: result.feats === effectiveFeats ? view.feats : mergedFeats,
        });
    }
    return restoreInactive(recalculateCharacterInner(view, skillBaselines, inactiveItems.length ? character : undefined));
}

/**
 * Ancestry feats whose ancestry no longer matches the character's ancestry/heritage.
 * They are kept in character.feats but flagged invalid and ignored by recalculation.
 */
export { getInvalidAncestryFeats };

/**
 * Archetype-slot feats the sheet shows as "Inactive" (hand-picked with Free Archetype off, or granted by one): kept in
 * character.feats (turning the variant back on restores them) but ignored by recalculation, like feats above the level.
 */
export function getInactiveArchetypeFeats(character: Character): NonNullable<Character['feats']> {
    // (with Free Archetype on, the second class's grants with Dual Class off are still set aside: isInactiveArchetypeFeat)
    if (!character.feats) return [];
    return character.feats.filter(f => isInactiveArchetypeFeat(character, f));
}

function recalculateCharacterInner(character: Character, skillBaselines?: SkillBaselines, fullPlan?: Character): Character {
    let updated = { ...character };
    // «Rage lasts for 1 minute, until you fall unconscious…»: Unconscious or Dying ends it, before any rule reads the Rage
    if (hasActiveRageState(updated) && isKnockedOut(updated)) updated = stopRaging(updated);
    // Stored toggles whose requirement ended outside the situational panel (rage stopped from its button / expiry, condition removed from the bar,
    // Panache lost): off before any rule reads them, so they don't come back on at the next rage
    updated = pruneOrphanedToggles(updated);
    // Repair raw slugs like 'deity-(cleric)' stored by older GrantItem handling
    if (updated.feats?.some(f => /[()]/.test(f.featId))) {
        updated.feats = updated.feats.map(f => /[()]/.test(f.featId) ? { ...f, featId: f.featId.replace(/[()]/g, '') } : f);
    }

    // Shields with corrected numbers (Worldscale Shield): their HP already count against them. Older sheets are corrected on opening (prepareStoredCharacter)
    updated = markCorrectedShields(updated);
    // Specific weapons/armor ship with their runes (Blood Red Bludgeon +1 striking, Percher's Jacket +1): merged once on the inventory entry
    const withRunes = applyBaseRunesToEquipment(updated.equipment);
    if (withRunes && withRunes !== updated.equipment) {
        const beforeRunes = updated;
        updated = syncShieldHpAfterBaseRunes(beforeRunes, { ...updated, equipment: withRunes });
    }
    // Hardlight Buckler: the temporary shield ends with its bracelet (taken off, swapped for another shield...)
    updated = reconcileHardlightBarrier(syncBlessedShieldHp(updated));

    // Recalculate in dependency order
    updated = applyCustomAbilityModifiers(applyExtraAbilityIncreases(recalculateAbilityScores(updated))); // Custom slots: manual modifier increases; Custom Pack: Ability Modifier effects
    updated = recalculateSkills(updated, { baselines: skillBaselines });
    // Dual Class (GMG p. 192): saves, Perception, armor and weapons also from the second class, the higher rank of each (secondClassStats)
    updated = withSecondClass(updated, recalculateSavesAndPerception, mergeSavesAndPerception); // Recalculate saves and perception from feats and class
    updated = withSecondClass(updated, initializeArmorProficiency, mergeArmorProficiencies); // Initialize base class armor proficiencies
    updated = withSecondClass(updated, initializeWeaponProficiency, mergeWeaponProficiencies); // Initialize base class weapon proficiencies
    updated = recalculateClassDC(updated); // Class DC rank + key attribute from the class progression
    updated = recalculateSpellcastingProficiency(updated, true); // Spell attack/DC rank from the class progression (B417: a Monk without qi spells starts from the neutral base)
    // Archetype class DCs are rebuilt from the feats below (never accumulate stale ranks); the second class's own class DC (Dual Class)
    // is a class DC of its own, with its key attribute, not a higher rank of the first class's
    updated.classDCs = secondClassDCEntries(updated, recalculateClassDC);
    updated = applySubfeaturesProficiencies(updated); // Apply feat proficiencies (armor, weapons, class DC)
    updated = applyCustomProficiencies(updated); // Custom Pack: Set Proficiency / trained skill effects
    updated = ensureVerdantSeed(updated, fullPlan); // Verdant Weapon: il seme nell'inventario (dopo le competenze sulle armi, mai quelle in ingresso)
    updated = syncArmorClassProficiency(updated); // B385: la CA usa anche i gradi di armatura concessi da dediche/talenti/effetti custom
    updated = recalculateHP(reconcileRageTempHp(reconcileEffectTempHp(updated)), fullPlan); // Whose the temporary HP are is settled first (and again at the end)
    updated = recalculateOracleCurse(applyOracleCurseBuffs(updated)); // Oracle: curse buffs (penalties, Speed) from the Cursebound value; state kept in range
    updated = applyPhysicalMutagenBuffs(updated); // Alchemist physical mutagens (toggles): item bonuses/penalties and Speed, before the Speed step
    updated = applyExemplarImmanenceBuffs(updated); // Exemplar: immanenza dell'ikon con la scintilla (bonus di stato/circostanza, Speed), prima del passo Speed
    updated = recalculateSpeed(updated);
    updated = recalculateSenses(updated);
    updated = recalculateLanguages(updated);
    updated = applyGeneralFeatEffects(updated); // Dying limit, recovery DC, rest healing, investiture limit, void healing
    updated = recalculateResistances(updated); // Resistance/Weakness/Immunity/FastHealing rules + armor resistance runes (manual entries kept)
    updated = applyOracleCurseWeaknesses(updated); // Oracle: curse weaknesses
    updated = applyWarriorOfLegendWeakness(updated); // Diehard is already in the plan. Weakness follows resistances.
    updated = applyCustomDefenseAndSenses(updated); // Custom Pack: resistances, weaknesses, senses (its languages: recalculateLanguages)
    updated = processFeatFlatModifiers(updated); // Process FlatModifier rules from feats (e.g., Incredible Initiative)
    updated = processEquipmentBonuses(updated); // Process FlatModifier rules from equipment
    updated = processClassFeatureFlatModifiers(updated); // FlatModifier rules of rule-driven class features (Overdrive modifications, gate junctions)
    updated = processEffectBonuses(updated); // FlatModifier rules of the effects switched on from the effect library (Protection, Heroism, elixirs)
    updated = applyAdjustModifierBuffs(updated); // AdjustModifier of feats/items/heritages (decided by the sheet) on the buffs with the same slug (lotto E3)
    updated = applyConditionPenaltyRelief(updated); // AdjustModifier `penalty:slug:<condition>`: Sanguine Tenacity, Svetocher, No Stranger to Death
    updated = applyCustomBuffs(updated); // Custom Pack: typed bonuses (conditional ones are optional roll modifiers)
    updated = prepareSpellGrants(updated); // Start with the player's book, without last pass's item grants
    updated = processClassSpellExtras(updated, true); // Feat grants were already settled on the complete plan
    updated = processDedicationSpellcasting(updated); // Spell slots/tradition from caster archetype dedications
    updated = processApparitionSpellcasting(updated); // Animist apparition entry + True Channel Spell slot
    updated = migratePreparedSlotsStep(updated); // QA 2.2: legacy prepared casters get slot-by-slot preparation
    updated = processSecondaryClassSpellcasting(updated); // Dual Class: the second class's own slots / spells / rank, separate block (focus spells into the shared list)
    // Class counters of the Resources panel, once the block of either class is built: a Wizard's follow its spell ranks and proficiency
    const sourcePlan = () => resourceSourcePlan(updated, fullPlan ?? updated); // Read only when a counter with spent uses lost its source
    updated = applyWizardBondResources(updated, sourcePlan); // Built above for a first-class Wizard: here they leave whoever changed class
    updated = applySorcererFreeCasts(updated, sourcePlan); // Greater Vital/Physical Evolution, Bloodline Conduit: risorse dei lanci gratuiti
    updated = applyBardStudiousCapacity(updated, sourcePlan); // Bard: Studious Capacity (1/day)
    updated = applyOracleResources(updated, sourcePlan); // Oracle: Forestall Curse (1/day), Divine Effusion (2/day free casts)
    updated = refreshSecondClassDCAbility(updated, recalculateClassDC); // Dual Class: the Psychic's class DC attribute comes from the block just built
    updated = processInnateSpells(updated, fullPlan); // Inactive sources count only for retaining spent uses
    updated = applyAncestralMage(updated); // Ancestral Mage: gli incantesimi innati di ascendenza entrano nel repertorio (dopo gli innati)
    updated = applySorcererEvolutionSpells(updated); // Arcane/Occult Evolution: incantesimo del giorno scelto, aggiunto al repertorio se non c'e'
    updated = applyDeepLoreEffects(updated); // Apply Deep Lore (extra spells to repertoire)
    updated = addItemSpells(updated); // Only after every source of repertoire spells has had its turn
    updated = processDevotionSpells(updated); // Add devotion spells from archetype dedications
    updated = applyReanimatorRitual(updated); // Reanimator, Macabre Virtuoso: Create Undead fra i rituali (dopo i privilegi di classe)
    updated = reconcileEsotericPolymath(updated, () => applyDeepLoreEffects(sourcePlan()));
    updated = updateFocusPool(updated, fullPlan); // Update focus pool for all characters
    updated = applyCustomSpellEffects(updated, character); // Custom Pack focus spells (points and innate uses handled above)
    updated = recalculateSpellcastingProficiency(updated); // Again: updateFocusPool may have just created `spellcasting` (Champion, Monk, Ranger)
    updated = applyCustomSpellProficiency(updated); // Custom Pack: Set Proficiency spell attack / spell DC (after the class progression)
    updated = resetItemDailyUses(updated); // Reset daily uses for spell-granting items
    updated = applyPsychicMindKeyAbility(updated); // Spellcasting may be created/overwritten by the steps above
    updated = pruneHarvestBloodToggle(updated); // Harvest Blood: spento se il repertorio Bloodrager non c'e' piu' (cambio istinto)
    updated = pruneBloodragerDrained(updated); // Drained dei lanci Bloodrager: tolto se il repertorio non c'e' piu'
    updated = reconcileEffectTempHp(updated); // PF temporanei di un effetto: finiscono con lui (in qualunque modo sia uscito dalla scheda)
    updated = reconcileRageTempHp(updated); // Furia: quanti PF temporanei restano suoi (danni subiti, o un'altra fonte che li ha superati)

    return updated;
}
