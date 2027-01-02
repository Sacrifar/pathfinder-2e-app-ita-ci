/**
 * Turn effects, driven by the owner's initiative turn in the remote session (see useTurnEffects in CharacterSheetPage).
 * Durations in rounds or minutes drop at the START of the turn (Player Core p. 435, «Start Your Turn»): offers to allies, effects,
 * buffs, compositions, Rage, battle forms, Wild Shape, Unleashed Psyche, summons (`applyTurnStartEffects`).
 * At the END (`tickTurnEffects`): what lasts «until the end of the turn» or «of your next turn» (panache, weapon activations),
 * conditions (frightened), the Sustain check of summons, rotting Rage damage and Revitalizing Rage's full turn out of Rage.
 * Players can still edit or remove each effect by hand; this only counts rounds down.
 */

import { endCompanionSupport } from './companionSupportState';
import { consumeStratagem } from './investigatorDeviseStratagem';
import { expireTurnStrikeTicks } from './optionalRollStore';
import { gainInexorableIronTempHp, getInexorableIronTempHp, isWieldingTwoHandedMelee } from './magusHybridStudy';
import { hasGuardiansTechniques, resetEverReady, setEverReadyUsed } from './guardianTechniques';
import { clearAllTaunts, deactivateStance as deactivateGuardianStance } from './guardianTaunt';
import { isToggleOn, setSituationToggle } from './situationalToggles';
import { situationalDuration, UNTIL_END_OF_TURN_ITEM_TOGGLES, UNTIL_START_OF_TURN_TOGGLES } from './situationalDuration';
export { UNTIL_END_OF_TURN_ITEM_TOGGLES, UNTIL_START_OF_TURN_TOGGLES };
import type { ActiveEffect, Buff, Character } from '../types/character';
import { dropOrphanedParts, renewCenotaphHp } from './effectActivation';
import { getEffectById } from '../data/effectLibrary';
import { advanceWildShapeDuration } from './druidWildShape';
import { tickBattleForm } from './battleFormState';
import { decrementUnleashPsyche, restUnleashPsyche } from './psychicUnleashPsyche';
import { countSummonRounds, endOneRoundSummons, tickSummons } from './summonedCreatures';
import { endOneRoundAllyOffers, tickManualAllyOffers } from './allyOffers';
import { renewAllyTempHp } from './allyEffects';
import { hasRevitalizingRage, isFirstRageTurn, stopRaging } from './barbarianRage';
import { clearRageTempHpLock, tickRageTempHpLock } from './rageTempHp';
import { expireTimedTempHp, ONE_MINUTE_ROUNDS, reconcileEffectTempHp } from './tempHpFromEffect';
import { endEncounterEffects } from './compositionDuration';
import { endEnergyWard } from './energyWard';
import { resetTenMinuteTactics } from './tacticUse';
import { restoreEncounterResources } from './classResources';
import { isCustomBuffPaused } from './customEffects';
import { getRottingRageDamage } from './barbarianFeatEffects';

/** Damage that hits temporary Hit Points first, then Hit Points (never below 0). */
function applyDamage(character: Character, amount: number): Character {
    const temp = character.hitPoints?.temporary || 0;
    const fromTemp = Math.min(temp, amount);
    return { ...character, hitPoints: { ...character.hitPoints, temporary: temp - fromTemp, current: Math.max(0, character.hitPoints.current - (amount - fromTemp)) } };
}
import { losePanache } from './swashbucklerPanache';
import { endMutagenTimersWithEncounter, tickMutagenTimers } from './mutagenTimers';
import { mapMinionStates } from './minionStates';
import { getConditionSlug } from './conditionModifiers';

/** Frightened drops by 1; other timed conditions lose 1 round and end at 0 */
function tickConditions(character: Character): Character {
    const conditions = character.conditions || [];
    let changed = false;
    const next = conditions
        .map(c => {
            // The condition browser stores the id of the data, the older saves and the GM the slug
            if (getConditionSlug(c.id) === 'frightened' && c.value) {
                changed = true;
                return c.value > 1 ? { ...c, value: c.value - 1 } : null;
            }
            if (c.duration !== undefined) {
                changed = true;
                return c.duration > 1 ? { ...c, duration: c.duration - 1 } : null;
            }
            return c;
        })
        .filter((c): c is NonNullable<typeof c> => c !== null);
    return changed ? { ...character, conditions: next } : character;
}

/** The applied model is the source rebuilt on recalculation, including for effects with no bonus row (resistances). */
function tickBuffs(character: Character, phase: 'start' | 'end' | 'reset'): Character {
    function tick<T extends Pick<Buff, 'id' | 'duration' | 'initialDuration' | 'seenTurn' | 'expiry' | 'ownTurnEnded'>>(list: T[] | undefined, paused?: (b: T) => boolean) {
        if (!list) return list;
        let changed = false;
        const next = list.flatMap(b => {
            if (b.duration === undefined || paused?.(b)) return [b];
            if (phase === 'reset') {
                // Older saves only know the remaining rounds. New buffs follow the written duration like cards.
                const ends = b.initialDuration === undefined ? b.duration <= 1
                    : b.initialDuration <= ONE_MINUTE_ROUNDS && (b.duration <= 1 || b.seenTurn);
                if (!ends) return [b];
                changed = true;
                return [];
            }
            const duration = b.duration;
            if (b.initialDuration !== undefined && !b.seenTurn) {
                b = { ...b, seenTurn: true };
                changed = true;
            }
            // A 1-round buff from an ally who acts before you has to last through your turn.
            if (phase === 'end' && b.expiry !== 'turn-end') {
                if (b.ownTurnEnded) return [b];
                changed = true;
                return [{ ...b, ownTurnEnded: true }];
            }
            if (phase === 'start' && (b.expiry === 'turn-end' || !b.ownTurnEnded)) return [b];
            changed = true;
            return duration > 1 ? [{ ...b, duration: duration - 1 }] : [];
        });
        return changed ? next : list;
    }
    const buffs = tick(character.buffs);
    const customBuffs = tick(character.customBuffs, model => isCustomBuffPaused(character, model));
    if (buffs === character.buffs && customBuffs === character.customBuffs) return character;
    return { ...character, buffs: buffs ?? [], ...(customBuffs && { customBuffs }) };
}

const tickBuffsAtTurnStart = (c: Character) => tickBuffs(c, 'start');
const tickBuffsAtTurnEnd = (c: Character) => tickBuffs(c, 'end');
const endOneRoundBuffs = (c: Character) => tickBuffs(c, 'reset');

/**
 * Library effects with `roundsRemaining` lose 1 round at the start of the turn and are switched off at 0. Received from an ally:
 * the counter carries a margin and the giver renews it. Switched on by hand (compositions): like a buff, a round counts only after
 * a turn end has seen it.
 */
function tickActiveEffects(character: Character): Character {
    const effects = character.activeEffects;
    // «Until the end of your next turn» (`expiry`): this turn is that one, it stays at 0 until the end of it
    const counts = (e: ActiveEffect) => e.roundsRemaining !== undefined && (e.expiry ? e.roundsRemaining > 0 : !!e.fromAlly || !!e.ownTurnEnded);
    if (!effects?.some(counts)) return character;
    const next = effects
        .map(e => counts(e) ? { ...e, roundsRemaining: e.roundsRemaining! - 1 } : e)
        .filter(e => e.roundsRemaining === undefined || e.roundsRemaining > 0 || !!e.expiry);
    return { ...character, activeEffects: dropOrphanedParts(effects, next) };
}

/** End of turn: the effects that last until it end; the other ones switched on by hand note that a turn of yours has gone by. */
function endActiveEffects(character: Character): Character {
    const effects = character.activeEffects;
    const over = (e: ActiveEffect) => !!e.expiry && (e.roundsRemaining ?? 0) <= 0;
    const unmarked = (e: ActiveEffect) => e.roundsRemaining !== undefined && !e.expiry && !e.fromAlly && !e.ownTurnEnded;
    if (!effects?.some(e => over(e) || unmarked(e))) return character;
    const next = effects.filter(e => !over(e)).map(e => unmarked(e) ? { ...e, ownTurnEnded: true } : e);
    return { ...character, activeEffects: dropOrphanedParts(effects, next) };
}

/** A finished combat has no next turn: effects switched on by hand with a single round left end (received ones follow the offer). */
function endOneRoundActiveEffects(character: Character): Character {
    const effects = character.activeEffects ?? [];
    const next = effects.filter(e => e.fromAlly || e.roundsRemaining === undefined || (!e.expiry && e.roundsRemaining > 1));
    return next.length === effects.length ? character : { ...character, activeEffects: dropOrphanedParts(effects, next) };
}

/** Decay Instinct, rotting rage: damage at the end of each of your turns (temp HP first), unavoidable */
function tickRottingRage(character: Character): Character {
    const rot = character.activeRage ? getRottingRageDamage(character) : 0;
    return rot ? applyDamage(character, rot) : character;
}

/** «Rage lasts for 1 minute»: 10 rounds; legacy rages without a timer never expire on their own */
function tickRage(character: Character): Character {
    const rage = character.activeRage;
    if (!rage || rage.roundsRemaining === undefined) return character;
    const left = rage.roundsRemaining - 1;
    if (left <= 0) {
        const ended = stopRaging(character);
        // Revitalizing Rage: ending as the turn starts, this whole turn is the one to spend out of Rage
        return hasRevitalizingRage(character) ? { ...ended, rageTempHpLock: { roundsRemaining: 1 } } : ended;
    }
    return { ...character, activeRage: { ...character.activeRage!, roundsRemaining: left } };
}

/**
 * The wait after a Rage: the 1 minute counts at the turn start. Revitalizing Rage asks for «at least one full turn not in a Rage»:
 * a turn start with the wait on marks it (1 round left, whatever was left), and the end of that turn closes it. So a Rage ended
 * during your turn waits for the whole next one, and a Rage ended outside your turn does not wait for a second one.
 */
function tickRageWaitAtTurnStart(character: Character): Character {
    if (!hasRevitalizingRage(character)) return tickRageTempHpLock(character);
    return (character.rageTempHpLock?.roundsRemaining ?? 0) > 1 ? { ...character, rageTempHpLock: { roundsRemaining: 1 } } : character;
}
const tickRageFullTurnLock = (character: Character): Character =>
    (hasRevitalizingRage(character) && character.rageTempHpLock?.roundsRemaining === 1 ? clearRageTempHpLock(character) : character);

/** Panache "until the end of your next turn" ends after its turns; encounter panache stays */
function tickPanache(character: Character): Character {
    const panache = character.swashbucklerPanache;
    if (!panache?.hasPanache || panache.turnsRemaining === undefined) return character;
    const left = panache.turnsRemaining - 1;
    if (left > 0) return { ...character, swashbucklerPanache: { ...panache, turnsRemaining: left } };
    return { ...character, ...losePanache(character) };
}

function tickWildShape(character: Character): Character {
    // Untimed forms (no or negative duration) are left alone instead of ending at once
    if (!((character.druidWildShape?.durationRemaining ?? 0) > 0)) return character;
    const updates = advanceWildShapeDuration(character, 1);
    return Object.keys(updates).length ? { ...character, ...updates } : character;
}

function tickUnleashPsyche(character: Character): Character {
    return character.psychicUnleashPsyche ? decrementUnleashPsyche(character) : character;
}

/** A finished combat has no next turn start: the Rage and forms with a single round left end */
function endOneRoundTimers(character: Character): Character {
    const steps: [boolean, (c: Character) => Character][] = [
        [character.activeRage?.roundsRemaining === 1, stopRaging],
        [character.druidWildShape?.durationRemaining === 1, tickWildShape],
        [character.battleForm?.roundsRemaining === 1, tickBattleForm],
    ];
    return endOneRoundSummons(steps.reduce((c, [due, step]) => (due ? step(c) : c), character));
}

export interface TurnSnapshot { currentTurn: string; round: number; initiativeClearedAt?: number }

/**
 * «Clear initiative» was pressed since the previous snapshot: the encounter is over, and the next one starts again at round 1.
 * It is the only sign of a reset: an empty turn at round 1 alone also shows up when the GM removes the member whose turn it is,
 * and it does not change when the turns were never started.
 */
export function isEncounterEndTransition(prev: TurnSnapshot, next: TurnSnapshot): boolean {
    return next.initiativeClearedAt !== undefined && next.initiativeClearedAt !== prev.initiativeClearedAt;
}

/**
 * Key of the turn that just ended for `uid` (`${round}:${uid}`), or null when the owner's turn
 * did not end in this transition. Going back to an earlier round never ticks.
 */
export function endedTurnKey(prev: TurnSnapshot, next: TurnSnapshot, uid: string): string | null {
    if (!uid || prev.currentTurn !== uid || next.currentTurn === uid) return null;
    // Clearing the initiative is not a turn end: the reset effects apply instead (also at round 1, where the round does not go back).
    // Neither is an empty turn at round 1 without it (the GM removed the member whose turn it was): nobody took the turn over.
    if (next.round < prev.round || isEncounterEndTransition(prev, next) || (next.currentTurn === '' && next.round === 1)) return null;
    return `${prev.round}:${uid}`;
}

/**
 * Key of the turn that just started for `uid` (`${round}:${uid}`), or null when the owner's turn
 * did not begin in this transition (a snapshot that merely re-reports the current turn does not count).
 */
export function startedTurnKey(prev: TurnSnapshot, next: TurnSnapshot, uid: string): string | null {
    if (!uid || next.currentTurn !== uid || prev.currentTurn === uid) return null;
    if (next.round < prev.round) return null;
    return `${next.round}:${uid}`;
}

/** The turn that was running in `prev` is over: someone else's turn, or the next round; going back to an earlier round does not count */
export function hasTurnPassed(prev: TurnSnapshot, next: TurnSnapshot): boolean {
    return !!prev.currentTurn && next.round >= prev.round && (next.currentTurn !== prev.currentTurn || next.round > prev.round);
}

/**
 * Effects that last until the end of the turn of whoever puts them on another creature (Chatterer of Follies: «Until the end of
 * your turn, that creature takes…», the wielder's). The card is on the target's sheet: in a session it falls when the turn it was
 * lit in passes; without one, at the holder's next turn button (TurnControls) or by hand.
 */
const ENDS_WITH_THE_PASSING_TURN: readonly string[] = ['Chatterer of Follies'];

export function endPassingTurnEffects(character: Character): Character {
    return mapMinionStates(endOwnPassingTurnEffects(character), endOwnPassingTurnEffects);
}

function endOwnPassingTurnEffects(character: Character): Character {
    const effects = character.activeEffects ?? [];
    const kept = effects.filter(e => !ENDS_WITH_THE_PASSING_TURN.includes(getEffectById(e.effectId)?.name ?? ''));
    return kept.length === effects.length ? character : { ...character, activeEffects: dropOrphanedParts(effects, kept) };
}

/**
 * The minions act in their master's turn (Player Core p. 301): what they have on them counts down with the same steps, at the same
 * moments. «Until the end of your next turn» put on a minion is tied to the master's turn too (user decision).
 */
const minionTurnStart = (c: Character): Character => mapMinionStates(c, v => tickActiveEffects(markSeenTurn(v)));
const minionTurnEnd = (c: Character): Character => mapMinionStates(c, v => endActiveEffects(tickConditions(markSeenTurn(v))));
const minionEncounterEnd = (c: Character): Character => mapMinionStates(c, v => endEncounterEffects(endOneRoundActiveEffects(v)));

/**
 * Anti-duplicate marks for the turn hook (one localStorage entry per character and kind, shared by every tab). A mark is
 * `${sessionCode}:${round}:${uid}`: the session code keeps a new session from being mistaken for the old one, and the marks are
 * cleared when the initiative resets (a new combat starts again at round 1, which would otherwise repeat the old key).
 */
export type TurnMarkStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const turnMarkKeys = (characterId: string) => ({ tick: `pf2e-turn-tick:${characterId}`, start: `pf2e-turn-start:${characterId}` });
export const turnMark = (sessionCode: string, turnKey: string) => `${sessionCode}:${turnKey}`;

/**
 * Marks that could not be written (storage full or blocked), by storage key: the mark still holds for this page, so the turn effect is not
 * repeated while the page stays open. Nothing user-owned is lost (the worst case after a reload is one repeated effect), so no notice.
 */
const unwrittenTurnMarks = new Map<string, string>();

/** true when `mark` was not yet recorded under `storageKey` (it is recorded now); false when the same turn was already handled. Never throws. */
export function claimTurnMark(storage: TurnMarkStorage, storageKey: string, mark: string): boolean {
    let stored: string | null = null;
    try {
        stored = storage.getItem(storageKey);
    } catch {
        // unreadable storage: only the in-memory mark counts
    }
    if (stored === mark || unwrittenTurnMarks.get(storageKey) === mark) return false;
    try {
        storage.setItem(storageKey, mark);
        unwrittenTurnMarks.delete(storageKey);
    } catch {
        unwrittenTurnMarks.set(storageKey, mark);
    }
    return true;
}

/** Forget both marks of a character (combat reset) */
export function clearTurnMarks(storage: TurnMarkStorage, characterId: string): void {
    const keys = turnMarkKeys(characterId);
    unwrittenTurnMarks.delete(keys.tick);
    unwrittenTurnMarks.delete(keys.start);
    try {
        storage.removeItem(keys.tick);
        storage.removeItem(keys.start);
    } catch {
        // nothing stored that could be forgotten
    }
}

/** Test helper: forget the marks kept only in memory. */
export function _resetTurnMarksForTests(): void {
    unwrittenTurnMarks.clear();
}

/**
 * A turn of yours has gone by with these on (own cards, offers to the allies, temporary HP): only then does the end of the encounter
 * close what lasts 1 minute at most (`endEncounterEffects`, `expireTimedTempHp`). Same object when everything is already marked.
 */
function markSeenTurn(character: Character): Character {
    const effects = character.activeEffects ?? [];
    const offers = character.manualAllyOffers ?? [];
    const share = character.tempHpFromEffect;
    const unseen = (e: ActiveEffect) => !e.fromAlly && !e.seenTurn;
    const cards = effects.some(unseen);
    const offered = offers.some(o => !o.seenTurn);
    const pool = !!share && !share.seenTurn;
    if (!cards && !offered && !pool) return character;
    return {
        ...character,
        ...(cards ? { activeEffects: effects.map(e => unseen(e) ? { ...e, seenTurn: true } : e) } : {}),
        ...(offered ? { manualAllyOffers: offers.map(o => o.seenTurn ? o : { ...o, seenTurn: true }) } : {}),
        ...(pool ? { tempHpFromEffect: { ...share, seenTurn: true } } : {}),
    };
}

/**
 * Start-of-turn effects. Durations in rounds lose one round here (Player Core, «Durations»: «the number of rounds remaining
 * decreases by 1 at the start of each of the spellcaster's turns»): a 1-round offer or buff covers the enemies' turns and ends now.
 * Magus Inexorable Iron: in Arcane Cascade with a melee weapon wielded in two hands (1H/2H toggle of
 * the weapon card), temporary HP = half level. The manual button in the Magus modal stays available.
 * Returns the same object when nothing applies.
 */
export function applyTurnStartEffects(character: Character): Character {
    // Guardian Ever Ready: the initiative reaction only lasts until the first turn starts
    const afterEverReady = hasGuardiansTechniques(character) && !character.guardianEverReadyUsed ? setEverReadyUsed(character, true) : character;
    const afterRounds = [
        markSeenTurn, tickManualAllyOffers, tickActiveEffects, tickBuffsAtTurnStart,
        // Before tickRage: the wait a Rage leaves when it ends now starts counting from the next turn
        tickRageWaitAtTurnStart, tickRage, tickMutagenTimers,
        (c: Character) => c.rageHealingRounds ? { ...c, rageHealingRounds: c.rageHealingRounds - 1 || undefined } : c,
        tickWildShape, tickBattleForm, tickUnleashPsyche, countSummonRounds, minionTurnStart,
        // An animal companion's Support lasts «until the start of your next turn» (Player Core, Support)
        endCompanionSupport,
        endUntilTurnStartEffects,
        // Before the renewals below: the temporary HP of an effect that has just ended no longer count, nor do those kept «until
        // the start of your next turn» (an aura that has left, a feat or class ability)
        (c: Character) => expireTimedTempHp(c, 'turn-start'),
    ].reduce((c, tick) => tick(c), afterEverReady);
    // Aura del Legno ricevuta da un alleato: i PF temporanei si rinnovano all'inizio del proprio turno (mai sommati)
    const afterAlly = renewAllyTempHp(renewCenotaphHp(afterRounds));
    if (getInexorableIronTempHp(afterAlly) <= 0 || !isToggleOn(afterAlly, 'self:effect:arcane-cascade') || !isWieldingTwoHandedMelee(afterAlly)) return afterAlly;
    const next = gainInexorableIronTempHp(afterAlly);
    return next.hitPoints.temporary === afterAlly.hitPoints.temporary ? afterAlly : next;
}

/**
 * Combat reset: Guardian Ever Ready comes back for the next combat, the wait for the Rage's temporary HP is over (rounds are
 * counted only in initiative), the Unleashed Psyche and its recovery are over, and what has a single round left ends (offers to
 * allies, buffs, library effects, Rage, forms, summons), what lasted for the encounter, and, once a turn of yours has gone by with
 * them on (`markSeenTurn`), the library effects, offers and temporary HP of 1 minute at most. Same object when nothing applies.
 */
export function applyCombatResetEffects(character: Character): Character {
    // endOneRoundTimers first: a Rage it ends leaves a wait, which this reset then drops
    const ended = endEncounterEffects(endOneRoundActiveEffects(endOneRoundBuffs(endOneRoundAllyOffers(clearRageTempHpLock(endOneRoundTimers(resetEverReady(character)))))));
    // Temporary HP waiting for a turn start that will not come
    const expired = endEncounterClassStates(endUntilTurnStartEffects(expireTimedTempHp(ended, 'encounter-end')));
    return minionEncounterEnd(endMutagenTimersWithEncounter(endCompanionSupport(restUnleashPsyche(expired))));
}

/** Class states stored outside activeToggles. Both a rest and the encounter end close them, even with turns left. */
export function endEncounterClassStates(character: Character): Character {
    let c = character.guardianTaunt?.activeStance ? deactivateGuardianStance(character) : character;
    if (c.swashbucklerPanache?.hasPanache) c = setSituationToggle(c, 'self:effect:panache', false);
    if (c.magusHybridStudy?.cascadeActive || c.activeMagusStance) c = setSituationToggle(c, 'self:effect:arcane-cascade', false);
    if (c.activeFighterStance) c = { ...c, activeFighterStance: null };
    if (c.activeMonkStance) c = { ...c, activeMonkStance: undefined };
    return c;
}

/** The encounter is over: the Rage ends with it, then the combat reset (which also drops the wait that ending would start). */
export function applyEncounterEndEffects(character: Character): Character {
    expireTurnStrikeTicks();
    // The Commander's «once per 10 minutes» tactics come back between encounters: not every Commander has a Refocus
    const c = restoreEncounterResources(resetTenMinuteTactics(applyCombatResetEffects(stopRaging(character))));
    const kept = c.activeToggles?.filter(atom => {
        const duration = situationalDuration(atom, c.level);
        return duration !== 'encounter' && duration !== 'turn';
    });
    return kept?.length === c.activeToggles?.length ? c : { ...c, activeToggles: kept };
}

/** Activations of a weapon that last «until the end of your turn» (Glacier Hammer Grow Icicles, Smoking Sword Stoke Flames, Storm Hammer Electrify): their switch goes off with the turn */
export function tickItemToggles(character: Character): Character {
    expireTurnStrikeTicks();
    return UNTIL_END_OF_TURN_ITEM_TOGGLES.reduce((c, atom) => (isToggleOn(c, atom) ? setSituationToggle(c, atom, false) : c), character);
}

/** Manual actions that last until the start of your next turn. Stances and spell shields have their own durations. */
export function endUntilTurnStartEffects(character: Character): Character {
    expireTurnStrikeTicks('start');
    if (character.investigatorDeviseStratagem?.isActive) character = consumeStratagem(character);
    const state = character.shieldState;
    const cleared = clearAllTaunts(state?.raised ? { ...character, shieldState: { ...state, raised: false } } : character);
    return UNTIL_START_OF_TURN_TOGGLES.reduce((c, atom) => (isToggleOn(c, atom) ? setSituationToggle(c, atom, false) : c), endEnergyWard(cleared));
}

/** End-of-turn effects. Returns the same object when nothing ticks, so callers can skip saving. */
export function tickTurnEffects(character: Character): Character {
    return [
        markSeenTurn,
        tickItemToggles,
        tickConditions,
        tickBuffsAtTurnEnd,
        endActiveEffects,
        // Before the rot damage: the temporary HP of an effect that has just ended do not soak it
        reconcileEffectTempHp,
        tickRageFullTurnLock,
        // Quick-Tempered triggers on initiative, before the first turn starts.
        (c: Character) => isFirstRageTurn(c)
            ? { ...c, activeRage: { ...c.activeRage!, firstTurnEnded: true } } : c,
        tickRottingRage,
        tickPanache,
        tickSummons,
        minionTurnEnd,
    ].reduce((c, tick) => tick(c), character);
}
