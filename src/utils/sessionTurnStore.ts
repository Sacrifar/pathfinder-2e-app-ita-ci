/**
 * What the turn hook (hooks/useTurnEffects.ts) last read of the session's initiative, for the sheet's own turn buttons
 * (TurnControls): the session is listened to once, by the hook. Null until it has been read.
 */
export interface SessionTurnState {
    code: string;
    uid: string;
    characterId: string;
    round: number;
    /** Whose turn the tracker stands on; empty when it is at rest */
    currentTurn: string;
    /** The initiative has a turn in progress: it is the tracker that advances the turns */
    running: boolean;
}

let current: SessionTurnState | null = null;
const listeners = new Set<() => void>();

export function setSessionTurn(next: SessionTurnState | null): void {
    // Same object while nothing changes: useSyncExternalStore compares by identity
    if (current && next && (Object.keys(next) as (keyof SessionTurnState)[]).every(key => current![key] === next[key])) return;
    if (current === next) return;
    current = next;
    listeners.forEach(listener => listener());
}

export function getSessionTurn(): SessionTurnState | null {
    return current;
}

export function subscribeSessionTurn(listener: () => void): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
}
