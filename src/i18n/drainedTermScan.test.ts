/**
 * Guardia (QA n241, FL4): la condizione Drained in italiano è «Prosciugato» (glossario, «Condizioni (nomi)»), con l'accordo
 * («Prosciugata 2» per la creatura). La vecchia resa «Drenato N» non deve tornare in nessun testo dell'app: traduzioni JSON,
 * dizionario della UI, testi scritti a mano (eidolon). Resta libero il verbo generico in minuscolo senza grado
 * («il sangue drenato»), che non è il nome della condizione.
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
        for (const m of readFileSync(file, 'utf8').matchAll(re)) found.push(`${rel}: …${m[0]}…`);
    }
    return found;
}

/** Nome della condizione con la vecchia resa: maiuscolo («Drenato»), oppure seguito dal grado («drenato 1»). */
const OLD_NAME = /.{0,40}(?:\bDrenat[oaie]\b|\bdrenat[oaie]\s+\d).{0,30}/gu;
/** Etichetta di un link alla condizione Drained che non dice «Prosciugato/a/i/e». */
const BAD_LABEL = /@UUID\[Compendium\.pf2e\.conditionitems\.Item\.Drained\]\{(?!Prosciugat[oaie]\b)[^}]*\}/giu;

describe('drained in italiano = «Prosciugato»', () => {
    it('la guardia vede la vecchia resa (autocontrollo)', () => {
        expect('anche Drenato 1 e'.match(OLD_NAME)).toHaveLength(1);
        expect('anche drenato 2 e'.match(OLD_NAME)).toHaveLength(1);
        expect('con il sangue drenato.'.match(OLD_NAME)).toBeNull();
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Drenato 2}'.match(BAD_LABEL)).toHaveLength(1);
        expect('@UUID[Compendium.pf2e.conditionitems.Item.Drained]{Prosciugata 2}'.match(BAD_LABEL)).toBeNull();
        const files = sourceFiles(SRC);
        expect(files.some(f => /spells\.it\.json$/.test(f))).toBe(true);
        expect(files.some(f => /eidolonTemplates\.ts$/.test(f))).toBe(true);
    });

    it('nessun «Drenato» come nome della condizione nei testi dell\'app (eidolon compreso)', () => {
        expect(hits(OLD_NAME)).toEqual([]);
    });

    it('i link alla condizione Drained con etichetta dicono «Prosciugato» (accordo compreso)', () => {
        expect(hits(BAD_LABEL)).toEqual([]);
    });
});
