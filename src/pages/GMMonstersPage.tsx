import { formatMessage } from '../utils/formatMessage';
import { Link, useSearchParams } from 'react-router-dom';
import { Suspense, lazy, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../hooks/useLanguage';
import { useCreatureTexts } from '../hooks/useCreatureTexts';
import { Icon } from '../components/common/Icon';
import { useDiceRoller } from '../hooks/useDiceRoller';
import { createGMMonster } from '../data/gmMonsters';
import type { GMMonster } from '../data/gmMonsters';
import { GM_MONSTERS_KEY, loadGMMonsters, saveGMMonsters } from '../utils/gmMonsterStorage';
import { listenGMArchive, mergeGMFields } from '../utils/gmArchiveEditor';
import { getCustomSaveError, subscribeCustomSaveError } from '../utils/safeStorage';
import { GM_MONSTER_TOMBSTONES_KEY, GM_MONSTERS_SYNCED_EVENT } from '../utils/gmMonsterSync';
import { monsterRecovery, notifyGMMonstersChanged, syncGMMonstersThrottled } from '../services/gmMonstersCloud';
import { GMArchiveWarning } from '../components/desktop/GMArchiveWarning';
import { GMDamagedCopies } from '../components/desktop/GMDamagedCopies';
import type { StatsOp } from '../services/gmCombatantStats';
import { reportSessionListenerFailure } from '../services/sessionFeedback';
import { activeSession, watchSession, watchMembers, rollSessionMonster, updateSessionMonsterConditions, updateSessionMonsterStats, updateSessionPlayerConditions, type InitiativeEntry, type Member } from '../services/gmSession';
import { buildStrikeApplyTargets } from '../utils/strikeEffectApply';
import { tablePcLevels } from '../utils/gmCriticalDeck';
import { monsterCheckFormula, type MonsterInitiativeCheck } from '../services/gmSessionMonsterRolls';
import { sanitizeConditions, type ConditionOp } from '../services/gmCombatantConditions';
import { combatantsOfMonster, pickCombatant } from '../utils/monsterConditionRolls';
import { followAfterManualChoice, followTurnTarget, readFollowTurn, writeFollowTurn } from '../utils/gmFollowTurn';
import { renderRollLabel } from '../utils/rollLabel';
import { initialMobileView, readMobileView, shownMobileView, writeMobileView, type GMMobileView } from '../utils/gmMobileView';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { GMMobileBar } from '../components/desktop/GMMobileBar';
import { GMMonsterEditor } from '../components/desktop/GMMonsterEditor';
import { GMMonsterStatBlock } from '../components/desktop/GMMonsterStatBlock';
import { GMSessionManager } from '../components/desktop/GMSessionManager';
import { GMQuickLookup } from '../components/desktop/GMQuickLookup';
import { GMCheatSheet } from '../components/desktop/GMCheatSheet';
import { GmCriticalDeckToggle } from '../components/desktop/GmCriticalDeckToggle';
import { appendMonsterCopy } from './gmMonstersLogic';
import { localizeSavedMonster, shownMonsterName } from '../utils/summonLocalization';
import { shownEntryName, writtenMonsterName } from '../utils/sessionNames';
import { playerNames } from '../utils/sessionPlayerNames';
import '../styles/gm-monsters.css';

// L'archivio creature (indice di ~6 100 voci) si scarica solo quando si apre la sua sezione.
const GMCreatureBrowser = lazy(() => import('../components/desktop/GMCreatureBrowser').then(m => ({ default: m.GMCreatureBrowser })));

const ADJUSTED_NOTICE_MS = 6000;

export function GMMonstersPage() {
    const { t, language } = useLanguage();
    useCreatureTexts(); // the Italian texts of abilities and descriptions load on demand: draw again when they arrive
    const { user } = useAuth();
    const dice = useDiceRoller();
    const [searchParams, setSearchParams] = useSearchParams();

    const [initial] = useState(loadGMMonsters);
    const [monsters, setMonsters] = useState(initial.monsters);
    const [selectedId, setSelectedId] = useState(initial.monsters[0]?.id ?? '');
    const [storageReadable, setStorageReadable] = useState(initial.ok);
    const [savedStatus, setStatus] = useState(initial.ok ? '' : 'error');
    // B607: the writes of the bestiary go through safeSetItem; while the key is among the failed ones (common save-error notice
    // with retry) the page never says «saved»: persist/handlers set 'saved' without knowing the outcome, so it is derived here.
    const customSaveError = useSyncExternalStore(subscribeCustomSaveError, getCustomSaveError, () => null);
    const status = customSaveError?.keys.some(k => k === GM_MONSTERS_KEY || k === GM_MONSTER_TOMBSTONES_KEY) ? 'error' : savedStatus;

    const [activeSess, setActiveSess] = useState(activeSession);
    const [sessionMonsters, setSessionMonsters] = useState<InitiativeEntry[]>([]);
    // F6 L17-9. Players of the table and whether the session has no GM: targets of «Apply to…» under the Athletics outcome of a Strike
    const [sessionMembers, setSessionMembers] = useState<Member[]>([]);
    const [sessionGmless, setSessionGmless] = useState(false);
    // F6 L17-6b. Round of the session: a recharge «Use» in the stat block is counted from it
    const [sessionRound, setSessionRound] = useState(1);
    // F6 L5. Table row (combatant) whose conditions the stat block uses; ignored when it is not a row of the selected monster
    const [chosenCombatantId, setChosenCombatantId] = useState('');
    // F6 L16-7. «Segui il turno»: the stat block shows the monster whose turn it is (`session.currentTurn`)
    const [currentTurn, setCurrentTurn] = useState('');
    const [followTurn, setFollowTurn] = useState(readFollowTurn);
    const lastFollowedTurn = useRef('');
    // Name of the last Elite/Weak copy saved in the bestiary (confirmation line)
    const [adjustedName, setAdjustedName] = useState<string | null>(null);
    // Slot of the header where GMSessionManager mounts the controls of the active session (code, copy, link, disconnect)
    const [sessionSlot, setSessionSlot] = useState<HTMLElement | null>(null);

    // Mode tab: default to combat if there is an active GM session, or if search param says so
    const tabParam = searchParams.get('tab');
    const [mode, setMode] = useState<'combat' | 'editor' | 'archive'>(
        tabParam === 'editor' ? 'editor' : tabParam === 'archive' ? 'archive' : 'combat'
    );

    // F6 L16-9. Sotto 768 px il tab Combattimento mostra una vista alla volta (Iniziativa / Mostro / Cerca / Sessione); la scelta si ricorda.
    const isPhone = useMediaQuery('(max-width: 767.98px)');
    const [mobileView, setMobileView] = useState<GMMobileView>(() => initialMobileView(readMobileView()));
    const chooseMobileView = (view: GMMobileView) => {
        setMobileView(view);
        writeMobileView(view);
    };
    const phoneViews = isPhone && mode === 'combat';
    const shownView = shownMobileView(mobileView, !!activeSess?.code);

    // The editor autosaves each change. Keep the form the GM actually saw
    // separate from the live list, even if its row disappears in another tab.
    const [draft, setDraft] = useState<GMMonster>();
    const live = monsters.find(monster => monster.id === selectedId);
    const editing = mode === 'editor' && draft?.id === selectedId;
    const selected = editing ? draft : live;
    const deleted = !!selected && !live;
    const draftAtRisk = useCallback(() => {
        if (!editing) return false;
        // The storage event may still be in flight when the GM changes tabs.
        const latest = loadGMMonsters();
        return !latest.ok || !latest.monsters.some(m => m.id === selectedId);
    }, [editing, selectedId]);
    const canDiscardDraft = useCallback(() => !draftAtRisk() || window.confirm(t('gm.discardMonsterDraft')), [draftAtRisk, t]);
    useEffect(() => {
        if (!editing) return;
        // The layout's links (sidebar and phone menu) are outside this page.
        // Cancel before React Router handles a same-tab navigation.
        const follow = (event: MouseEvent) => {
            if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href]');
            if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
            if (link.origin === window.location.origin && link.pathname !== '/gm/monsters' && !canDiscardDraft()) event.preventDefault();
        };
        const unload = (event: BeforeUnloadEvent) => {
            if (!draftAtRisk()) return;
            event.preventDefault();
            event.returnValue = '';
        };
        document.addEventListener('click', follow, true);
        window.addEventListener('beforeunload', unload);
        return () => {
            document.removeEventListener('click', follow, true);
            window.removeEventListener('beforeunload', unload);
        };
    }, [editing, canDiscardDraft, draftAtRisk]);
    useEffect(() => {
        if (!editing) setDraft(undefined);
    }, [editing]);
    // Resa a schermo (le copie dell'archivio in italiano). Ciò che si salva, il tracciato e il registro usano `selected`
    const selectedShown = selected && localizeSavedMonster(selected, language);
    const listName = (m: GMMonster) => shownMonsterName(m, language) || t('gm.unnamed');
    // Table rows of this bestiary: drawn in the reader's language, the stored name is never changed (sessionNames.ts)
    const handMadeIds = new Set(monsters.filter(m => !m.source?.trim()).map(m => m.id));
    // A player's sheet without a name is published as '' (FL-A3)
    const shownRowName = (row: InitiativeEntry) => (!row.isMonster && !row.name ? t('character.player') : shownEntryName(row, language, handMadeIds));

    useEffect(() => { setAdjustedName(null); }, [selectedId]);
    useEffect(() => {
        if (adjustedName === null) return;
        const timer = window.setTimeout(() => setAdjustedName(null), ADJUSTED_NOTICE_MS);
        return () => window.clearTimeout(timer);
    }, [adjustedName]);

    // Watch active session state changes
    useEffect(() => {
        const update = () => setActiveSess(activeSession());
        window.addEventListener('pf2e-session', update);
        update();
        return () => window.removeEventListener('pf2e-session', update);
    }, [user]);

    // Watch monsters in active session for initiative status
    useEffect(() => {
        if (!activeSess?.code) {
            setSessionMonsters([]);
            setCurrentTurn('');
            setSessionGmless(false);
            return;
        }
        return watchSession(activeSess.code, s => {
            setSessionMonsters(s.monsters || []);
            setSessionRound(s.round || 1);
            setCurrentTurn(s.currentTurn || '');
            setSessionGmless(s.gmless === true);
        }, err => void reportSessionListenerFailure(activeSess.code, err, 'Session watch failed in monsters page:'));
    }, [activeSess?.code]);

    // Players of the table (only the GM of the session writes conditions on them)
    const isSessionGm = !!activeSess?.gm && activeSess.uid === user?.uid;
    useEffect(() => {
        // Only the Combat tab shows the stat block with «Apply to…»: the other tabs do not listen to the members
        if (!activeSess?.code || !isSessionGm || mode !== 'combat') {
            setSessionMembers([]);
            return;
        }
        return watchMembers(activeSess.code, setSessionMembers, err => void reportSessionListenerFailure(activeSess.code, err, 'Members watch failed in monsters page:'));
    }, [activeSess?.code, isSessionGm, mode]);

    // F6 L16-7. When the turn moves to a row of a bestiary monster the stat block follows it (once per turn change: a manual
    // choice made in the meantime is not undone by every HP update of the session). A PG, a row without `monsterId` or a
    // monster no longer in the bestiary change nothing.
    useEffect(() => {
        if (mode !== 'combat' || !followTurn) return;
        if (lastFollowedTurn.current === currentTurn) return;
        const target = followTurnTarget({ follow: followTurn, currentTurn, rows: sessionMonsters, knownMonsterIds: monsters.map(m => m.id) });
        if (!target) { lastFollowedTurn.current = ''; return; }
        lastFollowedTurn.current = currentTurn;
        setSelectedId(target.selectedId);
        setChosenCombatantId(target.chosenCombatantId);
    }, [mode, followTurn, currentTurn, sessionMonsters, monsters]);

    // Cloud copy of the Bestiary: pulled when the GM is signed in (local-only monsters are uploaded, new ones from another
    // browser downloaded); the local copy is the working one, so a finished sync just reloads it.
    useEffect(() => {
        const reload = () => {
            const loaded = loadGMMonsters();
            setStorageReadable(loaded.ok);
            if (!loaded.ok) { setStatus('error'); return; }
            setStatus('');
            setMonsters(loaded.monsters);
            if (!editing) setSelectedId(current => loaded.monsters.some(m => m.id === current) ? current : loaded.monsters[0]?.id ?? '');
        };
        return listenGMArchive(GM_MONSTERS_KEY, GM_MONSTERS_SYNCED_EVENT, reload);
    }, [editing]);
    useEffect(() => {
        if (user) void syncGMMonstersThrottled({ force: true });
    }, [user]);

    // A quota failure leaves the newest edit pending. A read failure must never replace the archive.
    const persist = (next: GMMonster[]) => {
        if (storageReadable && saveGMMonsters(next)) return true;
        if (storageReadable && getCustomSaveError()?.keys.includes(GM_MONSTERS_KEY) && loadGMMonsters().ok) return true;
        setStorageReadable(false);
        setStatus('error');
        return false;
    };

    // B24: the write (and its save-error notification) must NOT run inside a setState updater: React runs updaters during render, and a
    // notification to StorageErrorNotice from there warns «Cannot update a component while rendering a different component».
    // Include pending edits and writes by other tabs even before their storage events arrive.
    const commitMonsters = (change: (current: GMMonster[]) => GMMonster[] | undefined) => {
        const { monsters: current, ok } = loadGMMonsters();
        if (!ok) { setStorageReadable(false); setStatus('error'); return; }
        const next = change(current);
        if (!next) { setMonsters(current); setStatus(''); return; }
        if (!persist(next)) return;
        notifyGMMonstersChanged(current, next);
        setMonsters(next);
        return next;
    };

    const handleCreateMonster = () => {
        if (!canDiscardDraft()) return;
        const monster = { ...createGMMonster(), updatedAt: Date.now() };
        if (!commitMonsters(current => [...current, monster])) return;
        setSelectedId(monster.id);
        setStatus('saved');
        setMode('editor');
    };

    /** "Copy to my bestiary" from the archive: an editable monster with its own id (the archive id `db:<slug>` stays the archive's). */
    const addMonsterCopy = (source: GMMonster, selectCopy: boolean) => {
        const id = crypto.randomUUID();
        const now = Date.now();
        if (!commitMonsters(current => appendMonsterCopy(current, source, id, now).monsters)) return false;
        // From the archive the copy becomes the selected monster (an empty bestiary would otherwise leave the Combat tab on «no monster»)
        if (selectCopy) setSelectedId(id);
        return true;
    };
    const handleCopyFromArchive = (source: GMMonster) => addMonsterCopy(source, true);

    /**
     * Elite / Weak from the stat block: the result is a NEW monster in the bestiary (the same path as «Copy to my bestiary» of the archive,
     * `GMCreatureBrowser.handleCopy`); the monster on screen is never changed and the selection stays where it is.
     */
    const handleSaveAdjusted = (adjusted: GMMonster) => {
        if (!addMonsterCopy(adjusted, false)) return;
        setAdjustedName(shownMonsterName(adjusted, language));
    };

    const handleDeleteMonster = () => {
        if (!live) return;
        // Like every other delete in the app: the bestiary (and its cloud copy) loses the monster for good
        if (!window.confirm(formatMessage(t('gm.enclib.deleteConfirm'), { name: listName(live) }))) return;
        const idToDelete = live.id;
        const next = commitMonsters(current => current.filter(m => m.id !== idToDelete));
        if (!next) return;
        if (selectedId === idToDelete) setSelectedId(next[0]?.id ?? '');
        // The «saved» line of the removed monster must not stay under the next one
        setStatus('');
    };

    const handleMonsterChange = (updated: GMMonster) => {
        if (!selected) return;
        // Only a field change starts a draft. Explicit Save returns to the merged live row.
        const explicitSave = updated === selected;
        if (!explicitSave) setDraft(updated);
        if (!commitMonsters(current => {
            const latest = current.find(m => m.id === updated.id);
            if (!latest) {
                if (!editing && explicitSave) setSelectedId(current[0]?.id ?? '');
                return;
            }
            if (explicitSave) return current;
            const merged = mergeGMFields(selected, updated, latest);
            merged.updatedAt = Math.max(Date.now(), (latest.updatedAt ?? 0) + 1);
            return current.map(m => m.id === updated.id ? merged : m);
        })) return;
        if (explicitSave) setDraft(undefined);
        setStatus('saved');
    };

    const handleStatBlockRollInit = (m: GMMonster, isSecret: boolean, check: MonsterInitiativeCheck) => {
        if (!activeSess?.gm || activeSess.uid !== user?.uid) return;
        // The name the session receives: as written (sessionNames.ts), never the app's own Italian suffix
        const monsterName = writtenMonsterName(m, language) || t('gm.unnamed');
        // F6 L5: with the conditions applied the bonus is the lowered one and the log line says which conditions lowered it
        const note = check.note ?? [];
        const noteText = renderRollLabel(note, t, language);
        rollSessionMonster(dice, m, monsterName, monsterCheckFormula(check.bonus), `${monsterName}: ${t('gm.sessionInitiative')}${noteText}`, isSecret, check, [{ s: `${monsterName}: ` }, { k: 'gm.sessionInitiative' }, ...note]);
    };

    // The conditions of the stat block come from one table row of the selected monster (the chosen one, else the latest)
    const monsterRows = combatantsOfMonster(sessionMonsters, selectedId);
    const combatant = pickCombatant(sessionMonsters, selectedId, chosenCombatantId);
    // «In table: N» is the initiative of that same row
    const isInInitiative = !!combatant;
    const currentInit = combatant?.total ?? 0;
    // Confirmation of an Elite/Weak copy: shown in both tabs, gone after a few seconds or as soon as another monster is selected
    const adjustedNotice = adjustedName !== null && <p className="gm-creatures-copied" role="status">{formatMessage(t('gm.archive.copied'), { name: adjustedName })}</p>;
    // F6 L16-7. Explicit toggle (remembered in the browser); a manual choice of another monster or table row turns it off for this visit only
    const setFollow = (value: boolean) => {
        lastFollowedTurn.current = '';
        setFollowTurn(value);
        writeFollowTurn(value);
    };
    const dropFollowIfChanged = (next: { selectedId?: string; combatantId?: string }) => {
        if (followTurn && !followAfterManualChoice(true, { selectedId, combatantId: combatant?.id }, next)) setFollowTurn(false);
    };
    const chooseMonster = (id: string) => {
        if (!canDiscardDraft()) return;
        dropFollowIfChanged({ selectedId: id });
        setDraft(undefined);
        setStatus('');
        setSelectedId(id);
    };
    const chooseCombatant = (id: string) => {
        dropFollowIfChanged({ combatantId: id });
        setChosenCombatantId(id);
    };
    // F6 L17-6b. A chip of the tracker («Breath 2») opens the stat block of that row: its monster and its table row; on the phone the Monster view
    const openCombatant = (monsterId: string, rowId: string) => {
        dropFollowIfChanged({ selectedId: monsterId, combatantId: rowId });
        setSelectedId(monsterId);
        setChosenCombatantId(rowId);
        if (phoneViews) chooseMobileView('monster');
    };
    // F6 L17-6b. Recharge counters of the bound row: only for the GM of a session with a GM (the counters live in the GM-only document)
    const recharge = isSessionGm && activeSess?.code && !sessionGmless && combatant ? (() => {
        const code = activeSess.code, rowId = combatant.id;
        return {
            cooldowns: combatant.cooldowns,
            round: sessionRound,
            onOp: (op: StatsOp) => updateSessionMonsterStats(code, rowId, op),
        };
    })() : undefined;
    // F6 L17-9. «Apply to…»: only for the GM of a session with a GM; the attacking row itself is not a target
    const strikeApplyTargets = isSessionGm && activeSess?.code ? (() => {
        const code = activeSess.code;
        const playerName = playerNames(sessionMembers, t('character.player'));
        return {
            ...buildStrikeApplyTargets({
                rows: sessionMonsters.map(row => ({ ...row, name: shownRowName(row) })), excludeRowId: combatant?.id, gmless: sessionGmless,
                players: sessionMembers.map(member => ({ uid: member.uid, characterName: playerName(member).name })),
            }),
            onMonsterCondition: (id: string, op: ConditionOp) => updateSessionMonsterConditions(code, id, op),
            onPlayerCondition: (uid: string, op: ConditionOp) => updateSessionPlayerConditions(code, uid, op),
        };
    })() : undefined;
    const combatantLabel = (row: InitiativeEntry, index: number) =>
        monsterRows.filter(other => other.name === row.name).length > 1 ? `${shownRowName(row)} (${index + 1})` : shownRowName(row);

    return (
        <div className={`gm-page${mode === 'combat' ? ' gm-page--combat' : ''}`} data-gm-view={phoneViews ? shownView : undefined}>
            {/* F6 L16-3: testata in una riga (titolo, tre modi, controlli di sessione). I controlli della sessione attiva (codice, copia,
                link, disconnetti) li monta GMSessionManager nello slot `gm-header-session` (portale); negli altri modi resta il solo codice. */}
            <header className="gm-header">
                <h1 className="gm-header-title">{t('gm.title')}</h1>

                {/* Mode Switcher Tabs */}
                <div className="gm-mode-tabs">
                <button
                    type="button"
                    className={`gm-mode-tab ${mode === 'combat' ? 'active' : ''}`}
                    onClick={() => {
                        if (!canDiscardDraft()) return;
                        setMode('combat');
                        setSearchParams({ tab: 'combat' });
                    }}
                >
                    <Icon name="swords" /> {t('gm.tabCombat')}
                </button>
                <button
                    type="button"
                    className={`gm-mode-tab ${mode === 'editor' ? 'active' : ''}`}
                    onClick={() => {
                        setMode('editor');
                        setSearchParams({ tab: 'editor' });
                    }}
                >
                    <Icon name="edit" /> {t('gm.tabEditor')}
                </button>
                <button
                    type="button"
                    className={`gm-mode-tab ${mode === 'archive' ? 'active' : ''}`}
                    onClick={() => {
                        if (!canDiscardDraft()) return;
                        setMode('archive');
                        setSearchParams({ tab: 'archive' });
                    }}
                >
                    <Icon name="search" /> {t('gm.tabArchive')}
                </button>
                </div>

                {/* Mazzo dei critici del GM: sempre in testata, così vale in tutti e tre i modi (statblock di combattimento, editor, archivio).
                    I livelli dei PG del tavolo (regola del livello della carta di un mostro) ci sono solo in Combattimento, dove la pagina ascolta i membri:
                    negli altri modi la carta di un mostro si pesca a mano */}
                <GmCriticalDeckToggle targetLevels={tablePcLevels(sessionMembers)} />

                <div className="gm-header-session">
                    {!activeSess?.code && <Link to="/join" className="gm-header-join">{t('gm.sessionJoin')}</Link>}
                    {activeSess?.code && mode !== 'combat' && (
                        <span className="gm-header-code" title={`${t('gm.session')}: ${activeSess.code}`}>
                            <Icon name="status-dot" /> {activeSess.code}
                        </span>
                    )}
                    <div className="gm-header-session-slot" ref={setSessionSlot} />
                </div>
            </header>
            {!storageReadable && <GMArchiveWarning source={monsterRecovery} signedIn={!!user} message={t('gm.bestiaryReadError')}
                retry={() => window.dispatchEvent(new CustomEvent(GM_MONSTERS_SYNCED_EVENT))} />}

            {/* Mode 3: Creature archive (Foundry packs): search and filters */}
            {mode === 'archive' && (
                <Suspense fallback={<div className="gm-panel" role="status">{t('gm.archive.loading')}</div>}>
                    <GMCreatureBrowser onCopyToBestiary={handleCopyFromArchive} />
                </Suspense>
            )}

            {/* Mode 1: Combat & Session Table (Split View) */}
            {mode === 'combat' && (
                <div className="gm-combat-workspace">
                    <div className="gm-combat-session-column">
                        <GMSessionManager
                            selectedMonsterId={selectedId}
                            onSelectMonster={chooseMonster}
                            onOpenCombatant={openCombatant}
                            headerSlot={sessionSlot}
                        />
                    </div>

                    <div className="gm-combat-statblock-column">
                        <div className="gm-mobile-lookup">
                            <GMQuickLookup actions={<GMCheatSheet />} />
                        </div>
                        {selected && selectedShown ? (
                            <div className="gm-sticky-statblock gm-mobile-monster">
                                <div className="gm-statblock-selector-card">
                                    <label style={{ margin: 0, fontWeight: 600, color: '#d49a37', whiteSpace: 'nowrap' }}>
                                        {t('gm.selectMonster')}:
                                    </label>
                                    <select
                                        value={selectedId}
                                        onChange={e => chooseMonster(e.target.value)}
                                        style={{
                                            background: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            border: '1px solid var(--border-primary)',
                                            padding: '6px 10px',
                                            borderRadius: '6px'
                                        }}
                                    >
                                        {monsters.map(m => (
                                            <option key={m.id} value={m.id}>
                                                {listName(m)} ({t('gm.level')} {m.level})
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        className="btn btn-secondary"
                                        style={{ padding: '4px 10px', fontSize: '0.8rem' }}
                                        onClick={() => {
                                            setMode('editor');
                                            setSearchParams({ tab: 'editor' });
                                        }}
                                        title={t('gm.editor')}
                                    >
                                        <Icon name="edit" /> {t('gm.editor')}
                                    </button>
                                    <button
                                        type="button"
                                        className={`btn gm-follow-turn ${followTurn ? 'btn-primary' : 'btn-secondary'}`}
                                        aria-pressed={followTurn}
                                        onClick={() => setFollow(!followTurn)}
                                        title={t('gm.followTurn.title')}
                                    >
                                        <Icon name="sync" /> {t('gm.followTurn')}
                                    </button>
                                    {monsterRows.length > 1 && <label className="gm-statblock-combatant">
                                        <span>{t('gm.statBlockCombatant')}:</span>
                                        <select value={combatant?.id ?? ''} onChange={e => chooseCombatant(e.target.value)}>
                                            {monsterRows.map((row, index) => <option key={row.id} value={row.id}>{combatantLabel(row, index)}</option>)}
                                        </select>
                                    </label>}
                                </div>
                                {adjustedNotice}

                                <GMMonsterStatBlock
                                    monster={selectedShown}
                                    adjustSource={selected}
                                    logMonster={selected}
                                    onRollInit={activeSess?.gm && activeSess.uid === user?.uid ? handleStatBlockRollInit : undefined}
                                    isInInitiative={isInInitiative}
                                    currentInit={currentInit}
                                    conditions={combatant ? sanitizeConditions(combatant.conditions) : undefined}
                                    combatantId={combatant?.id}
                                    strikeApplyTargets={strikeApplyTargets}
                                    recharge={recharge}
                                    onSaveAdjusted={handleSaveAdjusted}
                                />
                            </div>
                        ) : (
                            <div className="gm-panel gm-mobile-monster">
                                {storageReadable && <p>{t('gm.empty')}</p>}
                                <button type="button" className="btn btn-primary" disabled={!storageReadable} onClick={handleCreateMonster}>
                                    <Icon name="plus" /> {t('gm.new')}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {phoneViews && <GMMobileBar view={shownView} onChange={chooseMobileView} />}

            {/* Mode 2: Monster Bestiary & Editor */}
            {mode === 'editor' && (
                <>
                    <div className="gm-toolbar" style={{ marginBottom: '16px' }}>
                        <button className="btn btn-primary" disabled={!storageReadable} onClick={handleCreateMonster}>
                            <Icon name="plus" /> {t('gm.new')}
                        </button>
                        <button className="btn btn-secondary" disabled={!selected || !storageReadable} onClick={() => {
                            if (!selected) return;
                            if (!deleted) handleMonsterChange(selected);
                            else if (addMonsterCopy(selected, true)) setStatus('saved');
                        }}>
                            <Icon name="save" /> {t(deleted ? 'gm.saveAsNew' : 'gm.save')}
                        </button>
                        <button className="btn btn-secondary" disabled={!live || !storageReadable} onClick={handleDeleteMonster}>
                            <Icon name="trash" /> {t('gm.delete')}
                        </button>
                    </div>
                    {deleted && storageReadable ? <p role="alert">{t('gm.deletedElsewhere')}</p>
                        : <p role="status">{storageReadable && status && t(`gm.${status}`)}</p>}
                    <GMDamagedCopies key={user?.uid} uid={user?.uid ?? null} />
                    <div className="gm-workspace">
                        <aside className="gm-panel">
                            <h2>{t('gm.monstersTitle')} ({monsters.length})</h2>
                            {storageReadable && monsters.length === 0 && <p>{t('gm.empty')}</p>}
                            <ul className="gm-list">
                                {monsters.map(monster => (
                                    <li key={monster.id}>
                                        <button
                                            className={`btn ${selectedId === monster.id ? 'btn-primary' : 'btn-secondary'}`}
                                            aria-pressed={selectedId === monster.id}
                                            onClick={() => chooseMonster(monster.id)}
                                        >
                                            {listName(monster)} · {t('gm.level')} {monster.level}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </aside>
                        {selected && selectedShown && (
                            <>
                                {storageReadable && <GMMonsterEditor key={selected.id} monster={selected} onChange={handleMonsterChange} />}
                                {adjustedNotice}
                                <GMMonsterStatBlock
                                    monster={selectedShown}
                                    adjustSource={selected}
                                    logMonster={selected}
                                    onRollInit={activeSess?.gm && activeSess.uid === user?.uid ? handleStatBlockRollInit : undefined}
                                    isInInitiative={isInInitiative}
                                    currentInit={currentInit}
                                    onSaveAdjusted={handleSaveAdjusted}
                                />
                            </>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}
