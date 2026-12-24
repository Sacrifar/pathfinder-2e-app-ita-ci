import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage } from '../../hooks/useLanguage';
import { getInventoryEntryOptions } from '../../utils/inventoryData';
import type { Character, EquippedItem } from '../../types';
import { itemKey, matchesItemKey } from '../../utils/equipmentInstance';
import { confirmGrantedRemoval } from '../../utils/grantedItemsLabels';
import { shownEquipment } from '../../utils/grantedItemsActive';
import { formatAmount } from '../../utils/currency';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import {
    applySale, cpToCoins, getDefaultSellMode, getItemUnitPriceGp, getStackQuantity, hasUnlistedMaterialPrice, isItemInUse, isSellable, quoteSale,
    splitProceeds, type SellMode, type SellRequest,
} from '../../utils/sellItems';
import { MAX_COIN_GIFT_RECIPIENTS, activeSession, sendSessionCoinGifts, watchMembers, type ActiveSession, type Member } from '../../services/gmSession';
import { COIN_GIFT_MAX_CP } from '../../utils/sessionGift';

/** Same lease the GM's table uses: a heartbeat every 30 s, gone after 90 s. */
const PRESENCE_MS = 90000;

function readActiveSession(): ActiveSession | null {
    try { return activeSession(); } catch { return null; }
}

/**
 * The other characters connected to the session this player joined (common fund candidates). Empty when the player is
 * not in a session, is its GM (who is not a member) or nobody else is online. Only listens while `enabled`.
 */
function useSessionPeers(enabled: boolean): { session: ActiveSession; peers: Member[] } | null {
    const [session, setSession] = useState<ActiveSession | null>(readActiveSession);
    const [members, setMembers] = useState<Member[]>([]);
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const update = () => setSession(readActiveSession());
        window.addEventListener('pf2e-session', update);
        return () => window.removeEventListener('pf2e-session', update);
    }, []);
    const code = session && !session.gm ? session.code : '';
    useEffect(() => {
        if (!enabled || !code) { setMembers([]); return; }
        const stop = watchMembers(code, setMembers, error => { console.error('Session members unavailable', error); setMembers([]); });
        const tick = window.setInterval(() => setNow(Date.now()), 30000);
        return () => { stop(); window.clearInterval(tick); };
    }, [enabled, code]);
    if (!enabled || !session || session.gm) return null;
    const peers = members.filter(member => member.uid !== session.uid && !!member.characterId && member.connected && now - (member.lastSeen || 0) < PRESENCE_MS);
    return peers.length > 0 ? { session, peers } : null;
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
    const [message, setMessage] = useState('');
    const [messageIsError, setMessageIsError] = useState(false);
    const [target, setTarget] = useState<'self' | 'fund'>('self');
    const [excluded, setExcluded] = useState<string[]>([]);
    const [busy, setBusy] = useState(false);
    const busyRef = useRef(false);
    const characterRef = useRef(character);
    characterRef.current = character;
    // Same sale re-sent after an unconfirmed attempt keeps its id, so the recipients can never be paid twice
    const attemptRef = useRef<{ signature: string; saleId: string } | null>(null);
    const peerInfo = useSessionPeers(open);

    const equipment = useMemo(() => shownEquipment(character.equipment), [character.equipment]);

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

    // Lines whose entry is gone (changed elsewhere) are ignored
    const liveLines = lines.filter(line => equipment.some(e => matchesItemKey(e, line.key)));
    const requests: SellRequest[] = liveLines.map(line => ({ key: line.key, quantity: line.quantity, mode: line.mode }));
    const quote = quoteSale(character, requests);
    const inSale = new Set(liveLines.map(line => line.key));
    const sellable = equipment.filter(item => !inSale.has(itemKey(item)) && isSellable(item));

    const addLine = () => {
        const item = equipment.find(e => matchesItemKey(e, pick));
        if (!item) return;
        setLines([...liveLines, { key: itemKey(item), quantity: 1, mode: getDefaultSellMode(item) }]);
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

    const finishSale = (base: Character, soldItems: EquippedItem[], payoutCp: number | undefined, doneText: (amount: string) => string) => {
        const sold = applySale(base, requests, { payoutCp });
        // Worn / wielded / invested entries feed the derived stats: rebuild them only then
        const needsRecalc = soldItems.some(item => item.worn || isItemInUse(base, item));
        onCharacterUpdate(needsRecalc ? recalculateCharacter(sold) : sold);
        setMessageIsError(false);
        setMessage(doneText(formatMills(quote.totalMills - quote.droppedMills)));
        setLines([]);
    };

    const peers = peerInfo?.peers ?? [];
    const selectedPeers = peers.filter(peer => !excluded.includes(peer.uid));
    const fundActive = target === 'fund' && selectedPeers.length > 0;
    const split = splitProceeds(quote.totalCp, fundActive ? selectedPeers.length : 0);
    const eachCp = split.recipientCp[0] ?? 0;
    const formatCp = (cp: number) => formatMills(cp * 1000);
    const peerName = (peer: Member) => peer.characterName || t('character.unnamed');

    const sell = async () => {
        if (busyRef.current || quote.lines.length === 0) return;
        const soldItems = quote.lines
            .map(line => equipment.find(e => matchesItemKey(e, line.key)))
            .filter((item): item is EquippedItem => !!item);
        // A granted item (feat / origin) is given once: selling it is asked, it will not come back
        if (!confirmGrantedRemoval(soldItems, 'sell', t, confirm, language, getItemName)) return;
        const count = quote.lines.reduce((sum, line) => sum + line.quantity, 0);
        // Alone, or nothing to divide: exactly the plain sale, synchronous and without any network
        if (!fundActive || eachCp < 1 || !peerInfo) {
            finishSale(character, soldItems, undefined, amount => t(count === 1 ? 'gear.sell.doneOne' : 'gear.sell.done').replace('{n}', String(count)).replace('{amount}', amount));
            return;
        }
        if (selectedPeers.length > MAX_COIN_GIFT_RECIPIENTS) {
            setMessageIsError(true);
            setMessage(t('gear.sell.errorTooMany').replace('{max}', String(MAX_COIN_GIFT_RECIPIENTS)));
            return;
        }
        if (eachCp > COIN_GIFT_MAX_CP) {
            setMessageIsError(true);
            setMessage(t('gear.sell.errorTooBig'));
            return;
        }
        const shares = selectedPeers.map(peer => ({ uid: peer.uid, copper: eachCp }));
        const signature = JSON.stringify({ code: peerInfo.session.code, shares, lines: requests.map(r => [r.key, r.quantity, r.mode]) });
        if (attemptRef.current?.signature !== signature) attemptRef.current = { signature, saleId: crypto.randomUUID() };
        const attempt = attemptRef.current;
        busyRef.current = true;
        setBusy(true);
        setMessage('');
        try {
            // Delivery first and atomic (one batch): if it fails nothing is sold and nothing is paid
            await sendSessionCoinGifts(peerInfo.session.code, attempt.saleId, character.name, shares);
        } catch (error) {
            console.error('Common fund delivery failed', error);
            setMessageIsError(true);
            setMessage(t('gear.sell.errorSend'));
            busyRef.current = false;
            setBusy(false);
            return;
        }
        attemptRef.current = null;
        busyRef.current = false;
        setBusy(false);
        finishSale(characterRef.current, soldItems, split.sellerCp, amount => t(count === 1 ? 'gear.sell.doneFundOne' : 'gear.sell.doneFund')
            .replace('{n}', String(count)).replace('{amount}', amount).replace('{each}', formatCp(eachCp))
            .replace('{count}', String(selectedPeers.length)).replace('{mine}', formatCp(split.sellerCp)));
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
                {liveLines.length > 0 && <span className="section-count">{liveLines.length}</span>}
            </div>

            {open && (
                <div className="gear-sell-body">
                    <p className="gear-sell-hint">{t('gear.sell.hint')}</p>

                    <div className="gear-sell-add">
                        <select
                            aria-label={t('gear.sell.addPlaceholder')}
                            value={pick}
                            onChange={event => setPick(event.target.value)}
                            disabled={sellable.length === 0}
                        >
                            <option value="">{sellable.length === 0 ? t('gear.sell.noneSellable') : t('gear.sell.addPlaceholder')}</option>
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
                                            <input type="radio" name="gear-sell-share" checked={target === 'self'} disabled={busy}
                                                onChange={() => setTarget('self')} /> {t('gear.sell.shareSolo')}
                                        </label>
                                        <label className="gear-sell-radio">
                                            <input type="radio" name="gear-sell-share" checked={target === 'fund'} disabled={busy}
                                                onChange={() => setTarget('fund')} /> {t('gear.sell.shareFund')}
                                        </label>
                                    </div>
                                    {target === 'fund' && (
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
                                <button type="button" className="btn-primary" onClick={() => void sell()} disabled={quote.lines.length === 0 || busy}>
                                    {busy ? t('gear.sell.selling') : t('gear.sell.sellButton')}
                                </button>
                                <button type="button" className="btn-secondary" onClick={clearAll} disabled={busy}>{t('gear.sell.clear')}</button>
                            </div>
                        </div>
                    )}

                    {message && <div className={`gear-sell-message${messageIsError ? ' gear-sell-message-error' : ''}`} role={messageIsError ? 'alert' : 'status'}>{message}</div>}
                </div>
            )}
        </div>
    );
};

export default GearSellSection;
