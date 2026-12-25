import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { DamageLabel, isDamageRoll, TypedExtras } from '../common/DamageFormula';
import type { InitiativeEntry, SessionRoll } from '../../services/gmSession';
import { isMonsterInitiativeRoll, monsterRollStatus, nextTurn, prevTurn, type MonsterRollStatus, type PendingTurn } from '../../services/gmSessionLogic';
import { InitiativeMoveButtons } from './InitiativeMoveButtons';
import { getInitiativeSkillName } from '../../utils/initiativeSkill';
import { localizedRollLabel } from '../../utils/rollLabel';
import { getContentNameIt } from '../../data/translations';
import { naturalWithoutDegree } from '../../utils/rollBanner';
import { localizeMonsterRoll, shownEntryName } from '../../utils/sessionNames';
import type { MinionHiding, PublishedMinion } from '../../utils/sessionMinionsRead';
import { InitiativeMinions } from './InitiativeMinions';
import type { StealthOutcome } from '../../services/gmStealthDetection';
import { StealthDetectionInfo } from './StealthDetectionInfo';
import { CombatantStatsEditor } from './CombatantStatsEditor';
import { isDowned, type Cooldowns, type StatsOp } from '../../services/gmCombatantStats';
import { newlyReadyActions, trackerRechargeChips } from '../../utils/monsterRechargeUi';
import { countLabel } from '../../utils/gmEnclibLabels';
import { sanitizeConditions, type ConditionOp, type PlayerConditions } from '../../services/gmCombatantConditions';
import { CombatantConditions } from './CombatantConditions';
import { PersistentDamageReminder } from './PersistentDamageReminder';
import { END_OF_TURN_DROP, persistentDamageItems, persistentEndOp, planTurnEndDrop, planTurnEndUndo, recordTurnEndTick, takeTurnEndTick, turnEndMark, type TurnEndTick } from '../../utils/gmTurnEnd';
import { CombatantHealthBadge } from './CombatantHealthBadge';
import { effectiveTrackerColumns, TRACKER_COLUMN_KEYS, readTrackerColumns, writeTrackerColumns, type TrackerColumns } from '../../utils/gmTrackerColumns';
import { localizeSpellDamage } from '../../utils/spellText';
import { nextRollsLimit, nextRollsStep, readRollsOpen, rollDiceText, rollsWindow, ROLLS_PAGE_SIZE, sortRollsByTime, writeRollsOpen } from '../../utils/gmRollsLog';

const COLUMN_LABEL_KEY: Record<keyof TrackerColumns, string> = { hp: 'gm.columnHp', ac: 'gm.columnAc', conditions: 'gm.columnConditions', note: 'gm.columnNote' };

/** Below this width of the combatant list the order arrows of a row with a chevron show only when the row is open.
 * Same threshold as the `gm-tracker` container query in gm-session.css (a test keeps them together). */
export const TRACKER_ARROWS_MIN_WIDTH = 624;

interface SessionPanelProps {
    entries: InitiativeEntry[];
    currentTurn: string;
    pendingTurn?: PendingTurn;
    round?: number;
    /** When «Reset initiative» was last pressed (`session.initiativeClearedAt`): the fight ended there */
    initiativeClearedAt?: number;
    gm: boolean;
    onTurn: (id: string, round?: number) => void;
    onRoundChange?: (round: number) => void;
    rolls: SessionRoll[];
    secretRollIds: string[];
    onMonsterRoll: (roll: SessionRoll, action: 'show' | 'secret') => void;
    manualOrder: boolean;
    manualIds?: string[];
    onMove: (id: string, delta: -1 | 1) => void;
    onResetOrder: () => void;
    onRemoveMonster?: (id: string) => void | Promise<unknown>;
    /** GM: rename a monster combatant (players take their name from their sheet) */
    onRename?: (id: string, name: string) => void;
    /** GM: change the hit points, AC or comment of a monster combatant (F6 L2; GM-only data, never shown to players) */
    onStats?: (id: string, op: StatsOp) => void | Promise<unknown>;
    /** Add or remove a condition of a monster combatant (F6 L4). The conditions themselves are public: players see them whatever this is. */
    onConditions?: (id: string, op: ConditionOp) => void;
    /** F6 L17-10: informative conditions on the player rows, already read with `readPlayerConditions` (member uid -> list). Public: everyone sees the chips. Absent in gmless sessions. */
    playerConditions?: PlayerConditions;
    /** Compagni, famiglio ed evocazioni di ogni PG (uid del membro -> righe figlie, `sessionMinionsByUid`): senza turno né comandi */
    minions?: ReadonlyMap<string, PublishedMinion[]>;
    /** GM only: le righe figlie già giocate fra i mostri (`gmMinionHiding`); senza, si vedono tutte e senza tasti */
    minionHiding?: MinionHiding;
    /** GM only: add or remove a condition of a player row. Without it the player chips are read-only. */
    onPlayerConditions?: (uid: string, op: ConditionOp) => void;
    /** GM: hide (or show again) the health band of one monster to the players (F6 L3; only matters while the table shows health) */
    onHealthHidden?: (id: string, hidden: boolean) => void;
    /** GM: switch «PNG» of a monster row (a non-player character gets its own colour in the table, for the players too). Without it the tag is read-only. */
    onNpc?: (id: string, isNpc: boolean) => void;
    /** GM: the rules refused the stats document, so hit points and AC live on this device only (the editor says so) */
    statsLocalOnly?: boolean;
    /** GM: a recharge chip of a monster row was clicked (F6 L17-6b); the chips only appear with it */
    onOpenStatBlock?: (entry: InitiativeEntry) => void;
    onUpdateCombatantInitiative?: (id: string, isMonster: boolean, total: number) => void;
    onClearRolls?: () => void;
    /** GM: monster combatants the group initiative will roll for (one checkbox per monster row) */
    selection?: { ids: readonly string[]; onToggle: (id: string) => void };
    /** GM only: Stealth-initiative detection per combatant id (never passed to players' views) */
    stealthInfo?: Record<string, StealthOutcome>;
    /** GM: buttons at the right end of the sticky turn bar («+ Creatura», «⋯» tools; F6 L16-6). They stay with the bar, which sticks only while the combatants scroll. */
    barActions?: ReactNode;
    /** GM: ids of the bestiary monsters made by hand on this device; their names are never translated (players cannot know, see `sessionNames.ts`). */
    handMadeMonsterIds?: ReadonlySet<string>;
}

export function SessionPanel({
    entries,
    currentTurn,
    pendingTurn,
    round,
    initiativeClearedAt,
    gm,
    onTurn,
    onRoundChange,
    rolls,
    secretRollIds,
    onMonsterRoll,
    manualOrder,
    manualIds,
    onMove,
    onResetOrder,
    onRemoveMonster,
    onRename,
    onStats,
    onConditions,
    playerConditions,
    minions,
    minionHiding,
    onPlayerConditions,
    onHealthHidden,
    onNpc,
    statsLocalOnly,
    onOpenStatBlock,
    onUpdateCombatantInitiative,
    onClearRolls,
    selection,
    stealthInfo,
    barActions,
    handMadeMonsterIds,
}: SessionPanelProps) {
    const { t, language } = useLanguage();
    // The name shown for a combatant, in the reader's language. Stored names are never changed: renaming, initiative and copies read `e.name`
    // A player's sheet without a name is published as '': every reader shows the default name in its own language (FL-A3)
    const nameOf = (e: InitiativeEntry) => (!e.isMonster && !e.name ? t('character.unnamed') : shownEntryName(e, language, handMadeMonsterIds));
    /** « 2» di una copia («Ratto Gigante 2»): si disegna a parte, così l'ellissi taglia solo il nome. */
    const copyNumberOf = (e: InitiativeEntry) => (e.isMonster ? /(?<=\S) \d+$/.exec(nameOf(e))?.[0] ?? '' : '');
    const [rollsTab, setRollsTab] = useState<'all' | 'public' | 'secret'>('all');
    const [rollsOpen, setRollsOpen] = useState<boolean>(() => readRollsOpen());
    const [rollsLimit, setRollsLimit] = useState<number>(ROLLS_PAGE_SIZE);
    const [editingScoreId, setEditingScoreId] = useState<string | null>(null);
    const [removing, setRemoving] = useState<string[]>([]);
    const [editScoreVal, setEditScoreVal] = useState<string>('');
    const [renamingId, setRenamingId] = useState<string | null>(null);
    const [renameVal, setRenameVal] = useState<string>('');
    const renameCancelled = useRef(false);
    const [confirmClearRolls, setConfirmClearRolls] = useState<boolean>(false);
    // F6 L16-5: rows expanded with the chevron, and the one HP field that is open (a popover under the HP bar)
    const [expandedIds, setExpandedIds] = useState<string[]>([]);
    const [hpOpenId, setHpOpenId] = useState<string | null>(null);
    // F6 L15: columns of the GM tracker the GM chose to hide; a preference of this device (localStorage). Players always see their own view as it is.
    const [columnPrefs, setColumnPrefs] = useState<TrackerColumns>(() => readTrackerColumns());
    // The preferences apply only where the toggles are shown (gm && onStats): a session without them never hides a column with no way back
    const columns = effectiveTrackerColumns(columnPrefs, Boolean(gm && onStats));
    const toggleColumn = (key: keyof TrackerColumns) => {
        const next = { ...columnPrefs, [key]: !columnPrefs[key] };
        setColumnPrefs(next);
        writeTrackerColumns(next);
    };
    const toggleExpanded = (id: string) => setExpandedIds(ids => (ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]));
    // QA #307: where the CSS hides the arrows of a closed row, its chevron has to say that reordering is inside. A hidden list (width 0) keeps the last answer.
    const [listElement, setListElement] = useState<HTMLDivElement | null>(null);
    const [narrowList, setNarrowList] = useState(false);
    useEffect(() => {
        if (!listElement || typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(([entry]) => {
            const { width } = entry.contentRect;
            if (width > 0) setNarrowList(width < TRACKER_ARROWS_MIN_WIDTH);
        });
        observer.observe(listElement);
        return () => observer.disconnect();
    }, [listElement]);
    const toggleRollsOpen = () => {
        const next = !rollsOpen;
        setRollsOpen(next);
        writeRollsOpen(next);
        // Closing the log drops the extra pages: it opens again on the latest rolls only
        if (!next) setRollsLimit(ROLLS_PAGE_SIZE);
    };
    // Changing the filter starts again from the latest rolls: a limit raised on another tab would show a long list here
    const selectRollsTab = (tab: 'all' | 'public' | 'secret') => {
        setRollsTab(tab);
        setRollsLimit(ROLLS_PAGE_SIZE);
    };

    const currentRound = round ?? 1;
    // F6 L17-6b. «<action> now available» when a recharge counter of the monster whose turn it is just reached 0 (the tick of the turn change).
    // The previous counters are remembered per row; the notice belongs to one turn of one round and disappears when the turn moves on.
    const lastCooldowns = useRef<Record<string, Cooldowns | undefined>>({});
    const [readyNotice, setReadyNotice] = useState<{ turnKey: string; names: string[] } | null>(null);
    const turnKey = `${currentTurn}@${currentRound}`;
    useEffect(() => {
        if (!gm) return;
        const current = entries.find(e => e.id === currentTurn);
        const names = current ? newlyReadyActions(lastCooldowns.current[current.id], current.cooldowns) : [];
        lastCooldowns.current = Object.fromEntries(entries.map(e => [e.id, e.cooldowns]));
        if (names.length > 0) setReadyNotice({ turnKey, names });
    }, [entries, currentTurn, turnKey, gm]);
    const readyNames = readyNotice && readyNotice.turnKey === turnKey ? readyNotice.names : [];
    const curIdx = entries.findIndex(e => e.id === currentTurn);
    const next = nextTurn(entries, currentTurn, currentRound, pendingTurn, manualIds);
    const nextCombatant = entries.find(e => e.id === next.nextTurnId);

    // B475/B476: what the end of a turn does to the combatant whose turn it was. Frightened goes down by 1: the drop is an op evaluated by the writer
    // on the list it reads, and it leaves a marker of that turn on the condition (so a turn never lowers it twice, whatever the reload or device, and
    // going back one turn gives the point back only for that turn). The ref only remembers «Frightened 1 → gone» for this session (no entry to mark).
    // Persistent Damage raises a reminder with a roll and a flat check.
    const turnEndTicks = useRef<TurnEndTick[]>([]);
    // «Reset initiative»: the history of the fight that ended must not reach the next one (round 1 and the same ids again).
    // An empty current turn is not the sign: removing the combatant whose turn it is leaves one too, in the same fight
    useEffect(() => { turnEndTicks.current = []; }, [initiativeClearedAt]);
    const [persistentFor, setPersistentFor] = useState<string | null>(null);
    const conditionsOf = (entry: InitiativeEntry) => sanitizeConditions(entry.isMonster ? entry.conditions : playerConditions?.[entry.id]);
    const conditionWriter = (entry: InitiativeEntry) => (entry.isMonster ? onConditions : onPlayerConditions);
    const handleNextTurn = () => {
        const ended = gm ? entries.find(e => e.id === currentTurn) : undefined;
        if (ended) {
            const conditions = conditionsOf(ended);
            const plan = planTurnEndDrop(conditions, turnEndMark(currentRound, ended.id));
            const write = conditionWriter(ended);
            if (write && plan.ops.length > 0) {
                plan.ops.forEach(op => write(ended.id, op));
                turnEndTicks.current = recordTurnEndTick(turnEndTicks.current, { id: ended.id, round: currentRound, dropped: plan.dropped });
            }
            setPersistentFor(persistentDamageItems(conditions).length > 0 ? ended.id : null);
        } else {
            setPersistentFor(null);
        }
        onTurn(next.nextTurnId, next.round);
    };
    const handlePrevTurn = () => {
        const res = prevTurn(entries, currentTurn, currentRound);
        setPersistentFor(null);
        // Back to the turn that had just ended: what its end dropped comes back (only a condition that still has that turn's marker)
        const back = gm ? entries.find(e => e.id === res.prevTurnId) : undefined;
        if (back) {
            const turn = turnEndMark(res.round, back.id);
            const { tick, rest } = takeTurnEndTick(turnEndTicks.current, back.id, res.round);
            turnEndTicks.current = rest;
            const write = conditionWriter(back);
            // Worth a write only when this turn's drop is visible (marker) or was made from here (tick): any other Back changes nothing
            if (write && (tick || conditionsOf(back).some(c => END_OF_TURN_DROP.has(c.id) && c.droppedAt === turn))) {
                planTurnEndUndo(tick?.dropped, turn).forEach(op => write(back.id, op));
            }
        }
        onTurn(res.prevTurnId, res.round);
    };
    const persistentEntry = gm && persistentFor ? entries.find(e => e.id === persistentFor) : undefined;
    const persistentItems = persistentEntry ? persistentDamageItems(conditionsOf(persistentEntry)) : [];
    // Nothing to go back to before the first turn, or from the first combatant of round 1
    const prevDisabled = curIdx < 0 || (curIdx === 0 && currentRound <= 1);
    const commitRename = (id: string) => {
        const name = renameVal.trim();
        if (name && onRename) onRename(id, name);
        setRenamingId(null);
    };

    // The "hit points live on this device only" notice is written once, under the first monster that has the editor
    const firstStatsId = gm && onStats ? entries.find(e => e.isMonster)?.id : undefined;

    const publicRolls = rolls.filter(r => r.visibility !== 'gm');
    const secretRolls = rolls.filter(r => r.visibility === 'gm');
    const filteredRolls = rollsTab === 'public'
        ? publicRolls
        : rollsTab === 'secret'
            ? secretRolls
            : rolls;
    // F6 L16-5: only the latest rolls are drawn (newest first, "Show more" adds a page); the list scrolls inside its own box
    const rollsView = rollsWindow(sortRollsByTime(filteredRolls), rollsLimit);

    return (
        <div className="gm-session-tracker-panel">
            {/* Initiative Order Table */}
            <div className="gm-sub-section">
                {/* Sticky bar: round and turn controls stay in view while the combatants scroll */}
                <div className="gm-tracker-bar" role="group" aria-label={t('gm.trackerBar')}>
                    <div className="gm-round-banner">
                        <span className="gm-round-title">
                            <Icon name="swords" /> {t('gm.sessionRound')} <strong className="gm-round-number">{currentRound}</strong>
                        </span>
                        {gm && onRoundChange && (
                            <div className="gm-round-controls">
                                <button
                                    type="button"
                                    className="btn btn-secondary gm-round-btn"
                                    title={t('l10n.prevRound')}
                                    aria-label={t('l10n.prevRound')}
                                    disabled={currentRound <= 1}
                                    onClick={() => onRoundChange(Math.max(1, currentRound - 1))}
                                >
                                    -
                                </button>
                                <button
                                    type="button"
                                    className="btn btn-secondary gm-round-btn"
                                    title={t('l10n.nextRound')}
                                    aria-label={t('l10n.nextRound')}
                                    onClick={() => onRoundChange(currentRound + 1)}
                                >
                                    +
                                </button>
                                {currentRound > 1 && (
                                    <button
                                        type="button"
                                        className="btn btn-ghost gm-round-btn-reset"
                                        title={t('gm.sessionResetRound')}
                                        aria-label={t('gm.sessionResetRound')}
                                        onClick={() => onRoundChange(1)}
                                    >
                                        <Icon name="reset" />
                                    </button>
                                )}
                            </div>
                        )}
                        <span className="gm-round-count" title={`${entries.length} ${t('gm.sessionCombatants')}`}>({entries.length})</span>
                    </div>

                    {gm && entries.length > 0 && (
                        <div className="gm-turn-controls">
                            <button
                                type="button"
                                className="btn btn-secondary gm-prev-turn-btn"
                                onClick={handlePrevTurn}
                                disabled={prevDisabled}
                                title={t('gm.sessionPrevTurnHint')}
                                aria-label={t('gm.sessionPrevTurn')}
                            >
                                <Icon name="arrow-left" /> <span className="gm-prev-turn-label">{t('gm.sessionPrevTurn')}</span>
                            </button>
                            <button
                                type="button"
                                className="btn btn-primary gm-next-turn-btn"
                                onClick={handleNextTurn}
                                title={nextCombatant ? `${t('gm.sessionNextUp')}: ${nameOf(nextCombatant)}` : t('gm.sessionNext')}
                            >
                                <Icon name="skip-forward" /> {t('gm.sessionNextTurn')}
                                {nextCombatant && (
                                    <span className="gm-next-turn-name">
                                        <Icon name="arrow-right" /> {nameOf(nextCombatant)}
                                    </span>
                                )}
                            </button>
                        </div>
                    )}
                    {manualOrder && (
                        <button type="button" className="btn btn-ghost gm-reset-order-btn" onClick={onResetOrder}>
                            <Icon name="reset" /> {t('gm.sessionResetOrder')}
                        </button>
                    )}
                    {barActions && <div className="gm-tracker-bar-actions">{barActions}</div>}
                </div>

                {gm && readyNames.length > 0 && (
                    <p className="gm-session-hint gm-session-hint-box gm-recharge-notice" role="status">
                        <Icon name="lightning" /> {readyNames.map(name => t('gm.recharge.available').replace('{name}', name)).join(' · ')}
                    </p>
                )}

                {persistentEntry && persistentItems.length > 0 && (
                    <PersistentDamageReminder
                        name={persistentEntry.name}
                        shownName={nameOf(persistentEntry)}
                        monsterId={persistentEntry.isMonster ? persistentEntry.monsterId : undefined}
                        items={persistentItems}
                        onEnd={item => conditionWriter(persistentEntry)?.(persistentEntry.id, persistentEndOp(item))}
                        onApplyDamage={persistentEntry.isMonster && onStats ? total => { void onStats(persistentEntry.id, { kind: 'hp', expression: { kind: 'damage', amount: total } }); } : undefined}
                        onDismiss={() => setPersistentFor(null)}
                    />
                )}

                {entries.length === 0 ? (
                    <p className="gm-session-hint gm-session-hint-box">
                        {t('gm.sessionInitiativeEmpty') || 'Nessun combattente in iniziativa. Tira l\'iniziativa per i mostri o chiedi ai giocatori di tirare.'}
                    </p>
                ) : (
                    <div className={`gm-combatant-list${gm ? '' : ' gm-combatant-list--player'}`} ref={setListElement}>
                        {entries.map((e, i) => {
                            const isCurrent = e.id === currentTurn;
                            const downed = gm && e.isMonster && isDowned(e.hp);
                            const isGmMonster = gm && e.isMonster;
                            const expanded = expandedIds.includes(e.id);
                            const moreId = `gm-row-more-${e.id}`;
                            const showInlineStats = isGmMonster && onStats && (columns.hp || columns.ac || (statsLocalOnly && e.id === firstStatsId));
                            const showDetailStats = isGmMonster && onStats && (columns.hp || columns.note);
                            const hasDetails = isGmMonster && Boolean(showDetailStats || onHealthHidden || onRename || onRemoveMonster);
                            const toggleText = expanded ? t('gm.rowLess') : narrowList ? `${t('gm.rowMore')} (${t('gm.rowReorderHint')})` : t('gm.rowMore');
                            return (
                                <div
                                    key={e.id}
                                    className={`gm-combatant-row ${isCurrent ? 'gm-combatant-current' : ''}${downed ? ' gm-combatant-downed' : ''}${expanded ? ' gm-combatant-expanded' : ''}${e.isMonster && e.isNpc ? ' gm-combatant-npc' : ''}`}
                                >
                                    <div className="gm-combatant-line">
                                        <div className="gm-combatant-main">
                                            {gm && e.isMonster && selection && (
                                                <label className="gm-select-row" title={t('gm.groupSelectRow')}>
                                                    <input
                                                        type="checkbox"
                                                        aria-label={`${t('gm.groupSelectRow')}: ${nameOf(e)}`}
                                                        checked={selection.ids.includes(e.id)}
                                                        onChange={() => selection.onToggle(e.id)}
                                                    />
                                                </label>
                                            )}
                                            <div className={`gm-combatant-badge ${isCurrent ? 'current' : ''}`}>
                                                {isCurrent ? <Icon name="play" label={t('gm.sessionActiveTurn')} /> : i + 1}
                                            </div>
                                            <div className="gm-combatant-id">
                                                {renamingId === e.id ? (
                                                    <input
                                                        type="text"
                                                        value={renameVal}
                                                        aria-label={t('gm.sessionRenameLabel')}
                                                        autoFocus
                                                        onChange={ev => setRenameVal(ev.target.value)}
                                                        onKeyDown={ev => {
                                                            if (ev.key === 'Enter') commitRename(e.id);
                                                            else if (ev.key === 'Escape') {
                                                                renameCancelled.current = true;
                                                                setRenamingId(null);
                                                            }
                                                        }}
                                                        onBlur={() => {
                                                            if (renameCancelled.current) renameCancelled.current = false;
                                                            else commitRename(e.id);
                                                        }}
                                                        className="gm-rename-input"
                                                    />
                                                ) : (
                                                    <strong className="gm-combatant-name" title={nameOf(e)}>
                                                        <span className="gm-combatant-name-line">
                                                            {/* QA n257: where the name is never cut (players' table, open row) the number is inline, right after its last word; in a cut row it stays outside the cut */}
                                                            {!copyNumberOf(e)
                                                                ? <span className="gm-combatant-name-base">{nameOf(e) || t('character.unnamed') || 'Avventuriero'}</span>
                                                                : !gm || expanded
                                                                    ? <span className="gm-combatant-name-base">{nameOf(e).slice(0, -copyNumberOf(e).length)}<span className="gm-combatant-name-copy">{copyNumberOf(e)}</span></span>
                                                                    : <><span className="gm-combatant-name-base">{nameOf(e).slice(0, -copyNumberOf(e).length)}</span><span className="gm-combatant-name-copy">{copyNumberOf(e)}</span></>}
                                                        </span>{gm&&e.initiativeSkill && <small> · {getInitiativeSkillName(e.initiativeSkill, language)}</small>}
                                                        {e.tiebreakFirst && <small title={t('gm.sessionTiebreakFirstHint')}> · {t('gm.sessionTiebreakFirst')}</small>}
                                                    </strong>
                                                )}
                                                {/* A PNG row has no «Monster» pill: «PNG» replaces it (as in the sheet panels), for the eye and for a screen reader */}
                                                {!(e.isMonster && e.isNpc) && (
                                                    <span className={`gm-combatant-kind ${e.isMonster ? 'monster' : 'player'}`} title={e.isMonster ? t('gm.sessionMonsterTag') : t('gm.sessionPlayerTag')}>
                                                        {e.isMonster ? <Icon name="monster" /> : <Icon name="user" />}
                                                        <span className="gm-visually-hidden">{e.isMonster ? t('gm.sessionMonsterTag') : t('gm.sessionPlayerTag')}</span>
                                                    </span>
                                                )}
                                                {/* PNG: visible text (not only a colour). The GM's row has the quick switch; everyone else (and a row without the handler) sees the plain tag */}
                                                {gm && e.isMonster && onNpc ? (
                                                    <button
                                                        type="button"
                                                        className={`gm-npc-toggle${e.isNpc ? ' on' : ''}`}
                                                        aria-pressed={e.isNpc === true}
                                                        aria-label={`${t('gm.npcToggle')}: ${nameOf(e)}`}
                                                        title={t('gm.npcToggleHint')}
                                                        onClick={() => onNpc(e.id, !e.isNpc)}
                                                    >
                                                        {t('gm.npcTag')}
                                                    </button>
                                                ) : e.isMonster && e.isNpc ? (
                                                    <span className="gm-npc-tag" title={t('gm.npcToggleHint')}>{t('gm.npcTag')}</span>
                                                ) : null}
                                                {downed && <span className="gm-downed-badge">{t('gm.statsDowned')}</span>}
                                                {e.isMonster && <CombatantHealthBadge band={e.healthBand} />}
                                            </div>
                                        </div>

                                        {showInlineStats && (
                                            <CombatantStatsEditor
                                                part="inline"
                                                name={nameOf(e)}
                                                stats={e}
                                                onChange={op => onStats(e.id, op)}
                                                localOnly={statsLocalOnly && e.id === firstStatsId}
                                                columns={columns}
                                                hpOpen={hpOpenId === e.id}
                                                onHpToggle={() => setHpOpenId(id => (id === e.id ? null : e.id))}
                                            />
                                        )}
                                        {e.isMonster && columns.conditions && <CombatantConditions name={nameOf(e)} conditions={e.conditions} onChange={gm && onConditions ? op => onConditions(e.id, op) : undefined} />}
                                        {gm && e.isMonster && onOpenStatBlock && (() => {
                                            const chips = trackerRechargeChips(e.cooldowns);
                                            return chips.length > 0 ? (
                                                <ul className="gm-recharge-chips" aria-label={`${t('gm.recharge.rollLabel')}: ${nameOf(e)}`}>
                                                    {chips.map(chip => (
                                                        <li key={chip.name}>
                                                            <button
                                                                type="button"
                                                                className={`gm-recharge-chip${chip.ready ? ' gm-recharge-chip-ready' : ''}`}
                                                                title={t('gm.recharge.chipOpen').replace('{name}', nameOf(e))}
                                                                aria-label={`${chip.name}: ${chip.ready ? t('gm.recharge.ready') : countLabel(t, 'gm.recharge.waiting', chip.left)} (${t('gm.recharge.chipOpen').replace('{name}', nameOf(e))})`}
                                                                onClick={() => onOpenStatBlock(e)}
                                                            >
                                                                {chip.name} {chip.ready ? '✓' : chip.left}
                                                            </button>
                                                        </li>
                                                    ))}
                                                </ul>
                                            ) : null;
                                        })()}
                                        {!e.isMonster && columns.conditions && ((gm && onPlayerConditions) || playerConditions?.[e.id]) && (
                                            <CombatantConditions name={nameOf(e)} conditions={playerConditions?.[e.id]} nextTurnReminder onChange={gm && onPlayerConditions ? op => onPlayerConditions(e.id, op) : undefined} />
                                        )}

                                        <div className="gm-combatant-actions">
                                            {editingScoreId === e.id ? (
                                                <div className="gm-score-edit">
                                                    <input
                                                        type="number"
                                                        value={editScoreVal}
                                                        aria-label={t('gm.sessionInitiative')}
                                                        onChange={ev => setEditScoreVal(ev.target.value)}
                                                        onKeyDown={ev => {
                                                            if (ev.key === 'Enter') {
                                                                const val = parseInt(editScoreVal, 10);
                                                                if (!isNaN(val) && onUpdateCombatantInitiative) onUpdateCombatantInitiative(e.id, e.isMonster, val);
                                                                setEditingScoreId(null);
                                                            } else if (ev.key === 'Escape') {
                                                                setEditingScoreId(null);
                                                            }
                                                        }}
                                                        className="gm-score-input"
                                                        autoFocus
                                                    />
                                                    <button
                                                        type="button"
                                                        className="gm-score-save"
                                                        title={t('l10n.save')}
                                                        aria-label={t('l10n.save')}
                                                        onClick={() => {
                                                            const val = parseInt(editScoreVal, 10);
                                                            if (!isNaN(val) && onUpdateCombatantInitiative) onUpdateCombatantInitiative(e.id, e.isMonster, val);
                                                            setEditingScoreId(null);
                                                        }}
                                                    >
                                                        <Icon name="check" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="gm-score-cancel"
                                                        title={t('l10n.cancel')}
                                                        aria-label={t('l10n.cancel')}
                                                        onClick={() => setEditingScoreId(null)}
                                                    >
                                                        <Icon name="close" />
                                                    </button>
                                                </div>
                                            ) : gm && onUpdateCombatantInitiative ? (
                                                <button
                                                    type="button"
                                                    className="gm-initiative-score-pill gm-initiative-score-edit"
                                                    title={t('gm.initiativeEditHint')}
                                                    aria-label={`${t('gm.initiativeEditHint')}: ${nameOf(e)} (${e.total})`}
                                                    onClick={() => {
                                                        setEditingScoreId(e.id);
                                                        setEditScoreVal(String(e.total));
                                                    }}
                                                >
                                                    {e.total}
                                                    <span className="gm-score-edit-icon"><Icon name="edit" /></span>
                                                </button>
                                            ) : (
                                                <div className="gm-initiative-score-pill">{e.total}</div>
                                            )}

                                            <span className="gm-move-btns"><InitiativeMoveButtons index={i} count={entries.length} onMove={delta => onMove(e.id, delta)} /></span>

                                            {gm && isCurrent && (
                                                <button
                                                    type="button"
                                                    className="gm-combatant-pass-btn"
                                                    onClick={handleNextTurn}
                                                    title={t('gm.sessionNextTurn')}
                                                    aria-label={t('gm.sessionNextTurn')}
                                                >
                                                    <Icon name="skip-forward" />
                                                </button>
                                            )}

                                            {gm && !isCurrent && (
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary gm-set-turn-btn"
                                                    onClick={() => onTurn(e.id, currentRound)}
                                                    title={t('gm.sessionTurn')}
                                                >
                                                    <Icon name="target" /> <span className="gm-set-turn-label">{t('gm.sessionSetTurn')}</span>
                                                </button>
                                            )}

                                            {hasDetails && (
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost gm-row-toggle"
                                                    aria-expanded={expanded}
                                                    aria-controls={moreId}
                                                    aria-label={`${toggleText}: ${nameOf(e)}`}
                                                    title={toggleText}
                                                    onClick={() => toggleExpanded(e.id)}
                                                >
                                                    <Icon name={expanded ? 'chevron-up' : 'chevron-down'} />
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {hasDetails && (
                                        <div id={moreId} className="gm-combatant-more" hidden={!expanded}>
                                            {showDetailStats && (
                                                <CombatantStatsEditor part="detail" name={nameOf(e)} stats={e} onChange={op => onStats(e.id, op)} columns={columns} />
                                            )}
                                            {onHealthHidden && (
                                                <label className="gm-health-toggle" title={t('gm.healthShowCombatantHint')}>
                                                    <input type="checkbox" checked={!e.healthHidden} onChange={ev => onHealthHidden(e.id, !ev.target.checked)} />
                                                    {t('gm.healthShowCombatant')}: {nameOf(e)}
                                                </label>
                                            )}
                                            <div className="gm-combatant-more-actions">
                                                {onRename && renamingId !== e.id && (
                                                    <button
                                                        type="button"
                                                        className="btn btn-ghost gm-rename-btn"
                                                        title={t('gm.sessionRename')}
                                                        aria-label={`${t('gm.sessionRename')}: ${nameOf(e)}`}
                                                        onClick={() => {
                                                            renameCancelled.current = false;
                                                            setRenamingId(e.id);
                                                            setRenameVal(e.name);
                                                        }}
                                                    >
                                                        <Icon name="edit" /> {t('gm.sessionRename')}
                                                    </button>
                                                )}
                                                {onRemoveMonster && (
                                                    <button
                                                        type="button"
                                                        className="gm-remove-entry-btn"
                                                        title={t('gm.remove')}
                                                        disabled={removing.includes(e.id)}
                                                        aria-label={`${t(removing.includes(e.id) ? 'gm.removing' : 'gm.remove')}: ${nameOf(e)}`}
                                                        onClick={async () => {
                                                            setRemoving(ids => [...ids, e.id]);
                                                            try { await onRemoveMonster(e.id); }
                                                            finally { setRemoving(ids => ids.filter(id => id !== e.id)); }
                                                        }}
                                                    >
                                                        <Icon name="close" /> {t(removing.includes(e.id) ? 'gm.removing' : 'gm.remove')}
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {gm && stealthInfo?.[e.id] && <div className="gm-combatant-stealth"><StealthDetectionInfo outcome={stealthInfo[e.id]} /></div>}
                                    {!e.isMonster && <InitiativeMinions minions={minions?.get(e.id)} ownerId={e.id} owner={nameOf(e)} masterTurn={isCurrent} hiding={minionHiding} />}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* The switches of the columns are a setting, not a daily control: one line under the list, out of the way of the first row */}
                {gm && onStats && (
                    <fieldset className="gm-columns-toggles">
                        <legend>{t('gm.columnsLabel')}</legend>
                        {TRACKER_COLUMN_KEYS.map(key => (
                            <label key={key} className="gm-columns-toggle">
                                <input type="checkbox" checked={columnPrefs[key]} onChange={() => toggleColumn(key)} />
                                {t(COLUMN_LABEL_KEY[key])}
                            </label>
                        ))}
                    </fieldset>
                )}
            </div>

            {/* Rolls Feed Section: compact entries in a box of fixed maximum height with its own scrollbar */}
            <div className="gm-sub-section gm-rolls-section">
                <div className="gm-panel-head gm-rolls-head">
                    <button
                        type="button"
                        className="gm-rolls-toggle"
                        aria-expanded={rollsOpen}
                        aria-controls="gm-rolls-body"
                        title={t('gm.rollsToggle')}
                        onClick={toggleRollsOpen}
                    >
                        <Icon name="scroll" /> <span className="gm-rolls-title">{t('gm.sessionRolls')}</span>
                        <span className="gm-rolls-count">({rolls.length})</span>
                        <Icon name={rollsOpen ? 'chevron-up' : 'chevron-down'} />
                    </button>

                    {gm && rollsOpen && (
                        <div className="gm-panel-controls">
                            <div className="gm-roll-filter-tabs">
                                <button
                                    type="button"
                                    className={`gm-filter-pill ${rollsTab === 'all' ? 'active' : ''}`}
                                    onClick={() => selectRollsTab('all')}
                                >
                                    {t('gm.sessionAll')} ({rolls.length})
                                </button>
                                <button
                                    type="button"
                                    className={`gm-filter-pill ${rollsTab === 'public' ? 'active' : ''}`}
                                    onClick={() => selectRollsTab('public')}
                                >
                                    <Icon name="megaphone" /> {t('gm.sessionPublicPlural')} ({publicRolls.length})
                                </button>
                                <button
                                    type="button"
                                    className={`gm-filter-pill ${rollsTab === 'secret' ? 'active' : ''}`}
                                    onClick={() => selectRollsTab('secret')}
                                >
                                    <Icon name="lock" /> {t('gm.sessionSecret')} ({secretRolls.length})
                                </button>
                            </div>
                            {rolls.length > 0 && onClearRolls && (
                                confirmClearRolls ? (
                                    <div className="gm-confirm-box">
                                        <span className="gm-confirm-text">{t('gm.clearRollsAsk')}</span>
                                        <button
                                            type="button"
                                            className="btn btn-danger gm-confirm-btn"
                                            onClick={() => {
                                                setConfirmClearRolls(false);
                                                setRollsLimit(ROLLS_PAGE_SIZE);
                                                onClearRolls();
                                            }}
                                        >
                                            {t('gm.clearRollsYes')}
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-ghost gm-confirm-btn"
                                            onClick={() => setConfirmClearRolls(false)}
                                        >
                                            {t('actions.cancel')}
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        className="btn btn-ghost gm-clear-rolls-btn"
                                        onClick={() => setConfirmClearRolls(true)}
                                        title={t('gm.clearRolls')}
                                    >
                                        <Icon name="trash" /> {t('gm.clearRolls')}
                                    </button>
                                )
                            )}
                        </div>
                    )}
                </div>

                <div id="gm-rolls-body" className="gm-rolls-body" hidden={!rollsOpen}>
                    {filteredRolls.length === 0 ? (
                        <p className="gm-session-hint gm-session-hint-box">
                            {t('gm.sessionNoRollsCategory')}
                        </p>
                    ) : (
                        <div className="gm-rolls-feed" tabIndex={0} role="log" aria-label={`${t('gm.sessionRolls')} · ${t('gm.rollsNewestFirst')}`}>
                            {rollsView.shown.map(stored => {
                                // A monster roll names the creature (and its table Strikes) in the reader's language; the stored roll stays as written
                                const r = localizeMonsterRoll(stored, language, handMadeMonsterIds);
                                const isSecret = r.visibility === 'gm';
                                // The GM's monster rolls are sent under the monster's name (`characterName`): the same translation as the label
                                const who = stored.monsterId && stored.monsterName && stored.characterName === stored.monsterName
                                    ? shownEntryName({ name: stored.characterName, isMonster: true, monsterId: stored.monsterId }, language, handMadeMonsterIds)
                                    : r.characterName || t('character.unnamed');
                                // The damage type of a spell roll («5 persistent acid») is localized as elsewhere («5 acido persistente»)
                                const diceText = isDamageRoll(r) ? localizeSpellDamage(rollDiceText(r), language) : rollDiceText(r);
                                // Monster rolls carry "Name: Initiative" in the label: the head already shows the name
                                const labelText = r.label ? (() => {
                                    const text = localizedRollLabel(r, t, language, { hideSkill: !gm, resolveNameIt: en => getContentNameIt('equipment', en) ?? getContentNameIt('spell', en) ?? getContentNameIt('feat', en) });
                                    const head = `${who}: `;
                                    return text.startsWith(head) && text.length > head.length ? text.slice(head.length) : text;
                                })() : '';
                                return (
                                    <div
                                        key={r.id}
                                        className={`gm-roll-card ${isSecret ? 'secret' : 'public'}`}
                                    >
                                        <div className="gm-roll-line">
                                            <strong className="gm-roll-who">{who}</strong>
                                            {labelText && <span className="gm-roll-what" title={labelText}>· {isDamageRoll(r) ? <DamageLabel text={labelText} language={language} /> : labelText}</span>}
                                            <span className={`gm-roll-badge ${isSecret ? 'gm-roll-secret' : 'gm-roll-public'}`}>
                                                {isSecret ? <><Icon name="lock" /> {t('gm.sessionSecret')}</> : <><Icon name="megaphone" /> {t('gm.sessionPublic')}</>}
                                            </span>
                                            {/* A natural 20 / 1 with no DC behind it has no degree of success: neutral pill, not «critical» */}
                                            {r.isCritSuccess && (
                                                <span className="gm-roll-crit-pill"><Icon name="sparkles" /> {naturalWithoutDegree(r) !== undefined ? t('gm.sessionNatN').replace('{n}', String(naturalWithoutDegree(r))) : t('gm.sessionCrit')}</span>
                                            )}
                                            {naturalWithoutDegree(r) === 1 ? (
                                                <span className="gm-roll-fail-pill"><Icon name="explosion" /> {t('gm.sessionNat1')}</span>
                                            ) : r.isCritFailure && (
                                                <span className="gm-roll-fail-pill"><Icon name="explosion" /> {t('gm.sessionFail')}</span>
                                            )}
                                            <strong className={`gm-roll-total ${isSecret ? 'secret' : 'public'}`}>= {r.total}</strong>
                                            <TypedExtras extras={r.typedExtras} language={language} />
                                        </div>
                                        <code className="gm-roll-formula" title={diceText}>{diceText}</code>

                                        {gm && isMonsterInitiativeRoll(r) && (
                                            <div className="gm-roll-choice">
                                                <MonsterRollChoice
                                                    isSecret={isSecret}
                                                    status={monsterRollStatus(r, entries, secretRollIds)}
                                                    onChoice={action => onMonsterRoll(r, action)}
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                            {rollsView.hidden > 0 && (
                                <button
                                    type="button"
                                    className="btn btn-ghost gm-rolls-more"
                                    onClick={() => setRollsLimit(limit => nextRollsLimit(limit, filteredRolls.length))}
                                >
                                    {t('gm.rollsShowMore')} ({nextRollsStep(rollsView.hidden)}/{rollsView.hidden})
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function MonsterRollChoice({ status, isSecret, onChoice }: { status: MonsterRollStatus; isSecret: boolean; onChoice: (action: 'show' | 'secret') => void }) {
    const { t } = useLanguage();
    if (status === 'table') return <span className="gm-roll-in-table"><Icon name="check" /> {t('gm.sessionInTable')}</span>;
    return (
        <div className="gm-panel-controls">
            <button
                type="button"
                className="btn btn-secondary gm-roll-choice-btn"
                onClick={() => onChoice('show')}
                title={t('gm.sessionAddToTableHint')}
            >
                <Icon name="plus" /> {t('gm.sessionAddToTable')}
            </button>
            {status !== 'secret' && (
                <button
                    type="button"
                    className="btn btn-ghost gm-roll-choice-btn gm-roll-keep-secret"
                    onClick={() => onChoice('secret')}
                    title={t('gm.sessionKeepSecretHint')}
                >
                    <Icon name="lock" /> {t('gm.sessionKeepSecret')}
                </button>
            )}
            {/* QA n257: said on screen, a title does not show on touch */}
            {isSecret && <p className="gm-roll-choice-note">{t('gm.sessionAddSecretNote')}</p>}
        </div>
    );
}
