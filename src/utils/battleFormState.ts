/**
 * Battle form state on the character (`Character.battleForm`): switching a form on and off, its duration, its temporary HP.
 *
 * The state only says WHICH form (Foundry effect id), at which spell rank, with which picks and for how long. It never
 * rewrites the character's own statistics: the Form tab reads the form's numbers on the side
 * (utils/battleFormView.ts `computeBattleFormView`). What the state does change on the sheet is only what the rules
 * attach to being in a battle form: the armor check penalty / Speed reduction are ignored (`isInBattleForm` in
 * inventorArmor.ts) and the form's temporary HP are granted once.
 *
 * Temporary HP are a consumable state, not a modifier (same rule as effectActivation.ts): they are set once, when the form
 * is switched on, into the sheet's temporary HP (`hitPoints.temporary`) and never raised past the higher value (they don't
 * stack). The amount raised is saved in the state (`tempHpGranted`) and taken away when the form ends, as in Foundry
 * (see `deactivateBattleForm`).
 *
 * Builder-mode invariant: the state is NOT tied to the character level. Going down or up a level never drops it; the form's
 * numbers follow the level because the view recomputes them.
 */

import type { BattleFormState, Character } from '../types/character';
import { getBattleFormAtRank, getBattleFormById, type BattleFormDef } from '../data/battleForms';
import { featGrantsFor } from './featBattleFormGrants';
import { reconcileEffectTempHp } from './tempHpFromEffect';
import { deactivateBattleForm as deactivateBattleFormOf } from './battleFormEnd';
import { getAutoHeightenRank } from './spellRanks';
import { hasWalkTheWilds } from './animistSimpleFeats';

/** 1 minute = 10 rounds (the same scale as the Druid Wild Shape timer and the effect timers) */
export const ROUNDS_PER_MINUTE = 10;
const ROUNDS_PER_HOUR = 600;

/** Rounds a form lasts according to its Foundry duration; undefined for an unlimited one (and for units we do not count in rounds) */
export function battleFormDurationRounds(def: Pick<BattleFormDef, 'duration'>): number | undefined {
    const duration = def.duration;
    if (!duration || !(duration.value > 0)) return undefined;
    if (duration.unit === 'rounds') return duration.value;
    if (duration.unit === 'minutes') return duration.value * ROUNDS_PER_MINUTE;
    if (duration.unit === 'hours') return duration.value * ROUNDS_PER_HOUR;
    return undefined;
}

/** Highest spell rank the character can cast at: half the level rounded up, at most 10 */
export function maxBattleFormRank(character: Pick<Character, 'level'>): number {
    return Math.min(10, getAutoHeightenRank(character.level));
}

export interface ActivateBattleFormOptions {
    /** Foundry `_id` of the form's effect item (BattleFormDef.id) */
    formId: string;
    /** Spell rank the form is cast at; never lower than the rank the form's effect was made for (default: that rank), and for a spell never above `maxBattleFormRank` */
    rank?: number;
    choices?: Record<string, string>;
    source?: BattleFormState['source'];
    /** Source 'feat': the feat or heritage that gives the form (saved in the state; data/featBattleForms.ts) */
    grantedBy?: string;
    /** Temporary HP an item gives instead of the form's (Bloodhammer Reserve) */
    tempHp?: number;
    /** Duration in rounds: omitted = the form's own duration (none for a feat's Change Shape form: Animal Shape, Crawling Form); null = no expiry (Form Retention and the like are the caller's call) */
    rounds?: number | null;
    startedAt?: string;
}

/** Temporary HP a form state grants (0 when none); the form and rank are read from the state */
export function battleFormTempHp(state: Pick<BattleFormState, 'formId' | 'rank' | 'choices'>): number {
    const def = getBattleFormById(state.formId);
    if (!def) return 0;
    return Math.max(0, Math.trunc(getBattleFormAtRank(def, state.rank, state.choices ?? {}).tempHp ?? 0));
}

/** The active form is only a morph (Devouring Dark Form's tentacle): the character keeps their own statistics, gear included */
export function isActiveMorph(character: Character): boolean {
    const active = getActiveBattleForm(character);
    return !!active && getBattleFormAtRank(active.def, active.state.rank, active.state.choices ?? {}).morph;
}

/** The form the character is in, with its definition; undefined when there is none or its id is not in the catalog */
export function getActiveBattleForm(character: Character): { state: BattleFormState; def: BattleFormDef } | undefined {
    const state = character.battleForm;
    const def = state ? getBattleFormById(state.formId) : undefined;
    return state && def ? { state, def } : undefined;
}

/**
 * The character in the form. Replaces any form already on (one polymorph at a time). The form's temporary HP are set when
 * higher than the current ones. An unknown form id leaves the character unchanged. The caller recalculates afterwards.
 */
export function activateBattleForm(character: Character, options: ActivateBattleFormOptions): Character {
    const def = getBattleFormById(options.formId);
    if (!def) return character;
    const requestedRank = Math.trunc(options.rank ?? def.rank);
    if (requestedRank < def.rank) return character;
    const fromFeat = def.source === 'feat';
    const source = options.source ?? (fromFeat ? 'feat' : 'spell');
    // The exemption depends on the form's own origin (def.source), never on the source the caller passes: a feat form is
    // taken at the form's own rank only; any other form (spell, campaign) is never cast above the highest rank the level allows
    if (fromFeat) {
        if (requestedRank !== def.rank) return character;
    // An item casts at its own rank, whatever the character's level (source 'item', utils/itemBattleForms.ts)
    } else if (source !== 'item' && requestedRank > maxBattleFormRank(character)) {
        return character;
    }
    const rank = requestedRank;
    // A Change Shape a feat gives (Animal Shape, Crawling Form: data/featBattleForms.ts) lasts until the character shifts back
    const grantedBy = source === 'feat' ? options.grantedBy : undefined;
    const grants = source === 'feat' ? featGrantsFor(character, def, rank, grantedBy) : [];
    const ownDuration = () => {
        if (def.forestShape === 'Animal Form' && hasWalkTheWilds(character)) return 5 * ROUNDS_PER_MINUTE;
        return grants.some(g => g.indefinite) ? undefined : battleFormDurationRounds(def);
    };
    const rounds = options.rounds === null ? undefined : options.rounds ?? ownDuration();
    const picks = options.choices && Object.keys(options.choices).length > 0 ? { ...options.choices } : undefined;
    const state: BattleFormState = {
        formId: def.id,
        rank,
        ...(picks ? { choices: picks } : {}),
        source,
        ...(grantedBy ? { grantedBy } : {}),
        ...(rounds !== undefined && rounds > 0 ? { roundsRemaining: Math.trunc(rounds) } : {}),
        ...(options.startedAt ? { startedAt: options.startedAt } : {}),
    };
    // Animal Rage: «you use your own … temporary Hit Points … instead of those granted by animal form»
    const tempHp = grants.some(g => g.ownStatistics) ? 0 : options.tempHp ?? battleFormTempHp(state);
    const current = character.hitPoints?.temporary ?? 0;
    // Dragon Transformation: «Add the temporary Hit Points from dragon form to any you already have from entering a rage (or any other
    // action with the rage trait)»: not to those an effect or another source gave (`tempHpFromEffect`), where the higher value wins
    if (tempHp > 0 && grants.some(g => g.stackTempHp) && !reconcileEffectTempHp(character).tempHpFromEffect) {
        const rage = character.activeRage;
        return {
            ...character,
            // Added to the Rage's own pool, they are lost with it (utils/rageTempHp.ts); on top of another source's pool they stay apart
            ...(rage?.tempHpLeft ? { activeRage: { ...rage, tempHpLeft: current + tempHp } } : {}),
            battleForm: { ...state, tempHpGranted: tempHp, tempHpStacked: true },
            hitPoints: { ...character.hitPoints, temporary: current + tempHp },
        };
    }
    if (tempHp <= current) return { ...character, battleForm: state };
    return {
        ...character,
        battleForm: { ...state, tempHpGranted: tempHp },
        hitPoints: { ...character.hitPoints, temporary: tempHp },
    };
}

// Leaf module (no catalog data): stopRaging (barbarianRage.ts) ends a rage form without the import cycle through data/battleForms.ts
export { deactivateBattleForm, isRageBattleForm } from './battleFormEnd';

/** One round of the form's timer (end of the owner's turn): the form ends when the rounds run out; forms with no timer are left alone */
export function tickBattleForm(character: Character): Character {
    const state = character.battleForm;
    if (!state || state.roundsRemaining === undefined) return character;
    const left = state.roundsRemaining - 1;
    if (left <= 0) return deactivateBattleFormOf(character);
    return { ...character, battleForm: { ...state, roundsRemaining: left } };
}
