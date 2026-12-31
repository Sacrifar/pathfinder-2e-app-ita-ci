import { migrateCharacter } from '../types/character';
import type { Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { fixStoredManualMaxHp } from './recalcDefenses';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { recalculateDedicationTracking, reconcileDedicationTracking, migrateFeatIds } from './archetypeDedication';
import { addMissingRepeatableGrants } from './featSelection';
import { dropRepeatedGrants } from './grantOwnership';
import { restoreCorrectedShields } from './shieldStats';
import { syncBlessedShieldHp } from './blessedShieldHp';
import { restoreHardlightHp } from './hardlightBuckler';
import { adoptLegacyBackgroundGrant } from './backgroundItemFeats';

/**
 * Passi con cui la scheda prepara un personaggio letto da localStorage / import / cloud (CharacterSheetPage) o che riceve un dono (sessionGiftDelivery).
 * È l'unico punto che corregge le schede salvate da una versione vecchia: chi ricalcola una scheda salvata passa da qui, non da `recalculateCharacter`.
 */
export const prepareStoredCharacter = (found: Character): Character => {
    let migrated = migrateCharacter(found);
    // A legacy sheet without a creation date must not acquire a different timestamp
    // each time the same original is read from disk or received from the cloud.
    if (typeof found?.createdAt !== 'string') migrated.createdAt = '';

    // Migrate old UUID-based feat IDs to new name-based IDs
    // This ensures feats display with proper names instead of UUIDs
    migrated = adoptLegacyBackgroundGrant(migrateFeatIds(migrated));

    // NOTE: no silent default specialization: the sidebar shows "Not Selected" until the user chooses one
    // (auto-assigning the first option made e.g. Rogue show Eldritch Trickster in the modal only).

    // Recalculate archetype dedication tracking for existing characters
    // This ensures the dedication constraint works for characters created before this feature
    if (!migrated.archetypeDedications || Object.keys(migrated.archetypeDedications).length === 0) {
        migrated = recalculateDedicationTracking(migrated);
    } else {
        // Dedications granted by other feats (Multitalented) saved before the tracking followed grants
        migrated = reconcileDedicationTracking(migrated);
    }

    // ALWAYS recalculate character on load to ensure saves, perception, and HP are correct
    // This handles cases where the character was saved before the recalculation system was implemented
    // Reset saves/perception to force recalculation from current class/feats
    migrated.saves = {
        fortitude: 'trained',
        reflex: 'trained',
        will: 'trained'
    };
    migrated.perception = 'trained';

    // Initialize spellcasting first so recalculation (patron tradition, granted spells) has the final say
    const restored = restoreHardlightHp(restoreCorrectedShields(fixStoredManualMaxHp(migrated)));
    migrated = recalculateCharacter(initializeSpellcastingForClass(syncBlessedShieldHp(restored, true)));
    // Recover skipped grants after recalculation, including those hidden by future manual picks.
    const completed = addMissingRepeatableGrants(dropRepeatedGrants(migrated), true);
    const prepared = completed === migrated ? migrated : recalculateCharacter(completed);
    // A class or dedication can create the main casting block after migrateCharacter.
    // Give it the same empty lists now, so the next opening won't change the save.
    const sc = prepared.spellcasting;
    if (!sc || (sc.focusSpells && sc.rituals && sc.signatureSpells && sc.heightenedSpells)) return prepared;
    return { ...prepared, spellcasting: {
        ...sc,
        focusSpells: sc.focusSpells ?? [],
        rituals: sc.rituals ?? [],
        signatureSpells: sc.signatureSpells ?? [],
        heightenedSpells: sc.heightenedSpells ?? [],
    } };
};
