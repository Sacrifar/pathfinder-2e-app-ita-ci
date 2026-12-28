// Dati della finestra dei dadi per Esplosione, impulsi e tiri a parte (estratti da ImpulsePanel.tsx a comportamento identico).
// Il pannello li passa a `openDiceBoxWithImpulse`: qui nessun hook, solo costruzione dei dati.
import type { Character } from '../../../types';
import type { ImpulseRollData } from '../../../types/dice';
import { getAbilityModifier } from '../../../utils/pf2e-math';
import { getCourageousAnthemScopedRollModifiers } from '../../../utils/bardComposition';
import { listOptionalRollModifiers, staticDegreeRulesFor } from '../../../utils/situationalEffects';
import { filterOptionalModifiers } from '../../../utils/optionalRollStore';
import { splitImpulseDamage, isImpulseInitialDamagePart, healingRollFormula, getImpulseDamageBuffs, getImpulseAttackExistingBonuses } from '../../../utils/impulseRollModifiers';
import type { BlastInfusionEffects } from '../../../utils/kineticistBlast';
import {
    isAttackImpulse,
    getImpulseDamageParts,
    type ImpulseFeatEntry,
    type ImpulseSecondaryRoll,
} from '../../../utils/impulsePanelState';

type Translate = (key: string) => string;

const PRIMARY_ELEMENTS = ['air', 'earth', 'fire', 'water', 'wood', 'metal'];

/** Elemento primario di un impulso (i sei elementi base), altrimenti `general` */
function primaryElementOf(impulse: ImpulseFeatEntry): string {
    return impulse.elements.find(e => PRIMARY_ELEMENTS.includes(e)) || 'general';
}

/**
 * Le spunte della scheda per il tiro per colpire d'impulso: fortuna / sfortuna (Sure Strike) e i buff condizionali «ai tiri per colpire»
 * (`everyAttackRoll`). Le altre spunte con selettore `impulse-attack` restano fuori.
 */
const impulseAttackTicks = (character: Character) =>
    filterOptionalModifiers(listOptionalRollModifiers(character), ['impulse-attack']).filter(m => m.rollTwice || m.everyAttackRoll);

/** Finestra dei dadi dell'Esplosione Elementale (senza tiro automatico: l'utente sceglie l'azione) */
export function buildBlastRollData(input: {
    character: Character;
    t: Translate;
    element: string;
    isTwoActions: boolean;
    isMelee: boolean;
    fx: BlastInfusionEffects;
    damageType?: string;
    attackBonus: number;
    damage: string;
    consumePowerBonus: number;
}): ImpulseRollData {
    const { character, t, element, isTwoActions, isMelee, fx, damageType, attackBonus, damage, consumePowerBonus } = input;
    const isAgile = fx.isAgile;

    // Element and damage type often read the same (Fire, Fire): show it once
    const showType = Boolean(damageType) && t(`damage.${damageType}`) !== t(`traits.${element}`);
    const anthem = getCourageousAnthemScopedRollModifiers(
        character, 'impulse', `impulse:blast:${element}:${isTwoActions ? 2 : 1}`,
        Math.max(isTwoActions ? getAbilityModifier(character.abilityScores.con) : 0, consumePowerBonus),
    );
    return {
        impulseType: 'blast',
        nameParts: [{ k: 'impulse.elementalBlast' }, { s: ' (' }, { k: `traits.${element}` }, ...(showType ? [{ s: ', ' }, { k: `damage.${damageType}` }] : []), { s: ')' }],
        impulseName: `${t('impulse.elementalBlast') || 'Elemental Blast'} (${t(`traits.${element}`)}${showType ? `, ${t(`damage.${damageType}`)}` : ''})`,
        element: element,
        damageType,
        attackBonus: attackBonus,
        existingAttackBonuses: getImpulseAttackExistingBonuses(character),
        damage: damage,
        isAgile: isAgile,
        isMelee: isMelee,
        isTwoActions: isTwoActions,
        // Inno di Coraggio del Bardo (dedica del Cinetista): spunta per l'attacco e per i danni, legata a questa finestra (Esplosione a 1 o 2 azioni);
        // la Cos a 2 azioni e Consume Power sono bonus di stato nello stesso pool
        // + the sheet's ticks of the attack roll (`impulseAttackTicks`; Ill Omen «Critical Failure» applies by itself: `degreeStatics`)
        optionalModifiers: [...anthem.modifiers, ...impulseAttackTicks(character)],
        scopeKey: anthem.scopeKey,
        degreeStatics: staticDegreeRulesFor(character, 'impulse-attack').filter(r => r.rollTwice),
    };
}

/** Finestra dei dadi di un impulso (attacco e/o danno; il danno iniziale è separato da persistente e cure) */
export function buildImpulseRollData(input: {
    character: Character;
    impulse: ImpulseFeatEntry;
    attackBonus: number;
    consumePower: number;
}): ImpulseRollData {
    const { character, impulse, attackBonus, consumePower } = input;
    const isAttack = isAttackImpulse(impulse);

    // Get the primary element for this impulse
    const element = primaryElementOf(impulse);

    // Stessa formula della card (danno iniziale; i tiri a parte hanno il loro bottone). Il termine iniziale resta
    // separato da persistente e cure: le spunte armate sul tiro (Inno di Coraggio) vanno solo a quello
    const damageParts = getImpulseDamageParts(character, impulse);
    const { damage, ...damageSplit } = splitImpulseDamage(damageParts, getImpulseDamageBuffs(character, consumePower));
    // Consume Power è già nel pool di stato: la spunta dell'Inno di Coraggio aggiunge solo la differenza
    const anthem = getCourageousAnthemScopedRollModifiers(character, 'impulse', `impulse:${impulse.data.name}`, consumePower);
    return {
        impulseType: isAttack ? 'attack' : 'damage',
        impulseName: impulse.data.name,
        nameParts: [{ en: impulse.data.name, it: impulse.data.nameIt || impulse.data.name }],
        element: element,
        attackBonus: attackBonus,
        ...(isAttack ? { existingAttackBonuses: getImpulseAttackExistingBonuses(character) } : {}),
        damage: damage,
        ...damageSplit,
        isAgile: false,
        isMelee: false,
        isTwoActions: false,
        // Inno di Coraggio del Bardo: spunta sull'attacco (impulsi d'attacco) e sui danni (se l'impulso ne ha), legata a questo impulso
        // (non sulle cure: non sono danno)
        // + for an attack impulse, the sheet's ticks of the attack roll (`impulseAttackTicks`)
        optionalModifiers: [
            ...anthem.modifiers.filter(m => (m.selectors[0] === 'impulse-attack' ? isAttack : damageParts.some(isImpulseInitialDamagePart))),
            ...(isAttack ? impulseAttackTicks(character) : []),
        ],
        scopeKey: anthem.scopeKey,
        ...(isAttack ? { degreeStatics: staticDegreeRulesFor(character, 'impulse-attack').filter(r => r.rollTwice) } : {}),
    };
}

/** Finestra dei dadi di un tiro a parte (danno del terreno, del mantenimento, cura, cura alternativa): la formula ha già i
 *  buff ai danni sempre attivi se è danno; Consume Power e la spunta dell'Inno valgono solo sul danno iniziale */
export function buildSecondaryRollData(impulse: ImpulseFeatEntry, secondary: ImpulseSecondaryRoll, t: Translate): ImpulseRollData {
    const element = primaryElementOf(impulse);
    return {
        impulseType: 'damage',
        impulseName: `${impulse.data.name} (${t(secondary.labelKey)})`,
        nameParts: [{ en: impulse.data.name, it: impulse.data.nameIt || impulse.data.name }, { s: ' (' }, { k: secondary.labelKey }, { s: ')' }],
        element,
        attackBonus: 0,
        // Una cura non riceve i modificatori ai danni armati (nemmeno quelli senza scope): vedi healingRollFormula
        ...(secondary.healing ? healingRollFormula(secondary.formula) : { damage: secondary.formula, damageType: secondary.damageType }),
        isAgile: false,
        isMelee: false,
        isTwoActions: false,
    };
}
