import { createRef, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../hooks/useLanguage';
import { Icon } from '../components/common/Icon';
import { useInitiativeRoll } from '../hooks/useInitiativeRoll';
import type { Character } from '../types/character';
import { statContext } from '../utils/defenseDCs';
import { calculateSkills, getPerceptionMod } from '../utils/sheetStats';
import { prepareStoredCharacter } from '../utils/prepareStoredCharacter';
import { saveSessionCharacter } from '../services/sessionGiftDelivery';
import { loadCharacters } from '../utils/characterStorage';
import { getSessionCharacterStats } from '../services/gmSessionCharacter';
import { memberNames } from '../utils/sessionPlayerNames';
import {
    activeSession,
    cancelPendingEntry,
    isReportedMonsterEdit,
    createSession,
    discardMissingGmless,
    joinSession,
    joinSessionAsGM,
    leaveSession,
    watchSession,
    watchMembers,
    watchRolls,
    watchManualOrder,
    saveManualOrder,
} from '../services/gmSession';
import { reportSessionListenerFailure, sessionErrorKey } from '../services/sessionFeedback';
import type { Session, Member, SessionRoll } from '../services/gmSession';
import {
    applyManualOrder,
    initiativeOrder,
    moveVisibleEntry,
    visibleRolls
} from '../services/gmSessionLogic';
import { SharedInitiativeTable } from '../components/desktop/SharedInitiativeTable';
import { sessionMinionsByUid } from '../utils/sessionMinionsRead';
import { GMSessionManager } from '../components/desktop/GMSessionManager';
import { DeleteSessionControl } from '../components/desktop/DeleteSessionControl';
import { useDeletionStatus } from '../services/gmSessionDeletionStatus';
import { useClipboardCopy } from '../hooks/useClipboardCopy';
import { useSessionEntry } from '../hooks/useSessionEntry';
import { SessionAlert } from '../components/common/SessionAlert';
import { lastSessionCodeSlot } from '../utils/sessionMemberStorage';
import { dismissGmless, pendingGmless, watchPendingGmless } from '../services/pendingGmless';
import '../styles/gm-session.css';
import { SessionClosedNotice } from '../components/common/SessionClosedNotice';

function watchCharacters(refresh: () => void) {
    window.addEventListener('pf2e-characters-changed', refresh);
    window.addEventListener('storage', refresh);
    return () => {
        window.removeEventListener('pf2e-characters-changed', refresh);
        window.removeEventListener('storage', refresh);
    };
}

// This lazy page is under GameDataGate. Only prepare the sheet linked to this member.
function JoinInitiative({ stored }: { stored: Character }) {
    const { t } = useLanguage();
    const { character, perception, skills } = useMemo(() => {
        const character = prepareStoredCharacter(stored);
        const { penalties, armor } = statContext(character);
        return { character, perception: getPerceptionMod(character, penalties), skills: calculateSkills(character, penalties, armor) };
    }, [stored]);
    const initiative = useInitiativeRoll(character, perception, skills, saveSessionCharacter);
    return <button type="button" className="btn btn-secondary" disabled={!initiative.canRoll} onClick={initiative.roll}>
        <Icon name="dice-d20" /> {t('gm.sessionInitiative')}
    </button>;
}

// A pending request can outlive the page and find it mounted again on return.
const sessionPage = createRef<HTMLElement>();
const pageVisible = () => !!sessionPage.current;

export function GMSessionPage() {
    const location = useLocation();
    const { user, login, loading: authLoading } = useAuth();
    const { t } = useLanguage();

    const [activeTab, setActiveTab] = useState<'player' | 'gm'>(
        location.pathname.startsWith('/gm') ? 'gm' : 'player'
    );
    const [storedActive, setActive] = useState(activeSession);
    const active = storedActive?.uid === user?.uid ? storedActive : null;

    const [session, setSession] = useState<Session | null>(null);
    const [members, setMembers] = useState<Member[]>([]);
    const [rolls, setRolls] = useState<SessionRoll[]>([]);
    const [manualIds, setManualIds] = useState<string[]>([]);

    const rawInvite = new URLSearchParams(location.search).get('code') ?? '';
    const invite = /^[a-fA-F0-9]{8}$/.test(rawInvite) ? rawInvite.toUpperCase() : '';
    const savedCode = useSyncExternalStore(watchPendingGmless, () => active ? '' : pendingGmless(user?.uid), () => '');
    const [typedCode, setCode] = useState<string>();
    const code = typedCode ?? (invite || savedCode);
    useEffect(() => { setCode(undefined); }, [invite, user?.uid]);
    const [gmCode, setGmCode] = useState('');
    /** The complete code typed in the GM tab, and whether its session is being deleted right now */
    const typedGmCode = /^[A-F0-9]{8}$/.test(gmCode) ? gmCode : undefined;
    const deletingTyped = useDeletionStatus(typedGmCode)?.running === true;
    const [characterId, setCharacterId] = useState('');
    const entry = useSessionEntry();
    useEffect(() => {
        if (savedCode && user && !entry.busy) void discardMissingGmless(user.uid, savedCode);
    }, [savedCode, user, entry.busy]);
    const [error, setError] = useState<ReturnType<typeof sessionErrorKey> | 'gm.sessionJoinFailed' | { created: string } | false>(false);
    const [copyState, copyCode] = useClipboardCopy();
    const changeChoice = () => {
        // The pending request can come from the menu or a previous visit to this page.
        cancelPendingEntry();
        setError(false);
    };
    const entryError = error && (typeof error === 'string' || error.created === savedCode)
        ? <SessionAlert>{typeof error === 'string' ? t(error) : t('gm.sessionCreatedJoinFailed').replace('{code}', error.created)}</SessionAlert>
        : null;

    const characters = useSyncExternalStore(watchCharacters, loadCharacters);

    // Auto-select first character for player if available
    useEffect(() => {
        if (!characterId && characters.length > 0) {
            setCharacterId(characters[0].id);
        }
    }, [characters, characterId]);

    const run = (work: Promise<unknown>, action?: 'join') => {
        setError(false);
        void work.catch(err => {
            console.error('GM Session operation failed:', err);
            if (isReportedMonsterEdit(err)) return;
            const key = sessionErrorKey(err);
            setError(action === 'join' && key === 'gm.sessionError' && err?.code === 'permission-denied'
                ? 'gm.sessionJoinFailed' : key);
        });
    };

    useEffect(() => {
        const update = () => setActive(activeSession());
        window.addEventListener('pf2e-session', update);
        update();
        return () => window.removeEventListener('pf2e-session', update);
    }, [user]);

    useEffect(() => {
        setError(false);
        setSession(null);
        setMembers([]);
        setRolls([]);
        setManualIds([]);
        if (!active) return;
        const fail = (err: unknown) => {
            void reportSessionListenerFailure(active.code, err, 'Session listener error:', () => setError('gm.sessionError'));
        };
        // A listener that delivers data again clears a banner left by an earlier failure.
        const live = <T,>(next: (value: T) => void) => (value: T) => { setError(false); next(value); };
        const stops = [
            watchSession(active.code, live(setSession), fail),
            watchMembers(active.code, live(setMembers), fail),
            watchRolls(active.code, false, live(setRolls), fail),
            watchManualOrder(active.code, live(setManualIds), fail)
        ];
        return () => stops.forEach(stop => stop());
    }, [active]);

    const sorted = applyManualOrder(initiativeOrder(members, rolls, session?.monsters || [], session?.manualPlayerInitiatives, session?.initiativeClearedAt, session?.rolledPlayerInitiatives, session?.initiativeClearedAtServer), manualIds);
    const moveEntry = (id: string, delta: -1 | 1) => run(saveManualOrder(active!.code, moveVisibleEntry(sorted, id, delta)));
    const resetOrder = () => run(saveManualOrder(active!.code, []));


    const buildMember = (): Member | null => {
        if (!user || !characterId) return null;
        const c = characters.find(c => c.id === characterId);
        if (!c) return null;
        return {
            uid: user.uid,
            characterId: c.id,
            ...getSessionCharacterStats(c),
            ...memberNames(user.uid, c.name, user.displayName),
            connected: true
        };
    };

    const handlePlayerJoin = () => {
        const member = buildMember();
        if (!member) return;
        run(entry.start('join', () => joinSession(code, member, pageVisible)), 'join');
    };

    /** The creator joins their own gmless session as a regular member. */
    const handleCreateGmless = () => {
        const member = buildMember();
        if (!member) return;
        run(entry.start('create', async () => {
            const created = await createSession({ gmless: true });
            try {
                await joinSession(created, member, pageVisible);
            } catch (err) {
                if (sessionErrorKey(err) === 'mobileSheet.session.error') throw err;
                console.error('GM Session operation failed:', err);
                setError({ created });
            }
        }));
    };

    const handleCopyCode = () => {
        if (active?.code) copyCode(active.code);
    };

    const recentCode = lastSessionCodeSlot(user?.uid).read();
    const myMember = members.find(m => m.uid === user?.uid);
    // FL-F2: «Apri scheda» only towards a character that is on this device (the same lookup as the sheet's 404). Members not arrived yet: no
    // button and no notice; character deleted: a notice and the choice of another character (same session and code, like «Use this sheet»)
    const linkedCharacter = myMember && characters.find(c => c.id === myMember.characterId);
    const linkedCharacterMissing = !!myMember && !linkedCharacter;
    const handleSwitchCharacter = () => {
        const member = buildMember();
        if (!member || !active) return;
        run(joinSession(active.code, member));
    };

    return (
        <main className="gm-session" ref={sessionPage}>
            <div className="gm-header-flex">
                <h1>{t('gm.session')}</h1>
                <Link to="/gm/monsters" className="btn btn-secondary">
                    <Icon name="crown" /> {t('gm.title')}
                </Link>
            </div>

            {active && invite && invite !== active.code && (
                <p className="gm-card-desc" role="status">{t('gm.otherTableInvite').replace('{code}', invite)}</p>
            )}
            {!user && authLoading ? (
                <div className="gm-session-card" role="status" aria-live="polite"><p className="gm-card-desc">{t('gm.authLoading')}</p></div>
            ) : !user ? (
                <div className="gm-session-card">
                    <p className="gm-card-desc">{t('gm.playerJoinDesc')}</p>
                    <button className="btn btn-primary gm-btn-large" onClick={() => run(login())}>
                        {t('gm.sessionLogin')}
                    </button>
                </div>
            ) : !active ? (
                <>
                    {/* Mode Navigation Tabs */}
                    <div className="gm-tab-header">
                        <button
                            type="button"
                            className={`gm-tab-btn ${activeTab === 'player' ? 'active' : ''}`}
                            onClick={() => setActiveTab('player')}
                        >
                            <Icon name="player" /> {t('gm.tabPlayer')}
                        </button>
                        <button
                            type="button"
                            className={`gm-tab-btn ${activeTab === 'gm' ? 'active' : ''}`}
                            onClick={() => setActiveTab('gm')}
                        >
                            <Icon name="crown" /> {t('gm.tabGM')}
                        </button>
                    </div>

                    {/* Tab 1: Player Join Form */}
                    {activeTab === 'player' && (
                        <div className="gm-session-card">
                            <h2><Icon name="player" /> {t('gm.tabPlayer')}</h2>
                            <p className="gm-card-desc">{t('gm.playerJoinDesc')}</p>
                            {savedCode && (
                                <div className="gm-actions-row" role="status">
                                    <span>{t('gm.pendingGmless')}</span>
                                    <strong className="gm-code-badge">{savedCode}</strong>
                                    {code !== savedCode && <button type="button" className="btn btn-secondary" disabled={entry.busy}
                                        onClick={() => { changeChoice(); setCode(savedCode); }}>{t('gm.useCode')}</button>}
                                    <button type="button" className="btn btn-ghost" onClick={() => {
                                        dismissGmless(user.uid, savedCode);
                                        if (code === savedCode) setCode('');
                                        setError(false);
                                    }}>{t('gm.discardCode')}</button>
                                </div>
                            )}

                            {characters.length === 0 ? (
                                <div className="gm-no-characters-alert">
                                    <p><Icon name="warning" /> {t('gm.noCharactersAlert')}</p>
                                    <div className="gm-actions-row">
                                        <Link to="/sheet" className="btn btn-primary">
                                            <Icon name="plus" /> {t('gm.createCharacterFirst')}
                                        </Link>
                                        <Link to="/characters" className="btn btn-secondary">
                                            <Icon name="group" /> {t('gm.myCharacters')}
                                        </Link>
                                    </div>
                                </div>
                            ) : (
                                <div className="gm-join-form">
                                    <div className="gm-form-group">
                                        <label className="gm-form-label">
                                            {t('gm.sessionCode')}
                                            <input
                                                value={code}
                                                disabled={entry.busy}
                                                maxLength={8}
                                                placeholder={t('l10n.sessionCodeExample')}
                                                className="gm-code-input"
                                                onChange={e => { changeChoice(); setCode(e.target.value.toUpperCase()); }}
                                            />
                                        </label>
                                    </div>

                                    <div className="gm-form-group">
                                        <label className="gm-form-label">
                                            {t('gm.selectCharacterPrompt')}
                                            <select
                                                value={characterId}
                                                disabled={entry.busy}
                                                onChange={e => { changeChoice(); setCharacterId(e.target.value); }}
                                                style={{ padding: '8px 12px', fontSize: '1rem', borderRadius: '6px' }}
                                            >
                                                {characters.map(c => (
                                                    <option key={c.id} value={c.id}>
                                                        {c.name?.trim() || t('character.unnamed')} ({t('gm.level')} {c.level})
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    </div>

                                    <div className="gm-actions-row">
                                        <button
                                            type="button"
                                            className="btn btn-primary gm-btn-large"
                                            disabled={entry.busy || !characterId || !/^[A-F0-9]{8}$/.test(code)}
                                            onClick={handlePlayerJoin}
                                        >
                                            <Icon name="rocket" /> {t(entry.pending === 'join' ? 'gm.sessionJoining' : 'gm.sessionJoin')}
                                        </button>
                                        {entry.lastAction === 'join' && entryError}
                                        <button
                                            type="button"
                                            className="btn btn-secondary gm-btn-large"
                                            disabled={entry.busy || !characterId}
                                            onClick={handleCreateGmless}
                                        >
                                            <Icon name="sparkles" /> {t(entry.pending === 'create' ? 'gm.sessionCreating' : 'gm.gmlessCreate')}
                                        </button>
                                        {entry.lastAction === 'create' && entryError}
                                        <p className="gm-card-desc" style={{ margin: 0 }}>{t('gm.gmlessDesc')}</p>
                                    </div>
                                </div>
                            )}

                            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                                <button
                                    type="button"
                                    className="btn btn-ghost gm-switch-role"
                                    style={{ color: '#9ca3af', cursor: 'pointer', fontSize: '0.9rem' }}
                                    onClick={() => setActiveTab('gm')}
                                >
                                    <Icon name="crown" /> {t('gm.imGm')} <Icon name="arrow-right" />
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Tab 2: GM Controls */}
                    {activeTab === 'gm' && (
                        <div className="gm-session-card">
                            <h2><Icon name="crown" /> {t('gm.tabGM')}</h2>
                            <p className="gm-card-desc">{t('gm.gmDesc')}</p>

                            <div style={{ marginBottom: '24px' }}>
                                <button
                                    type="button"
                                    className="btn btn-primary gm-btn-large"
                                    disabled={entry.busy || deletingTyped}
                                    onClick={() => run(entry.start('createGM', () => createSession()))}
                                >
                                    <Icon name="sparkles" /> {t(entry.pending === 'createGM' ? 'gm.sessionCreating' : 'gm.sessionCreate')}
                                </button>
                                {entry.lastAction === 'createGM' && entryError}
                            </div>

                            <hr className="gm-section-divider" />

                            <h3>{t('gm.reenterGM')}</h3>
                            {recentCode && (
                                <p className="gm-recent-session" style={{ margin: '12px 0' }}>
                                    {t('gm.recentSession')}: <strong className="gm-code-badge">{recentCode}</strong>{' '}
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        style={{ padding: '4px 10px', fontSize: '0.85rem' }}
                                        disabled={entry.busy || deletingTyped}
                                        onClick={() => { changeChoice(); setGmCode(recentCode); }}
                                    >
                                        {t('gm.useCode')}
                                    </button>
                                </p>
                            )}

                            <div className="gm-join-form" style={{ marginTop: '12px' }}>
                                <label className="gm-form-label">
                                    {t('gm.sessionCode')}
                                    <input
                                        value={gmCode}
                                        maxLength={8}
                                        placeholder={t('l10n.sessionCode8')}
                                        className="gm-code-input"
                                        disabled={entry.busy || deletingTyped}
                                        onChange={e => { changeChoice(); setGmCode(e.target.value.toUpperCase()); }}
                                    />
                                </label>
                                <button
                                    type="button"
                                    className="btn btn-secondary gm-btn-large"
                                    disabled={entry.busy || !typedGmCode || deletingTyped}
                                    onClick={() => run(entry.start('joinGM', () => joinSessionAsGM(gmCode)))}
                                >
                                    <Icon name="crown" /> {t(entry.pending === 'joinGM' ? 'gm.sessionJoining' : 'gm.sessionJoinGM')}
                                </button>
                                {entry.lastAction === 'joinGM' && entryError}
                                {/* A closed table the GM already left is deleted by its code, without reopening it */}
                                <DeleteSessionControl className="btn btn-secondary gm-btn-large" code={entry.busy ? undefined : typedGmCode} onDeleted={done => setGmCode(current => (current === done ? '' : current))} />
                            </div>

                            <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                                <button
                                    type="button"
                                    className="btn btn-ghost gm-player-link"
                                    style={{ color: '#9ca3af', cursor: 'pointer', fontSize: '0.9rem' }}
                                    onClick={() => setActiveTab('player')}
                                >
                                    <Icon name="player" /> {t('gm.imPlayer')} <Icon name="arrow-right" />
                                </button>
                            </div>
                        </div>
                    )}
                </>
            ) : !active.gm ? (
                /* Player Connected View */
                <>
                    <div className="gm-player-connected-card">
                        <div className="gm-player-connected-header">
                            <div>
                                <span style={{ color: '#10b981', fontWeight: 'bold', fontSize: '1.1rem' }}>
                                    <Icon name="online" /> {t('gm.connectedAs')}: {user.displayName || user.email}
                                </span>
                                <div style={{ marginTop: '6px', fontSize: '1rem', color: '#e5e7eb' }}>
                                    <Icon name="user" /> {myMember?.characterName || t('character.unnamed')}
                                </div>
                            </div>

                            <div className="gm-code-actions">
                                <span className="gm-code-badge">{active.code}</span>
                                <button
                                    type="button"
                                    className="btn btn-secondary"
                                    style={{ padding: '6px 12px', fontSize: '0.85rem' }}
                                    onClick={handleCopyCode}
                                >
                                    <Icon name="copy" /> <span aria-live="polite">{copyState === 'done' ? t('gm.sessionCodeCopied') : copyState === 'failed' ? t('gm.copyFailed') : t('gm.copyCode')}</span>
                                </button>
                            </div>
                        </div>

                        {linkedCharacterMissing && (
                            <div className="gm-character-missing" role="status">
                                <p className="gm-card-desc"><Icon name="warning" /> {t('gm.sessionCharacterMissing')}</p>
                                {characters.length > 0 && (
                                    <div className="gm-actions-row">
                                        <select
                                            value={characterId}
                                            aria-label={t('gm.selectCharacterPrompt')}
                                            onChange={e => setCharacterId(e.target.value)}
                                        >
                                            {characters.map(c => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name?.trim() || t('character.unnamed')} ({t('gm.level')} {c.level})
                                                </option>
                                            ))}
                                        </select>
                                        <button type="button" className="btn btn-primary" disabled={!characterId} onClick={handleSwitchCharacter}>
                                            {t('gm.sessionUseCharacter')}
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="gm-actions-row">
                            {linkedCharacter && (
                                <Link
                                    to={`/sheet/${myMember?.characterId}`}
                                    className="btn btn-primary gm-btn-sheet"
                                >
                                    <Icon name="scroll" /> {t('gm.sessionSheet')}
                                </Link>
                            )}
                            {linkedCharacter && <JoinInitiative stored={linkedCharacter} />}
                            <button
                                type="button"
                                className="btn btn-secondary"
                                title={t('gm.disconnectHint')}
                                onClick={() => run(leaveSession())}
                            >
                                <Icon name="logout" /> {t('gm.disconnect')}
                            </button>
                        </div>
                    </div>

                    <SessionClosedNotice closed={session?.closed} />
                    {session && (
                        <>
                            <h2>{t('gm.sessionInitiative')}</h2>
                            <SharedInitiativeTable
                                code={active.code}
                                session={session}
                                entries={sorted}
                                rolls={visibleRolls(rolls, false, session.showRolls, session.hiddenPlayers, session.rollsClearedAt, session.rollsClearedAtServer)}
                                manualOrder={manualIds.length > 0}
                                manualIds={manualIds}
                                onMove={moveEntry}
                                onResetOrder={resetOrder}
                                run={run}
                                minions={sessionMinionsByUid(members)}
                            />
                        </>
                    )}
                </>
            ) : (
                /* GM Connected View */
                <>
                    <div className="gm-gm-banner">
                        <span className="gm-gm-banner-text">
                            <Icon name="crown" /> {t('gm.title')}: {t('gm.panelBanner')}
                        </span>
                        <Link to="/gm/monsters" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '0.9rem' }}>
                            <Icon name="monster" /> {t('gm.openFullGMPanel')} <Icon name="arrow-right" />
                        </Link>
                    </div>

                    <GMSessionManager />
                </>
            )}

            {(active || !user) && typeof error === 'string' && <p role="alert" className="gm-confirm-text">{t(error)}</p>}
        </main>
    );
}
