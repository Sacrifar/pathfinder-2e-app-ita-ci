/**
 * I contatori dei mutageni che calano coi turni: l'attesa dei PF temporanei e le fiale di campo bevute. Modulo senza dipendenze: lo
 * leggono turnEffects.ts, mutagenDrink.ts e mutagenDuration.ts.
 */
import type { Character } from '../types/character';

/** «1 minute»: 10 rounds */
export const MUTAGEN_MINUTE_ROUNDS = 10;

/** «You can't gain temporary HP from drinking a mutagen again for 1 minute»: l'attesa finisce */
export function clearMutagenTempHpLock(character: Character): Character {
    return character.mutagenTempHpLock ? { ...character, mutagenTempHpLock: undefined } : character;
}

/** Gli stessi contatori delle fiale, cambiati da `next` (0 o meno = finita) */
function mapVials(character: Character, next: (rounds: number, key: string) => number): Character {
    const vials = Object.entries(character.mutagenVials ?? {});
    const kept = vials.map(([key, rounds]) => [key, next(rounds, key)] as const).filter(([, rounds]) => rounds > 0);
    if (kept.length === vials.length && kept.every(([key, rounds]) => character.mutagenVials![key] === rounds)) return character;
    return { ...character, mutagenVials: kept.length ? Object.fromEntries(kept) : undefined };
}

/** La fiala di campo di un mutageno finisce (un minuto passato, o una dose nuova) */
export const withoutMutagenVial = (character: Character, key: string): Character =>
    mapVials(character, (rounds, k) => (k === key ? 0 : rounds));

/** Mette o toglie la spunta del Mutageno Ardente su un mutageno */
export function setMutagenBlazing(character: Character, key: string, on: boolean): Character {
    const keys = character.mutagenBlazing ?? [];
    if (keys.includes(key) === on) return character;
    const next = on ? [...keys, key] : keys.filter(k => k !== key);
    return { ...character, mutagenBlazing: next.length ? next : undefined };
}

/** La dose di quel mutageno non c'è più (finita, o una nuova al suo posto): con lei la fiala di campo e il Mutageno Ardente */
export const withoutMutagenDose = (character: Character, key: string): Character =>
    setMutagenBlazing(withoutMutagenVial(character, key), key, false);

/** All'inizio del turno: un round in meno */
export function tickMutagenTimers(character: Character): Character {
    const lock = character.mutagenTempHpLock;
    const ticked = mapVials(character, rounds => rounds - 1);
    if (!lock) return ticked;
    const left = lock.roundsRemaining - 1;
    return left > 0 ? { ...ticked, mutagenTempHpLock: { roundsRemaining: left } } : clearMutagenTempHpLock(ticked);
}

/** Fine del combattimento: l'attesa dei PF temporanei è passata, le fiale all'ultimo round finiscono */
export function endMutagenTimersWithEncounter(character: Character): Character {
    return mapVials(clearMutagenTempHpLock(character), rounds => (rounds === 1 ? 0 : rounds));
}
