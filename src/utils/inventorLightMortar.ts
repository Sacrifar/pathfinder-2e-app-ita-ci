/**
 * Light Mortar Innovation (Munitions Master class archetype, Battlecry! / Guns & Gears): the inventor's innovation
 * is a mounted siege weapon. Statistics follow the class feature text: AC = class DC, Hardness 5/10/15/20, Reflex and
 * Fortitude trained (expert 10, master 15) with Intelligence, HP 10 + (2 + Int) per level, Launch 2d6 bludgeoning
 * (+1 die at 5th and every 4 levels) in a 10-foot burst with the inventor's class DC.
 * The modification list is the one written in the class feature description (no Foundry items exist for them).
 * The Munitions Master Dedication as 2nd-level class feat is NOT granted automatically: the panel reminds the player.
 */
import type { Character } from '../types/character';
import { getInventorInnovation } from './inventorInnovation';
import { calculateClassDC, calculateClassDCWithConditions } from './classProficiency';
import { viewForClass } from './classFeatureOf';
import { getOffensiveBoostDice } from './inventorWeapon';
import { getActiveInventorModifications } from './inventorModificationSlots';
import { getAbilityModifier } from './abilityModifier';
import { getProficiencyBonusForRank } from './proficiencyBonus';

export function isLightMortarInnovation(character: Character): boolean {
    return getInventorInnovation(character)?.id === 'light-mortar';
}

export { LIGHT_MORTAR_MODIFICATIONS, type LightMortarModification } from '../data/inventorLightMortarMods';

export interface LightMortarStats {
    hp: number;
    brokenThreshold: number;
    hardness: number;
    ac: number;
    saveRank: 'trained' | 'expert' | 'master';
    fortitude: number;
    reflex: number;
    launchDice: number;
    launchDc: number;
    /** Offensive Boost (level 9) applies to Launches as if they were Strikes */
    launchBoost?: { dice: string; damageType: string };
    /** Mounted siege weapon deployment: Interact (free action with Spring-Loaded) */
    springLoaded: boolean;
}

export function getLightMortarStats(character: Character): LightMortarStats {
    const level = Math.max(1, character.level || 1);
    const int = getAbilityModifier(character.abilityScores?.int ?? 10);
    // the Inventor's class DC, also as the Dual Class second class (classFeatureOf.ts)
    const inventor = viewForClass(character, 'Inventor');
    const withoutLevel = inventor.variantRules?.proficiencyWithoutLevel;
    const dc = calculateClassDC(inventor, ['int'])?.value ?? 10 + int + getProficiencyBonusForRank('trained', level, withoutLevel);
    // The Launch DC is the inventor's own class DC in play (status penalties apply); the mortar's AC is a stat of the
    // siege weapon (a separate object), so conditions of the inventor do not lower it.
    const launchDc = calculateClassDCWithConditions(inventor, ['int'])?.value ?? dc;
    const saveRank = level >= 15 ? 'master' : level >= 10 ? 'expert' : 'trained';
    const save = getProficiencyBonusForRank(saveRank, level, withoutLevel) + int;
    const hp = 10 + (2 + int) * level;
    const mods = getActiveInventorModifications(character, level).map(m => m.name);
    return {
        hp,
        brokenThreshold: Math.floor(hp / 2),
        hardness: level >= 15 ? 20 : level >= 10 ? 15 : level >= 5 ? 10 : 5,
        ac: dc,
        saveRank,
        fortitude: save,
        reflex: save,
        launchDice: 2 + [5, 9, 13, 17].filter(l => l <= level).length,
        launchDc,
        launchBoost: getOffensiveBoostDice(character),
        springLoaded: mods.includes('Spring-Loaded'),
    };
}
