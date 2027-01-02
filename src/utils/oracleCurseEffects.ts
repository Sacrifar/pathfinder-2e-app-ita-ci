/**
 * Oracle curse effects (Player Core 2, "Curse of ..." class features granted by the mystery).
 *
 * The effects depend on the Cursebound value (1-4) and are cumulative. Rules come from the Foundry
 * class-feature JSON of each curse. Modelled here:
 * - conditions derived from the curse (Clumsy, Enfeebled, Stupefied), via getEffectiveConditions;
 * - always-on status/circumstance penalties (Perception, Will, Fortitude, ranged attacks, Speed);
 * - situational penalties as buffs with `condition` (never in the always-on totals);
 * - weaknesses, as derived entries.
 * - Engulfing Flames: only tracked, as a derived Persistent Damage condition (read-only chip in ActiveConditions);
 * - suppression of resistances/immunities (Flames, Ashes, Inclement Headwinds, Living Death, Mortal Warrior): the
 *   DERIVED entries (rules of feats, ancestry, runes...) of those damage types are dropped while cursebound >= 1;
 *   entries added by hand (DefensePanel) stay, the player decides about them;
 * - Outpouring Life: magical healing penalty (level, min 1, x cursebound), applied in the Hit Points modal.
 * Not modelled: Treat Wounds penalties for others, linguistic limits of Torrential Knowledge.
 */

import type { Buff, Character, Weakness } from '../types/character';
import { classViewOf } from './classFeatureOf';
import { getDedicationMystery, oracleDedicationEntry } from './oracleDedication';
import { getMysteryById } from './oracleMystery';

export type OracleCurseKey = 'ancestors' | 'ashes' | 'battle' | 'blight' | 'bones' | 'cosmos' | 'flames' | 'life' | 'lore' | 'tempest' | 'time';
export type CurseValue = 1 | 2 | 3 | 4;

export interface CurseText { en: string; it: string }

/** Effect of each curse at each Cursebound value (state at that value, cumulative). Italian is unofficial. */
export const ORACLE_CURSE_TEXT: Record<OracleCurseKey, Record<CurseValue, CurseText>> = {
    ancestors: {
        1: { en: 'You are Clumsy 1.', it: 'Sei Maldestro 1.' },
        2: { en: 'You are Clumsy 2.', it: 'Sei Maldestro 2.' },
        3: { en: 'You are Clumsy 3.', it: 'Sei Maldestro 3.' },
        4: { en: 'You are Clumsy 4.', it: 'Sei Maldestro 4.' },
    },
    ashes: {
        1: { en: 'Weakness 2 to fire; any fire immunity or resistance is suppressed.', it: 'Debolezza 2 al fuoco; immunità e resistenze al fuoco sono soppresse.' },
        2: { en: 'Weakness 2 to fire; -2 circumstance penalty to ranged attack rolls.', it: 'Debolezza 2 al fuoco; penalità di circostanza -2 ai tiri per colpire a distanza.' },
        3: { en: 'Weakness to fire equal to 5 + your level; -2 circumstance penalty to ranged attack rolls.', it: 'Debolezza al fuoco pari a 5 + il tuo livello; penalità di circostanza -2 ai tiri per colpire a distanza.' },
        4: { en: 'Weakness to fire equal to 5 + your level; -2 to ranged attack rolls; -10 ft status penalty to all Speeds.', it: 'Debolezza al fuoco pari a 5 + il tuo livello; -2 ai tiri per colpire a distanza; penalità di status -3 m a tutte le Velocità.' },
    },
    battle: {
        1: { en: 'Weakness 2 to damage dealt by spells; any resistance or immunity to spells is suppressed.', it: 'Debolezza 2 ai danni inflitti da incantesimi; resistenze e immunità agli incantesimi sono soppresse.' },
        2: { en: 'Weakness 2 to spells; -1 status penalty to saving throws against spells.', it: 'Debolezza 2 agli incantesimi; penalità di status -1 ai tiri salvezza contro incantesimi.' },
        3: { en: 'Weakness to spells equal to your level; -1 status penalty to saves against spells.', it: 'Debolezza agli incantesimi pari al tuo livello; penalità di status -1 ai TS contro incantesimi.' },
        4: { en: 'Weakness to spells equal to your level; -2 status penalty to saves against spells.', it: 'Debolezza agli incantesimi pari al tuo livello; penalità di status -2 ai TS contro incantesimi.' },
    },
    blight: {
        1: { en: 'Weakness 2 to acid and poison damage.', it: 'Debolezza 2 ai danni da acido e veleno.' },
        2: { en: 'Weakness 2 to acid and poison; -1 status penalty to saves against diseases and poisons (and to Treat Disease/Poison/Wounds on you).', it: 'Debolezza 2 ad acido e veleno; penalità di status -1 ai TS contro malattie e veleni (e a chi ti applica Curare Malattie/Veleno/Ferite).' },
        3: { en: 'Weakness to acid and poison equal to twice your level; -1 status penalty to saves against diseases and poisons.', it: 'Debolezza ad acido e veleno pari al doppio del tuo livello; penalità di status -1 ai TS contro malattie e veleni.' },
        4: { en: 'Weakness to acid and poison equal to twice your level; -2 status penalty to saves against diseases and poisons (and to Treat Disease/Poison/Wounds on you).', it: 'Debolezza ad acido e veleno pari al doppio del tuo livello; penalità di status -2 ai TS contro malattie e veleni (e a chi ti applica Curare Malattie/Veleno/Ferite).' },
    },
    bones: {
        1: { en: 'Weakness 2 to vitality and void; you are hurt by both even if you are not normally; their immunities and resistances are suppressed.', it: 'Debolezza 2 a vitalità e vuoto; subisci danni da entrambi anche se normalmente non accadrebbe; immunità e resistenze sono soppresse.' },
        2: { en: 'Weakness 2 to vitality and void; -1 status penalty to Fortitude saves.', it: 'Debolezza 2 a vitalità e vuoto; penalità di status -1 ai TS su Tempra.' },
        3: { en: 'Weakness to vitality and void equal to 5 + your level; -1 status penalty to Fortitude saves.', it: 'Debolezza a vitalità e vuoto pari a 5 + il tuo livello; penalità di status -1 ai TS su Tempra.' },
        4: { en: 'Weakness to vitality and void equal to 5 + your level; -2 status penalty to Fortitude saves.', it: 'Debolezza a vitalità e vuoto pari a 5 + il tuo livello; penalità di status -2 ai TS su Tempra.' },
    },
    cosmos: {
        1: { en: 'Enfeebled 1; -1 status penalty to saves and DCs against forced movement.', it: 'Indebolito 1; penalità di status -1 a TS e CD contro il movimento forzato.' },
        2: { en: 'Enfeebled 2; -2 status penalty to saves and DCs against forced movement.', it: 'Indebolito 2; penalità di status -2 a TS e CD contro il movimento forzato.' },
        3: { en: 'Enfeebled 3; -3 status penalty to saves and DCs against forced movement.', it: 'Indebolito 3; penalità di status -3 a TS e CD contro il movimento forzato.' },
        4: { en: 'Enfeebled 4; -4 status penalty to saves and DCs against forced movement.', it: 'Indebolito 4; penalità di status -4 a TS e CD contro il movimento forzato.' },
    },
    flames: {
        1: { en: 'You take 1 persistent fire damage; fire immunity and resistance are suppressed.', it: 'Subisci 1 danno persistente da fuoco; immunità e resistenze al fuoco sono soppresse.' },
        2: { en: 'You take 2 persistent fire damage; fire immunity and resistance are suppressed.', it: 'Subisci 2 danni persistenti da fuoco; immunità e resistenze al fuoco sono soppresse.' },
        3: { en: 'You take 3 persistent fire damage; fire immunity and resistance are suppressed.', it: 'Subisci 3 danni persistenti da fuoco; immunità e resistenze al fuoco sono soppresse.' },
        4: { en: 'You take 4 persistent fire damage; fire immunity and resistance are suppressed.', it: 'Subisci 4 danni persistenti da fuoco; immunità e resistenze al fuoco sono soppresse.' },
    },
    life: {
        1: { en: 'Magical healing you receive is reduced by your level (min. 1) x 1.', it: 'La guarigione magica che ricevi è ridotta di livello (min. 1) x 1.' },
        2: { en: 'Magical healing you receive is reduced by your level (min. 1) x 2.', it: 'La guarigione magica che ricevi è ridotta di livello (min. 1) x 2.' },
        3: { en: 'Magical healing you receive is reduced by your level (min. 1) x 3.', it: 'La guarigione magica che ricevi è ridotta di livello (min. 1) x 3.' },
        4: { en: 'Magical healing you receive is reduced by your level (min. 1) x 4.', it: 'La guarigione magica che ricevi è ridotta di livello (min. 1) x 4.' },
    },
    lore: {
        1: { en: '-1 status penalty to Perception checks and Will saves.', it: 'Penalità di status -1 alle prove di Percezione e ai TS su Volontà.' },
        2: { en: '-2 status penalty to Perception checks and Will saves.', it: 'Penalità di status -2 alle prove di Percezione e ai TS su Volontà.' },
        3: { en: '-3 status penalty to Perception checks and Will saves.', it: 'Penalità di status -3 alle prove di Percezione e ai TS su Volontà.' },
        4: { en: '-4 status penalty to Perception and Will saves; you can\'t speak or communicate with allies; Stupefied 1 (spells still castable).', it: 'Penalità di status -4 a Percezione e TS su Volontà; non puoi parlare né comunicare con gli alleati; Sbigottito 1 (puoi comunque lanciare incantesimi).' },
    },
    tempest: {
        1: { en: 'Weakness 2 to electricity.', it: 'Debolezza 2 all’elettricità.' },
        2: { en: 'Weakness 2 to electricity; -2 circumstance penalty to ranged attack rolls.', it: 'Debolezza 2 all\'elettricità; penalità di circostanza -2 ai tiri per colpire a distanza.' },
        3: { en: 'Weakness to electricity equal to 5 + your level; -2 circumstance penalty to ranged attack rolls.', it: 'Debolezza all\'elettricità pari a 5 + il tuo livello; penalità di circostanza -2 ai tiri per colpire a distanza.' },
        4: { en: 'Weakness to electricity equal to 5 + your level; -2 to ranged attack rolls; -10 ft status penalty to all Speeds.', it: 'Debolezza all\'elettricità pari a 5 + il tuo livello; -2 ai tiri per colpire a distanza; penalità di status -3 m a tutte le Velocità.' },
    },
    time: {
        1: { en: '-1 status penalty to AC against attacks made as reactions or free actions, and to saves against effects that would make you Fatigued or Slowed.', it: 'Penalità di status -1 alla CA contro attacchi effettuati con reazioni o azioni gratuite e ai TS contro effetti che ti renderebbero Affaticato o Rallentato.' },
        2: { en: 'Same penalty, -2.', it: 'Stessa penalità, -2.' },
        3: { en: 'Same penalty, -3.', it: 'Stessa penalità, -3.' },
        4: { en: 'Same penalty, -4.', it: 'Stessa penalità, -4.' },
    },
};

const KEYS = new Set<string>(Object.keys(ORACLE_CURSE_TEXT));

/** Mystery key ('flames') of an Oracle character, from `mystery_flames`, `flames` or the mystery name. */
export function getOracleCurseKey(character: Pick<Character, 'classId' | 'classSpecializationId'> & Partial<Character>): OracleCurseKey | undefined {
    // The mystery of the Oracle class, first or (Dual Class) second
    const c = character as Character;
    const raw = (classViewOf(c, 'Oracle')?.classSpecializationId as string | undefined)
        ?? getDedicationMystery(oracleDedicationEntry(c));
    if (!raw) return undefined;
    const mystery = getMysteryById(raw);
    const key = (mystery?.id ?? raw).replace(/^mystery_/, '').toLowerCase();
    return KEYS.has(key) ? key as OracleCurseKey : undefined;
}

export function getOracleCurseText(key: OracleCurseKey, value: number, language: 'en' | 'it'): string {
    const v = Math.max(1, Math.min(4, Math.round(value))) as CurseValue;
    const text = ORACLE_CURSE_TEXT[key][v][language];
    if (key !== 'tempest') return text;
    return text + (language === 'it'
        ? ' Per gli effetti elettrici con conseguenze aggiuntive per chi indossa o impugna metallo, conti come se lo indossassi. Solo contro questi effetti perdi resistenza e immunità.'
        : ' Electricity effects with extra consequences for wearing or holding metal treat you as wearing metal. Only those effects suppress resistance and immunity.');
}

export interface OracleCurseMechanics {
    conditions: { id: string; value: number }[];
    buffs: Omit<Buff, 'id' | 'source'>[];
    weaknesses: { type: string; value: number }[];
}

/** Cursebound value actually applied: never above the maximum (2, 3 with Major Curse, 4 with Extreme Curse). */
export function getOracleCurseboundApplied(character: Pick<Character, 'oracleCurse'>): number {
    const c = character.oracleCurse;
    if (!c) return 0;
    return Math.max(0, Math.min(4, c.curseboundValue ?? 0, c.maxCurseboundValue ?? 4));
}

export function getOracleCurseMechanics(character: Character): OracleCurseMechanics {
    const none: OracleCurseMechanics = { conditions: [], buffs: [], weaknesses: [] };
    const key = getOracleCurseKey(character);
    const v = getOracleCurseboundApplied(character);
    if (!key || v < 1) return none;
    const level = character.level;
    const out: OracleCurseMechanics = { conditions: [], buffs: [], weaknesses: [] };
    const penalty = (selector: Buff['selector'], bonus: number, type: Buff['type'], name: string, condition?: string) =>
        out.buffs.push({ name, bonus, type, selector, ...(condition ? { condition } : {}) });
    const weak5 = v >= 3 ? 5 + level : 2;
    const step = v >= 4 ? -2 : -1;
    switch (key) {
        case 'ancestors':
            out.conditions.push({ id: 'clumsy', value: v });
            break;
        case 'ashes':
            out.weaknesses.push({ type: 'fire', value: weak5 });
            if (v >= 2) penalty('ranged-attack', -2, 'circumstance', 'Curse of Creeping Ashes');
            if (v >= 4) penalty('speed', -10, 'status', 'Curse of Creeping Ashes');
            break;
        case 'battle':
            out.weaknesses.push({ type: 'spells', value: v >= 3 ? level : 2 });
            if (v >= 2) penalty('all-saves', step, 'status', 'Curse of the Mortal Warrior', 'against spells');
            break;
        case 'blight':
            out.weaknesses.push({ type: 'acid', value: v >= 3 ? 2 * level : 2 }, { type: 'poison', value: v >= 3 ? 2 * level : 2 });
            if (v >= 2) penalty('all-saves', step, 'status', 'Curse of Inevitable Rot', 'against diseases and poisons');
            break;
        case 'bones':
            out.weaknesses.push({ type: 'vitality', value: weak5 }, { type: 'void', value: weak5 });
            if (v >= 2) penalty('fortitude', step, 'status', 'Curse of the Living Death');
            break;
        case 'cosmos':
            out.conditions.push({ id: 'enfeebled', value: v });
            penalty('all-saves', -v, 'status', "Curse of the Sky's Call", 'against forced movement');
            break;
        case 'flames':
            out.conditions.push({ id: 'persistent-damage', value: v }); // tracked only: v persistent fire damage
            break;
        case 'lore':
            penalty('perception', -v, 'status', 'Curse of Torrential Knowledge');
            penalty('will', -v, 'status', 'Curse of Torrential Knowledge');
            if (v >= 4) out.conditions.push({ id: 'stupefied', value: 1 });
            break;
        case 'tempest':
            out.weaknesses.push({ type: 'electricity', value: weak5 });
            if (v >= 2) penalty('ranged-attack', -2, 'circumstance', 'Curse of Inclement Headwinds');
            if (v >= 4) penalty('speed', -10, 'status', 'Curse of Inclement Headwinds');
            break;
        case 'time':
            penalty('ac', -v, 'status', 'Curse of Turbulent Moments', 'against attacks made as reactions or free actions');
            penalty('all-saves', -v, 'status', 'Curse of Turbulent Moments', 'against effects that would make you Fatigued or Slowed');
            break;
        default:
            break; // life: healing penalty, see getOracleMagicalHealingPenalty
    }
    return out;
}

/** Damage types whose resistance/immunity the curse suppresses while cursebound >= 1 (lowercase). */
const SUPPRESSED_TYPES: Partial<Record<OracleCurseKey, string[]>> = {
    flames: ['fire'],
    ashes: ['fire'],
    bones: ['vitality', 'void'],
    battle: ['spell', 'spells'],
};

export const TEMPEST_METAL_TOGGLE = 'self:effect:tempest-metal';

export function getOracleCurseSuppressedTypes(character: Character): string[] {
    const key = getOracleCurseKey(character);
    if (!key || getOracleCurseboundApplied(character) < 1) return [];
    if (key === 'tempest' && character.activeToggles?.includes(TEMPEST_METAL_TOGGLE)) return ['electricity'];
    return SUPPRESSED_TYPES[key] ?? [];
}

/** Outpouring Life: penalty to the magical healing received = level (min 1) x cursebound; 0 for other curses. */
export function getOracleMagicalHealingPenalty(character: Character): number {
    if (getOracleCurseKey(character) !== 'life') return 0;
    return Math.max(1, character.level) * getOracleCurseboundApplied(character);
}

/** Conditions derived from the curse, to merge with the player's own (never applied twice). */
export function getOracleCurseConditions(character: Character): { id: string; value: number }[] {
    return getOracleCurseMechanics(character).conditions;
}

export const ORACLE_CURSE_BUFF_PREFIX = 'oracleCurse:';

/** Recalculation step (before Speed): rebuilds the curse buffs from the current Cursebound value. */
export function applyOracleCurseBuffs(character: Character): Character {
    const kept = (character.buffs || []).filter(b => !b.source?.startsWith(ORACLE_CURSE_BUFF_PREFIX));
    const { buffs } = getOracleCurseMechanics(character);
    if (buffs.length === 0 && kept.length === (character.buffs || []).length) return character;
    const mine: Buff[] = buffs.map((b, i) => ({ ...b, id: `${ORACLE_CURSE_BUFF_PREFIX}${b.selector}:${i}`, source: `${ORACLE_CURSE_BUFF_PREFIX}${b.name}` }));
    return { ...character, buffs: [...kept, ...mine] };
}

/**
 * Recalculation step (after resistances): adds the curse weaknesses as derived entries and removes the derived
 * resistances/immunities the curse suppresses (manual entries are left alone).
 */
export function applyOracleCurseWeaknesses(character: Character): Character {
    const { weaknesses } = getOracleCurseMechanics(character);
    const key = getOracleCurseKey(character);
    let next = character;

    const suppressed = new Set(getOracleCurseSuppressedTypes(character));
    if (suppressed.size > 0) {
        const hit = (e: { type: string; origin?: string }) => e.origin === 'derived' && suppressed.has(e.type.toLowerCase());
        const resistances = (character.resistances || []).filter(r => !hit(r));
        const immunities = (character.immunities || []).filter(i => !hit(i));
        if (resistances.length !== (character.resistances || []).length || immunities.length !== (character.immunities || []).length) {
            next = { ...next, resistances, immunities };
        }
    }

    const base = (next.weaknesses || []).filter(w => !w.id.startsWith(ORACLE_CURSE_BUFF_PREFIX));
    if (!key || weaknesses.length === 0) {
        return base.length === (next.weaknesses || []).length ? next : { ...next, weaknesses: base };
    }
    const name = getMysteryById(key)?.curse ?? 'Oracular Curse';
    const mine: Weakness[] = weaknesses.map(w => ({
        id: `${ORACLE_CURSE_BUFF_PREFIX}${w.type}`,
        type: w.type,
        value: w.value,
        origin: 'derived',
        source: { kind: 'feat', name },
    }));
    return { ...next, weaknesses: [...base, ...mine] };
}
