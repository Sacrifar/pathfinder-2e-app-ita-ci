/**
 * Registers the custom classes in the shared progression tables (`classProgressions`, `SPELLCASTER_CONFIG_BY_CLASS_ID`)
 * under their `custom:<slug>` id. Kept apart from customClassLoaded.ts because spellSlotProgression imports the loader.
 */

import { classProgressions } from './classProgressions';
import { SPELLCASTER_CONFIG_BY_CLASS_ID } from './spellSlotProgression';
import { customClassToProgression } from './customClassLoaded';
import { getCustomClasses } from '../utils/customPack';

const registeredIds = new Set<string>();

/**
 * Writes the custom classes into the shared progression tables (and drops the ones that no longer exist).
 * Idempotent; called whenever the Custom Pack changes.
 */
export function syncCustomClassProgressions(): void {
    const current = getCustomClasses();
    const keep = new Set(current.map(c => c.id));
    for (const id of [...registeredIds]) {
        if (keep.has(id)) continue;
        delete classProgressions[id];
        delete SPELLCASTER_CONFIG_BY_CLASS_ID[id];
        registeredIds.delete(id);
    }
    for (const def of current) {
        classProgressions[def.id] = customClassToProgression(def);
        if (def.spellcasting) {
            SPELLCASTER_CONFIG_BY_CLASS_ID[def.id] = {
                classId: def.id, className: def.name, tradition: def.spellcasting.tradition, type: def.spellcasting.type,
                keyAbility: def.keyAbilities[0], startingProficiency: 'trained', slots: def.spellcasting.slots,
            };
        } else {
            delete SPELLCASTER_CONFIG_BY_CLASS_ID[def.id];
        }
        registeredIds.add(def.id);
    }
}
