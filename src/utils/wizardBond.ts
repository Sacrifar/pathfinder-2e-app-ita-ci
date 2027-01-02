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

import type { Character } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { applyClassResources, type ClassResource, type SourcePlan } from './classResources';
import { getCharacterArcaneSchoolId, getArcaneSchoolById } from './wizardArcaneSchool';
import { getEffectiveFeats } from './featSlotUsage';
import { getSpellcastingStats } from './spellStats';
import { classViewOf, hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { getMaxSlotRank } from './spellRanks';
import { withFocusPoints } from './focusRecovery';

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
    return getEffectiveFeats(character).some(f => ids.includes(f.featId) && (f.level ?? 0) <= (character.level || 1));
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

/** Usi giornalieri di Drain Bonded Item: 1; con la Teoria Magica Unificata uno per rango lanciabile; +1 con Superior Bond. */
export function getDrainBondedItemUses(character: Character): number {
    // Archwizard's Spellcraft excludes rank 10 from casting without expending a slot.
    const base = isUnifiedMagicalTheory(character) ? Math.min(9, Math.max(1, getMaxSlotRank(character))) : 1;
    return base + (hasActive(character, IDS.superiorBond) ? 1 : 0);
}

/** Pergamene temporanee di Scroll Adept: 2 (addestrato/esperto), 3 (maestro), 4 (leggendario). */
export function getScrollAdeptCount(character: Character): number {
    const p = character.spellcasting ? getSpellcastingStats(character).proficiency : undefined; // the effective rank (one base statistic), not the stored field
    return p === 'legendary' ? 4 : p === 'master' ? 3 : 2;
}

/**
 * Il massimo letto sul Mago, prima o seconda classe (Classe Doppia): scuola, ranghi e competenza sono quelli del suo blocco.
 * The recalculation runs on the whole character, so the class must be looked for in both places.
 */
const ofWizard = (max: (wizard: Character) => number) => (c: Character) => {
    const wizard = classViewOf(c, 'Wizard');
    return wizard ? max(wizard) : 0;
};
/** Una risorsa che un talento del Mago dà per intero. */
const fromFeat = (ids: string[], max: (wizard: Character) => number) => ofWizard(w => hasActive(w, ids) ? max(w) : 0);

const familiarBond = (c: Character) => c.wizardArcaneThesis === 'improved-familiar-attunement';
export function wizardDrainName(c: Character, language = 'en'): string {
    if (familiarBond(c)) return language === 'it' ? 'Scaricare Famiglio' : 'Drain Familiar';
    return language === 'it' ? 'Scaricare Oggetto Legato' : 'Drain Bonded Item';
}

const WIZARD_RESOURCES: ClassResource[] = [
    {
        id: DRAIN_RESOURCE_ID,
        name: wizardDrainName,
        frequency: 'daily',
        max: ofWizard(getDrainBondedItemUses),
        description: c => [
            familiarBond(c)
                ? "Attingi al potere del tuo famiglio. In questo turno puoi lanciare senza spendere uno slot un incantesimo che hai preparato oggi e già lanciato. / Draw magic from your familiar. This turn, cast a spell you prepared today and already cast without spending a spell slot."
                : "Azione: oggetto legato su di te; in questo turno lanci senza slot un incantesimo preparato oggi e gia lanciato. / Bonded item on you: this turn, cast one spell you prepared today and already cast, without a slot.",
            isUnifiedMagicalTheory(viewForClass(c, 'Wizard')) ? "Teoria Magica Unificata: un uso per ogni grado lanciabile, recuperando un incantesimo di quel grado. / Unified Magical Theory: one use per spell rank you can cast, recalling a spell of that rank." : '',
            hasActive(c, IDS.superiorBond) ? "Legame Superiore concede un uso extra per un incantesimo di almeno 2 gradi sotto il tuo slot più alto. / Superior Bond gives one extra use for a spell at least 2 ranks below your highest slot." : '',
            hasActive(c, IDS.bondConservation) ? "Conservazione del Legame concede un uso extra entro la fine del tuo prossimo turno per un incantesimo di almeno 2 gradi inferiore al precedente. / Bond Conservation allows an extra use for a spell at least 2 ranks lower before the end of your next turn." : '',
        ].filter(Boolean).join(' '),
    },
    {
        id: LINKED_FOCUS_RESOURCE_ID,
        name: 'Linked Focus',
        frequency: 'daily',
        max: fromFeat(IDS.linkedFocus, () => 1),
        description: c => `Una volta al giorno, se usi ${wizardDrainName(c, 'it')} per lanciare un incantesimo di curriculum, recuperi 1 Punto Focalizzazione. / Once per day, when you use ${wizardDrainName(c)} to cast a curriculum spell, regain 1 Focus Point.`,
    },
    {
        id: INFINITE_RESOURCE_ID,
        name: 'Infinite Possibilities',
        frequency: 'daily',
        max: fromFeat(IDS.infinitePossibilities, () => 1),
        description: () => "Durante i preparativi giornalieri lascia aperto uno slot. Usalo per lanciare un incantesimo del tuo libro di almeno 2 gradi inferiore allo slot. L’incantesimo ha effetto a 2 gradi sotto quello dello slot. / During daily preparations, leave one slot open. Use it to cast a spell from your spellbook at least 2 ranks below the slot. The spell acts as a spell 2 ranks below the slot.",
    },
    {
        id: SCROLL_ADEPT_RESOURCE_ID,
        name: 'Scroll Adept',
        frequency: 'daily',
        max: fromFeat(IDS.scrollAdept, getScrollAdeptCount),
        description: () => "Durante i preparativi giornalieri crea 2 pergamene temporanee di gradi diversi, almeno 2 sotto il tuo incantesimo di grado più alto. Creane 3 se sei maestro nella CD degli incantesimi o 4 se sei leggendario. / During daily preparations, create 2 temporary scrolls of different ranks at least 2 below your highest spell rank. Create 3 at master or 4 at legendary proficiency in spell DC.",
    },
];

/** Ricostruisce le risorse del Mago (per le altre classi toglie quelle residue). */
export function applyWizardBondResources(character: Character, sourcePlan?: SourcePlan): Character {
    return applyClassResources(character, WIZARD_RESOURCES, sourcePlan);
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
    let spellcasting = character.spellcasting;
    const focusPool = spellcasting?.focusPool;
    const linked = next.find(r => r.id === LINKED_FOCUS_RESOURCE_ID);
    if (curriculumSpell && linked && linked.current > 0 && spellcasting && focusPool && focusPool.current < focusPool.max) {
        next = next.map(r => (r.id === LINKED_FOCUS_RESOURCE_ID ? { ...r, current: r.current - 1 } : r));
        spellcasting = withFocusPoints(spellcasting, focusPool.current + 1);
    }
    return {
        ...character,
        customResources: next,
        // Bond Conservation: a Drain just happened, the extra use (spell 2+ ranks lower) is now available
        ...(hasBondConservation(character) ? { wizardBondConservation: true } : {}),
        ...(spellcasting ? { spellcasting } : {}),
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
    const top = getMaxSlotRank(character);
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
