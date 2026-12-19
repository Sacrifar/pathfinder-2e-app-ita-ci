import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Controllo automatico: `animistApparitions.boundApparitions` (e `primaryApparition`) si legge solo in utils/animistApparitions.ts.
 * Il campo è per posizione (posti oltre il tetto del livello parcheggiati, '' = posto vuoto): chi lo legge grezzo conta
 * apparizioni non attive o posti vuoti. Fuori dal modulo si usano getActiveApparitions / getActivePrimaryApparition /
 * getActiveSpiritFamiliar.
 *
 * Cosa cerca (sorgenti `.ts`/`.tsx`, test e righe di commento esclusi): `.boundApparitions`, `['boundApparitions']` e la
 * destrutturazione dal campo `animistApparitions`. Le chiavi di un oggetto scritto (`boundApparitions: []`) non contano.
 */

const SRC_DIR = path.resolve(__dirname, '..');
const MODULE = 'utils/animistApparitions.ts';
const SKIP_DIRS = new Set(['node_modules', 'pf2e', 'generated', 'module', 'scripts', 'util']);

// boundApparitions e primaryApparition: la principale salvata può essere parcheggiata sopra il livello (getActivePrimaryApparition;
// la finestra dell'Animista, che modifica la scelta, legge il valore salvato con getSavedPrimaryApparition)
const READ_PATTERNS: RegExp[] = [
    /\.\s*(?:boundApparitions|primaryApparition)\b/,
    /\[\s*['"`](?:boundApparitions|primaryApparition)['"`]\s*\]/,
    /\{[^{}]*\b(?:boundApparitions|primaryApparition)\b[^{}]*\}\s*=[^;\n]*\banimistApparitions\b/,
];

function listSources(dir: string, base = ''): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const relative = base ? `${base}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            // `module`, `scripts` e `util` esclusi solo sotto data/ (codice Foundry ereditato)
            const skip = SKIP_DIRS.has(entry.name) && (base === 'data' || entry.name === 'node_modules');
            return skip ? [] : listSources(path.join(dir, entry.name), relative);
        }
        return /\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name) && !entry.name.endsWith('.d.ts') ? [relative] : [];
    });
}

/**
 * getSavedPrimaryApparition restituisce la principale salvata anche parcheggiata: è la lettura grezza sotto altro nome, quindi la
 * possono nominare (import o chiamata) solo il modulo e la finestra dell'Animista, che modifica la scelta.
 */
const SAVED_PRIMARY = /\bgetSavedPrimaryApparition\b/;
const SAVED_PRIMARY_ALLOWED = new Set([MODULE, 'components/desktop/AnimistModal.tsx']);

/** Righe del sorgente senza commenti (blocco e riga intera o in coda), con la stessa numerazione. */
function codeLines(source: string): string[] {
    return source
        .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
        .split('\n')
        .map((line) => line.replace(/(^|\s)\/\/.*$/, '$1'));
}

/** Righe (1-based) che leggono il campo grezzo; i commenti non contano. */
function findRawReads(source: string): number[] {
    return codeLines(source).flatMap((line, index) => (READ_PATTERNS.some((pattern) => pattern.test(line)) ? [index + 1] : []));
}

/** `file:riga` di ogni lettura vietata: il campo grezzo fuori dal modulo, getSavedPrimaryApparition fuori dall'elenco ammesso. */
function scanSources(sources: Array<{ file: string; source: string }>): string[] {
    return sources.flatMap(({ file, source }) => {
        const raw = file === MODULE ? [] : findRawReads(source);
        const saved = SAVED_PRIMARY_ALLOWED.has(file) ? [] : codeLines(source).flatMap((line, index) => (SAVED_PRIMARY.test(line) ? [index + 1] : []));
        return [...new Set([...raw, ...saved])].sort((a, b) => a - b).map((line) => `${file}:${line}`);
    });
}

describe('letture di boundApparitions solo nel modulo dell\'Animista', () => {
    it('il rilevatore trova le letture e ignora scritture e commenti', () => {
        expect(findRawReads('const a = character.animistApparitions?.boundApparitions;')).toEqual([1]);
        expect(findRawReads("const a = state['boundApparitions'];")).toEqual([1]);
        expect(findRawReads('const { boundApparitions } = character.animistApparitions!;')).toEqual([1]);
        expect(findRawReads('const x = { animistApparitions: { boundApparitions: [] } };')).toEqual([]);
        expect(findRawReads('const boundApparitions = getActiveApparitions(character);')).toEqual([]);
        expect(findRawReads('// animistApparitions.boundApparitions\n/* x.boundApparitions */')).toEqual([]);
        expect(findRawReads('const p = character.animistApparitions?.primaryApparition;')).toEqual([1]);
        expect(findRawReads("const p = state['primaryApparition'];")).toEqual([1]);
        expect(findRawReads('const { primaryApparition } = character.animistApparitions ?? {};')).toEqual([1]);
        expect(findRawReads("const x = { animistApparitions: { boundApparitions: [], primaryApparition: 'a' } };")).toEqual([]);
    });

    it('getSavedPrimaryApparition solo dal modulo e dalla finestra dell\'Animista: da un altro file la guardia e\' rossa', () => {
        const call = "import { getSavedPrimaryApparition } from './animistApparitions';\nconst p = getSavedPrimaryApparition(character);";
        expect(scanSources([{ file: 'utils/focusCalculator.ts', source: call }])).toEqual(['utils/focusCalculator.ts:1', 'utils/focusCalculator.ts:2']);
        expect(scanSources([{ file: 'components/desktop/AnimistModal.tsx', source: call }])).toEqual([]);
        expect(scanSources([{ file: MODULE, source: call }])).toEqual([]);
        // nominata solo in un commento: non conta
        expect(scanSources([{ file: 'utils/x.ts', source: '// getSavedPrimaryApparition: solo la finestra' }])).toEqual([]);
        // la finestra ammessa non e' ammessa per il campo grezzo
        expect(scanSources([{ file: 'components/desktop/AnimistModal.tsx', source: 'const p = character.animistApparitions?.primaryApparition;' }]))
            .toEqual(['components/desktop/AnimistModal.tsx:1']);
    });

    it('nessun file di produzione legge il campo grezzo fuori dal modulo', () => {
        const files = listSources(SRC_DIR);
        expect(files).toContain(MODULE);
        for (const allowed of SAVED_PRIMARY_ALLOWED) expect(files).toContain(allowed);
        const hits = scanSources(files.map((file) => ({ file, source: readFileSync(path.join(SRC_DIR, file), 'utf8') })));
        expect(hits, 'Usa getActiveApparitions / getActivePrimaryApparition / getActiveSpiritFamiliar (utils/animistApparitions.ts); getSavedPrimaryApparition solo nella finestra dell\'Animista.').toEqual([]);
    });
});
