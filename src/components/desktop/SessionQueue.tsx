import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { SessionLink } from './SessionLink';
import { TacticSignalNotices } from './TacticSignalNotices';
import { flushSessionRolls, activeSession, heartbeatSession, publishSessionCharacter, watchSessionGifts, deleteSessionGift, takeJoinNotice, waitingTables, type ActiveSession } from '../../services/gmSession';
import { receiveSessionGift } from '../../services/sessionGiftDelivery';
import { isCoinGift, isEffectGift, resolveEffectGift, validCoinGiftCopper, type SessionGift } from '../../utils/sessionGift';
import { effectNameIt } from '../../data/effectLibrary';
import { getGearById } from '../../data/pf2e-loader';
import { cpToCoins } from '../../utils/coinPurse';
import { getCharacter } from '../../utils/characterStorage';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { isCustomLibraryKey, refreshCustomLibraries } from '../../utils/customPack';
import { subscribeCustomArchives } from '../../utils/customArchive';
import { archiveGuard } from '../../utils/archiveSession';
import { getInventoryItemName } from '../../utils/inventoryData';
import { stackQuantity } from '../../utils/containerCopies';
import { getSessionCharacterStats } from '../../services/gmSessionCharacter';
import { loadGameData } from '../../data/gameDataLoader';
import { isGameDataReady, onGameDataSet } from '../../data/gameDataStore';
import { sessionMemberSlot } from '../../utils/sessionMemberStorage';
import { safeAccountName } from '../../utils/sessionPlayerNames';
import type { Member } from '../../services/gmSession';
import { reportSessionListenerFailure } from '../../services/sessionFeedback';
function formatCoinsText(cp: number, t: (key: string) => string): string {
    const coins = cpToCoins(cp);
    const parts = (['pp', 'gp', 'sp', 'cp'] as const).filter(type => coins[type] > 0).map(type => `${coins[type]} ${t(`currency.${type}`).toLowerCase()}`);
    return parts.length > 0 ? parts.join(', ') : `0 ${t('currency.cp').toLowerCase()}`;
}
export function SessionQueue() {
    const { user } = useAuth(); const { t, language } = useLanguage(); const [error, setError] = useState(false); const [active, setActive] = useState(activeSession);
    const [giftNotices, setGiftNotices] = useState<{ id: string; fromName: string; itemName: string; characterName: string; coinCp?: number; isEffect?: boolean }[]>([]);
    // The gift listener must not restart when the language changes: it reads the current language through a ref
    const languageRef = useRef(language);
    languageRef.current = language;
    const [giftError, setGiftError] = useState(false);
    const [waiting, setWaiting] = useState<string[]>([]);
    const [joined, setJoined] = useState<ActiveSession & { failed?: boolean } | null>(null);
    // On phones the session lives in the sheet itself (status dot and Initiative tab), so the floating bar is desktop-only.
    const isMobile = useMediaQuery('(max-width: 767.98px)');
    // The desktop character sheet shows the session link in its top bar instead.
    // The GM panel (/gm/*) shows the session code and its controls in its own header (F6 L16-3), so there the floating chip would only cover content.
    const pathname = useLocation().pathname;
    const hideFloatingLink = pathname.startsWith('/sheet') || pathname.startsWith('/gm');
    useEffect(() => {
        flushSessionRolls(); const timer = window.setInterval(flushSessionRolls, 15000);
        heartbeatSession(); const presenceTimer = window.setInterval(heartbeatSession, 30000);
        const fail = () => setError(true); const cleared = () => setError(false);
        const update = () => {
            const session = activeSession();
            setActive(session);
            setWaiting(user?.uid ? waitingTables(user.uid) : []);
            const notice = takeJoinNotice();
            setJoined(previous => {
                const next = notice ?? previous;
                if (next?.failed) return !session && user?.uid === next.uid ? next : null;
                return session && !session.gm && session.uid === next?.uid && session.code === next.code ? next : null;
            });
        };
        update();
        window.addEventListener('pf2e-join-failed', update);
        window.addEventListener('online', flushSessionRolls); window.addEventListener('pf2e-session-error', fail); window.addEventListener('pf2e-session', update); window.addEventListener('pf2e-session-removed', cleared); window.addEventListener('pf2e-session-deleted', cleared); window.addEventListener('pf2e-session-left', cleared);
        return () => { clearInterval(timer); clearInterval(presenceTimer); window.removeEventListener('pf2e-join-failed', update); window.removeEventListener('online', flushSessionRolls); window.removeEventListener('pf2e-session-error', fail); window.removeEventListener('pf2e-session', update); window.removeEventListener('pf2e-session-removed', cleared); window.removeEventListener('pf2e-session-deleted', cleared); window.removeEventListener('pf2e-session-left', cleared); };
    }, [user?.uid]);
    // Publishing the sheet and receiving gifts need the game data (getSessionCharacterStats, receiveSessionGift...), which the app loads
    // on demand (phase 8): SessionQueue is mounted on every page, home included, so it asks for them only when a player session is active.
    const playerSessionActive = !!active && !active.gm && active.uid === user?.uid;
    const [dataReady, setDataReady] = useState(isGameDataReady);
    // Un tentativo fallito (rete caduta) non chiude la partita: si riprova quando torna la rete, e se i dati arrivano da un'altra parte
    // (il gate di una rotta, un altro tentativo) il personaggio viene pubblicato comunque.
    const [dataAttempt, setDataAttempt] = useState(0);
    const dataFailedRef = useRef(false);
    useEffect(() => {
        if (dataReady) return;
        const markReady = () => {
            // Il controllo e' differito: se un listener di setGameData lancia, i dati tornano «non pronti» nello stesso giro sincrono
            queueMicrotask(() => {
                if (!isGameDataReady()) return;
                setDataReady(true);
                if (dataFailedRef.current) { dataFailedRef.current = false; setError(false); }
            });
        };
        const stopListening = onGameDataSet(markReady);
        const retry = () => { if (dataFailedRef.current) setDataAttempt(n => n + 1); };
        window.addEventListener('online', retry);
        return () => { stopListening(); window.removeEventListener('online', retry); };
    }, [dataReady]);
    useEffect(() => {
        if (!playerSessionActive || dataReady) return;
        let cancelled = false;
        loadGameData().then(
            () => { if (!cancelled) setDataReady(true); },
            err => { console.error('Game data unavailable for the session', err); dataFailedRef.current = true; if (!cancelled) setError(true); },
        );
        return () => { cancelled = true; };
    }, [playerSessionActive, dataReady, dataAttempt]);
    useEffect(() => {
        if (!active || active.gm || active.uid !== user?.uid || !dataReady) return;
        let timer: ReturnType<typeof setTimeout> | undefined;
        const current = archiveGuard();
        const publish = () => {
            if (!current()) return;
            try {
                const selected = sessionMemberSlot().read();
                const member = JSON.parse(selected || 'null') as Member | null;
                if (!member || member.uid !== active.uid) return;
                refreshCustomLibraries();
                const character = getCharacter(member.characterId);
                if (!character) return;
                const stats = getSessionCharacterStats(prepareStoredCharacter(character));
                // Another tab may have switched sheets while we calculated the stats.
                if (sessionMemberSlot().read() === selected) publishSessionCharacter(stats);
            } catch (e) { console.error('Session character unavailable', e); setError(true); }
        };
        const schedule = () => { clearTimeout(timer); timer = setTimeout(publish, 200); };
        // Local sheet changes, cloud sync, and other tabs all refresh the selected member.
        const storage = (e: StorageEvent) => { if (isCustomLibraryKey(e.key) || e.key === 'pf2e-characters') schedule(); };
        publish();
        const unsubscribe = subscribeCustomArchives(schedule);
        window.addEventListener('pf2e-characters-changed', schedule);
        window.addEventListener('pf2e-characters-synced', schedule);
        window.addEventListener('storage', storage);
        return () => { unsubscribe(); clearTimeout(timer); window.removeEventListener('pf2e-characters-changed', schedule); window.removeEventListener('pf2e-characters-synced', schedule); window.removeEventListener('storage', storage); };
    }, [active, user?.uid, dataReady]);
    // Switching characters republishes the sheet but keeps the original notice timeout.
    useEffect(() => {
        setGiftNotices([]);
    }, [active?.code, active?.uid, user?.uid]);
    useEffect(() => {
        setGiftError(false);
        if (!active || active.gm || active.uid !== user?.uid || !dataReady) return;
        let stopped = false;
        let pending: SessionGift[] = [];
        const deleting = new Set<string>();
        const failed = new Set<string>();
        const delays = new Map<string, number>();
        const retries = new Map<string, ReturnType<typeof setTimeout>>();
        let listenerFailed = false;
        const current = archiveGuard();
        const receive = () => {
            if (stopped || !current()) return;
            for (const gift of pending) {
                if (deleting.has(gift.id) || retries.has(gift.id)) continue;
                try {
                    const member = JSON.parse(sessionMemberSlot().read() || 'null') as Member | null;
                    if (!member || member.uid !== active.uid) continue;
                    const character = receiveSessionGift(member.characterId, gift, member.uid);
                    const effectDef = isEffectGift(gift) ? resolveEffectGift(gift) : undefined;
                    const copies = gift.item && (gift.item.isContainer || (getGearById(gift.item.id)?.qty ?? 1) > 1)
                        ? stackQuantity(gift.item) : 1;
                    if (character) setGiftNotices(notices => [...notices, {
                        // Only legacy GM gifts (items and effects) could carry an account email.
                        id: gift.id, fromName: isCoinGift(gift) ? gift.fromName : safeAccountName(gift.fromName) || 'GM', characterName: character.name,
                        // UX-07: the item carries the English data name; the notice shows the name of the inventory (localized through the item id, game data ready here)
                        itemName: effectDef ? (languageRef.current === 'it' ? effectNameIt(effectDef) ?? effectDef.name : effectDef.name)
                            : gift.item ? getInventoryItemName(gift.item, languageRef.current === 'it' ? 'it' : 'en') + (copies > 1 ? ` ×${copies}` : '') : '',
                        coinCp: isCoinGift(gift) ? validCoinGiftCopper(gift.copper) : undefined,
                        isEffect: effectDef !== undefined,
                    }]);
                    deleting.add(gift.id);
                    void deleteSessionGift(active.code, active.uid, gift.id).then(() => {
                        pending = pending.filter(g => g.id !== gift.id);
                        delays.delete(gift.id);
                        failed.delete(gift.id);
                        if (!stopped) setGiftError(listenerFailed || failed.size > 0);
                    }).catch(err => {
                        if (stopped || !current()) return;
                        console.error('Session gift acknowledgement failed', err);
                        failed.add(gift.id);
                        setGiftError(true);
                        // Firestore rolls back the optimistic deletion and immediately
                        // emits the same gift again. Only this ID needs to wait.
                        const delay = Math.min(60000, (delays.get(gift.id) ?? 500) * 2);
                        delays.set(gift.id, delay);
                        retries.set(gift.id, setTimeout(() => {
                            retries.delete(gift.id);
                            receive();
                        }, delay));
                    }).finally(() => deleting.delete(gift.id));
                } catch (err) {
                    console.error('Session gift delivery failed', err);
                    failed.add(gift.id);
                    setGiftError(true);
                }
            }
        };
        const stop = watchSessionGifts(active.code, active.uid, (gifts, confirmed) => {
            pending = gifts;
            // An optimistic deletion can arrive even after the promise rejects.
            if (confirmed) for (const id of failed) {
                if (deleting.has(id) || gifts.some(gift => gift.id === id)) continue;
                clearTimeout(retries.get(id));
                retries.delete(id);
                delays.delete(id);
                failed.delete(id);
            }
            if (!failed.size && !listenerFailed) setGiftError(false);
            receive();
        }, err => {
            listenerFailed = true;
            void reportSessionListenerFailure(active.code, err, 'Session gift listener failed', () => { if (!stopped) setGiftError(true); });
        });
        const timer = window.setInterval(receive, 15000);
        const clearRetries = () => {
            retries.forEach(timer => clearTimeout(timer));
            retries.clear();
        };
        const reconnect = () => { clearRetries(); receive(); };
        window.addEventListener('online', reconnect);
        window.addEventListener('pf2e-characters-synced', receive);
        return () => {
            stopped = true; stop(); clearInterval(timer); clearRetries();
            window.removeEventListener('online', reconnect);
            window.removeEventListener('pf2e-characters-synced', receive);
        };
    }, [active, user?.uid, dataReady]);
    useEffect(() => {
        if (!giftNotices.length) return;
        const timer = window.setTimeout(() => setGiftNotices([]), 8000);
        return () => clearTimeout(timer);
    }, [giftNotices]);
    useEffect(() => {
        if (!joined) return;
        const timer = window.setTimeout(() => setJoined(null), 8000);
        return () => clearTimeout(timer);
    }, [joined]);
    const showJoin = joined && (joined.failed ? !active : playerSessionActive) && joined.uid === user?.uid;
    const showNotice = !!showJoin || giftNotices.length > 0 || giftError || waiting.length > 0;
    const giftNotice = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const notice = giftNotice.current;
        if (!isMobile || !notice || typeof ResizeObserver === 'undefined') return;
        // The drawer scrolls independently. Reserve just the visible height, including wrapped names.
        const root = document.documentElement;
        const observer = new ResizeObserver(() => {
            root.style.setProperty('--gift-notice-height', `${notice.offsetHeight}px`);
        });
        observer.observe(notice, { box: 'border-box' });
        return () => {
            observer.disconnect();
            root.style.removeProperty('--gift-notice-height');
        };
    }, [isMobile, showNotice]);
    return (
        <>
            {playerSessionActive && dataReady && <TacticSignalNotices />}
            {showNotice && <div ref={giftNotice} className="gift-notice" role={giftError || joined?.failed || waiting.length ? 'alert' : 'status'}>
                <div className="gift-notice-messages">
                    {waiting.map(code => <div key={`waiting:${code}`}>{t('gm.waitingTable').replace('{code}', code)}</div>)}
                    {showJoin && <div className="session-join-notice">{t(joined.failed ? 'gm.sessionJoinFailed' : 'gm.sessionJoined')}</div>}
                    {giftError && <div>{t('gm.giftReceiveError')}</div>}
                    {giftNotices.map(notice => <div key={notice.id}>{`${t(notice.coinCp !== undefined ? 'gm.coinGiftReceived' : notice.isEffect ? 'gm.effectGiftReceived' : 'gm.giftReceived')}: ${notice.coinCp !== undefined ? formatCoinsText(notice.coinCp, t) : notice.itemName} (${notice.fromName || t('character.player')} → ${notice.characterName || t('character.player')})`}</div>)}
                </div>
                <button type="button" className="gift-notice-close" aria-label={t('actions.close')} onClick={() => { setJoined(null); setGiftNotices([]); setGiftError(false); setWaiting([]); }}><Icon name="close" /></button>
            </div>}
            {active && !isMobile && !hideFloatingLink && <SessionLink floating />}
            {error && (
                <p role="alert" style={{ position: 'fixed', bottom: 42, left: 12, zIndex: 9999, color: '#ef4444', margin: 0, fontSize: '11px', background: 'rgba(0,0,0,0.8)', padding: '2px 8px', borderRadius: '4px' }}>
                    {t('gm.sessionError')}
                </p>
            )}
        </>
    );
}
