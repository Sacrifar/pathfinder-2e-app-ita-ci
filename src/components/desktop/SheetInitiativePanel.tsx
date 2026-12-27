import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { capitalizeFirst, useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import type { Character } from '../../types/character';
import { activeSession, changeSession, clearSessionInitiative, isReportedMonsterEdit, saveManualOrder, tickCooldownsOnTurn, updateSessionMonsterConditions, updateSessionMonsterStats, updateSessionPlayerConditions, watchManualOrder, watchMembers, watchRolls, watchSession } from '../../services/gmSession';
import type { ActiveSession, Member, Session } from '../../services/gmSession';
import { reportSessionListenerFailure } from '../../services/sessionFeedback';
import { applyManualOrder, initiativeOrder, moveVisibleEntry, type InitiativeEntry, type SessionRoll } from '../../services/gmSessionLogic';
import { statblockStats } from '../../services/gmCombatantStats';
import { loadGMMonsters } from '../../utils/gmMonsterStorage';
import { useSessionTurns } from './useSessionTurns';
import { MonsterEditNotice } from './MonsterEditNotice';
import { shownEntryName } from '../../utils/sessionNames';
import { sessionMinionsByUid } from '../../utils/sessionMinionsRead';
import { InitiativeMinions } from './InitiativeMinions';
import { gmMinionHiding } from '../../utils/gmMinionHiding';
import { InitiativeMoveButtons } from './InitiativeMoveButtons';
import { CombatantHealthBadge } from './CombatantHealthBadge';
import { CombatantConditions } from './CombatantConditions';
import { readPlayerConditions } from '../../services/gmCombatantConditions';
import '../../styles/sheet-initiative.css';
import { SessionClosedNotice } from '../common/SessionClosedNotice';
import { ClearInitiativeControl } from './ClearInitiativeControl';

interface SheetInitiativePanelProps {
    character?: Character;
}

const POSITION_KEY = 'pf2e-sheet-init-pos';

function readPosition(): { x: number; y: number } | null {
    try {
        const saved = JSON.parse(localStorage.getItem(POSITION_KEY) || 'null') as { x: number; y: number } | null;
        return saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) ? saved : null;
    } catch {
        return null;
    }
}

function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(value, max));
}

/** Floating combat tracker showing initiative turn order of the active GM session on the character sheet. */
export function SheetInitiativePanel({ character: _character }: SheetInitiativePanelProps) {
    const { user } = useAuth();
    const { t, language } = useLanguage();
    // Stored names stay as written; only what is drawn is in the reader's language (sessionNames.ts)
    // A player's sheet without a name is published as '' (FL-A3)
    const nameOf = (e: InitiativeEntry) => (!e.isMonster && !e.name ? t('character.unnamed') : shownEntryName(e, language));
    const [active, setActive] = useState<ActiveSession | null>(activeSession);
    const [session, setSession] = useState<Session | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [rolls, setRolls] = useState<SessionRoll[]>([]);
    const [secretRolls, setSecretRolls] = useState<SessionRoll[]>([]);
    const [manualIds, setManualIds] = useState<string[]>([]);
    const [confirmClear, setConfirmClear] = useState<boolean>(false);
    const [writeFailed, setWriteFailed] = useState(false);
    // Senza rete Firestore tiene la scrittura in coda: qui si arriva solo se è rifiutata (svuota iniziativa, righe nascoste)
    const run = (work: Promise<unknown>) => {
        setWriteFailed(false);
        work.catch(e => {
            console.error('Session table operation failed', e);
            if (!isReportedMonsterEdit(e)) setWriteFailed(true);
        });
    };
    const clearInitiative = (code: string) => run(clearSessionInitiative(code));
    const [isMinimized, setIsMinimized] = useState<boolean>(() => {
        try {
            return localStorage.getItem('pf2e-sheet-init-min') !== 'false';
        } catch {
            return true;
        }
    });

    const setMinimized = (val: boolean) => {
        setIsMinimized(val);
        try { localStorage.setItem('pf2e-sheet-init-min', String(val)); } catch { /* storage unavailable: keep in-memory state only */ }
    };

    // Null means the default corner; a dragged position is kept per browser.
    const [position, setPosition] = useState<{ x: number; y: number } | null>(readPosition);
    const drag = useRef<{ offsetX: number; offsetY: number; moved: boolean } | null>(null);

    const dragStart = (event: ReactPointerEvent<HTMLSpanElement>) => {
        const aside = event.currentTarget.closest('aside');
        if (!aside) return;
        const rect = aside.getBoundingClientRect();
        drag.current = { offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
    };

    const dragMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
        const aside = event.currentTarget.closest('aside');
        if (!drag.current || !aside) return;
        drag.current.moved = true;
        setPosition({
            x: clamp(event.clientX - drag.current.offsetX, 0, window.innerWidth - aside.offsetWidth),
            y: clamp(event.clientY - drag.current.offsetY, 0, window.innerHeight - aside.offsetHeight),
        });
    };

    const dragEnd = (event: ReactPointerEvent<HTMLSpanElement>) => {
        const aside = event.currentTarget.closest('aside');
        const finished = drag.current;
        drag.current = null;
        if (!finished?.moved || !aside) return;
        const rect = aside.getBoundingClientRect();
        try { localStorage.setItem(POSITION_KEY, JSON.stringify({ x: rect.left, y: rect.top })); } catch { /* storage unavailable: position lasts until reload */ }
    };

    const resetPosition = () => {
        setPosition(null);
        try { localStorage.removeItem(POSITION_KEY); } catch { /* nothing stored */ }
    };

    const grip = <span
        className="sheet-initiative-grip"
        title={t('gm.sessionDragHint')}
        aria-label={t('gm.sessionDragHint')}
        onPointerDown={dragStart}
        onPointerMove={dragMove}
        onPointerUp={dragEnd}
        onPointerCancel={dragEnd}
        onDoubleClick={resetPosition}
    ><Icon name="drag" /></span>;
    const placement = position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : undefined;

    useEffect(() => {
        const update = () => setActive(activeSession());
        window.addEventListener('pf2e-session', update);
        update();
        return () => window.removeEventListener('pf2e-session', update);
    }, [user]);

    useEffect(() => {
        setSession(null);
        setMembers([]);
        setRolls([]);
        setSecretRolls([]);
        setManualIds([]);
        if (!active) return;
        const fail = (e: Error) => void reportSessionListenerFailure(active.code, e, 'Session initiative unavailable');
        const stops = [
            watchSession(active.code, setSession, fail),
            watchMembers(active.code, setMembers, fail),
            watchRolls(active.code, false, setRolls, fail),
            watchManualOrder(active.code, setManualIds, fail)
        ];
        if (active.gm) {
            stops.push(watchRolls(active.code, true, setSecretRolls, fail));
        }
        return () => stops.forEach(stop => stop());
    }, [active]);

    const allRolls = active?.gm ? [...rolls, ...secretRolls] : rolls;
    const order = applyManualOrder(initiativeOrder(members, allRolls, session?.monsters || [], session?.manualPlayerInitiatives, session?.initiativeClearedAt, session?.rolledPlayerInitiatives, session?.initiativeClearedAtServer), manualIds);
    const playerConditions = session ? readPlayerConditions(session, members.map(m => m.uid)) : {};
    const currentRound = session?.round || 1;
    const goToTurn = (turnId: string, round: number) => {
        if (!active || !session) return;
        run(changeSession(active.code, { currentTurn: turnId, round })
            .then(() => tickCooldownsOnTurn(active.code, session, turnId, round)));
    };
    const { handleNextTurn: handleAdvanceTurn, reminder } = useSessionTurns({
        entries: order, currentTurn: session?.currentTurn || '', currentRound, pendingTurn: session?.pendingTurn,
        manualIds, initiativeClearedAt: session?.initiativeClearedAt, gm: !!active?.gm, nameOf, onTurn: goToTurn,
        playerConditions,
        onConditions: (id, op) => active && run(updateSessionMonsterConditions(active.code, id, op)),
        onPlayerConditions: (uid, op) => active && run(updateSessionPlayerConditions(active.code, uid, op)),
        onStats: (id, op) => {
            if (!active) return;
            const source = order.find(e => e.id === id)?.monsterId;
            const defaults = statblockStats(loadGMMonsters().monsters.find(m => m.id === source));
            run(updateSessionMonsterStats(active.code, id, op, defaults));
        },
    });
    if (!active || !session) return null;
    const save = (ids: string[]) => {
        saveManualOrder(active.code, ids).catch(e => console.error('Initiative order not saved', e));
    };
    const minions = sessionMinionsByUid(members);
    const currentCombatant = order.find(e => e.id === session.currentTurn);

    // Current player's entry & initiative status
    const myUid = active.uid;
    const myEntry = order.find(e => e.id === myUid);
    const hasMyInitiative = (myEntry && myEntry.total > 0) || (session.manualPlayerInitiatives && session.manualPlayerInitiatives[myUid] !== undefined);
    const myCurrentTotal = myEntry?.total ?? 0;

    if (isMinimized) {
        return (
            <aside className="sheet-initiative sheet-initiative-minimized" aria-label={t('gm.sessionInitiative')} style={placement}>
                <div className="sheet-initiative-minimized-row">
                    {grip}
                    <button
                        type="button"
                        className={`sheet-initiative-toggle-btn${session.closed ? ' sheet-initiative-toggle-closed' : ''}`}
                        onClick={() => setMinimized(false)}
                        title={session.closed ? t('gm.sessionClosedNotice') : t('gm.sessionInitiative')}
                    >
                        <Icon name="swords" /> {t('gm.sessionRound')} {currentRound}
                        {currentCombatant ? <> · <Icon name="play" /> {nameOf(currentCombatant) || t('character.unnamed') || 'Avventuriero'}</> : ''}
                        {hasMyInitiative ? ` · ${myCurrentTotal}` : ''}
                        <span className="sheet-initiative-badge">{order.length}</span>
                        {/* QA #299: the closed table must show even when the panel is a pill */}
                        {session.closed && <span className="sheet-initiative-closed-tag">{t('gm.sessionClosedShort')}</span>}
                    </button>
                </div>
            </aside>
        );
    }

    return (
        <aside className="sheet-initiative" aria-label={t('gm.sessionInitiative')} style={placement}>
            <div className="sheet-initiative-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {grip}
                    <h2><Icon name="swords" /> {t('gm.sessionInitiative')}</h2>
                    <span className="sheet-initiative-round-pill">
                        {t('gm.sessionRound')} {currentRound}
                    </span>
                    {active.gm && (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                            <button
                                type="button"
                                style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', padding: '1px 5px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px' }}
                                disabled={currentRound <= 1}
                                onClick={() => changeSession(active.code, { round: Math.max(1, currentRound - 1) })}
                                title={t('l10n.prevRound')}
                            >
                                -
                            </button>
                            <button
                                type="button"
                                style={{ background: 'rgba(255,255,255,0.08)', border: 'none', color: '#fff', padding: '1px 5px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px' }}
                                onClick={() => changeSession(active.code, { round: currentRound + 1 })}
                                title={t('l10n.nextRound')}
                            >
                                +
                            </button>
                            {confirmClear ? (
                                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', marginLeft: '4px' }}>
                                    <button
                                        type="button"
                                        style={{ background: '#ef4444', border: 'none', color: '#fff', padding: '1px 5px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px', fontWeight: 'bold' }}
                                        onClick={() => {
                                            setConfirmClear(false);
                                            clearInitiative(active.code);
                                        }}
                                        title={t('l10n.confirmClear')}
                                        aria-label={t('l10n.confirmClear')}>
                                        <Icon name="check" />
                                    </button>
                                    <button
                                        type="button"
                                        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', padding: '1px 4px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px' }}
                                        onClick={() => setConfirmClear(false)}
                                        title={t('l10n.cancel')}
                                        aria-label={t('l10n.cancel')}>
                                        <Icon name="close" />
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', color: '#fca5a5', padding: '1px 6px', borderRadius: '3px', cursor: 'pointer', fontSize: '10px', marginLeft: '4px' }}
                                    onClick={() => setConfirmClear(true)}
                                    title={t('gm.clearInitiative')}
                                    aria-label={t('gm.clearInitiative')}>
                                    <Icon name="trash" />
                                </button>
                            )}
                        </div>
                    )}
                </div>
                <button
                    type="button"
                    className="sheet-initiative-min-btn"
                    onClick={() => setMinimized(true)}
                    title={t('l10n.minimize')}
                >
                    —
                </button>
            </div>

            <SessionClosedNotice closed={session.closed} />
            <MonsterEditNotice code={active.code} session={session} />
            {reminder}
            {writeFailed && <p role="alert" style={{ color: '#ef4444', margin: '0 0 8px', fontSize: '0.8125rem' }}>{t('gm.sessionError')}</p>}

            {order.length ? (
                <ol>
                    {order.map((e, i) => {
                        const isCurrent = e.id === session.currentTurn;
                        const isMe = e.id === active.uid;
                        return (
                            <li key={e.id} aria-current={isCurrent ? 'step' : undefined}>
                                <div className={`sheet-initiative-row ${isMe ? 'sheet-initiative-row-me' : ''} ${e.isMonster ? 'sheet-initiative-row-monster' : ''} ${e.isMonster && e.isNpc ? 'sheet-initiative-row-npc' : ''}`}>
                                    <span className="sheet-initiative-name">
                                        {isCurrent && <span className="sheet-initiative-turn"><Icon name="play" /> </span>}
                                        <strong>{nameOf(e) || t('character.unnamed') || 'Avventuriero'}</strong>: {e.total}
                                        {e.tiebreakFirst && <small title={t('gm.sessionTiebreakFirstHint')}> · {t('gm.sessionTiebreakFirst')}</small>}
                                        {isCurrent && (
                                            <span className="sheet-initiative-current-pill">
                                                {t('gm.sessionActiveTurn')}
                                            </span>
                                        )}
                                        {isMe && !isCurrent && (
                                            <span style={{ fontSize: '0.7rem', padding: '1px 5px', borderRadius: '3px', background: 'rgba(59, 130, 246, 0.2)', color: '#93c5fd', marginLeft: '4px' }}>
                                                {capitalizeFirst(t('mobileSheet.you'))}
                                            </span>
                                        )}
                                        {e.isMonster && !e.isNpc && (
                                            <span className="sheet-initiative-monster-tag">
                                                {t('gm.sessionMonsterTag')}
                                            </span>
                                        )}
                                        {e.isMonster && e.isNpc && <span className="sheet-initiative-npc-tag">{t('gm.npcTag')}</span>}
                                        {e.isMonster && <CombatantHealthBadge band={e.healthBand} />}
                                        {e.isMonster && <CombatantConditions name={nameOf(e)} conditions={e.conditions} />}
                                        {!e.isMonster && playerConditions[e.id] && <CombatantConditions name={nameOf(e)} conditions={playerConditions[e.id]} nextTurnReminder />}
                                    </span>
                                    <InitiativeMoveButtons
                                        index={i}
                                        count={order.length}
                                        onMove={delta => save(moveVisibleEntry(order, e.id, delta))}
                                    />
                                    {active.gm && isCurrent && (
                                        <button
                                            type="button"
                                            className="sheet-initiative-pass-turn-btn"
                                            title={t('gm.sessionNextTurn')}
                                            aria-label={t('gm.sessionNextTurn')}
                                            onClick={handleAdvanceTurn}
                                        >
                                            <Icon name="skip-forward" />
                                        </button>
                                    )}
                                    {active.gm && !isCurrent && (
                                        <button
                                            type="button"
                                            className="sheet-initiative-turn-btn"
                                            title={t('gm.sessionTurn')}
                                            aria-label={t('gm.sessionTurn')}
                                            onClick={() => goToTurn(e.id, currentRound)}
                                        >
                                            <Icon name="target" />
                                        </button>
                                    )}
                                </div>
                                {!e.isMonster && <InitiativeMinions minions={minions.get(e.id)} ownerId={e.id} owner={nameOf(e) || t('character.unnamed')} masterTurn={isCurrent} hiding={gmMinionHiding(active.gm, active.code, session, run)} />}
                            </li>
                        );
                    })}
                </ol>
            ) : (
                <p>{t('gm.sessionInitiativeEmpty')}</p>
            )}

            <div className="sheet-initiative-footer">
                {active.gm && order.length > 0 && (
                    <button
                        type="button"
                        className="btn btn-primary sheet-initiative-next-btn"
                        onClick={handleAdvanceTurn}
                    >
                        <Icon name="skip-forward" /> {t('gm.sessionNextTurn')}
                    </button>
                )}
                {manualIds.length > 0 && (
                    <button
                        type="button"
                        className="btn btn-ghost sheet-initiative-reset-btn"
                        onClick={() => save([])}
                    >
                        <Icon name="reset" /> {t('gm.sessionResetOrder')}
                    </button>
                )}
                {/* Senza GM lo scontro lo chiude un giocatore qualunque, con conferma */}
                {session.gmless && (order.length > 0 || currentRound > 1) && (
                    <ClearInitiativeControl onClear={() => clearInitiative(active.code)} />
                )}
            </div>
        </aside>
    );
}
