/**
 * Guardia (QA n240, FL13): il flat check in italiano è la «prova semplice», come nei testi delle creature; la vecchia resa
 * «tiro puro / tiri puri» (e la «prova secca» delle bacchette e delle rune, la «prova piatta» della Maledizione della Rima) non deve tornare in nessun testo dell'app (traduzioni JSON, dizionario della UI, descrizioni scritte a mano).
 * Restano fuori solo i file di test e il parser delle annotazioni, che riconosce ancora «un tiro puro @Check[flat]» per riscriverlo.
 * Controlla anche che la migrazione abbia voltato al femminile gli articoli: niente «un/il/del … prova semplice».
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { normalizeFlatCheckHead } from '../utils/pf2eAnnotationParser';

const SRC = resolve(__dirname, '..');
/** Dati Foundry grezzi e generati: non sono testi nostri. */
const SKIP_DIR = /[\\/](pf2e|generated)$/;
const ALLOWED = new Set(['utils/pf2eAnnotationParser.ts']);

function sourceFiles(dir: string, out: string[] = []): string[] {
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
            if (!SKIP_DIR.test(path)) sourceFiles(path, out);
        } else if (/\.(ts|tsx|json)$/.test(name) && !/\.test\.tsx?$/.test(name)) {
            out.push(path);
        }
    }
    return out;
}

function hits(re: RegExp): string[] {
    const found: string[] = [];
    for (const file of sourceFiles(SRC)) {
        const rel = relative(SRC, file).replace(/\\/g, '/');
        if (ALLOWED.has(rel)) continue;
        for (const m of readFileSync(file, 'utf8').matchAll(re)) found.push(`${rel}: …${m[0]}…`);
    }
    return found;
}

describe('flat check in italiano = «prova semplice»', () => {
    it('nessun «tiro puro» / «tiri puri» nei testi dell\'app (creature comprese)', () => {
        const files = sourceFiles(SRC);
        // autocontrollo: la scansione legge davvero le traduzioni (non una cartella vuota)
        expect(files.some(f => /feats\.it\.json$/.test(f))).toBe(true);
        expect(files.length).toBeGreaterThan(500);
        expect(hits(/.{0,40}\btir[oi]\s+pur[oi]\b.{0,40}/giu)).toEqual([]);
    });

    it('nessuna «prova secca» / «prove secche» (decisione utente 2026-12-05: anche quella resa diventa «prova semplice»)', () => {
        expect(hits(/.{0,40}\b(?:prova\s+secca|prove\s+secche|tir[oi]\s+secc[oi])\b.{0,40}/giu)).toEqual([]);
    });

    it('nessuna «prova piatta» / «tiro piatto» (QA n241, FL1: Maledizione della Rima)', () => {
        expect(hits(/.{0,40}\b(?:prova\s+piatta|prove\s+piatte|tir[oi]\s+piatt[oi])\b.{0,40}/giu)).toEqual([]);
    });

    it('articoli e aggettivi al femminile davanti e dopo «prova semplice» (niente «un/il/del prova semplice»)', () => {
        // anche con una parola in mezzo («della suo prossima prova semplice», «del tuo nuova …»)
        const masc = /(?<!\p{L})(?:un|il|del|al|nel|dal|sul|quel|questo|tuo|suo|nuovo|solo|singolo|prossimo|futuro|successivo)\s+(?:(?!(?:una|la|della|alla|nella|dalla|sulla|questa|quella|tua|sua)\s)\p{L}+\s+)?prova semplice\b.{0,30}|(?<!\p{L})(?:i|dei|ai|sui|nei|tuoi|suoi)\s+(?:(?!(?:le|delle|alle|nelle|dalle|sulle|queste|quelle|tue|sue)\s)\p{L}+\s+)?prove semplici\b.{0,30}|\bprova semplice\s+(?:immediato|aggiuntivo|anticipato|separato|segreto|riuscito|richiesto|dovuto|fallito)\b|\bprove semplici\s+(?:riusciti|falliti)\b/giu;
        expect(hits(masc)).toEqual([]);
    });

    it('il parser riscrive ancora le vecchie forme al femminile', () => {
        expect(normalizeFlatCheckHead('tenta un tiro puro @Check[flat|dc:5]')).toBe('tenta una prova semplice @Check[flat|dc:5]');
        expect(normalizeFlatCheckHead('Il @Check[flat|dc:5]')).toBe('La prova semplice @Check[flat|dc:5]');
    });
});
