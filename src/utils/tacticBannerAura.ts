/**
 * L'aura dello stendardo e le tattiche (Battlecry!): quelle che segnalano compagni di squadra «dentro l'aura» del proprio stendardo non si possono
 * usare, con la sola Dedizione, ad aura spenta (l'interruttore dello stendardo nel pannello situazionale). Per il Comandante di classe lo stesso
 * interruttore mette in pausa il +1 dello stendardo («You can pause or resume this effect»): l'aura per le tattiche resta, niente avviso.
 * Prepararle resta possibile: si fa nei preparativi giornalieri.
 */
import type { Character } from '../types/character';
import { isToggleOn } from './situationalToggles';
import { hasDedicationTactics } from './commanderTactics';

/** Il testo della tattica chiede l'aura dello stendardo (description inglese dei dati) */
export function needsBannerAura(description: string): boolean {
    return /aura of your|banner(?:['’]s)? aura|within the aura/i.test(description);
}

/** La tattica non è utilizzabile adesso perché l'aura dello stendardo è spenta. Da chiamare solo per chi ha le tattiche */
export function bannerStopsTactic(character: Character, tactic: { description: string }): boolean {
    return needsBannerAura(tactic.description) && hasDedicationTactics(character) && !isToggleOn(character, 'commanders-banner');
}
