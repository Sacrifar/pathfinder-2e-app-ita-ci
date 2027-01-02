/**
 * F6 L16-4. Logica pura della striscia «Giocatori · Note · Difficolta'» sopra il tracker del pannello GM:
 * riassunti da leggere a pannello chiuso, quale fisarmonica e' aperta e come si ricorda tra una visita e l'altra.
 */

export type StripPanelId = 'players' | 'notes' | 'difficulty';

export const STRIP_PANELS: readonly StripPanelId[] = ['players', 'notes', 'difficulty'];

/** Chiave in `localStorage`: l'id della fisarmonica aperta, o stringa vuota se sono tutte chiuse. */
export const STRIP_STORAGE_KEY = 'pf2e-gm-strip-open';

/** Un giocatore e' online se e' connesso e si e' fatto vivo negli ultimi 90 secondi (stessa regola dell'elenco giocatori). */
export const MEMBER_ONLINE_WINDOW_MS = 90000;

export function isMemberOnline(member: { connected?: boolean; lastSeen?: number }, now: number): boolean {
    return !!member.connected && now - (member.lastSeen || 0) < MEMBER_ONLINE_WINDOW_MS;
}

type StripStorage = Pick<Storage, 'getItem' | 'setItem'>;
type Translate = (key: string) => string;

/** `localStorage` puo' mancare o lanciare (dati del sito bloccati, finestra privata): in quel caso nulla si ricorda. */
function defaultStorage(): StripStorage | null {
    try {
        return typeof localStorage === 'undefined' ? null : localStorage;
    } catch {
        return null;
    }
}

export function isStripPanelId(value: unknown): value is StripPanelId {
    return typeof value === 'string' && (STRIP_PANELS as readonly string[]).includes(value);
}

/** La fisarmonica aperta l'ultima volta; `null` se tutte chiuse, se il valore non e' valido o se la memoria non e' leggibile. */
export function readOpenStrip(storage: StripStorage | null = defaultStorage()): StripPanelId | null {
    if (!storage) return null;
    try {
        const stored = storage.getItem(STRIP_STORAGE_KEY);
        return isStripPanelId(stored) ? stored : null;
    } catch {
        return null;
    }
}

export function writeOpenStrip(open: StripPanelId | null, storage: StripStorage | null = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.setItem(STRIP_STORAGE_KEY, open ?? '');
    } catch {
        /* memoria piena o bloccata: la striscia funziona lo stesso, solo non si ricorda */
    }
}

/** Un clic sulla fisarmonica gia' aperta la chiude; su un'altra apre quella e chiude la precedente (i pannelli si sovrappongono al tracker). */
export function nextOpenStrip(current: StripPanelId | null, clicked: StripPanelId): StripPanelId | null {
    return current === clicked ? null : clicked;
}

/** «Giocatori 3 (2 online)»; senza giocatori solo «Giocatori 0»; con tutti fuori linea «Giocatori 3 (nessuno online)». */
export function playersSummary(t: Translate, total: number, online: number): string {
    const label = t('gm.strip.players').replace('{count}', String(total));
    if (total <= 0) return label;
    const detail = online <= 0 ? t('gm.strip.noneOnline') : t('gm.strip.online').replace('{count}', String(Math.min(online, total)));
    return `${label} (${detail})`;
}

/** «Banale · 20 XP». */
export function difficultySummary(t: Translate, threatLabel: string, xp: number): string {
    return t('gm.strip.difficultySummary').replace('{threat}', threatLabel).replace('{xp}', String(xp));
}
