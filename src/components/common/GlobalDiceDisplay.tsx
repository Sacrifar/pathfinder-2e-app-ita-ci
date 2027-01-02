/**
 * GlobalDiceDisplay Component
 * Displays dice rolls with 3D visual feedback
 */

import { useBackToClose } from '../../hooks/useBackToClose';
import React, { useState, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { useLanguage } from '../../hooks/useLanguage';
import { RollOutcome } from './RollOutcome';
import { localizeSourceName } from '../../utils/sourceNameLabel';
import { localizeSpellDamage } from '../../utils/spellText';
import PersistentStrikeButtons from './PersistentStrikeButtons';
import { CriticalDeckGate } from './CriticalDeckGate';
import type { DeckWindowData } from './CriticalDeckSection';
import { spellRollTitleFormula } from './GlobalDiceDisplay.spellTitle';
import { planImpulseAttack, planSpellAttack, planSpellDamage, spellWindowRolls, planSpellHealing, signedBonus, spellAttackMapPenalty, spellDamageTitle, spellHealingTitle, type AttackNumber } from './GlobalDiceDisplay.rollPlans';
import { persistentCriticalNote, persistentTriggerLabelKey } from '../../utils/spellFailurePersistent';
import { getSpellById } from '../../data/pf2e-loader';
import type { PersistentTrigger } from '../../data/spellPersistentFromText';
import type DiceBox from '@3d-dice/dice-box';

// Lazy-loaded once (library is ~2.9 MB, keep it out of the initial bundle)
let diceBoxModulePromise: Promise<typeof import('@3d-dice/dice-box')> | null = null;
function loadDiceBoxModule() {
    if (!diceBoxModulePromise) {
        diceBoxModulePromise = import('@3d-dice/dice-box').catch(err => {
            diceBoxModulePromise = null;
            throw err;
        });
    }
    return diceBoxModulePromise;
}
import { WeaponRollData, ImpulseRollData, SpellRollData } from '../../types/dice';
import { multipliedBreakdown, planMultipliedRoll, sumFlatTerms, withStrikeMinimum, type DamageFactor } from '../../utils/diceFormula';
import { weaponCriticalDamage } from '../../utils/weaponCriticalDamage';
import { autoArmOnAttack } from '../../utils/weaponTraitTicks';
import { manualRollLabel, renderRollLabel, spellTargetLabelParts, type RollLabelPart } from '../../utils/rollLabel';
import { weaponDamageLabelParts } from '../../utils/weaponDamageLabel';
import { spellHealingRollParts } from '../../utils/spellHealingLabel';
import { damageTypeIt } from '../../data/damageTypes';
import { awaitsPhysicalDice, hasPhysicalDice, isTotalHidden } from '../../utils/rollPublishing';
import { accept3DResult, diceThrowFormula, parseDiceFormula } from '../../utils/rollFrom3DResults';
import { groupInitiativeLines } from '../../services/gmGroupInitiative';
import { formatTypedDamageNote, mergeTypedDamage } from '../../utils/classFeatureStrikes';
import { formatTypedDiceNote, modifierAppliesToRoll, withoutTypedDice, type OptionalRollModifier } from '../../utils/situationalEffects';
import { acceptForNewStrike, armedDamageType, armedDieChange, applyDieChange, withoutReplacedDice, applyArmedModifiers, armedStrikeDamage, beginStrike, endStrike, finishCastModifiers, markStrikeAttackRolled, getArmedForScope, getArmedModifiers, markAutoArmed, subscribeConsumedModifiers, previewMissDamageModifier, setArmedModifier, subscribeArmedModifiers, syncWeaponScope, takeFailureDiceModifier, takeHalfOnMissModifier, wasAutoArmed } from '../../utils/optionalRollStore';
import { acceptCurrentAnthemTicks } from '../../utils/bardComposition';
import { buildCheckRollDegree } from '../../utils/checkRollDegree';
import { rollTwiceCancelled, rollTwiceCancelNote, rollTwiceOfRoll, weaponRollTwice } from '../../utils/rollTwice';
import { buildImpulseAttackDegree } from '../../utils/impulseAttackRoll';
import type { DegreeIndex } from '../../utils/degreeOfSuccess';
import { rollBanner } from '../../utils/rollBanner';
import { armImpulseDamage, getImpulseDamageButtons } from '../../utils/impulseRollModifiers';
import { formatImpulseDamageTitle, impulseWindowTitle } from '../../utils/impulseDamageTitle';
import { attackRangePenalty, MAX_RANGE_INCREMENTS } from '../../utils/weaponRange';
import { incrementOf, resolveWeaponStrike } from '../../utils/thrownStrike';
import { formatDistance } from '../../utils/formatDistance';
import { OptionalModifierTicks } from './OptionalModifierTicks';
import { Icon } from './Icon';
import { DamageLabel, isDamageRoll, TypedExtras } from './DamageFormula';
import { SessionClosedNotice } from './SessionClosedNotice';
import { SESSION_ROLL_NOT_SENT, type SessionRollNotSentDetail } from '../../services/sessionRollNotSent';

/**
 * Element color mapping for 3D dice
 * Colors match the impulse panel (ImpulsePanel.tsx) for consistency
 * Each element has a primary color (for base dice) and a bonus color (for extra damage dice)
 * Includes kineticist elements, spell damage traits, and weapon rune damage types
 */
const ELEMENT_COLORS: Record<string, { primary: string; bonus: string }> = {
    // Kineticist elements (colors from ImpulsePanel.tsx getElementColor)
    air: { primary: '#87CEEB', bonus: '#FBBF24' },      // Sky Blue (base) + Yellow (electricity)
    fire: { primary: '#FF4500', bonus: '#F97316' },     // Orange Red (base) + Orange (bonus)
    earth: { primary: '#8B4513', bonus: '#22C55E' },    // Saddle Brown (base) + Green (bonus)
    metal: { primary: '#C0C0C0', bonus: '#EAB308' },    // Silver (base) + Gold (bonus)
    water: { primary: '#1E90FF', bonus: '#06B6D4' },    // Dodger Blue (base) + Cyan (bonus)
    wood: { primary: '#228B22', bonus: '#DC2626' },     // Forest Green (base) + Red (fire bonus)
    aether: { primary: '#9370DB', bonus: '#A855F7' },   // Medium Purple (base) + Light Purple (bonus)
    void: { primary: '#2F4F4F', bonus: '#374151' },     // Dark Slate Gray (base) + Gray (bonus)

    // Spell damage traits and weapon rune elements
    electricity: { primary: '#FBBF24', bonus: '#FDE047' }, // Yellow + Light Yellow
    cold: { primary: '#06B6D4', bonus: '#67E8F9' },      // Cyan + Light Cyan
    acid: { primary: '#2ecc71', bonus: '#A3E635' },      // Green + Light Green
    poison: { primary: '#A855F7', bonus: '#C084FC' },     // Purple + Light Purple
    sonic: { primary: '#9b59b6', bonus: '#BB8DBF' },      // Purple + Light Purple
    force: { primary: '#95a5a6', bonus: '#BDC3C7' },     // Gray + Light Gray
    vitality: { primary: '#ff69b4', bonus: '#F9A8D4' },   // Hot Pink + Light Pink

    // Spirit damage (holy/unholy runes)
    spirit: { primary: '#dda0dd', bonus: '#E6B8E6' },     // Plum + Light Plum
    holy: { primary: '#ffd700', bonus: '#FFEC8B' },      // Gold + Light Gold
    unholy: { primary: '#4b0082', bonus: '#6A0DAD' },    // Indigo + Purple

    // Alignment damage (axiomatic/anarchic runes)
    chaotic: { primary: '#7C3AED', bonus: '#8B5CF6' },   // Violet + Purple
    lawful: { primary: '#3B82F6', bonus: '#60A5FA' },    // Blue + Light Blue

    // Other damage types (weapon runes)
    positive: { primary: '#f5f5dc', bonus: '#FFFACD' },  // Beige + Lemon Chiffon
    negative: { primary: '#8b0000', bonus: '#A52A2A' },  // Dark Red + Brown
    bleed: { primary: '#8b0000', bonus: '#A52A2A' },     // Dark Red + Brown

    // Physical damage types
    precision: { primary: '#14B8A6', bonus: '#5EEAD4' }, // Teal + Light Teal
};

/**
 * Helper function to determine if a roll is a D20 check (attack, save, skill)
 * vs a damage roll that happens to include d20 dice.
 * D20 checks are typically: 1d20, 2d20 (for certain feats), possibly with modifiers
 * Damage rolls have mixed dice types (d4, d6, d8, d12, etc.)
 */
function isD20CheckRoll(roll: { rolls: Array<{ sides: number; count: number }> }): boolean {
    const d20Dice = roll.rolls.filter(r => r.sides === 20);
    const nonD20Dice = roll.rolls.filter(r => r.sides !== 20);

    // Pure d20 roll: only d20 dice, no other dice types
    // Examples: 1d20, 2d20, 1d20+5
    if (nonD20Dice.length === 0 && d20Dice.length > 0) {
        return true;
    }

    // Mixed dice: this is a damage roll, not a d20 check
    return false;
}

/**
 * Colours dice groups by damage type. `groupTypes[i]` is the damage type of the i-th dice term of the formula
 * (undefined = leave it); groups that already have a colour (elemental runes) keep it.
 */
export function colorTypedDiceGroups(rollObjects: Array<{ qty: number; sides: number; themeColor?: string }>, groupTypes?: Array<string | undefined>) {
    (groupTypes ?? []).forEach((type, i) => {
        const colors = type ? ELEMENT_COLORS[type] : undefined;
        if (colors && rollObjects[i] && !rollObjects[i].themeColor) rollObjects[i].themeColor = colors.primary;
    });
}

/**
 * Helper function to roll multiple dice types using DiceBox's roll method.
 * Supports Roll Objects with themeColor for elemental dice coloring.
 * For "4d6+1d12+6", we extract dice notations and pass them as Roll Objects with colors.
 *
 * @param elementalTypes Optional array of elemental types for multi-colored runes (e.g., ['fire', 'cold', 'acid'])
 * @param elementalRunesMode If true, only color subsequent dice (elemental damage), not the first group (base weapon damage)
 */
function rollWithDiceBox(
    diceBox: DiceBox,
    formula: string,
    element?: string,
    elementalRunesMode?: boolean,
    elementalTypes?: string[],
    groupTypes?: Array<string | undefined>
) {
    const cleanFormula = formula.replace(/\s+/g, '').toLowerCase();
    const diceRegex = /(\d+)d(\d+)/gi;
    const rollObjects: Array<{ qty: number; sides: number; themeColor?: string }> = [];
    let match;

    // Extract all dice notations (e.g., "4d6", "1d12")
    while ((match = diceRegex.exec(cleanFormula)) !== null) {
        const qty = parseInt(match[1], 10);
        const sides = parseInt(match[2], 10);
        rollObjects.push({ qty, sides });
    }

    if (rollObjects.length === 0) {
        return;
    }

    console.log('[rollWithDiceBox]', {
        formula,
        element,
        elementalTypes,
        elementalRunesMode,
        rollObjects: JSON.parse(JSON.stringify(rollObjects)),
        colorsAvailable: element ? ELEMENT_COLORS[element] : undefined
    });

    // If we have elemental types array, use per-die coloring (for weapon runes)
    if (elementalTypes && elementalTypes.length > 0) {
        // First die group is base weapon damage (uncolored or damage type color)
        // Subsequent groups are elemental runes with their specific colors
        rollObjects.forEach((obj, index) => {
            if (index === 0) {
                // Base weapon damage - no color (use default)
                // Optionally could use damage type color here
            } else if (index - 1 < elementalTypes.length) {
                // Each elemental rune gets its specific color
                const elementType = elementalTypes[index - 1];
                const colorData = ELEMENT_COLORS[elementType];
                if (colorData) {
                    obj.themeColor = colorData.primary;
                }
            }
        });
    }
    // Legacy behavior: single element for all dice
    else if (element && ELEMENT_COLORS[element]) {
        const colors = ELEMENT_COLORS[element];

        rollObjects.forEach((obj, index) => {
            if (elementalRunesMode) {
                // For weapon runes: only color elemental dice (index > 0), leave base damage uncolored
                if (index > 0) {
                    obj.themeColor = colors.primary;
                }
                // First group (base weapon damage) stays uncolored (default)
            } else {
                // For elemental blast and stances: first group gets primary, rest get bonus
                if (index === 0) {
                    obj.themeColor = colors.primary;
                } else {
                    obj.themeColor = colors.bonus;
                }
            }
        });
    }

    colorTypedDiceGroups(rollObjects, groupTypes);

    console.log('[rollWithDiceBox] Final rollObjects:', JSON.parse(JSON.stringify(rollObjects)));

    // Roll all dice at once using Roll Objects
    diceBox.roll(rollObjects);
}

export { hasPhysicalDice };

/**
 * Identifies the roll on top of the list. The panel opens when this key changes, not when the list grows: a free roll
 * does clearRolls() + rollDice() in one batch, so the list goes from [old] to [new] with the same length (1) and a
 * length-keyed effect never saw the new roll (the closed panel stayed closed). In-place updates (the 3D result)
 * keep the id, so they do not re-throw the dice.
 */
export function latestRollKey(rolls: ReadonlyArray<{ id?: string; timestamp: number }>): string | null {
    const latest = rolls[rolls.length - 1];
    return latest ? (latest.id ?? String(latest.timestamp)) : null;
}

export function GlobalDiceDisplay() {
    const { t, language } = useLanguage();
    const { rolls: allRolls, setRollOutcomeDegree, clearRolls, rollDice, updateLastRollWith3DResults, settlePendingRolls, armPendingRolls, pendingWeaponData, pendingImpulseData, pendingSpellData, clearPendingData } = useDiceRoller();
    // UX-02: quiet rolls (initiative from the GM tracker) are not part of the window: they never open it, never replace the roll shown in an
    // open window and are not thrown; they go to the tracker and the session log
    const rolls = useMemo(() => allRolls.filter(roll => !roll.quiet), [allRolls]);
    // The impulse damage button titles show the ticked modifiers (formatImpulseDamageTitle): redraw when a tick changes
    useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    // The open window retains a snapshot, including the melee and thrown views. A spent charge or
    // single-roll effect must disappear in every view until the sheet opens a fresh window.
    const [spent, setSpent] = useState<Set<string>>(() => new Set());
    useEffect(() => {
        setSpent(new Set());
        return subscribeConsumedModifiers(used => {
            const keys = used.flatMap(m => m.spends ? [m.spends] : m.endsEffect ? [m.endsEffect] : []);
            if (keys.length) setSpent(prev => new Set([...prev, ...keys]));
        });
    }, [pendingWeaponData]);
    const currentStrike = (raw: WeaponRollData, increment: number) => {
        const attacked = !!raw.subsequentAttack && rolls.some(r => r.weaponData?.scopeKey === raw.scopeKey && r.degreeRoll?.dcLabel === 'ac');
        const view = resolveWeaponStrike(raw, increment, attacked);
        if (!spent.size) return view;
        const optionalModifiers = view.optionalModifiers?.filter(m => !spent.has(m.spends ?? m.fromEffect ?? m.endsEffect ?? ''));
        return { ...view, optionalModifiers };
    };
    const [showPanel, setShowPanel] = useState(false);
    // The aria-live list of the outcome notes (mounted with the window, before the roll): RollOutcome renders its notes into it
    const [notesHost, setNotesHost] = useState<HTMLElement | null>(null);
    // Slot of the critical deck next to the result (button and drawn card)
    const [deckSlot, setDeckSlot] = useState<HTMLElement | null>(null);
    // The range increment the player declares for each weapon (1 = within the first: no penalty); kept between the attacks of the window, never saved on the character
    const [rangeIncrements, setRangeIncrements] = useState<Record<string, number>>({});
    const rangeKeyOf = (w: WeaponRollData): string => w.scopeKey ?? w.weaponId;
    const [lastProcessedRoll, setLastProcessedRoll] = useState<string | null>(null);
    const topRollKey = latestRollKey(rolls);
    const diceBoxRef = useRef<DiceBox | null>(null);
    // Id of the roll whose dice were last thrown: the 3D result is applied only to that roll (a closed / replaced throw
    // completing late must not land on a newer roll, see accept3DResult)
    const throwRollIdRef = useRef<string | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [isInitialized, setIsInitialized] = useState(false);
    const [isRollingRaw, setIsRolling] = useState(false);
    // The total stays hidden only while the last roll still waits for its dice: a roll already final (landed, or published as final) is shown
    const isRolling = isTotalHidden(isRollingRaw, rolls[rolls.length - 1]);
    // Degree of the latest roll against the DC / AC typed in its outcome row (null while none is typed): the critical banners follow it (utils/rollBanner.ts)
    const [outcomeState, setOutcomeState] = useState<{ id: string; degree: DegreeIndex | null } | null>(null);
    const onOutcome = React.useCallback((id: string, degree: DegreeIndex | null) => {
        setOutcomeState(prev => (prev && prev.id === id && prev.degree === degree ? prev : { id, degree }));
        // The stored roll, the history and the roll published to the session follow the same degree
        setRollOutcomeDegree(id, degree);
    }, [setRollOutcomeDegree]);
    // FL-F1: the roll the session did not take because the GM closed it (gmSession.shareSessionRoll): the window says so under that roll only
    const [notSentRollId, setNotSentRollId] = useState<string | null>(null);
    useEffect(() => {
        const onNotSent = (e: Event) => { const id = (e as CustomEvent<SessionRollNotSentDetail>).detail?.rollId; if (id) setNotSentRollId(id); };
        window.addEventListener(SESSION_ROLL_NOT_SENT, onNotSent);
        return () => window.removeEventListener(SESSION_ROLL_NOT_SENT, onNotSent);
    }, []);
    const latestRoll = rolls[rolls.length - 1];
    const banner = latestRoll ? rollBanner(latestRoll, outcomeState && outcomeState.id === latestRoll.id ? outcomeState.degree : null) : null;
    // Always-current rolls, so a roll requested while the library loads is not missed
    const rollsRef = useRef(rolls);
    rollsRef.current = rolls;
    // The 3D library failed to load: rolls keep their pre-rolled total, which must not stay hidden
    const diceFailedRef = useRef(false);

    // Initialize DiceBox once on mount (after container exists)
    useEffect(() => {
        // Only initialize when panel is shown and not already initialized
        if (!showPanel || diceBoxRef.current) return;

        let cancelled = false;
        let ready = false;
        let instance: DiceBox | undefined;
        const release = () => {
            if (!instance) return;
            if (diceBoxRef.current === instance) diceBoxRef.current = null;
            instance.dispose?.();
            instance = undefined;
        };
        // Use setTimeout to ensure DOM has been updated
        const initTimer = setTimeout(() => {
            if (!containerRef.current) {
                console.log('Container still not available');
                // No dice can be thrown: the pre-rolled value is final, for the panel and for the session
                diceFailedRef.current = true;
                setIsRolling(false);
                settlePendingRolls();
                return;
            }

            console.log('Initializing DiceBox...');

            loadDiceBoxModule().then(({ default: DiceBoxCtor }) => {
            if (cancelled || diceBoxRef.current) return;
            // The phone canvas is narrow: bigger dice keep the face number readable
            const isNarrowScreen = window.matchMedia('(max-width: 767.98px)').matches;
            const diceBox = new DiceBoxCtor({
                id: 'dice-canvas-container',
                assetPath: '/assets/dice-box/',
                container: '#dice-canvas-container',
                themeColor: '#8B0000',
                scale: isNarrowScreen ? 12 : 7,
                offscreen: false,
                // Improved lighting for better visuals
                lightIntensity: 1.2,
                enableShadows: true,
                shadowTransparency: 0.3,
                // Physics - keeping gravity at 1 (DO NOT CHANGE)
                gravity: 1,
                // Adjusted for better dice behavior
                mass: 1,
                friction: 0.8,
                restitution: 0.1,
                angularDamping: 0.4,
                linearDamping: 0.4,
                spinForce: 4,
                throwForce: 5,
                startingHeight: 8,
            });

            instance = diceBox;
            return diceBox.init().then(() => {
                // A close during init must release this instance, never the next one.
                if (cancelled) return release();
                ready = true;
                console.log('DiceBox initialized successfully');
                diceBoxRef.current = diceBox;
                diceFailedRef.current = false;
                setIsInitialized(true);

                // Set up the onRollComplete callback to sync results
                diceBox.onRollComplete = (rollResult) => {
                    console.log('3D dice roll complete:', rollResult);
                    // An instance dropped on panel close can still finish its animation: its result belongs to a closed throw
                    if (diceBoxRef.current !== diceBox) return;
                    // Same for a leftover completion of an earlier throw of this instance: the roll on screen is still waiting for its own dice
                    const last = rollsRef.current[rollsRef.current.length - 1];
                    if (!last || !accept3DResult(last, throwRollIdRef.current, rollResult, parseDiceFormula(diceThrowFormula(last)))) return;
                    setIsRolling(false);
                    updateLastRollWith3DResults(rollResult, throwRollIdRef.current);
                };

                // Roll any pending dice after initialization
                const currentRolls = rollsRef.current;
                if (currentRolls.length > 0 && awaitsPhysicalDice(currentRolls[currentRolls.length - 1])) {
                    const latestRoll = currentRolls[currentRolls.length - 1];
                    console.log('[GlobalDiceDisplay] Rolling with formula:', latestRoll.formula, 'element:', latestRoll.element, 'weaponData:', latestRoll.weaponData);
                    setIsRolling(true);
                    setTimeout(() => {
                        // Panel closed in the meantime: this instance was dropped, nothing to throw (and no result to expect)
                        if (diceBoxRef.current !== diceBox) return;
                        // For weapons with elemental runes, use elementalRunesMode to only color elemental dice
                        const elementalRunesMode = latestRoll.weaponData !== undefined && latestRoll.element !== undefined;
                        const elementalTypes = latestRoll.weaponData?.elementalTypes;
                        console.log('[GlobalDiceDisplay] elementalRunesMode:', elementalRunesMode, 'elementalTypes:', elementalTypes);
                        throwRollIdRef.current = latestRoll.id ?? null;
                        rollWithDiceBox(diceBox, diceThrowFormula(latestRoll), latestRoll.element, elementalRunesMode, elementalTypes, latestRoll.weaponData?.rollGroupTypes ?? latestRoll.weaponData?.diceGroupTypes);
                        armPendingRolls();
                    }, 300);
                }
            });
            }).catch(err => {
                release();
                if (cancelled) return;
                console.error('Failed to initialize DiceBox:', err);
                // No 3D dice will land: the pre-rolled total is final, show it
                diceFailedRef.current = true;
                setIsRolling(false);
                // ...and the same value goes to the session, which until now was waiting for the physical result
                settlePendingRolls();
            });
        }, 100); // Small delay to ensure DOM is ready

        return () => {
            cancelled = true;
            clearTimeout(initTimer);
            // While loading, dispose after init settles so no worker can be created after disposal.
            if (ready) release();
        };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init must run only when the panel is shown; rolls are read via rollsRef, callback is not stable
    }, [showPanel]); // Run when panel is shown

    // Keep the scene in sync after the loading indicator disappears and layout settles.
    useEffect(() => {
        const container = containerRef.current;
        if (!showPanel || !isInitialized || !container) return;

        let resizeFrame = 0;
        let lastWidth = 0;
        let lastHeight = 0;
        const scheduleResize = () => {
            cancelAnimationFrame(resizeFrame);
            resizeFrame = requestAnimationFrame(() => {
                const canvas = container.querySelector('canvas');
                if (!canvas || !diceBoxRef.current) return;

                const width = canvas.clientWidth;
                const height = canvas.clientHeight;
                if (!width || !height || (width === lastWidth && height === lastHeight)) return;
                lastWidth = width;
                lastHeight = height;

                // DiceBox exposes no typed resize API; its window listener resizes the scene.
                window.dispatchEvent(new Event('resize'));
            });
        };

        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(scheduleResize) : null;
        observer?.observe(container);
        scheduleResize();

        return () => {
            observer?.disconnect();
            cancelAnimationFrame(resizeFrame);
        };
    }, [showPanel, isInitialized]);

    // Show panel when a new roll is added. Layout effect: isRolling must be true before the first paint of the
    // new roll, otherwise a panel already mounted flashes the provisional total/Nat1 banner
    useLayoutEffect(() => {
        if (rolls.length > 0) {
            const latestRoll = rolls[rolls.length - 1];
            // Only process new rolls
            if (lastProcessedRoll !== topRollKey) {
                setLastProcessedRoll(topRollKey);
                setShowPanel(true);

                // The total is provisional until the 3D dice land (onRollComplete replaces it with the physical
                // result): hide it from the start, also while the 3D library is still loading on the first roll,
                // otherwise the pre-rolled number is shown and then changes
                // The session gets the roll only after those dice land (useDiceRoller holds it back); if they never will, publish now.
                if (diceFailedRef.current) settlePendingRolls();
                else if (awaitsPhysicalDice(latestRoll)) setIsRolling(true);
                // A manual roll throws no dice: its value is final (a previous roll's isRolling must not hide it)
                else setIsRolling(false);

                // Roll 3D dice if initialized (manual rolls are already final: nothing to throw)
                if (diceBoxRef.current && isInitialized && awaitsPhysicalDice(latestRoll)) {
                    const scheduledBox = diceBoxRef.current;
                    setTimeout(() => {
                        console.log('[GlobalDiceDisplay] Rolling with formula:', latestRoll.formula, 'element:', latestRoll.element, 'weaponData:', latestRoll.weaponData);
                        // Panel closed (and maybe reopened with a new instance, which throws the latest roll itself) before the throw: skip
                        if (diceBoxRef.current && diceBoxRef.current === scheduledBox) {
                            // For weapons with elemental runes, use elementalRunesMode to only color elemental dice
                            const elementalRunesMode = latestRoll.weaponData !== undefined && latestRoll.element !== undefined;
                            const elementalTypes = latestRoll.weaponData?.elementalTypes;
                            console.log('[GlobalDiceDisplay] elementalRunesMode:', elementalRunesMode, 'elementalTypes:', elementalTypes);
                            throwRollIdRef.current = latestRoll.id ?? null;
                            rollWithDiceBox(diceBoxRef.current, diceThrowFormula(latestRoll), latestRoll.element, elementalRunesMode, elementalTypes, latestRoll.weaponData?.rollGroupTypes ?? latestRoll.weaponData?.diceGroupTypes);
                            armPendingRolls();
                        }
                    }, 300);
                }
            }
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- must trigger only on a new roll (top roll id), not on in-place roll updates that would re-roll the 3D dice
    }, [topRollKey, lastProcessedRoll, isInitialized]);

    // Show panel when pendingData is set (without auto-rolling)
    useEffect(() => {
        if (pendingWeaponData || pendingImpulseData || pendingSpellData) {
            setShowPanel(true);
        }
    }, [pendingWeaponData, pendingImpulseData, pendingSpellData]);

    // The declared range increment is for one window: a new weapon window starts again from the default (1, or melee for a thrown melee weapon)
    useEffect(() => {
        if (pendingWeaponData) setRangeIncrements({});
    }, [pendingWeaponData]);

    const handleClose = () => {
        setShowPanel(false);
        setRangeIncrements({});
        // The AC typed for the last attack belongs to the window that closes: the next window starts with no known outcome
        setOutcomeState(null);
        // Closed: no 3D result will be applied any more, neither for rolls whose dice were never thrown nor for those closed in flight
        // (the instance is dropped below), so the pre-rolled value is final and goes to the session now, not after the 45 s fallback
        settlePendingRolls();
        setIsRolling(false);
        // Reset initialization state so it can reinitialize when reopened
        setIsInitialized(false);
        diceBoxRef.current = null;
        // The throw in flight is abandoned: its result must not be applied to any roll
        throwRollIdRef.current = null;
        // Clear pending data on close
        clearPendingData();
        // End of the cast: a tick shared by two rolls (Sorcerous Potency on Heal) that served only one of them is spent
        finishCastModifiers();
    };

    useBackToClose(showPanel, handleClose);

    const formatTime = (timestamp: number) => {
        const date = new Date(timestamp);
        // Italian UI: 24-hour clock
        return date.toLocaleTimeString(language === 'it' ? 'it-IT' : 'en-US', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: language !== 'it',
        });
    };

    const handleManualRoll = (sides: number) => {
        const formula = `1d${sides}`;
        // The title is stored (and shown) in the roller's language, like every other roll; the parts localize it for the session log
        const { label, labelParts } = manualRollLabel(sides, t, language);
        rollDice(formula, label, { labelParts });
    };

    // What the action buttons of the window are about (the latest roll's data, else what it was opened with), for the deck of critical cards;
    // the weapon is the Strike the range choice makes, as for its buttons
    const deckWindowData = (): DeckWindowData => {
        const top = rolls[rolls.length - 1];
        const weapon = top?.weaponData ?? pendingWeaponData;
        return {
            weapon: weapon ? currentStrike(weapon, incrementOf(weapon, rangeIncrements[rangeKeyOf(weapon)])) : null,
            impulse: top?.impulseData ?? pendingImpulseData,
            spell: top?.spellData ?? pendingSpellData,
        };
    };

    // The proper name of the weapon / spell / impulse as parts (name or nameIt), or its text when only that is known
    const nameOf = (parts: RollLabelPart[] | undefined, text: string): RollLabelPart[] => (parts && parts.length > 0 ? parts : [{ s: text }]);
    // The same name as text in the roller's language (the label text, shown in the panel, must not stay English)
    const nameText = (parts: RollLabelPart[] | undefined, text: string): string => renderRollLabel(nameOf(parts, text), t, language);
    // Label suffix of a multiplied damage roll: critical (×2) or «triplo danno» (×3)
    const multPart = (factor: DamageFactor): RollLabelPart => (factor === 3 ? { en: ' (Triple ×3)', it: ' (Triplo ×3)' } : { en: ' (Critical)', it: ' (Critico)' });

    // Handle weapon attack roll with MAP
    const handleWeaponAttackRoll = (rawWeaponData: WeaponRollData, attackNumber: 1 | 2 | 3) => {
        // The Strike the range choice makes: a melee weapon thrown (increment 1-6) is a ranged Strike with its own numbers and ticks (thrownStrike.ts)
        const increment = incrementOf(rawWeaponData, rangeIncrements[rangeKeyOf(rawWeaponData)]);
        const weaponData = currentStrike(rawWeaponData, increment);
        // A new attack roll is a new Strike: a shared tick (Deadly Aim) the previous Strike served only half of is spent first
        // The ticks it offers to this roll are chosen BEFORE it spends them: the same selection as the title of the Attack buttons (acceptForNewStrike)
        const acceptStrike = acceptForNewStrike(weaponData.scopeKey, acceptCurrentAnthemTicks(weaponData.optionalModifiers));
        beginStrike(weaponData.scopeKey);
        // Agile weapons have reduced MAP: -4/-8 instead of -5/-10
        let mapPenalty = 0;
        // Flurry: a ticked reduced penalty (against the hunted prey) replaces the standard one
        // Backswing under Follow-Up Assault (its Strike always follows a miss) is armed by the first attack roll of this window, before the roll reads
        // the armed ticks; once, so the player can still switch it off
        for (const tick of autoArmOnAttack(weaponData.optionalModifiers ?? [], wasAutoArmed)) { setArmedModifier(tick, true); markAutoArmed(tick.id); }
        const reducedMap = getArmedForScope(weaponData.scopeKey).find(m => m.mapPenalty !== undefined && m.selectors.includes('attack'));
        if (attackNumber > 1) {
            // Always-on step (Agile Grace -3, agile -4, standard -5); a ticked reduction applies only when it is lower
            const baseStep = weaponData.mapStep ?? (weaponData.isAgile ? 4 : 5);
            const step = reducedMap?.mapPenalty !== undefined ? Math.min(baseStep, reducedMap.mapPenalty) : baseStep;
            mapPenalty = (attackNumber - 1) * step;
        }
        // Range increment declared by the player (Player Core, Range): -2 per increment beyond the first, changed by the character's feats (weaponRange.ts);
        // an armed Triangulate tick brings its own rule. Beyond the sixth the attack is impossible (the choice offers 1-6 only)
        const rangeRules = getArmedForScope(weaponData.scopeKey).flatMap(m => (m.rangeRule ? [m.rangeRule] : []));
        const rangePenalty = attackRangePenalty(weaponData.range, increment, rangeRules);
        if (rangePenalty === null) return;
        const degreeStatics = weaponData.degreeStatics;
        const armed = applyArmedModifiers(weaponData.isRanged ? 'ranged-attack' : 'attack', weaponData.attackBonus - mapPenalty + rangePenalty, weaponData.existingBonuses?.attack ?? [], weaponData.scopeKey, acceptStrike);
        const attackBonus = armed.modifier;
        const formula = `1d20${attackBonus >= 0 ? '+' : ''}${attackBonus}`;
        const rangeNote = weaponData.range && increment > 1 ? ` (${t('weapons.rangeIncrementShort')} ${increment}${rangePenalty < 0 ? `: ${rangePenalty}` : ''})` : '';
        const label = `${t('weapons.attack') || 'Attack'}: ${nameText(weaponData.nameParts, weaponData.weaponName)}${attackNumber > 1 ? ` (${attackNumber})` : ''}${rangeNote}${armed.labelSuffix}`;
        markStrikeAttackRolled(weaponData.scopeKey);
        // Pass element from weaponData if available (for elemental rune dice coloring)
        const labelParts: RollLabelPart[] = [{ k: 'weapons.attack' }, { s: ': ' }, ...nameOf(weaponData.nameParts, weaponData.weaponName), { s: `${attackNumber > 1 ? ` (${attackNumber})` : ''}` },
            ...(rangeNote ? [{ s: ' (' }, { k: 'weapons.rangeIncrementShort' }, { s: ` ${increment}${rangePenalty < 0 ? `: ${rangePenalty}` : ''})` }] : []), { s: armed.labelSuffix }];
        // Outcome against the AC the player types: the rules of the ticks armed for this attack and of effects that are on; the total already carries the MAP
        // Fortune / misfortune (rollTwice.ts): Perfected Form's minimum d20 is a fortune effect too, so it meets the roll's ticks (cancels with a misfortune, one fortune only)
        // The weapon data stays whole in the roll (the next attacks of the window read it: Perfected Form keeps its minimum); the cancellation is its own flag
        // + the effects that are on and give it by themselves (Ill Omen on a Critical Failure: `degreeStatics` with `rollTwice`)
        const fortune = weaponRollTwice([...(degreeStatics ?? []), ...armed.used], weaponData.attackMinD20);
        // Perfected Form against a misfortune tick: the label says they cancel out (two ticks that cancel say it already, in `armed.labelSuffix`)
        const cancelNote = fortune.cancelled && !rollTwiceCancelled(armed.used) ? ` (${rollTwiceCancelNote(language)})` : '';
        rollDice(formula, `${label}${cancelNote}`, { weaponData, element: weaponData.element, critOnNatural: weaponData.critOnNatural, labelParts: cancelNote ? [...labelParts, { s: cancelNote }] : labelParts, degreeRoll: buildCheckRollDegree(armed.used, 'ac', degreeStatics, { ticks: getArmedForScope(weaponData.scopeKey).filter(m => (weaponData.optionalModifiers ?? []).some(o => o.id === m.id)), ...(weaponData.outcomeNotes ? { notes: weaponData.outcomeNotes } : {}) }), rollTwice: fortune.keep, ...(fortune.cancelled ? { rollTwiceCancelled: true } : {}) });
    };

    // The ticks a Strike arms by itself that belong to its damage (an item's activation, already spent when the window opened): the damage carries them
    // even with no attack rolled in the app (the d20 rolled with real dice). Not the ones of the attack (Backswing): they would stay armed for the next Strike
    const isDamageTick = (data: WeaponRollData) => (m: OptionalRollModifier) => modifierAppliesToRoll(m, [data.isRanged ? 'ranged-damage' : 'damage']);
    const armedByDamage = (data: WeaponRollData): OptionalRollModifier[] =>
        autoArmOnAttack(data.optionalModifiers ?? [], wasAutoArmed).filter(isDamageTick(data));
    // A failure deals the feature's own dice and nothing of the Strike («on a hit», «this Strike deals»): the activation's dice are not part of it,
    // and they do not wait for the next Damage of the window. An activation that asks only for damage (`onAnyDamage`: «the next time … damages») is
    // returned instead, spent: its dice go with the failure damage, whole
    const takeDiceOfMissedStrike = (data: WeaponRollData): OptionalRollModifier[] => {
        for (const tick of armedByDamage(data).filter(m => m.onAnyDamage)) setArmedModifier(tick, true);
        const ticks = (data.optionalModifiers ?? []).filter(m => m.armOnAttack).filter(isDamageTick(data));
        const armedIds = new Set(getArmedForScope(data.scopeKey).map(m => m.id));
        const taken = ticks.filter(m => m.onAnyDamage && m.dice && armedIds.has(m.id));
        for (const tick of ticks) { markAutoArmed(tick.id); setArmedModifier(tick, false); }
        return taken;
    };
    // The damage of a missed Strike: the feature's dice (halved with Certain Stratagem) and, apart from the halving, the ones of `takeDiceOfMissedStrike`
    const rollMissedStrike = (data: WeaponRollData, dice: string, suffix: string, halved: boolean) => {
        const extra = takeDiceOfMissedStrike(data);
        const extraNote = extra.map(m => `; +${m.dice} ${localizeSourceName(m.source, language)}`).join('');
        const parts = weaponDamageLabelParts({ nameParts: nameOf(data.nameParts, data.weaponName), damageType: data.damageType, suffix: ` (${suffix}: ${t('dice.onMissDamageOnly')}${extraNote})` });
        rollDice([dice, ...extra.map(m => m.dice)].join('+'), renderRollLabel(parts, t, language), { weaponData: data, element: data.element, halved, ...(halved && extra.length > 0 ? { unhalvedDice: extra.length } : {}), labelParts: parts });
    };

    // Handle weapon damage roll
    const handleWeaponDamageRoll =(rawWeaponData: WeaponRollData, doubleDamage: boolean = false, factor: DamageFactor = 2) => {
        // The Strike the range choice makes (the thrown one of a melee weapon: ranged-damage ticks, its own damage numbers)
        const weaponData = currentStrike(rawWeaponData, incrementOf(rawWeaponData, rangeIncrements[rangeKeyOf(rawWeaponData)]));
        // Certain Stratagem / Confident Finisher on a miss: only the extra dice, halved (no weapon damage). A critical hit is never a miss: the Critical Damage
        // button never takes the on-miss tick into its formula, and spends it (the Strike was a hit)
        // Nor when the latest attack roll OF THIS WEAPON is KNOWN to have hit (its AC typed in): the tick armed before the roll must not halve the damage of a
        // hit. That Strike is resolved, so the tick is spent (taken and dropped), or it would halve the damage of the next Strike
        const lastAttack = [...rolls].reverse().find(r => r.degreeRoll?.dcLabel === 'ac' && r.weaponData?.scopeKey === weaponData.scopeKey);
        const knownHit = !!lastAttack && !!outcomeState && outcomeState.id === lastAttack.id && outcomeState.degree !== null && outcomeState.degree >= 2;
        // Brutal Finish: a Strike KNOWN to have failed (not a critical failure) deals only its failure damage (one weapon die), never the weapon damage with the extra die
        const knownFailure = !!lastAttack && !!outcomeState && outcomeState.id === lastAttack.id && outcomeState.degree === 1;
        const failureTick = knownFailure && !doubleDamage ? takeFailureDiceModifier(weaponData.isRanged ? 'ranged-damage' : 'damage', weaponData.scopeKey) : undefined;
        if (failureTick?.dice) {
            endStrike(weaponData.scopeKey);
            rollMissedStrike(weaponData, failureTick.dice, localizeSourceName(failureTick.source, language), false);
            return;
        }
        // The Critical Damage is a hit: it spends ALL the on-miss ticks (out of its formula), attack rolled here or not; a known hit does the same
        // A known critical failure: nothing «on a failure» (finishers) is dealt, their tick is spent like the one of a resolved Strike
        const knownCriticalFailure = !!lastAttack && !!outcomeState && outcomeState.id === lastAttack.id && outcomeState.degree === 0;
        const taken = takeHalfOnMissModifier(weaponData.isRanged ? 'ranged-damage' : 'damage', weaponData.scopeKey, knownHit || doubleDamage, knownCriticalFailure, lastAttack?.degreeRoll?.notes);
        // The Damage ends the Strike (either button): every other on-miss tick armed for this weapon is spent too, when the Strike's attack was rolled here
        endStrike(weaponData.scopeKey);
        const missHalf = doubleDamage || knownHit ? undefined : taken;
        if (missHalf?.dice) {
            // Certain Stratagem: half the dice; Precise Finisher (`fullOnMiss`): the same dice whole. The label says it is only the failure damage
            const halved = !!missHalf.halfOnMiss;
            rollMissedStrike(weaponData, missHalf.dice, `${localizeSourceName(missHalf.name, language)}${halved ? ' ½' : ''}`, halved);
            return;
        }
        // Armed once per window, like by the attack roll: a tick the player switched off stays off
        for (const tick of armedByDamage(weaponData)) { setArmedModifier(tick, true); markAutoArmed(tick.id); }
        // An armed tick that sets the damage type (Dazing Blow: bludgeoning) is read before the roll spends it
        const rollDamageType = armedDamageType(weaponData.scopeKey) ?? weaponData.damageType;
        // An armed tick that changes the weapon's die for this attack (Dual-Handed Assault) is read before the roll spends it
        // So are the dice an armed tick takes the place of (Conductive Weapon's d12 instead of the shock d6)
        const fatal = doubleDamage ? weaponData.fatalDamage : undefined;
        const rollStrike = withoutReplacedDice(applyDieChange(fatal?.damage ?? weaponData.damageBeforeMinimum ?? weaponData.damage, armedDieChange(weaponData.scopeKey)), fatal?.extraTypedDice ?? weaponData.extraTypedDice, weaponData.scopeKey, weaponData.diceGroupTypes);
        const rollBaseDamage = rollStrike.damage;
        const armedBeforeDamage = getArmedForScope(weaponData.scopeKey);
        // `rollDamageType` (the Strike's damage type): a flat tick of ANOTHER type (Smithing Weapons: +1 fire) comes back apart in `armed.typedExtras`, never inside the total
        const armed = withStrikeMinimum(armedStrikeDamage(weaponData.isRanged ? 'ranged-damage' : 'damage', rollBaseDamage, weaponData.existingBonuses?.damage ?? [], weaponData.scopeKey, doubleDamage ? factor : 1, acceptCurrentAnthemTicks(weaponData.optionalModifiers), true, rollDamageType, [], doubleDamage ? weaponData.fatalDie : undefined));
        // The flat damage of another type (Arcane Cascade's force, the Rage of a spirit instinct, a custom «+3 fire», the ticks above) is a value of its own with its type, kept out of the
        // total (resistances, weaknesses and immunities work per type); it doubles on a critical hit / «triplo» like the rest of the damage
        const typedExtras = mergeTypedDamage([...(weaponData.extraTypedDamage ?? []), ...armed.typedExtras]).map(e => ({ ...e, value: doubleDamage ? e.value * factor : e.value }));
        // Critical-only extras (Foundry `critical: true`) are added after the doubling
        // A critical hit rolls the normal damage once and multiplies the total (the deadly / fatal dice and extras are added after)
        const crit = doubleDamage ? weaponCriticalDamage({ ...armed, criticalDice: weaponData.criticalDice, fatalDie: weaponData.fatalDie }, factor) : undefined;
        const formula = crit ? crit.rollFormula : armed.formula;
        const typedNote = [formatTypedDamageNote(weaponData.labelTypedDamage, doubleDamage, factor, armedBeforeDamage), formatTypedDiceNote(rollStrike.extra, doubleDamage, factor)].filter(Boolean).join(' ');
        // The title carries the weapon's effective damage type (Chimera Flail head, custom type…)
        const labelParts = weaponDamageLabelParts({
            nameParts: nameOf(weaponData.nameParts, weaponData.weaponName),
            damageType: rollDamageType,
            critical: doubleDamage,
            factor,
            typedNote: typedNote ? { en: typedNote, it: localizeSpellDamage(typedNote, 'it') } : undefined,
            suffix: armed.labelSuffix,
        });
        const label = renderRollLabel(labelParts, t, language);
        // Pass element from weaponData if available (for elemental rune dice coloring)
        // The colours of THIS roll, apart from the Strike's own (`diceGroupTypes`), which the next roll of the window starts from
        rollDice(formula, label, { damage: true, spellDamage: armed.spellDamage, weaponData: { ...weaponData, rollGroupTypes: rollStrike.groupTypes }, element: weaponData.element, labelParts, ...(crit ? { multiply: crit.plan } : {}), ...(typedExtras.length ? { typedExtras } : {}) });
    };

    // Handle impulse attack roll with MAP
    const handleImpulseAttackRoll = (impulseData: ImpulseRollData, attackNumber: 1 | 2 | 3) => {
        // Ticked optional modifiers (Courageous Anthem, a conditional buff «to attack rolls»...) join the roll and are consumed by it
        const armed = planImpulseAttack(impulseData, attackNumber);
        const formula = `1d20${signedBonus(armed.modifier)}`;
        const label = `${nameText(impulseData.nameParts, impulseData.impulseName)}${attackNumber > 1 ? ` (${attackNumber})` : ''}${armed.labelSuffix}`;
        // Outcome against the AC the player types, like the weapon Strikes (the total already carries the MAP)
        rollDice(formula, label, { impulseData, element: impulseData.element, labelParts: [...nameOf(impulseData.nameParts, impulseData.impulseName), { s: `${attackNumber > 1 ? ` (${attackNumber})` : ''}${armed.labelSuffix}` }], degreeRoll: buildImpulseAttackDegree(armed.used, impulseData.degreeStatics) });
    };

    // Handle impulse damage roll
    const handleImpulseDamageRoll = (impulseData: ImpulseRollData, doubleDamage: boolean = false, factor: DamageFactor = 2) => {
        // Ticked optional modifiers are appended before a critical doubling, like the weapon damage; with persistent damage
        // they only go to the initial part
        const armed = armImpulseDamage(impulseData, doubleDamage, factor);
        const formula = armed.formula;
        const named = [...nameOf(impulseData.nameParts, impulseData.impulseName), ...(doubleDamage ? [multPart(factor)] : [])];
        // A healing-only impulse (Ocean's Balm) says «Healing: name»; a separate healing roll already has it in its name («name (Healing)»)
        const saysHealing = named.some(part => 'k' in part && (part.k === 'impulse.healing' || part.k === 'impulse.healingAlternative'));
        const labelParts = impulseData.healing && !saysHealing
            ? spellHealingRollParts(named, armed.labelSuffix)
            : [...named, { s: armed.labelSuffix }];
        rollDice(formula, renderRollLabel(labelParts, t, language), { impulseData, element: impulseData.element, ...(armed.multiply ? { multiply: armed.multiply } : {}), labelParts });
    };

    // Handle spell attack roll
    const handleSpellAttackRoll = (spellData: SpellRollData, attackNumber: AttackNumber) => {
        // The multiple attack penalty is already in the number (spellAttackMapPenalty)
        const armed = planSpellAttack(spellData, attackNumber);
        const formula = `1d20${signedBonus(armed.modifier)}`;
        const attackKey = spellData.requiresAttackRoll ? 'spell.spellAttack' : 'spell.attack';
        const attackLabel = t(attackKey) || 'Spell Attack';
        const ordinal = attackNumber > 1 ? ` (${attackNumber})` : '';
        const label = `${attackLabel}: ${nameText(spellData.nameParts, spellData.spellName)}${ordinal}${armed.labelSuffix}`;
        // Fortune / misfortune (rollTwice.ts), like the Strikes' attack roll: the ticks armed for this attack (Sure Strike) and the effects that are on and apply by
        // themselves (Ill Omen «Critical Failure»: `degreeStatics`) -> the same keep / cancel / «one fortune only» rules, the same label. No `degreeRoll`: a spell attack has no AC field
        const fortune = rollTwiceOfRoll(armed.used, spellData.degreeStatics ?? []);
        rollDice(formula, label, { element: spellData.element, spellData, labelParts: [{ k: attackKey }, { s: ': ' }, ...nameOf(spellData.nameParts, spellData.spellName), { s: `${ordinal}${armed.labelSuffix}` }], rollTwice: fortune.keep, ...(fortune.cancelled ? { rollTwiceCancelled: true } : {}), ...(fortune.from ? { rollTwiceFrom: fortune.from } : {}) });
    };

    // Handle spell damage roll
    const handleSpellDamageRoll = (spellData: SpellRollData, doubleDamage: boolean = false, factor: DamageFactor = 2, targetKey?: string) => {
        if (!spellData.damage) return;
        const { formula, multiply, typedExtras, labelSuffix } = planSpellDamage(spellData, spellData.damage, doubleDamage ? factor : undefined);
        const named = [...nameOf(spellData.nameParts, spellData.spellName), ...spellTargetLabelParts(targetKey), ...(doubleDamage ? [multPart(factor)] : [])];
        // A healing-only spell (Soothe) rolls through here, with its own ticks: only the words change
        const labelParts = spellData.healingOnly
            ? spellHealingRollParts(named, labelSuffix)
            : [{ k: 'weapons.damageRoll' }, { s: ': ' }, ...named, { s: labelSuffix }];
        const label = renderRollLabel(labelParts, t, language);
        rollDice(formula, label, { element: spellData.element, spellData, damage: spellData.requiresAttackRoll && !spellData.healingOnly,
            ...(multiply ? { multiply } : {}), ...(typedExtras.length ? { typedExtras } : {}), labelParts });
    };

    // Persistent damage that depends on an outcome or a condition (spellFailurePersistent.ts): its own roll, never part of the base damage roll
    const handleSpellPersistentRoll = (spellData: SpellRollData, persistent: string, on?: PersistentTrigger) => {
        // «Danno persistente (solo su colpo critico): Spruzzo Acido»: the trigger is in the shared label too, as on the button
        const triggerKey = on ? persistentTriggerLabelKey(on) : null;
        const trigger = triggerKey ? ` (${t(triggerKey)})` : '';
        const label = `${t('spell.persistentDamage')}${trigger}: ${nameText(spellData.nameParts, spellData.spellName)}`;
        // The keys are written as literals (one per trigger, same as persistentTriggerLabelKey) so the label-key check can read them
        const triggerPart = (() => {
            switch (on) {
                case 'failure': return { k: 'spell.persistentOnFailure' };
                case 'criticalFailure': return { k: 'spell.persistentOnCriticalFailure' };
                case 'criticalHit': return { k: 'spell.persistentOnCriticalHit' };
                case 'hit': return { k: 'spell.persistentOnHit' };
                case 'success': return { k: 'spell.persistentOnSuccess' };
                default: return null;
            }
        })();
        rollDice(persistent, label, { element: spellData.element, spellData, labelParts: [{ k: 'spell.persistentDamage' }, ...(triggerPart ? [{ s: ' (' }, triggerPart, { s: ')' }] : []), { s: ': ' }, ...nameOf(spellData.nameParts, spellData.spellName)] });
    };

    const healingWord = (): string => { const w = t('spell.healing') || 'healing'; return w.charAt(0).toUpperCase() + w.slice(1); };
    // One of the alternative heals of a cast (Vital Beacon): the heal of that use, with the ticks of the spell's roll; «(2/4)» says which one in the log
    const handleSpellHealingStepRoll = (spellData: SpellRollData, step: string, index: number, count: number) => {
        const { formula, labelSuffix } = planSpellDamage(spellData, step, undefined);
        const labelParts = spellHealingRollParts([...nameOf(spellData.nameParts, spellData.spellName), { s: ` (${index + 1}/${count})` }], labelSuffix);
        rollDice(formula, renderRollLabel(labelParts, t, language), { element: spellData.element, spellData, labelParts });
    };
    // `forMount`: the champion's mount has its own number (Heal Mount); the log says so after the name of the spell
    const handleSpellHealingRoll = (spellData: SpellRollData, healing = spellData.healing, forMount = false) => {
        if (!healing) return;
        const armed = planSpellHealing(spellData, healing);
        const labelParts = spellHealingRollParts([...nameOf(spellData.nameParts, spellData.spellName), ...(forMount ? [{ s: ' (' }, { k: 'spell.healingMountTarget' }, { s: ')' }] : [])], armed.labelSuffix);
        rollDice(armed.formula, renderRollLabel(labelParts, t, language), { element: spellData.element, spellData, labelParts });
    };

    return (
        <>
            {/* Dice Box Overlay */}
            {showPanel && (
                <div className="dice-box-overlay" onClick={handleClose}>
                    <div className="dice-box-panel" role="dialog" aria-modal="true" aria-label={t('dice.roll')} onClick={(e) => e.stopPropagation()}>
                        {/* Close Button */}
                        <button className="dice-box-close" onClick={handleClose} aria-label={t('actions.close')}>
                            <Icon name="close" />
                        </button>

                        {/* Dice Display Area - 3D Canvas */}
                        <div className="dice-display-area">
                            {!isInitialized && (
                                <div style={{ color: '#fff', textAlign: 'center' }}>
                                    {t('dice.loading3d')}
                                </div>
                            )}
                            <div
                                ref={containerRef}
                                id="dice-canvas-container"
                                style={{ width: '100%', height: '100%' }}
                            ></div>
                        </div>

                        {/* Latest Roll Info */}
                        {rolls.length > 0 && (
                            <div className="dice-box-info">
                                {/* Natural 20 Banner - Special Highlight (hidden while rolling) */}
                                {/* The banner follows the degree against the typed DC / AC when there is one (a 19 that misses is no critical), else the die alone */}
                                {!isRolling && banner?.crit && (
                                    <div className="dice-nat20-banner">
                                        <div className="nat20-icon"><Icon name="swords" size="1em" /></div>
                                        <div className="nat20-text">
                                            {banner.d20 === 20 ? (
                                                <>
                                                    <div className="nat20-title">{t('ui.natural20')}</div>
                                                    {/* Without a DC / AC there is no degree of success: only the natural 20 */}
                                                    {!banner.byDie && <div className="nat20-subtitle">{t('ui.criticalSuccess')}</div>}
                                                </>
                                            ) : banner.byDie && banner.d20 !== undefined ? (
                                                // 19 with Keen Flair / Savage Critical and no DC / AC: no degree, so only the natural number
                                                <div className="nat20-title">{t('ui.naturalN').replace('{n}', String(banner.d20))}</div>
                                            ) : (
                                                <div className="nat20-title">{t('ui.criticalSuccess')}</div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Natural 1 Banner - Critical Failure (hidden while rolling) */}
                                {!isRolling && banner?.fail && (
                                    <div className="dice-nat1-banner">
                                        <div className="nat1-icon"><Icon name="skull" size="1em" /></div>
                                        <div className="nat1-text">
                                            {banner.d20 === 1 ? (
                                                <>
                                                    <div className="nat1-title">{t('ui.natural1')}</div>
                                                    {/* The natural 1 lowers the degree by one step only against a DC: without it, no critical failure */}
                                                    {!banner.byDie && <div className="nat1-subtitle">{t('ui.criticalFailure')}</div>}
                                                </>
                                            ) : (
                                                <div className="nat1-title">{t('ui.criticalFailure')}</div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* What is being rolled */}
                                {rolls[rolls.length - 1].label && (
                                    <div className="dice-roll-label" style={{ textAlign: 'center', fontWeight: 600, marginBottom: 4, opacity: isRolling ? 0 : 1 }}>
                                        {/* solo i tiri di danno: prove, tiri salvezza e testo libero restano parole */}
                                        {isDamageRoll(rolls[rolls.length - 1]) && !isD20CheckRoll(rolls[rolls.length - 1]) ? <DamageLabel text={rolls[rolls.length - 1].displayLabel ?? rolls[rolls.length - 1].label} language={language} /> : (rolls[rolls.length - 1].displayLabel ?? rolls[rolls.length - 1].label)}
                                    </div>
                                )}
                                <SessionClosedNotice closed={!!notSentRollId && latestRoll?.id === notSentRollId} text={t('gm.sessionClosedRollNotSent')} />

                                {/* Group initiative (GM): which d20 is whose, instead of a meaningless sum */}
                                {rolls[rolls.length - 1].groupInitiative ? (
                                    <ul className="dice-group-lines" style={{ opacity: isRolling ? 0 : 1, transition: isRolling ? 'none' : 'opacity 0.3s ease-in-out', listStyle: 'none', margin: '4px 0', padding: 0, textAlign: 'center' }}>
                                        {groupInitiativeLines(rolls[rolls.length - 1]).map(line => (
                                            <li key={line.index}>
                                                d20 #{line.index} · {line.group.name}{line.group.memberIds.length > 1 ? ` ×${line.group.memberIds.length}` : ''}: <strong>{line.die ?? '—'}</strong>{line.group.modifier !== 0 ? `${line.group.modifier > 0 ? '+' : ''}${line.group.modifier}` : ''} = <strong>{line.total ?? '—'}</strong>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                <>
                                <div className="dice-box-total" style={{ opacity: isRolling ? 0 : 1, transition: isRolling ? 'none' : 'opacity 0.3s ease-in-out' }}>
                                    {/* Show D20 icon for d20 check rolls (attacks, saves, skills) */}
                                    {isD20CheckRoll(rolls[rolls.length - 1]) && (
                                        <span style={{ display: 'inline-flex', marginRight: 8 }}><Icon name="dice-d20" size={24} className="d20-icon" label="D20" /></span>
                                    )}
                                    <span className="total-label">{t('dice.total') || 'TOTAL'}</span>
                                    <span className={`total-value ${banner?.crit ? 'crit-success' : ''} ${banner?.fail ? 'crit-failure' : ''}`}>
                                        {rolls[rolls.length - 1].total}
                                    </span>
                                    {rolls[rolls.length - 1].modifier !== 0 && (
                                        <span className="modifier-result">
                                            {rolls[rolls.length - 1].modifier >= 0 ? '+' : ''}{rolls[rolls.length - 1].modifier}
                                        </span>
                                    )}
                                    {/* Flat damage of another type (Oath of the Slayer): apart from the total */}
                                    <TypedExtras extras={rolls[rolls.length - 1].typedExtras} language={language} />

                                </div>
                                {/* Critical hit / «triplo»: the normal damage rolled once, then multiplied */}
                                {!isRolling && rolls[rolls.length - 1].doubled && (
                                    <div className="dice-multiply-breakdown" style={{ textAlign: 'center', opacity: 0.85 }}>{/* the damage type of a damage roll is localized as in the GM log («(2d6 acido persistente) ×2») */}{isDamageRoll(rolls[rolls.length - 1]) ? localizeSpellDamage(multipliedBreakdown(rolls[rolls.length - 1]), language) : multipliedBreakdown(rolls[rolls.length - 1])}</div>
                                )}
                                {!isRolling && (rolls[rolls.length - 1].saveRoll || rolls[rolls.length - 1].degreeRoll) && <RollOutcome key={rolls[rolls.length - 1].id} roll={rolls[rolls.length - 1]} onOutcome={onOutcome} notesHost={notesHost} />}
                                </>
                                )}

                                {/* Timestamp */}
                                <div className="roll-timestamp">
                                    {formatTime(rolls[rolls.length - 1].timestamp)}
                                </div>
                            </div>
                        )}

                        {/* Live region of the outcome notes: mounted with the window, BEFORE any roll, so the first note is announced (RollOutcome renders its notes into it) */}
                        <ul ref={setNotesHost} className="save-outcome-notes" aria-live="polite"></ul>

                        {/* Mazzo dei critici: qui, accanto al risultato, arrivano il tasto della carta e la carta pescata (CriticalDeckGate più sotto) */}
                        <div ref={setDeckSlot} className="critical-deck-slot"></div>

                        {/* Weapon Action Buttons */}
                        {(() => {
                            // Use weaponData from latest roll OR from pendingWeaponData
                            const rawWeaponData = (rolls.length > 0 && rolls[rolls.length - 1].weaponData)
                                ? rolls[rolls.length - 1].weaponData!
                                : pendingWeaponData;
                            if (!rawWeaponData) return null;
                            // The Strike the range choice makes (the thrown one of a melee weapon that can be thrown: its own ticks, damage and bonus)
                            const chosenIncrement = incrementOf(rawWeaponData, rangeIncrements[rangeKeyOf(rawWeaponData)]);
                            const weaponData = currentStrike(rawWeaponData, chosenIncrement);
                            const missed = weaponData.onHitOnly && latestRoll?.degreeRoll?.dcLabel === 'ac' && latestRoll.weaponData?.scopeKey === weaponData.scopeKey
                                && !!outcomeState && outcomeState.id === latestRoll.id && outcomeState.degree !== null && outcomeState.degree < 2;
                            const damageDisabled = !weaponData.damage || !!missed;
                            // Damage button titles show the formula the roll will use, with the armed ticks (not consumed here)
                            const damageSelector = weaponData.isRanged ? 'ranged-damage' : 'damage';
                            const attack = [...rolls].reverse().find(r => r.degreeRoll?.dcLabel === 'ac' && r.weaponData?.scopeKey === weaponData.scopeKey);
                            const degree = attack && outcomeState && attack.id === outcomeState.id ? outcomeState.degree : null;
                            const missDamage = degree == null || degree < 2
                                ? previewMissDamageModifier(damageSelector, weaponData.scopeKey, degree, attack?.degreeRoll?.notes)
                                : undefined;
                            const accept = acceptCurrentAnthemTicks(weaponData.optionalModifiers);
                            const existingDamage = weaponData.existingBonuses?.damage ?? [];
                            // The buttons' titles show what the roll will do: the die and the damage type an armed tick sets (Dual-Handed Assault, Dazing Blow)
                            const previewStrike = withoutReplacedDice(applyDieChange(weaponData.damageBeforeMinimum ?? weaponData.damage, armedDieChange(weaponData.scopeKey)), weaponData.extraTypedDice, weaponData.scopeKey);
                            const previewBase = previewStrike.damage;
                            const fatal = weaponData.fatalDamage;
                            const criticalStrike = fatal ? withoutReplacedDice(fatal.damage, fatal.extraTypedDice, weaponData.scopeKey, weaponData.diceGroupTypes) : previewStrike;
                            // The type of the roll (the weapon's, or the one an armed tick sets): the flat ticks of another type are apart from the formula, as in the roll itself
                            const titleOwnType = missDamage ? weaponData.damageType : armedDamageType(weaponData.scopeKey) ?? weaponData.damageType;
                            const autoDamage = armedByDamage(weaponData);
                            const armedDamage = withStrikeMinimum(armedStrikeDamage(damageSelector, previewBase, existingDamage, weaponData.scopeKey, 1, accept, false, titleOwnType, autoDamage));
                            const armedCrit = withStrikeMinimum(armedStrikeDamage(damageSelector, criticalStrike.damage, existingDamage, weaponData.scopeKey, 2, accept, false, titleOwnType, autoDamage, weaponData.fatalDie));
                            const damageTypeLabel = localizeSpellDamage(titleOwnType, language);
                            // The extra dice of another type are inside the formula: the title says which part it is (D4: «13+1d6 tagliente» hid the fire); the flat damage of another type is NOT in the total:
                            // the title lists it after the formula, with its type, as the roll shows it apart
                            const titleDice = [...(previewStrike.extra ?? []), ...(armedDamage.typedDice ?? [])];
                            const critDice = [...(criticalStrike.extra ?? []), ...(armedCrit.typedDice ?? [])];
                            const criticalTitle = (factor: DamageFactor) => weaponCriticalDamage({
                                formula: withoutTypedDice(armedCrit.formula, critDice),
                                criticalExtra: withoutTypedDice(armedCrit.criticalExtra, armedCrit.criticalTypedDice),
                                criticalDice: weaponData.criticalDice, fatalDie: weaponData.fatalDie,
                            }, factor).title;
                            const titleTypedNote = (crit: boolean, factor: DamageFactor = 2) => {
                                const note = [
                                    formatTypedDamageNote(weaponData.labelTypedDamage, crit, factor, getArmedForScope(weaponData.scopeKey)),
                                    formatTypedDiceNote(crit ? critDice : titleDice, crit, factor),
                                    crit && formatTypedDiceNote(armedCrit.criticalTypedDice),
                                ].filter(Boolean).join(' ');
                                const apart = mergeTypedDamage([...(weaponData.extraTypedDamage ?? []), ...(crit ? armedCrit : armedDamage).typedExtras])
                                    .map(e => ` + ${crit ? e.value * factor : e.value} ${e.damageType}`).join('');
                                const weaponNote = localizeSpellDamage(`${note ? ` (${note})` : ''}${apart}`, language);
                                // parseSpellstrikeDamage already excludes healing. Localize just the type of each part.
                                const spells = (crit ? armedCrit : armedDamage).spellDamage.map(p => {
                                    const type = language === 'it' ? damageTypeIt(p.damageType) ?? p.damageType : p.damageType;
                                    return ` + ${p.formula} ${type}${p.factor > 1 ? ' ×' + factor : ''}`;
                                }).join('');
                                return weaponNote + spells;
                            };
                            // The chosen range increment is part of the attack button titles (the penalty of the attack the button will roll)
                            const titlePenalty = attackRangePenalty(weaponData.range, chosenIncrement, getArmedForScope(weaponData.scopeKey).flatMap(m => (m.rangeRule ? [m.rangeRule] : [])));
                            // B22: the title carries the armed ticks the attack roll applies (same call as handleWeaponAttackRoll, without spending them)
                            const titleAttack = applyArmedModifiers(weaponData.isRanged ? 'ranged-attack' : 'attack', weaponData.attackBonus, weaponData.existingBonuses?.attack ?? [], weaponData.scopeKey, acceptForNewStrike(weaponData.scopeKey, acceptCurrentAnthemTicks(weaponData.optionalModifiers)), false,
                                autoArmOnAttack(weaponData.optionalModifiers ?? [], wasAutoArmed)).modifier;
                            const rangeTitle = weaponData.range && chosenIncrement > 1 && titlePenalty !== null && titlePenalty < 0 ? ` · ${t('weapons.rangeIncrementShort')} ${chosenIncrement}: ${titlePenalty}` : '';
                            return (
                                <div className="weapon-actions-section">
                                    <div className="weapon-actions-title">{weaponData.weaponName}</div>
                                    <OptionalModifierTicks mods={weaponData.optionalModifiers ?? []}
                                        strike={{ scope: weaponData.scopeKey, degree, notes: attack?.degreeRoll?.notes }} />
                                    <PersistentStrikeButtons mods={weaponData.optionalModifiers || []} strikeName={weaponData.weaponName} weaponData={rawWeaponData} />
                                    {weaponData.range && (() => {
                                        // The player's declaration of the distance (the sheet has no map): 1-6 increments, each with its penalty; beyond the sixth the attack is impossible
                                        const rules = getArmedForScope(weaponData.scopeKey).flatMap(m => (m.rangeRule ? [m.rangeRule] : []));
                                        const chosen = chosenIncrement;
                                        const { incrementFt } = weaponData.range;
                                        return (
                                            <div className="optional-ticks">
                                                <label>
                                                    {t('weapons.rangeIncrementPick')}{' '}
                                                    <select value={chosen} onChange={e => {
                                                        const key = rangeKeyOf(weaponData); const n = Number(e.target.value);
                                                        setRangeIncrements(prev => { const next = { ...prev }; next[key] = n; return next; });
                                                        // Any change of the increment can change the list of ticks the window shows (melee <-> thrown, or the ticks that wait for the first
                                                        // increment): an armed tick the new list lacks is disarmed (it would apply unseen)
                                                        syncWeaponScope(rawWeaponData.scopeKey, currentStrike(rawWeaponData, n).optionalModifiers ?? []);
                                                    }}>
                                                        {weaponData.range.canMelee && <option value={0}>{t('weapons.rangeMelee')}</option>}
                                                        {Array.from({ length: MAX_RANGE_INCREMENTS }, (_, i) => i + 1).map(n => {
                                                            const p = attackRangePenalty(weaponData.range, n, rules) ?? 0;
                                                            return (
                                                                <option key={n} value={n}>
                                                                    {n}{incrementFt ? ` (≤ ${formatDistance(incrementFt * n, language)})` : ''} · {p === 0 ? t('weapons.rangeNoPenalty') : p}
                                                                </option>
                                                            );
                                                        })}
                                                    </select>
                                                </label>
                                                {incrementFt && chosen > 0 ? <span>{t('weapons.rangeBeyondMax').replace('{max}', formatDistance(incrementFt * MAX_RANGE_INCREMENTS, language))}</span> : null}
                                            </div>
                                        );
                                    })()}
                                    <div className="weapon-actions-grid">
                                        {/* Attack buttons with MAP */}
                                        <button
                                            className="weapon-action-btn attack-btn"
                                            onClick={() => handleWeaponAttackRoll(weaponData, 1)}
                                            title={`${t('weapons.attack') || 'Attack'} (1d20${titleAttack >= 0 ? '+' : ''}${titleAttack})${rangeTitle}`}
                                        >
                                            <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                            {t('weapons.attack') || 'Attack'}
                                        </button>
                                        <button
                                            className="weapon-action-btn attack-btn"
                                            onClick={() => handleWeaponAttackRoll(weaponData, 2)}
                                            title={`${t('weapons.attack') || 'Attack'} 2 (${t('weapons.mapShort')} -${weaponData.mapStep ?? (weaponData.isAgile ? 4 : 5)})${rangeTitle}`}
                                        >
                                            <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                            {t('weapons.attack') || 'Attack'} -{weaponData.mapStep ?? (weaponData.isAgile ? 4 : 5)}
                                        </button>
                                        <button
                                            className="weapon-action-btn attack-btn"
                                            onClick={() => handleWeaponAttackRoll(weaponData, 3)}
                                            title={`${t('weapons.attack') || 'Attack'} 3 (${t('weapons.mapShort')} -${2 * (weaponData.mapStep ?? (weaponData.isAgile ? 4 : 5))})${rangeTitle}`}
                                        >
                                            <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                            {t('weapons.attack') || 'Attack'} -{2 * (weaponData.mapStep ?? (weaponData.isAgile ? 4 : 5))}
                                        </button>
                                        {/* Damage buttons */}
                                        <button
                                            className="weapon-action-btn damage-btn"
                                            disabled={damageDisabled && !missDamage}
                                            onClick={() => handleWeaponDamageRoll(weaponData, false)}
                                            title={!weaponData.damage && !missDamage ? undefined : missDamage
                                                ? `${t('dice.onMissDamageOnly')}: ${missDamage.halfOnMiss ? '½ ' : ''}${missDamage.dice} ${damageTypeLabel}`
                                                : `${t('weapons.damageRoll') || 'Damage'}: ${sumFlatTerms(withoutTypedDice(armedDamage.formula, titleDice))} ${damageTypeLabel}${titleTypedNote(false)}`}
                                        >
                                            <Icon name="dice-d20" /> {t('weapons.damage') || 'Damage'}
                                        </button>
                                        <button
                                            className="weapon-action-btn damage-btn crit-btn"
                                            disabled={damageDisabled}
                                            onClick={() => handleWeaponDamageRoll(weaponData, true)}
                                            title={!weaponData.damage ? undefined : `${t('weapons.criticalDamage') || 'Critical Damage'}: ${criticalTitle(2)} ${damageTypeLabel}${titleTypedNote(true)}`}
                                        >
                                            <Icon name="explosion" /> {t('weapons.critical') || 'Crit'}
                                        </button>
                                        <button
                                            className="weapon-action-btn damage-btn crit-btn triple-btn"
                                            disabled={damageDisabled}
                                            onClick={() => handleWeaponDamageRoll(weaponData, true, 3)}
                                            title={!weaponData.damage ? undefined : `${t('weapons.tripleDamage')}: ${criticalTitle(3)} ${damageTypeLabel}${titleTypedNote(true, 3)}`}
                                        >
                                            <Icon name="explosion" /> {t('weapons.triple')}
                                        </button>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Impulse Action Buttons */}
                        {(() => {
                            // Use impulseData from latest roll OR from pendingImpulseData
                            const impulseData = (rolls.length > 0 && rolls[rolls.length - 1].impulseData)
                                ? rolls[rolls.length - 1].impulseData!
                                : pendingImpulseData;
                            if (!impulseData) return null;
                            // The title carries the armed ticks the attack roll applies (same plan as handleImpulseAttackRoll, without spending them)
                            const titleImpulseAttack = planImpulseAttack(impulseData, 1, false).modifier;
                            return (
                                <div className="weapon-actions-section">
                                    <div className="weapon-actions-title">{impulseWindowTitle(impulseData, t, language)}</div>
                                    {impulseData.optionalModifiers?.length ? <OptionalModifierTicks mods={impulseData.optionalModifiers} /> : null}
                                    <div className="weapon-actions-grid">
                                        {/* Attack buttons with MAP (only for blasts and attack impulses) */}
                                        {(impulseData.impulseType === 'blast' || impulseData.impulseType === 'attack') && (
                                            <>
                                                <button
                                                    className="weapon-action-btn attack-btn"
                                                    onClick={() => handleImpulseAttackRoll(impulseData, 1)}
                                                    title={`${t('weapons.attack') || 'Attack'} (1d20${signedBonus(titleImpulseAttack)})`}
                                                >
                                                    <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                                    {t('weapons.attack') || 'Attack'}
                                                </button>
                                                <button
                                                    className="weapon-action-btn attack-btn"
                                                    onClick={() => handleImpulseAttackRoll(impulseData, 2)}
                                                    title={`${t('weapons.attack') || 'Attack'} 2 (${t('weapons.mapShort')} -${impulseData.isAgile ? 4 : 5})`}
                                                >
                                                    <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                                    {t('weapons.attack') || 'Attack'} -{impulseData.isAgile ? 4 : 5}
                                                </button>
                                                <button
                                                    className="weapon-action-btn attack-btn"
                                                    onClick={() => handleImpulseAttackRoll(impulseData, 3)}
                                                    title={`${t('weapons.attack') || 'Attack'} 3 (${t('weapons.mapShort')} -${impulseData.isAgile ? 8 : 10})`}
                                                >
                                                    <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                                    {t('weapons.attack') || 'Attack'} -{impulseData.isAgile ? 8 : 10}
                                                </button>
                                            </>
                                        )}
                                        {/* Damage buttons; a healing roll has a single "Healing" button (no critical) */}
                                        {getImpulseDamageButtons(impulseData).map(kind => kind === 'critical' ? (
                                            <React.Fragment key={kind}>
                                                <button
                                                    className="weapon-action-btn damage-btn crit-btn"
                                                    onClick={() => handleImpulseDamageRoll(impulseData, true)}
                                                    title={`${t('weapons.criticalDamage') || 'Critical Damage'}: ${formatImpulseDamageTitle(impulseData, true, language)}`}
                                                >
                                                    <Icon name="explosion" /> {t('weapons.critical') || 'Crit'}
                                                </button>
                                                {/* Triplo: solo gli impulsi con tiro per colpire (Esplosione, Colpo), non quelli a tiro salvezza */}
                                                {(impulseData.impulseType === 'blast' || impulseData.impulseType === 'attack') && (
                                                    <button
                                                        className="weapon-action-btn damage-btn crit-btn triple-btn"
                                                        onClick={() => handleImpulseDamageRoll(impulseData, true, 3)}
                                                        title={`${t('weapons.tripleDamage')}: ${formatImpulseDamageTitle(impulseData, true, language, 3)}`}
                                                    >
                                                        <Icon name="explosion" /> {t('weapons.triple')}
                                                    </button>
                                                )}
                                            </React.Fragment>
                                        ) : (
                                            <button
                                                key={kind}
                                                className="weapon-action-btn damage-btn"
                                                onClick={() => handleImpulseDamageRoll(impulseData, false)}
                                                title={`${kind === 'healing' ? (t('impulse.healing') || 'Healing') : (t('weapons.damageRoll') || 'Damage')}: ${formatImpulseDamageTitle(impulseData, false, language)}`}
                                            >
                                                <Icon name="dice-d20" /> {kind === 'healing' ? (t('impulse.healing') || 'Healing') : (t('weapons.damage') || 'Damage')}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Spell Action Buttons */}
                        {(() => {
                            // Use spellData from latest roll OR from pendingSpellData
                            // Note: We need to check if the latest roll HAS spellData
                            const latestRoll = rolls.length > 0 ? rolls[rolls.length - 1] : null;
                            const spellData = (latestRoll && latestRoll.spellData)
                                ? latestRoll.spellData
                                : pendingSpellData;

                            if (!spellData) return null;
                            const { initial, separate, textRolls } = spellWindowRolls(spellData);
                            const criticalNote = separate.length || spellData.conditionalPersistent?.length
                                ? persistentCriticalNote(getSpellById(spellData.spellId)?.name)?.[language] : undefined;
                            // Title and text of the first attack button: the armed ticks the roll applies, without spending them
                            const titleSpellAttack = signedBonus(planSpellAttack(spellData, 1, false).modifier);

                            return (
                                <div className="weapon-actions-section">
                                    <div className="weapon-actions-title">{nameText(spellData.nameParts, spellData.spellName)}</div>
                                    {spellData.optionalModifiers?.length ? <OptionalModifierTicks mods={(spellData.optionalModifiers || []).filter(m => spellData.requiresAttackRoll || m.selectors.includes('spell-damage') || ((!!spellData.healing || !!spellData.textRolls?.some(r => r.healing)) && m.selectors.includes('spell-healing')))} /> : null}
                                    <div className="weapon-actions-grid">
                                        {/* Attack buttons with MAP (only for spells with attack roll trait) */}
                                        {spellData.spellAttack > 0 && spellData.requiresAttackRoll && (
                                            <>
                                                <button
                                                    className="weapon-action-btn attack-btn"
                                                    onClick={() => handleSpellAttackRoll(spellData, 1)}
                                                    title={`${t('spell.spellAttack') || 'Spell Attack'} (1d20${titleSpellAttack})`}
                                                >
                                                    <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                                    {t('spell.spellAttack') || 'Spell Attack'} ({titleSpellAttack})
                                                </button>
                                                {/* Not extra attacks: the same spell attack with the multiple attack penalty. The label says it on screen (no hover on a phone), the tooltip in full */}
                                                <div className="spell-map-group">
                                                    <span className="spell-map-label">{t('spell.mapGroupLabel')}</span>
                                                    {([2, 3] as const).map(n => {
                                                        const hint = `${t('spell.spellAttack') || 'Spell Attack'} (1d20${signedBonus(planSpellAttack(spellData, n, false).modifier)}): ${t(n === 2 ? 'spell.mapSecondAttack' : 'spell.mapThirdAttack')}`;
                                                        return (
                                                            <button
                                                                key={n}
                                                                className="weapon-action-btn attack-btn"
                                                                onClick={() => handleSpellAttackRoll(spellData, n)}
                                                                title={hint}
                                                                aria-label={hint}
                                                            >
                                                                <span style={{ display: 'inline-flex', marginRight: 4 }}><Icon name="dice-d20" size={16} className="d20-icon-btn" /></span>
                                                                {t('weapons.attack') || 'Attack'} -{spellAttackMapPenalty(n)}
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            </>
                                        )}

                                        {/* DC display (non-interactive but informative) */}
                                        {spellData.spellDC > 0 && (
                                            <div className="weapon-action-btn" style={{ cursor: 'default', background: 'var(--bg-secondary)', border: '1px solid var(--border-primary)' }}>
                                                {t('stats.spellDC') || 'DC'} {spellData.spellDC}
                                            </div>
                                        )}

                                        {/* Alternative heals, one per use (Vital Beacon): one button each */}
                                        {spellData.healingSteps?.map((step, i, steps) => (
                                            <button
                                                key={step}
                                                className="weapon-action-btn damage-btn"
                                                onClick={() => handleSpellHealingStepRoll(spellData, step, i, steps.length)}
                                                title={`${healingWord()}: ${spellDamageTitle(spellData, step, undefined, language)}`}
                                            >
                                                <Icon name="dice-d20" /> {healingWord()} {i + 1} ({step.split(' ')[0]})
                                            </button>
                                        ))}
                                        {spellData.healingStepsNoteKey && <small className="healing-steps-note">{t(spellData.healingStepsNoteKey)}</small>}
                                        {/* One button per alternative or conditional roll, never summed */}
                                        {textRolls?.map((roll, i) => {
                                            const word = roll.healing ? healingWord() : t('weapons.damage') || 'Damage';
                                            const condition = roll.targetKey ? ` · ${t(roll.targetKey)}` : '';
                                            const shown = roll.healing ? spellHealingTitle(spellData, roll.damage, language) : spellDamageTitle(spellData, roll.damage, undefined, language);
                                            const own = { ...spellData, damage: roll.damage };
                                            const withCrit = !roll.healing && (spellData.requiresAttackRoll || roll.kind === 'strike' || roll.kind === 'secondaryStrike');
                                            const key = `${i}-${roll.damage}`;
                                            const base = (
                                                <button
                                                    key={withCrit ? 'base' : key}
                                                    className={`weapon-action-btn damage-btn${withCrit ? '' : ' text-roll'}`}
                                                    onClick={() => (roll.healing ? handleSpellHealingRoll(spellData, roll.damage) : handleSpellDamageRoll(own, false, undefined, roll.targetKey))}
                                                    title={`${word}: ${shown}${condition}`}
                                                >
                                                    <Icon name="dice-d20" /> {word} {shown}{condition}
                                                </button>
                                            );
                                            if (!withCrit) return base;
                                            // Damage / Crit / Triple of one roll stay together on their own row
                                            return (
                                                <div key={key} className="text-roll text-roll-triple">
                                                    {base}
                                                    {([2, 3] as const).map(factor => (
                                                        <button
                                                            key={factor}
                                                            className={`weapon-action-btn damage-btn crit-btn${factor === 3 ? ' triple-btn' : ''}`}
                                                            onClick={() => handleSpellDamageRoll(own, true, factor, roll.targetKey)}
                                                            title={`${factor === 3 ? t('weapons.tripleDamage') : t('weapons.criticalDamage') || 'Critical Damage'}: ${spellDamageTitle(spellData, roll.damage, factor, language)}${condition}`}
                                                        >
                                                            {/* with several rolls the numbers say which one this multiplies */}
                                                            <Icon name="explosion" /> {factor === 3 ? t('weapons.triple') : t('weapons.critical') || 'Crit'} {spellDamageTitle(spellData, roll.damage, undefined, language)}{condition}
                                                        </button>
                                                    ))}
                                                </div>
                                            );
                                        })}
                                        {/* Damage buttons (if has damage) */}
                                        {initial && spellData.damage && !spellData.healingSteps && !spellData.textRolls && (
                                            <>
                                                <button
                                                    className="weapon-action-btn damage-btn"
                                                    onClick={() => handleSpellDamageRoll(spellData, false)}
                                                    title={`${spellData.healingOnly ? healingWord() : t('weapons.damageRoll') || 'Damage'}: ${spellDamageTitle(spellData, spellData.damage, undefined, language)}`}
                                                >
                                                    <Icon name="dice-d20" /> {spellData.healingOnly ? healingWord() : t('weapons.damage') || 'Damage'}
                                                </button>
                                                {/* Crit only makes sense for spells with an attack roll */}
                                                {spellData.requiresAttackRoll && (
                                                    <button
                                                        className="weapon-action-btn damage-btn crit-btn"
                                                        onClick={() => handleSpellDamageRoll(spellData, true)}
                                                        title={`${t('weapons.criticalDamage') || 'Critical Damage'}: ${spellDamageTitle(spellData, spellData.damage, 2, language)}`}
                                                    >
                                                        <Icon name="explosion" /> {t('weapons.critical') || 'Crit'}
                                                    </button>
                                                )}
                                                {spellData.requiresAttackRoll && (
                                                    <button
                                                        className="weapon-action-btn damage-btn crit-btn triple-btn"
                                                        onClick={() => handleSpellDamageRoll(spellData, true, 3)}
                                                        title={`${t('weapons.tripleDamage')}: ${spellDamageTitle(spellData, spellData.damage, 3, language)}`}
                                                    >
                                                        <Icon name="explosion" /> {t('weapons.triple')}
                                                    </button>
                                                )}
                                                {/* Heal / Harm...: healing without the damage bonuses next to the damage branch */}
                                                {spellData.healing && (
                                                    <button
                                                        className="weapon-action-btn damage-btn"
                                                        onClick={() => handleSpellHealingRoll(spellData)}
                                                        title={`${healingWord()}: ${spellHealingTitle(spellData, spellData.healing, language)}`}
                                                    >
                                                        <Icon name="dice-d20" /> {healingWord()}
                                                    </button>
                                                )}
                                                {/* Heal Mount: the champion's mount gets its own, larger heal instead of that one */}
                                                {spellData.mountHealing && (
                                                    <button
                                                        className="weapon-action-btn damage-btn"
                                                        onClick={() => handleSpellHealingRoll(spellData, spellData.mountHealing, true)}
                                                        title={`${healingWord()}: ${spellHealingTitle(spellData, spellData.mountHealing, language)}`}
                                                    >
                                                        <Icon name="dice-d20" /> {healingWord()} ({t('spell.healingMountTarget')})
                                                    </button>
                                                )}
                                            </>
                                        )}
                                        {!spellData.healingSteps && separate.map(({ damage: part, targetKey }, i) => {
                                            const condition = targetKey ? ` · ${t(targetKey)}` : '';
                                            const splash = /\bsplash\b/.test(part);
                                            const factors = !splash && !criticalNote && spellData.requiresAttackRoll ? [1, 2, 3] as const : [1] as const;
                                            return factors.map(factor => {
                                                const separateDamageKey = splash ? 'gm.rollSplash' : factor === 3 ? 'gm.rollTriplePersistent' : factor === 2 ? 'gm.rollCriticalPersistent' : 'spell.persistentDamage';
                                                const labelParts = [{ k: separateDamageKey }, { s: ': ' }, ...nameOf(spellData.nameParts, spellData.spellName), ...spellTargetLabelParts(targetKey)];
                                                const multiply = factor === 1 ? undefined : planMultipliedRoll(part, factor);
                                                const title = spellRollTitleFormula(spellData, part, language);
                                                return (
                                                    <button
                                                        key={`apart-${i}-${factor}`}
                                                        className="weapon-action-btn damage-btn"
                                                        onClick={() => rollDice(part, renderRollLabel(labelParts, t, language), { element: spellData.element, spellData, labelParts, multiply })}
                                                        title={`${t(separateDamageKey)}: ${multiply ? `(${title}) ×${factor}` : title}${condition}${criticalNote ? ` — ${criticalNote}` : ''}`}
                                                    >
                                                        <Icon name="dice-d20" /> {t(separateDamageKey)}
                                                        {textRolls && ` ${title}`}{condition}
                                                        {criticalNote && <small> {criticalNote}</small>}
                                                    </button>
                                                );
                                            });
                                        })}
                                        {/* Persistent damage that depends on an outcome or a condition (B250): one button each, apart from the base damage
                                            (also for the spells with no base damage); the condition on the target is a note, it never blocks the roll */}
                                        {spellData.conditionalPersistent?.map((p, i) => {
                                            const labelKey = persistentTriggerLabelKey(p.on);
                                            const label = labelKey ? `${t('spell.persistentDamage')} (${t(labelKey)})` : t('spell.persistentDamage');
                                            const note = [p.note?.[language], criticalNote].filter(Boolean).join('. ');
                                            const { damage: persistentDamage } = p;
                                            return (
                                                <React.Fragment key={`${p.on}-${i}`}>
                                                    <button
                                                        className="weapon-action-btn damage-btn"
                                                        onClick={() => handleSpellPersistentRoll(spellData, persistentDamage, p.on)}
                                                        title={`${label}: ${spellRollTitleFormula(spellData, persistentDamage, language)}${note ? ` — ${note}` : ''}`}
                                                    >
                                                        <Icon name="fire" /> {label}
                                                    </button>
                                                    {note && <small>{note}</small>}
                                                </React.Fragment>
                                            );
                                        })}
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Mazzo dei critici (opzione del tavolo): pesca a mano sotto i tasti d'azione; tasto sul critico / fallimento e carta nello slot in alto; nulla se la scheda non ha l'opzione */}
                        <CriticalDeckGate resultSlot={deckSlot} rolls={rolls} windowData={deckWindowData()} isRolling={isRolling} onRoll={(formula, label, options) => rollDice(formula, label, options)} />

                        {/* Manual Dice Buttons */}
                        <div className="manual-dice-section">
                            <div className="manual-dice-title">{t('ui.quickRoll')}</div>
                            <div className="manual-dice-grid">
                                {[4, 6, 8, 10, 12, 20].map((sides) => (
                                    <button
                                        key={sides}
                                        className="manual-dice-btn"
                                        onClick={() => handleManualRoll(sides)}
                                        title={t('ui.rollDie').replace('{n}', String(sides))}
                                    >
                                        d{sides}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Roll History */}
                        {rolls.length > 1 && (
                            <div className="dice-history">
                                <div className="history-title">{t('ui.recentRolls')}</div>
                                <div className="history-list">
                                    {rolls.slice().reverse().slice(1, 6).map((roll) => (
                                        <div
                                            key={roll.timestamp}
                                            className={`history-item ${roll.isCritSuccess ? 'crit-success' : ''} ${roll.isCritFailure ? 'crit-failure' : ''}`}
                                        >
                                            <div className="history-time">{formatTime(roll.timestamp)}</div>
                                            <div className="history-label">
                                                {isD20CheckRoll(roll) && (
                                                    <span style={{ display: 'inline-flex', marginRight: 4, verticalAlign: 'middle' }}><Icon name="dice-d20" size={16} className="d20-icon-small" /></span>
                                                )}
                                                {isDamageRoll(roll) && !isD20CheckRoll(roll) ? <DamageLabel text={roll.displayLabel ?? roll.label} language={language} /> : (roll.displayLabel ?? roll.label)}
                                            </div>
                                            <div className="history-result">{roll.groupInitiative ? '' : roll.total}{!roll.groupInitiative && <TypedExtras extras={roll.typedExtras} language={language} />}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Clear All Button */}
                        {rolls.length > 0 && (
                            <button className="clear-all-btn" onClick={() => clearRolls()}>
                                {t('dice.clearAllRolls')}
                            </button>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}

export default GlobalDiceDisplay;
