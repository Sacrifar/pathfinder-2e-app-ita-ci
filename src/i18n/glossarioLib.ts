/**
 * Funzioni pure per i controlli statici di lingua (lotto L2 / K1b, vedi docs/GLOSSARIO-IT.md):
 * termini vietati, caratteri sospetti, nomi italiani duplicati. Nessun import di modulo di gioco:
 * i dati italiani si leggono dai file (`src/data/i18n/**.it.json`) e dal dizionario `it.ts`.
 */
import fs from 'fs';
import path from 'path';

/** Una stringa italiana da controllare: `file` e `key` identificano la voce (e la whitelist). */
export interface ItalianString {
    file: string;
    key: string;
    text: string;
}

export interface TextRule {
    id: string;
    /** Espressione regolare (sorgente); i flag stanno in `flags`. */
    pattern: string;
    flags?: string;
    /** `json` = file `*.it.json`, `it.ts` = dizionario UI, `all` (default) = entrambi. */
    scope?: 'all' | 'json' | 'it.ts';
    /** Cosa va scritto al posto (se noto). Non decide terminologia nuova: solo quella già in translations.ts. */
    correct?: string;
    /** Bug del registro da cui nasce la regola. */
    bug?: string;
    motivo: string;
    /** Corrispondenze (minuscole) da ignorare, es. "po'". */
    ignoreMatches?: string[];
    /** La regola legge anche il testo dei collegamenti (`@UUID[…]{testo}`), come si vede a schermo: le altre lo saltano. */
    testoDeiCollegamenti?: boolean;
    /** Espressione regolare sul percorso del file: la regola vale solo per i file che la soddisfano (es. solo i testi delle creature). Senza: tutti i file. */
    fileFilter?: string;
}

export interface WhitelistEntry {
    rule: string;
    file: string;
    keys: string[];
    /** `bug-candidato` = errore reale non ancora corretto; `falso-positivo` = la regola scatta ma il testo è giusto. */
    stato?: 'bug-candidato' | 'falso-positivo' | 'bug-aperto';
    motivo: string;
}

export interface Violation {
    rule: string;
    file: string;
    key: string;
    match: string;
    context: string;
}

/** Toglie annotazioni Foundry (@UUID[...]{...}, @Damage[...]) e tag HTML: non sono testo visibile. */
export function stripMarkup(text: string): string {
    return text
        .replace(/@UUID\[[^\]]*\](\{[^}]*\})?/g, ' ')
        .replace(/@(?:Damage|Check|Template|Localize|Embed|Compendium)\[[^\]]*\](\{[^}]*\})?/g, ' ')
        .replace(/<[^>]+>/g, ' ');
}

function compile(rule: TextRule): RegExp {
    const flags = (rule.flags ?? '').replace(/[gy]/g, '');
    return new RegExp(rule.pattern, flags + 'g');
}

/** Applica le regole a un insieme di stringhe e restituisce tutte le violazioni (senza whitelist). */
export function findViolations(strings: ItalianString[], rules: TextRule[]): Violation[] {
    const out: Violation[] = [];
    const compiled = rules.map((rule) => ({ rule, re: compile(rule), ignore: new Set((rule.ignoreMatches ?? []).map((s) => s.toLowerCase())), fileRe: rule.fileFilter ? new RegExp(rule.fileFilter) : undefined }));
    for (const s of strings) {
        const isItTs = s.file === 'src/i18n/it.ts';
        const senzaCollegamenti = stripMarkup(s.text);
        let conCollegamenti: string | undefined;
        for (const { rule, re, ignore, fileRe } of compiled) {
            if (fileRe && !fileRe.test(s.file)) continue;
            const scope = rule.scope ?? 'all';
            if (scope === 'json' && isItTs) continue;
            if (scope === 'it.ts' && !isItTs) continue;
            const text = rule.testoDeiCollegamenti
                ? (conCollegamenti ??= stripMarkup(s.text.replace(/@UUID\[[^\]]*\]\{([^}]*)\}/g, '$1')))
                : senzaCollegamenti;
            re.lastIndex = 0;
            let m: RegExpExecArray | null;
            while ((m = re.exec(text))) {
                if (m[0] === '') { re.lastIndex++; continue; }
                if (ignore.has(m[0].toLowerCase())) continue;
                out.push({
                    rule: rule.id,
                    file: s.file,
                    key: s.key,
                    match: m[0],
                    context: text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).replace(/\s+/g, ' ').trim(),
                });
                break; // una violazione per (regola, voce): basta a metterla in whitelist
            }
        }
    }
    return out;
}

export interface WhitelistResult {
    /** Violazioni non coperte dalla whitelist. */
    unexpected: Violation[];
    /** Voci di whitelist che non corrispondono più a nessuna violazione (da togliere). */
    obsolete: { rule: string; file: string; key: string }[];
}

export function applyWhitelist(violations: Violation[], whitelist: WhitelistEntry[]): WhitelistResult {
    const allowed = new Map<string, boolean>(); // chiave -> usata
    for (const w of whitelist) for (const k of w.keys) allowed.set(`${w.rule}|${w.file}|${k}`, false);
    const unexpected: Violation[] = [];
    for (const v of violations) {
        const id = `${v.rule}|${v.file}|${v.key}`;
        if (allowed.has(id)) allowed.set(id, true);
        else unexpected.push(v);
    }
    const obsolete = [...allowed.entries()].filter(([, used]) => !used).map(([id]) => {
        const [rule, file, ...rest] = id.split('|');
        return { rule, file, key: rest.join('|') };
    });
    return { unexpected, obsolete };
}

export function describeViolation(v: Violation): string {
    return `[${v.rule}] ${v.file} :: ${v.key} -> "${v.match}" ...${v.context}...`;
}

// ---------------------------------------------------------------------------------------------
// Lettura dei dati
// ---------------------------------------------------------------------------------------------

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const I18N_DATA_DIR = path.join(REPO_ROOT, 'src', 'data', 'i18n');

/** Percorsi (relativi alla radice del repo, con `/`) di tutti i `*.it.json`, ordinati. */
export function listItalianJsonFiles(): string[] {
    const out: string[] = [];
    const walk = (dir: string) => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p);
            else if (e.name.endsWith('.it.json')) out.push(path.relative(REPO_ROOT, p).split(path.sep).join('/'));
        }
    };
    walk(I18N_DATA_DIR);
    return out.sort();
}

export function readJsonFile(relPath: string): unknown {
    return JSON.parse(fs.readFileSync(path.join(REPO_ROOT, relPath), 'utf8'));
}

/** Tutte le foglie stringa di un valore JSON; la chiave è il percorso con `/` (es. `descriptions/AbC`). */
export function flattenStrings(value: unknown, file: string, prefix = ''): ItalianString[] {
    if (typeof value === 'string') return [{ file, key: prefix, text: value }];
    if (value && typeof value === 'object') {
        const out: ItalianString[] = [];
        for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
            // Lotti dei testi degli animali evocabili: `en`, `name` e `creatures` sono l'originale inglese (chiave e contesto), non testo italiano
            // (ogni cartella `creatures-*-texts/`, e `creatures-descriptions/` con `id`: un file nuovo entra senza toccare questo elenco)
            if (/creatures-(?:[a-z]+-texts|descriptions)\//.test(file) && ['en', 'name', 'creatures', 'id', '_nota'].includes(k)) continue;
            out.push(...flattenStrings(v, file, prefix ? `${prefix}/${k}` : k));
        }
        return out;
    }
    return [];
}

/** Tutte le stringhe dei `*.it.json` (nomi, descrizioni, divinità). */
export function loadJsonStrings(): ItalianString[] {
    return listItalianJsonFiles().flatMap((file) => flattenStrings(readJsonFile(file), file));
}

/** Le stringhe del dizionario UI `it.ts` (solo i valori: le chiavi sono identificatori). */
export function dictionaryStrings(dict: Record<string, string>): ItalianString[] {
    return Object.entries(dict).map(([key, text]) => ({ file: 'src/i18n/it.ts', key, text }));
}

// ---------------------------------------------------------------------------------------------
// Nomi duplicati
// ---------------------------------------------------------------------------------------------

export interface DuplicateGroup {
    /** Categoria = nome del file senza `.it.json` (equipment, feats, spells, ...). */
    category: string;
    it: string;
    /** Nomi inglesi (chiavi di `names`) che condividono la stessa resa italiana, ordinati. */
    en: string[];
}

/**
 * Raggruppa per categoria le rese italiane condivise da più nomi inglesi. `namesByCategory` ha per
 * ogni categoria la mappa nome inglese -> nome italiano (le chiavi sono nomi, non `_id`: due voci
 * con lo stesso nome inglese e `_id` diversi condividono già per costruzione la stessa chiave).
 */
export function findDuplicateNames(namesByCategory: Record<string, Record<string, string>>): DuplicateGroup[] {
    const out: DuplicateGroup[] = [];
    for (const [category, names] of Object.entries(namesByCategory)) {
        const byIt = new Map<string, string[]>();
        for (const [en, it] of Object.entries(names)) {
            const norm = it.trim();
            if (!norm) continue;
            const arr = byIt.get(norm) ?? [];
            arr.push(en);
            byIt.set(norm, arr);
        }
        for (const [it, en] of byIt) {
            if (en.length > 1) out.push({ category, it, en: [...en].sort() });
        }
    }
    return out.sort((a, b) => (a.category + a.it).localeCompare(b.category + b.it));
}

/** `names` dei file `<categoria>.it.json` (la categoria è il nome del file; escluse le divinità). */
export function loadNamesByCategory(): Record<string, Record<string, string>> {
    const out: Record<string, Record<string, string>> = {};
    for (const file of listItalianJsonFiles()) {
        if (file.includes('/deities/')) continue;
        const data = readJsonFile(file) as { names?: Record<string, string> };
        if (!data.names || Object.keys(data.names).length === 0) continue;
        const category = path.basename(file, '.it.json');
        out[category] = { ...(out[category] ?? {}), ...data.names };
    }
    return out;
}
