import { Character, CharacterFeat } from '../types';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { getAllKineticistJunctionGrantedFeats } from '../data/classFeatures';
import { recalculateCharacter } from './characterRecalculator';
import { isInactiveSecondClassGrant } from './featSlotUsage';

export interface KineticistJunctionSelection {
    choice: 'expand_the_portal' | 'fork_the_path';
    junctionIds?: string[];
    newElementGateId?: string;
    newElementImpulseId?: string;
    skillChoice?: string;
}

/**
 * Applies a Kineticist junction choice (Expand the Portal / Fork the Path) at a level:
 * swaps impulses when the choice changes, records the junction (with its gate for Expand the Portal),
 * adds the Fork the Path impulse and syncs the feats granted by skill junctions.
 */
export function applyKineticistJunctionSelection(
    character: Character,
    level: number,
    junctionData: KineticistJunctionSelection
): Character {
    // Debug log
    console.log('[Kineticist Junction] Saving junction data at level', level, ':', junctionData);
    console.log('[Kineticist Junction] Current character.kineticistJunctions:', character.kineticistJunctions);

    // Check if there was a previous selection at this level
    const previousJunction = character.kineticistJunctions?.[level];
    const wasForkThePath = previousJunction?.choice === 'fork_the_path';
    const wasExpandThePortal = previousJunction?.choice === 'expand_the_portal';
    console.log('[Kineticist Junction] previousJunction:', previousJunction);
    console.log('[Kineticist Junction] wasForkThePath:', wasForkThePath, 'wasExpandThePortal:', wasExpandThePortal);

    // Remove impulses from this level if changing choice
    let updatedFeats = character.feats;
    if ((wasForkThePath && junctionData.choice === 'expand_the_portal') ||
        (wasExpandThePortal && junctionData.choice === 'fork_the_path')) {

        console.log('[Kineticist Junction] Choice changed, removing old impulses...');
        // Get all feats to check which ones are impulses

        // Remove all impulse feats at this level by checking the feat data
        updatedFeats = character.feats.filter(f => {
            if (f.level !== level || f.source !== 'class') {
                return true; // Keep feats not at this level
            }

            // Check if this feat is an impulse by looking at the feat data
            const featData = getFeatById(f.featId);
            if (featData && featData.traits.includes('impulse')) {
                console.log('[Kineticist Junction] Removing impulse:', featData.name);
                return false; // Remove this impulse
            }

            return true; // Keep non-impulse feats
        });

        console.log('[Kineticist Junction] Removed old impulses from level', level);
    }

    // Add gateId to junctionData for Expand the Portal
    // Extract from junctionIds (e.g., "air_gate_skill_junction" -> "air-gate")
    type JunctionDataWithGateId = typeof junctionData & { gateId?: string };
    const junctionDataWithGateId: JunctionDataWithGateId = { ...junctionData };
    if (junctionData.choice === 'expand_the_portal' && junctionData.junctionIds && junctionData.junctionIds.length > 0) {
        const firstJunctionId = junctionData.junctionIds[0];
        // Extract element from junctionId (e.g., "air_gate_skill_junction" -> "air")
        const element = firstJunctionId.split('_')[0];
        // Map element to gate ID
        const gateIdMap: Record<string, string> = {
            'air': 'X11Y3T1IzmtNqGMV', // Air Gate
            'earth': 'dEm00L1XFXFCH2wS', // Earth Gate
            'fire': 'PfeDtJBJdUun0THS', // Fire Gate
            'metal': '21JjdNW0RQ2LfaH3', // Metal Gate
            'water': 'MvunDFH8Karxee0t', // Water Gate
            'wood': '8X8db58vKx21L0Dr', // Wood Gate
        };
        junctionDataWithGateId.gateId = gateIdMap[element] || undefined;
        console.log('[Kineticist Junction] Deduced gateId from junction:', element, '->', junctionDataWithGateId.gateId);
    }

    const updatedJunctions = {
        ...(character.kineticistJunctions || {}),
        [level]: junctionDataWithGateId,
    };

    console.log('[Kineticist Junction] Updated junctions object:', updatedJunctions);

    // If Fork the Path, also add the new impulse feat automatically
    // If Expand the Portal, impulse will be selected in the feats section
    if (junctionData.choice === 'fork_the_path' && junctionData.newElementImpulseId) {
        console.log('[Kineticist Junction] Fork the Path selected, adding impulse feat:', junctionData.newElementImpulseId);
        const newFeat: CharacterFeat = {
            featId: junctionData.newElementImpulseId,
            level: level,
            source: 'class',
            slotType: 'impulse',
        };
        updatedFeats = [...updatedFeats, newFeat];
    }

    // Add any feats granted by junctions (e.g., skill junctions grant skill feats like Experienced Smuggler)
    const allFeats = getFeats();
    const tempCharacterWithJunctions = { ...character, kineticistJunctions: updatedJunctions };
    const grantedFeatNames = getAllKineticistJunctionGrantedFeats(tempCharacterWithJunctions);
    console.log('[Kineticist Junction] Granted feats from junctions:', grantedFeatNames);

    if (grantedFeatNames.length > 0) {
        for (const featName of grantedFeatNames) {
            // Find the feat by name
            const grantedFeat = allFeats.find(f => f.name === featName);
            if (grantedFeat) {
                console.log('[Kineticist Junction] Adding granted feat:', grantedFeat.name);

                // Check if this feat is already in the list
                const hasGrantedFeat = updatedFeats.some(f => f.featId === grantedFeat.id && !isInactiveSecondClassGrant(character, f));
                if (!hasGrantedFeat) {
                    // Add the granted feat as a bonus feat at this level
                    // Use 'kineticist-junction' as the source to track it comes from a junction
                    const newFeat: CharacterFeat = {
                        featId: grantedFeat.id,
                        level: level,
                        source: 'bonus',
                        slotType: 'skill', // Skill junctions grant skill feats
                        grantedBy: `kineticist-junction-${level}`, // Track which junction granted this
                    };
                    updatedFeats = [...updatedFeats, newFeat];
                }
            }
        }
    }

    // Remove old bonus feats that were granted by junctions at this level
    // This handles the case where the user changes their junction selection
    updatedFeats = updatedFeats.filter(f => {
        if (f.source === 'bonus' && f.grantedBy?.startsWith(`kineticist-junction-${level}`)) {
            // Check if this feat is still granted by the new junction selection
            const featData = getFeatById(f.featId);
            if (featData && grantedFeatNames.includes(featData.name)) {
                return true; // Keep this feat, it's still granted
            }
            console.log('[Kineticist Junction] Removing old granted feat:', featData?.name);
            return false; // Remove this feat, it's no longer granted
        }
        return true; // Keep all other feats
    });

    console.log('[Kineticist Junction] Calling recalculateCharacter...');
    const updated = recalculateCharacter({
        ...character,
        kineticistJunctions: updatedJunctions,
        feats: updatedFeats,
    });

    console.log('[Kineticist Junction] Final character junctions after recalc:', updated.kineticistJunctions);
    return updated;
}
