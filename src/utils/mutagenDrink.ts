/**
 * Cosa succede nel momento in cui si beve un mutageno, da qualunque via: libreria degli effetti e interruttori del modale
 * dell'Alchimista. Il GM non può donare un mutageno (nessuna voce è «subìta», sessionGift.ts li ignora).
 *
 * Privilegio Mutagenista (Player Core 2): «When you use a mutagen, you gain a number of temporary Hit Points equal to your
 * Intelligence modifier (minimum 0) plus half your level. These temporary Hit Points last for 1 minute or until the mutagen's
 * duration expires, whichever comes first. You can't gain temporary HP from drinking a mutagen again for 1 minute.»
 * Come per gli altri PF temporanei della scheda, quando scadono li abbassa il giocatore.
 */
import type { ActiveEffect, Character } from '../types/character';
import { activateEffectFromItem } from './itemEffectUse';
import { isMutagenOn, mutagenDurationFactor, physicalMutagenOfKey } from './mutagenRules';
import { hasMutagenCard } from './alchemistPhysicalMutagens';
import { getMutagenistTemporaryHP } from './alchemistResearchField';
import { classViewOf } from './classFeatureOf';
import { MUTAGEN_MINUTE_ROUNDS, withoutMutagenDose } from './mutagenTimers';

/** I PF temporanei del Mutagenista (anche se l'Alchimista è la seconda classe); 0 per gli altri */
export function mutagenistTempHp(character: Character): number {
    const view = classViewOf(character, 'Alchemist');
    return view ? getMutagenistTemporaryHP(view) : 0;
}

/** Estendere Elisir: il contatore del mutageno appena bevuto raddoppia */
function extendCounter(character: Character, key: string): Character {
    const effect = character.activeEffects?.find(e => e.id === key);
    if (!effect?.roundsRemaining || mutagenDurationFactor(character, effect) === 1) return character;
    return { ...character, activeEffects: character.activeEffects!.map(e => (e === effect ? { ...e, roundsRemaining: effect.roundsRemaining! * 2 } : e)) };
}

export function drinkMutagen(before: Character, key: string): Character {
    // L'interruttore del modale e la carta accesa dello stesso mutageno sono una bevuta sola: quella della carta
    const physical = physicalMutagenOfKey(key);
    if (physical && hasMutagenCard(before, physical)) return before;
    // Una dose nuova: la fiala di campo e l'additivo di quella di prima non valgono per lei
    const character = extendCounter(withoutMutagenDose(before, key), key);
    const value = mutagenistTempHp(character);
    if (value <= 0 || character.mutagenTempHpLock || !isMutagenOn(character, key)) return character;
    const temporary = Math.max(character.hitPoints.temporary || 0, value);
    return { ...character, hitPoints: { ...character.hitPoints, temporary }, mutagenTempHpLock: { roundsRemaining: MUTAGEN_MINUTE_ROUNDS } };
}

/** Un effetto acceso dalla libreria: quello che fa `activateEffectFromItem`, più la bevuta se è un mutageno */
export function activateDrunkEffect(character: Character, effect: ActiveEffect): Character {
    return drinkMutagen(activateEffectFromItem(character, effect), effect.id);
}
