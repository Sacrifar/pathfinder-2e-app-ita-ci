/**
 * Lo stendardo e le tattiche (Battlecry!), in tre casi:
 *  - perso (riposto, rimosso, rubato, distrutto): non c'è aura, niente tattiche «nell'aura» né con Brandire;
 *  - non in mano (allo zaino, sullo scudo, piantato, sul compagno): le tattiche con Brandire chiedono di agitarlo («holding your banner in one hand or wielding
 *    a weapon it is attached to»);
 *  - con la sola Dedizione, ad aura spenta (l'interruttore nel pannello situazionale). Per il Comandante di classe lo stesso interruttore mette in
 *    pausa il +1 dello stendardo («You can pause or resume this effect»): l'aura per le tattiche resta, niente avviso.
 * Prepararle resta possibile: si fa nei preparativi giornalieri.
 */
import type { Character } from '../types/character';
import { getBannerPosition } from './bannerPosition';
import { isToggleOn } from './situationalToggles';
import { hasDedicationTactics } from './commanderTactics';

/** Il testo della tattica chiede l'aura dello stendardo (description inglese dei dati) */
export function needsBannerAura(description: string): boolean {
    return /aura of your|banner(?:['’]s)? aura|within the aura/i.test(description);
}

export type BannerStop = 'gone' | 'notHeld' | 'off';

/** Testo dell'avviso per ogni motivo */
export const BANNER_STOP_KEY: Record<BannerStop, string> = {
    gone: 'commander.bannerGoneTactic',
    notHeld: 'commander.bannerNotHeld',
    off: 'commander.bannerOffTactic',
};

/** Perché lo stendardo non permette la tattica adesso, o null. Da chiamare solo per chi ha le tattiche */
export function bannerStop(character: Character, tactic: { description: string; traits?: string[] }): BannerStop | null {
    const position = getBannerPosition(character);
    const brandish = !!tactic.traits?.includes('brandish');
    if (position === 'gone' && (brandish || needsBannerAura(tactic.description))) return 'gone';
    if (brandish && position !== 'held') return 'notHeld';
    return needsBannerAura(tactic.description) && hasDedicationTactics(character) && !isToggleOn(character, 'commanders-banner') ? 'off' : null;
}

export const bannerStopsTactic = (character: Character, tactic: { description: string; traits?: string[] }): boolean =>
    bannerStop(character, tactic) !== null;
