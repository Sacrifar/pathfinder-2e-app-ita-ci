/**
 * Parti pure dell'audit «tabelle scritte a mano» (gruppo G6 del confronto audit-bug: A7, C6, C7, C14): nessuna lettura di dati o di
 * schermate, così le prove possono passare tabelle finte.
 */

/** Una voce di una tabella delle rune di proprietà scritta a mano. `nonOfferta` = le finestre non la propongono (`unsupported`) */
export interface RunaDiTabella {
    tabella: string; id: string; en: string; it: string; livello?: number; prezzo?: number; nonOfferta?: boolean;
    /** per livello e prezzo: il nome inglese della runa unica del catalogo che l'app divide in più voci (le «… Resistant») */
    numeriDa?: string;
}
export type CategoriaRuna = 'armi' | 'armature' | 'scudi';
/** Una runa del catalogo (oggetto con `usage` `etched-onto…`). Il prezzo è in monete d'oro */
export interface RunaDiCatalogo { en: string; it: string; livello?: number; prezzo?: number; categoria?: CategoriaRuna }

/** La categoria scritta nell'`usage` Foundry; senza `etched-onto…` non si sa */
export function categoriaDaUsage(usage: string | undefined): CategoriaRuna | undefined {
    if (!usage?.startsWith('etched-onto')) return undefined;
    return /shield/.test(usage) ? 'scudi' : /armor/.test(usage) ? 'armature' : 'armi';
}

/** Il prezzo Foundry (`{ pp, gp, sp, cp }`) in monete d'oro; `undefined` se non ha nessuna moneta */
export function prezzoInOro(coins: Partial<Record<'pp' | 'gp' | 'sp' | 'cp', number>> | undefined): number | undefined {
    if (!coins || !Object.keys(coins).length) return undefined;
    return (coins.pp ?? 0) * 10 + (coins.gp ?? 0) + (coins.sp ?? 0) / 10 + (coins.cp ?? 0) / 100;
}

const GRADI_EN = 'Greater|Major|Lesser|Moderate|Minor|Supreme|True';

/** `Greater Flaming` → `Flaming (Greater)`, come scrive il catalogo; il resto invariato */
export function nomeDiCatalogo(en: string): string {
    const prima = new RegExp(`^(${GRADI_EN}) (.+)$`).exec(en.trim());
    return prima ? `${prima[2]} (${prima[1]})` : en.trim();
}

const GRADI_IT = '(?:Superiore|Maggiore|Inferiore|Minore|Moderat[oa]|Suprem[oa]|Ver[oa])';

/** La base del nome italiano, senza il grado (fra parentesi o in coda): i gradi sono decisioni a parte (C9, C12, C13). L'apostrofo tipografico vale come quello dritto */
export function baseItaliana(it: string): string {
    return it.replace(/’/g, '\'').replace(/\s*\([^)]*\)\s*$/, '').replace(new RegExp(`\\s+${GRADI_IT}$`, 'i'), '').trim();
}

export interface ConfrontoRune {
    /** quante voci di tabella hanno la runa corrispondente nel catalogo */
    abbinate: number;
    /** `<base nella tabella> / <base nel catalogo>` -> le voci (`tabella|id`) con quella differenza */
    diverse: Map<string, string[]>;
    /** voci di tabella senza una runa del catalogo con quel nome inglese */
    senzaCatalogo: string[];
}

export function confrontaBasi(tabelle: readonly RunaDiTabella[], catalogo: readonly RunaDiCatalogo[]): ConfrontoRune {
    const perNome = new Map(catalogo.map(r => [r.en.toLowerCase(), r]));
    const out: ConfrontoRune = { abbinate: 0, diverse: new Map(), senzaCatalogo: [] };
    for (const voce of tabelle) {
        const chiave = `${voce.tabella}|${voce.id}`;
        const trovata = perNome.get(nomeDiCatalogo(voce.en).toLowerCase());
        if (!trovata) { out.senzaCatalogo.push(chiave); continue; }
        out.abbinate++;
        const [app, vera] = [baseItaliana(voce.it), baseItaliana(trovata.it)];
        if (app.toLowerCase() === vera.toLowerCase()) continue;
        const riga = `${app} / ${vera}`;
        out.diverse.set(riga, [...(out.diverse.get(riga) ?? []), chiave]);
    }
    return out;
}

const perNomeInglese = (catalogo: readonly RunaDiCatalogo[]) => new Map(catalogo.map(r => [r.en.toLowerCase(), r]));

/**
 * Le voci OFFERTE che la loro tabella non può offrire: per gli scudi tutte (GM Core: uno scudo non può avere rune di proprietà), per
 * armi e armature quelle che nel catalogo si incidono su un'altra categoria
 */
export function runeFuoriPosto(tabelle: readonly RunaDiTabella[], catalogo: readonly RunaDiCatalogo[]): string[] {
    const perNome = perNomeInglese(catalogo);
    return tabelle.filter(voce => {
        if (voce.nonOfferta) return false;
        const categoria = perNome.get(nomeDiCatalogo(voce.en).toLowerCase())?.categoria;
        return voce.tabella === 'scudi' || (categoria !== undefined && categoria !== voce.tabella);
    }).map(voce => `${voce.tabella}|${voce.id}`);
}

/** Le voci OFFERTE senza una runa del catalogo con lo stesso nome inglese: ognuna è un difetto o un'eccezione motivata */
export function offerteSenzaCatalogo(tabelle: readonly RunaDiTabella[], catalogo: readonly RunaDiCatalogo[]): string[] {
    const perNome = perNomeInglese(catalogo);
    return tabelle.filter(voce => !voce.nonOfferta && !perNome.has(nomeDiCatalogo(voce.en).toLowerCase())).map(voce => `${voce.tabella}|${voce.id}`);
}

export interface ConfrontoNumeri {
    /** quante voci offerte hanno una runa del catalogo con cui confrontare livello e prezzo */
    confrontate: number;
    /** `tabella|id: <campo> <app>, catalogo <vero>`: i valori stanno nella chiave, così un valore che cambia è una riga nuova */
    diverse: string[];
    /** voci abbinate a un oggetto del catalogo senza livello o senza prezzo: lì il confronto non c'è */
    senzaNumero: string[];
}

/** Livello e prezzo delle voci offerte contro il catalogo */
export function confrontaNumeri(tabelle: readonly RunaDiTabella[], catalogo: readonly RunaDiCatalogo[]): ConfrontoNumeri {
    const perNome = perNomeInglese(catalogo);
    const out: ConfrontoNumeri = { confrontate: 0, diverse: [], senzaNumero: [] };
    for (const voce of tabelle) {
        if (voce.nonOfferta) continue;
        const vera = perNome.get(nomeDiCatalogo(voce.numeriDa ?? voce.en).toLowerCase());
        if (!vera) continue;
        const chiave = `${voce.tabella}|${voce.id}`;
        if (vera.livello !== undefined && voce.livello !== vera.livello) out.diverse.push(`${chiave}: livello ${voce.livello}, catalogo ${vera.livello}`);
        if (vera.livello === undefined || vera.prezzo === undefined) { out.senzaNumero.push(chiave); continue; }
        out.confrontate++;
        if (voce.prezzo !== vera.prezzo) out.diverse.push(`${chiave}: prezzo ${voce.prezzo}, catalogo ${vera.prezzo}`);
    }
    return out;
}

/** Le Velocità scritte da una finestra, in piedi: una riga assente vale 0 */
export interface Velocita { land: number; swim: number; fly: number }
export const NESSUNA: Velocita = { land: 0, swim: 0, fly: 0 };

const MOVIMENTI: Array<[keyof Velocita, RegExp]> = [['land', /terra|land/i], ['swim', /nuoto|swim/i], ['fly', /volo|fly/i]];

/** Da righe come «Velocità Terra: 7,5 m» o «7,5 m terra»; `piedi` converte i metri come fa l'app. Lancia se una riga non si capisce */
export function velocitaDaRighe(righe: readonly string[], piedi: (metri: number) => number): Velocita {
    const out: Velocita = { ...NESSUNA };
    for (const riga of righe) {
        const movimento = MOVIMENTI.find(([, nome]) => nome.test(riga))?.[0];
        const metri = /(\d+(?:,\d+)?)\s*m\b/.exec(riga);
        if (!movimento || !metri) throw new Error(`riga di Velocità non riconosciuta: «${riga}»`);
        out[movimento] = piedi(Number(metri[1].replace(',', '.')));
    }
    return out;
}

/** I movimenti in cui la finestra e la scheda non dicono la stessa cosa */
export function movimentiDiversi(finestra: Velocita, scheda: Velocita): Array<keyof Velocita> {
    return (Object.keys(NESSUNA) as Array<keyof Velocita>).filter(m => finestra[m] !== scheda[m]);
}
