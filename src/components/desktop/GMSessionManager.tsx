import '../../styles/gm-session.css';
import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { GM_MONSTERS_KEY, loadGMMonsters, type GMMonster } from '../../utils/gmMonsterStorage';
import { listenGMArchive } from '../../utils/gmArchiveEditor';
import { GM_MONSTERS_SYNCED_EVENT } from '../../utils/gmMonsterSync';
import { syncGMMonstersThrottled } from '../../services/gmMonstersCloud';
import {
    activeSession,
    isReportedMonsterEdit,
    createSession,
    joinSessionAsGM,
    leaveSession,
    closeSession,
    reopenSession,
    removeSessionMember,
    changeSession,
    keepSessionMonsterRollSecret,
    updateSessionMonsterInitiative,
    updateSessionPlayerInitiative,
    addSessionMonsterCopies,
    renameSessionMonster,
    updateSessionMonsterStats,
    sendSessionEffectGift,
    sendSessionGift,
    sendSessionCoinGiftsWithIds,
    tickCooldownsOnTurn,
    updateSessionMonsterConditions,
    updateSessionPlayerConditions,
    setSessionMonsterHealthVisibility,
    setSessionCombatantHealthHidden,
    setSessionCombatantNpc,
    seedStatblockHealthBands,
    showSessionMonsterRoll,
    removeSessionMonster,
    addSessionMonster,
    watchMonsterStatsLocalOnly,
    watchSession,
    watchMembers,
    watchRolls,
    watchManualOrder,
    saveManualOrder,
    rollSessionMonster,
    clearSessionInitiative,
    clearSessionRolls,
} from '../../services/gmSession';
import { reportSessionListenerFailure, sessionErrorKey } from '../../services/sessionFeedback';
import { useSessionEntry } from '../../hooks/useSessionEntry';
import { SessionAlert } from '../common/SessionAlert';
import type { Session, Member, SessionRoll } from '../../services/gmSession';
import { shownEntryName, writtenMonsterName } from '../../utils/sessionNames';
import { sessionMinionsByUid } from '../../utils/sessionMinionsRead';
import { gmMinionHiding } from '../../utils/gmMinionHiding';
import { defaultGroupSkill, groupInitiativeModifier, groupInitiativeSkillOptions, monsterCheckFormula, normalizeGroupSkill } from '../../services/gmSessionMonsterRolls';
import { dcNoteText } from '../../utils/defenseDCNoteText';
import { isStealthInitiative, memberPerceptionDc, perceptionDc, stealthOutcomes, type StealthCombatant } from '../../services/gmStealthDetection';
import { getInitiativeSkillName } from '../../utils/initiativeSkill';
import { lastSessionCodeSlot } from '../../utils/sessionMemberStorage';
import { playerNames } from '../../utils/sessionPlayerNames';
import { buildGroupInitiativeRoll, selectedMonsterGroups } from '../../services/gmGroupInitiative';
import type { GroupInitiativeGroup } from '../../types/dice';
import {
    applyManualOrder,
    clampMonsterCopies,
    initiativeOrder,
    moveVisibleEntry,
    visibleRolls
} from '../../services/gmSessionLogic';
import { localizedClassDcName } from '../../utils/classDcName';
import { isMemberOnline, nextOpenStrip, playersSummary, readOpenStrip, writeOpenStrip, type StripPanelId } from '../../utils/gmCombatStrip';
import { SessionPanel } from './SessionPanel';
import { MonsterEditNotice } from './MonsterEditNotice';
import { GMCopyButton } from './GMCopyButton';
import { statblockStats, withStatblockDefaults } from '../../services/gmCombatantStats';
import { readPlayerConditions } from '../../services/gmCombatantConditions';
import { GMItemLibrary } from './GMItemLibrary';
import { GMTreasurePanel } from './GMTreasurePanel';
import { GMEncounterDifficulty } from './GMEncounterDifficulty';
import { GMEncounterLibrary } from './GMEncounterLibrary';
import { GMEncounterNotes } from './GMEncounterNotes';
import { GMAddCreaturePopover } from './GMAddCreaturePopover';
import { GMEffectApplyPopover } from './GMEffectApplyPopover';
import { DeleteSessionControl } from './DeleteSessionControl';
import { useDeletionStatus } from '../../services/gmSessionDeletionStatus';

export interface GMSessionManagerProps {
    selectedMonsterId?: string;
    onSelectMonster?: (id: string) => void;
    /** F6 L17-6b. A recharge chip of the tracker was clicked: show the stat block of that monster for that table row. */
    onOpenCombatant?: (monsterId: string, rowId: string) => void;
    /**
     * Element of the page header where the controls of the active session (code, copy, link, disconnect) are mounted.
     * `undefined` = no header slot, the controls stay in the card at the top of the column; `null` = slot not mounted yet.
     */
    headerSlot?: HTMLElement | null;
}

export interface GMMemberIconActionsProps {
    /** Character (or player) name, spelled out in the labels of the icon buttons and in the removal question */
    name: string;
    giftDisabled: boolean;
    confirmingRemoval: boolean;
    onGift: () => void;
    onAskRemoval: () => void;
    onConfirmRemoval: () => void;
    onCancelRemoval: () => void;
}

/**
 * F6 L16-6: «Give item» and «Remove from session» of a player row as icon-only buttons (aria-label and title carry the text and the
 * character name; 40 px touch area from the CSS). The removal still asks for confirmation.
 */
export function GMMemberIconActions({ name, giftDisabled, confirmingRemoval, onGift, onAskRemoval, onConfirmRemoval, onCancelRemoval }: GMMemberIconActionsProps) {
    const { t } = useLanguage();
    const giftLabel = `${t('gm.giveItem')}: ${name}`;
    const removeLabel = `${t('gm.removePlayer')}: ${name}`;
    return (
        <>
            <button type="button" className="btn btn-secondary gm-member-btn gm-member-icon-btn" aria-label={giftLabel} title={giftLabel} disabled={giftDisabled} onClick={onGift}>
                <Icon name="gift" />
            </button>
            {confirmingRemoval ? (
                <div role="alertdialog" aria-label={t('gm.removePlayer')} className="gm-member-remove-confirm">
                    <span className="gm-member-remove-text">{name}: {t('gm.removePlayerConfirm')}</span>
                    <button type="button" className="btn btn-danger gm-member-btn" onClick={onConfirmRemoval}>{t('gm.removePlayerYes')}</button>
                    <button type="button" className="btn btn-secondary gm-member-btn" onClick={onCancelRemoval}>{t('actions.cancel')}</button>
                </div>
            ) : (
                <button type="button" className="btn btn-secondary gm-member-btn gm-member-icon-btn" aria-label={removeLabel} title={removeLabel} onClick={onAskRemoval}>
                    <Icon name="trash" />
                </button>
            )}
        </>
    );
}

export function GMSessionManager({ selectedMonsterId, onSelectMonster, onOpenCombatant, headerSlot }: GMSessionManagerProps) {
    const { user, login, loading: authLoading } = useAuth();
    const { t, language } = useLanguage();
    const dice = useDiceRoller();

    const [storedActive, setActive] = useState(activeSession);
    const active = storedActive?.uid === user?.uid && storedActive?.gm ? storedActive : null;

    const [session, setSession] = useState<Session | null>(null);
    const [statsLocalOnly, setStatsLocalOnly] = useState(false);
    const [members, setMembers] = useState<Member[]>([]);
    const [rolls, setRolls] = useState<SessionRoll[]>([]);
    const [secret, setSecret] = useState<SessionRoll[]>([]);
    const [manualIds, setManualIds] = useState<string[]>([]);

    const [gmCodeInput, setGmCodeInput] = useState('');
    const [error, setError] = useState<ReturnType<typeof sessionErrorKey> | false>(false);
    const entry = useSessionEntry();

    const [now, setNow] = useState(Date.now);
    const [giftMember, setGiftMember] = useState<Member | null>(null);
    const [removeCandidate, setRemoveCandidate] = useState<string | null>(null);
    const [tab, setTab] = useState<'session' | 'library' | 'encounters' | 'treasure'>('session');
    /** Delivery confirmation of a gift started from a player row; it lasts until the GM leaves the Session tab */
    const [giftSent, setGiftSent] = useState(false);
    useEffect(() => { if (tab !== 'session') setGiftSent(false); }, [tab]);
    /** F6 L11: sale a ogni incontro avviato, cosi' il riquadro della difficolta' rilegge i pericoli appena salvati. */
    const [encounterStarts, setEncounterStarts] = useState(0);
    // Monster combatants selected for the group initiative (the GM picks them row by row)
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [confirmClose, setConfirmClose] = useState(false);
    /** The code typed to re-enter or delete a session, once it is complete */
    const typedCode = /^[A-F0-9]{8}$/.test(gmCodeInput) ? gmCodeInput : undefined;
    const deletingTyped = useDeletionStatus(typedCode)?.running === true;
    const deletionRunning = useDeletionStatus(active?.code)?.running === true;
    /** The table is being deleted (by this device now, or left half done): nothing of it is offered but finishing */
    const goingAway = deletionRunning || session?.deleting === true;
    /** Skill the GM picked for the group throw; null = not chosen yet (then the preselected one applies) */
    const [groupSkillChoice, setGroupSkillChoice] = useState<string | null>(null);
    // F6 L16-4: fisarmonica aperta della striscia (una sola, ricordata), riassunto della difficolta', menu «⋯» dell'iniziativa
    const [openStrip, setOpenStrip] = useState<StripPanelId | null>(() => readOpenStrip());
    const [difficultyText, setDifficultyText] = useState<string | null>(null);
    const [toolsOpen, setToolsOpen] = useState(false);
    const [confirmClear, setConfirmClear] = useState(false);
    const stripRef = useRef<HTMLDivElement>(null);
    const toolsRef = useRef<HTMLDivElement>(null);

    useEffect(() => writeOpenStrip(openStrip), [openStrip]);
    useEffect(() => { if (!toolsOpen) setConfirmClear(false); }, [toolsOpen]);
    // Esc o clic fuori chiudono il menu (prima) e la fisarmonica aperta; il fuoco torna al pulsante che li ha aperti
    useEffect(() => {
        if (!openStrip && !toolsOpen) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key !== 'Escape') return;
            if (toolsOpen) {
                setToolsOpen(false);
                document.getElementById('gm-tools-btn')?.focus();
            } else if (openStrip) {
                setOpenStrip(null);
                document.getElementById(`gm-strip-btn-${openStrip}`)?.focus();
            }
        };
        const onPointer = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (toolsOpen && target && !toolsRef.current?.contains(target)) setToolsOpen(false);
            if (openStrip && target && !stripRef.current?.contains(target)) setOpenStrip(null);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointer);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointer);
        };
    }, [openStrip, toolsOpen]);

    useEffect(() => {
        const timer = window.setInterval(() => setNow(Date.now()), 15000);
        return () => clearInterval(timer);
    }, []);

    // The Bestiary is read from the local copy; a cloud sync (monsters made in another browser) refreshes it.
    const [, setMonstersVersion] = useState(0);
    useEffect(() => {
        const refresh = () => setMonstersVersion(v => v + 1);
        const stop = listenGMArchive(GM_MONSTERS_KEY, GM_MONSTERS_SYNCED_EVENT, refresh);
        if (user) void syncGMMonstersThrottled();
        return stop;
    }, [user]);
    const monsters = loadGMMonsters().monsters;
    // Monsters of the bestiary made by hand (no publication): the tracker never translates their names (sessionNames.ts)
    const handMadeMonsterIds = new Set(monsters.filter(m => !m.source?.trim()).map(m => m.id));
    // The name drawn for a combatant; the stored name (and every write) stays as written
    // A player's sheet without a name is published as '' (FL-A3)
    const shownName = (entry: { name: string; isMonster?: boolean; monsterId?: string }) => (!entry.isMonster && !entry.name ? t('character.player') : shownEntryName(entry, language, handMadeMonsterIds));

    /** Runs a session write; resolves true when it succeeded, false when it failed (the error banner is shown). */
    const run = (work: Promise<unknown>): Promise<boolean> => {
        setError(false);
        return work.then(() => true, err => {
            console.error('GM Session operation failed:', err);
            if (!isReportedMonsterEdit(err)) setError(sessionErrorKey(err));
            return false;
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
        setSecret([]);
        setManualIds([]);
        setGiftMember(null);
        setGiftSent(false);
        if (!active) return;
        const fail = (err: unknown) => {
            void reportSessionListenerFailure(active.code, err, 'Session listener error:', () => setError('gm.sessionError'));
        };
        const stops = [
            watchSession(active.code, setSession, fail),
            watchMembers(active.code, setMembers, fail),
            watchRolls(active.code, false, setRolls, fail),
            watchRolls(active.code, true, setSecret, fail),
            watchManualOrder(active.code, setManualIds, fail),
            watchMonsterStatsLocalOnly(active.code, setStatsLocalOnly)
        ];
        return () => stops.forEach(stop => stop());
    }, [active]);

    // F6 L3: with the health switch on, a bestiary monster with no stored hit points gets its band from the statblock
    // (a no-op while every monster already has its values: the service writes only what is missing)
    const seedAttempt = useRef('');
    useEffect(() => {
        if (!active || !session?.showMonsterHealth || session.deleting) { seedAttempt.current = ''; return; }
        if (session.monsterEditPending) return;
        const defaultsFor = (entry: { monsterId?: string }) => statblockStats(monsters.find(m => m.id === entry.monsterId));
        const missing = (session.monsters || []).filter(m => m.isMonster && m.monsterId && !m.hp && !m.healthHidden && defaultsFor(m).hp);
        // A refusal must not cause an effect loop or disable seeding for later arrivals.
        const key = JSON.stringify([active.code, ...missing.map(m => m.id)]);
        if (seedAttempt.current === key) return;
        seedAttempt.current = key;
        if (missing.length) void seedStatblockHealthBands(active.code, defaultsFor).catch(err => console.warn('Statblock health not seeded', err));
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `monsters` is re-read from storage on every render; the table is what triggers the seeding
    }, [active, session]);

    const sorted = applyManualOrder(initiativeOrder(members, rolls, session?.monsters || [], session?.manualPlayerInitiatives, session?.initiativeClearedAt, session?.rolledPlayerInitiatives, session?.initiativeClearedAtServer), manualIds);
    const moveEntry = (id: string, delta: -1 | 1) => run(saveManualOrder(active!.code, moveVisibleEntry(sorted, id, delta)));
    const resetOrder = () => run(saveManualOrder(active!.code, []));

    const handleUpdateCombatantInitiative = (id: string, isMonster: boolean, total: number) => {
        if (!active || !session) return;
        if (isMonster) {
            const m = (session.monsters || []).find(x => x.id === id);
            if (m) run(updateSessionMonsterInitiative(active.code, { id: m.id, name: m.name, dex: m.dex }, total));
        } else {
            run(updateSessionPlayerInitiative(active.code, id, total));
        }
    };

    const removeMonsterFromSession = (id: string) => {
        if (!session || !active) return;
        return run(removeSessionMonster(active.code, id, sorted, manualIds.includes(id)));
    };

    const handleAddQuickCombatant = async (name: string, initiative: number, isNpc?: boolean): Promise<boolean> => {
        if (!name.trim() || !session || !active) return false;
        return run(addSessionMonster(active.code, name.trim(), initiative, isNpc));
    };

    const onMonsterRoll = (roll: SessionRoll, action: 'show' | 'secret') => {
        if (!session || !active) return;
        if (action === 'secret') return run(keepSessionMonsterRollSecret(active.code, roll.id));
        run(showSessionMonsterRoll(active.code, roll));
    };

    const handleAddCopies = async (m: GMMonster, count: number): Promise<boolean> => {
        if (!active) return false;
        const name = writtenMonsterName(m, language) || t('gm.unnamed');
        return run(addSessionMonsterCopies(active.code, { name, monsterId: m.id, dex: m.dex, stats: statblockStats(m), isNpc: m.isNpc }, clampMonsterCopies(count)));
    };

    const handleMonsterRollInit = (m: GMMonster, isSecret = false) => {
        if (!active) return;
        const monsterName = writtenMonsterName(m, language) || t('gm.unnamed');
        rollSessionMonster(dice, m, monsterName, monsterCheckFormula(m.perception), `${monsterName}: ${t('gm.sessionInitiative')}`, isSecret, { skill: 'perception', bonus: m.perception }, [{ s: `${monsterName}: ` }, { k: 'gm.sessionInitiative' }]);
    };

    // Group initiative: only the SELECTED monster combatants, one group per type, in table order
    const monsterEntryIds = sorted.filter(entry => entry.isMonster).map(entry => entry.id);
    const selectedMonsterIds = selectedIds.filter(id => monsterEntryIds.includes(id));
    const toggleSelected = (id: string) => setSelectedIds(ids => ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
    const selectedGroups = selectedMonsterGroups(sorted, selectedMonsterIds);
    const groupBestiary = selectedGroups.map(group => group.monsterId ? monsters.find(m => m.id === group.monsterId) : undefined);
    // The GM chooses the skill at roll time: Perception by default (or the one every selected type already has), Stealth always available,
    // plus the skills listed in the selected stat blocks.
    const groupSkillOptions = groupInitiativeSkillOptions(groupBestiary.filter((m): m is GMMonster => !!m));
    const preselectedSkill = defaultGroupSkill(selectedGroups);
    const wantedSkill = groupSkillChoice ?? preselectedSkill;
    const groupSkill = groupSkillOptions.find(option => option.toLowerCase() === wantedSkill.toLowerCase()) ?? 'perception';
    const groupSpecs: GroupInitiativeGroup[] = selectedGroups.map((group, i) => {
        const bestiary = groupBestiary[i];
        const name = (bestiary ? writtenMonsterName(bestiary, language) : '') || group.name || t('gm.unnamed');
        const check = groupInitiativeModifier(bestiary, groupSkill);
        return { name, memberIds: group.memberIds, modifier: check.bonus, skill: check.skill };
    });
    // GM-only: combatants whose initiative was rolled with Stealth against the enemies' Perception DC (players: from what each member shares)
    const stealthCombatants: StealthCombatant[] = sorted.map(entry => {
        const dc = entry.isMonster
            ? perceptionDc(entry.monsterId ? monsters.find(m => m.id === entry.monsterId)?.perception : undefined)
            : memberPerceptionDc(members.find(m => m.uid === entry.id));
        return { id: entry.id, name: shownName(entry), isMonster: entry.isMonster, total: entry.total, initiativeSkill: entry.initiativeSkill, ...(dc !== undefined ? { perceptionDc: dc } : {}) };
    });
    const stealthInfo = stealthCombatants.some(entry => isStealthInitiative(entry.initiativeSkill))
        ? Object.fromEntries(stealthOutcomes(stealthCombatants).map(outcome => [outcome.id, outcome]))
        : undefined;
    /** ONE 3D throw of N d20 (N = selected types): the i-th die is the i-th group's. The totals reach the table and the session only when the dice stop. */
    const handleGroupInitiative = (isSecret: boolean) => {
        if (!active || !session || groupSpecs.length === 0) return;
        const label = t('gm.sessionGroupInitiative');
        const rolled = dice.rollDiceWithResults(`${groupSpecs.length}d20`, label);
        // UX-02: no dice window for the group initiative of the tracker either (the totals go to the tracker and the log)
        dice.addRoll({ ...buildGroupInitiativeRoll(rolled, groupSpecs, isSecret ? 'gm' : 'public', label), manual: true, quiet: true });
    };

    const playerName = playerNames(members, t('character.player'));
    const onlineCount = members.filter(member => isMemberOnline(member, now)).length;
    const recentCode = lastSessionCodeSlot(user?.uid).read();
    /** The table the libraries can act on: none while it is being deleted */
    const usable = active && session && !goingAway ? active : undefined;
    const itemLibrary = <GMItemLibrary
        key={active?.code ?? 'offline'}
        sessionCode={usable?.code}
        roster={usable ? members : []}
        members={usable ? members.filter(member => isMemberOnline(member, now)) : []}
        giftMember={giftMember}
        onGiftClose={delivered => {
            // Started from the library («Dai a…», no giftMember): the GM stays there, with the confirmation of the library itself
            if (!giftMember) return;
            setGiftMember(null);
            setTab('session');
            setGiftSent(!!delivered);
        }}
    />;

    const encounterLibrary = <GMEncounterLibrary
        key={active?.code ?? 'offline'}
        sessionCode={usable?.code}
        monsters={monsters}
        onStarted={() => {
            setEncounterStarts(count => count + 1);
            setTab('session');
        }}
    />;

    const treasurePanel = <GMTreasurePanel
        key={active?.code ?? 'offline'}
        sessionCode={usable?.code}
        roster={usable ? members : []}
        members={usable ? members.filter(member => isMemberOnline(member, now)) : []}
        onSendCoins={(shares, onSlow) => sendSessionCoinGiftsWithIds(active!.code, 'GM', shares, onSlow)}
        onSendItem={(uid, item, giftId) => sendSessionGift(active!.code, uid, item, giftId)}
    />;

    const withTabs = (sessionContent: React.ReactNode) => (
        <>
            <div className="gm-tab-header" role="tablist">
                <button
                    type="button"
                    role="tab"
                    id="gm-tab-session"
                    aria-selected={tab === 'session'}
                    aria-controls="gm-tabpanel-session"
                    className={`gm-tab-btn ${tab === 'session' ? 'active' : ''}`}
                    onClick={() => setTab('session')}
                >
                    {t('gm.tabSession')}
                </button>
                <button
                    type="button"
                    role="tab"
                    id="gm-tab-library"
                    aria-selected={tab === 'library'}
                    aria-controls="gm-tabpanel-library"
                    className={`gm-tab-btn ${tab === 'library' ? 'active' : ''}`}
                    onClick={() => setTab('library')}
                >
                    {t('gm.tabItemLibrary')}
                </button>
                <button
                    type="button"
                    role="tab"
                    id="gm-tab-encounters"
                    aria-selected={tab === 'encounters'}
                    aria-controls="gm-tabpanel-encounters"
                    className={`gm-tab-btn ${tab === 'encounters' ? 'active' : ''}`}
                    onClick={() => setTab('encounters')}
                >
                    {t('gm.tabEncounters')}
                </button>
                <button
                    type="button"
                    role="tab"
                    id="gm-tab-treasure"
                    aria-selected={tab === 'treasure'}
                    aria-controls="gm-tabpanel-treasure"
                    className={`gm-tab-btn ${tab === 'treasure' ? 'active' : ''}`}
                    onClick={() => setTab('treasure')}
                >
                    {t('gm.tabTreasure')}
                </button>
            </div>
            <div role="tabpanel" id="gm-tabpanel-session" aria-labelledby="gm-tab-session" hidden={tab !== 'session'}>
                {sessionContent}
            </div>
            <div role="tabpanel" id="gm-tabpanel-library" aria-labelledby="gm-tab-library" hidden={tab !== 'library'}>
                {itemLibrary}
            </div>
            <div role="tabpanel" id="gm-tabpanel-encounters" aria-labelledby="gm-tab-encounters" hidden={tab !== 'encounters'}>
                {encounterLibrary}
            </div>
            <div role="tabpanel" id="gm-tabpanel-treasure" aria-labelledby="gm-tab-treasure" hidden={tab !== 'treasure'}>
                {tab === 'treasure' && treasurePanel}
            </div>
        </>
    );

    if (!user && authLoading) {
        return withTabs(
            <div className="gm-session-card" role="status" aria-live="polite">
                <h2><Icon name="crown" /> {t('gm.tabGM')}</h2>
                <p className="gm-card-desc">{t('auth.checking')}</p>
            </div>
        );
    }

    if (!user) {
        return withTabs(
            <div className="gm-session-card">
                <h2><Icon name="crown" /> {t('gm.tabGM')}</h2>
                <p className="gm-card-desc">{t('gm.noSessionDesc')}</p>
                <button type="button" className="btn btn-primary gm-btn-large" data-auth-login onClick={() => run(login())}>
                    {t('gm.sessionLogin')}
                </button>
            </div>
        );
    }

    if (!active) {
        return withTabs(
            <div className="gm-session-card">
                <h2><Icon name="crown" /> {t('gm.tabGM')}</h2>
                <p className="gm-card-desc">{t('gm.noSessionDesc')}</p>
                <div style={{ marginBottom: '20px' }}>
                    <button
                        type="button"
                        className="btn btn-primary gm-btn-large"
                        disabled={entry.busy || deletingTyped}
                        onClick={() => run(entry.start('create', () => createSession()))}
                    >
                        <Icon name="sparkles" /> {t(entry.pending === 'create' ? 'gm.sessionCreating' : 'gm.sessionCreate')}
                    </button>
                    {error && entry.lastAction === 'create' && <SessionAlert>{t(error)}</SessionAlert>}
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
                            onClick={() => setGmCodeInput(recentCode)}
                        >
                            {t('gm.useCode')}
                        </button>
                    </p>
                )}

                <div className="gm-join-form" style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <label className="gm-form-label" style={{ margin: 0 }}>
                        <input
                            value={gmCodeInput}
                            maxLength={8}
                            placeholder={t('l10n.sessionCodePlaceholder8')}
                            className="gm-code-input"
                            disabled={entry.busy || deletingTyped}
                            onChange={e => setGmCodeInput(e.target.value.toUpperCase())}
                        />
                    </label>
                    <button
                        type="button"
                        className="btn btn-secondary gm-btn-large"
                        disabled={entry.busy || !typedCode || deletingTyped}
                        onClick={() => run(entry.start('join', () => joinSessionAsGM(gmCodeInput)))}
                    >
                        <Icon name="crown" /> {t(entry.pending === 'join' ? 'gm.sessionJoining' : 'gm.sessionJoinGM')}
                    </button>
                    {error && entry.lastAction === 'join' && <SessionAlert>{t(error)}</SessionAlert>}
                    {/* A closed table the GM already left is deleted by its code, without reopening it */}
                    <DeleteSessionControl className="btn btn-secondary gm-btn-large" code={entry.busy ? undefined : typedCode} onDeleted={done => setGmCodeInput(current => (current === done ? '' : current))} />
                </div>
            </div>
        );
    }

    const sessionControls = (
        <div className="gm-header-flex gm-session-controls">
            <div className="gm-session-header-info">
                <span className="gm-session-code-label">{t('gm.sessionCode')}:</span>
                <strong className="gm-code-badge">{active.code}</strong>
                {/* Sul telefono (testata del GM) le due copie sono icone da 44 px: il testo resta per chi legge lo schermo e riappare a copia fatta (`data-done`) */}
                {/* La copia non riuscita (appunti negati) lo dice nella stessa etichetta: «Copia non riuscita» (QA g3 FL-G3-1) */}
                <GMCopyButton text={active.code} icon="copy" label={t('gm.copyCode')} doneLabel={t('gm.sessionCodeCopied')} />
                <GMCopyButton text={`${window.location.origin}/join?code=${active.code}`} icon="link" label={t('gm.copyInviteLink')} doneLabel={t('gm.inviteLinkCopied')} />
            </div>
            {/* UX-01: for the GM «leaving» and «closing» are two different things */}
            {confirmClose ? (
                <div className="gm-confirm-box gm-close-confirm" role="group" aria-label={t('gm.closeSession')}>
                    <span className="gm-confirm-text">{t('gm.closeSessionAsk')}</span>
                    <button type="button" className="btn btn-danger gm-confirm-btn" onClick={() => { setConfirmClose(false); run(closeSession()); }}>
                        {t('gm.closeSessionYes')}
                    </button>
                    <button type="button" className="btn btn-ghost gm-confirm-btn" onClick={() => setConfirmClose(false)}>
                        {t('actions.cancel')}
                    </button>
                </div>
            ) : (
                <>
                    {session && !session.gmless && !session.closed && !goingAway && (
                        <button type="button" className="btn btn-secondary gm-session-ctl-btn gm-close-session-btn" title={t('gm.closeSessionHint')} onClick={() => setConfirmClose(true)}>
                            <Icon name="close" /> {t('gm.closeSession')}
                        </button>
                    )}
                    {session && !session.gmless && <DeleteSessionControl key={active.code} code={active.code} resume={session.deleting} />}
                    {/* «Leave (stays open)» would be false while the table is being deleted */}
                    {!goingAway && (
                        <button
                            type="button"
                            className="btn btn-secondary gm-session-ctl-btn"
                            title={session && !session.gmless ? t('gm.leaveGmHint') : t('gm.disconnectHint')}
                            onClick={() => run(leaveSession())}
                        >
                            <Icon name="logout" /> {session && !session.gmless ? t('gm.leaveGm') : t('gm.disconnect')}
                        </button>
                    )}
                    {/* A table left half deleted: the GM can still leave this device's view of it */}
                    {session?.deleting && !deletionRunning && (
                        <button type="button" className="btn btn-ghost gm-session-ctl-btn" onClick={() => run(leaveSession())}>
                            <Icon name="logout" /> {t('gm.disconnect')}
                        </button>
                    )}
                </>
            )}
        </div>
    );

    return withTabs(
        <div className="gm-combat-manager">
            {/* Active session controls: in the page header when it offers a slot (F6 L16-3), else a card at the top */}
            {headerSlot === undefined
                ? <div className="gm-session-card gm-card-compact">{sessionControls}</div>
                : headerSlot && createPortal(sessionControls, headerSlot)}

            {error && <p style={{ color: '#ef4444', marginBottom: '12px' }}>{t(error)}</p>}
            {session && <MonsterEditNotice code={active.code} session={session} />}
            {giftSent && <p role="status">{t('gm.itemLibraryGiftSent')}</p>}

            {goingAway && (
                <div className="gm-session-card gm-card-compact gm-session-closed-gm" role="status" style={{ marginBottom: '12px' }}>
                    <span>{t('gm.deletingNotice')}</span>
                </div>
            )}
            {/* UX-01: another GM device closed the table while this one stayed on it */}
            {session?.closed && !session.gmless && !goingAway && (
                <div className="gm-session-card gm-card-compact gm-session-closed-gm" role="status" style={{ marginBottom: '12px' }}>
                    <span>{t('gm.closedGmNotice')}</span>{' '}
                    <button type="button" className="btn btn-primary gm-session-ctl-btn" onClick={() => run(reopenSession(active.code))}>
                        {t('gm.reopenSession')}
                    </button>
                </div>
            )}

            {session && !goingAway && (
                <>
                    {/* F6 L16-4: striscia «Giocatori · Note · Difficolta'» sopra il tracker. I tre pannelli restano montati (le note salvano, la difficolta' ricalcola)
                        e, aperti, si sovrappongono al tracker invece di spingerlo in basso. */}
                    <div className="gm-strip" ref={stripRef}>
                        <div className="gm-strip-bar" role="group" aria-label={t('gm.strip.label')}>
                            {([
                                { id: 'players' as const, label: playersSummary(t, members.length, onlineCount), icon: 'group' as const },
                                { id: 'notes' as const, label: t('gm.strip.notes'), icon: 'edit' as const },
                                { id: 'difficulty' as const, label: t('gm.strip.difficulty'), summary: difficultyText, icon: 'swords' as const },
                            ]).map(item => (
                                <button
                                    key={item.id}
                                    type="button"
                                    id={`gm-strip-btn-${item.id}`}
                                    className={`btn btn-secondary gm-strip-btn${openStrip === item.id ? ' open' : ''}`}
                                    aria-expanded={openStrip === item.id}
                                    aria-controls={`gm-strip-panel-${item.id}`}
                                    onClick={() => setOpenStrip(current => nextOpenStrip(current, item.id))}
                                >
                                    <span className="gm-strip-icon" aria-hidden="true"><Icon name={item.icon} /></span>
                                    <span className="gm-strip-label">{item.label}</span>
                                    {'summary' in item && item.summary && <span className="gm-strip-summary">{item.summary}</span>}
                                    <span className="gm-strip-chevron" aria-hidden="true">{openStrip === item.id ? '▴' : '▾'}</span>
                                </button>
                            ))}
                        </div>

                    {/* Players Defenses & Status */}
                    <div
                        id="gm-strip-panel-players"
                        className="gm-strip-panel"
                        role="region"
                        aria-labelledby="gm-strip-btn-players"
                        hidden={openStrip !== 'players'}
                    >
                        <div className="gm-panel-head">
                            <h3 className="gm-strip-panel-title"><Icon name="group" /> {t('gm.sessionPlayers')} ({members.length})</h3>
                            <label className="gm-inline-check">
                                <input
                                    type="checkbox"
                                    checked={session.showRolls}
                                    onChange={e => run(changeSession(active.code, { showRolls: e.target.checked }))}
                                />
                                {t('gm.sessionShowAll')}
                            </label>
                        </div>

                        {members.length === 0 ? (
                            <p className="gm-members-empty">
                                {t('gm.sessionNoPlayersYet')} {t('gm.sessionInviteHint')} <strong>{active.code}</strong>.
                            </p>
                        ) : (
                            <div className="gm-member-list">
                                {members.map(m => {
                                    const isOnline = isMemberOnline(m, now);
                                    const { name, detail } = playerName(m);
                                    return (
                                        <div key={m.uid} className="gm-member-row">
                                            <div className="gm-member-main">
                                                <span className={`gm-member-dot${isOnline ? ' online' : ''}`}><Icon name="status-dot" /></span>
                                                <strong className="gm-member-name">{name}</strong>
                                                {detail && <span className="gm-member-character">· {detail}</span>}
                                                    <div className={`gm-defense-row${isOnline ? '' : ' offline'}`} title={isOnline ? undefined : t('gm.lastKnownStats')}>
                                                        <span className="gm-defense-pill">
                                                            {t('gm.ac')} <strong>{m.ac ?? '—'}</strong>
                                                        </span>
                                                        <span className="gm-defense-pill">
                                                            {t('gm.perceptionDc')} <strong>{memberPerceptionDc(m) ?? '—'}</strong>
                                                        </span>
                                                        <span className="gm-defense-pill">
                                                            {t('gm.fortitudeDc')} <strong>{m.fortitudeDC ?? '—'}</strong>
                                                        </span>
                                                        <span className="gm-defense-pill">
                                                            {t('gm.reflexDc')} <strong>{m.reflexDC ?? '—'}</strong>
                                                        </span>
                                                        <span className="gm-defense-pill">
                                                            {t('gm.willDc')} <strong>{m.willDC ?? '—'}</strong>
                                                        </span>
                                                        {(['athletics', 'deception'] as const).map(k => typeof m.skillDCs?.[k] === 'number' && (
                                                            <span key={k} className="gm-defense-pill">
                                                                {t(`gm.${k}Dc`)} <strong>{m.skillDCs[k]}</strong>
                                                            </span>
                                                        ))}
                                                        {(['athletics', 'deception'] as const).map(k => typeof m.skillDCsNoArmor?.[k] === 'number' && (
                                                            <span key={`noarmor-${k}`} className="gm-defense-note">{t(`gm.${k}Dc`)} {t('gm.dcNoArmorAttack')}: {m.skillDCsNoArmor[k]}</span>
                                                        ))}
                                                        {m.dcNotes && m.dcNotes.length > 0 && (
                                                            <span className="gm-defense-note">{(Array.isArray(m.dcNotes) ? m.dcNotes : []).map(n => dcNoteText(n, t, language)).join(' · ')}</span>
                                                        )}
                                                        {m.classDC && m.classDC.length > 0 && (
                                                            <span className="gm-defense-pill">
                                                                {t('gm.classDCShort')} {m.classDC.map(dc => `${localizedClassDcName(dc.classType, language)} ${dc.value}`).join(', ')}
                                                            </span>
                                                        )}
                                                    </div>
                                            </div>
                                            <GMMemberIconActions
                                                name={name}
                                                giftDisabled={!isOnline || !!giftMember}
                                                confirmingRemoval={removeCandidate === m.uid}
                                                onGift={() => {
                                                    setGiftMember(m);
                                                    setTab('library');
                                                }}
                                                onAskRemoval={() => setRemoveCandidate(m.uid)}
                                                onConfirmRemoval={() => { setRemoveCandidate(null); run(removeSessionMember(active.code, m.uid, sorted, manualIds.includes(m.uid))); }}
                                                onCancelRemoval={() => setRemoveCandidate(null)}
                                            />
                                            <label className="gm-inline-check gm-member-show">
                                                <input
                                                    type="checkbox"
                                                    checked={!session.hiddenPlayers.includes(m.uid)}
                                                    onChange={e => run(changeSession(active.code, {
                                                        hiddenPlayers: e.target.checked
                                                            ? session.hiddenPlayers.filter(id => id !== m.uid)
                                                            : [...session.hiddenPlayers, m.uid]
                                                    }))}
                                                />
                                                {t('gm.sessionShow')}
                                            </label>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* F6 L15: GM-only encounter notes (gmState/notes) */}
                    <div
                        id="gm-strip-panel-notes"
                        className="gm-strip-panel"
                        role="region"
                        aria-labelledby="gm-strip-btn-notes"
                        hidden={openStrip !== 'notes'}
                    >
                        <GMEncounterNotes key={active.code} code={active.code} />
                    </div>

                    <div
                        id="gm-strip-panel-difficulty"
                        className="gm-strip-panel"
                        role="region"
                        aria-labelledby="gm-strip-btn-difficulty"
                        hidden={openStrip !== 'difficulty'}
                    >
                        <GMEncounterDifficulty
                            key={`${active.code}:${encounterStarts}`}
                            sessionCode={active.code}
                            entries={sorted}
                            memberLevels={members.map(member => member.level)}
                            levelOf={monsterId => monsters.find(m => m.id === monsterId)?.level}
                            onSummary={setDifficultyText}
                            shownName={shownName}
                        />
                    </div>
                    </div>

                    {/* Initiative & Combat Tracker */}
                    <div className="gm-session-card gm-card-compact gm-tracker-card">
                        <div className="gm-panel-head gm-tracker-head">
                            <h3 className="gm-tracker-title">
                                <Icon name="swords" /> {t('gm.sessionInitiative')}
                            </h3>
                        </div>
                        <SessionPanel
                            key={active.code}
                            initiativeClearedAt={session.initiativeClearedAt}
                            initiativeClearedAtServer={session.initiativeClearedAtServer}
                            handMadeMonsterIds={handMadeMonsterIds}
                            entries={sorted.map(entry => entry.isMonster && entry.monsterId ? withStatblockDefaults(entry, monsters.find(m => m.id === entry.monsterId)) : entry)}
                            currentTurn={session.currentTurn}
                            pendingTurn={session.pendingTurn}
                            round={session.round || 1}
                            gm={true}
                            onTurn={(id, newRound) => { void run(changeSession(active.code, { currentTurn: id, ...(newRound !== undefined ? { round: newRound } : {}) })).then(saved => { if (saved) void tickCooldownsOnTurn(active.code, session, id, newRound ?? (session.round || 1)); }); }}
                            onRoundChange={newRound => run(changeSession(active.code, { round: newRound }))}
                            rolls={visibleRolls([...rolls, ...secret], true, session.showRolls, session.hiddenPlayers, session.rollsClearedAt, session.rollsClearedAtServer)}
                            secretRollIds={session.secretRollIds ?? []}
                            onMonsterRoll={onMonsterRoll}
                            manualOrder={manualIds.length > 0}
                            manualIds={manualIds}
                            onMove={moveEntry}
                            onResetOrder={resetOrder}
                            onRemoveMonster={removeMonsterFromSession}
                            onRename={(id, name) => run(renameSessionMonster(active.code, id, name))}
                            onStats={(id, op) => updateSessionMonsterStats(active.code, id, op, statblockStats(monsters.find(m => m.id === (session.monsters || []).find(x => x.id === id)?.monsterId)))}
                            onConditions={(id, op) => run(updateSessionMonsterConditions(active.code, id, op))}
                            playerConditions={readPlayerConditions(session, members.map(m => m.uid))}
                            minions={sessionMinionsByUid(members)}
                            minionHiding={gmMinionHiding(true, active.code, session, run)}
                            onPlayerConditions={session.gmless ? undefined : (uid, op) => run(updateSessionPlayerConditions(active.code, uid, op))}
                            onHealthHidden={(id, hidden) => run(setSessionCombatantHealthHidden(active.code, id, hidden))}
                            onNpc={(id, isNpc) => run(setSessionCombatantNpc(active.code, id, isNpc))}
                            statsLocalOnly={statsLocalOnly}
                            onOpenStatBlock={onOpenCombatant ? entry => { if (entry.monsterId) onOpenCombatant(entry.monsterId, entry.id); } : undefined}
                            onUpdateCombatantInitiative={handleUpdateCombatantInitiative}
                            onClearRolls={() => run(clearSessionRolls(active.code, [...rolls, ...secret]))}
                            selection={{ ids: selectedMonsterIds, onToggle: toggleSelected }}
                            stealthInfo={stealthInfo}
                            barActions={<>
                            <GMAddCreaturePopover
                                monsters={monsters}
                                selectedMonsterId={selectedMonsterId}
                                onSelectMonster={onSelectMonster}
                                onAddCopies={handleAddCopies}
                                onRollInitiative={handleMonsterRollInit}
                                onAddQuick={handleAddQuickCombatant}
                            />
                            {!session.gmless && (
                                <GMEffectApplyPopover
                                    rows={sorted.filter(entry => entry.isMonster).map(entry => ({ id: entry.id, name: shownName(entry), total: entry.total }))}
                                    players={members.map(member => ({ uid: member.uid, characterName: playerName(member).name }))}
                                    onPlayerEffect={(uid, payload) => sendSessionEffectGift(active.code, uid, payload)}
                                    onMonsterNote={async (id, line, alternatives) => {
                                        const entry = (session.monsters || []).find(m => m.id === id);
                                        if (!entry) return false;
                                        await updateSessionMonsterStats(active.code, id, { kind: 'note-append', value: line, ...(alternatives ? { alternatives } : {}) },statblockStats(monsters.find(m => m.id === entry.monsterId)));
                                    }}
                                />
                            )}
                            <div className="gm-tools" ref={toolsRef}>
                                <button
                                    type="button"
                                    id="gm-tools-btn"
                                    className={`btn btn-secondary gm-tools-btn${toolsOpen ? ' open' : ''}`}
                                    aria-haspopup="true"
                                    aria-expanded={toolsOpen}
                                    aria-controls="gm-tools-panel"
                                    aria-label={t('gm.tools.title')}
                                    title={t('gm.tools.title')}
                                    onClick={() => setToolsOpen(open => !open)}
                                >
                                    <Icon name="more" />
                                    {selectedMonsterIds.length > 0 && <span className="gm-tools-count">{selectedMonsterIds.length}</span>}
                                </button>
                                {toolsOpen && (
                                    <div id="gm-tools-panel" className="gm-tools-panel" role="group" aria-label={t('gm.tools.title')}>
                                        <div className="gm-group-toolbar">
                                            <button type="button" className="btn btn-ghost" onClick={() => setSelectedIds(monsterEntryIds)} disabled={monsterEntryIds.length === 0}>
                                                <Icon name="check" /> {t('gm.groupSelectAll')}
                                            </button>
                                            <button type="button" className="btn btn-ghost" onClick={() => setSelectedIds([])} disabled={selectedMonsterIds.length === 0}>
                                                <Icon name="close" /> {t('gm.groupSelectNone')}
                                            </button>
                                            <label className="gm-group-skill" title={t('gm.groupSkillHint')}>
                                                {t('gm.groupSkill')}
                                                <select aria-label={t('gm.groupSkill')} value={groupSkill} onChange={event => setGroupSkillChoice(event.target.value)}>
                                                    {groupSkillOptions.map(option => <option key={option} value={option}>{getInitiativeSkillName(normalizeGroupSkill(option), language)}</option>)}
                                                </select>
                                            </label>
                                            <button
                                                type="button"
                                                className="btn btn-secondary gm-group-init-btn"
                                                title={t('gm.sessionGroupInitiativeHint')}
                                                disabled={groupSpecs.length === 0}
                                                onClick={() => handleGroupInitiative(false)}
                                            >
                                                <Icon name="dice-d20" /> {t('gm.sessionGroupInitiative')} ({groupSpecs.length})
                                            </button>
                                            <button
                                                type="button"
                                                className="btn btn-secondary gm-group-init-btn"
                                                title={t('l10n.initSecretTitle')}
                                                disabled={groupSpecs.length === 0}
                                                onClick={() => handleGroupInitiative(true)}
                                            >
                                                <Icon name="lock" /> {t('gm.sessionGroupInitiativeSecret')} ({groupSpecs.length})
                                            </button>
                                            {groupSpecs.length > 0 && (
                                                <ul className="gm-group-plan" aria-label={t('gm.groupPlan')}>
                                                    {groupSpecs.map((group, i) => (
                                                        <li key={i}>d20 #{i + 1} → {shownEntryName({ name: group.name, isMonster: true, monsterId: groupBestiary[i]?.id ?? selectedGroups[i]?.monsterId }, language, handMadeMonsterIds)}{group.memberIds.length > 1 ? ` ×${group.memberIds.length}` : ''} · {getInitiativeSkillName(group.skill, language)} ({group.modifier >= 0 ? '+' : ''}{group.modifier})</li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                        <label className="gm-health-switch" title={t('gm.healthShowAllHint')}>
                                            <input
                                                type="checkbox"
                                                checked={session.showMonsterHealth === true}
                                                onChange={e => run(setSessionMonsterHealthVisibility(active.code, e.target.checked))}
                                            />
                                            {t('gm.healthShowAll')}
                                        </label>
                                        {(sorted.length > 0 || (session.round || 1) > 1) && (
                                            <div className="gm-tools-danger">
                                                {confirmClear ? (
                                                    <div className="gm-confirm-box" role="alertdialog" aria-label={t('gm.clearInitiative')}>
                                                        <span className="gm-confirm-text">{t('gm.tools.clearConfirm')}</span>
                                                        <button
                                                            type="button"
                                                            className="btn btn-danger gm-confirm-btn"
                                                            onClick={() => {
                                                                setConfirmClear(false);
                                                                setToolsOpen(false);
                                                                run(clearSessionInitiative(active.code));
                                                            }}
                                                        >
                                                            {t('gm.tools.clearYes')}
                                                        </button>
                                                        <button type="button" className="btn btn-ghost gm-confirm-btn" onClick={() => setConfirmClear(false)}>{t('actions.cancel')}</button>
                                                    </div>
                                                ) : (
                                                    <button type="button" className="btn btn-ghost gm-clear-init-btn" title={t('gm.clearInitiativeConfirm')} onClick={() => setConfirmClear(true)}>
                                                        <Icon name="trash" /> {t('gm.clearInitiative')}
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                            </>}
                        />

                    </div>
                </>
            )}
        </div>
    );
}
