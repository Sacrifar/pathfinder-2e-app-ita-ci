/**
 * FL-F1: fired on `window` by `shareSessionRoll` (gmSession.ts) when a player's roll is NOT sent because the GM closed the session
 * (detail: `{ rollId }`). The dice window listens and tells the player. A leaf module: the dice window must not import Firebase.
 */
export const SESSION_ROLL_NOT_SENT = 'pf2e-session-roll-not-sent';
export type SessionRollNotSentDetail = { rollId?: string };
