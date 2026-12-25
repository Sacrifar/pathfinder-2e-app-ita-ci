/**
 * Audit «rilevatore per solo slug / solo _id»: scansiona src/utils e, dal lotto sf2-audit-componenti, anche src/data, src/components, src/pages,
 * src/hooks e src/services (.ts e .tsx, test esclusi; salta pf2e, generated, i18n, module, scripts, util, custom-items come gli altri tre audit featSlug*)
 * alla ricerca di confronti
 * `featId === '<slug>'` (e array / Set di slug con includes/has) che non trattano anche il Foundry `_id` del talento
 * (e viceversa). Motivo: il `featId` salvato può essere slug o `_id` (AGENTS.md «Feat / item identifiers»); due volte
 * (Versatile Font in classSpellExtras e clericDivineFont) un rilevatore solo-slug faceva perdere l'effetto.
 *
 * Regole: un caso non in KNOWN fa fallire il test; una riga KNOWN che non serve più (corretto o sparito) fa fallire il test.
 * KNOWN = elenco dei casi voluti o ancora da correggere, con il motivo. Chiave: `file::ambito::letterale`.
 * Dettagli del riconoscimento e limiti: featSlugOnlyLib.ts. Grezzo in audit-out/featSlugOnly.json. Tracker: docs/EFFECTS-AUDIT.md.
 */
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeats } from '../data/pf2e-loader';
import { collectStringConstants, scanFeatIdSource, stripComments, type FeatLiteralResolver, type FeatIdFinding } from './featSlugOnlyLib';
import { KNOWN_FEAT_ID_GAPS, KNOWN_FEAT_ID_FILE_DEBT } from './featSlugOnly.known';
import { SKIP_DIRS, UI_ROOTS } from './featSlugSources';

const SRC = path.resolve(__dirname, '..');
/** `utils` come prima (chiavi relative a src/utils, per non cambiare i KNOWN esistenti); le altre cartelle con il prefisso (`components/desktop/X.tsx`). */
const ROOTS: Array<{ dir: string; prefix: string }> = [
    { dir: path.join(SRC, 'utils'), prefix: '' },
    ...[...UI_ROOTS, 'data'].map(r => ({ dir: path.join(SRC, r), prefix: `${r}/` })),
];

function listSources(dir: string): string[] {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) { if (!SKIP_DIRS.has(entry.name)) out.push(...listSources(full)); }
        else if (/\.tsx?$/.test(entry.name) && !/\.(test|spec)\.tsx?$/.test(entry.name)) out.push(full);
    }
    return out;
}

/** Resolver sui dati reali: letterale = slug o `_id` di un talento che ha entrambe le forme (diverse). */
function realResolver(): FeatLiteralResolver {
    const bySlug = new Map<string, string>();
    const byRaw = new Map<string, string>();
    for (const f of getFeats()) {
        if (!f.rawId || f.rawId === f.id) continue;
        if (!bySlug.has(f.id)) bySlug.set(f.id, f.rawId);
        if (!byRaw.has(f.rawId)) byRaw.set(f.rawId, f.id);
    }
    return literal => {
        const raw = bySlug.get(literal);
        if (raw) return { kind: 'slug', counterpart: raw };
        const slug = byRaw.get(literal);
        if (slug) return { kind: 'rawId', counterpart: slug };
        return undefined;
    };
}

describe('audit slug-only / _id-only nei rilevatori di talenti (src/utils, src/data, src/components, src/pages, src/hooks, src/services)', () => {
    const resolve = realResolver();
    const findings: FeatIdFinding[] = [];
    const t0 = performance.now();
    // ogni file si legge e si ripulisce UNA volta (testo senza commenti), poi serve alle costanti e alla scansione
    const files = ROOTS.flatMap(root => listSources(root.dir).map(file => ({
        root: root.prefix,
        rel: root.prefix + path.relative(root.dir, file).split(path.sep).join('/'),
        text: stripComments(fs.readFileSync(file, 'utf8')),
    })));
    // Costanti `NOME = 'id'` (esportate e importate altrove: VERSATILE_FONT_ID…), per cartella e non globali con «vince l'ultima»:
    // il nome visibile da un file e' il suo, poi quello della sua cartella, poi quello di `utils` (da cui gli altri importano); un nome
    // definito con VALORI DIVERSI in file diversi della stessa cartella e' ambiguo e non si usa (solo il file che lo definisce lo vede).
    const own = new Map(files.map(f => [f.rel, collectStringConstants(f.text, new Map(), true)]));
    const shared = (root: string): Map<string, string> => {
        const byName = new Map<string, string | null>();
        for (const f of files) {
            if (f.root !== root) continue;
            for (const [name, value] of own.get(f.rel)!) byName.set(name, byName.has(name) && byName.get(name) !== value ? null : value);
        }
        return new Map([...byName].filter((e): e is [string, string] => e[1] !== null));
    };
    const utilsShared = shared('');
    const rootShared = new Map(ROOTS.map(r => [r.prefix, r.prefix === '' ? utilsShared : shared(r.prefix)]));
    // lookup a strati senza copie (scanFeatIdSource usa solo `.get`): file → cartella → utils
    const layered = (mine: ReadonlyMap<string, string>, root: ReadonlyMap<string, string>): ReadonlyMap<string, string> =>
        ({ get: (name: string) => mine.get(name) ?? root.get(name) ?? utilsShared.get(name) }) as unknown as ReadonlyMap<string, string>;
    for (const f of files) findings.push(...scanFeatIdSource(f.rel, f.text, resolve, layered(own.get(f.rel)!, rootShared.get(f.root)!), true));
    const scanMs = Math.round(performance.now() - t0);
    findings.sort((a, b) => a.key.localeCompare(b.key));

    it('scrive il grezzo in audit-out/featSlugOnly.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'featSlugOnly.json'), JSON.stringify({ total: findings.length, scanMs, files: files.length, findings }, null, 2));
        expect(Array.isArray(findings)).toBe(true);
    });

    // Un caso e' «noto» per chiave (KNOWN_FEAT_ID_GAPS, motivo per caso) oppure perche' il suo file ha un debito dichiarato
    // (KNOWN_FEAT_ID_FILE_DEBT: numero di casi del file + motivo). Un file con debito non puo' averne di piu' (caso nuovo) ne' di meno.
    const byFileUnkeyed = new Map<string, FeatIdFinding[]>();
    for (const f of findings) {
        if (f.key in KNOWN_FEAT_ID_GAPS) continue;
        byFileUnkeyed.set(f.file, [...(byFileUnkeyed.get(f.file) ?? []), f]);
    }

    it('nessun caso nuovo fuori da KNOWN', () => {
        const fresh: FeatIdFinding[] = [];
        for (const [file, list] of byFileUnkeyed) {
            const debt = KNOWN_FEAT_ID_FILE_DEBT[file];
            if (!debt) fresh.push(...list);
            else if (list.length > debt.count) fresh.push(...list.slice(debt.count));
        }
        expect(
            fresh.map(f => `${f.key} (${f.kind}, manca ${f.counterpart}, righe ${f.lines.join(',')})`),
            'Il rilevatore riconosce il talento per un solo identificativo: tratta anche l\'altro (o usa featIdMatches/characterHasFeatId/getFeatById), oppure aggiungi il caso a KNOWN con il motivo',
        ).toEqual([]);
    });

    it('nessuna riga KNOWN superata', () => {
        const live = new Set(findings.map(f => f.key));
        expect(Object.keys(KNOWN_FEAT_ID_GAPS).filter(k => !live.has(k)), 'Righe KNOWN per chiave senza piu\' un caso: toglile').toEqual([]);
        const stale = Object.entries(KNOWN_FEAT_ID_FILE_DEBT)
            .filter(([file, d]) => (byFileUnkeyed.get(file)?.length ?? 0) !== d.count)
            .map(([file, d]) => `${file}: debito dichiarato ${d.count}, casi ora ${byFileUnkeyed.get(file)?.length ?? 0}`);
        expect(stale, 'Debiti per file non piu\' esatti (corretti o aumentati): aggiorna o togli la riga').toEqual([]);
    });

    it('ogni riga KNOWN ha un motivo', () => {
        expect(Object.entries(KNOWN_FEAT_ID_GAPS).filter(([, why]) => !why.trim()).map(([k]) => k)).toEqual([]);
        expect(Object.entries(KNOWN_FEAT_ID_FILE_DEBT).filter(([, d]) => !d.reason.trim()).map(([k]) => k)).toEqual([]);
    });
});
