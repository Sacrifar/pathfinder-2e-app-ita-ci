/**
 * useDiceRoller Hook
 * Global dice rolling state management
 */

import { createContext, useContext, useState, useCallback, useRef, useEffect, ReactNode } from 'react';
import { DiceRoll, DiceConfig, WeaponRollData, ImpulseRollData, SpellRollData } from '../types/dice';

import { activeSessionLazy, hasStoredSession, shareSessionRollLazy as shareSessionRoll } from '../services/sessionLazy';
import { pendingRollsSlot, readActiveSessionOwner } from '../utils/sessionMemberStorage';
import { rollClears } from '../services/gmRollTime';
import { awaitsPhysicalDice, createPendingRollTracker } from '../utils/rollPublishing';
import { markRollLanded, withoutLanded } from '../utils/inlineRollResult';
import { beginWeaponWindow, endAllStrikes, finishCastModifiers } from '../utils/optionalRollStore';
import { startingStrikeTicks } from '../utils/thrownStrike';
import { applyThrowResult, diceThrowFormula, floorSingleD20, halvedTotal, hasAttackMinimum, parseDiceFormula, splitSpellDamage } from '../utils/rollFrom3DResults';
import { applyRollTwice, rollTwiceCancelNote, rollTwiceNote, twiceD20Formula, type RollTwiceKeep } from '../utils/rollTwice';
import { minimumDamage, multipliedTotal, type MultipliedRollPlan } from '../utils/diceFormula';
import { getStoredLanguage, localizeSourceName } from '../utils/sourceNameLabel';
import type { DegreeIndex } from '../utils/degreeOfSuccess';
import { flagsForOutcome, type CritFlags } from '../utils/rollBanner';


interface DiceRollOptions {
    kind?: 'roll' | 'initiative';
    initiativeSkill?: string;
    labelParts?: DiceRoll['labelParts'];
    isCrit?: boolean;
    isCritFail?: boolean;
    /** Natural d20 value from which the roll is a critical success (Keen Flair: 19) */
    critOnNatural?: number;
    halved?: boolean;
    /** With `halved`: how many of the LAST dice groups of the formula stay whole (DiceRoll.unhalvedDice) */
    unhalvedDice?: number;
    /** Critical hit (×2) / «triplo» (×3): the formula is rolled as it is and the total is multiplied; the tail the plan names is added after (diceFormula.ts, planMultipliedRoll) */
    multiply?: Pick<MultipliedRollPlan, 'factor' | 'undoubledDice' | 'undoubledFlat' | 'undoubledText'>;
    /** Flat damage of another type, kept out of the total (DiceRoll.typedExtras) */
    typedExtras?: DiceRoll['typedExtras'];
    spellDamage?: DiceRoll['spellDamage'];
    /** A damage roll (including weapon Strikes): apply the Strike minimum and show the damage type icon. */
    damage?: boolean;
    element?: string;
    weaponData?: WeaponRollData;
    impulseData?: ImpulseRollData;
    spellData?: SpellRollData;
    saveRoll?: DiceRoll['saveRoll'];
    degreeRoll?: DiceRoll['degreeRoll'];
    deckAttack?: DiceRoll['deckAttack'];
    deckAttacker?: DiceRoll['deckAttacker'];
    /** Fortune / misfortune of a roll that has no `saveRoll` / `degreeRoll` (spell attack): keep the higher / lower of two d20 */
    rollTwice?: RollTwiceKeep;
    /** A fortune and a misfortune effect cancel out on this roll (Perfected Form against a misfortune tick): a normal roll, the minimum d20 does not apply */
    rollTwiceCancelled?: boolean;
    /** Names of the effects that are on and double this roll by themselves (named in the label) - for a roll with no `saveRoll` / `degreeRoll` (spell attack) */
    rollTwiceFrom?: string[];
}



interface DiceRollerContextType {
    rolls: DiceRoll[];
    /** The degree of the roll against the typed DC / AC (null: none): the roll's critical flags follow it, in the history and in the session */
    setRollOutcomeDegree: (id: string, degree: DegreeIndex | null) => void;
    addRoll: (roll: DiceRoll) => void;
    clearRolls: () => void;
    rollDice: (
        formula: string,
        label?: string,
        options?: DiceRollOptions
    ) => DiceRoll;
    rollDiceWithResults: (
        formula: string,
        label?: string,
        results?: number[]
    ) => DiceRoll;
    updateLastRollWith3DResults: (rollResult: unknown, throwRollId: string | null | undefined) => void;
    /** Publish (to the session) the rolls still waiting for 3D dice that will not land */
    settlePendingRolls: () => void;
    /** The dice panel closed: pending rolls whose dice were never thrown get their pre-rolled value as final */
    settleUnarmedRolls: () => void;
    /** The 3D dice of the pending rolls were thrown: arms the safety fallback if their result never comes back */
    armPendingRolls: () => void;
    config: DiceConfig;
    updateConfig: (config: Partial<DiceConfig>) => void;
    // New: Open dicebox without auto-rolling
    pendingWeaponData: WeaponRollData | null;
    pendingImpulseData: ImpulseRollData | null;
    pendingSpellData: SpellRollData | null;
    openDiceBoxWithWeapon: (weaponData: WeaponRollData) => void;
    openDiceBoxWithImpulse: (impulseData: ImpulseRollData) => void;
    openDiceBoxWithSpell: (spellData: SpellRollData) => void;
    clearPendingData: () => void;
}

const DiceRollerContext = createContext<DiceRollerContextType | undefined>(undefined);

export const useDiceRoller = () => {
    const context = useContext(DiceRollerContext);
    if (!context) {
        throw new Error('useDiceRoller must be used within DiceRollerProvider');
    }
    return context;
};

interface DiceRollerProviderProps {
    children: ReactNode;
}

export const DiceRollerProvider: React.FC<DiceRollerProviderProps> = ({ children }) => {
    const [rolls, setRolls] = useState<DiceRoll[]>([]);
    // The rolls as last rendered: the 3D result is checked against them outside a state updater
    const rollsRef = useRef(rolls);
    rollsRef.current = rolls;
    const [config, setConfig] = useState<DiceConfig>({
        enable3D: true,
        soundEnabled: false,
        autoHide: true,
        hideDelay: 3000
    });
    // Pending data for opening dicebox without rolling
    const [pendingWeaponData, setPendingWeaponData] = useState<WeaponRollData | null>(null);
    const [pendingImpulseData, setPendingImpulseData] = useState<ImpulseRollData | null>(null);
    const [pendingSpellData, setPendingSpellData] = useState<SpellRollData | null>(null);

    // Only the final result reaches the session: a roll with 3D dice waits here until they land (see rollPublishing.ts)
    const trackerRef = useRef<ReturnType<typeof createPendingRollTracker> | null>(null);
    if (!trackerRef.current) {
        trackerRef.current = createPendingRollTracker(roll => {
            // Every path that publishes the final value (fallback, library failed, a newer roll replaced it) marks the roll
            // `landed` for the inline results; the 3D result already carries it. Not inside a setRolls updater (complete()).
            if (!roll.landed && awaitsPhysicalDice(roll)) setRolls(prev => markRollLanded(prev, roll));
            // A restored throw from an older app has no markers. Keep its original clock.
            try { shareSessionRoll(withoutLanded(roll), undefined, 'tracked'); } catch (e) { console.error('Session roll queue failed', e); window.dispatchEvent(new Event('pf2e-session-error')); }
        }, undefined, undefined, { store: pendingRollsSlot(), owner: readActiveSessionOwner });
        // A page reload before the 3D dice landed: the rolls saved while they waited (younger than a few minutes) are taken back and sent once the session is connected (below)
        trackerRef.current.restore();
    }
    useEffect(() => {
        const tracker = trackerRef.current!;
        if (!tracker.hasRestored()) return;
        // `activeSessionLazy` starts loading the session module when this browser has a saved session and announces its arrival with `pf2e-session`
        const send = () => {
            if (!tracker.hasRestored()) return true;
            if (!hasStoredSession() || !activeSessionLazy()) return false;
            tracker.settleRestored();
            return true;
        };
        if (send()) return;
        const onSession = () => { if (send()) window.removeEventListener('pf2e-session', onSession); };
        window.addEventListener('pf2e-session', onSession);
        return () => window.removeEventListener('pf2e-session', onSession);
    }, []);

    const addRoll = useCallback((roll: DiceRoll) => {
        const owner = readActiveSessionOwner();
        const identifiedRoll = { ...roll, ...(owner && rollClears(owner.code)), id: roll.id || crypto.randomUUID() };
        trackerRef.current!.add(identifiedRoll);
        setRolls(prev => [...prev, identifiedRoll]);
    }, []);

    // The 3D dice will not land (library failed): the pre-rolled values are the final ones
    const settlePendingRolls = useCallback(() => { trackerRef.current!.settleAll(); }, []);
    // The dice panel closed before the dice were thrown: those rolls keep their pre-rolled value (the armed ones have their own fallback)
    const settleUnarmedRolls = useCallback(() => { trackerRef.current!.settleUnarmed(); }, []);
    // The 3D dice were thrown: only now a missing result starts to count as a failure
    const armPendingRolls = useCallback(() => { trackerRef.current!.armPending(); }, []);

    const clearRolls = useCallback(() => {
        // The rolls are emptied: every Strike in progress ends (its on-miss ticks are spent)
        endAllStrikes();
        setRolls([]);
    }, []);

    const updateConfig = useCallback((newConfig: Partial<DiceConfig>) => {
        setConfig(prev => ({ ...prev, ...newConfig }));
    }, []);

    // Open dicebox with weapon data without auto-rolling
    const openDiceBoxWithWeapon = useCallback((weaponData: WeaponRollData) => {
        // A new window: ticks an attack roll arms by itself (Backswing under Follow-Up Assault) are armed once per window, and this weapon's
        // armed ticks that the window does not show are disarmed (a leftover would apply invisibly to this Strike)
        // (a melee weapon that can be thrown has two lists of ticks: the window opens on the melee one, the armed ticks are kept against that one)
        endAllStrikes(); // the rolls are emptied below: the Strikes of the previous window end first
        beginWeaponWindow(weaponData.scopeKey, startingStrikeTicks(weaponData));
        // Clear previous rolls so the panel shows this weapon, not the last rolled one
        setRolls([]);
        setPendingWeaponData(weaponData);
        setPendingImpulseData(null);
        setPendingSpellData(null);
    }, []);

    // Open dicebox with impulse data without auto-rolling
    const openDiceBoxWithImpulse = useCallback((impulseData: ImpulseRollData) => {
        endAllStrikes();
        setRolls([]);
        setPendingImpulseData(impulseData);
        setPendingWeaponData(null);
        setPendingSpellData(null);
    }, []);

    // Open dicebox with spell data without auto-rolling
    const openDiceBoxWithSpell = useCallback((spellData: SpellRollData) => {
        // A new cast starts: a shared tick half-used by the previous one (Sorcerous Potency on Heal) does not carry over
        finishCastModifiers();
        // Clear any previous rolls to avoid auto-rolling old dice when opening dicebox
        setRolls([]);
        setPendingSpellData(spellData);
        setPendingWeaponData(null);
        setPendingImpulseData(null);
    }, [setRolls]);

    // Clear pending data (called after first roll or panel close)
    const clearPendingData = useCallback(() => {
        setPendingWeaponData(null);
        setPendingImpulseData(null);
        setPendingSpellData(null);
    }, []);

    // Parse dice formula (e.g., "1d20+5", "2d8+4", "4d6+6+1d12")
    // Handles formulas with damage types like "1d10+4 untyped" by stripping the type first
    // (pure parser in utils/rollFrom3DResults.ts, so it can be tested)
    const parseFormula = parseDiceFormula;

    // Create roll with specific results (from 3D dice)
    const createRollWithResults = useCallback((
        formula: string,
        label: string,
        diceResults: Array<{ count: number; sides: number; results: number[] }>,
        modifier: number
    ): DiceRoll => {
        let total = 0;

        // Transform diceResults to include total for each die
        const rollsWithTotal: DiceRoll['rolls'] = diceResults.map(die => {
            const dieTotal = die.results.reduce((sum, r) => sum + r, 0);
            total += dieTotal;
            return {
                ...die,
                total: dieTotal
            };
        });

        total += modifier;

        // Check for natural crit success/failure on d20 rolls
        let isCritSuccess = false;
        let isCritFailure = false;

        const d20Roll = rollsWithTotal.find(r => r.sides === 20);
        if (d20Roll && d20Roll.results.length === 1) {
            if (d20Roll.results[0] === 20) isCritSuccess = true;
            if (d20Roll.results[0] === 1) isCritFailure = true;
        }

        const roll: DiceRoll = {
            id: crypto.randomUUID(),
            formula,
            label: label || 'Roll',
            total,
            rolls: rollsWithTotal,
            modifier,
            isCritSuccess,
            isCritFailure,
            timestamp: Date.now(),
        };

        return roll;
    }, []);

    const rollDice = useCallback((
        formula: string,
        label = '',
        options?: DiceRollOptions
    ): DiceRoll => {
        // Fortune / misfortune (utils/rollTwice.ts): a single d20 check becomes `2d20`, the roll keeps the higher / lower one. The tick data of saves, skills,
        // Perception and attacks (`saveRoll` / `degreeRoll`) carries the rule, so those callers need no change; the formula stays `2d20+X` for the 3D throw
        // An explicit `rollTwice` key (even undefined: the weapon attack settled it against Perfected Form) wins over the ticks' own
        const wanted = options && 'rollTwice' in options ? options.rollTwice : options?.saveRoll?.rollTwice ?? options?.degreeRoll?.rollTwice;
        const throwFormula = wanted ? twiceD20Formula(formula) : formula;
        const keep = wanted && throwFormula !== formula ? wanted : undefined;
        // The label says what doubled the roll when an effect that is on did it by itself (Outcast's Curse), and that a fortune and a misfortune cancelled out
        // (when the armed ticks did not already say so in their own suffix): the log and the dice window read the same text
        const fortuneSource = options?.saveRoll ?? options?.degreeRoll ?? { rollTwiceFrom: options?.rollTwiceFrom, rollTwiceCancelled: options?.rollTwiceCancelled };
        const noteFor = (lang: string): string => {
            const bits: string[] = [];
            if (keep && fortuneSource?.rollTwiceFrom?.length) bits.push(`${fortuneSource.rollTwiceFrom.map(n => localizeSourceName(n, lang)).join(', ')}: ${rollTwiceNote(keep, lang)}`);
            if (fortuneSource?.rollTwiceCancelled && !label.includes(rollTwiceCancelNote('en')) && !label.includes(rollTwiceCancelNote('it'))) bits.push(rollTwiceCancelNote(lang));
            return bits.join('; ');
        };
        const noteEn = noteFor('en');
        const rollLabel = noteEn ? `${label || 'Roll'} (${noteFor(getStoredLanguage())})` : label;
        const rollLabelParts = noteEn ? [...(options?.labelParts ?? [{ s: label || 'Roll' }]), { en: ` (${noteEn})`, it: ` (${noteFor('it')})` }] : options?.labelParts;
        const { dice, modifier: combinedModifier } = parseFormula(diceThrowFormula({ formula: throwFormula, spellDamage: options?.spellDamage }));

        const thrown: DiceRoll['rolls'] = [];

        for (const die of dice) {
            const results: number[] = [];
            let dieTotal = 0;

            for (let i = 0; i < die.count; i++) {
                const result = Math.floor(Math.random() * die.sides) + 1;
                results.push(result);
                dieTotal += result;
            }

            thrown.push({
                count: die.count,
                sides: die.sides,
                results,
                total: dieTotal,
            });
        }
        const { dice: main, modifier, extras } = splitSpellDamage(thrown, combinedModifier, options?.spellDamage);
        const rollResults = applyRollTwice(main, keep);
        let total = rollResults.reduce((sum, die) => sum + die.total, 0);

        if (!keep && !options?.rollTwiceCancelled && options?.weaponData?.attackMinD20 && /^1d20/i.test(formula.replace(/\s+/g, ''))) {
            const before = rollResults.find(r => r.sides === 20)?.total ?? 0;
            floorSingleD20(rollResults, options.weaponData.attackMinD20);
            total += (rollResults.find(r => r.sides === 20)?.total ?? 0) - before;
        }

        total += modifier;
        if (options?.halved) total = halvedTotal(total, rollResults, options.unhalvedDice);
        const mult = options?.multiply;
        if (mult) {
            const tail = mult.undoubledDice > 0 ? rollResults.slice(-mult.undoubledDice).reduce((sum, die) => sum + die.total, 0) : 0;
            total = multipliedTotal(total, tail + mult.undoubledFlat, mult.factor);
        } else if (hasAttackMinimum(throwFormula, options)) total = minimumDamage(total);

        // Check for natural crit success/failure on d20 rolls
        let isCritSuccess = options?.isCrit || false;
        let isCritFailure = options?.isCritFail || false;

        const d20Roll = rollResults.find(r => r.sides === 20);
        if (d20Roll && d20Roll.results.length === 1) {
            if (d20Roll.results[0] >= (options?.critOnNatural ?? 20)) isCritSuccess = true;
            if (d20Roll.results[0] === 1) isCritFailure = true;
        }

        const roll: DiceRoll = {
            id: crypto.randomUUID(),
            formula: throwFormula,
            label: rollLabel || 'Roll',
            total,
            rolls: rollResults,
            modifier,
            isCritSuccess,
            isCritFailure,
            critOnNatural: options?.critOnNatural,
            timestamp: Date.now(),
            ...(keep ? { rollTwice: keep } : {}),
            ...(options?.rollTwiceCancelled ? { rollTwiceCancelled: true } : {}),
            ...(options?.halved ? { halved: true, ...(options.unhalvedDice ? { unhalvedDice: options.unhalvedDice } : {}) } : {}),
            ...(mult ? {
                doubled: true,
                ...(mult.factor === 3 ? { damageFactor: 3 as const } : {}),
                ...(mult.undoubledDice > 0 ? { undoubledDice: mult.undoubledDice } : {}),
                ...(mult.undoubledFlat !== 0 ? { undoubledFlat: mult.undoubledFlat } : {}),
                ...(mult.undoubledText ? { undoubledText: mult.undoubledText } : {}),
            } : {}),
            ...(options?.typedExtras?.length || extras.length ? { typedExtras: [...(options?.typedExtras ?? []), ...extras] } : {}),
            ...(extras.length ? { spellDamage: options?.spellDamage } : {}),
            ...(options?.damage ? { damage: true } : {}),
            kind: options?.kind,
            initiativeSkill: options?.initiativeSkill,
            ...(rollLabelParts ? { labelParts: rollLabelParts } : {}),
            element: options?.element,  // Pass element for colored dice
            weaponData: options?.weaponData,  // Pass weapon data for weapon-specific actions
            impulseData: options?.impulseData,  // Pass impulse data for impulse-specific actions
            spellData: options?.spellData,  // Pass spell data for spell actions
            ...(options?.saveRoll ? { saveRoll: options.saveRoll } : {}),
            ...(options?.degreeRoll ? { degreeRoll: options.degreeRoll } : {}),
            ...(options?.deckAttack ? { deckAttack: options.deckAttack } : {}),
            ...(options?.deckAttacker ? { deckAttacker: options.deckAttacker } : {}),
        };

        addRoll(roll);
        return roll;
    }, [parseFormula, addRoll]);

    // New method to roll with predetermined results (from 3D dice)
    const rollDiceWithResults = useCallback((
        formula: string,
        label = '',
        _results?: number[]
    ): DiceRoll => {
        const { dice, modifier } = parseFormula(formula);

        // If specific results provided, use them; otherwise roll randomly
        const rollResults: DiceRoll['rolls'] = [];

        for (const die of dice) {
            const results: number[] = [];
            let dieTotal = 0;

            for (let i = 0; i < die.count; i++) {
                const result = results && results[i] ? results[i] : Math.floor(Math.random() * die.sides) + 1;
                results.push(result);
                dieTotal += result;
            }

            rollResults.push({
                count: die.count,
                sides: die.sides,
                results,
                total: dieTotal,
            });
        }

        return createRollWithResults(formula, label || 'Roll', rollResults, modifier);
    }, [parseFormula, createRollWithResults]);

    // Update the last roll with 3D dice results
    // `throwRollId` = id of the roll whose dice were thrown: a result of a closed / replaced throw is discarded (never applied to another roll,
    // never published to the session), the roll stays provisional until its own dice land.
    const updateLastRollWith3DResults = useCallback((
        rollResult: unknown,
        throwRollId: string | null | undefined
    ) => {
        // Pure acceptance + recomputation on the current list (utils/rollFrom3DResults.ts, applyThrowResult). Side effects (publishing) stay
        // out of the setRolls updater: React may run an updater twice (StrictMode), which would publish the roll twice.
        const { applied } = applyThrowResult(rollsRef.current, throwRollId, rollResult);
        if (!applied) return;
        // The landed dice recompute the flags from the die: an earlier outcome override no longer applies
        if (applied.id) baseFlagsRef.current.delete(applied.id);
        rollsRef.current = rollsRef.current.map(r => (r.id === applied.id ? applied : r));
        setRolls(prev => prev.map(r => (r.id === applied.id ? applied : r)));
        trackerRef.current!.complete(applied);
    }, []);

    // The outcome against the typed DC / AC is known (or cleared): the stored roll, the history and the roll published to the session carry the
    // critical flags of that degree, not of the die alone (a 19 that misses the AC is no critical). Republished under the same id (a correction replaces it).
    const baseFlagsRef = useRef(new Map<string, CritFlags>());
    const setRollOutcomeDegree = useCallback((id: string, degree: DegreeIndex | null) => {
        const roll = rollsRef.current.find(r => r.id === id);
        if (!roll) return;
        const base = baseFlagsRef.current.get(id) ?? { isCritSuccess: roll.isCritSuccess, isCritFailure: roll.isCritFailure };
        const next = flagsForOutcome(roll, base, degree);
        const known = degree ?? undefined;
        if (next.isCritSuccess === roll.isCritSuccess && next.isCritFailure === roll.isCritFailure && known === roll.outcomeDegree) return;
        baseFlagsRef.current.set(id, base);
        const { outcomeDegree: _old, ...withoutDegree } = roll;
        void _old;
        const updated: DiceRoll = { ...withoutDegree, ...next, ...(known !== undefined ? { outcomeDegree: known } : {}) };
        rollsRef.current = rollsRef.current.map(r => (r.id === id ? updated : r));
        setRolls(prev => prev.map(r => (r.id === id ? updated : r)));
        // A roll still waiting for its dice has not been published: it will be, in its final form, when they land
        if (!trackerRef.current!.isPending(id)) {
            try { shareSessionRoll(withoutLanded(updated), undefined, 'tracked'); } catch (e) { console.error('Session roll queue failed', e); window.dispatchEvent(new Event('pf2e-session-error')); }
        }
    }, []);

    const contextValue: DiceRollerContextType = {
        rolls,
        setRollOutcomeDegree,
        addRoll,
        clearRolls,
        rollDice,
        rollDiceWithResults,
        updateLastRollWith3DResults,
        settlePendingRolls,
        settleUnarmedRolls,
        armPendingRolls,
        config,
        updateConfig,
        pendingWeaponData,
        pendingImpulseData,
        pendingSpellData,
        openDiceBoxWithWeapon,
        openDiceBoxWithImpulse,
        openDiceBoxWithSpell,
        clearPendingData,
    };

    return (
        <DiceRollerContext.Provider value={contextValue}>
            {children}
        </DiceRollerContext.Provider>
    );
};
