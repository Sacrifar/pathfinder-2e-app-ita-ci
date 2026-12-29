/**
 * Guardia (QA n241, FL4): la condizione Drained in italiano è «Risucchiato», come nei manuali italiani (decisione utente
 * 2026-12-22; glossario, «Condizioni (nomi)»), con l'accordo («Risucchiata 2» per la creatura). Le vecchie rese «Drenato N» e
 * «Prosciugato N» non devono tornare in nessun testo dell'app: traduzioni JSON, dizionario della UI, testi scritti a mano
 * (eidolon). Restano liberi i verbi generici in minuscolo senza grado («il sangue drenato», «prosciugato di vitalità») e la carta
 * dei critici «Mente Prosciugata», che non sono il nome della condizione.
 */
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const SRC = resolve(__dirname, '..');
/** Dati Foundry grezzi e generati: non sono testi nostri. */
const SKIP_DIR = /[\\/](pf2e|generated)$/;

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
        const text = readFileSync(file, 'utf8');
        for (const m of text.matchAll(re)) found.push(`${rel}: …${text.slice(Math.max(0, m.index - 40), m.index + m[0].length + 30)}…`);
    }
    return found;
}

/** Nome della condizione con una resa vecchia: maiuscolo («Drenato», «Prosciugato»), oppure seguito dal grado («drenato 1»). */
const OLD_NAME = /(?<!Mente )\b(?:Drenat|Prosciugat)[oaie]\b|\b(?:drenat|prosciugat)[oaie]\s+\d/gu;
/**
 * Il sostantivo «prosciugamento» per il valore della condizione («increases the victim's drain value», «reduces the drain by 1»):
 * si scrive «la condizione Risucchiato», se no chi legge non capisce che è la stessa cosa (revisione del lotto 1).
 */
const OLD_NOUN = /\bprosciugament[oi]\b/giu;
/** Etichetta di un link alla condizione Drained che non dice «Risucchiato/a/i/e». */
const BAD_LABEL = /@UUID\[Compendium\.pf2e\.conditionitems\.Item\.Drained\]\{(?!Risucchiat[oaie]\b)[^}]*\}/giu;

describe('drained in italiano = «Risucchiato»', () => {
    it('la guardia vede le rese vecchie (autocontrollo)', () => {
        for (const old of ['anche Drenato 1 e', 'anche drenato 2 e', 'è Prosciugata e', 'anche prosciugato 2 e']) {
            expect(old.match(OLD_NAME), old).toHaveLength(1);
        }
        for (const fine of ['con il sangue drenato.', 'prosciugato di vitalità', '"Mente Prosciugata"', 'anche Risucchiato 1 e']) {
            expect(fine.match(OLD_NAME), fine).toBeNull();
        }
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Drenato 2}'.match(BAD_LABEL)).toHaveLength(1);
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Prosciugato 2}'.match(BAD_LABEL)).toHaveLength(1);
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Risucchiata 2}'.match(BAD_LABEL)).toBeNull();
        const files = sourceFiles(SRC);
        expect(files.some(f => /spells\.it\.json$/.test(f))).toBe(true);
        expect(files.some(f => /eidolonTemplates\.ts$/.test(f))).toBe(true);
    });

    it('nessun «Drenato» / «Prosciugato» come nome della condizione nei testi dell\'app (eidolon compreso)', () => {
        // Un solo nome storico per la ricerca. Nell'archivio si legge «Troll Risucchiato Incatenato».
        expect(hits(OLD_NAME)).toEqual([
            expect.stringMatching(/^data\/formerCatalogNames\.ts: .*"Chained Drained Troll": "Troll Prosciugato Incatenato"/),
        ]);
    });

    it('nessun «prosciugamento» per il valore della condizione', () => {
        expect('riduce il prosciugamento di 1'.match(OLD_NOUN)).toHaveLength(1);
        expect(hits(OLD_NOUN)).toEqual([]);
    });

    it('i link alla condizione Drained con etichetta dicono «Risucchiato» (accordo compreso)', () => {
        expect(hits(BAD_LABEL)).toEqual([]);
    });
});
