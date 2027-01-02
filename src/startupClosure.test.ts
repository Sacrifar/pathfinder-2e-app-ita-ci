/**
 * Avvio leggero (passo 2): la chiusura STATICA dell'avvio (`main.tsx` + `bootstrap.tsx`, niente `import()` dinamici) non deve contenere
 * Firebase (SDK e servizi che lo usano) ne' i dizionari UI `en.ts` / `it.ts` (~460 KB ciascuno): si caricano su richiesta
 * (`services/sessionLazy`, `contexts/AuthContext`, `i18n/dictionaries`). Il test legge i sorgenti, senza importarli.
 * Se si rompe: un import statico nuovo ha rimesso quei moduli nel chunk di avvio; passalo da un `import()`.
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(__dirname);
const ROOTS = ['main.tsx', 'bootstrap.tsx'].map((f) => resolve(SRC, f));
// `import ... from 'x'` e `export ... from 'x'` (non quelli di solo tipo); gli `import('x')` dinamici non corrispondono
const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"]([^'"]+)['"]/g;

function resolveModule(from: string, spec: string): string | null {
    const base = resolve(dirname(from), spec);
    for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
        if (/\.(ts|tsx)$/.test(cand) && existsSync(cand) && !/\.d\.ts$/.test(cand)) return cand;
    }
    return null;
}

function staticClosure(): { files: Set<string>; sdkImporters: string[] } {
    const files = new Set<string>();
    const sdkImporters: string[] = [];
    const visit = (file: string) => {
        if (files.has(file)) return;
        files.add(file);
        const text = readFileSync(file, 'utf8');
        for (const m of text.matchAll(IMPORT_RE)) {
            const spec = m[1];
            if (/^firebase(\/|$)/.test(spec)) { sdkImporters.push(relative(SRC, file).replace(/\\/g, '/')); continue; }
            if (!spec.startsWith('.')) continue;
            const dep = resolveModule(file, spec);
            if (dep && !/\.test\.tsx?$/.test(dep)) visit(dep);
        }
    };
    ROOTS.forEach(visit);
    return { files, sdkImporters };
}

describe('chunk di avvio: Firebase e dizionari UI fuori dagli import statici', () => {
    const { files, sdkImporters } = staticClosure();
    const rel = [...files].map((f) => relative(SRC, f).replace(/\\/g, '/'));

    it('nessun modulo statico importa l\'SDK di Firebase', () => {
        expect(sdkImporters).toEqual([]);
    });

    it.each([
        'services/firebase.ts',
        'services/firebaseSync.ts',
        'services/gmSession.ts',
        'services/gmItemLibraryCloud.ts',
        'services/gmMonstersCloud.ts',
        'services/gmEncounterLibrary.ts',
        'services/cloudSyncEngine.ts',
        'services/shareCloud.ts',
        'components/desktop/SessionQueue.tsx',
        // I nomi italiani di prima di incantesimi e talenti: li carica la ricerca (`useFormerNames`)
        'data/generated/formerItalianNames.generated.ts',
    ])('%s non e\' nella chiusura statica', (file) => {
        expect(rel).not.toContain(file);
    });

    it('i dizionari en.ts / it.ts non sono nella chiusura statica', () => {
        expect(rel).not.toContain('i18n/en.ts');
        expect(rel).not.toContain('i18n/it.ts');
    });
});
