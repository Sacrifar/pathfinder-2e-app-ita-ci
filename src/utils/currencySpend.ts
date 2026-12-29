/**
 * Spesa e guadagno rapido di monete (scheda, tab Equipaggiamento).
 * Funzioni pure: 10 mr = 1 ma, 10 ma = 1 mo, 10 mo = 1 mp.
 *
 * Regola di spesa (non rimescola il borsellino oltre il necessario):
 *  1. se la ricchezza totale è inferiore al costo: blocco, nulla cambia;
 *  2. si paga prima con la moneta scelta;
 *  3. poi rompendo le monete più grandi, dalla più vicina, col resto reso nelle monete più piccole di quella rotta
 *     (fino alla moneta scelta, in modo greedy);
 *  4. solo se non bastano, con le monete più piccole (10 = 1).
 */
export type CoinType = 'pp' | 'gp' | 'sp' | 'cp';
export type Coins = Record<CoinType, number>;

/** Dalla più grande alla più piccola. */
export const COIN_ORDER: readonly CoinType[] = ['pp', 'gp', 'sp', 'cp'];
const VALUE_CP: Record<CoinType, number> = { pp: 1000, gp: 100, sp: 10, cp: 1 };

export type SpendResult = { ok: true; currency: Coins } | { ok: false; reason: 'insufficient' };

function totalCp(c: Coins): number {
    return COIN_ORDER.reduce((sum, k) => sum + c[k] * VALUE_CP[k], 0);
}

/** Aggiunge `amount` monete di tipo `coin`. */
export function receiveCoins(currency: Coins, coin: CoinType, amount: number): Coins {
    return { ...currency, [coin]: currency[coin] + Math.max(0, Math.floor(amount)) };
}

/** Toglie `amount` monete di tipo `coin` seguendo la regola sopra. */
export function spendCoins(currency: Coins, coin: CoinType, amount: number): SpendResult {
    const cost = Math.max(0, Math.floor(amount));
    if (totalCp(currency) < cost * VALUE_CP[coin]) return { ok: false, reason: 'insufficient' };
    const have: Coins = { ...currency };
    let remaining = cost;

    // 1) la moneta scelta
    const own = Math.min(have[coin], remaining);
    have[coin] -= own;
    remaining -= own;

    // 2) monete più grandi, dalla più vicina alla scelta
    const idx = COIN_ORDER.indexOf(coin);
    for (let i = idx - 1; i >= 0 && remaining > 0; i--) {
        const big = COIN_ORDER[i];
        if (have[big] <= 0) continue;
        const units = VALUE_CP[big] / VALUE_CP[coin]; // quante monete scelte vale una moneta grande rotta
        const needed = Math.ceil(remaining / units); // una divisione, non un giro per moneta
        const broken = Math.min(have[big], needed);
        have[big] -= broken;
        if (broken * units <= remaining) {
            remaining -= broken * units;
        } else {
            // solo l'ultima moneta rotta dà resto (< units): in monete più piccole di quella rotta, fino alla scelta
            let changeCp = (broken * units - remaining) * VALUE_CP[coin];
            remaining = 0;
            for (const k of COIN_ORDER) {
                if (VALUE_CP[k] >= VALUE_CP[big] || VALUE_CP[k] < VALUE_CP[coin]) continue;
                const n = Math.floor(changeCp / VALUE_CP[k]);
                have[k] += n;
                changeCp -= n * VALUE_CP[k];
            }
        }
    }

    // 3) monete più piccole (il totale è sufficiente: il resto torna a zero)
    let remainingCp = remaining * VALUE_CP[coin];
    for (let i = idx + 1; i < COIN_ORDER.length && remainingCp > 0; i++) {
        const small = COIN_ORDER[i];
        const n = Math.min(have[small], Math.floor(remainingCp / VALUE_CP[small]));
        have[small] -= n;
        remainingCp -= n * VALUE_CP[small];
    }
    if (remainingCp > 0) return { ok: false, reason: 'insufficient' };
    return { ok: true, currency: have };
}
