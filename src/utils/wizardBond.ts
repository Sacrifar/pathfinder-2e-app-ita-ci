/**
 * Wizard: legame arcano e risorse giornaliere (Arcane Bond, Drain Bonded Item e talenti collegati).
 *
 * Drain Bonded Item (azione, 1/giorno): durante il turno lanci un incantesimo preparato oggi e gia lanciato, senza slot.
 * - Superior Bond: un uso extra al giorno, solo per incantesimi di rango <= (rango massimo - 2).
 * - Scuola della Teoria Magica Unificata: un uso al giorno per ogni rango di incantesimo che sai lanciare.
 * - Linked Focus: una volta al giorno, se Drain lancia un incantesimo di curriculum, rigeneri 1 PF.
 * - Bond Conservation: uso extra istantaneo (rango <= precedente - 2) entro la fine del turno successivo (nella descrizione).
 * - Bonded Focus: Refocus riempie tutta la riserva (usato da RestModal).
 * - Infinite Possibilities: 1 slot "infinito" al giorno in preparazione.
 * - Scroll Adept: 2 pergamene temporanee (3 con competenza maestra, 4 leggendaria).
 * Le risorse sono in `customResources` (pannello Risorse), ricostruite a ogni ricalcolo mantenendo l'uso corrente.
 */

import type { Character, CustomResource } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { getCharacterArcaneSchoolId, getArcaneSchoolById } from './wizardArcaneSchool';
import { getActiveFeats } from './featSlotUsage';
import { getSpellcastingStats } from './spellStats';
import { hasClassFeatureOf } from './classFeatureOf';

export const DRAIN_RESOURCE_ID = 'wizard-drain-bonded-item';
export const LINKED_FOCUS_RESOURCE_ID = 'wizard-linked-focus';
export const INFINITE_RESOURCE_ID = 'wizard-infinite-possibilities';
export const SCROLL_ADEPT_RESOURCE_ID = 'wizard-scroll-adept';

const IDS = {
    superiorBond: ['superior-bond', 'GsrwoQ7DIjERXuPf'],
    bondConservation: ['bond-conservation', 'vhHKUooXX3PYqGaU'],
    linkedFocus: ['linked-focus', 'JGfJPx6xkx11zHlW'],
    bondedFocus: ['bonded-focus', 'QC2ecMZ57MRJlxco'],
    infinitePossibilities: ['infinite-possibilities', 'LAHiW98iPJKplFyK'],
    scrollAdept: ['scroll-adept', 'u5DBg0LrBUKP0JsJ'],
    splitSlot: ['split-slot', 'WAx7RABHDvVVcRI8'],
    spellCombination: ['spell-combination', 'dJ1ZviNMpt4ID7lc'],
};

/** Il talento conta solo se scelto a un livello <= al livello attuale (invariante builder-mode). */
function hasActive(character: Character, ids: string[]): boolean {
    return getActiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level || 1));
}

export function isWizardClass(character: Character): boolean {
    return !!character.classId && getClassNameById(character.classId) === 'Wizard';
}

/** Bonded Focus: Refocus con l'oggetto legato riempie tutta la riserva di Focus (Mago prima o, Classe Doppia, seconda classe). */
export function hasBondedFocusActive(character: Character): boolean {
    return hasClassFeatureOf(character, 'Wizard') && hasActive(character, IDS.bondedFocus);
}

export function isUnifiedMagicalTheory(character: Character): boolean {
    const school = getArcaneSchoolById(getCharacterArcaneSchoolId(character) || '');
    return school?.name === 'School of Unified Magical Theory';
}

function highestSlotRank(character: Character): number {
    const slots = character.spellcasting?.spellSlots || {};
    let top = 0;
    for (const [r, s] of Object.entries(slots)) if (Number(r) >= 1 && (s?.max ?? 0) > 0) top = Math.max(top, Number(r));
    return top;
}

/** Usi giornalieri di Drain Bonded Item: 1; con la Teoria Magica Unificata uno per rango lanciabile; +1 con Superior Bond. */
export function getDrainBondedItemUses(character: Character): number {
    const base = isUnifiedMagicalTheory(character) ? Math.max(1, highestSlotRank(character)) : 1;
    return base + (hasActive(character, IDS.superiorBond) ? 1 : 0);
}

/** Pergamene temporanee di Scroll Adept: 2 (addestrato/esperto), 3 (maestro), 4 (leggendario). */
export function getScrollAdeptCount(character: Character): number {
    const p = character.spellcasting ? getSpellcastingStats(character).proficiency : undefined; // the effective rank (one base statistic), not the stored field
    return p === 'legendary' ? 4 : p === 'master' ? 3 : 2;
}

function upsert(resources: CustomResource[], res: CustomResource | null, id: string): CustomResource[] {
    const existing = resources.find(r => r.id === id);
    if (!res) return existing ? resources.filter(r => r.id !== id) : resources;
    const next = { ...res, current: Math.min(existing?.current ?? res.max, res.max) };
    if (existing && existing.max === next.max && existing.current === next.current && existing.description === next.description) return resources;
    return existing ? resources.map(r => (r.id === id ? next : r)) : [...resources, next];
}

/** Ricostruisce le risorse del Mago (per le altre classi toglie quelle residue). */
export function applyWizardBondResources(character: Character): Character {
    const before = character.customResources || [];
    let resources = before;
    const wizard = isWizardClass(character);
    const drainMax = getDrainBondedItemUses(character);
    const umt = isUnifiedMagicalTheory(character);

    resources = upsert(resources, wizard ? {
        id: DRAIN_RESOURCE_ID,
        name: 'Drain Bonded Item',
        max: drainMax,
        current: drainMax,
        frequency: 'daily',
        description: [
            "Azione: oggetto legato su di te; in questo turno lanci senza slot un incantesimo preparato oggi e gia lanciato. / Bonded item on you: this turn, cast one spell you prepared today and already cast, without a slot.",
            umt ? "Teoria Magica Unificata: un uso per ogni rango lanciabile, recuperando un incantesimo di quel rango. / Unified Magical Theory: one use per spell rank you can cast, recalling a spell of that rank." : '',
            hasActive(character, IDS.superiorBond) ? "Superior Bond: un uso extra, solo per incantesimi di rango <= rango massimo - 2. / Superior Bond: one extra use, only for spells 2+ ranks below your highest rank." : '',
            hasActive(character, IDS.bondConservation) ? "Bond Conservation (dopo un Drain): uso extra per un incantesimo di rango <= precedente - 2, entro la fine del turno successivo; non e un uso giornaliero. / Bond Conservation: extra use for a spell 2+ ranks lower, before the end of your next turn; not a daily use." : '',
        ].filter(Boolean).join(' '),
    } : null, DRAIN_RESOURCE_ID);

    resources = upsert(resources, wizard && hasActive(character, IDS.linkedFocus) ? {
        id: LINKED_FOCUS_RESOURCE_ID,
        name: 'Linked Focus',
        max: 1,
        current: 1,
        frequency: 'daily',
        description: "Una volta al giorno, se con Drain Bonded Item lanci un incantesimo di curriculum, recuperi 1 Punto Focalizzazione (pulsante nel modale Mago). / Once per day, when Drain Bonded Item casts a curriculum spell, regain 1 Focus Point.",
    } : null, LINKED_FOCUS_RESOURCE_ID);

    resources = upsert(resources, wizard && hasActive(character, IDS.infinitePossibilities) ? {
        id: INFINITE_RESOURCE_ID,
        name: 'Infinite Possibilities',
        max: 1,
        current: 1,
        frequency: 'daily',
        description: "Nella preparazione giornaliera uno slot resta aperto: lancia qualsiasi incantesimo del libro di almeno 2 ranghi inferiori (come incantesimo di quel rango). Segna l'uso quando lo lanci. / At daily preparation one slot stays open: cast any spellbook spell at least 2 ranks lower (as that rank).",
    } : null, INFINITE_RESOURCE_ID);

    const scrolls = getScrollAdeptCount(character);
    resources = upsert(resources, wizard && hasActive(character, IDS.scrollAdept) ? {
        id: SCROLL_ADEPT_RESOURCE_ID,
        name: 'Scroll Adept',
        max: scrolls,
        current: scrolls,
        frequency: 'daily',
        description: "Pergamene temporanee create alla preparazione giornaliera (ranghi diversi, almeno 2 sotto il massimo); 3 con competenza maestra, 4 leggendaria. Segna quelle usate. / Temporary scrolls made at daily prep (different ranks, 2+ below your highest); 3 at master, 4 at legendary.",
    } : null, SCROLL_ADEPT_RESOURCE_ID);

    if (resources === before) return character;
    return { ...character, customResources: resources };
}

export function hasBondConservation(character: Character): boolean {
    return isWizardClass(character) && hasActive(character, IDS.bondConservation);
}

/** Bond Conservation: usa (o scarta) l'uso extra, che non consuma usi giornalieri. */
export function resolveBondConservation(character: Character): Character {
    if (!character.wizardBondConservation) return character;
    const { wizardBondConservation: _b, ...rest } = character;
    return rest as Character;
}

/** Spende un uso di Drain Bonded Item; con `curriculumSpell` e Linked Focus (1/giorno) rigenera 1 PF. Null se non ci sono usi. */
export function spendDrainBondedItem(character: Character, curriculumSpell: boolean): Character | null {
    const resources = character.customResources || [];
    const drain = resources.find(r => r.id === DRAIN_RESOURCE_ID);
    if (!drain || drain.current <= 0) return null;
    let next = resources.map(r => (r.id === DRAIN_RESOURCE_ID ? { ...r, current: r.current - 1 } : r));
    let focusPool = character.spellcasting?.focusPool;
    const linked = next.find(r => r.id === LINKED_FOCUS_RESOURCE_ID);
    if (curriculumSpell && linked && linked.current > 0 && focusPool && focusPool.current < focusPool.max) {
        next = next.map(r => (r.id === LINKED_FOCUS_RESOURCE_ID ? { ...r, current: r.current - 1 } : r));
        focusPool = { ...focusPool, current: focusPool.current + 1 };
    }
    return {
        ...character,
        customResources: next,
        // Bond Conservation: a Drain just happened, the extra use (spell 2+ ranks lower) is now available
        ...(hasBondConservation(character) ? { wizardBondConservation: true } : {}),
        ...(character.spellcasting && focusPool ? { spellcasting: { ...character.spellcasting, focusPool } } : {}),
    };
}

export type SecondSpellMode = 'split' | 'combination';

/**
 * Wizard only. Which kind of second spell a prepared slot can hold:
 * - Spell Combination (liv. 20): the first slot of every rank from 3 up to the highest; the second spell is 2+ ranks lower.
 * - Split Slot (liv. 6): one slot (the first one holding two spells, else any) at least 1 rank below the highest rank.
 * Other classes (or no feat) always get null, so the spell tab behaves as before.
 */
export function getSecondSpellMode(character: Character, rank: number, index: number): SecondSpellMode | null {
    if (!isWizardClass(character)) return null;
    const top = highestSlotRank(character);
    if (hasActive(character, IDS.spellCombination) && rank >= 3 && rank <= top && index === 0) return 'combination';
    if (hasActive(character, IDS.splitSlot) && rank >= 1 && rank < top) {
        // Only one slot can be split: the others are offered only while no other slot holds a split pair
        const prepared = character.spellcasting?.preparedSlots || {};
        const takenElsewhere = Object.entries(prepared).some(([r, slots]) =>
            slots.some((s, i) => !!s?.altSpellId && !s.combined && (Number(r) !== rank || i !== index)));
        if (!takenElsewhere) return 'split';
    }
    return null;
}
