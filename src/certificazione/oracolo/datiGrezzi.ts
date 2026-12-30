/**
 * Unico punto in cui l'oracolo legge file: i JSON di Foundry in `src/data/pf2e/`, in sola lettura, senza il loader dell'app.
 * Servono l'elenco delle condizioni, le statistiche di armi, armature e rune (`equipment`) e, per i talenti non modellati, le
 * regole e la descrizione grezze (solo per la maschera).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const RADICE = resolve(process.cwd(), 'src', 'data', 'pf2e');

export interface Grezzo {
    _id: string;
    name: string;
    type: string;
    system: {
        slug?: string | null;
        description?: { value?: string };
        rules?: Array<Record<string, unknown>>;
        traits?: { value?: string[]; otherTags?: string[] };
        level?: { value?: number };
        value?: { isValued?: boolean };
        [k: string]: unknown;
    };
}

const leggi = (file: string): Grezzo => JSON.parse(readFileSync(file, 'utf8'));

function elenca(cartella: string): string[] {
    const dir = join(RADICE, cartella);
    if (!existsSync(dir)) return [];
    return (readdirSync(dir, { recursive: true }) as string[])
        .filter(f => f.endsWith('.json') && !f.endsWith('_folders.json'))
        .map(f => join(dir, f));
}

const indici = new Map<string, Map<string, string>>();
const perId = new Map<string, Map<string, string>>();

function indice(cartella: string) {
    let m = indici.get(cartella);
    if (!m) {
        m = new Map();
        for (const f of elenca(cartella)) m.set(f.replace(/^.*[\\/]/, '').replace(/\.json$/, ''), f);
        indici.set(cartella, m);
    }
    return m;
}

export type Cartella = 'feats' | 'class-features' | 'actions' | 'deities' | 'conditions' | 'equipment' | 'ancestries' | 'heritages' | 'backgrounds';

/** Oggetto grezzo per slug del nome di file (`canny-acumen`) */
export function grezzo(cartella: Cartella, slug: string): Grezzo | undefined {
    const f = indice(cartella).get(slug);
    return f ? leggi(f) : undefined;
}

/** Tutta una cartella, in ordine di nome di file. Lento: legge ogni file. */
export const tuttiIGrezzi = (cartella: Cartella): Grezzo[] => [...indice(cartella)].sort(([a], [b]) => a < b ? -1 : 1).map(([, f]) => leggi(f));

/** Oggetto grezzo per `_id` di Foundry (lento la prima volta: legge tutta la cartella) */
export function grezzoPerId(cartella: 'feats' | 'class-features' | 'actions' | 'spells', id: string): Grezzo | undefined {
    let m = perId.get(cartella);
    if (!m) {
        m = new Map();
        for (const f of indice(cartella).values()) m.set(leggi(f)._id, f);
        perId.set(cartella, m);
    }
    const f = m.get(id);
    return f ? leggi(f) : undefined;
}

let perEtichetta: Map<string, Grezzo[]> | undefined;

/**
 * Privilegi, talenti e azioni con un'etichetta di Foundry (`system.traits.otherTags`: `sorcerer-bloodline`), cioè le voci che il filtro
 * `item:tag:…` di un ChoiceSet può offrire. Lento la prima volta: legge le tre cartelle.
 */
export function grezziConEtichetta(etichetta: string): readonly Grezzo[] {
    if (!perEtichetta) {
        perEtichetta = new Map();
        for (const cartella of ['class-features', 'feats', 'actions'] as const) {
            for (const f of indice(cartella).values()) {
                const j = leggi(f);
                for (const t of j.system.traits?.otherTags ?? []) perEtichetta.set(t, [...perEtichetta.get(t) ?? [], j]);
            }
        }
    }
    return perEtichetta.get(etichetta) ?? [];
}

export interface CondizioneGrezza { slug: string; nome: string; conValore: boolean }

/** Le condizioni dei dati, con il flag del valore */
export function condizioniGrezze(): CondizioneGrezza[] {
    return [...indice('conditions').entries()].map(([slug, f]) => {
        const j = leggi(f);
        return { slug, nome: j.name, conValore: !!j.system.value?.isValued };
    }).sort((a, b) => a.slug.localeCompare(b.slug));
}
