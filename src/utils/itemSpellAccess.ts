/**
 * Chi può lanciare l'incantesimo di una bacchetta o di una pergamena (lotto bacchette e pergamene, seguito dei bastoni).
 *
 * GM Core, «Casting Spells from a Wand» (`PF 2e - GM Core.txt` 17079): «To cast a spell from a wand, it must be on your spell list. Because you're the one casting the spell, use your spell
 * attack modifier and spell DC.» «Casting a Spell from a Scroll» (15585): «The spell must appear on your spell list. Because you're the one Casting the Spell, use your spell attack modifier and
 * spell DC.» Nessun limite di rango: il rango è quello fisso dell'oggetto, anche oltre l'ultimo slot di chi lo lancia (a differenza dei bastoni, 16704).
 *
 * Fuori lista (o senza nessuna lista) e senza Trick Magic Item l'incantesimo non si lancia; con il talento (Player Core 20383-20417, utils/trickMagicItem.ts) serve la prova (abilità della
 * tradizione che ha l'incantesimo, CD per livello dell'oggetto) e, riuscita, si lancia fino a «Fine turno» con attacco e CD del talento (livello come bonus, la più alta tra Int, Sag e Car).
 * La «lista» è quella del blocco di incantesimi principale (di classe o di una dedica che dà incantesimi): come per i bastoni, mai i numeri di quel blocco su una lista che non è la sua.
 * Lo stato di turno è `EquippedItem.trick`, lo stesso dei bastoni.
 */
import type { Character, EquippedItem } from '../types/character';
import { getGear, type LoadedSpell } from '../data/pf2e-loader';
import { getSpellListTradition, getTrickCheck, getTrickStatsOverride, type TrickCheck } from './trickMagicItem';
import { isSacredListSpell } from './sacredSpells';

export type ItemSpellAccessStatus =
    | 'ok' // nella propria lista, oppure con la prova di Trick Magic Item riuscita
    | 'no-list' // il personaggio non ha nessuna lista di incantesimi
    | 'not-on-list' // l'incantesimo non è nella lista del personaggio
    | 'trick-needed' // fuori lista, con Trick Magic Item: serve la prova
    | 'trick-failed' // la prova è fallita in questo turno
    | 'trick-locked'; // fallimento critico: niente fino al riposo lungo

export interface ItemSpellAccess {
    status: ItemSpellAccessStatus;
    canCast: boolean;
    /** Trick Magic Item: la prova (abilità, modificatore, CD) e se è già riuscita; assente se l'incantesimo è nella lista del personaggio */
    trick?: TrickCheck & { ready: boolean };
    /** Attacco e CD del lancio con l'inganno (livello come bonus; `keyMod` la più alta tra Int, Sag e Car): la finestra dei dadi li usa al posto di quelli del blocco principale */
    stats?: { keyMod: number; spellAttack: number; spellDC: number };
}

export { getSpellListTradition };

/** Livello dell'oggetto per la CD di Trick Magic Item: dal catalogo; altrimenti dalla tabella del rango (bacchetta generica 2r+1, pergamena generica 2r-1) */
export function itemSpellLevel(itemId: string, kind: 'wand' | 'scroll', rank: number): number {
    const gear = getGear().find(g => g.id === itemId);
    if (gear) return gear.level;
    return kind === 'wand' ? 2 * rank + 1 : Math.max(1, 2 * rank - 1);
}

/** I tratti dell'oggetto dal catalogo (tra cui un'eventuale tradizione: «the item's magic tradition» di Trick Magic Item) */
export const itemCatalogTraits = (itemId: string): string[] => getGear().find(g => g.id === itemId)?.traits ?? [];

/** L'accesso di `character` all'incantesimo `spell` di un oggetto di livello `itemLevel`; `item` porta lo stato di turno di Trick Magic Item (`item.trick`) */
export function getItemSpellAccess(character: Character, item: Pick<EquippedItem, 'trick'> | undefined, spell: Pick<LoadedSpell, 'id' | 'traditions'>, itemLevel: number, itemTraits?: readonly string[]): ItemSpellAccess {
    const tradition = getSpellListTradition(character);
    // Una prova fallita nel turno o fallita in modo critico vale per l'oggetto: «You can't use the item» (Player Core, Failure / Critical Failure), anche per una riga nella propria lista
    const blocked: ItemSpellAccessStatus | undefined = item?.trick?.locked ? 'trick-locked' : item?.trick?.failed ? 'trick-failed' : undefined;
    if (tradition && ((spell.traditions ?? []).includes(tradition) || isSacredListSpell(character, spell.id))) return blocked ? { status: blocked, canCast: false } : { status: 'ok', canCast: true };
    const gate: ItemSpellAccessStatus = tradition ? 'not-on-list' : 'no-list';
    const check = getTrickCheck(character, spell, itemLevel, itemTraits);
    if (!check) return blocked ? { status: blocked, canCast: false } : { status: gate, canCast: false };
    const ready = !!item?.trick?.ready; // il successo è dell'oggetto, per il resto del turno
    const status: ItemSpellAccessStatus = blocked ?? (ready ? 'ok' : 'trick-needed');
    const stats = getTrickStatsOverride(character, check.tradition);
    return { status, canCast: status === 'ok', trick: { ...check, ready }, ...(stats ? { stats } : {}) };
}
