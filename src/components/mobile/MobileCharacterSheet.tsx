import { RichDescription } from '../common/RichDescription';
import { Fragment, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type ComponentProps, type TouchEvent } from 'react';
import { FreeDiceRoller } from '../common/FreeDiceRoller';
import { getSwipeTarget } from '../../utils/sheetSwipe';
import { LANGUAGE_NAMES_IT } from '../../utils/characterChoices';
import { getBuffDisplayName } from '../../utils/buffDisplayName';
import { formatBuffDetail } from '../../utils/customBuff';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import type { Character, Proficiency } from '../../types';
import type { LevelSidebar } from '../desktop/LevelSidebar';
import type { SkillDisplay } from '../../types/skill';
import { getSkillNameEn } from '../../data/translations';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { OTHER_SPEED_TYPES, formatTypedSpeed } from '../../utils/speedLabel';
import { localizeSourceName } from '../../utils/sourceNameLabel';
import { getSpecializationById } from '../../data/classSpecializations';
import { classes } from '../../data';
import { getFeatById } from '../../data/pf2e-loader';
import { initialSheetTab, rememberTab } from '../../utils/mobileSheetTab';
import { showSpellsTab } from '../../utils/spellsTabVisibility';
import { hasCompanionSource } from '../../utils/sheetTabs';
import { hasBattleFormTab } from '../../utils/battleFormTab';
import { getFeatModifiers } from '../../utils/activeFeatBonuses';
import { getOptionalRollModifiers } from '../../utils/situationalEffects';
import { getSaveDegreeAdjustments, describeSaveAdjustment } from '../../utils/saveDegreeUpgrades';
import { buildSaveRollDegree } from '../../utils/saveRollDegree';
import { OptionalModifierTicks } from '../common/OptionalModifierTicks';
import { FeatActionIcon } from '../../utils/actionIcons';
import { Icon } from '../common/Icon';
import { countPendingChoices, focusFirstPendingChoice, getPlannerIconName, isChoicePending, PENDING_CHOICE_ATTR } from '../desktop/levelSections';
import { DetailModal } from '../desktop/DetailModal';
import { ChunkBoundary } from '../common/ChunkBoundary';
import { SheetDetailContext, type SheetDetail } from '../common/SheetDetailContext';
import { HPManageModal } from '../desktop/HPManageModal';
import { MobileDraftNumberField } from './MobileDraftNumberField';
import { getOracleMagicalHealingPenalty } from '../../utils/oracleCurseEffects';
import { MobileInitiativePanel } from './MobileInitiativePanel';
import { useSessionConnection } from './useSessionConnection';
import { calculateSavingThrow, getAbilityModifier, calculateProficiencyBonusWithVariant, ProficiencyRank } from '../../utils/pf2e-math';
import { buildCheckRollDegree, staticCheckDegreeRules } from '../../utils/checkRollDegree';
import { applyArmedModifiers, getArmedModifiers, subscribeArmedModifiers, sumArmedModifiers } from '../../utils/optionalRollStore';
import type { RollLabelPart } from '../../utils/rollLabel';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { InitiativeRollControls } from '../common/InitiativeRollControls';
import { moveInventoryItem } from '../../utils/equipmentOrder';
import { itemKey } from '../../utils/equipmentInstance';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import { updateCustomBuff, restoreSheetSpellSlots } from '../../utils/mobileSheetUpdates';
import { showActionNotice } from '../../utils/actionNotice';
import { listMobileBuffCards } from '../../utils/mobileBuffCards';
import { getMaxHpBeforeDrained, getSkillConditionExisting, restoreHitPoints } from '../../utils/conditionModifiers';
import { getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { getAncestrySizeOptions, getCharacterSize } from '../../utils/recalcMovementSenses';
import '../../styles/mobile-character-sheet.css';

const tabs = ['build', 'defense', 'offense', 'gear', 'skills', 'spells', 'pets', 'form', 'feats', 'actions', 'initiative', 'about'] as const;
type MobileTab = typeof tabs[number];
/**
 * A touch inside a window, not on the sheet: outside the swipe area (a window on the page body, whose touches React still hands to it), in
 * an overlay, or in anything `position: fixed` within it (several panels set that inline on their windows, with no class).
 */
function isInWindow(target: Element, sheet: Element): boolean {
    if (!sheet.contains(target)) return true;
    for (let node: Element | null = target; node && node !== sheet; node = node.parentElement) {
        if (node.matches('.modal-overlay, .hp-modal-overlay') || window.getComputedStyle(node).position === 'fixed') return true;
    }
    return false;
}
const ranks: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

type Sections = ComponentProps<typeof LevelSidebar>['sections'];

interface MobileCharacterSheetProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** The sheet's single level-change point (updates the character and raises the level notice); without it the field updates the character directly */
    onLevelChange?: (level: number) => void;
    onOpenSelection: (type: string, targetLevel?: number, slotIndex?: number) => void;
    onMenuClick: () => void;
    onClassClick: () => void;
    onRest: () => void;
    onAddCondition: () => void;
    onAddBuff: () => void;
    onSkillClick: (skill: SkillDisplay) => void;
    sections: Sections;
    skills: SkillDisplay[];
    ac: number;
    perception: number;
    panels: Partial<Record<MobileTab, ReactNode>>;
    /** A modal outside the sheet (e.g. the Druid's «Open the Form tab») asks for a tab; a new `nonce` repeats the request */
    requestedTab?: { tab: MobileTab; nonce: number };
}

/** Touch layout only. Selections, panels and persistence belong to the shared sheet controller. */
export function MobileCharacterSheet({ character, onCharacterUpdate, onLevelChange, onOpenSelection, onMenuClick,
    onClassClick, onRest, onAddCondition, onAddBuff, onSkillClick, sections, skills, ac, perception, panels, requestedTab }: MobileCharacterSheetProps) {
    const { t, language, toggleLanguage } = useLanguage();
    const getName = useLocalizedName();
    const getRawDescription = useLocalizedRawDescription();
    const { rollDice } = useDiceRoller();
    // S09: reopens on the last tab used for this character (the sheet is keyed by character id); new / classless characters start on Build.
    const [selectedTab, setActiveTab] = useState<MobileTab>(() => initialSheetTab(character, tabs, 'build'));
    // Sul telefono i riti stanno in Incantesimi → Rituali (non c'è la linguetta «Rituali» del desktop): la scheda serve anche a chi sa farli senza incantare (FL-2)
    // Stesso criterio del desktop (DIF-1): anche bastoni, bacchette e pergamene di chi non incanta
    const hasSpells = showSpellsTab(character, 'mobile');
    const hasPets = hasCompanionSource(character, featId => getFeatById(featId)?.name);
    const { active: session, status: sessionStatus } = useSessionConnection();
    const hasForm = hasBattleFormTab(character); // same rule as the desktop Form tab
    const visibleTabs = tabs.filter(tab => (tab !== 'spells' || hasSpells) && (tab !== 'pets' || hasPets) && (tab !== 'form' || hasForm));
    // A tab that disappears (e.g. the last spell was removed) falls back to Build.
    const activeTab: MobileTab = visibleTabs.includes(selectedTab) ? selectedTab : 'build';
    const [hpDialog, setHpDialog] = useState<'closed' | 'open'>('closed');
    // Level field: what the player types stays a local draft and is applied on blur / Enter. Applying on every key would drop a
    // level-5 character to 1 halfway through typing «12» (and announce it twice); − / + apply at once.
    const [levelDraft, setLevelDraft] = useState<string | null>(null);
    const stepping = useRef(false);
    const levelInput = useRef<HTMLInputElement>(null);
    const pressedStep = useRef<HTMLButtonElement | null>(null); // the ± button that raised `stepping`
    const outsideRelease = useRef<(() => void) | null>(null); // one-shot document mouseup armed when ± is dragged off (see the level field)
    const commitLatest = useRef<() => void>(() => undefined);
    const disarmOutsideRelease = useCallback(() => { if (outsideRelease.current) { document.removeEventListener('mouseup', outsideRelease.current); outsideRelease.current = null; } }, []);
    // `stepping` must never stay true without a ± button really held down: a press that opens no click (macOS Ctrl+click → context menu)
    // or a window that loses focus mid-press would otherwise make the field's blur / Enter skip the draft for good.
    // If the pointer had already been dragged off the pressed ± (release-outside armed) the draft is still owed: apply it now, once, instead of
    // dropping it (the field has already lost focus, nothing else would). `step` uses the silent variant: it applies the level itself.
    const clearStepping = useCallback(() => { stepping.current = false; pressedStep.current = null; disarmOutsideRelease(); }, [disarmOutsideRelease]);
    const resetStepping = useCallback(() => {
        const owed = outsideRelease.current !== null;
        clearStepping();
        if (owed) commitLatest.current();
    }, [clearStepping]);
    useEffect(() => {
        window.addEventListener('blur', resetStepping);
        return () => { window.removeEventListener('blur', resetStepping); disarmOutsideRelease(); };
    }, [resetStepping, disarmOutsideRelease]);
    const armedModifiers = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers); // re-render when an AC tick changes
    // `edit` (S10): a chosen feat opens read-only; «Edit» closes the detail and opens the picker, where «Remove» lives.
    const [detail, setDetail] = useState<SheetDetail | null>(null);
    const closeDetail = () => { detail?.onClose?.(); setDetail(null); };
    const content = useRef<HTMLDivElement>(null);
    const tabRefs = useRef<Partial<Record<MobileTab, HTMLButtonElement | null>>>({});
    const id = useId();
    const selectedClass = classes.find(cls => cls.id === character.classId);
    const secondaryClass = character.variantRules?.dualClass ? classes.find(cls => cls.id === character.secondaryClassId) : undefined;
    const specializationIds = Array.isArray(character.classSpecializationId) ? character.classSpecializationId : character.classSpecializationId ? [character.classSpecializationId] : [];
    const specializations = specializationIds.map(getSpecializationById).filter((entry): entry is NonNullable<typeof entry> => !!entry);
    const classTitle = [selectedClass, secondaryClass].filter((entry): entry is NonNullable<typeof entry> => !!entry).map(getName).join(' / ') || t('character.noClass');
    const title = `${character.name || t('character.unnamed')} – ${classTitle}${specializations.length ? ` (${specializations.map(getName).join(', ')})` : ''}`;
    const characterSize = getCharacterSize(character);
    const sizeLabel = t(`pets.size.${characterSize.toLowerCase()}`);
    const ancestrySizeOptions = getAncestrySizeOptions(character.ancestryId);
    // Same recomposed and numbered names as the rest of the inventory (runes, material, «· 2»)
    const itemLabels = new Map(getInventoryEntryOptions(character.equipment, language === 'it' ? 'it' : 'en').map(o => [o.value, o.label]));
    const itemLabel = (item: Character['equipment'][number]) => itemLabels.get(itemKey(item)) ?? item.name;
    const signed = (value: number) => new Intl.NumberFormat(language, { signDisplay: 'always' }).format(value);
    const proficiency = (rank: Proficiency) => calculateProficiencyBonusWithVariant(character.level, (ranks.indexOf(rank) * 2) as ProficiencyRank, character.variantRules?.proficiencyWithoutLevel);
    const slideDirection = useRef<'next' | 'prev' | ''>('');
    // The tab `slideDirection` was set for. A panel that appears without a chooseTab (the active tab vanished and fell back to Build, or came
    // back) must not replay the last direction: it belongs to another tab.
    const slideTarget = useRef<MobileTab | undefined>(undefined);
    if (slideTarget.current !== activeTab) slideDirection.current = '';
    // 'rest' = no neighbour panel mounted; otherwise the tab shown beside the active one while dragging/committing a swipe.
    const [peek, setPeek] = useState<MobileTab | 'rest'>('rest');
    const peekTab = peek !== 'rest' && peek !== activeTab && visibleTabs.includes(peek) ? peek : undefined;
    const viewport = useRef<HTMLDivElement>(null);
    const track = useRef<HTMLDivElement>(null);
    const timer = useRef<number | undefined>(undefined);
    const pendingCommit = useRef<(() => void) | null>(null);
    useEffect(() => () => window.clearTimeout(timer.current), []);
    const chooseTab = (tab: MobileTab, focus = false, animate = true) => {
        // The slide belongs to a real tab change only. Choosing the tab that is already active (tap, Home/End/arrows landing on it, a modal
        // asking for it) must leave the direction alone: the ref is read at render, so rewriting it would replay the 220 ms slide on the next
        // unrelated re-render (typing in the Level field, pressing +).
        if (tab !== activeTab) {
            slideDirection.current = animate ? (visibleTabs.indexOf(tab) > visibleTabs.indexOf(activeTab) ? 'next' : 'prev') : '';
            slideTarget.current = tab;
        }
        setActiveTab(tab);
        rememberTab(character.id, tab);
        if (content.current) content.current.scrollTop = 0;
        tabRefs.current[tab]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        if (focus) tabRefs.current[tab]?.focus();
    };
    const requestNonce = useRef(requestedTab?.nonce);
    useEffect(() => {
        if (!requestedTab || requestedTab.nonce === requestNonce.current) return;
        requestNonce.current = requestedTab.nonce;
        if (visibleTabs.includes(requestedTab.tab)) chooseTab(requestedTab.tab);
    });
    // Tab bar scroll hint: nine or ten tabs, three and a half fit at 375px. A «‹» / «›» button shows on each side that has more tabs.
    const tabBar = useRef<HTMLElement>(null);
    const [tabOverflow, setTabOverflow] = useState({ left: false, right: false });
    const updateTabOverflow = useCallback(() => {
        const bar = tabBar.current;
        if (!bar) return;
        const left = bar.scrollLeft > 1;
        const right = bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 1;
        setTabOverflow(previous => previous.left === left && previous.right === right ? previous : { left, right });
    }, []);
    useEffect(updateTabOverflow); // the visible tabs and their labels (language) change with a render
    useEffect(() => {
        window.addEventListener('resize', updateTabOverflow);
        return () => window.removeEventListener('resize', updateTabOverflow);
    }, [updateTabOverflow]);
    // The tab the sheet reopens on (S09) may be off screen: bring it into view once
    useEffect(() => { tabRefs.current[activeTab]?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
    const scrollTabBar = (direction: 1 | -1) => {
        const bar = tabBar.current;
        if (!bar) return;
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        bar.scrollBy?.({ left: direction * bar.clientWidth * 0.7, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    // Horizontal swipe moves to the neighbouring tab; it is clamped at both ends (no wrap-around).
    // While the finger is down the track follows it with the neighbour panel beside the active one (resisted at the ends, no neighbour);
    // on release it either slides the track to the neighbour and then switches tab, or springs back.
    const swipeStart = useRef<{ x: number; y: number; horizontal?: boolean } | null>(null);
    const buffOrder = useRef<string[]>([]);
    const onSwipeStart = (event: TouchEvent<HTMLDivElement>) => {
        window.clearTimeout(timer.current);
        pendingCommit.current?.();
        const touch = event.touches[0];
        const inField = event.target instanceof Element && !!event.target.closest('input, select, textarea');
        const inWindow = event.target instanceof Element && isInWindow(event.target, event.currentTarget);
        swipeStart.current = touch && !inField && !inWindow ? { x: touch.clientX, y: touch.clientY } : null;
        if (track.current) track.current.style.transition = 'none';
    };
    const onSwipeMove = (event: TouchEvent<HTMLDivElement>) => {
        const start = swipeStart.current;
        const touch = event.touches[0];
        if (!start || !touch || !track.current) return;
        const dx = touch.clientX - start.x;
        const dy = touch.clientY - start.y;
        if (start.horizontal === undefined && Math.max(Math.abs(dx), Math.abs(dy)) > 10) start.horizontal = Math.abs(dx) > Math.abs(dy);
        if (!start.horizontal) return;
        const neighbour = visibleTabs[visibleTabs.indexOf(activeTab) + (dx < 0 ? 1 : -1)];
        track.current.style.transform = `translateX(${neighbour ? dx : dx * 0.25}px)`;
        setPeek(neighbour ?? 'rest');
    };
    const resetSwipe = () => {
        const element = track.current;
        if (!element) return;
        element.style.transition = 'transform 180ms ease-out';
        element.style.transform = '';
        // Keep the neighbour mounted until the spring-back has finished.
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setPeek('rest'), 200);
    };
    const commitSwipe = (neighbour: MobileTab) => {
        const element = track.current;
        // Same-element hand-over: the neighbour panel becomes the active one (stable key), then the track snaps back to 0 in the same frame.
        flushSync(() => { chooseTab(neighbour, false, false); setPeek('rest'); });
        if (element) { element.style.transition = 'none'; element.style.transform = ''; }
        if (content.current) content.current.scrollTop = 0;
    };
    const onSwipeEnd = (event: TouchEvent<HTMLDivElement>) => {
        const start = swipeStart.current;
        const touch = event.changedTouches[0];
        swipeStart.current = null;
        if (!start || !touch) return resetSwipe();
        const neighbour = getSwipeTarget(visibleTabs, activeTab, touch.clientX - start.x, touch.clientY - start.y);
        const element = track.current;
        const width = viewport.current?.offsetWidth;
        if (!neighbour || !element || !width) return resetSwipe();
        flushSync(() => setPeek(neighbour));
        if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return commitSwipe(neighbour);
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            window.clearTimeout(timer.current);
            element.removeEventListener('transitionend', onTransitionEnd);
            pendingCommit.current = null;
            commitSwipe(neighbour);
        };
        const onTransitionEnd = (transition: TransitionEvent) => { if (transition.target === element && transition.propertyName === 'transform') finish(); };
        element.addEventListener('transitionend', onTransitionEnd);
        pendingCommit.current = finish;
        timer.current = window.setTimeout(finish, 320);
        element.style.transition = 'transform 200ms ease-out';
        element.style.transform = `translateX(${visibleTabs.indexOf(neighbour) > visibleTabs.indexOf(activeTab) ? -width : width}px)`;
    };
    const onSwipeCancel = () => {
        swipeStart.current = null;
        resetSwipe();
    };
    const dots = (rank: Proficiency) => <span className={`mobile-proficiency mobile-proficiency-${rank}`} aria-label={t(`proficiency.${rank}`)}>
        {ranks.slice(1).map((entry, index) => <span key={entry} aria-hidden="true" className={ranks.indexOf(rank) > index ? 'filled' : ''}>{t(`prof.short.${entry}`)}</span>)}
    </span>;
    const roll = (selector: string, value: number, label: string, parts: RollLabelPart[], skillAbility?: SkillDisplay['ability']) => {
        // The condition penalty is already in a skill's value: an armed tick of the same type stacks with it by type
        const armed = applyArmedModifiers(selector, value, [...(character.buffs || []), ...getSkillConditionExisting(character, skillAbility)]);
        // A saving throw shows its outcome against a typed DC in the dice window (class upgrades + armed degree ticks)
        const saveRoll = selector === 'fortitude' || selector === 'reflex' || selector === 'will' ? buildSaveRollDegree(character, selector, armed.used) : undefined;
        // A skill or Perception check shows its outcome against a typed DC too (armed degree ticks: Sure Feet...)
        const degreeRoll = !saveRoll && (selector === 'perception' || selector.startsWith('skill-')) ? buildCheckRollDegree(armed.used, 'dc', staticCheckDegreeRules(character, selector)) : undefined;
        rollDice(`1d20${signed(armed.modifier)}`, `${label}${armed.labelSuffix}`, { labelParts: [...parts, { s: armed.labelSuffix }], ...(saveRoll ? { saveRoll } : {}), ...(degreeRoll ? { degreeRoll } : {}) });
    };
    const initiativeControls = <InitiativeRollControls character={character} perception={perception} skills={skills} onCharacterUpdate={onCharacterUpdate} />;
    const updateHP = (field: 'current' | 'temporary' | 'maxOverride', value: number) => {
        if (!Number.isFinite(value)) return;
        const next = Math.max(field === 'maxOverride' ? 1 : 0, Math.trunc(value));
        onCharacterUpdate({ ...character, hitPoints: { ...character.hitPoints, [field]: field === 'current' ? Math.min(character.hitPoints.max, next) : next } });
    };
    const numberControl = (label: string, value: number, onChange: (value: number) => void, min = 0, max?: number) => <div className="mobile-number-field">
        <span>{label}</span><span className="mobile-number-controls">
            <button type="button" aria-label={`${t('mobileSheet.decrease')}: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
            <input aria-label={label} type="number" inputMode="numeric" min={min} max={max} value={value} onChange={event => onChange(event.currentTarget.valueAsNumber)} />
            <button type="button" aria-label={`${t('mobileSheet.increase')}: ${label}`} disabled={max !== undefined && value >= max} onClick={() => onChange(value + 1)}>+</button>
        </span>
    </div>;
    const flagIcons = (flags?: Array<'warning' | 'locked'>) => flags?.map(flag => <Fragment key={flag}><Icon name={flag === 'locked' ? 'lock' : 'warning'} className="mobile-flag-icon" />{' '}</Fragment>);
    const pendingChoices = countPendingChoices(sections, character.level);
    // The plan row appends «(wrong ancestry)» and/or «(dedication missing)» to the feat name (levelSections): show every one, not only the last parenthesis
    const rowWarningNotes = (value: string) => {
        const notes = [t('builder.invalidAncestryFeat'), t('feats.unmetDedicationShort')].filter(note => value.includes(`(${note})`));
        return notes.length > 0 ? notes.join(' · ') : undefined;
    };
    // `level`: the section's level, so a row above the character's level is never marked as waiting for the player
    const renderChoices = (choices: typeof sections[number]['choices'], level?: number) => choices.map((choice, index) => {
        const label = t(choice.label);
        const body = <><Icon name={getPlannerIconName(choice.type, choice.id)} size={24} className="mobile-choice-icon" /><span><small>{label}{choice.readOnly && choice.featAction && <FeatActionIcon {...choice.featAction} className="after-name" />}</small>{!choice.readOnly && <strong>{choice.value ? <>{flagIcons(choice.valueFlags)}{choice.value}</> : (choice.maxValue !== undefined ? `${choice.currentCount ?? 0} / ${choice.maxValue}` : (choice.choiceRequired ? <><Icon name="warning" className="mobile-flag-icon" /> {t('builder.choiceRequired')}</> : t('builder.notSelected')))}{choice.featAction && <FeatActionIcon {...choice.featAction} className="after-name" />}</strong>}{choice.staleNote && <small>{choice.staleNote}</small>}</span></>;
        if (choice.readOnly && !choice.description) return <div className="mobile-build-choice" key={`${choice.id}-${index}`}>{body}</div>;
        if (choice.readOnly) return <button type="button" className="mobile-build-choice" key={`${choice.id}-${index}`} aria-haspopup="dialog" onClick={() => setDetail({ title: label, html: choice.description || '', action: choice.featAction })}>{body}</button>;
        if (choice.lockedNote) return <button type="button" className="mobile-build-choice" title={choice.lockedNote} aria-haspopup="dialog" key={`${choice.id}-${index}`} onClick={() => setDetail({ title: label, html: `<p>${choice.lockedNote}</p>`, action: choice.featAction })}>{body}</button>;
        const pending = level !== undefined && level <= character.level && isChoicePending(choice);
        const pendingAttr = pending ? { [PENDING_CHOICE_ATTR]: 'true' } : {};
        // S10: a chosen feat (a main slot, not a sub-choice or a granted free feat) opens read-only; the picker, with «Remove», is behind «Edit».
        const pickedFeat = !choice.parentId && choice.value && choice.featEntryIndex !== undefined && choice.featEntryIndex >= 0 && /^[a-zA-Z]+Feat(\d+-\d+)?$/.test(choice.id)
            ? getFeatById(character.feats?.[choice.featEntryIndex]?.featId) : undefined;
        if (pickedFeat) return <button type="button" className="mobile-build-choice" {...pendingAttr} key={`${choice.id}-${index}`} aria-haspopup="dialog"
            onClick={() => setDetail({ title: getName(pickedFeat), html: getRawDescription(pickedFeat), action: choice.featAction, edit: choice.onClick, note: choice.valueFlags?.includes('warning') ? rowWarningNotes(choice.value ?? '') : undefined })}>{body}</button>;
        return <button type="button" className={`mobile-build-choice${choice.choiceRequired && !choice.value ? ' choice-required' : ''}`} {...pendingAttr} style={choice.parentId ? { marginLeft: 16, width: 'calc(100% - 16px)' } : undefined} key={`${choice.id}-${index}`} onClick={choice.onClick}>{body}</button>;
    });
    const dist = (feet: number) => formatDistance(feet, language);
    const tr = (key: string, fallback: string) => { const value = t(key); return value === key ? fallback : value; };
    const otherSpeeds = OTHER_SPEED_TYPES.filter(kind => character.speed[kind]).map(kind => formatTypedSpeed(kind, character.speed[kind] as number, t, language));
    const situationalSpeeds = (character.conditionalSpeeds || []).map(entry => `${formatTypedSpeed(entry.type, entry.value, t, language)} (${localizeSourceName(entry.source, language)})`);
    const senseText = (detail: { type: string; acuity?: string; range?: number }) => {
        const extra = [detail.acuity ? tr(`senses.acuity.${detail.acuity}`, detail.acuity) : '', detail.range ? dist(detail.range) : ''].filter(Boolean).join(' ');
        return `${tr(`senses.${detail.type}`, detail.type)}${extra ? ` (${extra})` : ''}`;
    };
    const senseDetails = character.senseDetails;
    const senseLines = senseDetails ? senseDetails.filter(detail => !detail.conditional).map(senseText) : (character.senses || []).map(sense => tr(`senses.${sense}`, sense));
    const situationalSenses = (senseDetails || []).filter(detail => detail.conditional).map(detail => `${senseText(detail)} (${localizeSourceName(detail.source, language)})`);
    const saveAdjustments = useMemo(() => getSaveDegreeAdjustments(character), [character]);
    const saveFeatureNotes = (['fortitude', 'reflex', 'will'] as const).flatMap(save => describeSaveAdjustment(saveAdjustments[save], t, language).map(note => ({ save, note })));
    const acOptionalModifiers = useMemo(() => getOptionalRollModifiers(character, 'ac'), [character]);
    // Same list as the desktop active effects: a conditional bonus is an optional roll modifier (ticked above), not a removable buff card.
    const customBuffs = listMobileBuffCards(character.buffs, character.pausedBuffs || [], armedModifiers.map(a => a.id));
    // Active and paused buffs live in separate arrays; keep each card where it first appeared so a toggle never reshuffles the list.
    customBuffs.forEach(({ buff }) => { if (!buffOrder.current.includes(buff.id)) buffOrder.current.push(buff.id); });
    const buffs = [...customBuffs].sort((a, b) => buffOrder.current.indexOf(a.buff.id) - buffOrder.current.indexOf(b.buff.id));
    // Red fill of the HP bar: current HP as a share of max, clamped to the bar.
    const hpPercent = character.hitPoints.max > 0 ? Math.min(100, Math.max(0, (character.hitPoints.current / character.hitPoints.max) * 100)) : 0;
    const emptyFeatSlots = sections.filter(section => section.level <= character.level)
        .flatMap(section => section.choices)
        .filter(choice => !choice.value && !choice.readOnly && !choice.parentId);
    const renderTab = (tab: MobileTab) => <>
        {tab === 'build' && <>
            {pendingChoices > 0 && <button type="button" className="mobile-wide-button mobile-pending-choices" title={t('builder.choicesToMakeHint')} onClick={() => { focusFirstPendingChoice(content.current); }}>
                <Icon name="warning" className="mobile-flag-icon" /> {pendingChoices === 1 ? t('builder.choicesToMakeOne') : t('builder.choicesToMakeMany').replace('{count}', String(pendingChoices))}
            </button>}
            <label className="mobile-build-choice"><Icon name="settings" size={24} className="mobile-choice-icon" /><span><small>{t('character.name')}</small><input value={character.name} onChange={event => onCharacterUpdate({ ...character, name: event.currentTarget.value })} /></span></label>
            {(() => {
                const label = t('character.level');
                const applyLevel = (level: number) => {
                    if (!Number.isFinite(level)) return;
                    const clamped = Math.max(1, Math.min(20, Math.trunc(level)));
                    if (onLevelChange) onLevelChange(clamped); else onCharacterUpdate({ ...character, level: clamped });
                };
                // ± starts from what is typed (a valid draft), in ONE update: the blur that the tap causes must not apply the draft first
                // (that would update twice and announce twice). `stepping` is raised on press and skips that blur.
                const typed = levelDraft !== null && levelDraft.trim() !== '' ? Number(levelDraft) : NaN;
                const startLevel = Number.isFinite(typed) ? Math.max(1, Math.min(20, Math.trunc(typed))) : character.level; // what ± steps from
                const step = (delta: number) => {
                    clearStepping();
                    setLevelDraft(null);
                    applyLevel(startLevel + delta);
                };
                // Only a primary press steps: a right/middle press opens no click, so raising `stepping` would skip the field's blur for
                // nothing. Ctrl/Meta + left is NOT excluded: on Windows/Linux (and Cmd+click on macOS) it is a normal click; where it opens
                // the context menu instead (macOS Ctrl+click) `onContextMenu` → resetStepping lowers the flag.
                const pressStep = (event: React.MouseEvent<HTMLButtonElement>) => {
                    if (event.button !== 0) return;
                    stepping.current = true;
                    pressedStep.current = event.currentTarget;
                };
                // Real browser order: mousedown → blur (the draft is skipped, see above) → mouseleave if the pointer is dragged off → release.
                // Released OUTSIDE the button no click follows and nothing else would apply the draft, so it is applied at that release
                // (one-shot mouseup on the document). If the pointer comes back and is released on the button, the click that follows steps from
                // the draft in one update, so leaving must not apply anything by itself. A field that still has focus applies it on its own blur.
                // Re-entering a DIFFERENT button (press +, drag onto −) is still «released outside the pressed button»: only the pressed one disarms.
                const reenterStep = (event: React.MouseEvent<HTMLButtonElement>) => { if (event.currentTarget === pressedStep.current) disarmOutsideRelease(); };
                const leaveStep = () => {
                    if (!stepping.current || outsideRelease.current) return;
                    if (levelInput.current === document.activeElement) { stepping.current = false; return; }
                    const release = () => { outsideRelease.current = null; pressedStep.current = null; document.removeEventListener('mouseup', release); stepping.current = false; commitLatest.current(); };
                    outsideRelease.current = release;
                    document.addEventListener('mouseup', release);
                };
                function commitDraft() {
                    if (levelDraft === null || stepping.current) return;
                    setLevelDraft(null);
                    if (levelDraft.trim() !== '') applyLevel(Number(levelDraft));
                }
                commitLatest.current = commitDraft;
                return <div className="mobile-number-field">
                    <span>{label}</span><span className="mobile-number-controls">
                        <button type="button" aria-label={`${t('mobileSheet.decrease')}: ${label}`} disabled={startLevel <= 1} onMouseDown={pressStep} onMouseLeave={leaveStep} onMouseEnter={reenterStep} onContextMenu={resetStepping} onClick={() => step(-1)}>−</button>
                        <input ref={levelInput} aria-label={label} type="number" inputMode="numeric" min={1} max={20} value={levelDraft ?? character.level}
                            onChange={event => setLevelDraft(event.currentTarget.value)} onBlur={commitDraft}
                            onKeyDown={event => { if (event.key === 'Enter') commitDraft(); }} />
                        <button type="button" aria-label={`${t('mobileSheet.increase')}: ${label}`} disabled={startLevel >= 20} onMouseDown={pressStep} onMouseLeave={leaveStep} onMouseEnter={reenterStep} onContextMenu={resetStepping} onClick={() => step(1)}>+</button>
                    </span>
                </div>;
            })()}
            <button type="button" className="mobile-wide-button mobile-primary-button" onClick={onClassClick}>{t('mobileSheet.classFeatures')}</button>
            <button type="button" className="mobile-abilities" onClick={() => onOpenSelection('boost', 1)} aria-label={t('builder.abilities')}>
                {(['str', 'dex', 'con', 'int', 'wis', 'cha'] as const).map(ability => <span key={ability}><small>{t(`ability.${ability}`)}</small><strong>{signed(getAbilityModifier(character.abilityScores[ability]))}</strong></span>)}
            </button>
            {/* Keep the shared plan order: each parent is followed by its child slots. */}
            {sections.map(section => <section className={`mobile-level-section ${section.level > character.level ? 'future-level' : ''}`} key={section.level}>
                <h2>{`${t('character.level')} ${section.level}`}</h2>
                {renderChoices(section.choices, section.level)}
            </section>)}
        </>}
        {tab === 'defense' && <>
            <div className="mobile-vitals"><div className="mobile-ac"><small>{t('stats.acShort')}</small><strong>{ac + (acOptionalModifiers.length > 0 ? sumArmedModifiers('ac', character.buffs) : 0)}</strong></div>
                <button type="button" className="mobile-hp-bar" aria-haspopup="dialog" onClick={() => setHpDialog('open')}>
                    <span className="mobile-hp-fill" aria-hidden="true" style={{ width: `${hpPercent}%` }} />
                    <span className="mobile-hp-label">{t('stats.hpShort')} {character.hitPoints.current}/{character.hitPoints.max}{(character.hitPoints.temporary || 0) > 0 && <span className="mobile-hp-temp"> (+{character.hitPoints.temporary})</span>}</span>
                </button></div>
            {character.generalStats?.negativeHealing && <small className="mobile-void-healing" title={t('hp.negativeHealingTip')}>{t('hp.negativeHealing')}</small>}
            {acOptionalModifiers.length > 0 && <OptionalModifierTicks mods={acOptionalModifiers} compact />}
            {(['fortitude', 'reflex', 'will'] as const).map(save => <div className="mobile-stat-row" key={save}>
                <button type="button" onClick={() => roll(save, calculateSavingThrow(character, save), `${t('dice.saveRoll')}: ${t(`saves.${save}`)}`, [{ k: 'dice.saveRoll' }, { s: ': ' }, { k: `saves.${save}` }])}><Icon name="dice-d20" size={20} /> {t(`saves.${save}`)} <strong>{signed(calculateSavingThrow(character, save))}</strong></button>
                {dots(character.saves[save])}
                <small className="mobile-stat-breakdown">{t(`ability.${save === 'fortitude' ? 'con' : save === 'reflex' ? 'dex' : 'wis'}`)} {signed(getAbilityModifier(character.abilityScores[save === 'fortitude' ? 'con' : save === 'reflex' ? 'dex' : 'wis']))} · {t('mobileSheet.prof')} {signed(proficiency(character.saves[save]))} · {t('mobileSheet.other')} {signed(calculateSavingThrow(character, save) - proficiency(character.saves[save]) - getAbilityModifier(character.abilityScores[save === 'fortitude' ? 'con' : save === 'reflex' ? 'dex' : 'wis']))}</small>
                {getFeatModifiers(character, save).length > 0 && <span className="mobile-save-mods">{getFeatModifiers(character, save).map((mod, index) => <small key={index} title={localizeSourceName(mod.source, language)}>{mod.value > 0 ? '+' : ''}{mod.value} {localizeSourceName(mod.source, language)}</small>)}</span>}
            </div>)}
            {saveFeatureNotes.length > 0 && <details className="mobile-save-features">
                <summary>{t('mobileSheet.saveFeatures')} ({saveFeatureNotes.length})</summary>
                {saveFeatureNotes.map(({ save, note }, index) => <small className="mobile-save-note" key={index}><strong>{t(`saves.${save}`)}</strong> <Icon name="arrow-up" /> {note}</small>)}
            </details>}
            <div className="mobile-button-row"><button type="button" onClick={onAddCondition}>{t('actions.addCondition')}</button><button type="button" onClick={onAddBuff}>{t('mobileSheet.addBuff')}</button></div>
            {buffs.map(({ buff, derived }) => <div className="mobile-buff" key={buff.id}>
                <label><input type="checkbox" disabled={derived} checked={character.buffs.some(entry => entry.id === buff.id)} onChange={() => onCharacterUpdate(updateCustomBuff(character, buff, 'toggle'))} /><span>{getBuffDisplayName(buff, language === 'it' ? 'it' : 'en')} {signed(buff.bonus)}{buff.selector === 'resistance' && <small className="mobile-buff-detail">{formatBuffDetail(buff, t, buff.source)}</small>}{buff.expiry === 'daily' && <small className="mobile-buff-detail">{t('effects.duration.dailyPreparations')}</small>}</span></label>
                {buff.duration !== undefined && numberControl(t('mobileSheet.rounds'), buff.duration, value => { if (Number.isFinite(value)) onCharacterUpdate(updateCustomBuff(character, buff, 'duration', value)); })}
                {!derived && <button type="button" aria-label={`${t('actions.remove')}: ${getBuffDisplayName(buff, language === 'it' ? 'it' : 'en')}`} onClick={() => onCharacterUpdate(updateCustomBuff(character, buff, 'remove'))}>×</button>}
            </div>)}
            <button type="button" className="mobile-wide-button" onClick={onRest}>{t('mobileSheet.restSlots')}</button>
            {panels.defense}
        </>}
        {tab === 'skills' && <>
            {skills.map(skill => {
                const breakdown = skill.breakdown;
                const nameEn = getSkillNameEn(skill.name);
                const label = getName({ name: nameEn, nameIt: skill.nameIt });
                return <div className="mobile-skill-row" key={skill.id}>
                    <button type="button" className="mobile-skill-roll" aria-label={`${t('dice.roll')} ${label}`} onClick={() => roll(`skill-${skill.name.toLowerCase().replace(/\s+/g, '-')}`, skill.modifier, language === 'it' ? `Prova di ${label}` : `${label} Check`, [{ en: '', it: 'Prova di ' }, { en: nameEn, it: skill.nameIt || skill.name }, { en: ' Check', it: '' }], skill.ability)}><Icon name="dice-d20" size={20} /></button>
                    <button type="button" onClick={() => onSkillClick(skill)}>{label} <strong>{signed(skill.modifier)}</strong></button>
                    {dots(skill.proficiency)}
                    {(character.skills.find(entry => entry.name.toLowerCase() === skill.name.toLowerCase())?.assuranceRanks ?? 0) > 0 && <small className="mobile-assurance">{t('mobileSheet.assurance')} {10 + (breakdown?.proficiency ?? proficiency(skill.proficiency))}</small>}
                    {breakdown && <small className="mobile-skill-breakdown">
                        <span><small>{t(`ability.short.${skill.ability}`)}</small><strong>{signed(breakdown.ability)}</strong></span>
                        <span><small>{t('mobileSheet.prof')}</small><strong>{signed(breakdown.proficiency)}</strong></span>
                        {breakdown.armor !== 0 && <span><small>{t('mobileSheet.armorShort')}</small><strong>{breakdown.armor}</strong></span>}
                        <span><small>{t('mobileSheet.itemShort')}</small><strong>{signed(breakdown.item)}</strong></span>
                        {breakdown.other !== 0 && <span><small>{t('mobileSheet.otherShort')}</small><strong>{signed(breakdown.other)}</strong></span>}
                    </small>}
                </div>;
            })}
        </>}
        {tab === 'offense' && <div className="mobile-stat-row"><button type="button" onClick={() => roll('perception', perception, t('dice.perceptionCheck'), [{ k: 'dice.perceptionCheck' }])}>{t('stats.perception')} {signed(perception)}</button>{dots(character.perception || 'untrained')}</div>}
        {tab === 'gear' && <details className="mobile-inventory-order"><summary>{t('mobileSheet.inventoryOrder')}</summary>{character.equipment.map((item, index) => <div className="mobile-stat-row" key={itemKey(item)}><span>{itemLabel(item)}</span>{([-1, 1] as const).map(direction => <button type="button" key={direction} aria-label={`${t(direction < 0 ? 'mobileSheet.moveUp' : 'mobileSheet.moveDown')}: ${itemLabel(item)}`} disabled={index + direction < 0 || index + direction >= character.equipment.length} onClick={() => onCharacterUpdate({ ...character, equipment: moveInventoryItem(character.equipment, index, index + direction) })}>{direction < 0 ? '\u2191' : '\u2193'}</button>)}</div>)}</details>}
        {tab === 'spells' && <button type="button" className="mobile-wide-button" onClick={() => { onCharacterUpdate(restoreSheetSpellSlots(character)); showActionNotice(t('spells.slotsRestored')); }}>{t('mobileSheet.restoreSlots')}</button>}
        {tab === 'feats' && <div className="mobile-button-row">{['ancestry', 'class', 'general', 'skill'].map(category => {
            const slot = emptyFeatSlots.find(choice => choice.type === `${category}Feat`);
            return slot ? <button type="button" key={category} onClick={slot.onClick}>{t('actions.add')} · {t(`feats.${category}`)}</button> : null;
        })}</div>}
        {tab === 'feats' && <p>{t('mobileSheet.editFeatHint')}</p>}
        {tab === 'initiative' && (session ? <MobileInitiativePanel active={session} controls={initiativeControls} /> : initiativeControls)}
        {tab === 'about' && <>
            <div className="mobile-button-row"><button type="button" onClick={toggleLanguage}>{t('mobileSheet.language')}</button><Link to="/characters">{t('nav.characters')}</Link><Link to="/browse/feats">{t('nav.browse')}</Link></div>
            <dl className="mobile-profile-stats">
                <dt>{t('builder.xp')}</dt><dd>{character.xp ?? 0}</dd>
                <dt>{t('stats.size')}</dt><dd>{ancestrySizeOptions.length > 1
                    ? <select aria-label={t('stats.size')} value={character.ancestrySize || characterSize} onChange={event => onCharacterUpdate({ ...character, ancestrySize: event.currentTarget.value as Character['ancestrySize'] })}>{ancestrySizeOptions.map(size => <option value={size} key={size}>{t(`pets.size.${size.toLowerCase()}`)}</option>)}</select>
                    : sizeLabel}</dd>
                <dt>{t('stats.speed')}</dt><dd>{[dist(character.speed.land), ...otherSpeeds].join(', ')}{situationalSpeeds.length > 0 && <small className="mobile-situational"> {t('stats.situational')}: {situationalSpeeds.join(', ')}</small>}</dd>
                <dt>{t('stats.senses')}</dt><dd>{senseLines.join(', ') || '—'}{situationalSenses.length > 0 && <small className="mobile-situational"> {t('stats.situational')}: {situationalSenses.join(', ')}</small>}</dd>
                <dt>{t('stats.languages')}</dt><dd>{character.languages?.map(l => language === 'it' ? LANGUAGE_NAMES_IT[l] ?? l : l).join(', ') || '—'}</dd>
            </dl>
        </>}
        {tab !== 'build' && tab !== 'defense' && tab !== 'skills' && panels[tab]}
        {tab === 'feats' && <section className="mobile-level-section">
            <h2>{t('mobileSheet.specials')}</h2>
            {sections.filter(section => section.level <= character.level).map(section => <div key={section.level}>{renderChoices(section.choices.filter(choice => choice.readOnly || choice.type === 'heritage'))}</div>)}
        </section>}
    </>;
    return <main className="mobile-character-sheet">
        <header className="mobile-sheet-header">
            <button type="button" aria-label={t('menu.title')} aria-haspopup="dialog" onClick={onMenuClick}><Icon name="menu" /></button>
            <h1 title={title}>{title}</h1>
            <span className="mobile-header-size" title={`${t('stats.size')}: ${sizeLabel}`} aria-label={`${t('stats.size')}: ${sizeLabel}`}>{sizeLabel}</span>
            <FreeDiceRoller />
            <span className={`mobile-session-dot ${sessionStatus}`} role="img" aria-label={t(`mobileSheet.session.${sessionStatus}`)} title={t(`mobileSheet.session.${sessionStatus}`)} />
        </header>
        <div className="mobile-sheet-tabbar">
            <nav ref={tabBar} className="mobile-sheet-tabs" role="tablist" aria-label={t('mobileSheet.sections')} onScroll={updateTabOverflow}>
                {visibleTabs.map((tab, index) => <button key={tab} ref={element => { tabRefs.current[tab] = element; }} type="button" role="tab" id={`${id}-${tab}`} aria-controls={`${id}-panel`} aria-selected={activeTab === tab} tabIndex={activeTab === tab ? 0 : -1} onClick={() => chooseTab(tab)} onKeyDown={event => {
                    let next: MobileTab | undefined;
                    if (event.key === 'ArrowRight') next = visibleTabs[(index + 1) % visibleTabs.length];
                    if (event.key === 'ArrowLeft') next = visibleTabs[(index + visibleTabs.length - 1) % visibleTabs.length];
                    if (event.key === 'Home') next = visibleTabs[0];
                    if (event.key === 'End') next = visibleTabs[visibleTabs.length - 1];
                    if (next) { event.preventDefault(); chooseTab(next, true); }
                }}>{t(`mobileSheet.tab.${tab}`)}</button>)}
            </nav>
            {/* Pointer shortcuts only: keyboard users move through the tabs with the arrows */}
            {([['left', -1, 'mobileSheet.tabsPrev', '‹'], ['right', 1, 'mobileSheet.tabsNext', '›']] as const).map(([side, direction, label, arrow]) => tabOverflow[side] &&
                <button key={side} type="button" className={`mobile-tabs-more mobile-tabs-more-${side}`} tabIndex={-1} aria-label={t(label)} onClick={() => scrollTabBar(direction)}><span aria-hidden="true">{arrow}</span></button>)}
        </div>
        <div ref={viewport} className="mobile-sheet-viewport" onTouchStart={onSwipeStart} onTouchMove={onSwipeMove} onTouchEnd={onSwipeEnd} onTouchCancel={onSwipeCancel}>
            <div ref={track} className="mobile-sheet-track">
                {/* Idle: only the active panel. While dragging, the neighbour sits beside it (visual only) so no blank space shows. */}
                {/* One Provider around both branches: at the end of a swipe the peek panel becomes the active one with the same element tree (no unmount/remount, no lost state). */}
                <SheetDetailContext.Provider value={setDetail}>
                    {[activeTab, ...(peekTab ? [peekTab] : [])].map(tab => tab === activeTab
                        ? <div key={tab} ref={content} className={`mobile-sheet-content mobile-tab-${tab}${slideDirection.current ? ` mobile-slide-${slideDirection.current}` : ''}`} role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-${tab}`} tabIndex={0}>
                            {/* A tab whose lazy chunk is gone (old build after a deploy) stays inside its own panel: header and tab bar remain, another tab opens (lotto H9c) */}
                            <ChunkBoundary resetKey={tab}><Suspense fallback={<p role="status">{t('sheet.loadingPanel')}</p>}>{renderTab(tab)}</Suspense></ChunkBoundary>
                        </div>
                        : <div key={tab} className={`mobile-sheet-content mobile-sheet-peek mobile-tab-${tab}`} aria-hidden="true" {...{ inert: '' }} style={{ transform: `translateX(${visibleTabs.indexOf(tab) > visibleTabs.indexOf(activeTab) ? 100 : -100}%)` }}>
                            {/* Same element types as the active branch (no remount when it becomes the active one); silent: the global notice says it */}
                            <ChunkBoundary silent resetKey={tab}><Suspense fallback={null}>{renderTab(tab)}</Suspense></ChunkBoundary>
                        </div>)}
                </SheetDetailContext.Provider>
            </div>
        </div>
        <DetailModal isOpen={detail !== null} onClose={closeDetail} title={detail?.title || ''} subtitle={detail?.note}
            actions={detail?.edit ? <button type="button" className="btn-primary" onClick={() => { const edit = detail.edit; closeDetail(); edit?.(); }}>{t('actions.edit')}</button> : undefined}>
            {detail?.action && detail.action.actionType !== 'passive' && <div className="action-cost-display"><span className="cost-icon"><FeatActionIcon {...detail.action} /></span></div>}
            <RichDescription className="action-full-description" html={detail?.html ?? ''} language={language} characterLevel={detail?.characterLevel} featLevel={detail?.featLevel} empty={t('mobileSheet.noDescription')} />
        </DetailModal>

    {hpDialog === 'open' && <HPManageModal showLiveSummary hp={character.hitPoints} temporaryHP={character.hitPoints.temporary || 0} magicalHealingPenalty={getOracleMagicalHealingPenalty(character)} onClose={() => setHpDialog('closed')}
            onHPChange={(next, event) => onCharacterUpdate({
                ...character,
                hitPoints: { ...character.hitPoints, current: next.current, temporary: next.temporary ?? 0 },
                // From 0 HP to 1 or more: Dying and Unconscious are lost (Wounded +1). Unconscious with HP above 0 is lost on damage
                // that doesn't bring it to 0, or on healing (also with unchanged HP: `event`); same list otherwise
                conditions: restoreHitPoints(character.conditions, character.hitPoints.current, next.current, getGeneralFeatStats(character).dyingMax, { event }),
            })}
            extra={<div className="hp-controls-section custom">
                <MobileDraftNumberField label={t('mobileSheet.baseMaxHP')} value={character.hitPoints.maxOverride ?? getMaxHpBeforeDrained(character)} min={1}
                    decreaseLabel={t('mobileSheet.decrease')} increaseLabel={t('mobileSheet.increase')} onChange={value => updateHP('maxOverride', value)} />
                {character.hitPoints.maxOverride !== undefined && <button type="button" className="hp-btn temp" onClick={() => onCharacterUpdate({ ...character, hitPoints: { ...character.hitPoints, maxOverride: undefined } })}>{t('mobileSheet.resetMaxHP')}</button>}
            </div>} />}
        </main>;
}
