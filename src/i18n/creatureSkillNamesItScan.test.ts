/**
 * Guardia (lotto «uniformazioni-notte»; nomi dei manuali italiani, decisione utente 2026-12-22): nei testi italiani delle creature
 * (`src/data/i18n/creatures-*`) i nomi delle abilità sono quelli del glossario:
 *   - Performance = «Esibizione», mai «Intrattenere» (il verbo minuscolo resta libero);
 *   - Intimidation = «Intimidazione», mai «Intimidire» (il verbo minuscolo resta libero);
 *   - Lore = «Sapienza» con l'argomento tra parentesi, «Sapienza (Navigazione)», mai «Conoscenza (Navigazione)» né «Sapienza della
 *     Navigazione». Restano liberi i nomi di capacità che sono un valore intero («Grave Knowledge»: «Conoscenza della Tomba»).
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const I18N = resolve(__dirname, '../data/i18n');

function creatureFiles(): string[] {
    const out: string[] = [];
    const walk = (dir: string) => {
        for (const name of readdirSync(dir)) {
            const path = join(dir, name);
            if (statSync(path).isDirectory()) walk(path);
            else if (name.endsWith('.json')) out.push(path);
        }
    };
    for (const name of readdirSync(I18N)) {
        if (!name.startsWith('creatures-')) continue;
        const path = join(I18N, name);
        if (statSync(path).isDirectory()) walk(path);
        else if (name.endsWith('.json')) out.push(path);
    }
    return out;
}

/** Tutte le stringhe italiane di un file: nei nodi {en, it} solo `it`. */
function italianStrings(node: unknown, out: string[] = []): string[] {
    if (typeof node === 'string') out.push(node);
    else if (Array.isArray(node)) for (const v of node) italianStrings(v, out);
    else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) if (k !== 'en') italianStrings(v, out);
    }
    return out;
}

const PERFORMANCE = /\bIntrattenere\b/u;
const INTIMIDATION = /\bIntimidire\b/u;
// «Sapienza dei Bardi» (Bardic Lore) è il nome dei manuali italiani, non un argomento senza parentesi
const LORE = /\b(?:Conoscenza|Sapienza(?! dei Bardi\b))\s+(?:del|dello|della|dell'|dei|degli|delle)\s*\p{Lu}|(?<!\b[Rr]icord\w*\s+)\bConoscenz[ae]\s+\(/u;
/**
 * Un articolo che non va davanti al nome nuovo («una Esibizione», «della Intimidazione», «l'Sapienza»): resto di una sostituzione
 * meccanica. Gli articoli maschili li vede la regola accordo-determinante-maschile di glossario-vietati.json.
 */
const ARTICLE_SKILL = /\b(?:[Uu]na|[Ll]a|[Dd]ella|[Aa]lla|[Nn]ella|[Ss]ulla|[Dd]alla)\s+(?:Esibizione|Intimidazione)\b|\b(?:[Uu]n|[Ll]|[Dd]ell|[Aa]ll|[Nn]ell|[Ss]ull|[Dd]all)'Sapienz[ae]\b/gu;
/** Un nome di capacità come valore intero («Conoscenza della Tomba»): non è il nome dell'abilità. */
const WHOLE_NAME = /^\s*(?:Conoscenza|Sapienza)\s+[^.:;(]{0,40}$/u;

/**
 * Elenco chiuso dei casi noti, per file. È vuoto: dopo l'unione dei lotti tranche anche i casi di l05/l06 sono stati portati
 * tra parentesi. Il numero può solo scendere; non aggiungere voci, correggi il testo.
 */
const LORE_KNOWN: Readonly<Record<string, number>> = {};

function scan(): { performance: string[]; intimidation: string[]; lore: Record<string, number>; files: number } {
    const performance: string[] = [];
    const intimidation: string[] = [];
    const lore: Record<string, number> = {};
    const files = creatureFiles();
    for (const file of files) {
        const rel = relative(I18N, file).replace(/\\/g, '/');
        for (const s of italianStrings(JSON.parse(readFileSync(file, 'utf8')))) {
            const p = PERFORMANCE.exec(s);
            if (p) performance.push(`${rel}: …${s.slice(Math.max(0, p.index - 40), p.index + 30)}…`);
            const i = INTIMIDATION.exec(s);
            if (i) intimidation.push(`${rel}: …${s.slice(Math.max(0, i.index - 40), i.index + 30)}…`);
            if (!WHOLE_NAME.test(s)) {
                const n = s.match(new RegExp(LORE.source, 'gu'))?.length ?? 0;
                if (n) lore[rel] = (lore[rel] ?? 0) + n;
            }
        }
    }
    return { performance, intimidation, lore, files: files.length };
}

describe('nomi delle abilità nei testi italiani delle creature', () => {
    it('la guardia vede le forme vietate e lascia i nomi propri (autocontrollo)', () => {
        expect(PERFORMANCE.test('Effettua una prova di Intrattenere.')).toBe(true);
        expect(PERFORMANCE.test('Acrobazia o Esibizione, deve')).toBe(false);
        expect(PERFORMANCE.test('per intrattenere il pubblico')).toBe(false);
        expect(INTIMIDATION.test('una prova di Intimidire per Demoralizzare')).toBe(true);
        expect(INTIMIDATION.test('una prova di Intimidazione per Demoralizzare')).toBe(false);
        expect(INTIMIDATION.test('cerca di intimidire')).toBe(false);
        expect(LORE.test('nella CD di Sapienza della Navigazione del pilota')).toBe(true);
        expect(LORE.test('nella CD di Conoscenza (Navigazione) del pilota')).toBe(true);
        expect(LORE.test('nella CD di Sapienza (Navigazione) del pilota')).toBe(false);
        expect(LORE.test('prove di Ricordare Conoscenze (o di –4)')).toBe(false);
        expect(WHOLE_NAME.test('Conoscenza della Tomba')).toBe(true);
        expect(WHOLE_NAME.test('Conoscenza (Navigazione)')).toBe(false);
        expect('Può anche usare una Esibizione recitata'.match(ARTICLE_SKILL)).toHaveLength(1);
        expect('un bonus alla Intimidazione e all\'Sapienza (Guerra).'.match(ARTICLE_SKILL)).toHaveLength(2);
        expect('un bonus all\'Intimidazione, alla Sapienza (Guerra) e un\'Esibizione'.match(ARTICLE_SKILL)).toBeNull();
        expect(italianStrings({ a: { en: 'Performance', it: 'Esibizione' } })).toEqual(['Esibizione']);
    });

    it('Performance = «Esibizione» e Intimidation = «Intimidazione» in tutti i file delle creature', () => {
        const { performance, intimidation, files } = scan();
        expect(files).toBeGreaterThan(40);
        expect(performance).toEqual([]);
        expect(intimidation).toEqual([]);
    });

    it('Lore = «Sapienza» con l\'argomento tra parentesi, «Sapienza (Navigazione)» (elenco chiuso dei casi noti)', () => {
        const { lore } = scan();
        for (const [file, n] of Object.entries(lore)) expect(n, file).toBeLessThanOrEqual(LORE_KNOWN[file] ?? 0);
        // l'elenco chiuso scende: una voce corretta va tolta
        for (const [file, n] of Object.entries(LORE_KNOWN)) expect(lore[file] ?? 0, `${file}: aggiornare LORE_KNOWN`).toBe(n);
    });

    it('articolo giusto davanti a Esibizione / Intimidazione / Sapienza in tutti i testi italiani (JSON di src/data/i18n e it.ts)', () => {
        const files: string[] = [resolve(__dirname, 'it.ts')];
        const walk = (dir: string) => {
            for (const name of readdirSync(dir)) {
                const path = join(dir, name);
                if (statSync(path).isDirectory()) walk(path);
                else if (name.endsWith('.json')) files.push(path);
            }
        };
        walk(I18N);
        const hits: string[] = [];
        for (const file of files) {
            const text = readFileSync(file, 'utf8');
            for (const m of text.matchAll(ARTICLE_SKILL)) {
                const at = m.index ?? 0;
                hits.push(`${relative(I18N, file).replace(/\\/g, '/')}: …${text.slice(Math.max(0, at - 40), at + 40)}…`);
            }
        }
        expect(files.length).toBeGreaterThan(40);
        expect(hits).toEqual([]);
    });
});
