/**
 * Strumenti comuni dell'audit K9 «parita' tra valore mostrato e valore tirato» (file `k9*.audit.test.ts`).
 *
 * Regola che regge tutto l'audit: i due valori di una coppia si prendono dall'uscita piu' esterna possibile (testo del DOM dei pannelli veri,
 * dati passati alla finestra dei dadi, formula tirata, campi di `buildPrintPage*`, testo del blocco statistiche). L'audit NON ricalcola: normalizza
 * le due uscite in una forma canonica (dadi, piatto, tipi, distanze) e le confronta.
 *
 * Cricchetto: ogni difetto trovato e' un `Finding`; deve essere coperto da una riga di `k9Parity.known.ts` (KNOWN_BUGS) o di `K9_EXCEPTIONS`
 * (differenze volute, col motivo). Un finding scoperto fa diventare rosso l'audit; una riga che non copre piu' nulla pure.
 */
import fs from 'node:fs';
import path from 'node:path';
import { act, createElement, type ComponentType, type ReactElement } from 'react';
import { createRoot } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../hooks/useDiceRoller';
import { LanguageProvider } from '../hooks/useLanguage';
import { migrateCharacter, type Character } from '../types/character';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { damageTypeSlugOfWord } from '../data/damageTypes';
import { safeSetItem } from '../utils/safeStorage';
import { clearArmedModifiers } from '../utils/optionalRollStore';

// ─────────────────────────────────────────── le due modalita' ───────────────────────────────────────────

/**
 * Modalita' NORMALE (predefinita, quella di `npm run audit:effects`): un campione deterministico, scritto per nome nei file dell'audit, che confronta
 * ogni coppia dichiarata e almeno una scheda per classe, con i testimoni dei bug storici e di tutte le righe note. Giro COMPLETO: `AUDIT_FULL=1`
 * (tutte le fixture negli strati puri, il campione largo sui pannelli veri).
 */
export const AUDIT_FULL = process.env.AUDIT_FULL === '1';

/**
 * Una scheda per ognuna delle classi dei dati, per gli strati puri della modalita' normale. Elenco ESPLICITO: una fixture nuova non cambia il campione.
 * Dove la classe ha una fixture con un'arma impugnata e' quella; per le altre le varianti d'arma saltano (non si inventano armi).
 */
export const ONE_SHEET_PER_CLASS: readonly string[] = [
    'A-guerriero-rune-incorporate-L5', 'B-mago-custom-pack', 'Q18-ranger-gittata-L8', 'D-evocatore-eidolon-L5', 'D-strega-famiglio-L5',
    'E-cineta-senza-weapon-infusion-L5', 'G-bardo-composizioni-L5', 'Q07-campione-zelo-L16', 'G-chierico-L5', 'G-necromante-aura-ectoplasmatica-L18',
    'Q04-barbaro-guardia-ulfen-L18', 'Q05-monaco-posizioni-L14', 'Q06-ladro-presa-L16', 'Q11-stregone-magia-sangue-L20', 'Q15-animista-forest-heart-L16',
    'Q16-druido-forme-ordini-L12', 'Q17a-alchimista-bombe-L12',
    // l'Inventore con Offensive Boost: testimone dei dadi dei privilegi di classe col loro tipo
    'Q17c-inventore-L20',
    'Q19a-spadaccino-panache-L16', 'Q19b-investigatore-L9', 'Q20-esemplare-ikon-L10', 'Q21a-comandante-L5', 'Q21b-taumaturgo-L17',
    'Q21c-oracolo-potere-dotato-L6', 'Q21d-psichico-L14', 'Q22p-magus-laughing-shadow-L5', 'Q48-runista-ankylostar-L7', 'QLV-01-guardiano-L4', 'QLV-06-pistolero-L8',
];

/** Le schede degli strati puri: tutte nel giro completo, una per classe nella modalita' normale. Un nome del campione che non esiste e' un errore */
export function pureSubjects(all: Subject[]): Subject[] {
    if (AUDIT_FULL) return all;
    return ONE_SHEET_PER_CLASS.map(name => {
        const found = all.find(s => s.name === name);
        if (!found) throw new Error(`il campione per classe cita una fixture che non c'e': ${name}`);
        return found;
    });
}

// ─────────────────────────────────────────── findings e cricchetto ───────────────────────────────────────────

export type K9Family = 'strikes' | 'spells' | 'impulses' | 'shield' | 'stats' | 'physical' | 'typed' | 'names' | 'invariants' | 'minions';

export interface Finding {
    family: K9Family;
    /** Coppia confrontata, es. «danno:carta↔tiro» */
    pair: string;
    /** Fixture o personaggio costruito in memoria */
    subject: string;
    /** Variante di stato applicata sopra il soggetto («base» = come salvato) */
    variant: string;
    /** Colpo, incantesimo, voce */
    item: string;
    /** I due valori, come usciti */
    shown: string;
    used: string;
    /** Fatto in piu' letto dalla scheda che serve a riconoscere il difetto (es. i dadi delle rune elementali accese sull'arma) */
    context?: string;
}

export const findingKey = (f: Finding): string => `${f.pair}|${f.subject}|${f.variant}|${f.item}`;
export const findingLine = (f: Finding): string => `${findingKey(f)}  [mostrato: ${f.shown}] [usato: ${f.used}]${f.context ? ` {${f.context}}` : ''}`;

export type Severity = 'alta' | 'media' | 'bassa';

export interface KnownEntry {
    id: string;
    family: K9Family;
    severity: Severity;
    /** Una riga per difetto: che cosa il giocatore vede di sbagliato */
    description: string;
    /** Riconosce SOLO le occorrenze di questo difetto: deve guardare anche la forma dell'errore, non solo la coppia */
    matches: (f: Finding) => boolean;
    /** Perche' il campione della modalita' normale non puo' vederla: solo in quel caso la modalita' normale non la dichiara superata. Oggi nessuna riga */
    fullOnly?: string;
}

export interface ExceptionEntry {
    id: string;
    family: K9Family;
    /** Perche' la differenza e' voluta */
    reason: string;
    matches: (f: Finding) => boolean;
    /** Come in `KnownEntry` */
    fullOnly?: string;
}

export interface Classified {
    unclassified: Finding[];
    /** Id → occorrenze coperte */
    byKnown: Map<string, Finding[]>;
    staleKnown: string[];
    excepted: number;
    /** Id dell'eccezione → occorrenze coperte */
    byException: Map<string, Finding[]>;
    staleExceptions: string[];
}

/** Quanti casi copre OGGI ogni riga (nota o eccezione), per modalita' (il campione e il giro completo non vedono lo stesso numero di soggetti) */
export type KnownCases = Readonly<Record<string, { normale: number; completa: number }>>;

/**
 * Il numero di casi di ogni riga deve essere ESATTAMENTE quello scritto: un caso in piu' e' un difetto nuovo che il riconoscitore ha assorbito sotto una
 * riga nota, uno in meno vuol dire corretto in parte (aggiornare il numero). Le righe senza nessun caso le segnala gia' il controllo «superata».
 */
export function changedCases(result: Classified, cases: KnownCases, full: boolean = AUDIT_FULL): string[] {
    const mode = full ? 'completa' : 'normale';
    return [...result.byKnown, ...result.byException]
        .filter(([id, list]) => list.length > 0 && list.length !== cases[id]?.[mode])
        .map(([id, list]) => `${id}: ${list.length} casi, in KNOWN_CASES ${cases[id]?.[mode] ?? 'nessun numero'} (modalita' ${mode}) => ${list.slice(0, 40).map(findingLine).join(' ;; ')}`);
}

/**
 * Che cosa puo' vedere una coppia, deciso leggendo i due punti di chiamata:
 *  - `discrimina`: almeno un lato ha un calcolo, un assemblaggio o una scelta della fonte SUOI: un errore in un lato solo la fa diventare rossa;
 *  - `guardia`: oggi i due lati ottengono il valore dalla stessa funzione: scatta se un lato smette di usarla o altera il risultato (B737, B150, B305),
 *    un errore DENTRO la funzione resta invisibile;
 *  - `identita`: stessa variabile mostrata e passata avanti, o somma che torna per costruzione: non dice niente sul calcolo.
 * Nel dubbio la coppia e' dichiarata `guardia`.
 */
export type PairKind = 'discrimina' | 'guardia' | 'identita';
export interface PairDecl { pair: string; kind: PairKind; why: string }
export const pairDecl = (pair: string, kind: PairKind, why: string): PairDecl => ({ pair, kind, why });

/** I difetti noti su una coppia non dichiarata `discrimina`: se ce n'e' uno, la classificazione di quella coppia e' sbagliata */
export function knownOnNonDiscriminating(result: Classified, declared: readonly PairDecl[]): string[] {
    const kindOf = new Map(declared.map(d => [d.pair, d.kind]));
    return [...result.byKnown].flatMap(([id, list]) => [...new Set(list.map(f => f.pair))].filter(p => kindOf.get(p) !== 'discrimina').map(p => `${id}: ${p} (${kindOf.get(p) ?? 'non dichiarata'})`));
}

export function classifyFindings(family: K9Family, findings: Finding[], known: readonly KnownEntry[], exceptions: readonly ExceptionEntry[], full: boolean = AUDIT_FULL): Classified {
    // nella modalita' normale una riga «solo nel giro completo» non puo' risultare superata: il campione non la vede
    const visible = (entry: { fullOnly?: string }) => full || !entry.fullOnly;
    const mine = known.filter(k => k.family === family);
    const myExceptions = exceptions.filter(e => e.family === family);
    const byKnown = new Map<string, Finding[]>(mine.map(k => [k.id, []]));
    const byException = new Map<string, Finding[]>(myExceptions.map(e => [e.id, []]));
    const unclassified: Finding[] = [];
    let excepted = 0;
    for (const f of findings) {
        const ex = myExceptions.find(e => e.matches(f));
        if (ex) { byException.get(ex.id)!.push(f); excepted++; continue; }
        const k = mine.find(entry => entry.matches(f));
        if (k) byKnown.get(k.id)!.push(f);
        else unclassified.push(f);
    }
    return {
        unclassified, byKnown, excepted, byException,
        staleKnown: mine.filter(k => visible(k) && byKnown.get(k.id)!.length === 0).map(k => `${k.id}: ${k.description}`),
        staleExceptions: myExceptions.filter(e => visible(e) && byException.get(e.id)!.length === 0).map(e => e.reason),
    };
}

/** Raccoglitore con i conteggi dei confronti fatti: un audit che non confronta niente non puo' passare */
export class Collector {
    findings: Finding[] = [];
    compared = new Map<string, number>();
    /** Coppia → soggetti su cui e' stata confrontata (serve a scegliere e a controllare il campione) */
    subjects = new Map<string, Set<string>>();
    constructor(readonly family: K9Family) { }
    /** Registra un confronto; se `ok` e' falso, e' un finding */
    check(ok: boolean, f: Omit<Finding, 'family'>): void {
        this.compared.set(f.pair, (this.compared.get(f.pair) ?? 0) + 1);
        if (!this.subjects.has(f.pair)) this.subjects.set(f.pair, new Set());
        this.subjects.get(f.pair)!.add(f.subject);
        if (!ok) this.findings.push({ family: this.family, ...f });
    }
    same(shown: string, used: string, f: Omit<Finding, 'family' | 'shown' | 'used'>): void {
        this.check(shown === used, { ...f, shown, used });
    }
    total(): number { return [...this.compared.values()].reduce((a, b) => a + b, 0); }
    /** Le coppie dichiarate mai confrontate e quelle confrontate ma non dichiarate: entrambe vuote, o l'elenco e il campione non dicono il vero */
    pairCoverage(declared: readonly PairDecl[]): { missing: string[]; undeclared: string[] } {
        const names = declared.map(d => d.pair);
        return { missing: names.filter(p => !this.compared.has(p)), undeclared: [...this.compared.keys()].filter(p => !names.includes(p)) };
    }
    /** Confronti fatti per classe di coppia; le coppie solo di errore (non dichiarate) finiscono in `altro` */
    byKind(declared: readonly PairDecl[]): Record<PairKind | 'altro', number> {
        const out: Record<PairKind | 'altro', number> = { discrimina: 0, guardia: 0, identita: 0, altro: 0 };
        for (const [pair, n] of this.compared) out[declared.find(d => d.pair === pair)?.kind ?? 'altro'] += n;
        return out;
    }
}

/** Scrive il grezzo della famiglia in audit-out/k9-<famiglia>.json */
export function writeRaw(collector: Collector, result: Classified, declared: readonly PairDecl[], extra: Record<string, unknown> = {}): void {
    const dir = process.env.AUDIT_OUT ?? 'audit-out';
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, `k9-${collector.family}.json`), JSON.stringify({
        mode: AUDIT_FULL ? 'completa (AUDIT_FULL=1)' : 'normale',
        comparisons: collector.total(),
        comparisonsByKind: collector.byKind(declared),
        pairs: declared,
        byException: Object.fromEntries([...result.byException].map(([id, list]) => [id, list.length])),
        byPair: Object.fromEntries(collector.compared),
        subjectsByPair: Object.fromEntries([...collector.subjects].map(([pair, set]) => [pair, [...set]])),
        findings: collector.findings.length,
        excepted: result.excepted,
        byKnown: Object.fromEntries([...result.byKnown].map(([id, list]) => [id, { count: list.length, sample: list.slice(0, 5).map(findingLine) }])),
        unclassified: result.unclassified.map(findingLine),
        ...extra,
    }, null, 2));
}

// ─────────────────────────────────────────── soggetti ───────────────────────────────────────────

export const FIXTURE_DIR = path.resolve(__dirname, '../../scripts/qa/fixtures');

export interface Subject { name: string; classId: string; build: () => Character }

/** Tutte le fixture QA che sono un personaggio; le altre (pacchetti, ricette di stampa) escono in `skipped` con il motivo */
export function loadFixtureSubjects(): { subjects: Subject[]; skipped: string[] } {
    const subjects: Subject[] = [];
    const skipped: string[] = [];
    for (const file of fs.readdirSync(FIXTURE_DIR).filter(f => f.endsWith('.json')).sort()) {
        const text = fs.readFileSync(path.join(FIXTURE_DIR, file), 'utf8');
        const json = JSON.parse(text) as { classId?: unknown; abilityScores?: unknown };
        const name = file.replace(/\.json$/, '');
        if (!json.classId || !json.abilityScores) { skipped.push(`${name}: non e' un personaggio salvato (senza classId / abilityScores)`); continue; }
        subjects.push({ name, classId: String(json.classId), build: () => recalculateCharacter(migrateCharacter(JSON.parse(text))) });
    }
    return { subjects, skipped };
}

export function fixture(name: string): Character {
    return recalculateCharacter(migrateCharacter(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, `${name}.json`), 'utf8'))));
}

// ─────────────────────────────────────────── forme canoniche ───────────────────────────────────────────

/** Dadi (facce → quantita') e piatto; per tipo di danno canonico inglese ('' = senza tipo) */
export interface DamageSum { dice: Record<string, number>; flat: number }
export type TypedDamage = Record<string, DamageSum>;

export const CANONICAL_TYPES = ['bludgeoning', 'piercing', 'slashing', 'fire', 'cold', 'electricity', 'acid', 'sonic', 'force', 'vitality', 'void', 'spirit', 'poison', 'mental', 'bleed', 'precision', 'holy', 'unholy', 'untyped', 'physical'];

/** Parola di un tipo di danno (italiana o inglese) → tipo canonico inglese; un testo sconosciuto resta com'e'. La corrispondenza con la traduzione
 * della scheda e' provata in k9ParityLib.audit.test.ts */
export function canonicalType(word: string): string {
    const w = word.trim().toLowerCase();
    if (!w) return '';
    if (CANONICAL_TYPES.includes(w)) return w;
    return damageTypeSlugOfWord(w) ?? w;
}

export function addDamage(into: TypedDamage, type: string, sides: number | null, amount: number): void {
    const slot = (into[type] ??= { dice: {}, flat: 0 });
    if (sides === null) slot.flat += amount;
    else slot.dice[sides] = (slot.dice[sides] ?? 0) + amount;
}

export interface Term { sides: number | null; amount: number }

/** I termini di una formula ("2d8 + 7-1d4"): dadi (amount = quantita') e piatti, con il segno */
export function formulaTerms(formula: string): Term[] {
    const out: Term[] = [];
    for (const m of formula.replace(/\s+/g, '').matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
        const sign = m[1] === '-' ? -1 : 1;
        out.push(m[3] ? { sides: Number(m[3]), amount: sign * Number(m[2]) } : { sides: null, amount: sign * Number(m[2]) });
    }
    return out;
}

/**
 * Testo del danno della scheda («2d8+7 tagliente +2 precisione +1d6 fuoco») → per tipo: ogni gruppo di termini prende le parole che lo seguono.
 * Un gruppo senza parole in coda resta senza tipo.
 */
export function parseTypedDamageText(text: string): TypedDamage {
    const out: TypedDamage = {};
    const re = /((?:[+-]\s*)?\d+(?:d\d+)?(?:\s*[+-]\s*\d+(?:d\d+)?)*)\s*([^\d+()×-][^\d+()×]*)?/g;
    for (const m of text.matchAll(re)) {
        const words = (m[2] ?? '').trim().replace(/[.,;:]+$/, '');
        // «persistente» e' il qualificatore, non il tipo: «fuoco persistente» → persistent fire
        const persistent = /\b(persistent|persistente)\b/i.test(words);
        const base = canonicalType(words.replace(/\b(persistent|persistente)\b/gi, '').trim());
        const type = persistent ? `persistent ${base}` : base;
        for (const term of formulaTerms(m[1])) addDamage(out, type, term.sides, term.amount);
    }
    return out;
}

/**
 * Il ramo della cella del danno da confrontare col pulsante, senza etichetta. La cella a due rami scrive «cura · Danni: danno»:
 * un pulsante di guarigione si confronta col ramo prima del «·», un pulsante di danno con quello dopo. Una cella a un ramo solo vale intera.
 * Le alternative di un lancio («4d10 / 4d8») hanno un pulsante ciascuna, mai sommate: il primo pulsante si confronta con la prima.
 */
export function damageCellBranch(cellTitle: string, healingButton: boolean): string {
    const branch = healingButton ? cellTitle.replace(/\s*·.*$/, '') : cellTitle.replace(/^.*·\s*/, '');
    const alternatives = branch.replace(/^[^:()]+:\s*/, '').split(' / ');
    // il tipo comune è scritto una volta, in coda («2d6 / 1d6 persistente»): va ridato alla prima
    const shared = alternatives.length > 1 && !alternatives[0].includes(' ') ? /^\S+( [^\d]+)$/.exec(alternatives[alternatives.length - 1])?.[1] : undefined;
    return `${alternatives[0]}${shared ?? ''}`;
}

/** Totale senza tipi: dadi e piatto */
export function totalOf(damage: TypedDamage): DamageSum {
    const sum: DamageSum = { dice: {}, flat: 0 };
    for (const part of Object.values(damage)) {
        for (const [sides, n] of Object.entries(part.dice)) sum.dice[sides] = (sum.dice[sides] ?? 0) + n;
        sum.flat += part.flat;
    }
    return sum;
}

export function sumOfFormula(formula: string): DamageSum {
    const out: TypedDamage = {};
    for (const t of formulaTerms(formula)) addDamage(out, '', t.sides, t.amount);
    return totalOf(out);
}

export function sumText(sum: DamageSum): string {
    const dice = Object.entries(sum.dice).filter(([, n]) => n !== 0).sort(([a], [b]) => Number(a) - Number(b)).map(([s, n]) => `${n}d${s}`);
    return [...dice, ...(sum.flat !== 0 || dice.length === 0 ? [String(sum.flat)] : [])].join(' + ');
}

export function typedText(damage: TypedDamage): string {
    return Object.keys(damage).sort().map(type => `${sumText(damage[type])} ${type || '(senza tipo)'}`).join(' | ');
}

export function mergeSums(...sums: DamageSum[]): DamageSum {
    const out: DamageSum = { dice: {}, flat: 0 };
    for (const s of sums) {
        for (const [sides, n] of Object.entries(s.dice)) out.dice[sides] = (out.dice[sides] ?? 0) + n;
        out.flat += s.flat;
    }
    return out;
}

/** Il primo intero con segno di un testo («+7/+3/-1» → 7) */
export function firstSigned(text: string | null | undefined): string {
    const m = /[+-]?\d+/.exec(text ?? '');
    return m ? String(Number(m[0])) : `(nessun numero in «${text ?? ''}»)`;
}

/** Il testo di un nodo senza spazi doppi */
export const textOf = (node: Element | null | undefined): string => (node?.textContent ?? '').replace(/\s+/g, ' ').trim();

// ─────────────────────────────────────────── montaggio dei pannelli veri ───────────────────────────────────────────

export type DiceApi = ReturnType<typeof useDiceRoller>;

export interface Mounted {
    el: HTMLDivElement;
    api: () => DiceApi;
    click: (node: Element | null | undefined) => Promise<void>;
    unmount: () => Promise<void>;
}

/** Monta i nodi dentro LanguageProvider + DiceRollerProvider, con la sonda che espone l'API dei dadi */
export async function mount(language: 'en' | 'it', ...children: ReactElement[]): Promise<Mounted> {
    clearArmedModifiers();
    safeSetItem('pf2e-language', language);
    let api!: DiceApi;
    const Probe: ComponentType = () => { api = useDiceRoller(); return null; };
    const el = document.createElement('div');
    document.body.appendChild(el);
    const root = createRoot(el);
    await act(async () => {
        root.render(createElement(LanguageProvider, null,
            createElement(DiceRollerProvider, null, createElement(Probe, { key: 'probe' }), ...children.map((c, i) => createElement('div', { key: i }, c)))));
    });
    return {
        el,
        api: () => api,
        click: async node => {
            if (!node) throw new Error('elemento da cliccare non trovato');
            await act(async () => { (node as HTMLElement).click(); });
        },
        unmount: async () => {
            await act(async () => { root.unmount(); });
            el.remove();
            clearArmedModifiers();
            localStorage.clear();
        },
    };
}
