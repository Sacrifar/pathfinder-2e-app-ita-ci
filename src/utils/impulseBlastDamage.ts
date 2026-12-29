// Formula di danno dell'Esplosione Elementale (Cinetista) mostrata sulla card e passata alla finestra dei dadi.
// Estratta da ImpulsePanel.tsx a comportamento identico: stesso ordine delle aggiunte (l'ordine tra `+=` e la sostituzione
// del termine dei dadi cambia il risultato con Ignite the Sun + Furnace Form).
import { getAbilityModifier } from './pf2e-math';
import { getImpulseDieSteps, stepDieFaces } from './impulseDieStep';
import { getBlastDamageModifier } from './impulseRollModifiers';
import { isImpulseStanceOn } from './impulseStanceEffects';
import { getBlastDamageTypes, type BlastFeatAccess, type BlastInfusionEffects } from './kineticistBlast';
import { getBlastDiceCount } from './impulsePanelState';
import type { Character } from '../types';

/** Posture elementali attive nel pannello (stato locale per elemento) */
export interface ElementalStances {
    igniteTheSun?: boolean;       // Fire: 1d6 fire
    rebirthInStone?: boolean;     // Earth: 1d10
    alloyFlesh?: boolean;         // Metal: extra die
    consumePower?: boolean;       // Metal: Consume Power, bonus di stato = meta' livello al prossimo impulso di metallo
    livingBonfire?: boolean;      // Wood: variable fire damage
}

export interface BlastDamageInput {
    character: Character;
    isTwoActions: boolean;
    isMelee: boolean;
    element: string;
    damageType: string | undefined;
    fx: BlastInfusionEffects;
    hasVersatileBlasts: boolean;
    blastAccess: BlastFeatAccess;
    /** Posture attive dell'elemento (`elementalStanceActive[elementLower]`) */
    elementStances: ElementalStances;
    /** Bonus di Consume Power già calcolato (0 se non vale) */
    consumePowerBonus: number;
}

/** Calcola la formula di danno dell'Esplosione (dadi + extra delle posture + modificatore piatto finale) */
export function computeBlastDamage(input: BlastDamageInput): string {
    const { character, isTwoActions, isMelee, element, damageType, fx, hasVersatileBlasts, blastAccess, elementStances, consumePowerBonus } = input;
    const conMod = getAbilityModifier(character.abilityScores.con);
    const level = character.level || 1;

    // Base damage dice increases with level
    // +1 dado ogni 4 livelli dal 1 (livelli 5/9/13/17): max(1 + floor((liv-1)/4), 1)
    const diceCount = getBlastDiceCount(level);

    // Determine die size based on element
    // Air, Fire: d6 | Earth, Metal, Water, Wood: d8
    const elementLower = element.toLowerCase();
    const baseDieSize = ['air', 'fire'].includes(elementLower) ? 6 : 8;
    // Confirmed die-size alterations (e.g. Fire Gate Impulse Junction: 2+ actions, fire damage): one step up
    const dieSize = stepDieFaces(baseDieSize, getImpulseDieSteps(character, {
        actionCost: isTwoActions ? 2 : 1,
        damageType: damageType || getBlastDamageTypes(element, hasVersatileBlasts)[0] || elementLower,
        traits: [elementLower],
    }));
    const damageDice = `${diceCount}d${dieSize}`;

    // Build base damage string
    let damageString = damageDice;
    // Modificatore piatto: Forza in mischia o con thrown/propulsive (Weapon Infusion), Indebolito sulla parte di Forza;
    // la Cos (2 azioni), Consume Power, i buff di stato ai danni (e forceful/circostanza) in un solo pool per tipo
    const totalModifier = getBlastDamageModifier(character, {
        isTwoActions,
        conMod,
        consumePower: consumePowerBonus,
        strDamage: fx.strDamage,
        forcefulDamage: fx.forcefulDamage,
        usesStrength: isMelee || fx.traits.includes('thrown') || fx.traits.includes('propulsive'),
    });

    // Air: Crowned in Tempest's Fury (+1d12 electricity)
    if (elementLower === 'air' && (isImpulseStanceOn(character, 'tempestFury') && blastAccess.tempestFury)) {
        damageString += '+1d12';
    }

    // Fire: Ignite the Sun (+1d6 fire)
    if (elementLower === 'fire' && (elementStances.igniteTheSun && blastAccess.igniteTheSun)) {
        damageString += '+1d6';
    }

    // Fire: Furnace Form (adds an extra die of damage)
    if (elementLower === 'fire' && (isImpulseStanceOn(character, 'furnaceForm') && blastAccess.furnaceForm)) {
        // Add one more die of the same size (e.g., 4d6 becomes 5d6)
        damageString = damageString.replace(damageDice, `${diceCount + 1}d${dieSize}`);
    }

    // Earth: Rebirth in Living Stone (+1d10 of normal type)
    if (elementLower === 'earth' && (elementStances.rebirthInStone && blastAccess.rebirthInStone)) {
        damageString += '+1d10';
    }

    // Metal: Alloy Flesh and Steel (adds an extra die of damage)
    if (elementLower === 'metal' && (elementStances.alloyFlesh && blastAccess.alloyFlesh)) {
        damageString = damageString.replace(damageDice, `${diceCount + 1}d${dieSize}`);
    }

    // Wood: Living Bonfire (+variable fire damage based on level)
    // Formula: (floor((@actor.level -4)/5)+1)d6[fire]
    if (elementLower === 'wood' && (elementStances.livingBonfire && blastAccess.livingBonfire) && !isMelee) {
        const bonfireDice = Math.floor((level - 4) / 5) + 1;
        if (bonfireDice > 0) {
            damageString += `+${bonfireDice}d6`;
        }
    }

    // Add modifier at the end (after all dice)
    if (totalModifier !== 0) {
        damageString += totalModifier > 0 ? `+${totalModifier}` : `${totalModifier}`;
    }

    return damageString;
}
