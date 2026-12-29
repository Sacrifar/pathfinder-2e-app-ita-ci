/**
 * F6 L16-7. Logica pura del pannello GM: «Segui il turno» (lo statblock mostra il mostro di turno) e scorciatoia `/`
 * per la ricerca rapida. Nessun accesso a React o al DOM: il componente passa i dati e applica il risultato.
 */

export const FOLLOW_TURN_STORAGE_KEY = 'pf2e-gm-follow-turn';

interface TurnRow { id: string; monsterId?: string }

export interface FollowTarget {
    selectedId: string;
    chosenCombatantId: string;
}

/**
 * Cosa deve mostrare lo statblock quando `currentTurn` (id della riga in tabella) cambia, oppure `null` se non cambia nulla:
 * interruttore spento, turno vuoto o di un PG (id che non è una riga), riga senza `monsterId`, mostro non più nel bestiario.
 */
export function followTurnTarget(args: {
    follow: boolean;
    currentTurn: string;
    rows: readonly TurnRow[];
    knownMonsterIds: readonly string[];
}): FollowTarget | null {
    const { follow, currentTurn, rows, knownMonsterIds } = args;
    if (!follow || !currentTurn) return null;
    const row = rows.find(r => r.id === currentTurn);
    if (!row?.monsterId || !knownMonsterIds.includes(row.monsterId)) return null;
    return { selectedId: row.monsterId, chosenCombatantId: row.id };
}

/**
 * Stato dell'interruttore dopo una scelta fatta a mano nello statblock: resta com'è se la scelta coincide con ciò che
 * lo statblock mostra già (mostro e riga), altrimenti si spegne. `next.combatantId` assente = il combattente non è stato toccato.
 */
export function followAfterManualChoice(
    follow: boolean,
    current: { selectedId: string; combatantId?: string },
    next: { selectedId?: string; combatantId?: string },
): boolean {
    if (!follow) return false;
    if (next.selectedId !== undefined && next.selectedId !== current.selectedId) return false;
    if (next.combatantId !== undefined && next.combatantId !== current.combatantId) return false;
    return true;
}

/** Valore ricordato nel browser (attivo di default); mai un'eccezione se lo storage non è leggibile. */
export function readFollowTurn(storage?: Pick<Storage, 'getItem'>): boolean {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage);
        return store?.getItem(FOLLOW_TURN_STORAGE_KEY) !== '0';
    } catch {
        return true;
    }
}

export function writeFollowTurn(value: boolean, storage?: Pick<Storage, 'setItem'>): void {
    try {
        const store = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage);
        store?.setItem(FOLLOW_TURN_STORAGE_KEY, value ? '1' : '0');
    } catch {
        /* storage non disponibile: l'interruttore vale solo per questa sessione di pagina */
    }
}

interface KeyLike { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean; defaultPrevented?: boolean }
interface TargetLike { tagName?: string; isContentEditable?: boolean }

const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** Il fuoco è su un campo in cui si sta scrivendo (o si sceglie da un menu). */
export function isTypingTarget(target: TargetLike | null | undefined): boolean {
    if (!target) return false;
    return !!target.isContentEditable || TYPING_TAGS.has((target.tagName ?? '').toUpperCase());
}

/**
 * `/` porta il fuoco sulla ricerca rapida solo se non si sta scrivendo in un campo, senza modificatori
 * e senza una finestra modale aperta (il Cheat sheet ha la sua ricerca).
 */
export function shouldFocusLookupOnSlash(e: KeyLike, target: TargetLike | null | undefined, modalOpen = false): boolean {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return false;
    if (modalOpen) return false;
    return !isTypingTarget(target);
}
