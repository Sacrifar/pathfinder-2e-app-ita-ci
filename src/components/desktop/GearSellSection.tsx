import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage } from '../../hooks/useLanguage';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import type { Character, EquippedItem, PendingSale } from '../../types';
import { deliverSale, localSaleAttempt, resolveSale, saleCharacter, watchCharacterSaleLock, watchSaleAttempts, watchSaleLock } from '../../services/sessionSale';
import { itemKey, matchesItemKey } from '../../utils/equipmentInstance';
import { confirmGrantedRemoval } from '../../utils/grantedItemsLabels';
import { activeEquipment } from '../../utils/grantedItemsActive';
import { formatAmount } from '../../utils/currency';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    applySale, cpToCoins, getDefaultSellMode, getItemUnitPriceGp, getStackQuantity, hasSuspendedSaleItem, hasUnlistedMaterialPrice, isItemInUse, isSellable, quoteSale,
    splitProceeds, type SellMode, type SellRequest,
} from '../../utils/sellItems';
import { MAX_COIN_GIFT_RECIPIENTS, activeSession, watchMembers, type ActiveSession, type Member } from '../../services/gmSession';
import { reportSessionListenerFailure } from '../../services/sessionFeedback';
import { COIN_GIFT_MAX_CP } from '../../utils/sessionGift';
import { subscribeSessionChange } from '../../hooks/useSessionCharacterRole';

/** Same lease the GM's table uses: a heartbeat every 30 s, gone after 90 s. */
const PRESENCE_MS = 90000;
const SESSION_CHANGED = Symbol('sessionChanged');
const OTHER_SALE = Symbol('otherSale');

function readActiveSession(): ActiveSession | null {
    try { return activeSession(); } catch { return null; }
}

function sameFund(a: ActiveSession, b: ActiveSession) {
    return !b.gm && a.code === b.code && a.uid === b.uid;
}

function useSaleProgress(saleId?: string) {
    const local = useSyncExternalStore(watchSaleAttempts, () => saleId ? localSaleAttempt(saleId) : undefined, () => undefined);
    const [remote, setRemote] = useState<{ id: string; held: boolean }>();
    useEffect(() => {
        if (!saleId || local) { setRemote(undefined); return; }
        return watchSaleLock(saleId, held => setRemote(previous =>
            previous?.id === saleId && previous.held === held ? previous : { id: saleId, held }));
    }, [saleId, local]);
    // Hide manual actions until the first check, including after a local retry ends.
    const inFlight = !!saleId && (!!local || remote?.id !== saleId || remote.held);
    const [delayed, setDelayed] = useState<string>();
    useEffect(() => {
        if (local || !inFlight) { setDelayed(undefined); return; }
        // Another tab's timeout is private. Count from when this panel sees the lock.
        const timer = setTimeout(() => setDelayed(saleId), 20000);
        return () => clearTimeout(timer);
    }, [inFlight, local, saleId]);
    return { inFlight, isLocal: !!local, slow: local?.slow ?? (inFlight && delayed === saleId) };
}

/**
 * The other characters connected to the session this player joined (common fund candidates). Empty when the player is
 * not in a session or is its GM. Keep the session even if every recipient has disconnected.
 */
function useSessionPeers(enabled: boolean) {
    const [session, setSession] = useState<ActiveSession | null>(readActiveSession);
    const [roster, setRoster] = useState<{ code: string; members: Member[] }>();
    const [now, setNow] = useState(() => Date.now());
    const refresh = useCallback(() => {
        const latest = readActiveSession();
        setSession(latest);
        return latest;
    }, []);
    useEffect(() => subscribeSessionChange(refresh), [refresh]);
    const code = session && !session.gm ? session.code : '';
    useEffect(() => {
        if (!enabled || !code) { setRoster(undefined); return; }
        const stop = watchMembers(code, members => setRoster({ code, members }), error => {
            void reportSessionListenerFailure(code, error, 'Session members unavailable');
            setRoster(undefined);
        });
        const tick = window.setInterval(() => setNow(Date.now()), 30000);
        return () => { stop(); window.clearInterval(tick); };
    }, [enabled, code]);
    if (!enabled || !session || session.gm) return { session: null, peers: [], refresh };
    const members = roster?.code === code ? roster.members : [];
    const peers = members.filter(member => member.uid !== session.uid && !!member.characterId && member.connected && now - (member.lastSeen || 0) < PRESENCE_MS);
    return { session, peers, refresh };
}

interface GearSellSectionProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    /** Display name of an inventory entry (runed names, custom names, localized names) */
    getItemName: (item: EquippedItem) => string;
}

interface SaleLine {
    key: string;
    quantity: number;
    mode: SellMode;
}

/**
 * "Sell" container of the Gear tab: the player drops inventory items in, sees the proceeds worked out by the rules
 * (half Price, full Price for coins/gems/art objects) and sells them in one tap. The container itself never touches
 * the inventory: emptying it cancels the sale.
 */
export const GearSellSection: React.FC<GearSellSectionProps> = ({ character, onCharacterUpdate, getItemName: getBaseItemName }) => {
    const { t, language } = useLanguage();
    const [open, setOpen] = useState(false);
    const [lines, setLines] = useState<SaleLine[]>([]);
    const [pick, setPick] = useState('');
    const focusRateFor = useRef<string | null>(null);
    const [message, setMessage] = useState<string | typeof SESSION_CHANGED | typeof OTHER_SALE>('');
    const [messageIsError, setMessageIsError] = useState(false);
    const [fundSession, setFundSession] = useState<ActiveSession | null>(null);
    const [excluded, setExcluded] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const { session, peers, refresh } = useSessionPeers(open);
    // The new roster can arrive after the session change.
    const messageText = message === SESSION_CHANGED
        ? t(peers.length > 0 ? 'gear.sell.changedSession' : 'gear.sell.changedSessionSolo')
        : message === OTHER_SALE ? t('gear.sell.busyOtherTab') : message;
    // The original request may still hold the character lock after a retry cleared pendingSale.
    useEffect(() => {
        if (!open || message !== OTHER_SALE) return;
        return watchCharacterSaleLock(character.id, held => {
            if (!held) setMessage(previous => previous === OTHER_SALE ? '' : previous);
        });
    }, [open, message, character.id]);
    const pending = character.pendingSale;
    const sameSession = pending && session?.code === pending.code && session.uid === pending.fromUid;
    const { inFlight, isLocal, slow } = useSaleProgress(open ? pending?.saleId : undefined);
    const suspended = !!pending && hasSuspendedSaleItem(character, pending.lines);
    const manual = pending && !inFlight && (suspended || !sameSession || pending.retry === 'refused');

    const equipment = useMemo(() => activeEquipment(character.equipment), [character.equipment]);
    // Lines whose entry is gone (changed elsewhere) are ignored
    const liveLines = lines.filter(line => equipment.some(e => matchesItemKey(e, line.key)));
    const hasLines = liveLines.length > 0;
    const participants = useRef(new Map<string, Member>());
    useEffect(() => {
        if (!fundSession || !hasLines) {
            participants.current.clear();
            return;
        }
        // A refused retry can return to this draft. Keep its original participants.
        if (pending) return;
        for (const peer of peers) participants.current.set(peer.uid, peer);
    }, [fundSession, hasLines, peers, pending]);
    useEffect(() => {
        if (!hasLines && message === SESSION_CHANGED) setMessage('');
    }, [hasLines, message]);

    const resetFund = useCallback((changed: boolean) => {
        setFundSession(null);
        setExcluded([]);
        if (!pending && hasLines) {
            setMessageIsError(true);
            setMessage(changed ? SESSION_CHANGED : t('gear.sell.leftSession'));
        }
    }, [pending, hasLines, t]);
    useEffect(() => {
        if (!open || !fundSession) return;
        if (session && !sameFund(fundSession, session)) resetFund(true);
        // On leaving with items in the list, keep the first-click warning before a solo sale.
        else if (!session && !hasLines) resetFund(false);
    }, [open, fundSession, session, hasLines, resetFund]);

    // The response can arrive in a different mount of this panel. Keep unrelated draft lines.
    const pendingLines = useRef(pending?.lines);
    useEffect(() => {
        const previous = pendingLines.current;
        pendingLines.current = pending?.lines;
        if (!pending && previous) setLines(draft => draft.filter(line => !previous.some(sold => sold.key === line.key)));
    }, [pending]);

    // Identical copies are numbered («· 2») over the whole inventory, as in the other menus
    const labels = new Map(getInventoryEntryOptions(equipment, language === 'it' ? 'it' : 'en').map(o => [o.value, o.label]));
    const getItemName = (item: EquippedItem): string => labels.get(itemKey(item)) ?? getBaseItemName(item);

    const formatMills = (mills: number): string => {
        const cp = Math.floor(mills / 1000);
        const fraction = Math.round(mills - cp * 1000) / 1000;
        const coins = cpToCoins(cp);
        const parts = (['pp', 'gp', 'sp', 'cp'] as const)
            .filter(type => coins[type] > 0)
            .map(type => `${coins[type]} ${t(`currency.${type}`).toLowerCase()}`);
        if (fraction > 0) parts.push(`${cp === 0 ? '' : '+'}${formatAmount(fraction, language)} ${t('currency.cp').toLowerCase()}`);
        return parts.length > 0 ? parts.join(', ') : `0 ${t('currency.gp').toLowerCase()}`;
    };

    const requests: SellRequest[] = liveLines.map(line => ({ key: line.key, quantity: line.quantity, mode: line.mode }));
    const quote = quoteSale(character, requests);
    const inSale = new Set(liveLines.map(line => line.key));
    const sellable = equipment.filter(item => !inSale.has(itemKey(item)) && isSellable(item));

    const addLine = () => {
        const item = equipment.find(e => matchesItemKey(e, pick));
        if (!item) return;
        const key = itemKey(item);
        // Clearing the selection disables Add even when more items remain.
        focusRateFor.current = key;
        setLines([...liveLines, { key, quantity: 1, mode: getDefaultSellMode(item) }]);
        setPick('');
        setMessage('');
    };

    const updateLine = (key: string, change: Partial<SaleLine>) => {
        setLines(liveLines.map(line => (line.key === key ? { ...line, ...change } : line)));
        setMessage('');
    };

    const removeLine = (key: string) => {
        setLines(liveLines.filter(line => line.key !== key));
        setMessage('');
    };

    const clearAll = () => {
        setLines([]);
        setMessage('');
    };

    const selectedPeers = peers.filter(peer => !excluded.includes(peer.uid));
    const split = splitProceeds(quote.totalCp, fundSession ? selectedPeers.length : 0);
    const eachCp = split.recipientCp[0] ?? 0;
    const formatCp = (cp: number) => formatMills(cp * 1000);
    const peerName = (peer: Member) => peer.characterName || t('character.unnamed');

    const completed = (sale: PendingSale) => {
        const count = sale.lines.reduce((sum, line) => sum + line.quantity, 0);
        pendingLines.current = undefined;
        setLines(draft => draft.filter(line => !sale.lines.some(sold => sold.key === line.key)));
        setMessageIsError(false);
        setMessage(t(count === 1 ? 'gear.sell.doneFundOne' : 'gear.sell.doneFund')
            .replace('{n}', String(count)).replace('{amount}', formatCp(sale.totalCp)).replace('{each}', formatCp(sale.shares[0].copper))
            .replace('{count}', String(sale.shares.length)).replace('{mine}', formatCp(sale.sellerCp)));
    };

    const decide = async (delivered: boolean) => {
        if (!pending || busyRef.current || !confirm(t(delivered ? 'gear.sell.confirmFinish' : 'gear.sell.confirmCancel')
            .replace('{mine}', formatCp(pending.sellerCp)))) return;
        if (!await resolveSale(character.id, pending, delivered)) return;
        pendingLines.current = undefined;
        if (delivered) completed(pending);
        else {
            if (!sameSession) setFundSession(null);
            setMessage('');
        }
    };

    const send = async (sale: PendingSale) => {
        busyRef.current = true;
        setBusy(true);
        setMessage('');
        try {
            const result = await deliverSale(character.id, sale, character);
            if (result === 'complete') completed(sale);
            if (result === 'refused' || result === 'unsaved' || result === 'busy') {
                if (!pending) pendingLines.current = undefined;
                setMessageIsError(true);
                setMessage(result === 'busy' ? OTHER_SALE : t(result === 'refused' ? 'gear.sell.errorSend' : 'gear.sell.unsaved'));
            }
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    };

    const sell = () => {
        if (busyRef.current) return;
        const active = refresh();
        const latest = saleCharacter(character.id);
        if (latest && hasSuspendedSaleItem(latest, latest.pendingSale?.lines ?? quote.lines)) {
            setMessageIsError(true);
            setMessage(t('gear.sell.inactive'));
            return;
        }
        if (latest?.pendingSale) return void send(latest.pendingSale);
        if (pending || quote.lines.length === 0) return;
        if (fundSession && (!active || !sameFund(fundSession, active))) {
            resetFund(!!active && !active.gm);
            return;
        }
        // The presence timer can be up to 30 seconds behind the click.
        const now = Date.now();
        const recipients = selectedPeers.filter(peer => now - (peer.lastSeen || 0) < PRESENCE_MS);
        const payout = splitProceeds(quote.totalCp, recipients.length);
        const share = payout.recipientCp[0] ?? 0;
        if (fundSession) {
            const gone = [...participants.current.values()].filter(peer =>
                !excluded.includes(peer.uid) && !recipients.some(other => other.uid === peer.uid));
            if (gone.length && !confirm(t('gear.sell.confirmDepartures')
                .replace('{names}', () => gone.map(peerName).join(', ')).replace('{mine}', formatCp(payout.sellerCp)))) return;
        }
        const soldItems = quote.lines
            .map(line => equipment.find(e => matchesItemKey(e, line.key)))
            .filter((item): item is EquippedItem => !!item);
        // A granted item (feat / origin) is given once: selling it is asked, it will not come back
        if (!confirmGrantedRemoval(soldItems, 'sell', t, confirm, language, getItemName)) return;
        const count = quote.lines.reduce((sum, line) => sum + line.quantity, 0);
        // Alone, or nothing to divide: exactly the plain sale, synchronous and without any network
        if (!fundSession || share < 1) {
            const sold = applySale(character, requests);
            const needsRecalc = soldItems.some(item => item.worn || isItemInUse(character, item));
            onCharacterUpdate(needsRecalc ? recalculateCharacter(sold) : sold);
            setMessageIsError(false);
            setMessage(t(count === 1 ? 'gear.sell.doneOne' : 'gear.sell.done').replace('{n}', String(count)).replace('{amount}', formatCp(quote.totalCp)));
            setLines([]);
            return;
        }
        if (recipients.length > MAX_COIN_GIFT_RECIPIENTS) {
            setMessageIsError(true);
            setMessage(t('gear.sell.errorTooMany').replace('{max}', String(MAX_COIN_GIFT_RECIPIENTS)));
            return;
        }
        if (share > COIN_GIFT_MAX_CP) {
            setMessageIsError(true);
            setMessage(t('gear.sell.errorTooBig'));
            return;
        }
        void send({
            saleId: crypto.randomUUID(), code: fundSession.code, fromUid: fundSession.uid, fromName: character.name,
            shares: recipients.map(peer => ({ uid: peer.uid, name: peerName(peer), copper: share })),
            lines: quote.lines.map(({ key, quantity, name }) => ({ key, quantity, label: labels.get(key) ?? name })),
            sellerCp: payout.sellerCp, totalCp: quote.totalCp,
        });
    };

    return (
        <div className="inventory-section gear-sell-section">
            <div className="section-header">
                <h4>
                    <button
                        type="button"
                        className="gear-sell-toggle"
                        aria-expanded={open}
                        onClick={() => setOpen(!open)}
                    >
                        <Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} /> <Icon name="coins" size={16} /> {t('gear.sell.title')}
                    </button>
                </h4>
                {pending ? <span className="gear-sell-warning">{t('gear.sell.pending')}</span>
                    : liveLines.length > 0 && <span className="section-count">{liveLines.length}</span>}
            </div>

            {open && (
                <div className="gear-sell-body">
                    {pending && (
                        <div className="gear-sell-share">
                            <div className="gear-sell-message gear-sell-message-error" role={busy ? 'status' : 'alert'}>
                                <strong>{t('gear.sell.pending')} · {formatCp(pending.totalCp)}</strong>
                                <div>{pending.lines.map(line => `${line.label} ×${line.quantity}`).join(' · ')}</div>
                                <div>{pending.shares.map(share => `${share.name}: ${formatCp(share.copper)}`).join(' · ')}
                                    {' · '}{t('gear.sell.mine')}: {formatCp(pending.sellerCp)}</div>
                                {suspended && <div>{t('gear.sell.inactive')}</div>}
                                {busy || inFlight ? t('gear.sell.selling') : t(manual ? 'gear.sell.manual' : 'gear.sell.unknown')}
                                {slow && !sameSession && <div>{t(isLocal ? 'gear.sell.slow' : 'gear.sell.slowOtherTab')}</div>}
                            </div>
                            <div className="gear-sell-share-modes">
                                <button type="button" className="btn-primary" disabled={busy || suspended || !sameSession} onClick={sell}>{t('gear.sell.retry')}</button>
                                {manual && <>
                                    <button type="button" className="btn-secondary" disabled={busy || suspended} onClick={() => decide(true)}>{t('gear.sell.finish')}</button>
                                    <button type="button" className="btn-secondary" disabled={busy} onClick={() => decide(false)}>{t('gear.sell.cancel')}</button>
                                </>}
                            </div>
                        </div>
                    )}
                    <p className="gear-sell-hint">{t('gear.sell.hint')}</p>

                    {sellable.length === 0 ? (
                        <p className="gear-sell-add gear-sell-hint">{t('gear.sell.noneSellable')}</p>
                    ) : (
                        <div className="gear-sell-add">
                            <select
                                aria-label={t('gear.sell.addPlaceholder')}
                                value={pick}
                                onChange={event => setPick(event.target.value)}
                            >
                                <option value="">{t('gear.sell.addPlaceholder')}</option>
                                {sellable.map(item => {
                                    const quantity = getStackQuantity(item);
                                    return (
                                        <option key={itemKey(item)} value={itemKey(item)}>
                                            {getItemName(item)}{quantity > 1 ? ` ×${quantity}` : ''}{isItemInUse(character, item) ? ` (${t('gear.sell.inUseShort')})` : ''}
                                        </option>
                                    );
                                })}
                            </select>
                            <button type="button" className="btn-secondary" onClick={addLine} disabled={!pick}>
                                + {t('gear.sell.add')}
                            </button>
                        </div>
                    )}

                    {liveLines.length === 0 ? (
                        <div className="section-empty">{t('gear.sell.empty')}</div>
                    ) : (
                        <div className="gear-sell-lines">
                            {liveLines.map(line => {
                                const item = equipment.find(e => matchesItemKey(e, line.key));
                                const quoted = quote.lines.find(q => q.key === line.key);
                                if (!item) return null;
                                const stack = getStackQuantity(item);
                                const name = getItemName(item);
                                return (
                                    <div className="gear-item gear-sell-line" key={line.key}>
                                        <div className="gear-sell-line-main">
                                            <span className="gear-name">{name}</span>
                                            {isItemInUse(character, item) && (
                                                <span className="gear-sell-warning">{t('gear.sell.inUse')}</span>
                                            )}
                                            {quoted && (
                                                <span className="gear-sell-detail">
                                                    {t('gear.sell.fullPrice')}: {formatMills(quoted.unitFullMills)}{quoted.quantity > 1 ? ` × ${quoted.quantity}` : ''}
                                                    {' · '}{quoted.mode === 'half' ? t('gear.sell.half') : t('gear.sell.full')}
                                                </span>
                                            )}
                                            {item.isContainer && <span className="gear-sell-warning">{t('gear.sell.containerNote')}</span>}
                                            {hasUnlistedMaterialPrice(item) && <span className="gear-sell-warning">{t('gear.sell.materialUnlisted')}</span>}
                                        </div>
                                        <div className="gear-actions gear-sell-line-controls">
                                            {stack > 1 && (
                                                <div className="gear-quantity" role="group" aria-label={`${t('gear.sell.quantity')}: ${name}`}>
                                                    <button type="button" className="quantity-btn minus" aria-label={t('gear.sell.decrease')}
                                                        disabled={line.quantity <= 1}
                                                        onClick={() => updateLine(line.key, { quantity: Math.max(1, line.quantity - 1) })}>−</button>
                                                    <span className="quantity-value">{Math.min(line.quantity, stack)}/{stack}</span>
                                                    <button type="button" className="quantity-btn plus" aria-label={t('gear.sell.increase')}
                                                        disabled={line.quantity >= stack}
                                                        onClick={() => updateLine(line.key, { quantity: Math.min(stack, line.quantity + 1) })}>+</button>
                                                    <button type="button" className="btn-secondary gear-sell-all" disabled={line.quantity >= stack}
                                                        onClick={() => updateLine(line.key, { quantity: stack })}>{t('gear.sell.all')}</button>
                                                </div>
                                            )}
                                            <select
                                                ref={select => {
                                                    if (!select || focusRateFor.current !== line.key) return;
                                                    focusRateFor.current = null;
                                                    select.focus?.();
                                                }}
                                                aria-label={`${t('gear.sell.rate')}: ${name}`}
                                                value={line.mode}
                                                onChange={event => updateLine(line.key, { mode: event.target.value as SellMode })}
                                            >
                                                <option value="half">{t('gear.sell.half')}</option>
                                                <option value="full">{t('gear.sell.full')}</option>
                                            </select>
                                            <span className="gear-sell-line-total" title={`${t('browse.price')}: ${formatAmount(getItemUnitPriceGp(item), language)} ${t('currency.gp').toLowerCase()}`}>
                                                {quoted ? formatMills(quoted.totalMills) : '-'}
                                            </span>
                                            <button type="button" className="gear-remove-btn" title={t('gear.sell.remove')} aria-label={`${t('gear.sell.remove')}: ${name}`}
                                                onClick={() => removeLine(line.key)}><Icon name="close" /></button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {liveLines.length > 0 && (
                        <div className="gear-sell-footer">
                            <div className="gear-sell-total">
                                <span>{t('gear.sell.total')}</span>
                                <strong>{formatMills(quote.totalMills - quote.droppedMills)}</strong>
                            </div>
                            {quote.droppedMills > 0 && <div className="gear-sell-note">{t('gear.sell.fraction')}</div>}
                            {peers.length > 0 && (
                                <div className="gear-sell-share">
                                    <div className="gear-sell-share-modes" role="radiogroup" aria-label={t('gear.sell.share')}>
                                        <label className="gear-sell-radio">
                                            <input type="radio" name="gear-sell-share" checked={!fundSession} disabled={busy}
                                                onChange={() => setFundSession(null)} /> {t('gear.sell.shareSolo')}
                                        </label>
                                        <label className="gear-sell-radio">
                                            <input type="radio" name="gear-sell-share" checked={!!fundSession} disabled={busy}
                                                onChange={() => { setFundSession(session); setMessage(''); }} /> {t('gear.sell.shareFund')}
                                        </label>
                                    </div>
                                    {fundSession && (
                                        <>
                                            <p className="gear-sell-hint">{t('gear.sell.fundHint')}</p>
                                            <div className="gear-sell-recipients" role="group" aria-label={t('gear.sell.recipients')}>
                                                {peers.map(peer => (
                                                    <label className="gear-sell-recipient" key={peer.uid}>
                                                        <input type="checkbox" checked={!excluded.includes(peer.uid)} disabled={busy}
                                                            onChange={event => setExcluded(event.target.checked
                                                                ? excluded.filter(uid => uid !== peer.uid)
                                                                : [...excluded, peer.uid])} /> {peerName(peer)}
                                                    </label>
                                                ))}
                                            </div>
                                            {selectedPeers.length > 0 && (
                                                <div className="gear-sell-note gear-sell-preview">
                                                    {eachCp < 1
                                                        ? t('gear.sell.noShare')
                                                        : t('gear.sell.preview').replace('{count}', String(selectedPeers.length)).replace('{each}', formatCp(eachCp)).replace('{mine}', formatCp(split.sellerCp))}
                                                </div>
                                            )}
                                        </>
                                    )}
                                </div>
                            )}
                            <div className="gear-sell-buttons">
                                <button type="button" className="btn-primary" onClick={sell} disabled={busy || (pending ? !sameSession : quote.lines.length === 0)}>
                                    {busy ? t('gear.sell.selling') : t('gear.sell.sellButton')}
                                </button>
                                <button type="button" className="btn-secondary" onClick={clearAll} disabled={busy}>{t('gear.sell.clear')}</button>
                            </div>
                        </div>
                    )}

                    {messageText && <div className={`gear-sell-message${messageIsError ? ' gear-sell-message-error' : ''}`} role={messageIsError ? 'alert' : 'status'}>{messageText}</div>}
                </div>
            )}
        </div>
    );
};

export default GearSellSection;
