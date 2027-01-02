/**
 * Quali incantesimi distintivi occupano un posto adesso, quali se ne possono aggiungere e quali sono di troppo.
 * «For each spell rank you have access to, choose one spell of that rank»: ogni rango con slot è un posto, e un incantesimo
 * può occupare il suo rango base o uno a cui è imparato potenziato. Signature Spell Expansion aggiunge 2 posti per ranghi
 * base 3 o meno. Il blocco di una dedica ha solo un numero di posti, senza vincolo di rango.
 * Niente viene mai tolto dalle scelte salvate: quelle sopra il livello o fuori dal repertorio restano e non contano.
 */
import type { Character } from '../types/character';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
import { getClassIdByName } from '../data/classMetadata';
import { getEffectiveFeats } from './featSlotUsage';
import { getCountedSignatureSpells } from './reanimatorFeats';
import { isSacredSignature } from './sacredSpells';
import { getSpellByStoredId } from './spellSlug';
import { hasUltimatePolymath } from './ultimatePolymath';
import { learnedSpellRank } from './spellRanks';
import { sorcererGiftRanks } from './sorcererCrossblood';
import { getEffectiveRepertoire, polymathPreparation } from './esotericPolymath';
import { getAncestralMageSpellIds, getEvolutionPick, isArcaneLoan } from './sorcererEvolutions';

interface Candidate { id: string; baseRank: number; ranks: number[] }
/** `rank` assente: posto senza rango (extra dell'espansione, posti di una dedica) */
interface Place { rank?: number; accepts: (c: Candidate) => boolean }

export interface SignatureConflict {
    /** Ranghi contesi; vuoto se il troppo non dipende dal rango */
    ranks: number[];
    spellIds: string[];
    /** Quanti se ne possono tenere tra `spellIds` */
    keep: number;
}

export type SignatureRefusal =
    | 'total'   // posti finiti
    | 'rank'    // quel rango ha già il suo
    | 'extra'   // resta solo un posto dell'espansione, che vuole rango base 3 o meno
    | 'locked'; // nessuno slot di quel rango

const ALL_RANKS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/**
 * Ranghi con gli slot d'evocazione di Master Summoner (e Legendary Summoner, 10°): vi si lanciano solo incantesimi
 * summon / incarnate, anche quando di quel rango non resta nessuno slot normale.
 */
export function getSummoningSlotRanks(character: Character): number[] {
    return (character.spellcasting?.restrictedSlots ?? [])
        .filter(s => s.source === 'master-summoner' && s.max > 0)
        .map(s => s.rank);
}

export function getAvailableSpellRanks(character: Character): number {
    return availableRanks(character).length;
}

/**
 * La dedica che dà il blocco incantesimi principale (es. Ladro con Bard Dedication), se c'è: i suoi incantesimi distintivi
 * vengono dai benefici base / esperto / maestro, non dai ranghi.
 */
export function getSignatureDedicationEntry(character: Character) {
    const archetypeCasting = character.spellcasting?.archetypeCasting;
    return archetypeCasting ? getDedicationSpellcastingList(character).find(d => `${d.archetype} Archetype` === archetypeCasting) : undefined;
}

/**
 * Quanti incantesimi distintivi può avere il personaggio: base + extra, i numeri del badge del pannello Incantesimi.
 * Privilegio Signature Spells (3° livello, uguale per Bardo, Oracolo, Psichico, Stregone ed Evocatore):
 * «For each spell rank you have access to, choose one spell of that rank». Nessuna classe ne dà altri da sé.
 */
export function getSignatureSpellBreakdown(character: Character): { base: number; extra: number; total: number } {
    const entry = getSignatureDedicationEntry(character);
    if ((character.level || 1) < 3) return { base: 0, extra: 0, total: 0 };
    const base = entry?.signatureSpells ?? getAvailableSpellRanks(character);
    const extra = getExtraSignatureSpells(character);
    return { base, extra, total: base + extra };
}

export function getSignatureSpellLimit(character: Character): number {
    return getSignatureSpellBreakdown(character).total;
}

/**
 * Incantesimi distintivi oltre a 1 per rango: solo Signature Spell Expansion (talento di 10° dello Stregone e dello
 * Psichico), «two additional signature spells», di rango base 3 o meno.
 */
export function getExtraSignatureSpells(character: Character): number {
    const archetype = character.spellcasting?.archetypeCasting;
    const matches = (cls: string) => archetype ? archetype === `${cls} Archetype` : character.classId && character.classId === getClassIdByName(cls);
    const ids = matches('Sorcerer') ? ['signature-spell-expansion', 'UjYHf7rlWTFJ0v0A']
        : matches('Psychic') ? ['signature-spell-expansion-psychic', 'C6BIHPqYiWM0wlvv']
            : undefined;
    // getEffectiveFeats: il `>= 10` non basta, la voce può stare in uno slot più alto (invariante del builder)
    if (!ids || (character.level || 1) < 10) return 0;
    return getEffectiveFeats(character).some(f => ids.includes(f.featId)) ? 2 : 0;
}

/** Con Master Summoner conta anche il rango il cui unico slot è diventato slot d'evocazione (come `getAvailableSpellRanks`) */
const availableRanks = (character: Character): number[] => [...new Set([
    ...Object.entries(character.spellcasting?.spellSlots ?? {}).filter(([, slot]) => slot && slot.max > 0).map(([rank]) => Number(rank)),
    ...getSummoningSlotRanks(character).filter(rank => rank < 10),
])].sort((a, b) => a - b);

/** Le scelte salvate che vogliono un posto: quelle date da un talento (Rianimatore, Sacred Spells) sono in più */
const countedChoices = (character: Character): string[] =>
    getCountedSignatureSpells(character).filter(id => !isSacredSignature(character, id));

/** `knownSpells` e `heightenedSpells` possono tenere l'id o lo slug del nome: si confrontano gli incantesimi risolti */
const spellIdOf = (stored: string): string => getSpellByStoredId(stored)?.id ?? stored;

/** Le scelte `ids` che possono occupare un posto: in repertorio, non trucchetti, con almeno uno dei `ranks` */
function candidatesOf(character: Character, ids: string[], ranks: number[]): Candidate[] {
    const prep = polymathPreparation(character);
    const repertoire = new Set(getEffectiveRepertoire(character, prep).map(spellIdOf));
    const gifts = sorcererGiftRanks(character);
    // A forgotten signature must not claim a place when the spell is only on loan today.
    const arcane = getEvolutionPick(character, 'arcane');
    const occult = getEvolutionPick(character, 'occult');
    if (prep && !prep.isInRepertoire) repertoire.delete(prep.id);
    if (arcane && isArcaneLoan(character, arcane)) repertoire.delete(arcane);
    if (occult && character.spellcasting?.grantedSpells?.includes(occult) && !gifts.has(occult)
        && !getAncestralMageSpellIds(character).includes(occult)) repertoire.delete(occult);
    const heightened = (character.spellcasting?.heightenedSpells ?? []).filter(h => !h._esotericPolymath)
        .map(h => ({ id: spellIdOf(h.spellId), rank: h.heightenedLevel }));
    return ids.flatMap(id => {
        const spell = getSpellByStoredId(id);
        if (!spell || spell.rank < 1) return [];
        const learned = heightened.filter(h => h.id === spell.id && h.rank > spell.rank).map(h => h.rank);
        if (repertoire.has(spell.id)) {
            const sc = character.spellcasting!;
            const grants = gifts.get(spell.id) ?? [];
            learned.push(...grants);
            if (!grants.length || !sc.grantedSpells?.includes(spell.id)) learned.push(learnedSpellRank(sc, spell));
        }
        const usable = learned.filter(r => ranks.includes(r));
        return usable.length ? [{ id, baseRank: spell.rank, ranks: usable }] : [];
    });
}

function placesOf(character: Character, ranks: number[]): Place[] {
    const dedication = getSignatureDedicationEntry(character);
    const byRank: Place[] = dedication
        ? Array.from({ length: dedication.signatureSpells }, () => ({ accepts: () => true }))
        : ranks.map(rank => ({ rank, accepts: c => c.ranks.includes(rank) }));
    const extra: Place[] = Array.from({ length: getExtraSignatureSpells(character) }, () => ({ accepts: c => c.baseRank <= 3 }));
    return [...byRank, ...extra];
}

/** Assegnazione massima incantesimi → posti diversi (cammini aumentanti); `holder[p]` = indice di chi occupa il posto p */
function assign(candidates: Candidate[], places: Place[]): { holder: (number | undefined)[]; unplaced: number[] } {
    const holder: (number | undefined)[] = places.map(() => undefined);
    const place = (i: number, seen: Set<number>): boolean => places.some((p, index) => {
        if (seen.has(index) || !p.accepts(candidates[i])) return false;
        seen.add(index);
        const other = holder[index];
        if (other !== undefined && !place(other, seen)) return false;
        holder[index] = i;
        return true;
    });
    const unplaced = candidates.map((_, i) => i).filter(i => !place(i, new Set()));
    return { holder, unplaced };
}

/** Gruppi di scelte che si contendono troppo pochi posti: da ogni escluso si risale a chi occupa i posti che vorrebbe */
function conflictsOf(candidates: Candidate[], places: Place[]): SignatureConflict[] {
    const { holder, unplaced } = assign(candidates, places);
    let groups: { spells: Set<number>; places: Set<number> }[] = [];
    for (const start of unplaced) {
        const group = { spells: new Set([start]), places: new Set<number>() };
        for (const i of group.spells) { // il Set cresce mentre lo si scorre
            places.forEach((p, index) => {
                if (!p.accepts(candidates[i])) return;
                group.places.add(index);
                const other = holder[index];
                if (other !== undefined) group.spells.add(other);
            });
        }
        const overlapping = groups.filter(g => [...g.places].some(p => group.places.has(p)));
        for (const g of overlapping) {
            g.spells.forEach(i => group.spells.add(i));
            g.places.forEach(p => group.places.add(p));
        }
        groups = [...groups.filter(g => !overlapping.includes(g)), group];
    }
    return groups.map(g => {
        const ranks = [...g.places].map(p => places[p].rank);
        return {
            ranks: ranks.every((r): r is number => r !== undefined) ? [...ranks].sort((a, b) => a - b) : [],
            spellIds: [...g.spells].sort((a, b) => a - b).map(i => candidates[i].id),
            keep: g.places.size,
        };
    });
}

/** Posti e scelte che contano al livello attuale (badge e caselle) */
function current(character: Character): { places: Place[]; active: Candidate[] } {
    if (getSignatureSpellBreakdown(character).total === 0) return { places: [], active: [] };
    const ranks = availableRanks(character);
    const places = placesOf(character, ranks);
    const candidates = candidatesOf(character, countedChoices(character), ranks);
    // Keep saved order. A flexible spell can move to another place to accommodate a later choice.
    const { unplaced } = assign(candidates, places);
    return { places, active: candidates.filter((_, i) => !unplaced.includes(i)) };
}

/** Only the player's choices, excluding signatures granted independently by feats. */
export function activeSignatureIds(character: Character): string[] {
    return character.spellcasting?.signatureSpells?.length ? current(character).active.map(c => c.id) : [];
}

/**
 * Gli avvisi chiedono di togliere solo ciò che è di troppo anche risalendo di livello: tutti i ranghi, e i posti dei talenti
 * in scheda presi più in alto (espansione, benefici della dedica). Scendere di livello non fa togliere scelte.
 */
function warnings(character: Character): SignatureConflict[] {
    if (getSignatureSpellBreakdown(character).total === 0) return [];
    const grown = { ...character, level: 20 };
    // anche i distintivi dati da un talento preso più in alto restano fuori dai posti
    return conflictsOf(candidatesOf(character, countedChoices(grown), ALL_RANKS), placesOf(grown, ALL_RANKS));
}

export function getSignatureSpellState(character: Character): {
    /** Le scelte salvate che occupano un posto ora (il numeratore del badge) */
    active: string[];
    conflicts: SignatureConflict[];
    /** Ultimate Polymath: tutto il repertorio è distintivo, non c'è niente da scegliere */
    all: boolean;
} {
    const all = hasUltimatePolymath(character);
    return { active: activeSignatureIds(character), conflicts: all ? [] : warnings(character), all };
}

/** Perché `spellId` non si può aggiungere ai distintivi; `null` se si può */
export function getSignatureRefusal(character: Character, spellId: string): SignatureRefusal | null {
    const { places, active } = current(character);
    if (active.length >= places.length) return 'total';
    const [added] = candidatesOf(character, [spellId], availableRanks(character));
    if (!added) return 'locked';
    const placed = (candidates: Candidate[], on: Place[]) => candidates.length - assign(candidates, on).unplaced.length;
    const before = placed(active, places);
    if (placed([...active, added], places) > before) return null;
    // Con i posti dell'espansione aperti a ogni rango ci starebbe: il vincolo che lo ferma è il rango base 3
    const anyRankExtras = places.map(p => (p.rank === undefined ? { accepts: () => true } : p));
    return placed([...active, added], anyRankExtras) > before ? 'extra' : 'rank';
}
