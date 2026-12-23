/**
 * Creature con il tratto Tirapiedi (minion) di un PG così come arrivano dalla sessione: compagni animali, famiglio, costrutto ed
 * evocazioni attive. FOGLIA (solo `sessionNames`): la usano i tracciati dell'iniziativa, che non leggono le schede altrui.
 * Chi pubblica è `sessionMinions.ts`.
 *
 * Non sono combattenti (Player Core p. 301): non hanno un turno proprio e agiscono nel turno del padrone. Per questo stanno sul
 * membro, non nell'elenco dell'iniziativa (`initiativeOrder`): non contano per «Turno successivo», frecce e ordine a mano.
 */
import { sessionNameIt } from './sessionNames';

/**
 * `spirit`: un incantesimo spirituale sostenuto, promemoria (non è un tirapiedi: niente azioni). `more`: la riga «+N» delle voci
 * che non stanno nel tetto (`count`), sempre ultima.
 */
export type SessionMinionKind = 'companion' | 'familiar' | 'construct' | 'summon' | 'spirit' | 'more';

export interface PublishedMinion {
    id: string;
    kind: SessionMinionKind;
    /** Compagni e famiglio: il nome dato dal giocatore (`''` se non ne ha); evocazioni: il nome inglese della creatura */
    name: string;
    /** Nome del tipo nelle due lingue, per chi non ha un nome proprio */
    type?: string;
    typeIt?: string;
    /** Assenti se la scheda non sa calcolarli (definizione mancante) */
    hp?: number;
    maxHp?: number;
    tempHp?: number;
    /** Solo evocazioni da Mantenere: `true` se sostenuta in questo turno del padrone */
    sustained?: boolean;
    /** Solo `kind: 'more'`: quante voci restano fuori */
    count?: number;
}

/** Righe che il GM ha nascosto perché le ha già tra i mostri (`Session.hiddenMinions`, chiavi di `minionKey`) e come cambiarle */
export interface MinionHiding {
    keys: readonly string[];
    set: (keys: string[], hidden: boolean) => void;
}

/** Identificativo stabile di una riga: il PG padrone, il genere e l'id del servitore (quello di `getSessionMinions`) */
export const minionKey = (uid: string, minion: Pick<PublishedMinion, 'kind' | 'id'>) => `${uid}:${minion.kind}:${minion.id}`;

export const MAX_PUBLISHED_MINIONS = 8;
export const MAX_MINION_STRING_LENGTH = 80;

const KINDS: readonly SessionMinionKind[] = ['companion', 'familiar', 'construct', 'summon', 'spirit'];

const clip = (value: string) => value.slice(0, MAX_MINION_STRING_LENGTH);

const whole = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : undefined;

/**
 * Sanifica l'elenco di un membro (scritto da un altro dispositivo, forse di una versione vecchia): solo i campi ammessi, con i
 * tetti. Serve sia a chi pubblica (Firestore rifiuta `undefined`) sia a chi legge; assente o non valido = `[]`.
 * Oltre `MAX_PUBLISHED_MINIONS` le voci diventano una riga «+N»; rileggere un elenco già sanificato non cambia nulla.
 */
export function readSessionMinions(value: unknown): PublishedMinion[] {
    if (!Array.isArray(value)) return [];
    let hidden = 0;
    const rows = value.flatMap((entry: unknown): PublishedMinion[] => {
        if (typeof entry !== 'object' || entry === null) return [];
        const raw = entry as Record<string, unknown>;
        if (raw.kind === 'more') { hidden += whole(raw.count) ?? 0; return []; }
        const kind = KINDS.find(k => k === raw.kind);
        if (!kind || typeof raw.id !== 'string' || !raw.id) return [];
        const out: PublishedMinion = { id: clip(raw.id), kind, name: typeof raw.name === 'string' ? clip(raw.name) : '' };
        if (typeof raw.type === 'string') out.type = clip(raw.type);
        if (typeof raw.typeIt === 'string') out.typeIt = clip(raw.typeIt);
        const hp = whole(raw.hp);
        const maxHp = whole(raw.maxHp);
        const tempHp = whole(raw.tempHp);
        if (hp !== undefined && maxHp !== undefined) { out.hp = hp; out.maxHp = maxHp; }
        if (tempHp) out.tempHp = tempHp;
        if (typeof raw.sustained === 'boolean') out.sustained = raw.sustained;
        return [out];
    });
    hidden += Math.max(0, rows.length - MAX_PUBLISHED_MINIONS);
    const shown = rows.slice(0, MAX_PUBLISHED_MINIONS);
    return hidden ? [...shown, { id: 'more', kind: 'more', name: '', count: Math.min(hidden, 99) }] : shown;
}

/** Le righe di ogni padrone (uid del membro), per i tracciati. */
export function sessionMinionsByUid(members: readonly { uid: string; minions?: unknown }[]): Map<string, PublishedMinion[]> {
    return new Map(members.map(m => [m.uid, readSessionMinions(m.minions)]));
}

/** Nome nella lingua di chi legge; `fallback` è il nome del genere («Famiglio») per chi non ha né nome né tipo. */
export function shownMinionName(minion: PublishedMinion, language: string, fallback: string): string {
    const it = language === 'it';
    const own = minion.name.trim();
    if (own) return it && minion.kind === 'summon' ? sessionNameIt(own) : own;
    return (it ? minion.typeIt || minion.type : minion.type) || fallback;
}
