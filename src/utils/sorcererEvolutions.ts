/**
 * Talenti Stregone che aggiungono slot o incantesimi al repertorio (Divine/Primal Evolution,
 * Bloodline Perfection, Greater Mental Evolution). Funzioni pure, usate da classSpellExtras e SpellsPanel.
 * Gli id Foundry (_id) sono accettati accanto agli slug: migrateFeatIds riscrive gli _id in slug.
 */
import type { Character, InnateSpell, RestrictedSlot } from '@/types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getFeatById, getSpells, type LoadedSpell } from '../data/pf2e-loader';
import { getSpellByStoredId } from './spellSlug';
import { getDeityById } from '../data/deities';
import { classViewOf } from './classFeatureOf';
import { qualifyingBloodlineTradition } from './bloodlineSkills';
import { getEffectiveFeats } from './featSlotUsage';
import { getMaxSlotRank } from './spellRanks';
import { applyClassResources, type ClassResource, type SourcePlan } from './classResources';

const FEAT_IDS = {
    divineEvolution: ['divine-evolution', 'WHOCaVobY7N3UTtA'],
    primalEvolution: ['primal-evolution', 'K3TasgeZLJQ84qtZ'],
    bloodlinePerfection: ['bloodline-perfection', '6SEDoht4dXEJE5SW'],
    greaterMentalEvolution: ['greater-mental-evolution', '8HYfYT4fHtxXP199'],
} as const;

export function isSorcerer(character: Character): boolean {
    const id = getClassIdByName('Sorcerer');
    return !!id && character.classId === id;
}

function hasFeatAtLevel(character: Character, ids: readonly string[]): boolean {
    const level = character.level || 1;
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 1) <= level);
}

type InnateOrigin = Partial<Pick<InnateSpell, 'sourceType' | 'sourceKey' | 'source' | 'itemGrantKey'>>;

function isAncestralInnate(row: InnateOrigin): boolean {
    if (row.itemGrantKey) return false;
    if (row.sourceType === 'heritage') return true;
    if (row.sourceType !== 'feat') return false;
    // Legacy rows without a registry key stored an id, a slug or the English name.
    const feat = row.sourceKey ? getFeatById(row.sourceKey)
        : getFeatById(row.source) ?? getFeatById(row.source?.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, ''));
    return feat?.category === 'ancestry';
}

export function triggersAncestralBloodMagic(character: Character, origin: InnateOrigin | string): boolean {
    if (!hasFeatAtLevel(character, ['ancestral-blood-magic', 'avCmIwmwJH7d7gri'])) return false;
    if (typeof origin !== 'string') return isAncestralInnate(origin);
    // A slotted spell must have entered the repertoire through Ancestral Mage.
    return !!character.spellcasting?.grantedSpells?.includes(origin) && getAncestralMageSpellIds(character).includes(origin);
}

/** Bloodline Perfection (liv 20): un secondo slot di 10° rango oltre a quello di Bloodline Paragon. */
export function getSorcererExtraTenthSlots(character: Character): number {
    return isSorcerer(character) && (character.level || 1) >= 20 && hasFeatAtLevel(character, FEAT_IDS.bloodlinePerfection) ? 1 : 0;
}

/**
 * Divine/Primal Evolution: uno slot extra del rango piu' alto, utilizzabile solo per i due incantesimi del talento
 * (anche se non sono nel repertorio). I contatori `used` sono conservati.
 */
export function buildSorcererEvolutionSlots(character: Character, topRank: number, previous: RestrictedSlot[] | undefined): RestrictedSlot[] {
    if (!isSorcerer(character) || topRank < 1) return [];
    const out: RestrictedSlot[] = [];
    const used = (source: RestrictedSlot['source']) => previous?.find(p => p.source === source)?.used ?? 0;
    const tradition = qualifyingBloodlineTradition(character);
    if (tradition === 'divine' && hasFeatAtLevel(character, FEAT_IDS.divineEvolution)) {
        out.push({ source: 'sorcerer-divine-evolution', rank: topRank, max: 1, used: Math.min(used('sorcerer-divine-evolution'), 1), allowed: ['heal', 'harm'] });
    }
    if (tradition === 'primal' && hasFeatAtLevel(character, FEAT_IDS.primalEvolution)) {
        out.push({ source: 'sorcerer-primal-evolution', rank: topRank, max: 1, used: Math.min(used('sorcerer-primal-evolution'), 1), allowed: ['summon-animal', 'summon-plant-or-fungus'] });
    }
    return out;
}

/** Greater Mental Evolution (liv 16): +1 incantesimo nel repertorio per ogni rango che sai lanciare. */
export function getSorcererRepertoireBonus(character: Character, spellSlots: Record<number, { max: number }> | undefined): Record<number, number> {
    if (!isSorcerer(character) || !hasFeatAtLevel(character, FEAT_IDS.greaterMentalEvolution)) return {};
    const out: Record<number, number> = {};
    for (const [r, s] of Object.entries(spellSlots || {})) {
        if (Number(r) >= 1 && s.max > 0) out[Number(r)] = 1;
    }
    return out;
}

/**
 * Trucchetti del repertorio oltre quelli base: lo Stregone sceglie 4 trucchetti + 1 del lignaggio (5 in tutto, Player Core 2),
 * quindi il Dono-trucchetto e' gia' dentro il limite di 5; per l'Oracolo il limite base (5 a scelta) non lo include.
 * `giftCantrips` = Doni di rango 0 del personaggio. Pure.
 */
export function getGiftCantripLimitBonus(character: Character, giftCantrips: number): number {
    return isSorcerer(character) ? 0 : giftCantrips;
}

// ============================================================
// Talenti di Stregone con effetto calcolato (liv 1-18)
// ============================================================

const MORE_IDS = {
    ancestralMage: ['ancestral-mage', 'YNk0BekymS3bBvCT'],
    divertingVortex: ['diverting-vortex', 'PqZZSo06BH5N7x7C'],
    greaterPhysical: ['greater-physical-evolution', 'O1qdoz5N3G4yvHcH'],
    greaterVital: ['greater-vital-evolution', 'ND3nKsXCDBShUgYc'],
    bloodlineConduit: ['bloodline-conduit', 'AmfO4FHmfFr0oNi9'],
    soulsight: ['soulsight-sorcerer', 'YGBPIpHaOgCsa2qO'],
    blessedBlood: ['blessed-blood-sorcerer', '82ATEfDMPkZDxV5H'],
} as const;

/** Soulsight (Stregone, liv 8): spiritsense impreciso a 60 ft (il talento non ha regole Foundry). */
export function hasSorcererSoulsight(character: Character): boolean {
    if (!hasFeatAtLevel(character, MORE_IDS.soulsight)) return false;
    const tradition = qualifyingBloodlineTradition(classViewOf(character, 'Sorcerer') ?? character);
    return tradition === 'divine' || tradition === 'occult';
}

const EVOLUTION_IDS_FOR_RESOURCE = ['occult-evolution', 'lL2fQJ2oRyBgga8Q'] as const;

const FREE_CAST_RESOURCES: ClassResource[] = ([
    { id: 'sorcerer-greater-vital-evolution', ids: MORE_IDS.greaterVital, name: 'Greater Vital Evolution', max: 2, frequency: 'daily',
        description: 'Due volte al giorno puoi lanciare un incantesimo dopo aver esaurito gli slot del suo grado. I due incantesimi devono essere di gradi diversi. / Twice per day, cast a spell after running out of slots of that rank. The two spells must be of different ranks.' },
    { id: 'sorcerer-greater-physical-evolution', ids: MORE_IDS.greaterPhysical, name: 'Greater Physical Evolution', max: 1, frequency: 'daily',
        description: 'Una volta al giorno usa uno slot per lanciare una forma da battaglia di metamorfosi comune di quel grado come incantesimo distintivo (anche lo slot extra di Evoluzione Primeva). / Once per day, use a spell slot, including the extra slot from Primal Evolution, to cast a common polymorph battle form of that rank as a signature spell.' },
    { id: 'sorcerer-occult-evolution', ids: EVOLUTION_IDS_FOR_RESOURCE, name: 'Occult Evolution', max: 1, frequency: 'daily',
        description: 'Una volta al giorno dedica 1 minuto ad aggiungere al repertorio un incantesimo occulto mentale che non conosci. Lo perdi ai prossimi preparativi giornalieri. / Once per day, spend 1 minute to add a mental occult spell you do not know to your repertoire until your next daily preparations.' },
    { id: 'sorcerer-bloodline-conduit', ids: MORE_IDS.bloodlineConduit, name: 'Bloodline Conduit', max: 1, frequency: 'per-encounter',
        description: 'Una volta al minuto, se la tua prossima azione è Lanciare un Incantesimo di grado 5 o inferiore senza durata, non consumi lo slot. / Once per minute, if your next action is to Cast a Spell of rank 5 or lower with no duration, you keep the slot.' },
] as const).map(({ ids, max, description, ...info }) => ({
    // The recalculation runs on the whole character: the class may be the first or (Dual Class) the second
    ...info, max: c => {
        const view = classViewOf(c, 'Sorcerer');
        if (!view || !hasFeatAtLevel(c, ids)) return 0;
        if (info.id === 'sorcerer-occult-evolution' && qualifyingBloodlineTradition(view) !== 'occult') return 0;
        return max;
    }, description: () => description,
}));

/**
 * Lanci gratuiti dei talenti Greater Vital Evolution, Greater Physical Evolution e Bloodline Conduit come risorse del pannello Risorse.
 * Ricostruite a ogni ricalcolo (togliere il talento toglie la risorsa) conservando gli usi (classResources.ts). Pure.
 */
export function applySorcererFreeCasts(character: Character, sourcePlan?: SourcePlan): Character {
    return applyClassResources(character, FREE_CAST_RESOURCES, sourcePlan);
}

/**
 * Ancestral Mage (liv 10): gli incantesimi innati di un'ereditarieta' o di un talento di ascendenza entrano nel repertorio
 * (lanciabili con gli slot). Ids unici, calcolati dagli incantesimi innati gia' presenti. Pure.
 */
export function getAncestralMageSpellIds(character: Character): string[] {
    if (!isSorcerer(character) || !hasFeatAtLevel(character, MORE_IDS.ancestralMage)) return [];
    const out: string[] = [];
    for (const sp of character.spellcasting?.innateSpells || []) {
        if (!isAncestralInnate(sp)) continue;
        if (!out.includes(sp.spellId)) out.push(sp.spellId);
    }
    return out;
}

/** Aggiunge i Doni di Ancestral Mage al repertorio e a grantedSpells (rimossi al ricalcolo successivo se il talento sparisce). */
export function applyAncestralMage(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc) return character;
    const ids = getAncestralMageSpellIds(character).filter(id => !sc.knownSpells.includes(id));
    if (ids.length === 0) return character;
    return { ...character, spellcasting: { ...sc, knownSpells: [...sc.knownSpells, ...ids], grantedSpells: [...(sc.grantedSpells || []), ...ids] } };
}

/**
 * Diverting Vortex (azione, liv 6): +1 di stato alla CA contro attacchi a distanza (armi e senz'armi fisici) fino al prossimo turno,
 * dopo aver lanciato un incantesimo non trucchetto. Offerto come modificatore opzionale sulla CA.
 */
export function getSorcererFeatRollModifiers(character: Character): Array<import('./situationalEffects').OptionalRollModifier> {
    if (!isSorcerer(character) || !hasFeatAtLevel(character, MORE_IDS.divertingVortex)) return [];
    return [{
        id: 'class:diverting-vortex',
        name: 'Diverting Vortex',
        bonus: 1,
        bonusType: 'status',
        selectors: ['ac'],
        conditions: ['contro attacchi a distanza con arma o senz\'armi fisici, fino al prossimo turno dopo un incantesimo non trucchetto'],
        source: 'Diverting Vortex',
    }];
}

/** Blessed Blood (Stregone, liv 1): fino a 3 incantesimi della divinita' aggiunti alla lista (scelti, per nome inglese). */
export const BLESSED_BLOOD_SLOTS = 3;
export function getBlessedBloodEntryIndex(character: Character): number {
    if (!isSorcerer(character)) return -1;
    const level = character.level || 1;
    const entry = getEffectiveFeats(character).find(f => (f.level ?? 1) <= level && MORE_IDS.blessedBlood.includes(f.featId as never));
    // feats-grezzo: l'indice punta alla lista completa (character.feats[index].choiceMap); la voce e' gia' filtrata da getEffectiveFeats
    return entry ? (character.feats || []).indexOf(entry) : -1;
}
export function getBlessedBloodOptions(character: Character): string[] {
    if (qualifyingBloodlineTradition(character) !== 'divine') return [];
    const deity = character.deityId ? getDeityById(character.deityId) : undefined;
    return (deity?.spells || []).map(s => s.name);
}
export function getBlessedBloodSpellNames(character: Character): string[] {
    const index = getBlessedBloodEntryIndex(character);
    if (index < 0) return [];
    const options = getBlessedBloodOptions(character);
    const out: string[] = [];
    for (let i = 0; i < BLESSED_BLOOD_SLOTS; i++) {
        // feats-grezzo: scelta salvata nella voce trovata per indice (la voce e' gia' filtrata da getBlessedBloodEntryIndex)
        const v = character.feats[index].choiceMap?.[`blessed${i}`];
        if (v && options.includes(v) && !out.includes(v)) out.push(v);
    }
    return out;
}

// ============================================================
// Arcane Evolution / Occult Evolution (liv 4): incantesimo scelto ogni giorno
// ============================================================

const EVOLUTION_IDS = {
    arcane: ['arcane-evolution', 'qxh4evekG28Gt1vj'],
    occult: ['occult-evolution', 'lL2fQJ2oRyBgga8Q'],
} as const;

/** Chiave in `choiceMap` del talento con l'incantesimo scelto per il giorno. */
export const EVOLUTION_SPELL_KEY = 'dailySpell';

function getEvolutionEntryIndex(character: Character, kind: 'arcane' | 'occult'): number {
    if (!isSorcerer(character) || qualifyingBloodlineTradition(character) !== kind) return -1;
    const level = character.level || 1;
    const entry = getEffectiveFeats(character).find(f => (f.level ?? 1) <= level && (EVOLUTION_IDS[kind] as readonly string[]).includes(f.featId));
    // feats-grezzo: l'indice punta alla lista completa (character.feats[i].choiceMap); la voce e' gia' filtrata da getEffectiveFeats
    return entry ? (character.feats || []).indexOf(entry) : -1;
}

function evolutionChoices(character: Character, kind: 'arcane' | 'occult') {
    const i = getEvolutionEntryIndex(character, kind);
    // feats-grezzo: scelta salvata nella voce trovata per indice (la voce e' gia' filtrata da getEvolutionEntryIndex)
    return i < 0 ? undefined : character.feats[i].choiceMap;
}

/** Incantesimo scelto per il giorno (id) dal talento, o undefined. */
export function getEvolutionPick(character: Character, kind: 'arcane' | 'occult'): string | undefined {
    return evolutionChoices(character, kind)?.[EVOLUTION_SPELL_KEY] || undefined;
}

/**
 * Arcane Evolution: firma per il giorno se già noto, altrimenti prestito al grado scelto.
 */
export function getArcaneEvolutionOptions(character: Character): LoadedSpell[] {
    if (getEvolutionEntryIndex(character, 'arcane') < 0) return [];
    const top = getMaxSlotRank(character);
    const known = new Set(character.spellcasting?.knownSpells || []);
    return getSpells().filter(s => s.rank >= 1 && s.rank <= top && !s.isRitual && !s.traits.includes('focus') && !s.traits.includes('cantrip')
        && (known.has(s.id) || s.traditions.includes('arcane')));
}

/** Occult Evolution: incantesimi occulti mentali che non conosci, di rango castabile. */
export function getOccultEvolutionOptions(character: Character): LoadedSpell[] {
    if (getEvolutionEntryIndex(character, 'occult') < 0) return [];
    const top = getMaxSlotRank(character);
    const known = new Set(character.spellcasting?.knownSpells || []);
    const pick = getEvolutionPick(character, 'occult');
    return getSpells().filter(s => s.rank <= top && s.traditions.includes('occult') && s.traits.includes('mental') && !s.isRitual
        && (s.id === pick || !known.has(s.id)));
}

/** Class grants are rebuilt before evolutions. Only the loan is granted with a placed rank, even at base rank. */
export function isArcaneLoan(character: Character, spellId: string): boolean {
    const sc = character.spellcasting;
    return getEvolutionPick(character, 'arcane') === spellId &&
        (!sc?.knownSpells.includes(spellId) || !!sc.itemGrantedSpells?.includes(spellId)
            || (!!sc.grantedSpells?.includes(spellId) && !!sc.spellRanks?.[spellId]));
}

export function isArcaneEvolutionSignature(character: Character, spellId: string): boolean {
    return getEvolutionPick(character, 'arcane') === spellId && !isArcaneLoan(character, spellId);
}

/** Incantesimi scelti dai due talenti che non sono nel repertorio: aggiunti temporaneamente. Pure. */
export function getEvolutionTempSpellIds(character: Character): string[] {
    const out: string[] = [];
    for (const kind of ['arcane', 'occult'] as const) {
        const id = getEvolutionPick(character, kind);
        if (id && !out.includes(id)) out.push(id);
    }
    return out;
}

/** Aggiunge al repertorio (e a grantedSpells, ricalcolati ogni volta) gli incantesimi temporanei dei due talenti. */
export function applySorcererEvolutionSpells(character: Character): Character {
    const sc = character.spellcasting;
    if (!sc) return character;
    const ids = getEvolutionTempSpellIds(character).filter(id => !sc.knownSpells.includes(id));
    if (ids.length === 0) return character;
    const arcane = getEvolutionPick(character, 'arcane');
    let spellRanks = sc.spellRanks;
    if (arcane && ids.includes(arcane)) {
        const spell = getSpellByStoredId(arcane);
        const choice = evolutionChoices(character, 'arcane')?.dailyRank;
        const rank = Number(choice || spell?.rank);
        if (!spell || !spell.rank || !Number.isInteger(rank) || rank < spell.rank || !sc.spellSlots[rank]?.max) {
            ids.splice(ids.indexOf(arcane), 1);
        } else {
            spellRanks = { ...spellRanks, [arcane]: rank };
        }
    }
    if (!ids.length) return character;
    return { ...character, spellcasting: { ...sc, spellRanks, knownSpells: [...sc.knownSpells, ...ids], grantedSpells: [...(sc.grantedSpells || []), ...ids] } };
}
