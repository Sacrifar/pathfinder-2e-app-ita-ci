import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import { cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { DetailModal } from './DetailModal';
import { FeatActionIcon } from '../../utils/actionIcons';
import { Icon } from '../common/Icon';
import { countPendingChoices, focusFirstPendingChoice, getInlineSelectState, getPlannerIconName, isChoiceCompleted, isChoicePending, PENDING_CHOICE_ATTR } from './levelSections';
import type { PlanChoice } from '../../utils/planChoiceTypes';

export interface BuildChoice {
    id: string;
    type: string;
    label: string;
    value?: string;
    /** Markers of the value row (warning, locked slot): the planner draws them as icons, the value stays plain text */
    valueFlags?: Array<'warning' | 'locked'>;
    currentCount?: number; // Current count for boost/skill (used for badge countdown)
    maxValue?: number; // Maximum value for this choice (e.g., 5 for skills at level 1)
    required: boolean;
    /** Unanswered ChoiceSet child slot at or below the current level: shown as "Choice required" instead of "Not Selected" */
    choiceRequired?: boolean;
    parentId?: string;
    featEntryIndex?: number;
    readOnly?: boolean; // Informational row (class features): no value line or selection
    /** Raw Foundry HTML description shown in a detail modal when present */
    description?: string;
    /** Why a locked row cannot be changed (e.g. a Dedication granted by a class archetype): shown as a hint and on tap on mobile */
    lockedNote?: string;
    /** A saved pick that is not valid any more (spell off the chosen tradition): the row is unanswered and says what stays saved */
    staleNote?: string;
    /** A saved feat to show by name while its slot waits for a replacement. */
    invalidDuplicate?: boolean;
    /** Action symbol of the selected feat (action, reaction, free or passive), shown on its row */
    featAction?: { actionType: 'passive' | 'action' | 'reaction' | 'free'; actionCost: number | null };
    /** Simple pick (closed list, no rules text): the desktop plan shows a dropdown in the row; mobile and the modal use `onClick` */
    inlineChoice?: PlanChoice;
    onClick: () => void;
}

interface LevelSection {
    level: number;
    choices: BuildChoice[];
}

interface LevelSidebarProps {
    sections: LevelSection[];
    currentLevel: number;
    onLevelChange?: (newLevel: number) => void;
    /**
     * With it, simple sub-choices (`inlineChoice`) are made with a dropdown in the row instead of the modal. The host applies
     * `slot.select` to its CURRENT character (not the plan's) and updates it.
     */
    onPickPlanChoice?: (slot: PlanChoice, value: string) => void;
    /**
     * The plan still shows an older character than the sheet (it follows in a low-priority render): rows built from it may
     * offer stale options, so the dropdowns wait for the new plan and show the value just picked meanwhile.
     */
    planStale?: boolean;
}

/** Dropdown of a simple plan sub-choice: picking replaces the feat entry's choice and goes through the slot's recalculation. */
const InlineChoiceSelect: React.FC<{ choice: PlanChoice; value: string; unknownLabel: string; disabled: boolean; completed: boolean; onPick: (value: string) => void }> = ({ choice, value, unknownLabel, disabled, completed, onPick }) => {
    const { t } = useLanguage();
    const known = choice.options.some(o => o.value === value);
    return (
        <select
            className={`choice-inline-select${completed ? '' : ' unanswered'}`}
            value={value}
            disabled={disabled}
            aria-label={choice.prompt || choice.label}
            // The row is not a button for these choices: nothing else may react to the pick
            onClick={event => event.stopPropagation()}
            onChange={event => { if (event.target.value) onPick(event.target.value); }}
        >
            <option value="">{t('choice.select')}</option>
            {value && !known && <option value={value}>{unknownLabel || value}</option>}
            {choice.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
    );
};

/** Icons of the value-row markers (warning, locked slot) */
export const ChoiceValueFlags: React.FC<{ flags?: BuildChoice['valueFlags'] }> = ({ flags }) => (
    <>{flags?.map(flag => <React.Fragment key={flag}><Icon name={flag === 'locked' ? 'lock' : 'warning'} className="choice-flag-icon" />{' '}</React.Fragment>)}</>
);

// Check if choice has a value (is completed)
const isCompleted = isChoiceCompleted;

export const LevelSidebar: React.FC<LevelSidebarProps> = React.memo(({
    sections,
    currentLevel,
    onLevelChange,
    onPickPlanChoice,
    planStale = false,
}) => {
    const { t, language } = useLanguage();
    const [detailChoice, setDetailChoice] = useState<BuildChoice | null>(null);
    // Values picked in a dropdown while the plan still shows the old character: dropped as soon as the plan is current again
    const [optimistic, setOptimistic] = useState<Record<string, string>>({});
    useEffect(() => { if (!planStale) setOptimistic(current => Object.keys(current).length ? {} : current); }, [planStale]);

    const rootRef = useRef<HTMLDivElement>(null);
    // A row just answered in a dropdown while the plan still shows the old character is not pending any more: the badge and the
    // row's pending mark follow the pick at once instead of waiting for the new plan (the optimistic values are dropped then)
    const isPendingNow = useCallback((choice: BuildChoice) => {
        if (!isChoicePending(choice)) return false;
        return !(planStale && choice.inlineChoice && optimistic[choice.inlineChoice.id]);
    }, [planStale, optimistic]);
    const pendingCount = useMemo(() => countPendingChoices(sections, currentLevel, isPendingNow), [sections, currentLevel, isPendingNow]);
    const goToFirstPending = useCallback(() => { focusFirstPendingChoice(rootRef.current); }, []);

    // The plan scrolls to the new level's section only after a click on +/−: a level that changes from the props (another
    // character opened, level field elsewhere) must not move anything. The ref holds the level the click asked for, so a
    // click the host ignores (or clamps) leaves no stale request behind.
    const scrollToLevel = useRef<number | null>(null);
    useEffect(() => {
        const requested = scrollToLevel.current;
        scrollToLevel.current = null; // any level change settles the request, whether it matches or not
        if (requested !== currentLevel) return;
        const reduceMotion = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        // 'nearest': scrolls only what is needed to show the section (the plan's own scroller), never re-centres the page
        rootRef.current?.querySelector<HTMLElement>(`[data-level-section="${currentLevel}"]`)?.scrollIntoView?.({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
    }, [currentLevel]);

    // The level notice («Level 4: 2 choices to make») is raised by the host's single level-change point, not here

    const handleLevelUp = useCallback(() => {
        if (currentLevel < 20 && onLevelChange) {
            scrollToLevel.current = currentLevel + 1;
            onLevelChange(currentLevel + 1);
        }
    }, [currentLevel, onLevelChange]);

    const handleLevelDown = useCallback(() => {
        if (currentLevel > 1 && onLevelChange) {
            scrollToLevel.current = currentLevel - 1;
            onLevelChange(currentLevel - 1);
        }
    }, [currentLevel, onLevelChange]);

    return (
        <div data-testid={planStale ? "plan-pending" : `plan-ready-${currentLevel}`} className="level-sidebar-new" ref={rootRef}>
            {/* Level Selector Header */}
            <div className="level-selector-header-new">
                <div className="level-controls">
                    <button
                        className="level-btn"
                        onClick={handleLevelDown}
                        disabled={currentLevel <= 1}
                    >
                        −
                    </button>
                    <div className="level-badge-new">
                        <span className="level-text">{t('builder.level') || 'Level'}</span>
                        <span className="level-number-new">{currentLevel}</span>
                    </div>
                    <button
                        className="level-btn"
                        data-testid="level-up"
                        onClick={handleLevelUp}
                        disabled={currentLevel >= 20}
                    >
                        +
                    </button>
                </div>
                {pendingCount > 0 && (
                    <button type="button" className="level-pending-badge" title={t('builder.choicesToMakeHint')} onClick={goToFirstPending}>
                        <Icon name="warning" /> {pendingCount === 1 ? t('builder.choicesToMakeOne') : t('builder.choicesToMakeMany').replace('{count}', String(pendingCount))}
                    </button>
                )}
            </div>

            {/* Level Sections */}
            <div className="level-sections-container">
                {sections.map((section) => {
                    const isFutureLevel = section.level > currentLevel;
                    return (
                        <div
                            key={section.level}
                            data-level-section={section.level}
                            className={`level-section-new ${isFutureLevel ? 'future-level' : ''}`}
                        >
                            {/* Level Header */}
                            <div className="level-header-new">
                                {`${t('character.level')} ${section.level}`}
                            </div>

                            {/* Choices */}
                            <div className="level-choices-new">
                                {section.choices.map((choice, choiceIdx) => {
                                    const completed = isCompleted(choice);
                                    const showValue = completed || (choice.invalidDuplicate && !!choice.value);
                                    const iconName = getPlannerIconName(choice.type, choice.id);
                                    const hasDescription = choice.readOnly && !!choice.description;
                                    // Simple sub-choices are picked in the row; without the character/updater the row keeps opening the modal
                                    const inlineChoice = onPickPlanChoice && !choice.readOnly ? choice.inlineChoice : undefined;
                                    const inlineState = inlineChoice ? getInlineSelectState(inlineChoice, optimistic, planStale) : undefined;
                                    // A child row of the old plan must not be edited while the plan catches up (its options may be gone)
                                    const rowClick = choice.parentId && planStale ? undefined : choice.onClick;
                                    // Keyboard: every row that does something on click (detail or choice modal) is reachable with Tab,
                                    // future levels included (rows with an inline select already expose the <select>)
                                    const opensChoice = !choice.readOnly && !inlineChoice && !!rowClick;
                                    const focusable = hasDescription || opensChoice;
                                    const activate = hasDescription ? () => setDetailChoice(choice) : opensChoice ? rowClick : undefined;

                                    // Special handling for skill training and boosts
                                    let useTickIcon = false;
                                    let skillCount = 0;
                                    let maxSkills = 5;
                                    let boostCount = 0;
                                    let totalBoosts = 4; // Default

                                    if (choice.type === 'skill') {
                                        // Use currentCount and maxValue if available
                                        if (choice.currentCount !== undefined && choice.maxValue !== undefined) {
                                            skillCount = choice.currentCount;
                                            maxSkills = choice.maxValue;
                                            if (skillCount >= maxSkills && maxSkills > 0) {
                                                useTickIcon = true;
                                            }
                                        } else {
                                            // Fallback: extract from value (e.g., "3 skills" -> 3)
                                            const match = choice.value?.match(/(\d+)/);
                                            skillCount = match ? parseInt(match[1]) : 0;
                                            maxSkills = choice.maxValue || 5;
                                            if (skillCount >= maxSkills && maxSkills > 0) {
                                                useTickIcon = true;
                                            }
                                        }
                                    } else if (choice.type === 'boost') {
                                        // Use currentCount and maxValue if available
                                        if (choice.currentCount !== undefined && choice.maxValue !== undefined) {
                                            boostCount = choice.currentCount;
                                            totalBoosts = choice.maxValue;
                                            if (boostCount >= totalBoosts) {
                                                useTickIcon = true;
                                            }
                                        } else {
                                            // Fallback: extract from value (e.g., "9 boosts" -> 9)
                                            const match = choice.value?.match(/(\d+)/);
                                            boostCount = match ? parseInt(match[1]) : 0;
                                            totalBoosts = choice.maxValue || 9;
                                            if (boostCount >= totalBoosts) {
                                                useTickIcon = true;
                                            }
                                        }
                                    }

                                    return (
                                        <div
                                            key={`${choice.id}-${choiceIdx}`}
                                            className={`choice-card ${choice.readOnly || completed ? 'completed' : 'incomplete'} ${choice.choiceRequired && !completed ? 'choice-required' : ''}`}
                                            style={{ ...(choice.parentId ? { marginLeft: 16 } : {}), ...(choice.readOnly ? { cursor: hasDescription ? 'pointer' : 'default', pointerEvents: hasDescription ? 'auto' : undefined } : {}) }}
                                            title={choice.lockedNote}
                                            data-testid={`plan-${choice.id}`}
                                            data-choice-id={choice.id}
                                            {...(!isFutureLevel && isPendingNow(choice) ?{ [PENDING_CHOICE_ATTR]: 'true' } : {})}
                                            role={focusable ? 'button' : undefined}
                                            tabIndex={focusable ? 0 : undefined}
                                            aria-haspopup={focusable ? 'dialog' : undefined}
                                            onClick={choice.readOnly ? (hasDescription ? () => setDetailChoice(choice) : undefined) : inlineChoice ? undefined : rowClick}
                                            onKeyDown={activate ? event => {
                                                if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                                                    event.preventDefault();
                                                    activate();
                                                }
                                            } : undefined}
                                        >
                                            {/* Icon with overlay for skills and boosts */}
                                            <div className="choice-icon">
                                                {choice.type === 'skill' && useTickIcon ? (
                                                    <Icon name="brain" size={24} className="icon-img" label={t('builder.selected')} />
                                                ) : choice.type === 'skill' ? (
                                                    <>
                                                        <Icon name="brain" size={24} className="icon-img" />
                                                        <span className="icon-overlay">{maxSkills - skillCount}</span>
                                                    </>
                                                ) : choice.type === 'boost' && useTickIcon ? (
                                                    <Icon name="settings" size={24} className="icon-img" label={t('builder.selected')} />
                                                ) : choice.type === 'boost' ? (
                                                    <>
                                                        <Icon name="settings" size={24} className="icon-img" />
                                                        <span className="icon-overlay">{totalBoosts - boostCount}</span>
                                                    </>
                                                ) : (
                                                    <Icon name={iconName} size={24} className="icon-img" />
                                                )}
                                            </div>

                                            {/* Content */}
                                            <div className="choice-content">
                                                <div className="choice-label">{t(choice.label) || choice.label}{choice.readOnly && choice.featAction && <FeatActionIcon {...choice.featAction} className="after-name" />}</div>
                                                {/* Hide value for boost/skill (badge shows status), show for other types */}
                                                {inlineChoice && inlineState && onPickPlanChoice && (
                                                    <>
                                                        <InlineChoiceSelect
                                                            choice={inlineChoice}
                                                            value={inlineState.value}
                                                            unknownLabel={choice.value ?? ''}
                                                            disabled={inlineState.disabled}
                                                            completed={!!inlineState.value}
                                                            onPick={value => {
                                                                setOptimistic(current => ({ ...current, [inlineChoice.id]: value }));
                                                                onPickPlanChoice(inlineChoice, value);
                                                            }}
                                                        />
                                                        {choice.choiceRequired && !inlineState.value && (
                                                            <div className="choice-value required-value choice-inline-required"><Icon name="warning" /> {t('builder.choiceRequired')}</div>
                                                        )}
                                                    </>
                                                )}
                                                {(choice.type !== 'boost' && choice.type !== 'skill' && !choice.readOnly && !inlineChoice) && (
                                                    <div className={`choice-value ${showValue ? 'has-value' : choice.choiceRequired ? 'required-value' : 'no-value'}`}>
                                                        {showValue ? <><ChoiceValueFlags flags={choice.valueFlags} />{choice.value}</> : choice.choiceRequired ? <><Icon name="warning" /> {t('builder.choiceRequired')}</> : choice.type === 'tactics' && choice.maxValue ? `${choice.currentCount ?? 0}/${choice.maxValue}` :t('builder.notSelected') || 'Not Selected'}
                                                        {showValue && choice.featAction && <FeatActionIcon {...choice.featAction} className="after-name" />}
                                                    </div>
                                                )}
                                                {choice.staleNote && <div className="choice-locked-note" style={{ fontSize: 11, opacity: 0.7 }}>{choice.staleNote}</div>}
                                                {choice.lockedNote && <div className="choice-locked-note" style={{ fontSize: 11, opacity: 0.7 }}>{choice.lockedNote}</div>}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>
            <DetailModal
                isOpen={detailChoice !== null}
                onClose={() => setDetailChoice(null)}
                title={detailChoice ? t(detailChoice.label) || detailChoice.label : ''}
            >
                {detailChoice?.featAction && <div className="action-cost-display"><span className="cost-icon"><FeatActionIcon {...detailChoice.featAction} /></span></div>}
                <p className="action-full-description" style={{ whiteSpace: 'pre-wrap' }}>
                    <DegreeOfSuccessText text={detailChoice?.description ? cleanDescriptionForDisplay(detailChoice.description, language) : ''} />
                </p>
            </DetailModal>
        </div>
    );
});

LevelSidebar.displayName = 'LevelSidebar';

export default LevelSidebar;
