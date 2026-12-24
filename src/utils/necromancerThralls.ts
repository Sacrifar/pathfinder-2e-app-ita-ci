/**
 * Necromancer systems (pure functions): fatal method / grim fascination, thralls, grave spells, focus pool, dirge.
 * Builder-mode invariant: feats above the character's level are ignored, never removed.
 */

import type { Character } from '../types/character';
import { getSpellById } from '../data/pf2e-loader';
import { getDyingMax, restoreHitPoints } from './conditionModifiers';
import { getActiveFeats, getEffectiveFeats, isInactiveSecondClassGrant } from './featSlotUsage';
import { classFeatSlotOf } from './classFeatureOf';
import { grantTimedTempHp, ONE_MINUTE_ROUNDS } from './tempHpFromEffect';
import { getAutoHeightenRank } from './spellRanks';
import {
    FATAL_METHODS,
    GRIM_FASCINATIONS,
    FEAT_GRAVE_SPELLS,
    getFeatGraveSpell,
    NECROTIC_BOMB_ID,
    GRAVE_CANTRIP_IDS,
    MAX_FOCUS_POOL,
    NECROMANCER_FEAT_IDS,
    NECROMANCER_FEAT_SLUGS,
    type FatalMethod,
    type GrimFascination,
    type FascinationOption,
} from '../data/necromancerData';

// ---------------------------------------------------------------------------
// Subclass selection (stored in Character.classSpecializationId: string | string[])
// ---------------------------------------------------------------------------

const toIds = (v: string | string[] | undefined): string[] => (Array.isArray(v) ? v : v ? [v] : []);

export function getFatalMethod(character: Pick<Character, 'classSpecializationId'>): FatalMethod | undefined {
    const ids = toIds(character.classSpecializationId);
    return FATAL_METHODS.find(m => ids.includes(m.id))?.key;
}

export function getGrimFascination(character: Pick<Character, 'classSpecializationId'>): GrimFascination | undefined {
    const ids = toIds(character.classSpecializationId);
    return GRIM_FASCINATIONS.find(f => ids.includes(f.id))?.key;
}

export function getFascinationOption(key: GrimFascination | undefined): FascinationOption | undefined {
    return GRIM_FASCINATIONS.find(f => f.key === key);
}

/**
 * Merge a newly picked fatal method / fascination into the current selection, keeping at most one of each.
 * Returns a single string when only one choice exists, otherwise an array.
 */
export function mergeNecromancerSelection(
    current: string | string[] | undefined,
    pickedId: string
): string | string[] {
    const isMethod = (id: string) => FATAL_METHODS.some(m => m.id === id);
    const isFascination = (id: string) => GRIM_FASCINATIONS.some(f => f.id === id);
    const kept = toIds(current).filter(id => {
        if (isMethod(pickedId)) return !isMethod(id);
        if (isFascination(pickedId)) return !isFascination(id);
        return true;
    });
    const merged = [...kept, pickedId];
    return merged.length === 1 ? merged[0] : merged;
}

// ---------------------------------------------------------------------------
// Feat helpers
// ---------------------------------------------------------------------------

export function hasNecromancerFeat(character: Pick<Character, 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, rawId: string): boolean {
    const level = character.level || 1;
    const slug = NECROMANCER_FEAT_SLUGS[rawId];
    return getActiveFeats(character).some(f => (f.featId === rawId || (!!slug && f.featId === slug)) && (f.level ?? 1) <= level);
}

/**
 * Widespread Fascination: each copy of the feat teaches the grave spell of one other Grim Fascination.
 * The choice may be stored as the fascination key, its Foundry _id, its name or the grave spell name.
 */
export function getWidespreadFascinations(character: Character): GrimFascination[] {
    const own = getGrimFascination(character);
    const out: GrimFascination[] = [];
    for (const f of getEffectiveFeats(character)) {
        const isFeat = f.featId === NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION
            || f.featId === NECROMANCER_FEAT_SLUGS[NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION];
        if (!isFeat) continue;
        const raw = [...(f.choices || []), ...Object.values(f.choiceMap || {})].map(c => String(c).toLowerCase().trim());
        for (const c of raw) {
            const hit = GRIM_FASCINATIONS.find(g =>
                g.key === c || g.id.toLowerCase() === c || g.name.toLowerCase() === c
                || g.graveSpellId.toLowerCase() === c || g.graveSpellName.toLowerCase() === c
                || c.includes(g.graveSpellName.toLowerCase()));
            if (hit && hit.key !== own && !out.includes(hit.key)) out.push(hit.key);
        }
    }
    return out;
}

const isWidespreadFeat = (featId: string) =>
    featId === NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION
    || featId === NECROMANCER_FEAT_SLUGS[NECROMANCER_FEAT_IDS.WIDESPREAD_FASCINATION];

/** Indices (in character.feats) of every Widespread Fascination copy, with its stored fascination (if any). */
export function getWidespreadFeatSlots(character: Character): Array<{ index: number; level: number; fascination?: GrimFascination }> {
    const out: Array<{ index: number; level: number; fascination?: GrimFascination }> = [];
    // feats-grezzo: l'indice e' quello della lista completa (setWidespreadFascination riscrive per indice)
    (character.feats || []).forEach((f, index) => {
        if (!isWidespreadFeat(f.featId) || isInactiveSecondClassGrant(character, f)) return;
        const raw = [...(f.choices || []), ...Object.values(f.choiceMap || {})].map(c => String(c).toLowerCase().trim());
        const hit = GRIM_FASCINATIONS.find(g => raw.some(c => g.key === c || g.id.toLowerCase() === c || g.name.toLowerCase() === c));
        out.push({ index, level: f.level ?? 1, fascination: hit?.key });
    });
    return out;
}

/**
 * Store the fascination picked for one Widespread Fascination copy (replaces the previous choice).
 * Pure: returns a new Character. Fascinations already used by the own subclass or another copy are rejected.
 */
export function setWidespreadFascination(character: Character, featIndex: number, key: GrimFascination): Character {
    // feats-grezzo: featIndex e' un indice della lista completa e la voce modificata va riscritta nella stessa lista
    const feats = character.feats || [];
    const feat = feats[featIndex];
    if (!feat || !isWidespreadFeat(feat.featId) || isInactiveSecondClassGrant(character, feat)) return character;
    const taken = getWidespreadFeatSlots(character).filter(s => s.index !== featIndex).map(s => s.fascination);
    if (key === getGrimFascination(character) || taken.includes(key)) return character;
    const nextFeats = feats.map((f, i) => i === featIndex ? { ...f, choices: [key], choiceMap: { fascination: key } } : f);
    return { ...character, feats: nextFeats };
}

// ---------------------------------------------------------------------------
// Grave spells and focus pool
// ---------------------------------------------------------------------------

/** All grave spell ids a necromancer currently has, split into focus spells (cost 1 FP) and grave cantrips. */
export function getGraveSpells(character: Character): { focus: string[]; cantrips: string[] } {
    const focus: string[] = [NECROTIC_BOMB_ID];
    const fasc = getFascinationOption(getGrimFascination(character));
    if (fasc) focus.push(fasc.graveSpellId);
    for (const key of getWidespreadFascinations(character)) {
        const opt = getFascinationOption(key);
        if (opt && !focus.includes(opt.graveSpellId)) focus.push(opt.graveSpellId);
    }
    for (const f of getEffectiveFeats(character)) {
        const grant = getFeatGraveSpell(f.featId);
        if (grant && !focus.includes(grant.spellId)) {
            focus.push(grant.spellId);
        }
    }
    return { focus, cantrips: [...GRAVE_CANTRIP_IDS] };
}

/** Every grave spell id the necromancer system can manage (used to rebuild focusSpells from scratch). */
export function getAllManagedGraveSpellIds(): string[] {
    return [
        NECROTIC_BOMB_ID,
        ...GRAVE_CANTRIP_IDS,
        ...GRIM_FASCINATIONS.map(f => f.graveSpellId),
        ...Object.values(FEAT_GRAVE_SPELLS).map(g => g.spellId),
    ];
}

/** Focus pool = number of grave (non-cantrip) focus spells, at most 3. 1 until a fascination is chosen. */
export function getNecromancerFocusPoolMax(character: Character): number {
    return Math.min(MAX_FOCUS_POOL, getGraveSpells(character).focus.length);
}

/** Focus Points regained when Refocusing: 2 if a thrall is destroyed, else 1 (Grave Focus refills the pool). */
export function getRefocusPoints(character: Character, destroyThrall: boolean): number {
    // the pool is one for the whole sheet (Dual Class: it also counts the other class's spells)
    const max = Math.max(character.spellcasting?.focusPool?.max ?? 0, getNecromancerFocusPoolMax(character));
    if (hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.GRAVE_FOCUS)) return max;
    return Math.min(max, destroyThrall ? 2 : 1);
}

// ---------------------------------------------------------------------------
// Spell numbers
// ---------------------------------------------------------------------------

/** Grave spells / cantrips auto-heighten to half level rounded up. */
export function getGraveSpellRank(level: number): number {
    return Math.min(10, getAutoHeightenRank(level));
}

/** Necrotic Bomb: 1d12 void, +1d12 per rank above 1st. */
export function getNecroticBombDice(rank: number): number {
    return Math.max(1, rank);
}

/** Thrall Charge extra dice of d6: 1 (1st), 2 (2nd), 3 (6th), 4 (10th). */
export function getThrallChargeDice(rank: number): number {
    if (rank >= 10) return 4;
    if (rank >= 6) return 3;
    if (rank >= 2) return 2;
    return 1;
}

/** Thralls created per Create Thrall: 2, or 3 for the Puppeteer (one extra, once per round). */
export function getThrallsPerCreateThrall(character: Pick<Character, 'classSpecializationId'>): number {
    return getFatalMethod(character) === 'puppeteer' ? 3 : 2;
}

/** Thrall basics (Impossible Magic): level -1, 1 HP, Speed 15 ft, Small or Medium, lasts 1 minute. */
export const THRALL_BASE = { level: -1, hitPoints: 1, speed: 15, durationMinutes: 1 } as const;

/** Thrall unarmed Strike damage dice (d6): 1d6, +1d6 at 5th and every 4 levels thereafter. */
export function getThrallStrikeDice(level: number): number {
    return 1 + Math.floor((Math.max(1, level) - 1) / 4);
}

// ---------------------------------------------------------------------------
// Grim fascination enhancements
// ---------------------------------------------------------------------------

/** Blood: HP regained when a thrall is destroyed = ceil(level/4) (1, then +1 at 5th and every 4 levels). */
export function getBloodThrallHealing(level: number): number {
    return Math.max(1, Math.ceil(level / 4));
}

/** Bone: thralls get +5 ft Speed. */
export function getThrallSpeedBonus(character: Pick<Character, 'classSpecializationId'>): number {
    return getGrimFascination(character) === 'bone' ? 5 : 0;
}

export interface ThrallEnhancement {
    fascination: GrimFascination;
    en: string;
    it: string;
}

export function getThrallEnhancement(character: Character): ThrallEnhancement | undefined {
    const f = getGrimFascination(character);
    if (!f) return undefined;
    const level = character.level || 1;
    switch (f) {
        case 'blood':
            return {
                fascination: f,
                en: `When a thrall is destroyed you regain ${getBloodThrallHealing(level)} Hit Point(s).`,
                it: `Quando uno schiavo viene distrutto recuperi ${getBloodThrallHealing(level)} Punto/i Ferita.`,
            };
        case 'bone':
            return { fascination: f, en: 'Each thrall has +5 feet Speed.', it: 'Ogni schiavo ha +1,5 m di Velocità.' };
        case 'flesh':
            return {
                fascination: f,
                en: 'A destroyed thrall can leave difficult terrain in its space for 10 minutes.',
                it: 'Uno schiavo distrutto può lasciare terreno difficile nel suo spazio per 10 minuti.',
            };
        case 'spirit':
            return {
                fascination: f,
                en: 'A thrall Strike can deal spirit or void damage instead of physical.',
                it: 'Il Colpo di uno schiavo può infliggere danni spirituali o del vuoto invece che fisici.',
            };
    }
}

// ---------------------------------------------------------------------------
// Dirge
// ---------------------------------------------------------------------------

/** Dirge: 8 cantrips; spells = harm + 4 other 1st-rank spells at level 1, +2 per level gained. */
export function getDirgeSize(level: number): { cantrips: number; spells: number } {
    return { cantrips: 8, spells: 5 + 2 * (Math.max(1, level) - 1) };
}

/**
 * The dirge is the necromancer's book (spellcasting.knownSpells): spells are prepared only from it. Counts the cantrips and
 * the spells it holds against the allowed size (informational: going over is flagged, never blocked, so builder levels stay free).
 */
export function getDirgeUsage(character: Character): { cantrips: number; spells: number; over: boolean } {
    const size = getDirgeSize(character.level || 1);
    let cantrips = 0;
    let spells = 0;
    for (const id of character.spellcasting?.knownSpells || []) {
        const sp = getSpellById(id);
        if (!sp || sp.isRitual) continue;
        if (sp.rank === 0) cantrips++; else spells++;
    }
    return { cantrips, spells, over: cantrips > size.cantrips || spells > size.spells };
}

// ---------------------------------------------------------------------------
// Thrall tracking (Character.necromancerData)
// ---------------------------------------------------------------------------

export interface NecromancerThrall {
    id: string;
    size: 'tiny' | 'small' | 'medium' | 'large' | 'huge' | 'gargantuan';
    /** Variante del thrall (modello in necromancerThrallModel); 'standard' se assente */
    kind?: 'standard' | 'amalgamation' | 'conglomerate-of-limbs' | 'living-graveyard' | 'perfected' | 'bloody-tendril' | 'skeletal-lancer' | 'recurring-nightmare';
    /** PF correnti; pieni se assenti */
    hitPoints?: number;
    note?: string;
}

export function getThralls(character: Pick<Character, 'necromancerData'>): NecromancerThrall[] {
    return character.necromancerData?.thralls ?? [];
}

export function addThralls(
    character: Character,
    count: number,
    size: NecromancerThrall['size'] = 'medium',
    kind: NonNullable<NecromancerThrall['kind']> = 'standard',
): Character {
    const existing = getThralls(character);
    const added: NecromancerThrall[] = Array.from({ length: Math.max(0, count) }, (_, i) => ({
        id: `thrall-${Date.now().toString(36)}-${existing.length + i}-${Math.random().toString(36).slice(2, 6)}`,
        size,
        ...(kind !== 'standard' ? { kind } : {}),
    }));
    return { ...character, necromancerData: { ...character.necromancerData, thralls: [...existing, ...added] } };
}

/** Imposta i PF correnti di un thrall (0 = distrutto: viene rimosso; i thrall standard hanno 1 PF). */
export function setThrallHitPoints(character: Character, id: string, hitPoints: number): Character {
    const thralls = getThralls(character);
    if (hitPoints <= 0) return removeThrall(character, id);
    return {
        ...character,
        necromancerData: { ...character.necromancerData, thralls: thralls.map(t => (t.id === id ? { ...t, hitPoints } : t)) },
    };
}

export function removeThrall(character: Character, id: string): Character {
    return {
        ...character,
        necromancerData: { ...character.necromancerData, thralls: getThralls(character).filter(t => t.id !== id) },
    };
}

export function clearThralls(character: Character): Character {
    return { ...character, necromancerData: { ...character.necromancerData, thralls: [] } };
}

// ---------------------------------------------------------------------------
// Consume Thrall, Refocus, Inevitable Return, Vampiric Spell
// ---------------------------------------------------------------------------

const currentFocus = (character: Character): number => character.spellcasting?.focusPool?.current ?? 0;

const withFocus = (character: Character, current: number): Character => {
    const pool = character.spellcasting?.focusPool;
    if (!character.spellcasting) return character;
    const max = Math.max(pool?.max ?? 0, getNecromancerFocusPoolMax(character));
    return {
        ...character,
        spellcasting: { ...character.spellcasting, focusPool: { current: Math.max(0, Math.min(max, current)), max } },
    };
};

/** Any Refocus lowers the cursebound value by 1: Dual Class with an Oracle, also on the Necromancer's own view (classFeatSlotOf). */
const lowerCurse = (character: Character): Character => {
    const curse = character.oracleCurse;
    if (!curse?.curseboundValue || !classFeatSlotOf(character, 'Oracle')) return character;
    return { ...character, oracleCurse: { ...curse, curseboundValue: curse.curseboundValue - 1 } };
};

/** Consume Thrall (free action, once per day): needs 0 Focus Points and a thrall within 30 ft (chosen by the player). */
export function canConsumeThrall(character: Character): boolean {
    return getThralls(character).length > 0 && currentFocus(character) === 0 && !character.necromancerData?.consumeThrallUsed;
}

/** Destroys the given thrall and regains 1 Focus Point (usable only on grave spells). Returns the character unchanged if not allowed. */
export function consumeThrall(character: Character, thrallId: string): Character {
    if (!canConsumeThrall(character) || !getThralls(character).some(t => t.id === thrallId)) return character;
    const removed = removeThrall(character, thrallId);
    const refocused = withFocus(removed, 1);
    return { ...refocused, necromancerData: { ...refocused.necromancerData, consumeThrallUsed: true } };
}

/** Daily preparations: Consume Thrall becomes available again. */
export function resetConsumeThrall(character: Character): Character {
    return { ...character, necromancerData: { ...character.necromancerData, consumeThrallUsed: false } };
}

/**
 * Refocus 10 minutes: regains getRefocusPoints (2 if a thrall is destroyed, whole pool with Grave Focus).
 * When `destroyThrallId` is given and exists it is removed; otherwise 1 point (or the Grave Focus pool refill).
 */
export function refocusNecromancer(character: Character, destroyThrallId?: string): Character {
    const destroy = !!destroyThrallId && getThralls(character).some(t => t.id === destroyThrallId);
    const base = destroy ? removeThrall(character, destroyThrallId!) : character;
    return lowerCurse(withFocus(base, currentFocus(base) + getRefocusPoints(base, destroy)));
}

/** Inevitable Return: reactions available per turn (1, 2 with Endless Return); level 3 class feature. */
export function getInevitableReturnReactionsFor(character: Character): number {
    if ((character.level || 1) < 3) return 0;
    return hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.ENDLESS_RETURN) ? 2 : 1;
}

/** Inevitable Return reaction: creates a thrall of the dead enemy's size (Small/Medium) and spends one reaction. */
export function applyInevitableReturn(character: Character, size: 'small' | 'medium' = 'medium'): Character {
    const used = character.necromancerData?.inevitableReturnUsed ?? 0;
    if (used >= getInevitableReturnReactionsFor(character)) return character;
    const added = addThralls(character, 1, size);
    return { ...added, necromancerData: { ...added.necromancerData, inevitableReturnUsed: used + 1 } };
}

/** New turn: reactions available again. */
export function resetInevitableReturn(character: Character): Character {
    return { ...character, necromancerData: { ...character.necromancerData, inevitableReturnUsed: 0 } };
}

/** Vampiric Spell (1 action): temporary HP = half the initial damage taken by the most damaged creature (rounded down), 1 minute. */
export function getVampiricSpellTempHp(highestInitialDamage: number): number {
    return Math.max(0, Math.floor(Math.max(0, highestInitialDamage) / 2));
}

/** Draining Strike: destroys `count` thralls (capped by level and by how many exist); the player rolls the spirit dice and heals that much. */
export function applyDrainingStrike(character: Character, count: number): Character {
    if (!hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.DRAINING_STRIKE)) return character;
    const max = 1 + ((character.level || 1) >= 10 ? 1 : 0) + ((character.level || 1) >= 18 ? 1 : 0);
    const n = Math.max(0, Math.min(max, count));
    const victims = getThralls(character).slice(0, n);
    return victims.reduce((c, th) => removeThrall(c, th.id), character);
}

const addHealing = (character: Character, amount: number): Character => {
    const hp = character.hitPoints;
    if (!hp || amount <= 0) return character;
    const current = Math.min(hp.max, hp.current + amount);
    // Healed from 0 HP to 1 or more: Dying and Unconscious are lost (Wounded +1). `event: 'healing'`: receiving healing
    // wakes an unconscious character with more than 0 HP too, even when already at full HP (Player Core p. 412).
    const conditions = character.conditions ? restoreHitPoints(character.conditions, hp.current, current, getDyingMax(character), { event: 'healing' }) : undefined;
    return { ...character, hitPoints: { ...hp, current }, ...(conditions ? { conditions } : {}) };
};

/** Vampiric Spell: temporary HP from the damage the most damaged creature took, for 1 minute. */
export function applyVampiricSpell(character: Character, highestInitialDamage: number): Character {
    return grantTimedTempHp(character, getVampiricSpellTempHp(highestInitialDamage), 'vampiric-spell', 'encounter', ONE_MINUTE_ROUNDS);
}

/** Void Siphon (reaction, living only): resistance = level to the triggering void damage, then temporary HP = level for 1 round. */
export function applyVoidSiphon(character: Character): Character {
    return grantTimedTempHp(character, character.level || 1, 'void-siphon', 'turn-start');
}

/** Reclaim Power (once per 10 minutes): destroys up to 3 thralls, regains level HP each; 3 thralls also lower one condition. */
export function applyReclaimPower(character: Character, count: number): Character {
    if (!hasNecromancerFeat(character, NECROMANCER_FEAT_IDS.RECLAIM_POWER)) return character;
    const n = Math.min(3, Math.max(0, count), getThralls(character).length);
    const stripped = getThralls(character).slice(0, n).reduce((c, th) => removeThrall(c, th.id), character);
    return addHealing(stripped, (character.level || 1) * n);
}

/** Infuse Void: +rank void damage on the grave spell; regain 1 Focus Point (once per 10 minutes) if it drops a creature to 0 HP. */
export function applyInfuseVoidFocus(character: Character): Character {
    return withFocus(character, currentFocus(character) + 1);
}

/** Become as Spirit: after destroying a thrall, resistance to all damage (except force, ghost touch, spirit, vitality) = half level for 1 round. */
export function getBecomeAsSpiritResistance(level: number): number {
    return Math.max(1, Math.floor(level / 2));
}

/** Spellshape numbers shown as optional reminders (next action only). */
export const getSpellshapeNumbers = (level: number, rank: number) => ({
    overburdeningSpeedPenalty: 15,
    overburdeningSpecialPenalty: 30,
    skeletalExtensionReach: 10,
    skeletalExtensionStep: 15,
    infuseVoidDamage: rank,
    overwhelmingHarmArea: 60,
    becomeAsSpiritResistance: getBecomeAsSpiritResistance(level),
});
