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

export function isLightMortarInnovation(character: Character): boolean {
    return getInventorInnovation(character)?.id === 'light-mortar';
}

export interface LightMortarModification {
    name: string;
    nameIt: string;
    level: 1 | 7 | 15;
    /** Short rules summary (own wording) */
    summary: string;
    summaryIt: string;
}

export const LIGHT_MORTAR_MODIFICATIONS: LightMortarModification[] = [
    { name: 'Contained Shrapnel', nameIt: 'Schegge Contenute', level: 1, summary: 'The innovation gains the nonlethal trait; choose on each Launch whether it applies.', summaryIt: "L'innovazione ottiene il tratto non letale; scegli a ogni Lancio se applicarlo." },
    { name: 'Enhanced Shrapnel', nameIt: 'Schegge Potenziate', level: 1, summary: 'Gains versatile P and versatile S; choose one on each Launch.', summaryIt: "Ottiene versatile P e versatile S; ne scegli uno a ogni Lancio." },
    { name: 'Spring-Loaded', nameIt: 'A Molla', level: 1, summary: 'You can deploy the light mortar as a free action.', summaryIt: 'Puoi schierare il mortaio leggero come azione gratuita.' },
    { name: 'Blanching Chamber', nameIt: 'Camera Sbiancante', level: 7, summary: 'The ammunition counts as cold iron and silver.', summaryIt: 'Le munizioni contano come ferro freddo e argento.' },
    { name: 'Earthbreaker', nameIt: 'Spaccaterra', level: 7, summary: 'On a Launch you can deal half damage but leave difficult terrain in the blast area.', summaryIt: "A ogni Lancio puoi infliggere metà danno ma creare terreno difficile nell'area." },
    { name: 'Narrow Blast', nameIt: 'Esplosione Stretta', level: 7, summary: 'On a Launch the explosion can be a 20-foot cone instead of a 10-foot burst (from the point of impact, away from you or 45 degrees to either side).', summaryIt: "A ogni Lancio l'esplosione può essere un cono di 6 m invece di un'esplosione di 3 m (dal punto d'impatto, in direzione opposta a te o a 45 gradi)." },
    { name: 'Enhanced Damage', nameIt: 'Danno Potenziato', level: 15, summary: 'As the revolutionary weapon modification of the same name.', summaryIt: 'Come la modifica arma rivoluzionaria omonima.' },
    { name: 'Impossible Alloy', nameIt: 'Lega Impossibile', level: 15, summary: 'As the revolutionary weapon modification, with the alloy embedded in the ammunition on Launch.', summaryIt: "Come la modifica arma rivoluzionaria, con la lega incorporata nelle munizioni al Lancio." },
    { name: 'Precise Blast', nameIt: 'Esplosione Precisa', level: 15, summary: 'On a Launch you can exclude up to your Intelligence modifier squares from the blast area.', summaryIt: "A ogni Lancio puoi escludere dall'area fino a un numero di quadretti pari al tuo modificatore di Intelligenza." },
];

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

const intMod = (c: Character) => Math.floor(((c.abilityScores?.int ?? 10) - 10) / 2);

export function getLightMortarStats(character: Character): LightMortarStats {
    const level = Math.max(1, character.level || 1);
    const int = intMod(character);
    // the Inventor's class DC, also as the Dual Class second class (classFeatureOf.ts)
    const inventor = viewForClass(character, 'Inventor');
    const dc = calculateClassDC(inventor, ['int'])?.value ?? 10 + int + level + 2;
    // The Launch DC is the inventor's own class DC in play (status penalties apply); the mortar's AC is a stat of the
    // siege weapon (a separate object), so conditions of the inventor do not lower it.
    const launchDc = calculateClassDCWithConditions(inventor, ['int'])?.value ?? dc;
    const saveRank = level >= 15 ? 'master' : level >= 10 ? 'expert' : 'trained';
    const rankBonus = saveRank === 'master' ? 6 : saveRank === 'expert' ? 4 : 2;
    const hp = 10 + (2 + int) * level;
    const mods = (character.inventorModifications || []).filter(m => m.level <= level).map(m => m.name);
    return {
        hp,
        brokenThreshold: Math.floor(hp / 2),
        hardness: level >= 15 ? 20 : level >= 10 ? 15 : level >= 5 ? 10 : 5,
        ac: dc,
        saveRank,
        fortitude: level + rankBonus + int,
        reflex: level + rankBonus + int,
        launchDice: 2 + [5, 9, 13, 17].filter(l => l <= level).length,
        launchDc,
        launchBoost: getOffensiveBoostDice(character),
        springLoaded: mods.includes('Spring-Loaded'),
    };
}
