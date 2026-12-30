import type { Buff, Character } from '../types/character';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getPreparedTacticByName } from './commanderTactics';
import { calculateConditionPenalties, getEffectiveConditions } from './conditionModifiers';
import { calculateWeaponAttack } from './pf2e-math';
import { calculateSkills } from './sheetStats';

export interface TacticRoll {
    /** i18n key of the button and of the roll history */
    key: string;
    formula: string;
    /** Number shown on the button (the modifier of a d20 roll, the dice otherwise) */
    shown: string;
}

/** Quanti compagni alzano il tiro per colpire della Balista (bonus di oggetto, massimo +4) */
export const BALLISTA_MAX_ASSISTING = 4;

const signed = (n: number) => (n >= 0 ? `+${n}` : String(n));
const d20 = (key: string, modifier: number): TacticRoll => ({ key, formula: `1d20${signed(modifier)}`, shown: signed(modifier) });

/** Il modificatore di Sapienza (Guerra) che la scheda mostra, con le penalità delle condizioni (Intelligenza: nessuna penalità d'armatura) */
export function getWarfareLoreModifier(character: Character): number | undefined {
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const noArmor = { strengthRequirement: null, strengthMet: true, checkPenalty: 0, speedPenalty: 0, baseCheckPenalty: 0, baseSpeedPenalty: 0, noisy: false, flexible: false };
    return calculateSkills(character, penalties, noArmor).find(s => s.name.toLowerCase() === 'warfare lore')?.modifier;
}

/**
 * Colpo a distanza «using your proficiency bonus with martial weapons» + bonus di oggetto pari ai compagni che aiutano.
 * Entra come buff di oggetto: con quelli della scheda (mutageno) e con la progressione automatica non si somma, vale il più alto.
 */
function ballistaAttack(character: Character, assisting: number): number {
    const ballista = {
        id: 'insta-ballista', name: 'Insta-Ballista', category: 'martial', group: '', damage: '10d12', damageType: 'piercing',
        traits: [], rarity: 'common', hands: 2, range: 200,
    } as unknown as LoadedWeapon;
    const help: Buff = { id: 'insta-ballista-assisting', name: 'Insta-Ballista', type: 'item', selector: 'attack', bonus: Math.min(assisting, BALLISTA_MAX_ASSISTING) };
    return calculateWeaponAttack({ ...character, buffs: [...(character.buffs ?? []), help] }, ballista)[0];
}

/** «If you have this tactic prepared, you can use Warfare Lore in place of [skill] for checks to [action]» */
const LORE_IN_PLACE: Record<string, string> = {
    Climb: 'Mountaineering Training', Swim: 'Naval Training', Hide: 'Shadows in the Moonlight', Sneak: 'Shadows in the Moonlight',
};

/** La tattica preparata che per questa azione lascia usare Sapienza (Guerra), col modificatore */
export function getLoreInPlace(character: Character, actionName: string) {
    const name = LORE_IN_PLACE[actionName];
    const tactic = name ? getPreparedTacticByName(character, name) : undefined;
    const modifier = tactic ? getWarfareLoreModifier(character) : undefined;
    return tactic && modifier !== undefined ? { tactic, modifier: signed(modifier) } : undefined;
}

/** I tiri che la carta di una tattica preparata offre */
export function getTacticRolls(character: Character, name: string, assisting: number): TacticRoll[] {
    if (name === 'Insta-Ballista') {
        return [d20('tactics.use.ballistaAttack', ballistaAttack(character, assisting)), { key: 'tactics.use.ballistaDamage', formula: '10d12', shown: '10d12' }];
    }
    if (name === 'Sanguine Revitalization') return [{ key: 'tactics.use.sanguineHeal', formula: '10d6', shown: '10d6' }];
    if (name === 'For Talmandor! For Freedom!') {
        const lore = getWarfareLoreModifier(character);
        return lore === undefined ? [] : [d20('tactics.use.counteract', lore)];
    }
    return [];
}
