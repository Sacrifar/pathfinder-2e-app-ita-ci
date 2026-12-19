/**
 * Creature evocate (Pet di tipo `summon`): creazione, danni, durata e rimozione. Funzioni pure.
 *
 * Regole (Player Core p. 301, tratti Summoned e Minion; p. 419, Sostenere):
 * - la creatura e' un minion: agisce nel turno dell'evocatore (2 azioni, 0 reazioni), senza iniziativa propria;
 * - dura al massimo 1 minuto (10 round) e va sostenuta ogni turno; senza Sostenere l'incantesimo finisce a fine turno;
 * - a 0 PF o a fine incantesimo e' bandita.
 * Qui "finisce" e "bandita" sono stati da segnalare: la creatura non viene mai rimossa da sola (decisione di design).
 * Non tocca le statistiche del personaggio: nessun ricalcolo.
 */
import type { Character, Pet, SummonData } from '../types/character';
import type { GMMonster } from '../data/gmMonsters';
import { generateId } from './uuid';
import { orphanBaseStatblock, sameSummonModifiers, sanitizeSummonModifiers } from './summonModifiers';

/** Un minuto = 10 round (durata massima di un incantesimo summon sostenuto). */
export const SUMMON_DURATION_ROUNDS = 10;

export type SummonPet = Pet & { type: 'summon'; data: SummonData };

export function isSummonPet(pet: Pet): pet is SummonPet {
    return pet.type === 'summon';
}

export function getSummons(character: Pick<Character, 'pets'>): SummonPet[] {
    return (character.pets ?? []).filter(isSummonPet);
}

export interface CreateSummonedPetOptions {
    creatureId: string;
    sourceKind: SummonData['sourceKind'];
    sourceId?: string;
    sourceName?: string;
    /** Rango a cui e' stato lanciato (gia' potenziato). */
    castRank: number;
    /** Durata sostenuta (default sì). Con `false` la creatura non ha l'avviso di Sostenere. */
    requiresSustain?: boolean;
    /** Round di durata: default 10 se sostenuta, nessun limite altrimenti; `null` = nessun limite. */
    durationRounds?: number | null;
    /** PF temporanei iniziali (es. Staff of Summoning: pari al rango). */
    tempHp?: number;
    notes?: string;
    now?: number;
    id?: string;
}

function whole(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

/** Nuovo Pet `summon` da uno statblock (la copia e' indipendente dall'originale). Il turno del lancio conta come sostenuto. */
export function createSummonedPet(monster: GMMonster, options: CreateSummonedPetOptions): SummonPet {
    const requiresSustain = options.requiresSustain ?? true;
    const durationRounds = options.durationRounds === undefined
        ? (requiresSustain ? SUMMON_DURATION_ROUNDS : null)
        : options.durationRounds;
    const statblock = structuredClone(monster);
    const maxHp = Math.max(1, whole(monster.hp));
    const tempHp = whole(options.tempHp);
    const data: SummonData = {
        creatureId: options.creatureId,
        statblock,
        sourceKind: options.sourceKind,
        ...(options.sourceId ? { sourceId: options.sourceId } : {}),
        ...(options.sourceName ? { sourceName: options.sourceName } : {}),
        castRank: options.castRank,
        hp: { current: maxHp, max: maxHp },
        ...(tempHp > 0 ? { tempHp } : {}),
        ...(durationRounds === null ? {} : { roundsRemaining: Math.max(0, Math.floor(durationRounds)) }),
        requiresSustain,
        sustained: true,
        summonedAt: options.now ?? Date.now(),
        ...(options.notes ? { notes: options.notes } : {}),
    };
    return { id: options.id ?? generateId(), name: monster.name, type: 'summon', data };
}

// ------------------------------------------------------------------ stato

export type SummonStatus = 'active' | 'banished' | 'expired' | 'lapsed';

/** A 0 PF e' bandita; poi scaduta (round finiti), poi finita per mancato Sostenere. */
export function getSummonStatus(pet: SummonPet): SummonStatus {
    const { data } = pet;
    if (data.hp.current <= 0) return 'banished';
    if (data.roundsRemaining !== undefined && data.roundsRemaining <= 0) return 'expired';
    if (data.lapsed) return 'lapsed';
    return 'active';
}

// ------------------------------------------------------------------ PF

/** Il danno assorbe prima i PF temporanei, poi i PF (mai sotto 0). Quantita' non valida o negativa: nessun effetto. */
export function applySummonDamage(pet: SummonPet, amount: number): SummonPet {
    const damage = whole(amount);
    if (damage === 0) return pet;
    const temp = whole(pet.data.tempHp);
    const fromTemp = Math.min(temp, damage);
    const remaining = damage - fromTemp;
    const hp = { ...pet.data.hp, current: Math.max(0, pet.data.hp.current - remaining) };
    const { tempHp: _spent, ...rest } = pet.data;
    const left = temp - fromTemp;
    return { ...pet, data: { ...rest, ...(left > 0 ? { tempHp: left } : {}), hp } };
}

/** Cura fino al massimo. Una creatura a 0 PF e' gia' bandita: la cura non la riporta in campo. */
export function applySummonHealing(pet: SummonPet, amount: number): SummonPet {
    const heal = whole(amount);
    if (heal === 0 || pet.data.hp.current <= 0) return pet;
    const current = Math.min(pet.data.hp.max, pet.data.hp.current + heal);
    return current === pet.data.hp.current ? pet : { ...pet, data: { ...pet.data, hp: { ...pet.data.hp, current } } };
}

/** PF temporanei: non si sommano, vale il valore piu' alto (Player Core, PF temporanei). */
export function grantSummonTempHp(pet: SummonPet, amount: number): SummonPet {
    const granted = whole(amount);
    if (granted <= whole(pet.data.tempHp)) return pet;
    return { ...pet, data: { ...pet.data, tempHp: granted } };
}

// ------------------------------------------------------------------ durata e Sostenere

/** Segna la creatura come sostenuta in questo turno. Non fa nulla se l'effetto e' gia' finito (scaduta, bandita o non sostenuta). */
export function markSummonSustained(pet: SummonPet): SummonPet {
    if (pet.data.sustained || getSummonStatus(pet) !== 'active') return pet;
    return { ...pet, data: { ...pet.data, sustained: true } };
}

/**
 * Interruttore «Sostieni» della scheda (Player Core p. 301/419): comandata (sostenuta) in questo turno si', no. Spegnerlo
 * corregge un clic sbagliato prima di fine turno. Se a fine turno la creatura era risultata «finita» (non sostenuta),
 * riaccenderlo corregge un clic dimenticato: toglie l'avviso. Scaduta (round finiti) o bandita (0 PF): nessun effetto.
 */
export function toggleSummonSustained(pet: SummonPet): SummonPet {
    const { data } = pet;
    if (data.hp.current <= 0 || (data.roundsRemaining !== undefined && data.roundsRemaining <= 0)) return pet;
    if (data.lapsed) {
        const { lapsed: _lapsed, ...rest } = data;
        return { ...pet, data: { ...rest, sustained: true } };
    }
    return { ...pet, data: { ...data, sustained: !data.sustained } };
}

/** PF correnti impostati a mano (correzione): tra 0 e il massimo. Valore non numerico: nessun effetto. */
export function setSummonHp(pet: SummonPet, value: number): SummonPet {
    if (typeof value !== 'number' || !Number.isFinite(value)) return pet;
    const current = Math.min(pet.data.hp.max, whole(value));
    return current === pet.data.hp.current ? pet : { ...pet, data: { ...pet.data, hp: { ...pet.data.hp, current } } };
}

/**
 * Valore di un campo numerico in bozza (PF, PF temporanei) alla conferma (blur / Invio): il numero da applicare, oppure `null`
 * se la bozza e' vuota o non e' un numero (il campo torna al valore corrente, nessuna modifica).
 */
export function commitDraftNumber(text: string): number | null {
    const trimmed = text.trim();
    if (trimmed === '') return null;
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : null;
}

/** PF temporanei impostati a mano (correzione, anche al ribasso); 0 li toglie. Valore non numerico: nessun effetto. */
export function setSummonTempHp(pet: SummonPet, value: number): SummonPet {
    if (typeof value !== 'number' || !Number.isFinite(value)) return pet;
    const temp = whole(value);
    if (temp === whole(pet.data.tempHp)) return pet;
    const { tempHp: _old, ...rest } = pet.data;
    return { ...pet, data: { ...rest, ...(temp > 0 ? { tempHp: temp } : {}) } };
}

/**
 * Fine del turno dell'evocatore: una creatura che richiede Sostenere e non e' stata sostenuta risulta «finita» (avviso),
 * poi `sustained` si azzera. I round della durata calano invece all'inizio del turno (`countSummonRound`). Non rimuove nulla.
 */
export function tickSummonPet(pet: SummonPet): SummonPet {
    const { data } = pet;
    const lapsed = data.lapsed || (data.requiresSustain && !data.sustained);
    if (lapsed === !!data.lapsed && !data.sustained) return pet;
    const { lapsed: _old, ...rest } = data;
    return { ...pet, data: { ...rest, ...(lapsed ? { lapsed: true } : {}), sustained: false } };
}

/** Inizio del turno dell'evocatore (Player Core, «Durations»): un round in meno, mai sotto 0. Senza limite resta com'e'. */
export function countSummonRound(pet: SummonPet): SummonPet {
    const { roundsRemaining } = pet.data;
    if (roundsRemaining === undefined || roundsRemaining <= 0) return pet;
    return { ...pet, data: { ...pet.data, roundsRemaining: roundsRemaining - 1 } };
}

/** Applica `step` alle evocazioni del personaggio: stesso oggetto se nessuna cambia. */
function mapSummons(character: Character, step: (pet: SummonPet) => SummonPet): Character {
    const pets = character.pets;
    if (!pets || !pets.some(isSummonPet)) return character;
    let changed = false;
    const next = pets.map(pet => {
        if (!isSummonPet(pet)) return pet;
        const ticked = step(pet);
        if (ticked !== pet) changed = true;
        return ticked;
    });
    return changed ? { ...character, pets: next } : character;
}

/** Passo della catena di fine turno (turnEffects): il controllo di Sostenere. */
export const tickSummons = (character: Character): Character => mapSummons(character, tickSummonPet);

/** Passo della catena di inizio turno: i round della durata. */
export const countSummonRounds = (character: Character): Character => mapSummons(character, countSummonRound);

/** Combattimento finito: non ci sara' un altro inizio turno, chi ha un solo round rimasto scade. */
export const endOneRoundSummons = (character: Character): Character =>
    mapSummons(character, pet => (pet.data.roundsRemaining === 1 ? countSummonRound(pet) : pet));

// ------------------------------------------------------------------ elenco del personaggio

export function addSummon(character: Character, pet: SummonPet): Character {
    return { ...character, pets: [...(character.pets ?? []), pet] };
}

export function removeSummon(character: Character, petId: string): Character {
    const pets = character.pets ?? [];
    if (!pets.some(pet => pet.id === petId && isSummonPet(pet))) return character;
    return withoutSummonStates({ ...character, pets: pets.filter(pet => pet.id !== petId) }, [petId]);
}

/** The effects and conditions of a creature that is gone go with it (`minionStates`, utils/minionStates.ts: not imported, types read this module) */
function withoutSummonStates(character: Character, petIds: readonly string[]): Character {
    const states = character.minionStates;
    if (!states || !petIds.some(id => states[id])) return character;
    const rest = Object.fromEntries(Object.entries(states).filter(([id]) => !petIds.includes(id)));
    if (Object.keys(rest).length > 0) return { ...character, minionStates: rest };
    const { minionStates: _removed, ...others } = character;
    return others;
}

/** Sostituisce una evocazione con il risultato di `update`; stesso oggetto se `petId` non e' una evocazione o nulla cambia. */
export function updateSummon(character: Character, petId: string, update: (pet: SummonPet) => SummonPet): Character {
    const pets = character.pets ?? [];
    let changed = false;
    const next = pets.map(pet => {
        if (pet.id !== petId || !isSummonPet(pet)) return pet;
        const updated = update(pet);
        if (updated !== pet) changed = true;
        return updated;
    });
    return changed ? { ...character, pets: next } : character;
}

/** Riposo lungo: le evocazioni finiscono (durano al massimo 1 minuto). Famiglio, compagno ed eidolon restano. */
export function dismissSummonsOnRest(character: Character): Character {
    const pets = character.pets;
    if (!pets || !pets.some(isSummonPet)) return character;
    return withoutSummonStates({ ...character, pets: pets.filter(pet => !isSummonPet(pet)) }, pets.filter(isSummonPet).map(pet => pet.id));
}

// ------------------------------------------------------------------ dati salvati

function isFiniteNumber(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Sanifica le evocazioni lette da un salvataggio o da un'importazione (migrateCharacter): una voce `summon` senza statblock o
 * PF leggibili viene scartata, i campi mancanti ricevono un valore neutro. Gli altri Pet non si toccano. Stesso array se
 * non c'e' nulla da cambiare.
 */
export function sanitizeSummonPets(pets: Pet[]): Pet[] {
    let changed = false;
    const out: Pet[] = [];
    for (const pet of pets) {
        if (!isRecord(pet) || pet.type !== 'summon') { out.push(pet); continue; }
        const data = pet.data as unknown;
        if (!isRecord(data) || typeof data.creatureId !== 'string' || !isRecord(data.statblock) || !isRecord(data.hp)) {
            changed = true;
            continue;
        }
        if (typeof pet.id !== 'string' || !pet.id) { changed = true; continue; }
        const statblockHp = (data.statblock as Record<string, unknown>).hp;
        const max = isFiniteNumber(data.hp.max)
            ? Math.max(1, whole(data.hp.max))
            : (isFiniteNumber(statblockHp) ? Math.max(1, whole(statblockHp)) : 1);
        const current = isFiniteNumber(data.hp.current) ? Math.min(max, whole(data.hp.current)) : max;
        const clean: SummonData = {
            ...(data as unknown as SummonData),
            hp: { current, max },
            castRank: typeof data.castRank === 'number' && Number.isFinite(data.castRank) ? data.castRank : 1,
            requiresSustain: typeof data.requiresSustain === 'boolean' ? data.requiresSustain : true,
            sustained: typeof data.sustained === 'boolean' ? data.sustained : false,
            sourceKind: (['spell', 'feat', 'item', 'manual'] as const).includes(data.sourceKind as SummonData['sourceKind'])
                ? data.sourceKind as SummonData['sourceKind'] : 'manual',
            summonedAt: typeof data.summonedAt === 'number' && Number.isFinite(data.summonedAt) ? data.summonedAt : 0,
        };
        if (data.tempHp !== undefined) {
            const temp = whole(data.tempHp);
            if (temp > 0) clean.tempHp = temp; else delete clean.tempHp;
        }
        if (data.roundsRemaining !== undefined) {
            if (isFiniteNumber(data.roundsRemaining)) clean.roundsRemaining = whole(data.roundsRemaining);
            else delete clean.roundsRemaining;
        }
        if (data.lapsed !== undefined && data.lapsed !== true) delete clean.lapsed;
        if (data.modifiers !== undefined) {
            const restored = orphanBaseStatblock(data.modifiers);
            if (restored) clean.statblock = restored;
            const modifiers = sanitizeSummonModifiers(data.modifiers);
            if (modifiers) (clean as SummonData & { modifiers?: unknown }).modifiers = sameSummonModifiers(modifiers, data.modifiers) ? data.modifiers : modifiers;
            else delete (clean as SummonData & { modifiers?: unknown }).modifiers;
        }
        const name = typeof pet.name === 'string' && pet.name ? pet.name : (typeof (data.statblock as Record<string, unknown>).name === 'string' ? (data.statblock as Record<string, unknown>).name as string : '');
        const same = JSON.stringify(clean) === JSON.stringify(data) && name === pet.name;
        if (!same) changed = true;
        out.push(same ? pet : { ...pet, name, data: clean });
    }
    return changed ? out : pets;
}
