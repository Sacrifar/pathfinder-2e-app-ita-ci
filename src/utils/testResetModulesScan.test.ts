import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Controllo automatico (SF2-L9, schema B552 / B558): un file di test che ha `vi.mock(` di un modulo UI (hooks, contexts, components,
 * services, pages, layouts) NON deve chiamare `vi.resetModules()`.
 *
 * Perche': con `isolate: false` (vitest.config.ts) la cache dei moduli e' condivisa tra i file di un worker. `src/testSetup.ts` invalida
 * da solo, prima di ogni file che usa `vi.mock`/`vi.doMock`/`vi.hoisted`, le radici UI (e chi le importa) cosi' il mock si applica al
 * soggetto con un semplice import statico dopo i `vi.mock` (che vitest solleva in cima). `vi.resetModules()` svuota invece ANCHE il
 * dataset di gioco (`src/data/**`), che si ricarica (3-5 s, ~900 MB per file): sotto carico il timeout RPC di `fetch` fa saltare il
 * test (B558). Vedi docs/report/m5-2-reset.md e docs/report/sf2-l9-mock.md.
 *
 * Come si corregge un file dell'elenco: togli `vi.resetModules()` (e `beforeAll`/`afterAll`/`await import(...)` che servivano solo a
 * quello), importa il soggetto in modo statico dopo i `vi.mock`, prova il file con le sue vittime (shuffle semi 1/42/1234, singleFork),
 * poi TOGLI la riga da KNOWN_RESET_FILES: il test sotto fallisce se lasci una voce che non serve piu', quindi l'elenco puo' solo restringersi.
 * Un file NUOVO con mock di moduli UI + reset non si aggiunge all'elenco: si scrive senza reset.
 */

interface KnownResetFile {
    /** Percorso relativo a `src`, con `/`. */
    file: string;
    /** Perche' il reset c'e' ancora (breve). */
    reason: string;
}

const KNOWN_RESET_FILES: KnownResetFile[] = [
    // --- Componenti, hook e layout: convertiti in import statico (metodo SF2-L9). Lotto 2: GMAddCreaturePopover, GMEffectApplyPopover,
    // PersistentDamageReminder, SessionPanel.turnEnd, CombatantConditions.outranked. Lotto 3: FreeDiceRoller, SessionRemovedNotice,
    // CombatantStatsEditorStates, FeatBrowserEscapeAndLimits, FeatBrowserSourceAndAll. Lotto 4: SessionPanelRecharge, StrikeEffectApply,
    // useAllyEffectsReconcile.hook, ResponsiveLayout, authLoadingState, sessionCharacter. Lotto 5 (servizi): allyOffersStore,
    // gmEncounterLibrary, gmSession, gmSessionEffectGifts, gmSessionLeave, gmSessionNotesCloud, gmSessionOffers, gmSessionStorageQuota.
    // --- Unico residuo
    {
        file: 'services/firebaseSync.twoDevices.test.ts',
        reason: 'simula DUE dispositivi con due copie indipendenti di firebaseSync e characterStorage (makeDevice: vi.resetModules() + import, una volta per dispositivo): lo stato di modulo separato e\' cio\' che il test verifica, quindi non si converte in import statico senza riscriverne la logica. Resta qui di proposito (decisione Coord-A 2026-11-18): niente spostamento in test:isolated.',
    },
];

/** Radici di `src` considerate «UI»: il setup (src/testSetup.ts) le rivaluta prima di ogni file con mock. */
const UI_ROOTS = /^(?:hooks|contexts|components|services|pages|layouts)\//;

/** `vi.mock('spec'` / `vi.doMock('spec'`, anche con l'argomento a capo. */
const MOCK_CALL = /\bvi\.(?:mock|doMock)\(\s*(['"`])([^'"`\n]+)\1/g;
const RESET_CALL = /\bvi\.resetModules\s*\(/;

/** Toglie commenti di blocco e di riga lasciando invariato il numero delle righe. */
function stripComments(source: string): string {
    const noBlock = source.replace(/\r/g, '').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')); // \r tolti: i file CRLF farebbero fallire `.*$`
    return noBlock.split('\n').map((line) => line.replace(/(^|\s)\/\/.*$/, '$1')).join('\n');
}

/** Specificatori dei `vi.mock`/`vi.doMock` che puntano a una radice UI di `src` (relativi risolti rispetto al file; `@/` = `src/`). */
function findUiMocks(source: string, file: string): string[] {
    const out: string[] = [];
    for (const match of stripComments(source).matchAll(MOCK_CALL)) {
        const spec = match[2];
        if (/\.(?:css|scss|svg|png|jpg|json)$/.test(spec)) continue; // asset, non moduli: nessun effetto sulla cache dei moduli UI
        let resolved: string | null = null;
        if (spec.startsWith('.')) resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), spec));
        else if (spec.startsWith('@/')) resolved = spec.slice(2);
        if (resolved && UI_ROOTS.test(resolved)) out.push(spec);
    }
    return out;
}

function hasResetModules(source: string): boolean {
    return RESET_CALL.test(stripComments(source));
}

/** Vero se il file ha `vi.resetModules()` E il mock di almeno un modulo UI. */
function isResetViolation(source: string, file: string): boolean {
    return hasResetModules(source) && findUiMocks(source, file).length > 0;
}

const SKIP_DIRS = new Set(['node_modules', 'pf2e', 'custom-items']);
const SELF = 'utils/testResetModulesScan.test.ts';
const SRC_DIR = path.resolve(__dirname, '..');

function listTestFiles(dir: string, rel = ''): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            if (SKIP_DIRS.has(entry.name)) continue;
            out.push(...listTestFiles(path.join(dir, entry.name), relPath));
        } else if (/\.test\.(ts|tsx)$/.test(entry.name) && relPath !== SELF) {
            out.push(relPath);
        }
    }
    return out;
}

describe('isResetViolation (il rilevatore)', () => {
    // Le righe dei file finti sono costruite per pezzi: questo file e' escluso dalla scansione, ma cosi' resta leggibile anche a un grep.
    const reset = 'vi.' + 'resetModules()';
    const mock = (spec: string) => `vi.` + `mock('${spec}', () => ({}));`;

    it('segnala un file col mock di un hook/componente/servizio e il reset', () => {
        expect(isResetViolation(`${mock('../../hooks/useLanguage')}\nbeforeAll(() => { ${reset}; });`, 'components/desktop/X.test.tsx')).toBe(true);
        expect(isResetViolation(`${mock('./firebase')}\n${reset};`, 'services/gmSession.test.ts')).toBe(true);
        expect(isResetViolation(`${mock('@/contexts/AuthContext')}\n${reset};`, 'layouts/X.test.tsx')).toBe(true);
        expect(isResetViolation(`vi.` + `mock(\n  '../../components/common/Foo',\n  () => ({}),\n);\n${reset};`, 'components/desktop/X.test.tsx')).toBe(true);
        expect(isResetViolation(`vi.` + `doMock('../hooks/useDiceRoller', () => ({}));\n${reset};`, 'components/X.test.tsx')).toBe(true);
    });

    it('non segnala senza reset, senza mock UI, o con il reset solo nei commenti', () => {
        expect(isResetViolation(mock('../../hooks/useLanguage'), 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('../../utils/uuid')}\n${reset};`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('firebase/firestore')}\n${reset};`, 'services/X.test.ts')).toBe(false);
        expect(isResetViolation(`${mock('./gm-session.css')}\n${reset};`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('../../hooks/useLanguage')}\n// ${reset}`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('../../hooks/useLanguage')}\n/* ${reset} */`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`// ${mock('../../hooks/useLanguage')}\n${reset};`, 'components/desktop/X.test.tsx')).toBe(false);
    });

    it('funziona anche con i file a fine riga CRLF (il reset commentato non conta)', () => {
        expect(isResetViolation(`${mock('../../hooks/useLanguage')}\r\n// ${reset}\r\n`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('../../hooks/useLanguage')}\r\n${reset};\r\n`, 'components/desktop/X.test.tsx')).toBe(true);
    });

    it('un mock relativo che esce dalle radici UI (utils, data) non conta', () => {
        expect(isResetViolation(`${mock('../../utils/characterStorage')}\n${reset};`, 'components/desktop/X.test.tsx')).toBe(false);
        expect(isResetViolation(`${mock('../data/effectLibrary')}\n${reset};`, 'services/X.test.ts')).toBe(false);
    });
});

/** I moduli di `src` (senza prove e dati grezzi) con gli import che restano a runtime. */
function readImports(): Map<string, string[]> {
    const files = new Map<string, string>();
    const walk = (dir: string, rel: string) => {
        for (const entry of readdirSync(dir, { withFileTypes: true })) {
            const relPath = rel ? `${rel}/${entry.name}` : entry.name;
            if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name) && !/^data\/(?:module|scripts|util|generated)$/.test(relPath)) walk(path.join(dir, entry.name), relPath); }
            else if (/\.tsx?$/.test(entry.name) && !/\.(?:test|d)\.tsx?$/.test(entry.name)) files.set(relPath, readFileSync(path.join(dir, entry.name), 'utf8'));
        }
    };
    walk(SRC_DIR, '');
    const graph = new Map<string, string[]>();
    for (const [file, source] of files) {
        const out: string[] = [];
        for (const m of source.matchAll(/^\s*(?:import|export)\s+(?!type\b)([^'";]*?\bfrom\s*)?['"](\.[^'"]+)['"]/gm)) {
            const names = m[1]?.match(/^\{([\s\S]*)\}\s*from/)?.[1].split(',').map(n => n.trim()).filter(Boolean);
            if (names?.length && names.every(n => n.startsWith('type '))) continue;
            const base = path.posix.join(path.posix.dirname(file), m[2]);
            const target = [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`].find(p => files.has(p));
            if (target) out.push(target);
        }
        graph.set(file, out);
    }
    return graph;
}

describe('src/data nel reset dei moduli UI', () => {
    it('ci finisce per una strada sola, quella scritta in testSetup.ts', () => {
        const graph = readImports();
        const passaggi = new Set<string>();
        const visti = new Set<string>();
        const coda = [...graph.keys()].filter(f => f.startsWith('data/'));
        expect(coda.length).toBeGreaterThan(100);
        for (let file = coda.pop(); file; file = coda.pop()) {
            if (visti.has(file)) continue;
            visti.add(file);
            for (const target of graph.get(file) ?? []) {
                if (UI_ROOTS.test(target)) passaggi.add(`${file} -> ${target}`);
                else coda.push(target);
            }
        }
        expect([...passaggi], 'Ogni passaggio fa rivalutare altri moduli di src/data prima di ogni file con mock (secondi per file).')
            .toEqual(['utils/customPack.ts -> services/firestoreArrays.ts']);
    });
});

describe('vi.resetModules() nei file con mock di moduli UI', () => {
    const violators = listTestFiles(SRC_DIR).filter((file) => isResetViolation(readFileSync(path.join(SRC_DIR, file), 'utf8'), file));

    it('nessun file fuori dall\'elenco dei residui noti usa il reset con mock di hooks/contexts/components/services', () => {
        const known = new Set(KNOWN_RESET_FILES.map((k) => k.file));
        const newOnes = violators.filter((file) => !known.has(file));
        expect(newOnes, [
            'vi.resetModules() svuota anche il dataset di gioco (B558) e con isolate:false il setup rivaluta gia\' i moduli UI mockati:',
            'togli il reset e importa il soggetto in modo statico dopo i vi.mock (vedi il commento di testa di questo file).',
            ...newOnes,
        ].join('\n')).toEqual([]);
    });

    it('l\'elenco dei residui puo\' solo restringersi: nessuna voce per un file corretto, rinominato o cancellato', () => {
        const found = new Set(violators);
        const obsolete = KNOWN_RESET_FILES.filter((k) => !found.has(k.file)).map((k) => k.file);
        expect(obsolete, 'Voci di KNOWN_RESET_FILES che non servono piu\' (il file non ha piu\' reset+mock UI o non esiste): toglile.').toEqual([]);
    });

    it('ogni voce dell\'elenco ha un motivo scritto e nessun duplicato', () => {
        for (const k of KNOWN_RESET_FILES) expect(k.reason.length, k.file).toBeGreaterThan(20);
        const files = KNOWN_RESET_FILES.map((k) => k.file);
        expect(new Set(files).size).toBe(files.length);
    });
});
