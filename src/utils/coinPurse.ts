import type { Currency } from './currency';

/**
 * Coin arithmetic shared by selling items and by common-fund deliveries between session members. Kept free of the game
 * data loader so the always-mounted session code can use it without pulling the dataset into its chunk.
 */

/** Whole coins for an amount of copper pieces, using the highest denominations first (1 pp = 10 gp = 100 sp = 1000 cp). */
export function cpToCoins(totalCp: number): Currency {
    const cp = Math.max(0, Math.floor(totalCp));
    return {
        pp: Math.floor(cp / 1000),
        gp: Math.floor((cp % 1000) / 100),
        sp: Math.floor((cp % 100) / 10),
        cp: cp % 10,
    };
}

/** Add earned coins on top of the purse, denomination by denomination (the purse is not re-normalised). */
export function addCoins(purse: Currency | undefined, earned: Currency): Currency {
    const current = purse ?? { pp: 0, gp: 0, sp: 0, cp: 0 };
    return {
        pp: (current.pp || 0) + earned.pp,
        gp: (current.gp || 0) + earned.gp,
        sp: (current.sp || 0) + earned.sp,
        cp: (current.cp || 0) + earned.cp,
    };
}
