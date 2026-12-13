/**
 * Sanctification (Remaster): holy / unholy / none, e il tratto che ne deriva. Modulo foglia (solo dati delle divinità e tipi): lo importano anche i calcoli degli
 * incantesimi (spellModifications.ts: Divine Castigation) senza passare da championSanctification.ts, che porta con sé gli Strike e chiuderebbe un ciclo.
 * `championSanctification.ts` li riesporta: gli import esistenti non cambiano.
 *
 * Il default deriva dal deity: 'must' -> unico valore di `what`; 'can' -> 'none' finche' il giocatore non sceglie;
 * nessun deity o nessuna sanctification -> undefined.
 */

import type { Character } from '../types/character';
import type { Deity } from '../types/deity';
import { getDeityById } from '../data/deities';
import { getClassNameById } from '../data/classMetadata';
import { getEffectiveFeats } from './featSlotUsage';

export type Sanctification = 'holy' | 'unholy' | 'none';

export type SanctificationRule = NonNullable<Deity['sanctification']>;

/** Calcolo puro sulle regole del deity e sul campo esplicito. */
export function resolveSanctification(
    rule: SanctificationRule | undefined,
    explicit: Sanctification | undefined,
): Sanctification | undefined {
    if (!rule || !rule.what || rule.what.length === 0) return undefined;
    if (rule.modal === 'must') return rule.what[0];
    if (explicit === 'none') return 'none';
    if (explicit && rule.what.includes(explicit)) return explicit;
    return 'none';
}

/** Sanctification effettiva del personaggio (campo esplicito se ammesso dal deity, altrimenti default). */
export function getEffectiveSanctification(character: Character): Sanctification | undefined {
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    return resolveSanctification(deity?.sanctification, character.sanctification);
}

/**
 * Tratto che il Champion con sanctification holy/unholy ottiene e aggiunge ai suoi Strike
 * (regola permanente, nessun toggle). null se nessun tratto si applica.
 */
export function getChampionSanctificationTrait(character: Character): 'holy' | 'unholy' | null {
    const value = getEffectiveSanctification(character);
    return value === 'holy' || value === 'unholy' ? value : null;
}

/**
 * B501: il tratto che si aggiunge ai PROPRI Strike. Solo il Campione ("add that trait to any Strikes you make", AdjustStrike di deity-champion.json);
 * il Chierico riceve il tratto (ActorTraits) ma non lo dà alle armi (Sanctify Armament / Divine Castigation lo fanno per un round, a parte);
 * chi ha solo una divinità santificata senza la classe non lo ottiene.
 * Per chi non è Campione né Chierico dà anche il tratto della creatura (`activeRules.ts`): la Dedizione del Campione concede la santificazione.
 */
export function getStrikeSanctificationTrait(character: Character): 'holy' | 'unholy' | null {
    // The Champion Dedication grants Deity (Champion) too, and the AdjustStrike has no class predicate: a Fighter with the dedication gets it
    const isChampion = !!character.classId && getClassNameById(character.classId)?.toLowerCase() === 'champion';
    // getEffectiveFeats: la Dedizione sopra il livello attuale (o in uno slot d'archetipo inattivo) non dà il tratto (invariante del builder).
    // featSlotUsage non importa nulla a runtime oltre redundantFeatCopies: nessun ciclo
    const hasDedication = getEffectiveFeats(character).some(f => f.featId === 'champion-dedication' || f.featId === '0YjetnLVIUz9zQt5');
    if (!isChampion && !hasDedication) return null;
    return getChampionSanctificationTrait(character);
}
