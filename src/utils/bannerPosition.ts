/**
 * «Dov'è lo stendardo» del Comandante (Battlecry!), per classe e Dedizione. Lo stendardo non è un oggetto dell'inventario: lo dice il giocatore.
 *  - held: in mano (asta, oppure sull'arma impugnata): tutto;
 *  - pack: allo zaino sull'asta, o sullo scudo, in vista («affixed to a weapon or shield», «worn affixed to a pole alongside your backpack»):
 *    l'aura c'è, le abilità con Brandire no (il tratto nomina l'asta in una mano o l'arma, non lo scudo);
 *  - planted / companion: l'aura parte dallo stendardo («the same basic benefits as when it is in your possession»), Brandire no;
 *  - gone: riposto dentro lo zaino, rimosso, rubato o distrutto: niente aura (la spegne auraDefaultOn.ts).
 */
import type { Character } from '../types/character';
import { hasCommandersCompanion, hasPlantBanner } from './commanderSimpleFeats';

export type BannerPosition = 'held' | 'pack' | 'planted' | 'companion' | 'gone';

/** Le posizioni che la scheda può avere: piantato e sul compagno chiedono il talento (sotto il livello non ci sono) */
export function getBannerPositions(character: Character): BannerPosition[] {
    return [
        'held', 'pack',
        ...(hasPlantBanner(character) ? ['planted' as const] : []),
        ...(hasCommandersCompanion(character) ? ['companion' as const] : []),
        'gone',
    ];
}

/** La posizione di adesso. Una che la scheda non ha più (talento sopra il livello) vale «in mano», e torna risalendo */
export function getBannerPosition(character: Character): BannerPosition {
    const data = character.commanderTactics;
    // bannerPlanted: the flag of the older saves
    const stored = data?.bannerPosition ?? (data?.bannerPlanted ? 'planted' : 'held');
    return getBannerPositions(character).includes(stored) ? stored : 'held';
}

export function setBannerPosition(character: Character, position: BannerPosition): Character {
    return {
        ...character,
        commanderTactics: {
            ...character.commanderTactics,
            preparedTactics: character.commanderTactics?.preparedTactics ?? [],
            bannerPosition: position,
            bannerPlanted: position === 'planted',
        },
    };
}
