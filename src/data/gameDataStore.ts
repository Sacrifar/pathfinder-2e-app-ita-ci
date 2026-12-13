/**
 * Punto d'accesso ai dati di gioco (FoundryVTT pf2e, ~24 MB): il blob `generated/pf2e-data.generated.js` NON e' importato
 * staticamente dai moduli dell'app (uscirebbe dal chunk dell'avvio). Lo carica `loadGameData()` (`gameDataLoader.ts`) con un
 * import dinamico e lo deposita qui con `setGameData`; i getter del loader (`getFeats()`, `getSpells()`...) restano sincroni e
 * leggono da qui. Test e audit lo impostano in modo sincrono nei file di setup (`src/testSetup.ts`, `src/audit/setup.ts`).
 *
 * Modulo foglia: non importa niente dal resto dell'app (lo importano anche i moduli foglia come `battleFormMinRank`).
 */

export type GameDataCategory = 'equipment' | 'actions' | 'spells' | 'feats' | 'conditions'
    | 'ancestries' | 'heritages' | 'classes' | 'backgrounds' | 'class-features' | 'familiar-abilities' | 'deities' | 'effects' | 'battleForms' | 'auraEffects' | 'criticaldeck';

export type GameData = Record<GameDataCategory, Record<string, { default: unknown }>>;

/** Un getter dei dati di gioco e' stato chiamato prima che `loadGameData()` (o il setup di test) li abbia caricati */
export class GameDataNotReadyError extends Error {
    readonly getterName: string;
    constructor(getterName: string) {
        super(`Game data not loaded yet: ${getterName}() was called before loadGameData() resolved`);
        this.name = 'GameDataNotReadyError';
        this.getterName = getterName;
    }
}

// I dati stanno su globalThis (Symbol.for) e non in una variabile di modulo: se il modulo viene rivalutato (`vi.resetModules()`
// in ~40 test, che poi reimportano il loader; HMR in dev) la nuova copia dello store vede gli stessi dati invece di restare
// vuota. Prima di questa fase il reset ricaricava anche il blob (lento); ora il blob resta uno solo.
const KEY = Symbol.for('pf2e-app.gameData');
const holder = globalThis as unknown as Record<symbol, GameData | undefined>;

// Anche i listener stanno su globalThis, per lo stesso motivo (copie del modulo dopo `vi.resetModules()`)
const LISTENERS_KEY = Symbol.for('pf2e-app.gameData.listeners');
const listenerHolder = globalThis as unknown as Record<symbol, Set<() => void> | undefined>;

/**
 * Registra un callback eseguito DOPO ogni `setGameData` con dati diversi dai precedenti (non subito, non alla ripetizione degli
 * stessi dati). Serve ai moduli che costruiscono array "vivi" dai dati di gioco (`data/index.ts`: ancestries, classes, ...): al
 * caricamento del modulo i dati possono non esserci ancora (fase 8, lotto 2) e li riempiono quando arrivano.
 */
export function onGameDataSet(listener: () => void): () => void {
    const set = (listenerHolder[LISTENERS_KEY] ??= new Set());
    set.add(listener);
    return () => { set.delete(listener); };
}

/**
 * Esegue `fn` appena i dati di gioco esistono: subito se ci sono gia' (test, audit), altrimenti alla prima `setGameData`; poi di nuovo
 * a ogni `setGameData` con dati diversi. Per tabelle "vive" (oggetti/array esportati e riempiti sul posto) costruite dai getter.
 */
export function whenGameDataReady(fn: () => void): void {
    if (isGameDataReady()) fn();
    onGameDataSet(fn);
}

/**
 * Imposta i dati di gioco (idempotente: richiamarlo con gli stessi dati non cambia nulla e non avvisa i listener).
 *
 * Tutti i listener girano comunque (uno che lancia non ferma i successivi: ognuno riempie una sua tabella viva). Se almeno uno
 * ha lanciato, i dati tornano a quelli di prima (cioe' «non pronti» al primo caricamento: `isGameDataReady()` resta falso, il
 * gate resta in errore) e il primo errore viene rilanciato. Se c'erano dati precedenti, i listener rigirano su quelli per
 * riallineare le tabelle vive (B574; al primo caricamento non c'e' nulla da riallineare). Il tentativo successivo («Riprova») riparte da capo e rifa' girare
 * tutti i listener, che riempiono sul posto e quindi sono ripetibili.
 */
export function setGameData(data: GameData): void {
    const previous = holder[KEY];
    if (previous === data) return;
    holder[KEY] = data;
    let failure: { error: unknown } | null = null;
    for (const listener of [...(listenerHolder[LISTENERS_KEY] ?? [])]) {
        try {
            listener();
        } catch (error) {
            failure ??= { error };
        }
    }
    if (failure) {
        holder[KEY] = previous;
        // Con dati precedenti le tabelle vive sono ora riempite con quelli nuovi: si rifanno girare i listener sui vecchi per
        // riallinearle (B574). Un errore in questo secondo giro non conta: quello da riportare e' il primo.
        if (previous) {
            for (const listener of [...(listenerHolder[LISTENERS_KEY] ?? [])]) {
                try { listener(); } catch { /* il primo errore e' gia' registrato */ }
            }
        }
        throw failure.error;
    }
}

export function isGameDataReady(): boolean {
    return holder[KEY] !== undefined;
}

/** I dati di gioco, oppure `GameDataNotReadyError('<getter>')` se non sono ancora stati caricati */
export function getGameData(getterName: string): GameData {
    const data = holder[KEY];
    if (!data) throw new GameDataNotReadyError(getterName);
    return data;
}

/** Solo per i test: toglie i dati (poi `setGameData` li rimette) */
export function clearGameData(): void {
    holder[KEY] = undefined;
}
