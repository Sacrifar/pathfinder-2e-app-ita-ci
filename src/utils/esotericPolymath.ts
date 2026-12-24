/**
 * Esoteric Polymath Spellbook Utility Functions
 * Handles the Bard's Esoteric Polymath feat spellbook mechanics
 */

import { Character } from '@/types/character';
import { getClassNameById } from '../data/classSpecializations';
import { getSpellById } from '../data/pf2e-loader';
import { getEffectiveFeats } from './featSlotUsage';
import { museMatches } from './bardMuse';

/**
 * Check if a character has the Esoteric Polymath feat
 */
export function hasEsotericPolymath(character: Character): boolean {
    // Check both the name-based ID and the Foundry raw ID for compatibility
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'esoteric-polymath' || feat.featId === '4HZTLPKPteEFsa7n'
    ) || false;
}

/**
 * Check if a character is a Bard with the Polymath muse
 * (prerequisite for Esoteric Polymath)
 */
export function hasPolymathMuse(character: Character): boolean {
    const className = getClassNameById(character.classId);
    if (className !== 'Bard') return false;

    // Check if Polymath muse is selected
    // B725: l'id nei dati e' `muse_polymath` (museMatches accetta anche lo slug nudo)
    return museMatches(character.classSpecializationId, 'polymath');
}

/**
 * Initialize the Esoteric Polymath spellbook when the feat is taken
 * All spells in the character's repertoire are automatically added to the spellbook
 * Preserves manual spells that were already in the book
 */
export function initializeEsotericPolymathSpellbook(character: Character): Character {
    if (!hasEsotericPolymath(character)) {
        // If feat is removed, keep only manual spells, remove automatic ones
        if (character.spellbook?.esotericPolymath) {
            const manualSpells = character.spellbook.esotericPolymath.manualSpells || [];
            const knownSpells = character.spellcasting?.knownSpells || [];

            // Remove automatic spells from repertoire (keep only manual ones)
            const automaticToRemove = knownSpells.filter(spellId => !manualSpells.includes(spellId));

            const updatedCharacter: Character = {
                ...character,
                spellcasting: character.spellcasting ? {
                    ...character.spellcasting,
                    knownSpells: knownSpells.filter(spellId =>
                        manualSpells.includes(spellId) || !automaticToRemove.includes(spellId)
                    ),
                } : undefined,
            };

            // Keep manual spells in repertoire, clear the spellbook
            if (manualSpells.length === 0) {
                const { spellbook, ...rest } = updatedCharacter;
                return {
                    ...rest,
                    spellbook: spellbook?.esotericPolymath ? undefined : spellbook,
                };
            }

            // Keep only manual spells in the book
            return {
                ...updatedCharacter,
                spellbook: {
                    ...updatedCharacter.spellbook,
                    esotericPolymath: {
                        occultSpells: manualSpells,
                        manualSpells: manualSpells,
                        dailyPreparation: null,
                    },
                },
            };
        }
        return character;
    }

    // Get all known spells (the repertoire)
    const knownSpells = character.spellcasting?.knownSpells || [];
    const existingManualSpells = character.spellbook?.esotericPolymath?.manualSpells || [];

    // Merge: all known spells + existing manual spells
    const allSpells = [...new Set([...knownSpells, ...existingManualSpells])];

    return {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                occultSpells: allSpells,
                manualSpells: existingManualSpells,
                dailyPreparation: character.spellbook?.esotericPolymath?.dailyPreparation || null,
            },
        },
    };
}

/**
 * Add a new spell to the Esoteric Polymath spellbook
 * This is called when the Bard learns a new spell via Occultism skill
 * Automatically adds the spell to the repertoire (unless it's a manual spell)
 */
export function addSpellToEsotericPolymathBook(
    character: Character,
    spellId: string,
    isManual: boolean = false
): Character {
    if (!hasEsotericPolymath(character)) {
        return character;
    }

    const occultSpells = character.spellbook?.esotericPolymath?.occultSpells || [];
    const manualSpells = character.spellbook?.esotericPolymath?.manualSpells || [];

    // Don't add duplicates
    if (occultSpells.includes(spellId)) {
        return character;
    }

    let updatedCharacter: Character = {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                ...character.spellbook!.esotericPolymath!,
                occultSpells: [...occultSpells, spellId],
                manualSpells: isManual ? [...manualSpells, spellId] : manualSpells,
            },
        },
    };

    // Automatically add to repertoire (unless it's a manual spell from scroll)
    // Manual spells are added to repertoire separately by user choice
    if (!isManual) {
        const knownSpells = updatedCharacter.spellcasting?.knownSpells || [];
        if (!knownSpells.includes(spellId)) {
            updatedCharacter = {
                ...updatedCharacter,
                spellcasting: {
                    ...updatedCharacter.spellcasting!,
                    knownSpells: [...knownSpells, spellId],
                },
            };
        }
    }

    return updatedCharacter;
}

/**
 * Remove a spell from the Esoteric Polymath spellbook
 * Note: Manual spells (from scrolls) should be removed manually via removeManualSpell
 * This function is for automatic cleanup when feat is removed
 */
export function removeSpellFromEsotericPolymathBook(
    character: Character,
    spellId: string
): Character {
    if (!character.spellbook?.esotericPolymath) {
        return character;
    }

    const manualSpells = character.spellbook.esotericPolymath.manualSpells || [];

    // Don't remove manual spells (they're protected)
    if (manualSpells.includes(spellId)) {
        return character;
    }

    const occultSpells = character.spellbook.esotericPolymath.occultSpells.filter(
        id => id !== spellId
    );

    // If the removed spell was the daily preparation, clear it
    const dailyPreparation =
        character.spellbook.esotericPolymath.dailyPreparation === spellId
            ? null
            : character.spellbook.esotericPolymath.dailyPreparation;

    let updatedCharacter: Character = {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                occultSpells,
                manualSpells,
                dailyPreparation,
            },
        },
    };

    // Also remove from repertoire (if not there for other reasons)
    const knownSpells = updatedCharacter.spellcasting?.knownSpells || [];
    if (knownSpells.includes(spellId)) {
        updatedCharacter = {
            ...updatedCharacter,
            spellcasting: {
                ...updatedCharacter.spellcasting!,
                knownSpells: knownSpells.filter(id => id !== spellId),
            },
        };
    }

    return updatedCharacter;
}

/**
 * Remove a manual spell (from scroll/campaign) from the spellbook
 * This is called when user manually removes a scroll-learned spell
 */
export function removeManualSpellFromEsotericPolymathBook(
    character: Character,
    spellId: string
): Character {
    if (!character.spellbook?.esotericPolymath) {
        return character;
    }

    const manualSpells = character.spellbook.esotericPolymath.manualSpells || [];
    const occultSpells = character.spellbook.esotericPolymath.occultSpells;

    // Remove from both manual spells and occult spells
    const updatedManualSpells = manualSpells.filter(id => id !== spellId);
    const updatedOccultSpells = occultSpells.filter(id => id !== spellId);

    // If the removed spell was the daily preparation, clear it
    const dailyPreparation =
        character.spellbook.esotericPolymath.dailyPreparation === spellId
            ? null
            : character.spellbook.esotericPolymath.dailyPreparation;

    let updatedCharacter: Character = {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                occultSpells: updatedOccultSpells,
                manualSpells: updatedManualSpells,
                dailyPreparation,
            },
        },
    };

    // Also remove from repertoire
    const knownSpells = updatedCharacter.spellcasting?.knownSpells || [];
    if (knownSpells.includes(spellId)) {
        updatedCharacter = {
            ...updatedCharacter,
            spellcasting: {
                ...updatedCharacter.spellcasting!,
                knownSpells: knownSpells.filter(id => id !== spellId),
            },
        };
    }

    return updatedCharacter;
}

/**
 * Check if a spell is a manual spell (from scroll/campaign)
 */
export function isManualSpell(character: Character, spellId: string): boolean {
    const manualSpells = character.spellbook?.esotericPolymath?.manualSpells || [];
    return manualSpells.includes(spellId);
}

/**
 * Set the daily preparation spell for Esoteric Polymath
 * This is called during daily preparations
 *
 * For spontaneous casters, this automatically adds heightened versions
 * of the spell to the repertoire, since signature spells can be cast at any rank.
 */
export function setEsotericPolymathDailyPreparation(
    character: Character,
    spellId: string | null
): Character {
    if (!hasEsotericPolymath(character)) {
        return character;
    }

    // If setting to null, clear the daily preparation and remove heightened versions
    if (spellId === null) {
        const dailyPrep = character.spellbook?.esotericPolymath?.dailyPreparation;

        // If there was a previous daily preparation, remove its heightened versions
        let updatedCharacter: Character = {
            ...character,
            spellbook: {
                ...character.spellbook,
                esotericPolymath: {
                    ...character.spellbook!.esotericPolymath!,
                    dailyPreparation: null,
                },
            },
        };

        if (dailyPrep) {
            updatedCharacter = removeEsotericPolymathHeightenedVersions(updatedCharacter, dailyPrep);
        }

        return updatedCharacter;
    }

    // Validate that the spell is in the spellbook
    const occultSpells = character.spellbook?.esotericPolymath?.occultSpells || [];
    if (!occultSpells.includes(spellId)) {
        return character;
    }

    let updatedCharacter: Character = {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                ...character.spellbook!.esotericPolymath!,
                dailyPreparation: spellId,
            },
        },
    };

    // For spontaneous casters, add heightened versions of the spell
    // This allows the spell to be cast at any available slot level
    const spellcasting = updatedCharacter.spellcasting;
    if (spellcasting && spellcasting.spellcastingType === 'spontaneous') {
        const spell = getSpellById(spellId);

        if (spell) {
            // Remove any previous daily preparation's heightened versions
            const oldDailyPrep = character.spellbook?.esotericPolymath?.dailyPreparation;
            if (oldDailyPrep && oldDailyPrep !== spellId) {
                updatedCharacter = removeEsotericPolymathHeightenedVersions(updatedCharacter, oldDailyPrep);
            }

            // Add heightened versions for all available slot levels above the spell's base rank
            updatedCharacter = addEsotericPolymathHeightenedVersions(updatedCharacter, spellId, spell.rank);
        }
    }

    return updatedCharacter;
}

/**
 * Add heightened versions of an Esoteric Polymath daily preparation spell
 * This allows the spell to be cast at any available slot level
 */
function addEsotericPolymathHeightenedVersions(
    character: Character,
    spellId: string,
    baseRank: number
): Character {
    const spellcasting = character.spellcasting;
    if (!spellcasting) return character;

    const spellSlots = spellcasting.spellSlots || {};
    const characterLevel = character.level || 1;

    // Find all slot levels above the spell's base rank
    const availableLevels = Object.keys(spellSlots)
        .map(Number)
        .filter(level => level > baseRank && level <= characterLevel)
        .sort((a, b) => a - b);

    if (availableLevels.length === 0) {
        return character;
    }

    // Add heightened versions for these levels
    const newHeightenedSpells = availableLevels.map(level => ({
        spellId,
        heightenedLevel: level,
    }));

    // Filter out any existing heightened versions for this spell
    const existingHeightened = spellcasting.heightenedSpells || [];
    const filteredHeightened = existingHeightened.filter(
        h => h.spellId !== spellId || !h._esotericPolymath
    );

    return {
        ...character,
        spellcasting: {
            ...spellcasting,
            heightenedSpells: [
                ...filteredHeightened,
                ...newHeightenedSpells.map(h => ({ ...h, _esotericPolymath: true })),
            ],
        },
    };
}

/**
 * Remove heightened versions that were added by Esoteric Polymath
 */
function removeEsotericPolymathHeightenedVersions(
    character: Character,
    spellId: string
): Character {
    const spellcasting = character.spellcasting;
    if (!spellcasting) return character;

    const existingHeightened = spellcasting.heightenedSpells || [];
    const filteredHeightened = existingHeightened.filter(
        h => !(h.spellId === spellId && h._esotericPolymath)
    );

    return {
        ...character,
        spellcasting: {
            ...spellcasting,
            heightenedSpells: filteredHeightened,
        },
    };
}

/**
 * Check if a spell is the current Esoteric Polymath daily preparation
 */
export function isEsotericPolymathDailyPreparation(
    character: Character,
    spellId: string
): boolean {
    return character.spellbook?.esotericPolymath?.dailyPreparation === spellId;
}

/**
 * Check if a spell can be cast as a signature spell due to Esoteric Polymath
 * (i.e., it's the daily preparation and is in the repertoire)
 */
export function canCastAsSignatureFromEsotericPolymath(
    character: Character,
    spellId: string
): boolean {
    if (!hasEsotericPolymath(character)) {
        return false;
    }

    const dailyPreparation = character.spellbook?.esotericPolymath?.dailyPreparation;
    if (!dailyPreparation || dailyPreparation !== spellId) {
        return false;
    }

    // Check if the spell is in the repertoire (known spells)
    const knownSpells = character.spellcasting?.knownSpells || [];
    return knownSpells.includes(spellId);
}

/**
 * Check if a spell can be cast as if it were in the repertoire
 * (i.e., it's the daily preparation and is NOT in the repertoire)
 */
export function canCastAsInRepertoireFromEsotericPolymath(
    character: Character,
    spellId: string
): boolean {
    if (!hasEsotericPolymath(character)) {
        return false;
    }

    const dailyPreparation = character.spellbook?.esotericPolymath?.dailyPreparation;
    if (!dailyPreparation || dailyPreparation !== spellId) {
        return false;
    }

    // Check if the spell is NOT in the repertoire
    const knownSpells = character.spellcasting?.knownSpells || [];
    return !knownSpells.includes(spellId);
}

/**
 * Get all available spells for the Esoteric Polymath daily preparation
 * Returns all spells in the spellbook with their details
 */
export function getEsotericPolymathAvailableSpells(character: Character) {
    if (!hasEsotericPolymath(character)) {
        return [];
    }

    const occultSpells = character.spellbook?.esotericPolymath?.occultSpells || [];
    const knownSpells = character.spellcasting?.knownSpells || [];

    return occultSpells
        .map(spellId => {
            const spell = getSpellById(spellId);
            if (!spell) return null;

            const isInRepertoire = knownSpells.includes(spellId);
            const isDailyPreparation =
                character.spellbook?.esotericPolymath?.dailyPreparation === spellId;

            return {
                spell,
                isInRepertoire,
                isDailyPreparation,
                effect: isInRepertoire
                    ? 'esotericPolymath.inRepertoire'
                    : 'esotericPolymath.notInRepertoire',
            };
        })
        .filter((item): item is NonNullable<typeof item> => item !== null);
}

/**
 * Synchronize the Esoteric Polymath spellbook with the character's repertoire
 * Called when a spell is learned or forgotten
 */
export function syncEsotericPolymathSpellbook(character: Character): Character {
    if (!hasEsotericPolymath(character)) {
        return character;
    }

    const knownSpells = character.spellcasting?.knownSpells || [];
    const occultSpells = character.spellbook?.esotericPolymath?.occultSpells || [];

    // Add all known spells to the spellbook (but don't remove spells that were manually added)
    const updatedOccultSpells = [...new Set([...occultSpells, ...knownSpells])];

    return {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                ...character.spellbook!.esotericPolymath!,
                occultSpells: updatedOccultSpells,
            },
        },
    };
}

/**
 * Reset daily preparation (called during daily preparations)
 */
export function resetEsotericPolymathDailyPreparation(character: Character): Character {
    if (!hasEsotericPolymath(character)) {
        return character;
    }

    return {
        ...character,
        spellbook: {
            ...character.spellbook,
            esotericPolymath: {
                ...character.spellbook!.esotericPolymath!,
                dailyPreparation: null,
            },
        },
    };
}

/**
 * Get the effective signature spells including the Esoteric Polymath daily preparation
 */
export function getEffectiveSignatureSpells(character: Character): string[] {
    const baseSignatureSpells = character.spellcasting?.signatureSpells || [];

    if (!hasEsotericPolymath(character)) {
        return baseSignatureSpells;
    }

    const dailyPreparation = character.spellbook?.esotericPolymath?.dailyPreparation;
    if (!dailyPreparation) {
        return baseSignatureSpells;
    }

    // Only add the daily preparation if it's in the repertoire
    const knownSpells = character.spellcasting?.knownSpells || [];
    if (knownSpells.includes(dailyPreparation)) {
        return [...baseSignatureSpells, dailyPreparation];
    }

    return baseSignatureSpells;
}

/**
 * Get the effective repertoire including the Esoteric Polymath daily preparation
 */
export function getEffectiveRepertoire(character: Character): string[] {
    const baseRepertoire = character.spellcasting?.knownSpells || [];

    if (!hasEsotericPolymath(character)) {
        return baseRepertoire;
    }

    const dailyPreparation = character.spellbook?.esotericPolymath?.dailyPreparation;
    if (!dailyPreparation) {
        return baseRepertoire;
    }

    // Only add the daily preparation if it's NOT in the repertoire
    if (!baseRepertoire.includes(dailyPreparation)) {
        return [...baseRepertoire, dailyPreparation];
    }

    return baseRepertoire;
}
