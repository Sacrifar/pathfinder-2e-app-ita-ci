/**
 * Il catalogo grezzo di Foundry letto dal disco (`src/data/pf2e`), senza il loader dell'app: è la fonte indipendente dei controlli sui dati.
 * Solo lettura.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';

export interface Grezzo {
    /** Nome del file senza estensione (lo slug del pacchetto) */
    file: string;
    _id: string;
    name: string;
    type: string;
    system: Record<string, unknown>;
}

const RADICE = join(process.cwd(), 'src', 'data', 'pf2e');

/** Pacchetti di cui l'app carica solo la cartella principale (`scripts/generate-pf2e-data.mjs`): le abilità dei famigli specifici non sono offerte */
const SENZA_SOTTOCARTELLE = new Set(['familiar-abilities']);

function percorsi(cartella: string, sottocartelle: boolean): string[] {
    return readdirSync(cartella, { withFileTypes: true }).flatMap(e => {
        const p = join(cartella, e.name);
        if (e.isDirectory()) return sottocartelle ? percorsi(p, true) : [];
        return e.name.endsWith('.json') && !e.name.startsWith('_') ? [p] : [];
    });
}

const letti = new Map<string, Grezzo[]>();

/** Tutte le voci di un pacchetto (`feats`, `spells`, …), sottocartelle comprese */
export function grezzi(pacchetto: string): Grezzo[] {
    let voci = letti.get(pacchetto);
    if (!voci) {
        voci = percorsi(join(RADICE, pacchetto), !SENZA_SOTTOCARTELLE.has(pacchetto)).map(p => ({ file: basename(p, '.json'), ...(JSON.parse(readFileSync(p, 'utf8')) as Omit<Grezzo, 'file'>) }));
        letti.set(pacchetto, voci);
    }
    return voci;
}

/** La descrizione inglese di una voce («» se non ne ha) */
export function descrizione(voce: Grezzo): string {
    return (voce.system.description as { value?: string } | undefined)?.value ?? '';
}

/** Una tabella di traduzione `src/data/i18n/<nome>.it.json`, com'è su disco */
export function tabellaIt(nome: string): { names: Record<string, string>; descriptions: Record<string, string> } {
    return JSON.parse(readFileSync(join(process.cwd(), 'src', 'data', 'i18n', `${nome}.it.json`), 'utf8')) as { names: Record<string, string>; descriptions: Record<string, string> };
}
