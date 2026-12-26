/**
 * Uso al tavolo delle tattiche del Comandante (Battlecry!): TS che il nemico tira contro la CD di classe, numeri che dipendono dal livello e
 * usi limitati. La tabella è scritta a mano sul testo delle tattiche (la frequenza delle azioni non arriva dal loader); la confronta con i dati
 * tacticUse.test.ts. Le chiavi sono i nomi inglesi.
 */
import type { Character } from '../types/character';
import { getTactics } from '../data/tactics';

export type TacticSave = 'fortitude' | 'reflex' | 'will';
export type TacticFrequency = 'day' | '10min';

interface TacticUse {
    saves?: TacticSave[];
    /** «basic save»: il danno segue il grado di successo */
    basic?: boolean;
    frequency?: TacticFrequency;
}

export const TACTIC_USE: Record<string, TacticUse> = {
    'End It!': { saves: ['will'] },
    'Tactical Takedown': { saves: ['reflex'] },
    'Buckle-Cut Blitz': { saves: ['reflex'] },
    'Demoralizing Charge': { saves: ['will'] },
    'Stupefying Raid': { saves: ['will'] },
    'Seek and Destroy': { frequency: '10min' },
    'Bloody Guillotine': { saves: ['fortitude', 'will'], frequency: 'day' },
    'Corpse Crenellation': { frequency: '10min' },
    'Mirrored Wall': { saves: ['fortitude'], frequency: '10min' },
    'Piranha Assault': { frequency: '10min' },
    'Pop, Drop, and Lock': { frequency: '10min' },
    'Ready, Aim, Fire!': { frequency: '10min' },
    'Roaring Charge': { saves: ['will'], frequency: '10min' },
    'Cry Havoc!': { saves: ['fortitude'], basic: true, frequency: 'day' },
    "Executioner's Volley": { saves: ['will'], frequency: 'day' },
    'For Talmandor! For Freedom!': { frequency: 'day' },
    'Insta-Ballista': { frequency: 'day' },
    'Sanguine Revitalization': { saves: ['fortitude'], frequency: 'day' },
    "Valkyrie's Charge": { frequency: 'day' },
};

export interface TacticNumber {
    /** Chiave i18n con segnaposto {n} */
    key: string;
    n: number;
}

/** Numeri della tattica che dipendono dal personaggio */
export function getTacticNumbers(character: Character, name: string): TacticNumber[] {
    if (name === 'Piranha Assault') return [{ key: 'tactics.use.resistanceIgnored', n: character.level }];
    if (name === 'Seek and Destroy') return [{ key: 'tactics.use.precision', n: Math.floor(character.level / 2) }];
    return [];
}

export const isTacticUsed = (character: Character, tacticId: string): boolean => !!character.usedTactics?.includes(tacticId);

export function spendTactic(character: Character, tacticId: string): Character {
    if (isTacticUsed(character, tacticId)) return character;
    return { ...character, usedTactics: [...(character.usedTactics ?? []), tacticId] };
}

function withUsed(character: Character, used: string[]): Character {
    if (used.length === (character.usedTactics?.length ?? 0)) return character;
    const { usedTactics: _old, ...rest } = character;
    return used.length ? { ...rest, usedTactics: used } : rest as Character;
}

export const restoreTactic = (character: Character, tacticId: string): Character =>
    withUsed(character, (character.usedTactics ?? []).filter(id => id !== tacticId));

/** Riposo lungo: tornano tutte */
export const resetTacticUsesOnRest = (character: Character): Character => withUsed(character, []);

/** Sono passati 10 minuti (Rifocalizzare, fine dell'incontro): tornano quelle «una volta ogni 10 minuti» */
export function resetTenMinuteTactics(character: Character): Character {
    if (!character.usedTactics?.length) return character;
    const tenMinutes = new Set(getTactics().filter(t => TACTIC_USE[t.name]?.frequency === '10min').map(t => t.id));
    return withUsed(character, character.usedTactics.filter(id => !tenMinutes.has(id)));
}
