/**
 * Strumenti delle tesi arcane del Mago che si possono giocare da tavolo con un piccolo stato:
 * - Spell Blending: scambi di slot a inizio giornata (due slot dello stesso rango -> un bonus slot fino a 2 ranghi sopra,
 *   un solo rango bonus per volta; oppure uno slot qualsiasi -> due trucchetti extra, uno scambio al massimo).
 * - Staff Nexus: cariche del bastone (rango degli incantesimi spesi, 1/2/3 incantesimi a liv 1/8/16), svaniscono dopo 24 ore.
 * - Experimental Spellshaping: talento di plasmaggio giornaliero (livello massimo = meta' del livello, dal 4o).
 * Tutti gli stati sono opzionali e ripuliti al cambio di classe; i dati sopravvivono al calo di livello (invariante builder).
 */
import type { Character } from '../types/character';
import type { LoadedFeat } from '../data/pf2e-loader';
import { getFeats } from '../data/pf2e-loader';
import { hasArcaneThesis, getStaffPreparationCapacity, canSelectDailySpellshape } from './wizardArcaneThesis';
import { isWizardClass } from './wizardBond';
import { getActiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';

type SlotMap = Record<number, { max: number; used: number }>;

export interface SpellBlendingTrade { from: number; to: number }
export interface SpellBlendingState { trades: SpellBlendingTrade[]; cantripTradeRank?: number }

export const hasSpellBlending = (c: Character) => isWizardClass(c) && hasArcaneThesis(c, 'spell-blending');

/** Scambi validi, applicati in ordine; quelli non piu' validi (livello calato, slot insufficienti) vengono ignorati. */
export function applySpellBlendingToSlots(character: Character, slots: SlotMap): { slots: SlotMap; extraCantrips: number } {
    const state = character.wizardSpellBlending;
    if (!state || !hasSpellBlending(character)) return { slots, extraCantrips: 0 };
    const result: SlotMap = {};
    for (const [r, s] of Object.entries(slots)) result[Number(r)] = { ...s };
    const castable = Object.keys(result).map(Number).filter(r => r >= 1 && result[r].max > 0);
    const top = castable.length ? Math.max(...castable) : 0;
    const bonusRanks = new Set<number>();
    const touch = (rank: number, delta: number) => {
        const cur = result[rank] ?? { max: 0, used: 0 };
        const max = cur.max + delta;
        result[rank] = { max, used: Math.min(cur.used, max) };
    };
    for (const t of state.trades || []) {
        if (t.from < 1 || t.to <= t.from || t.to > t.from + 2 || t.to > top || bonusRanks.has(t.to)) continue;
        if ((result[t.from]?.max ?? 0) < 2) continue;
        touch(t.from, -2);
        touch(t.to, 1);
        bonusRanks.add(t.to);
    }
    let extraCantrips = 0;
    const c = state.cantripTradeRank;
    if (c && c >= 1 && (result[c]?.max ?? 0) >= 1) { touch(c, -1); extraCantrips = 2; }
    return { slots: result, extraCantrips };
}

export function getSpellBlendingExtraCantrips(character: Character): number {
    // Le slot del personaggio sono gia' al netto degli scambi: qui interessa solo se lo scambio dei trucchetti e' attivo.
    const rank = character.wizardSpellBlending?.cantripTradeRank;
    return hasSpellBlending(character) && rank && rank >= 1 ? 2 : 0;
}

/** Tutti gli scambi proposti dal giocatore (la validita' e' valutata a ogni ricalcolo). */
export function setSpellBlending(character: Character, state: SpellBlendingState | undefined): Character {
    if (!state || (!state.trades.length && !state.cantripTradeRank)) { const { wizardSpellBlending: _b, ...rest } = character; return rest as Character; }
    return { ...character, wizardSpellBlending: state };
}

// ---------- Staff Nexus ----------

export const hasStaffNexus = (c: Character) => isWizardClass(c) && hasArcaneThesis(c, 'staff-nexus');
const DAY_MS = 24 * 3600 * 1000;

export function getHighestCastableRank(character: Character): number {
    return Object.entries(character.spellcasting?.spellSlots || {}).reduce((m, [r, s]) => (Number(r) >= 1 && s.max > 0 ? Math.max(m, Number(r)) : m), 0);
}

/** Cariche attuali; dopo 24 ore dalla preparazione svaniscono. */
export function getStaffCharges(character: Character, now: number = Date.now()): number {
    const s = character.wizardStaffNexus;
    if (!hasStaffNexus(character) || !s?.charges) return 0;
    if (s.lastPreparation && now - Date.parse(s.lastPreparation) > DAY_MS) return 0;
    return s.charges;
}

/** Preparazione giornaliera: spendi 1/2/3 incantesimi (secondo il livello), le cariche sono la somma dei loro ranghi. */
export function prepareStaff(character: Character, spentRanks: number[], now: number = Date.now()): Character {
    if (!hasStaffNexus(character)) return character;
    const top = getHighestCastableRank(character);
    const ranks = spentRanks.filter(r => Number.isInteger(r) && r >= 1 && r <= top).slice(0, getStaffPreparationCapacity(character));
    const charges = ranks.reduce((a, b) => a + b, 0);
    return { ...character, wizardStaffNexus: { charges, maxCharges: charges, lastPreparation: new Date(now).toISOString() } };
}

export function spendStaffCharge(character: Character, amount = 1, now: number = Date.now()): Character {
    const have = getStaffCharges(character, now);
    if (!character.wizardStaffNexus || amount < 1 || have < amount) return character;
    return { ...character, wizardStaffNexus: { ...character.wizardStaffNexus, charges: have - amount } };
}

// ---------- Experimental Spellshaping ----------

export const hasExperimentalSpellshaping = (c: Character) => isWizardClass(c) && hasArcaneThesis(c, 'experimental-spellshaping');

/** Talenti di plasmaggio del Mago selezionabili: 1o livello (talento iniziale) o fino a meta' livello (giornaliero). */
export function getSpellshapeFeatOptions(maxLevel: number): LoadedFeat[] {
    return getFeats().filter(f => f.category === 'class' && f.traits.includes('spellshape') && f.traits.includes('wizard') && f.level <= maxLevel && f.rarity === 'common');
}

export function getDailySpellshapeOptions(character: Character): LoadedFeat[] {
    if (!canSelectDailySpellshape(character) || !hasExperimentalSpellshaping(character)) return [];
    return getSpellshapeFeatOptions(Math.floor((character.level || 1) / 2));
}

export function setDailySpellshape(character: Character, featId: string | undefined, now: number = Date.now()): Character {
    if (!featId) { const { wizardDailySpellshape: _d, ...rest } = character; return rest as Character; }
    const feat = getDailySpellshapeOptions(character).find(f => f.id === featId || f.rawId === featId);
    if (!feat) return character;
    return { ...character, wizardDailySpellshape: { selectedFeatId: feat.rawId || feat.id, maxFeatLevel: Math.floor((character.level || 1) / 2), lastPreparation: new Date(now).toISOString() } };
}

// ---------- Improved Familiar Attunement ----------

export const IMPROVED_FAMILIAR_GRANT = 'improved-familiar-attunement';
const FAMILIAR_FEAT_IDS = ['familiar', 'bcxIg7wi8ZAhvhOD'];

/** La tesi concede il talento Familiar (talento bonus); cambiando tesi il talento concesso sparisce, quello preso a mano resta. */
export function ensureImprovedFamiliarFeat(character: Character): Character {
    // feats-grezzo: ensure… riscrive le voci concesse (Familiar bonus) sulla lista completa (non deve perdere le copie inattive); il «gia' preso» usa solo i talenti attivi
    const feats = character.feats || [];
    const has = feats.some(f => f.grantedBy === IMPROVED_FAMILIAR_GRANT);
    const thesis = isWizardClass(character) && hasArcaneThesis(character, 'improved-familiar-attunement');
    // Solo le copie attive e non concesse da questa tesi: una copia inattiva (slot archetipo, Archetipo Gratuito spento) non da' il
    // talento; se torna attiva (Archetipo Gratuito riacceso) la voce concessa va tolta. Niente filtro di livello.
    const ownedActive = getActiveFeats(character).some(f => f.grantedBy !== IMPROVED_FAMILIAR_GRANT && FAMILIAR_FEAT_IDS.some(id => featIdMatches(f.featId, id)));
    const want = thesis && !ownedActive;
    if (want && !has) {
        return { ...character, feats: [...feats, { featId: 'familiar', level: 1, source: 'bonus', slotType: 'class', grantedBy: IMPROVED_FAMILIAR_GRANT }] };
    }
    if (!want && has) return { ...character, feats: feats.filter(f => f.grantedBy !== IMPROVED_FAMILIAR_GRANT) };
    return character;
}
