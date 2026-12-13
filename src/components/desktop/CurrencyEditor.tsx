import { useState } from 'react';
import { Icon } from '../common/Icon';
import { useLanguage } from '../../hooks/useLanguage';
import { getTotalWealthGp } from '../../utils/inventoryData';
import { formatAmount } from '../../utils/currency';
import { COIN_ORDER, receiveCoins, spendCoins, type CoinType, type Coins } from '../../utils/currencySpend';

interface CurrencyEditorProps {
    currency: Coins;
    onChange: (next: Coins) => void;
}

/** Valido = solo cifre, al massimo 9. Altro («2,5», «-5», «1.5») non si corregge: l'input è rifiutato e il campo segnala l'errore. */
const isValidAmount = (raw: string) => /^\d{0,9}$/.test(raw);

/** Sezione monete della scheda: totale, modifica per moneta (campo numerico con bozza), conversioni e spesa/guadagno rapido. */
export function CurrencyEditor({ currency, onChange }: CurrencyEditorProps) {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState(false);
    // Bozza del solo campo col focus: finché si scrive il testo resta com'è (anche vuoto); al blur torna al valore reale (vuoto = 0).
    const [draft, setDraft] = useState<{ type: CoinType; text: string; invalid: boolean } | null>(null);
    const [amountInvalid, setAmountInvalid] = useState(false);
    const [amountText, setAmountText] = useState('');
    const [quickCoin, setQuickCoin] = useState<CoinType>('gp');
    const [warning, setWarning] = useState(false);

    const set = (type: CoinType, value: number) => onChange({ ...currency, [type]: Math.max(0, value) });
    const convertUp = (from: CoinType, to: CoinType) => {
        if (currency[from] >= 10) onChange({ ...currency, [from]: currency[from] - 10, [to]: currency[to] + 1 });
    };
    const convertDown = (from: CoinType, to: CoinType) => {
        if (currency[from] >= 1) onChange({ ...currency, [from]: currency[from] - 1, [to]: currency[to] + 10 });
    };

    const amount = /^\d+$/.test(amountText) ? parseInt(amountText, 10) : 0;
    const spend = () => {
        const result = spendCoins(currency, quickCoin, amount);
        if (!result.ok) { setWarning(true); return; }
        setWarning(false);
        setAmountText('');
        setAmountInvalid(false);
        onChange(result.currency);
    };
    const receive = () => {
        setWarning(false);
        setAmountText('');
        onChange(receiveCoins(currency, quickCoin, amount));
    };
    const lower = (type: CoinType) => t('currency.' + type).toLowerCase();
    const conv = (a: CoinType, b: CoinType) => `10${lower(a)}→1${lower(b)}`;
    const convDown = (a: CoinType, b: CoinType) => `1${lower(a)}→10${lower(b)}`;

    return (
        <div className="currency-section">
            <div className="currency-header">
                <span className="currency-label">{t('stats.currency') || 'Currency'}</span>
                <button
                    className="edit-currency-btn"
                    onClick={() => setEditing(!editing)}
                    aria-label={editing ? (t('actions.confirm') || 'Confirm') : (t('actions.edit') || 'Edit')}
                    title={editing ? (t('actions.confirm') || 'Confirm') : (t('actions.edit') || 'Edit')}
                >
                    <Icon name={editing ? 'check' : 'edit'} />
                </button>
            </div>

            <div className="currency-total">
                {t('gear.total')}: {formatAmount(getTotalWealthGp(currency), language, 2)} {t('currency.gp').toLowerCase()}
            </div>

            {editing && draft?.invalid && <div className="currency-quick-warning" role="alert">{t('currency.digitsOnly')}</div>}

            <div className="currency-grid">
                {COIN_ORDER.map(type => (
                    <div key={type} className="currency-item">
                        <span className={`currency-type ${type}`}>{t('currency.' + type)}</span>
                        {editing ? (
                            <div className="currency-controls">
                                <button
                                    className="currency-btn minus"
                                    onClick={() => set(type, currency[type] - 1)}
                                    disabled={currency[type] <= 0}
                                    aria-label={`${t('currency.decrease')} ${t('currency.' + type)}`}
                                >
                                    −
                                </button>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    pattern="[0-9]*"
                                    autoComplete="off"
                                    className={draft?.type === type && draft.invalid ? 'currency-input invalid' : 'currency-input'}
                                    aria-label={`${t('currency.valueFor')} ${t('currency.' + type)}`}
                                    aria-invalid={draft?.type === type && draft.invalid ? true : undefined}
                                    value={draft?.type === type ? draft.text : String(currency[type])}
                                    onFocus={(e) => e.target.select()}
                                    onChange={(e) => {
                                        const text = e.target.value;
                                        const valid = isValidAmount(text);
                                        setDraft({ type, text, invalid: !valid });
                                        if (valid && text !== '') set(type, parseInt(text, 10));
                                    }}
                                    onBlur={() => {
                                        if (draft?.type === type && draft.text === '') set(type, 0);
                                        setDraft(null);
                                    }}
                                />
                                <button
                                    className="currency-btn plus"
                                    onClick={() => set(type, currency[type] + 1)}
                                    aria-label={`${t('currency.increase')} ${t('currency.' + type)}`}
                                >
                                    +
                                </button>
                            </div>
                        ) : (
                            <span className="currency-amount">{currency[type]}</span>
                        )}
                    </div>
                ))}
            </div>

            {editing && (
                <div className="currency-quick">
                    <div className="currency-quick-row">
                        <label className="currency-quick-field">
                            <span className="currency-quick-label">{t('currency.amount')}</span>
                            <input
                                type="text"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                autoComplete="off"
                                className={amountInvalid ? 'currency-quick-input invalid' : 'currency-quick-input'}
                                aria-invalid={amountInvalid ? true : undefined}
                                value={amountText}
                                onChange={(e) => { setAmountText(e.target.value); setAmountInvalid(!isValidAmount(e.target.value)); setWarning(false); }}
                            />
                        </label>
                        <label className="currency-quick-field">
                            <span className="currency-quick-label">{t('currency.coin')}</span>
                            <select
                                className="currency-quick-coin"
                                value={quickCoin}
                                onChange={(e) => { setQuickCoin(e.target.value as CoinType); setWarning(false); }}
                            >
                                {COIN_ORDER.map(type => <option key={type} value={type}>{t('currency.' + type)}</option>)}
                            </select>
                        </label>
                    </div>
                    <div className="currency-quick-row">
                        <button className="currency-quick-btn spend" onClick={spend} disabled={amount < 1}>{t('currency.spend')}</button>
                        <button className="currency-quick-btn receive" onClick={receive} disabled={amount < 1}>{t('currency.receive')}</button>
                    </div>
                    {amountInvalid && <div className="currency-quick-warning" role="alert">{t('currency.digitsOnly')}</div>}
                    {warning &&<div className="currency-quick-warning" role="alert">{t('currency.notEnough')}</div>}
                </div>
            )}

            {editing && (
                <div className="currency-conversion">
                    <span className="conversion-label">{t('ui.convert')}</span>
                    <div className="conversion-buttons">
                        <button className="convert-btn" onClick={() => convertUp('cp', 'sp')} disabled={currency.cp < 10}
                            title={`10 ${t('currency.cp')} → 1 ${t('currency.sp')}`}>{conv('cp', 'sp')}</button>
                        <button className="convert-btn" onClick={() => convertUp('sp', 'gp')} disabled={currency.sp < 10}
                            title={`10 ${t('currency.sp')} → 1 ${t('currency.gp')}`}>{conv('sp', 'gp')}</button>
                        <button className="convert-btn" onClick={() => convertUp('gp', 'pp')} disabled={currency.gp < 10}
                            title={`10 ${t('currency.gp')} → 1 ${t('currency.pp')}`}>{conv('gp', 'pp')}</button>
                    </div>
                    <div className="conversion-buttons">
                        <button className="convert-btn" onClick={() => convertDown('sp', 'cp')} disabled={currency.sp < 1}
                            title={`1 ${t('currency.sp')} → 10 ${t('currency.cp')}`}>{convDown('sp', 'cp')}</button>
                        <button className="convert-btn" onClick={() => convertDown('gp', 'sp')} disabled={currency.gp < 1}
                            title={`1 ${t('currency.gp')} → 10 ${t('currency.sp')}`}>{convDown('gp', 'sp')}</button>
                        <button className="convert-btn" onClick={() => convertDown('pp', 'gp')} disabled={currency.pp < 1}
                            title={`1 ${t('currency.pp')} → 10 ${t('currency.gp')}`}>{convDown('pp', 'gp')}</button>
                    </div>
                </div>
            )}
        </div>
    );
}
