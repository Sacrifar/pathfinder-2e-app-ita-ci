import { useEffect, useMemo, useRef, useState } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { EquippedItem } from '../../types/character';
import type { CoinShareWithId, Member } from '../../services/gmSession';
import '../../styles/gm-item-library.css';
import { loadGMItemLibrary, copyGMItem } from '../../utils/gmItemLibrary';
import { cpToCoins } from '../../utils/coinPurse';
import { generateId } from '../../utils/uuid';
import {
    appendTreasureLedger, clearPendingCoinGiftIds, clearPendingItemGiftId, clearTreasureLedger, pendingItemGiftId, compareWithTreasureTable, coinsToCp, ledgerTotalCp,
    ledgerUnpriced, loadTreasureLedger, parseCoinAmount, pendingCoinGiftIds, planCoinDistribution, priceGpToCp, type CoinDistributionMode, type TreasureCoins, type TreasureLedgerEntry,
    loadCoinDeliveries, saveCoinDeliveries, type CoinDelivery,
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
    /** Una consegna per destinatario, ciascuna con il proprio id stabile (`saleId`, vedi `pendingCoinGiftIds`) */
    onSendCoins: (shares: CoinShareWithId[], onSlow: () => void) => Promise<void>;
    /** `giftId`: id stabile del dono per destinatario+oggetto+quantita' (rinvio senza duplicati) */
    onSendItem: (uid: string, item: EquippedItem, giftId: string) => Promise<void>;
}


// Cambiare linguetta smonta il pannello. L'invio e la conferma appartengono alla sessione.
type CoinStatus = 'sending' | 'slow' | 'coinsSent' | 'unknown' | 'error';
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

function confirmCoins(code: string, delivery: CoinDelivery) {
    const entries = appendTreasureLedger(code, delivery.entry);
    saveCoinDeliveries(code, loadCoinDeliveries(code).filter(d => d.entry.id !== delivery.entry.id));
    clearPendingCoinGiftIds(code, delivery.shares);
    notifyCoins(code, 'coinsSent', entries);
}

export function GMTreasurePanel({ sessionCode, members, onSendCoins, onSendItem }: GMTreasurePanelProps) {
    const { t, language } = useLanguage();
    // A sheet without a name publishes '': the GM reads the default name in their own language (FL-A3)
    const memberName = (member: Member) => member.characterName || t('character.unnamed');
    const [deliveries, setDeliveries] = useState(() => sessionCode ? loadCoinDeliveries(sessionCode) : []);
    const draft = deliveries[0];
    const [coins, setCoins] = useState<Record<keyof TreasureCoins, string>>(draft?.coins ?? { pp: '', gp: '', sp: '', cp: '' });
    const [mode, setMode] = useState<CoinDistributionMode>(draft?.mode ?? 'each');
    const [picked, setPicked] = useState<string[] | null>(() => draft?.shares.map(s => s.uid) ?? null); // null = tutti i connessi
    const [itemBusy, setBusy] = useState(false);
    const [status, setStatus] = useState<'' | CoinStatus | 'itemSent'>(() => inFlight.get(sessionCode ?? '') ?? (draft?.failed ? 'error' : ''));
    const busy = itemBusy || status === 'sending' || status === 'slow';
    const [ledger, setLedger] = useState<TreasureLedgerEntry[]>(() => (sessionCode ? loadTreasureLedger(sessionCode) : []));
    const [partyLevel, setPartyLevel] = useState(String(draft?.entry.level ?? 1));
    const [playersOverride, setPlayersOverride] = useState('');
    const sending = useRef(false);
    useEffect(() => {
        const receive = (code: string, state: CoinStatus, entries?: TreasureLedgerEntry[]) => {
            if (code !== sessionCode) return;
            setStatus(state);
            setDeliveries(loadCoinDeliveries(code));
            if (entries) {
                setLedger(entries);
                setCoins({ pp: '', gp: '', sp: '', cp: '' });
            }
        };
        listeners.add(receive);
        return () => { listeners.delete(receive); };
    }, [sessionCode]);

    const [query, setQuery] = useState('');
    const [libraryId, setLibraryId] = useState('');
    const [chosen, setChosen] = useState<TreasureCatalogEntry | null>(null);
    const [quantity, setQuantity] = useState('1');
    const [itemTarget, setItemTarget] = useState('');
    const library = useMemo(() => loadGMItemLibrary(), []);
    const catalog = useMemo(() => (query.trim().length >= 2 ? treasureCatalog() : []), [query]);
    const results = useMemo(() => searchTreasureCatalog(catalog, query), [catalog, query]);

    const selectedUids = picked ?? members.map(m => m.uid);
    const recipients = members.filter(m => selectedUids.includes(m.uid));
    const totalCp = coinsToCp(coins);
    const proposed = planCoinDistribution(totalCp, recipients.length, mode);
    const pending = deliveries.filter(d => !d.failed);
    const retry = pending.find(d => {
        const sameSplit = mode === 'split' && d.mode === 'split' && coinsToCp(d.coins) === totalCp;
        return d.shares.some(s => selectedUids.includes(s.uid) && (sameSplit || s.copper === proposed.shareCp));
    });
    const plan = retry ? planCoinDistribution(coinsToCp(retry.coins), retry.shares.length, retry.mode) : proposed;
    const canSendCoins = !!sessionCode && !busy && plan.shareCp > 0 && recipients.length <= MAX_RECIPIENTS;

    const toggle = (uid: string, on: boolean) => setPicked(current => {
        const base = current ?? members.map(m => m.uid);
        return on ? [...base, uid] : base.filter(id => id !== uid);
    });

    const level = Math.min(20, Math.max(1, parseCoinAmount(partyLevel) || 1));
    const record = (entry: TreasureLedgerEntry) => setLedger(appendTreasureLedger(sessionCode!, { ...entry, level }));

    const sendCoins = async (original?: CoinDelivery) => {
        if (!sessionCode || (!original && !canSendCoins) || sending.current || inFlight.has(sessionCode)) return;
        const shares = original?.shares ?? pendingCoinGiftIds(sessionCode, recipients.map(r => ({ uid: r.uid, copper: plan.shareCp })), generateId);
        const delivery: CoinDelivery = original ?? {
            coins, mode, shares,
            entry: { id: shares.map(s => s.saleId).join('+'), level, at: Date.now(), kind: 'coin', recipients: recipients.map(memberName), valueCp: plan.totalCp, label: coinsText(plan.shareCp, t) },
        };
        // Salva prima di partire: anche dopo una ricarica un invio senza risposta è incerto.
        const others = pending.filter(d => d.entry.id !== delivery.entry.id);
        saveCoinDeliveries(sessionCode, [delivery, ...others]);
        notifyCoins(sessionCode, 'sending');
        try {
            await onSendCoins(shares, () => notifyCoins(sessionCode, 'slow'));
            confirmCoins(sessionCode, delivery);
        } catch (err) {
            console.error('Treasure coins failed:', err);
            const code = (err as { code?: string } | null)?.code;
            const uncertain = code && !['permission-denied', 'invalid-argument', 'unauthenticated'].includes(code);
            // Il rifiuto di un ritentativo non chiarisce se il primo invio sia arrivato.
            if (!uncertain && !original) saveCoinDeliveries(sessionCode, [{ ...delivery, failed: true }, ...others]);
            notifyCoins(sessionCode, uncertain ? 'unknown' : 'error');
        }
    };

    const itemQuantity = Math.max(1, parseCoinAmount(quantity) || 1);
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
                label: `${itemLabel} ×${itemQuantity}`, ...(priceCp === 0 ? { unpriced: true } : {}),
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
                        {`${t('gm.treasure.each')}: ${coinsText(plan.shareCp, t)} · ${t('gm.treasure.total')}: ${coinsText(plan.totalCp, t)}`}
                        {plan.remainderCp > 0 && ` · ${t('gm.treasure.remainder')}: ${coinsText(plan.remainderCp, t)}`}
                    </p>
                )}
                {plan.remainderCp > 0 && <p>{t('gm.treasure.remainderHelp')}</p>}
                {!busy && retry && <p role="status">{t('gm.treasure.retryWhole')} {retry.entry.recipients.join(', ')}</p>}
                <button type="button" className="btn btn-primary" disabled={!canSendCoins} onClick={() => { void sendCoins(retry); }}>
                    {busy ? t('gm.giftSending') : t('gm.treasure.sendCoins')}
                </button>
            </fieldset>

            {!busy && sessionCode && pending.map(delivery => (
                <div key={delivery.entry.id}>
                    <p role="alert">{t('gm.treasure.coinsUnknown')} {delivery.entry.recipients.join(', ')} · {coinsText(delivery.shares[0].copper, t)} {t('gm.treasure.each').toLowerCase()}</p>
                    <button type="button" className="btn btn-primary" onClick={() => { void sendCoins(delivery); }}>{t('gm.treasure.retry')}</button>
                    <button type="button" className="btn btn-secondary" onClick={() => confirmCoins(sessionCode, delivery)}>{t('gm.treasure.arrived')}</button>
                </div>
            ))}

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
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
                {itemLabel && <strong data-testid="gm-treasure-chosen">{itemLabel}</strong>}
                <div className="form-group">
                    <label htmlFor="gm-treasure-quantity">{t('gm.treasure.quantity')}</label>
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
