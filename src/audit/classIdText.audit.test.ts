/**
 * Audit «controlli di classe su testo»: scansiona src/utils, src/components, src/hooks, src/pages, src/services e src/data (.ts/.tsx, test
 * esclusi) alla ricerca di confronti su `classId` fatti con un letterale (`classId === 'swashbuckler'`, `classId.toLowerCase().includes('psychic')`,
 * un id Foundry scritto a mano) invece di `getClassIdByName('Fighter')` / gli `isXxx` della classe. Motivo: `Character.classId` è l'id Foundry
 * («uJ5aCzlw34GGdWjp»), mai il nome: un controllo su testo non scatta mai (caso reale: i sei rilevatori di livello dello Spadaccino), un id
 * scritto a mano si rompe se i dati cambiano id (AGENTS.md: «never hard-code class Foundry IDs»). I nomi risolti dai dati (`getClassNameById`,
 * `selectedClass.name`) sono il modello del repo e non sono casi.
 *
 * Regole: un caso non in KNOWN fa fallire il test; una riga KNOWN che non serve più (corretto o sparito) fa fallire il test.
 * KNOWN = elenco dei casi voluti o ancora da correggere, con il motivo. Chiave: `file::ambito::letterale` (file relativo a src, es.
 * `utils/commanderTactics.ts`). Dettagli del riconoscimento e limiti: classIdTextLib.ts. Grezzo in audit-out/classIdText.json.
 * Modello: featSlugUnknown.audit.test.ts.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getClasses } from '../data/pf2e-loader';
import { scanClassIdText, type ClassIdFinding } from './classIdTextLib';
import { KNOWN_CLASS_ID_TEXT_GAPS, KNOWN_CLASS_ID_TEXT_FILE_DEBT } from './classIdText.known';

const SRC = path.resolve(__dirname, '..');
const ROOTS = ['utils', 'components', 'hooks', 'pages', 'services', 'data'];
/** Dati e codice legacy dentro src/data che non sono controlli di classe (dati Foundry, file generati, codice Foundry escluso da tsconfig). */
const SKIP_DIRS = new Set(['pf2e', 'generated', 'i18n', 'module', 'scripts', 'util', 'custom-items',
    // Helper di test (`withArchetypeFeats`, le fixture QA): personaggi di prova, non controlli di classe; come i `*.test.ts`, gia' esclusi
    '__fixtures__']);

function listSources(dir: string): string[] {
    const out: string[] = [];
    if (!fs.existsSync(dir)) return out;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) out.push(...listSources(full));
        } else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec|generated)\.tsx?$/.test(entry.name) && !/\.d\.ts$/.test(entry.name)) out.push(full);
    }
    return out;
}

describe('audit controlli di classe su testo (src)', () => {
    const classIds = new Set(getClasses().map(c => c.id));
    const classNames = new Set(getClasses().map(c => c.name));
    const isClassId = (literal: string) => classIds.has(literal);
    const isClassName = (literal: string) => classNames.has(literal);
    const findings: ClassIdFinding[] = [];
    for (const root of ROOTS) {
        for (const file of listSources(path.join(SRC, root))) {
            const rel = path.relative(SRC, file).split(path.sep).join('/');
            findings.push(...scanClassIdText(rel, fs.readFileSync(file, 'utf8'), isClassId, isClassName));
        }
    }
    findings.sort((a, b) => a.key.localeCompare(b.key));

    it('scrive il grezzo in audit-out/classIdText.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        const byKind = { text: 0, 'hardcoded-id': 0, 'unknown-name': 0 };
        for (const f of findings) byKind[f.kind]++;
        fs.writeFileSync(path.join(dir, 'classIdText.json'), JSON.stringify({ total: findings.length, byKind, findings }, null, 2));
        expect(Array.isArray(findings)).toBe(true);
    });

    // Un caso e' «noto» per chiave (KNOWN_CLASS_ID_TEXT_GAPS, motivo per caso) oppure perche' il suo file ha un debito dichiarato
    // (KNOWN_CLASS_ID_TEXT_FILE_DEBT: numero di casi del file + motivo). Un file con debito non puo' averne di piu' ne' di meno.
    const byFileUnkeyed = new Map<string, ClassIdFinding[]>();
    for (const f of findings) {
        if (f.key in KNOWN_CLASS_ID_TEXT_GAPS) continue;
        byFileUnkeyed.set(f.file, [...(byFileUnkeyed.get(f.file) ?? []), f]);
    }

    it('nessun caso nuovo fuori da KNOWN', () => {
        const fresh: ClassIdFinding[] = [];
        for (const [file, list] of byFileUnkeyed) {
            const debt = KNOWN_CLASS_ID_TEXT_FILE_DEBT[file];
            if (!debt) fresh.push(...list);
            else if (list.length > debt.count) fresh.push(...list.slice(debt.count));
        }
        expect(
            fresh.map(f => `${f.key} (${f.kind}, ${f.via}, righe ${f.lines.join(',')})`),
            'Controllo di classe su testo: usa getClassIdByName(\'<Classe>\') o l\'isXxx della classe (classId e\' l\'id Foundry, non il nome); oppure aggiungi il caso a KNOWN con il motivo',
        ).toEqual([]);
    });

    it('nessuna riga KNOWN superata', () => {
        const live = new Set(findings.map(f => f.key));
        expect(Object.keys(KNOWN_CLASS_ID_TEXT_GAPS).filter(k => !live.has(k)), 'Righe KNOWN per chiave senza piu\' un caso: toglile').toEqual([]);
        const stale = Object.entries(KNOWN_CLASS_ID_TEXT_FILE_DEBT)
            .filter(([file, d]) => (byFileUnkeyed.get(file)?.length ?? 0) !== d.count)
            .map(([file, d]) => `${file}: debito dichiarato ${d.count}, casi ora ${byFileUnkeyed.get(file)?.length ?? 0}`);
        expect(stale, 'Debiti per file non piu\' esatti (corretti o aumentati): aggiorna o togli la riga').toEqual([]);
    });

    it('ogni riga KNOWN ha un motivo', () => {
        expect(Object.entries(KNOWN_CLASS_ID_TEXT_GAPS).filter(([, why]) => !why.trim()).map(([k]) => k)).toEqual([]);
        expect(Object.entries(KNOWN_CLASS_ID_TEXT_FILE_DEBT).filter(([, d]) => !d.reason.trim()).map(([k]) => k)).toEqual([]);
    });
});
