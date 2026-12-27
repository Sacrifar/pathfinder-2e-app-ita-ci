import { formatMessage } from '../../utils/formatMessage';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import type { EquippedItem } from '../../types/character';
import type { CoinShareWithId, Member } from '../../services/gmSession';
import '../../styles/gm-item-library.css';
import { loadGMItemLibrary, copyGMItem } from '../../utils/gmItemLibrary';
import { cpToCoins } from '../../utils/coinPurse';
import { generateId } from '../../utils/uuid';
import { treasureLedgerKey, treasurePendingKey } from '../../utils/sessionLocalKeys';
import {
    appendTreasureLedger, clearPendingItemGiftId, clearTreasureLedger, pendingItemGiftId, compareWithTreasureTable, coinsToCp, ledgerTotalCp,
    ledgerUnpriced, loadTreasureLedger, parseCoinAmount, planCoinDistribution, priceGpToCp, type CoinDistributionMode, type TreasureCoins, type TreasureLedgerEntry,
    loadCoinDeliveries, updateCoinDelivery, type CoinDelivery,
} from '../../utils/treasure';
import {
    catalogEntryToEquipped, searchTreasureCatalog, treasureCatalog, type TreasureCatalogEntry,
} from '../../utils/treasureItems';

/** Meno di questo e' il tetto delle consegne di monete in un colpo solo (una `exists()` delle regole per destinatario). */
const MAX_RECIPIENTS = 15;
const COIN_TYPES = ['pp', 'gp', 'sp', 'cp'] as const;

export interface GMTreasurePanelProps {
    /** Senza sessione il pannello resta consultabile ma non consegna */
    sessionCode?: string;
    /** Giocatori connessi */
    members: Member[];
    /** Anche i disconnessi sono ancora membri e possono ricevere una quota già promessa. */
    roster?: Member[];
    /** Una consegna per destinatario, ciascuna con il proprio id stabile (`saleId`, vedi `pendingCoinGiftIds`) */
    onSendCoins: (shares: CoinShareWithId[], onSlow: () => void) => Promise<void>;
    /** `giftId`: id stabile del dono per destinatario+oggetto+quantita' (rinvio senza duplicati) */
    onSendItem: (uid: string, item: EquippedItem, giftId: string) => Promise<void>;
}


// Cambiare linguetta smonta il pannello. L'invio e la conferma appartengono alla sessione.
type CoinStatus = 'sending' | 'slow' | 'coinsSent' | 'unknown' | 'error' | '';
const inFlight = new Map<string, 'sending' | 'slow'>();
const listeners = new Set<(code: string, status: CoinStatus, ledger?: TreasureLedgerEntry[]) => void>();
function notifyCoins(code: string, status: CoinStatus, ledger?: TreasureLedgerEntry[]) {
    if (status === 'sending' || status === 'slow') inFlight.set(code, status);
    else inFlight.delete(code);
    listeners.forEach(listener => listener(code, status, ledger));
}

function coinsText(cp: number, t: (key: string) => string): string {
    const coins = cpToCoins(cp);
    const parts = COIN_TYPES.filter(type => coins[type] > 0).map(type => `${coins[type]} ${t(`currency.${type}`).toLowerCase()}`);
    return parts.length > 0 ? parts.join(', ') : `0 ${t('currency.cp').toLowerCase()}`;
}

const SEND_LEASE_MS = 90_000;
const leaseActive = (d: CoinDelivery) => (d.sendingUntil ?? 0) > Date.now();

// Hold the lock through the actual reply, even after the slow notice or a tab change.
// Never queue a decision taken while another tab was still sending.
async function withCoinLock(code: string, action: (leaseOnly: boolean) => void | Promise<void>) {
    let granted = false;
    try {
        if (navigator.locks) {
            return await navigator.locks.request(treasurePendingKey(code), { ifAvailable: true }, lock => {
                if (!lock) return;
                granted = true;
                if (!loadCoinDeliveries(code).some(d => d.leaseOnly && leaseActive(d))) return action(false);
            });
        }
    } catch (error) {
        // Never repeat work that failed inside an acquired lock.
        if (granted) throw error;
    }
    if (!loadCoinDeliveries(code).some(leaseActive)) return action(true);
}

function resolveCoins(code: string, delivery: CoinDelivery, entry?: TreasureLedgerEntry) {
    void withCoinLock(code, () => {
        if (!updateCoinDelivery(code, delivery, 'close')) return;
        notifyCoins(code, entry ? 'coinsSent' : '', entry ? appendTreasureLedger(code, entry) : loadTreasureLedger(code));
    });
}

export function GMTreasurePanel({ sessionCode, members, roster = members, onSendCoins, onSendItem }: GMTreasurePanelProps) {
    const { t, language } = useLanguage();
    // A sheet without a name publishes '': the GM reads the default name in their own language (FL-A3)
    const memberName = (member: Member) => member.characterName || t('character.unnamed');
    const [deliveries, setDeliveries] = useState(() => sessionCode ? loadCoinDeliveries(sessionCode) : []);
    const [discard, setDiscard] = useState<string>();
    const draft = deliveries[0];
    const [coins, setCoins] = useState<Record<keyof TreasureCoins, string>>(draft?.coins ?? { pp: '', gp: '', sp: '', cp: '' });
    const [mode, setMode] = useState<CoinDistributionMode>(draft?.mode ?? 'each');
    const [picked, setPicked] = useState<string[] | null>(() => draft?.shares.map(s => s.uid) ?? null); // null = tutti i connessi
    const [itemBusy, setBusy] = useState(false);
    const [status, setStatus] = useState<CoinStatus | 'itemSent'>(() => inFlight.get(sessionCode ?? '') ?? (draft?.failed ? 'error' : ''));
    // Keep the choices hidden until we know the sender has gone away.
    const [released, setReleased] = useState<CoinDelivery>();
    const attempt = deliveries.find(d => d.sendingUntil);
    const sendingCoins = status === 'sending' || status === 'slow';
    const otherTab = !sendingCoins && !!attempt && released !== attempt;
    const busy = itemBusy || sendingCoins || otherTab;
    useEffect(() => {
        if (!sessionCode || !otherTab || !attempt) return;
        setDiscard(undefined);
        // A tab closing releases its lock without writing to storage.
        let stopped = false;
        let timer: ReturnType<typeof setTimeout>;
        const check = async () => {
            const snapshot = attempt.leaseOnly ? undefined : await navigator.locks?.query().catch(() => undefined);
            if (stopped) return;
            const held = snapshot?.held?.some(lock => lock.name === treasurePendingKey(sessionCode)) ?? leaseActive(attempt);
            if (held) timer = setTimeout(check, 500);
            else setReleased(attempt);
        };
        void check();
        return () => { stopped = true; clearTimeout(timer); };
    }, [sessionCode, attempt, otherTab]);
    const [ledger, setLedger] = useState<TreasureLedgerEntry[]>(() => (sessionCode ? loadTreasureLedger(sessionCode) : []));
    const [partyLevel, setPartyLevel] = useState(String(draft?.entry.level ?? 1));
    const [playersOverride, setPlayersOverride] = useState('');
    const sending = useRef(false);
    const observed = useRef(attempt);
    useEffect(() => {
        const receive = (code: string, state: CoinStatus, entries?: TreasureLedgerEntry[]) => {
            if (code !== sessionCode) return;
            setStatus(state);
            setDeliveries(loadCoinDeliveries(code));
            if (entries) {
                setLedger(entries);
                setPicked(null);
                setDiscard(undefined);
                setCoins({ pp: '', gp: '', sp: '', cp: '' });
            }
        };
        const sync = ({ key, oldValue }: StorageEvent) => {
            if (!sessionCode) return;
            const pendingKey = treasurePendingKey(sessionCode);
            if (key !== null && key !== treasureLedgerKey(sessionCode) && key !== pendingKey) return;
            const entries = loadTreasureLedger(sessionCode);
            const saved = loadCoinDeliveries(sessionCode);
            setLedger(entries);
            setDeliveries(saved);
            if (inFlight.has(sessionCode)) return;
            // The ledger and pending list generate separate events. For a fast reply
            // even the first event can arrive after both writes have completed.
            const previous = observed.current ?? (key === pendingKey && oldValue
                ? loadCoinDeliveries(sessionCode, oldValue).find(d => d.sendingUntil) : undefined);
            const active = saved.find(d => d.sendingUntil);
            if (previous && entries.some(e => e.id === previous.entry.id)) {
                setStatus('coinsSent');
                const ids = picked ?? members.map(m => m.uid);
                if (mode === previous.mode && coinsToCp(coins) === coinsToCp(previous.coins)
                    && ids.length === previous.shares.length && previous.shares.every(s => ids.includes(s.uid))) {
                    setPicked(null);
                    setCoins({ pp: '', gp: '', sp: '', cp: '' });
                }
            } else if (saved[0]?.failed) setStatus('error');
            else if (active || previous) setStatus('');
            observed.current = active;
            if (!saved.length) setDiscard(undefined);
        };
        window.addEventListener('storage', sync);
        listeners.add(receive);
        return () => { listeners.delete(receive); window.removeEventListener('storage', sync); };
    }, [sessionCode, coins, members, mode, picked]);

    const [query, setQuery] = useState('');
    const [libraryId, setLibraryId] = useState('');
    const [chosen, setChosen] = useState<TreasureCatalogEntry | null>(null);
    const [quantity, setQuantity] = useState('1');
    const [itemTarget, setItemTarget] = useState('');
    const library = useMemo(() => loadGMItemLibrary(), []);
    // One catalog for the whole search: a new one at every letter would prepare all its names again
    const searching = query.trim().length >= 2;
    const catalog = useMemo(() => (searching ? treasureCatalog() : []), [searching]);
    const findFormer = useFormerNames();
    const results = useMemo(() => searchTreasureCatalog(catalog, query, findFormer), [catalog, query, findFormer]);

    const recipients = members.filter(m => !picked || picked.includes(m.uid));
    const selectedUids = recipients.map(m => m.uid);
    const totalCp = coinsToCp(coins);
    const proposed = planCoinDistribution(totalCp, recipients.length, mode);
    const level = Math.min(20, Math.max(1, parseCoinAmount(partyLevel) || 1));
    const byUid = new Map(roster.map(m => [m.uid, memberName(m)]));
    const prepare = (delivery: CoinDelivery) => {
        const { shares, entry } = delivery;
        const names = shares.map((s, i) => entry.recipients[i] || byUid.get(s.uid) || t('character.unnamed'));
        const remaining = shares.filter(s => byUid.has(s.uid));
        const departed = names.filter((_, i) => !byUid.has(shares[i].uid));
        const original = { ...entry, recipients: names, label: entry.label || coinsText(shares[0].copper, t), at: entry.at || Date.now(), level: entry.level ?? level };
        const sent = { ...original, recipients: names.filter((_, i) => byUid.has(shares[i].uid)), valueCp: remaining.reduce((n, s) => n + s.copper, 0) };
        return { remaining, departed, original, sent };
    };
    const pending = deliveries.filter(d => !d.failed);
    const findRetry = (saved: CoinDelivery[]) => saved.find(d => {
        if (d.failed) return false;
        const sameSplit = mode === 'split' && d.mode === 'split' && coinsToCp(d.coins) === totalCp;
        return d.shares.some(s => selectedUids.includes(s.uid) && (sameSplit || s.copper === proposed.shareCp));
    });
    const retry = findRetry(pending);
    const preview = retry && prepare(retry);
    const plan = retry ? planCoinDistribution(coinsToCp(retry.coins), retry.shares.length, retry.mode) : proposed;
    const canSendCoins = !!sessionCode && !busy && plan.shareCp > 0 && recipients.length <= MAX_RECIPIENTS && (!preview || preview.remaining.length > 0);

    const toggle = (uid: string, on: boolean) => setPicked(current => {
        const base = current ?? members.map(m => m.uid);
        return on ? [...base, uid] : base.filter(id => id !== uid);
    });

    const record = (entry: TreasureLedgerEntry) => setLedger(appendTreasureLedger(sessionCode!, { ...entry, level }));

    const sendCoins = (original?: CoinDelivery) => {
        if (!sessionCode || (!original && !canSendCoins) || sending.current || inFlight.has(sessionCode)) return;
        return withCoinLock(sessionCode, leaseOnly => deliverCoins(sessionCode, leaseOnly, original));
    };
    const deliverCoins = async (sessionCode: string, leaseOnly: boolean, original?: CoinDelivery) => {
        const saved = loadCoinDeliveries(sessionCode);
        const existing = original ? saved.find(d => d.entry.id === original.entry.id) : findRetry(saved);
        // A storage event can arrive after this click. Never silently change what the button promised.
        if (existing?.entry.id !== original?.entry.id) { setDeliveries(saved); return; }
        const failed = saved.filter(d => d.failed).flatMap(d => d.shares);
        const shares = existing?.shares ?? recipients.map(({ uid }) => {
            const copper = plan.shareCp;
            return { uid, copper, saleId: failed.find(s => s.uid === uid && s.copper === copper)?.saleId ?? generateId() };
        });
        const delivery: CoinDelivery = existing ?? {
            coins, mode, shares,
            entry: { id: shares.map(s => s.saleId).join('+'), level, at: Date.now(), kind: 'coin', recipients: recipients.map(memberName), valueCp: plan.totalCp, label: coinsText(plan.shareCp, t) },
        };
        const { remaining, sent, original: fullEntry } = prepare(delivery);
        if (!remaining.length) return;
        // A failed retry leaves the original delivery available for manual confirmation.
        const unconfirmed = { ...delivery, entry: fullEntry, sendingUntil: undefined, leaseOnly: undefined };
        const markSending = (action: 'start' | 'pending') =>
            updateCoinDelivery(sessionCode, { ...unconfirmed, leaseOnly, sendingUntil: Date.now() + SEND_LEASE_MS }, action);
        markSending('start');
        // Without Web Locks a closed sender stops renewing its deadline.
        const renewal = leaseOnly ? setInterval(() => markSending('pending'), 20_000) : undefined;
        notifyCoins(sessionCode, 'sending');
        try {
            await onSendCoins(remaining, () => notifyCoins(sessionCode, 'slow'));
            // A server confirmation still counts after a discard in another tab.
            // The ledger already deduplicates confirmations by delivery id.
            const entries = appendTreasureLedger(sessionCode, sent);
            updateCoinDelivery(sessionCode, delivery, 'close');
            notifyCoins(sessionCode, 'coinsSent', entries);
        } catch (err) {
            console.error('Treasure coins failed:', err);
            const code = (err as { code?: string } | null)?.code;
            const uncertain = code && !['permission-denied', 'invalid-argument', 'unauthenticated'].includes(code);
            // Il rifiuto di un ritentativo non chiarisce se il primo invio sia arrivato.
            updateCoinDelivery(sessionCode, unconfirmed, !uncertain && !original ? 'failed' : 'pending');
            notifyCoins(sessionCode, uncertain ? 'unknown' : 'error');
        } finally { clearInterval(renewal); }
    };

    const itemQuantity = Math.max(1, parseCoinAmount(quantity) || 1);
    const lotSize = chosen?.qty ?? 1;
    const libraryEntry = library.find(entry => entry.id === libraryId);
    const itemLabel = chosen ? (language === 'it' && chosen.nameIt ? chosen.nameIt : chosen.name) : libraryEntry?.item.name ?? '';
    const canSendItem = !!sessionCode && !busy && !!itemTarget && members.some(m => m.uid === itemTarget) && (!!chosen || !!libraryEntry);

    const sendItem = async () => {
        if (!canSendItem || sending.current) return;
        sending.current = true; setBusy(true); setStatus('');
        try {
            const item = chosen ? catalogEntryToEquipped(chosen, itemQuantity) : copyGMItem(libraryEntry!.item, itemQuantity);
            const priceCp = priceGpToCp(chosen ? chosen.priceGp : libraryEntry!.item.custom?.priceGp ?? 0);
            // Stesso destinatario + oggetto + quantita' = stesso documento finche' non e' confermato: un rinvio non duplica
            const itemKey = chosen ? `${chosen.kind}:${chosen.id}` : `lib:${libraryEntry!.id}`;
            const giftId = pendingItemGiftId(sessionCode!, itemTarget, itemKey, itemQuantity, generateId);
            await onSendItem(itemTarget, item, giftId);
            clearPendingItemGiftId(sessionCode!, itemTarget, itemKey, itemQuantity);
            const target = members.find(m => m.uid === itemTarget)!;
            record({
                id: generateId(), at: Date.now(), kind: 'item', recipients: [memberName(target)], valueCp: priceCp * itemQuantity,
                label: `${itemLabel} ×${item.quantity}`, ...(priceCp === 0 ? { unpriced: true } : {}),
            });
            setStatus('itemSent');
        } catch (err) {
            console.error('Treasure item failed:', err);
            setStatus('error');
        } finally { sending.current = false; setBusy(false); }
    };

    const players = parseCoinAmount(playersOverride) || members.length || 4;
    const comparison = compareWithTreasureTable(ledgerTotalCp(ledger, level), level, players);
    const unpriced = ledgerUnpriced(ledger, level);
    const fmtGp = (value: number) => (Math.round(value * 100) / 100).toLocaleString(language === 'it' ? 'it-IT' : 'en-US');

    return (
        <section className="gm-treasure" aria-label={t('gm.treasure.title')}>
            <h2>{t('gm.treasure.title')}</h2>
            <p>{t('gm.treasure.intro')}</p>
            {!sessionCode && <p role="status">{t('gm.treasure.noSession')}</p>}
            {sessionCode && members.length === 0 && <p role="status">{t('gm.itemLibraryNoPlayers')}</p>}

            <fieldset disabled={busy}>
                <legend>{t('gm.treasure.coins')}</legend>
                <p className="gm-treasure-coins-help">{t('gm.treasure.coinsHelp')}</p>
                {COIN_TYPES.map(type => (
                    <div className="form-group" key={type}>
                        <label htmlFor={`gm-treasure-${type}`}>{t(`currency.${type}`)}</label>
                        <input id={`gm-treasure-${type}`} type="number" min={0} step={1} inputMode="numeric" value={coins[type]}
                            onChange={event => setCoins(current => ({ ...current, [type]: event.target.value }))} />
                    </div>
                ))}
                <div role="radiogroup" aria-label={t('gm.treasure.mode')}>
                    <label className="gm-item-gift-recipient">
                        <input type="radio" name="gm-treasure-mode" checked={mode === 'each'} onChange={() => setMode('each')} />
                        {t('gm.treasure.modeEach')}
                    </label>
                    <label className="gm-item-gift-recipient">
                        <input type="radio" name="gm-treasure-mode" checked={mode === 'split'} onChange={() => setMode('split')} />
                        {t('gm.treasure.modeSplit')}
                    </label>
                </div>
                <fieldset>
                    <legend>{t('gm.itemLibraryRecipients')}</legend>
                    {members.map(member => (
                        <label className="gm-item-gift-recipient" key={member.uid}>
                            <input type="checkbox" checked={selectedUids.includes(member.uid)} onChange={event => toggle(member.uid, event.target.checked)} />
                            {memberName(member)} ({member.rollerName})
                        </label>
                    ))}
                </fieldset>
                {recipients.length > MAX_RECIPIENTS && <p role="alert">{t('gm.treasure.tooMany')}</p>}
                {plan.shareCp > 0 && (
                    <p data-testid="gm-treasure-plan">
                        {`${t('gm.treasure.each')}: ${coinsText(plan.shareCp, t)} · ${t('gm.treasure.total')}: ${coinsText(preview?.sent.valueCp ?? plan.totalCp, t)}`}
                        {plan.remainderCp > 0 && ` · ${t('gm.treasure.remainder')}: ${coinsText(plan.remainderCp, t)}`}
                    </p>
                )}
                {plan.remainderCp > 0 && <p>{t('gm.treasure.remainderHelp')}</p>}
                {!busy && preview && <p role="status">{t(preview.departed.length ? 'gm.treasure.retryRemaining' : 'gm.treasure.retryWhole')} {preview.sent.recipients.join(', ')}</p>}
                <button type="button" className="btn btn-primary" disabled={!canSendCoins} onClick={() => { void sendCoins(retry); }}>
                    {busy ? t('gm.giftSending') : t('gm.treasure.sendCoins')}
                </button>
            </fieldset>

            {!busy && sessionCode && pending.map(delivery => {
                const { remaining, departed, original } = prepare(delivery);
                return (
                    <div key={original.id}>
                        <p role="alert">{t('gm.treasure.coinsUnknown')} {original.recipients.join(', ')} · {coinsText(delivery.shares[0].copper, t)} {t('gm.treasure.each').toLowerCase()}</p>
                        {departed.length > 0 && <p>{formatMessage(t('gm.treasure.departed'), { names: departed.join(', ') })}</p>}
                        <button type="button" className="btn btn-primary" disabled={!remaining.length} onClick={() => { void sendCoins(delivery); }}>{t('gm.treasure.retry')}</button>
                        <button type="button" className="btn btn-secondary" onClick={() => resolveCoins(sessionCode, delivery, original)}>{t('gm.treasure.arrived')}</button>
                        {discard === original.id ? (
                            <div role="alertdialog" aria-label={t('gm.treasure.notArrived')}>
                                <p>{t('gm.treasure.discardAsk')}</p>
                                <button type="button" className="btn btn-danger" onClick={() => resolveCoins(sessionCode, delivery)}>{t('gm.treasure.discard')}</button>
                                <button type="button" className="btn btn-ghost" onClick={() => setDiscard(undefined)}>{t('actions.cancel')}</button>
                            </div>
                        ) : <button type="button" className="btn btn-secondary" onClick={() => setDiscard(original.id)}>{t('gm.treasure.notArrived')}</button>}
                    </div>
                );
            })}

            <fieldset disabled={busy}>
                <legend>{t('gm.treasure.item')}</legend>
                {library.length > 0 && (
                    <div className="form-group">
                        <label htmlFor="gm-treasure-library">{t('gm.itemLibraryChoose')}</label>
                        <select id="gm-treasure-library" value={libraryId} onChange={event => { setLibraryId(event.target.value); setChosen(null); }}>
                            <option value="">{t('gm.itemLibrarySelect')}</option>
                            {library.map(entry => <option key={entry.id} value={entry.id}>{entry.item.name}</option>)}
                        </select>
                    </div>
                )}
                <div className="form-group">
                    <label htmlFor="gm-treasure-search">{t('gm.treasure.search')}</label>
                    <input id="gm-treasure-search" type="search" value={query} onChange={event => setQuery(event.target.value)} />
                </div>
                {results.length > 0 && (
                    <ul className="gm-treasure-results">
                        {results.map(entry => (
                            <li key={`${entry.kind}-${entry.id}`}>
                                <button type="button" className="btn btn-secondary" aria-pressed={chosen?.id === entry.id && chosen.kind === entry.kind}
                                    onClick={() => { setChosen(entry); setLibraryId(''); setQuery(''); /* UX-08: the long list closes, the chosen item stays written above the quantity */ }}>
                                    {language === 'it' && entry.nameIt ? entry.nameIt : entry.name}
                                    {entry.level > 0 ? ` (${t('gm.treasure.level')} ${entry.level})` : ''}
                                    <FormerNameNote find={findFormer} category="equipment" item={entry} query={query} />
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {itemLabel && <strong data-testid="gm-treasure-chosen">{itemLabel}</strong>}
                <div className="form-group">
                    <label htmlFor="gm-treasure-quantity">
                        {t('gm.treasure.quantity') + (lotSize > 1 ? ` × ${lotSize} = ${itemQuantity * lotSize}` : '')}
                    </label>
                    <input id="gm-treasure-quantity" type="number" min={1} step={1} value={quantity} onChange={event => setQuantity(event.target.value)} />
                </div>
                <div className="form-group">
                    <label htmlFor="gm-treasure-target">{t('gm.treasure.assignTo')}</label>
                    <select id="gm-treasure-target" value={itemTarget} onChange={event => setItemTarget(event.target.value)}>
                        <option value="">{t('gm.treasure.pickPlayer')}</option>
                        {members.map(member => <option key={member.uid} value={member.uid}>{memberName(member)}</option>)}
                    </select>
                </div>
                <button type="button" className="btn btn-primary" disabled={!canSendItem} onClick={() => { void sendItem(); }}>
                    {busy ? t('gm.giftSending') : t('gm.giveItem')}
                </button>
            </fieldset>

            {status === 'coinsSent' && <p role="status">{t('gm.treasure.coinsSent')}</p>}
            {status === 'slow' && <p role="status">{t('gm.treasure.coinsWaiting')}</p>}
            {otherTab && <p role="status">{t('gm.treasure.sendingElsewhere')}</p>}
            {status === 'itemSent' && <p role="status">{t('gm.itemLibraryGiftSent')}</p>}
            {status === 'error' && <p role="alert">{t('gm.treasure.sendError')}</p>}

            <fieldset>
                <legend>{t('gm.treasure.summary')}</legend>
                <div className="form-group">
                    <label htmlFor="gm-treasure-level">{t('gm.treasure.partyLevel')}</label>
                    <input id="gm-treasure-level" type="number" min={1} max={20} step={1} value={partyLevel} onChange={event => setPartyLevel(event.target.value)} />
                </div>
                <div className="form-group">
                    <label htmlFor="gm-treasure-players">{t('gm.treasure.playerCount')}</label>
                    <input id="gm-treasure-players" type="number" min={1} step={1} placeholder={String(members.length || 4)} value={playersOverride}
                        onChange={event => setPlayersOverride(event.target.value)} />
                </div>
                <p data-testid="gm-treasure-given">{`${t('gm.treasure.given')}: ${fmtGp(comparison.givenGp)} ${t('currency.gp').toLowerCase()}`}</p>
                <p data-testid="gm-treasure-expected">
                    {`${t('gm.treasure.expected')} (${t('gm.treasure.partyLevel').toLowerCase()} ${level}, ${players} ${t(players === 1 ? 'gm.treasure.playerShort' : 'gm.treasure.playersShort')}): ${fmtGp(comparison.expectedGp)} ${t('currency.gp').toLowerCase()}`}
                </p>
                <p data-testid="gm-treasure-status">{t(`gm.treasure.status.${comparison.status}`)}</p>
                {unpriced > 0 && <p>{t('gm.treasure.unpriced').replace('{n}', String(unpriced))}</p>}
                <p>{t('gm.treasure.tableNote')}</p>
                <button type="button" className="btn btn-secondary" disabled={!sessionCode || ledger.length === 0}
                    onClick={() => { if (sessionCode) setLedger(clearTreasureLedger(sessionCode)); }}>
                    {t('gm.treasure.resetLedger')}
                </button>
            </fieldset>
        </section>
    );
}
