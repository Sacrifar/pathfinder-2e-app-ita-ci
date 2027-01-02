/**
 * Oracolo: talenti che aggiungono slot o risorse (Gifted Power, Oracular Providence, Forestall Curse, Divine Effusion)
 * e Revelation's Focus (Rifocalizza riempie la riserva). Funzioni pure, usate da classSpellExtras,
 * characterRecalculator e RestModal. Gli id Foundry (_id) sono accettati accanto agli slug.
 */
import type { Character, RestrictedSlot } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getSorcererGiftSpells } from './sorcererBloodlineSpells';
import { getEffectiveFeats } from './featSlotUsage';
import { hasClassFeatureOf } from './classFeatureOf';
import { applyClassResources, type SourcePlan } from './classResources';
import { hasForestallCurse } from './oracleSimpleFeats';
import { getDivineAccessSpellIds } from './oracleChoices';

const FEAT_IDS = {
    giftedPower: ['gifted-power', 'lMlfoY76xIP9GD2F'],
    revelationsFocus: ['revelations-focus', "revelation's-focus", '47Vapyhg9icGV6ce'],
    divineEffusion: ['divine-effusion', 't1sM6Xj9T07fqpwN'],
    oracularProvidence: ['oracular-providence', 'PExiZZTSP4p7TZaW'],
} as const;

function isOracleClass(character: Character): boolean {
    const id = getClassIdByName('Oracle');
    return !!id && character.classId === id;
}

function hasFeatAtLevel(character: Character, ids: readonly string[]): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 1) <= level);
}

/** Oracular Providence (liv 20): un secondo slot di 10° rango oltre a quello di Oracular Clarity. */
export function getOracleExtraTenthSlots(character: Character): number {
    return isOracleClass(character) && (character.level || 1) >= 20 && hasFeatAtLevel(character, FEAT_IDS.oracularProvidence) ? 1 : 0;
}

/** Revelation's Focus (liv 14): Rifocalizza ripristina tutti i Punti Focus. */
export function hasOracleRevelationsFocus(character: Character): boolean {
    return isOracleClass(character) && hasFeatAtLevel(character, FEAT_IDS.revelationsFocus);
}

/**
 * Gifted Power (liv 6): uno slot extra del rango piu' alto per gli incantesimi del mistero e di Accesso Divino
 * (innalzati a quel rango). I contatori `used` sono conservati.
 */
export function buildOracleGiftedPowerSlot(character: Character, topRank: number, previous: RestrictedSlot[] | undefined): RestrictedSlot[] {
    if (!isOracleClass(character) || topRank < 1 || !hasFeatAtLevel(character, FEAT_IDS.giftedPower)) return [];
    const allowed = Array.from(new Set([
        ...getSorcererGiftSpells(character).filter(g => g.rank <= topRank).map(g => g.spellId),
        ...getDivineAccessSpellIds(character),
    ]));
    const used = previous?.find(p => p.source === 'oracle-gifted-power')?.used ?? 0;
    return [{ source: 'oracle-gifted-power', rank: topRank, max: 1, used: Math.min(used, 1), allowed }];
}

/**
 * Forestall Curse (liv 14): una volta al giorno la prossima capacita' «cursebound» non alza la maledizione.
 * Divine Effusion (liv 18): due volte al giorno lancia un incantesimo senza slot disponibile di quel rango
 * (i due lanci di ranghi diversi). Risorse giornaliere ricostruite a ogni ricalcolo, usi conservati (classResources.ts). Pure.
 */
export function applyOracleResources(character: Character, sourcePlan?: SourcePlan): Character {
    return applyClassResources(character, [{
        id: 'forestall-curse', name: 'Forestall Curse', frequency: 'daily',
        // The recalculation runs on the whole character: the class may be the first or (Dual Class) the second
        max: c => hasClassFeatureOf(c, 'Oracle') && hasForestallCurse(c) ? 1 : 0,
        description: () => 'Una volta al giorno, se la tua prossima azione è un’abilità vincolata dalla maledizione, il valore di Vincolato dalla Maledizione non aumenta. / Once per day, if your next action is a cursebound ability, your cursebound value does not increase.',
    }, {
        id: 'oracle-divine-effusion', name: 'Divine Effusion', frequency: 'daily',
        max: c => hasClassFeatureOf(c, 'Oracle') && hasFeatAtLevel(c, FEAT_IDS.divineEffusion) ? 2 : 0,
        description: () => 'Due volte al giorno lancia un incantesimo dopo aver finito gli slot di quel grado; i due incantesimi devono essere di gradi diversi. / Twice per day, cast a spell after running out of slots of that rank; the two spells must be of different ranks.',
    }], sourcePlan);
}
