/**
 * Scelte che il concedente pubblica insieme a un'offerta di aura (B729 Giuramento del Difensore, B730 Aura di Fede): le decide lui (il tratto del giorno, la santificazione),
 * chi riceve le legge dall'offerta. Modulo foglia: lo importa `allyOffers.ts`.
 */
import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getChampionSanctificationTrait } from './sanctificationTrait';

/** Tratti tra cui il Campione giura (Oath of the Defender); celestial non con holy, fiend non con unholy */
export const OATH_DEFENDER_TRAITS = ['aberration', 'celestial', 'dragon', 'fiend', 'undead'] as const;
export type OathDefenderTrait = typeof OATH_DEFENDER_TRAITS[number];

const OATH_DEFENDER_FEAT = { slug: 'oath-of-the-defender', rawId: 'imBsp1Tg7KMut4Lf' };
/** Chiave della scelta giornaliera nel `choiceMap` del talento (`camelFlag('oath-of-the-defender')`, letta dal pannello situazionale) */
export const OATH_DEFENDER_PICK_FLAG = 'oathOfTheDefender';

/** celestial non si puo' giurare da holy, fiend da unholy (testo del talento) */
export function isOathTraitForbidden(character: Character, trait: string): boolean {
    const sanctification = getChampionSanctificationTrait(character);
    return (trait === 'celestial' && sanctification === 'holy') || (trait === 'fiend' && sanctification === 'unholy');
}

/** Il tratto giurato oggi (scelta giornaliera del talento), o `undefined` se non l'ha scelto o non e' ammesso dalla santificazione */
export function getOathOfTheDefenderTrait(character: Character): OathDefenderTrait | undefined {
    const feat = getEffectiveFeats(character).find(f => (f.featId === OATH_DEFENDER_FEAT.slug || f.featId === OATH_DEFENDER_FEAT.rawId) && f.level <= character.level);
    const picked = feat?.choiceMap?.[OATH_DEFENDER_PICK_FLAG]?.toLowerCase();
    const trait = OATH_DEFENDER_TRAITS.find(t => t === picked);
    if (!trait) return undefined;
    return isOathTraitForbidden(character, trait) ? undefined : trait;
}

/** La scelta (flag → valore) che l'offerta porta, o `undefined` se il concedente non puo' ancora offrirla */
export function getAllyOfferChoices(character: Character, from: 'oath-trait' | 'sanctification'): Record<string, string> | undefined {
    if (from === 'oath-trait') {
        const trait = getOathOfTheDefenderTrait(character);
        return trait ? { trait } : undefined;
    }
    const sanctification = getChampionSanctificationTrait(character);
    return sanctification ? { trait: sanctification } : undefined;
}
