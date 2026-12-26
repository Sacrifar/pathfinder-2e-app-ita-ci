import { Character } from '../types';
import { spendCoins } from './currencySpend';

/**
 * Currency utility functions for Pathfinder 2e
 */

export interface Currency {
    cp: number;
    sp: number;
    gp: number;
    pp: number;
}

/**
 * Convert all currency to total gold pieces value
 */
export const currencyToGold = (currency: Currency): number => {
    return (
        (currency.pp || 0) * 10 + // 1 pp = 10 gp (PF2e)
        (currency.gp || 0) +
        (currency.sp || 0) * 0.1 + // 1 sp = 0.1 gp
        (currency.cp || 0) * 0.01   // 1 cp = 0.01 gp
    );
};

/**
 * Get character's total wealth in gold pieces
 */
export const getCharacterWealth = (character: Character): number => {
    return currencyToGold(character.currency);
};

/**
 * Check if character can afford a cost in gold pieces
 */
export const canAfford = (character: Character, costGp: number): boolean => {
    return getCharacterWealth(character) >= costGp;
};

/**
 * The purse after paying a price, or null if the whole purse does not cover it. The price is paid in its own coins (gp, then sp, then cp) with the
 * rule of the quick spend (currencySpend.ts, user's decision 2026-11-20): a missing coin is changed from the nearest larger one, the change stays
 * in the smaller coins and no other coin is touched (the purse is never re-arranged into the largest coins).
 * A price of zero or less leaves the purse as it is: buying never gives money.
 */
export const deductCurrency = (character: Character, costGp: number): Currency | null => {
    const { pp, gp, sp, cp } = character.currency;
    let purse: Currency = { pp: pp || 0, gp: gp || 0, sp: sp || 0, cp: cp || 0 };
    const costCp = Math.round(costGp * 100);
    if (costCp <= 0) return purse;
    const price = [['gp', Math.floor(costCp / 100)], ['sp', Math.floor((costCp % 100) / 10)], ['cp', costCp % 10]] as const;
    for (const [coin, amount] of price) {
        if (amount === 0) continue;
        const paid = spendCoins(purse, coin, amount);
        if (!paid.ok) return null;
        purse = paid.currency;
    }
    return purse;
};

/**
 * Format currency for display
 */
export const formatCurrency = (currency: Currency, units: CurrencyUnits = DEFAULT_CURRENCY_UNITS): string => {
    const parts: string[] = [];
    if (currency.pp > 0) parts.push(`${currency.pp} ${units.pp}`);
    if (currency.gp > 0) parts.push(`${currency.gp} ${units.gp}`);
    if (currency.sp > 0) parts.push(`${currency.sp} ${units.sp}`);
    if (currency.cp > 0) parts.push(`${currency.cp} ${units.cp}`);
    return parts.length > 0 ? parts.join(', ') : `0 ${units.gp}`;
};

/** Coin abbreviations shown to the user (English default; Italian: mp/mo/ma/mr via the `currency.*` i18n keys). */
export type CurrencyUnits = Record<'pp' | 'gp' | 'sp' | 'cp', string>;

export const DEFAULT_CURRENCY_UNITS: CurrencyUnits = { pp: 'pp', gp: 'gp', sp: 'sp', cp: 'cp' };

/** Localised lower-case coin abbreviations built from the `currency.*` translation keys. */
export const getCurrencyUnits = (t: (key: string) => string): CurrencyUnits => ({
    pp: t('currency.pp').toLowerCase(),
    gp: t('currency.gp').toLowerCase(),
    sp: t('currency.sp').toLowerCase(),
    cp: t('currency.cp').toLowerCase(),
});

/** A price amount as written in the UI language: Italian uses the decimal comma (0,2 mo). `decimals`: fixed number of decimal places (12,50) */
export const formatAmount = (value: number, language: string, decimals?: number): string => {
    const text = decimals === undefined ? String(value) : value.toFixed(decimals);
    return language === 'it' ? text.replace('.', ',') : text;
};

/**
 * Format gold price for display
 */
export const formatPrice = (priceGp: number): string => {
    if (priceGp >= 10) {
        const pp = Math.floor(priceGp / 10);
        const remainingGp = priceGp % 10;
        return remainingGp > 0 ? `${pp} pp, ${remainingGp} gp` : `${pp} pp`;
    } else if (priceGp >= 1) {
        const gp = Math.floor(priceGp);
        const sp = Math.round((priceGp - gp) * 10);
        return sp > 0 ? `${gp} gp, ${sp} sp` : `${gp} gp`;
    } else {
        const cp = Math.round(priceGp * 100);
        return `${cp} cp`;
    }
};
