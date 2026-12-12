/**
 * Bloodrager (classe archetipo del Barbaro, War of Immortals): le funzioni della Dedizione e dei talenti Blood Magic
 * che non sono semplici numeri di calcolo.
 *  - Trucchetti: almeno uno deve richiedere un tiro per colpire (vincolo sulla scelta dei 2 trucchetti).
 *  - Lanciare un incantesimo del repertorio: diventi Drained 1 (o +1); si riduce solo con Harvest Blood.
 *  - Gli incantesimi del repertorio hanno il tratto rage mentre sei in furia (altrimenti, in furia, un'azione
 *    con il tratto concentrate non e' usabile).
 *  - Blood Rage: lanciando un incantesimo con tiro per colpire in furia, il danno extra della Furia si applica
 *    all'incantesimo, anche se manchi; Rising / Surging / Exultant Blood Magic lo aumentano in base a Drained.
 *  - Harvest Blood: Drained -1, PF temporanei pari al mod. di Costituzione, +1 circostanza ai TS contro gli
 *    incantesimi di quella creatura (toggle nel pannello situazionale).
 * Testi: War of Immortals (Bloodrager Instinct, Bloodrager Dedication, Rising / Surging / Exultant Blood Magic).
 */
import type { Character } from '../types/character';
import { getConditions, getSpellById, type LoadedSpell } from '../data/pf2e-loader';
import { getRageDamageBonus, getRageInstinct, isRaging } from './barbarianRage';
import { hasBarbarianFeat } from './barbarianFeatEffects';
import { getConditionSlug } from './conditionModifiers';
import { getAbilityModifier } from './pf2e-math';
import { setSituationToggle } from './situationalToggles';
import type { OptionalRollModifier } from './situationalEffects';

export const BLOODRAGER_ARCHETYPE_SLUG = 'bloodrager';
/** Atomo del toggle situazionale di Harvest Blood (+1 circostanza ai TS contro gli incantesimi della creatura) */
export const HARVEST_BLOOD_ATOM = 'self:effect:harvest-blood';
export const BLOODRAGER_CANTRIP_COUNT = 2;
const DRAINED_FALLBACK_ID = '4D2KBtexWXa6oUMR';
/** Marcatura della condizione Drained creata dai lanci / talenti del Bloodrager */
export const BLOODRAGER_DRAINED_SOURCE = 'bloodrager';

const MAIN_ENTRY_NAME = 'Bloodrager Archetype';

interface BloodragerEntryRef {
    /** `main`: il repertorio e' il lancio principale della scheda (Barbaro non incantatore); `entry`: voce archetipo */
    source: 'main' | 'entry';
    knownSpells: string[];
}

/** Repertorio del Bloodrager (Dedizione attiva al livello corrente); null se non c'e'. */
export function getBloodragerEntry(character: Character): BloodragerEntryRef | null {
    const sc = character.spellcasting;
    if (!sc) return null;
    if (sc.archetypeCasting === MAIN_ENTRY_NAME) return { source: 'main', knownSpells: sc.knownSpells || [] };
    const entries = [sc.archetypeEntry, ...(sc.archetypeEntries ?? [])];
    const entry = entries.find(e => e?.archetypeSlug === BLOODRAGER_ARCHETYPE_SLUG);
    return entry ? { source: 'entry', knownSpells: entry.knownSpells || [] } : null;
}

export function hasBloodragerSpellcasting(character: Character): boolean {
    return getBloodragerEntry(character) !== null;
}

/** Lo stesso incantesimo puo' stare nel repertorio con id slug o Foundry: confronto per id risolto. */
function sameSpell(a: string, b: string): boolean {
    if (a === b) return true;
    const sa = getSpellById(a);
    const sb = getSpellById(b);
    return !!sa && !!sb && sa.id === sb.id;
}

export function isBloodragerRepertoireSpell(character: Character, spellId: string): boolean {
    const entry = getBloodragerEntry(character);
    return !!entry && entry.knownSpells.some(id => sameSpell(id, spellId));
}

// ---------------------------------------------------------------------------
// 1) Vincolo del trucchetto con tiro per colpire
// ---------------------------------------------------------------------------

/** Lo spell richiede un tiro per colpire (tratto `attack`) */
export function spellRequiresAttackRoll(spell: Pick<LoadedSpell, 'traits'>): boolean {
    return (spell.traits || []).includes('attack');
}

export interface BloodragerCantripStatus {
    /** Trucchetti del repertorio scelti finora */
    known: number;
    hasAttackCantrip: boolean;
    /** Il prossimo trucchetto scelto deve avere il tiro per colpire (e' l'ultimo posto e nessuno lo ha ancora) */
    nextMustAttack: boolean;
    /** Tutti i trucchetti sono scelti e nessuno richiede il tiro per colpire (vincolo violato: avviso, nessuna cancellazione) */
    violated: boolean;
}

export function getBloodragerCantripStatus(character: Character): BloodragerCantripStatus | null {
    const entry = getBloodragerEntry(character);
    if (!entry) return null;
    const cantrips = entry.knownSpells.map(id => getSpellById(id)).filter((s): s is LoadedSpell => !!s && s.rank === 0);
    const hasAttackCantrip = cantrips.some(spellRequiresAttackRoll);
    return {
        known: cantrips.length,
        hasAttackCantrip,
        nextMustAttack: !hasAttackCantrip && cantrips.length === BLOODRAGER_CANTRIP_COUNT - 1,
        violated: !hasAttackCantrip && cantrips.length >= BLOODRAGER_CANTRIP_COUNT,
    };
}

// ---------------------------------------------------------------------------
// 2) Drained 1 quando lanci un incantesimo del repertorio (e Harvest Blood)
// ---------------------------------------------------------------------------

export function getDrainedValue(character: Pick<Character, 'conditions'>): number {
    const c = (character.conditions || []).find(cond => getConditionSlug(cond.id) === 'drained');
    return c ? Math.max(1, c.value ?? 1) : 0;
}

function drainedConditionId(character: Pick<Character, 'conditions'>): string {
    const existing = (character.conditions || []).find(cond => getConditionSlug(cond.id) === 'drained');
    if (existing) return existing.id;
    try {
        return getConditions().find(c => c.name.toLowerCase() === 'drained')?.id ?? DRAINED_FALLBACK_ID;
    } catch {
        return DRAINED_FALLBACK_ID;
    }
}

/** Cambia il valore di Drained di `delta` (la condizione sparisce a 0). */
export function changeDrained(character: Character, delta: number): Character {
    const current = getDrainedValue(character);
    const next = Math.max(0, current + delta);
    if (next === current) return character;
    const id = drainedConditionId(character);
    const others = (character.conditions || []).filter(c => getConditionSlug(c.id) !== 'drained');
    const kept = (character.conditions || []).find(c => getConditionSlug(c.id) === 'drained');
    // Drained creato dal Furiasangue: marcato, cosi' si puo' togliere al cambio istinto senza toccare quello messo a mano
    const entry = kept ? { ...kept, id, value: next } : { id, value: next, source: BLOODRAGER_DRAINED_SOURCE };
    return {
        ...character,
        conditions: next === 0 ? others : [...others, entry],
        updatedAt: new Date().toISOString(),
    };
}

/** Lanciare un incantesimo del repertorio (trucchetti compresi): Drained 1 o +1. Altri incantesimi: nessun effetto. */
export function applyBloodragerCast(character: Character, spell: Pick<LoadedSpell, 'id'>): Character {
    return isBloodragerRepertoireSpell(character, spell.id) ? changeDrained(character, 1) : character;
}

/** Talenti Il Sangue Chiama Sangue / Siphon Magic: ti fanno diventare Drained 1 o +1 */
export function applyBloodragerExtraDrain(character: Character): Character {
    return changeDrained(character, 1);
}

// ---------------------------------------------------------------------------
// 3) Tratto rage sugli incantesimi del repertorio
// ---------------------------------------------------------------------------

/** In furia gli incantesimi del repertorio hanno il tratto rage (e quindi si possono lanciare nonostante `concentrate`). */
export function hasBloodragerRageTrait(character: Character, spellId: string): boolean {
    return isRaging(character) && isBloodragerRepertoireSpell(character, spellId);
}

export function getBloodragerSpellTraits(character: Character, spell: Pick<LoadedSpell, 'id' | 'traits'>): string[] {
    const traits = spell.traits || [];
    return hasBloodragerRageTrait(character, spell.id) && !traits.includes('rage') ? [...traits, 'rage'] : traits;
}

// ---------------------------------------------------------------------------
// 4) Danno extra della Furia sugli incantesimi (Blood Rage + Rising / Surging / Exultant Blood Magic)
// ---------------------------------------------------------------------------

export interface BloodRageSpellDamage {
    /** Danno extra della Furia dell'istinto (2, 4 alla specializzazione, 8 alla maggiore) */
    base: number;
    /** Aumento da Rising / Surging Blood Magic (non cumulabile con il raddoppio di Exultant) */
    bonus: number;
    /** `doubled`: Exultant Blood Magic raddoppia il danno della Furia (Drained 2+) invece degli aumenti */
    doubled: boolean;
    total: number;
}

/**
 * Danno extra della Furia su un incantesimo con tiro per colpire. `drained` e' il valore di Drained al momento del lancio.
 * Rising (Drained 1+): +1. Surging (Drained 2+): +2 in piu' (totale +3). Exultant (Drained 2+): raddoppia il danno della Furia
 * al posto degli aumenti. I talenti valgono solo per incantesimi del repertorio (`fromRepertoire`).
 * Null se il Blood Rage non si applica (non in furia, istinto diverso).
 */
export function getBloodRageSpellDamage(character: Character, drained: number, fromRepertoire: boolean): BloodRageSpellDamage | null {
    if (!isRaging(character) || getRageInstinct(character) !== 'bloodrager') return null;
    const base = getRageDamageBonus(character);
    let bonus = 0;
    let doubled = false;
    if (fromRepertoire) {
        const has = (slug: string) => hasBarbarianFeat(character, slug);
        if (has('exultant-blood-magic') && drained >= 2) {
            doubled = true;
        } else {
            if (has('rising-blood-magic') && drained >= 1) bonus += 1;
            if (has('surging-blood-magic') && drained >= 2) bonus += 2;
        }
    }
    return { base, bonus, doubled, total: doubled ? base * 2 : base + bonus };
}

/**
 * Tick opzionale sul danno dell'incantesimo con tiro per colpire (selettore spell-damage): il giocatore lo spunta.
 * Vale anche se il tiro per colpire fallisce (testo del Blood Rage): lo dice l'etichetta.
 */
export function getBloodRageSpellModifiers(character: Character, spell: Pick<LoadedSpell, 'id' | 'traits'>, drainedAtCast?: number): OptionalRollModifier[] {
    if (!spellRequiresAttackRoll(spell)) return [];
    const drained = drainedAtCast ?? getDrainedValue(character);
    const dmg = getBloodRageSpellDamage(character, drained, isBloodragerRepertoireSpell(character, spell.id));
    if (!dmg || dmg.total <= 0) return [];
    const parts = dmg.doubled ? `x2 (Drained ${drained})` : dmg.bonus > 0 ? `${dmg.base} + ${dmg.bonus} (Drained ${drained})` : `${dmg.base}`;
    return [{
        id: 'class:bloodrager:blood-rage-spell',
        name: 'Blood Rage (spell)',
        bonus: dmg.total,
        bonusType: 'untyped',
        selectors: ['spell-damage'],
        conditions: [],
        source: `Blood Rage: ${parts}, applies even on a failure`,
        sourceIt: `Furia di Sangue: ${parts.replace('Drained', 'Prosciugato')}, vale anche se fallisci`,
    }];
}

// ---------------------------------------------------------------------------
// 5) Harvest Blood
// ---------------------------------------------------------------------------

/** Azione Harvest Blood (requisito: ultimo Colpo in mischia perforante/tagliente riuscito; resta un promemoria). */
export function canHarvestBlood(character: Character): boolean {
    return hasBarbarianFeat(character, 'bloodrager-dedication');
}

/** PF temporanei di Harvest Blood: modificatore di Costituzione (minimo 0). */
export function getHarvestBloodTempHp(character: Character): number {
    return Math.max(0, getAbilityModifier(character.abilityScores.con));
}

/**
 * Harvest Blood: Drained -1, PF temporanei pari al mod. di Costituzione (non si sommano: resta il valore piu' alto),
 * +1 di circostanza ai tiri salvezza contro gli incantesimi di quella creatura per 1 minuto (toggle situazionale).
 */
export function applyHarvestBlood(character: Character): Character {
    const drained = changeDrained(character, -1);
    const temp = getHarvestBloodTempHp(drained);
    const current = drained.hitPoints?.temporary || 0;
    const withHp = temp > current ? { ...drained, hitPoints: { ...drained.hitPoints, temporary: temp } } : drained;
    return setSituationToggle(withHp, HARVEST_BLOOD_ATOM, true);
}

export function isHarvestBloodActive(character: Character): boolean {
    return !!character.activeToggles?.includes(HARVEST_BLOOD_ATOM);
}

/**
 * Harvest Blood dura 1 minuto e dipende dal repertorio del Bloodrager: se non c'e' piu' (cambio istinto, Dedizione tolta)
 * il toggle va spento, cosi' non ricompare attivo rimettendo l'istinto. Restituisce lo stesso oggetto se non cambia nulla.
 */
export function pruneHarvestBloodToggle(character: Character): Character {
    if (!isHarvestBloodActive(character) || hasBloodragerSpellcasting(character)) return character;
    return { ...character, activeToggles: (character.activeToggles || []).filter(x => x !== HARVEST_BLOOD_ATOM) };
}

/**
 * Drained dovuto ai lanci del Bloodrager: se il repertorio non c'e' piu' (cambio istinto, Dedizione tolta) la condizione
 * non ha piu' senso e va tolta. Solo quella marcata `bloodrager`: un Prosciugato messo a mano (o da altre fonti) resta.
 * Restituisce lo stesso oggetto se non cambia nulla.
 */
export function pruneBloodragerDrained(character: Character): Character {
    if (hasBloodragerSpellcasting(character)) return character;
    const conditions = character.conditions || [];
    if (!conditions.some(c => c.source === BLOODRAGER_DRAINED_SOURCE && getConditionSlug(c.id) === 'drained')) return character;
    return { ...character, conditions: conditions.filter(c => !(c.source === BLOODRAGER_DRAINED_SOURCE && getConditionSlug(c.id) === 'drained')) };
}
