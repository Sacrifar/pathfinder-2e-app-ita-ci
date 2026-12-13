/**
 * The text stat block of «Copy stat block», in English. No formula of its own: AC, Perception and saves come from the functions
 * the live sheet calls (DesktopCharacterLayout), HP and Speed are the recalculated sheet's. Loaded on demand by
 * characterExport.ts: a static import there would pull the sheet's calculation modules into the startup chunk.
 */
import type { Character } from '../types';
import { ancestries, classes } from '../data';
import { getRecomposedItemName } from './inventoryData';
import { formatBulk } from './bulk';
import { getBulkReader } from './encumbrance';
import { getAC, getPerceptionMod } from './sheetStats';
import { calculateSavingThrow, getAbilityModifier } from './pf2e-math';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';

const formatMod = (value: number) => value >= 0 ? `+${value}` : `${value}`;

export function generateStatBlock(character: Character): string {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const cls = classes.find(c => c.id === character.classId);
    const conditionPenalties = calculateConditionPenalties(getEffectiveConditions(character));
    const abilityMod = (key: keyof Character['abilityScores']) => formatMod(getAbilityModifier(character.abilityScores[key]));
    const save = (key: 'fortitude' | 'reflex' | 'will') => formatMod(calculateSavingThrow(character, key));

    let statBlock = `**${character.name || 'Unnamed'}**\n`;
    statBlock += `Level ${character.level} ${ancestry?.name || ''} ${cls?.name || ''}\n\n`;
    statBlock += `**HP** ${character.hitPoints.current}/${character.hitPoints.max}\n\n`;
    statBlock += `**AC** ${getAC(character, conditionPenalties)} **Perception** ${formatMod(getPerceptionMod(character, conditionPenalties))}\n\n`;
    statBlock += `**Fort** ${save('fortitude')}   **Ref** ${save('reflex')}   **Will** ${save('will')}\n\n`;
    statBlock += `**Str** ${abilityMod('str')}   **Dex** ${abilityMod('dex')}   **Con** ${abilityMod('con')}\n`;
    statBlock += `**Int** ${abilityMod('int')}   **Wis** ${abilityMod('wis')}   **Cha** ${abilityMod('cha')}\n\n`;
    statBlock += `**Speed** ${character.speed.land} feet\n\n`;

    // Items: all of them (a silent cut left the reader with a partial inventory)
    if (character.equipment.length > 0) {
        statBlock += `**Items**\n`;
        const bulkOf = getBulkReader(character);
        character.equipment.forEach(item => {
            // the stat block is in English; the name is recomposed from the entry, not the stored one
            // Bulk as the sheet's inventory row writes it («L» for Light, «-» for none)
            // A stack says its quantity after the Bulk, like the «×2» of the inventory row
            const quantity = (item.quantity ?? 1) > 1 ? ` ×${item.quantity}` : '';
            statBlock += `• ${getRecomposedItemName(item, 'en')} (Bulk ${formatBulk(bulkOf.unit(item), '-')})${quantity}\n`;
        });
    }

    return statBlock;
}
