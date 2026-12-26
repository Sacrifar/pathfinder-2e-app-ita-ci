/**
 * Audit «regole di gittata»: ogni regola dei dati pf2e (src/data/pf2e, senza bestiari e avventure) che tocca la gittata di un'arma
 * (incremento, penalita', massimo, predicati sull'incremento del bersaglio, gittata annidata in ActiveEffectLike e BattleForm) deve avere una
 * classificazione in KNOWN_RANGE_RULES:
 *   - «gestita da src/...»: un file del codice la legge (e contiene i token dichiarati, FUORI dai commenti: slug o nomi di costante);
 *   - «eccezione: <motivo>»: non e' un caso della scheda, o non e' modellata e lo dichiara;
 *   - «in coda (sf2-gittata-seguiti): <voci>»: il lavoro che le chiude non e' ancora unito (non finge di essere gestita).
 * Una regola nuova non classificata (dato Foundry aggiornato, forma nuova) fa diventare rosso l'audit; una riga di KNOWN che non copre piu' nulla, o che non
 * vince mai (doppia, oscurata da una riga prima), pure. Un JSON dei dati che non si legge e' un errore, non viene saltato.
 * Motivo: la copertura delle regole di gittata si ricostruiva a mano con grep (sf2-gittata, sf2-gittata-seguiti). Le forme riconosciute: rangeRulesLib.ts.
 * Grezzo in audit-out/rangeRules.json (famiglia, sorgente, regole, anteprima, stato).
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
    NON_CHARACTER_DIR, classifyRangeFindings, collectRangeFindings, entryMatches, handledFile, inEffectLibrary, statusKind, stripComments,
    type EffectLibraryIndex, type RangeFinding, type RangeRuleSource,
} from './rangeRulesLib';
import { KNOWN_RANGE_RULES } from './rangeRules.known';

const DATA_ROOT = path.resolve(__dirname, '../data/pf2e');
const SRC_ROOT = path.resolve(__dirname, '..');
const LIBRARY_FILE = path.resolve(__dirname, '../data/effect-library.json');

/** Tutte le sorgenti con regole sotto src/data/pf2e (una per file JSON), dalle sole cartelle che riguardano il personaggio. Un JSON rotto e' un errore. */
function readSources(): RangeRuleSource[] {
    const out: RangeRuleSource[] = [];
    const walk = (dir: string, top: string): void => {
        for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
            const p = path.join(dir, e.name);
            if (e.isDirectory()) walk(p, top);
            else if (e.name.endsWith('.json') && e.name !== '_folders.json') {
                let json: { _id?: string; name?: string; system?: { rules?: unknown } };
                try { json = JSON.parse(fs.readFileSync(p, 'utf8')); } catch (err) { throw new Error(`JSON dei dati non leggibile: ${p} (${(err as Error).message})`); }
                const rules = json.system?.rules;
                if (Array.isArray(rules) && rules.length > 0) {
                    out.push({ dir: top, name: json.name ?? e.name, rules, file: path.relative(DATA_ROOT, p).split(path.sep).join('/'), ...(json._id ? { id: json._id } : {}) });
                }
            }
        }
    };
    for (const d of fs.readdirSync(DATA_ROOT, { withFileTypes: true })) {
        if (d.isDirectory() && !NON_CHARACTER_DIR.test(d.name)) walk(path.join(DATA_ROOT, d.name), d.name);
    }
    return out;
}

const codeOf = (rel: string): string | undefined => {
    const file = path.join(SRC_ROOT, rel.replace(/^src\//, ''));
    return fs.existsSync(file) ? stripComments(fs.readFileSync(file, 'utf8')).toLowerCase() : undefined;
};

/** Percorsi e `_id` degli effetti della libreria (effect-library.json: `{ category, path }`; l'`_id` e' quello del JSON a quel percorso) */
function readLibrary(): EffectLibraryIndex {
    const entries = JSON.parse(fs.readFileSync(LIBRARY_FILE, 'utf8')) as Array<{ path: string }>;
    const paths = new Set<string>();
    const ids = new Set<string>();
    for (const e of entries) {
        paths.add(e.path);
        const json = JSON.parse(fs.readFileSync(path.join(DATA_ROOT, e.path), 'utf8')) as { _id?: string };
        if (json._id) ids.add(json._id);
    }
    return { paths, ids };
}

describe('audit regole di gittata (src/data/pf2e)', () => {
    const sources = readSources();
    const findings: RangeFinding[] = collectRangeFindings(sources);
    const result = classifyRangeFindings(findings, KNOWN_RANGE_RULES);
    const statusOf = (f: RangeFinding) => KNOWN_RANGE_RULES.find(e => entryMatches(e, f))?.status;

    it('scrive il grezzo in audit-out/rangeRules.json', () => {
        const dir = process.env.AUDIT_OUT ?? 'audit-out';
        fs.mkdirSync(dir, { recursive: true });
        const byFamily: Record<string, number> = {};
        for (const f of findings) byFamily[f.family] = (byFamily[f.family] ?? 0) + 1;
        fs.writeFileSync(path.join(dir, 'rangeRules.json'), JSON.stringify({
            total: findings.length, byFamily, byStatus: result.byStatus,
            findings: findings.map(f => ({ ...f, status: statusOf(f) ?? 'NON CLASSIFICATA' })),
        }, null, 2));
        expect(findings.length).toBeGreaterThan(0);
    });

    it('il censimento trova le forme note (se la scansione si rompe, l\'audit non puo\' passare per assenza di regole)', () => {
        const families = new Set(findings.map(f => f.family));
        for (const f of ['AdjustStrike:range-increment', 'ItemAlteration:range-increment', 'RollOption:ignore-range-penalty', 'predicate:target:range-increment', 'selector:range-penalty', 'predicate:item:range-increment', 'Strike:range-increment', 'Strike:range-max', 'ActiveEffectLike:range', 'BattleForm:strike-range']) {
            expect(families.has(f), f).toBe(true);
        }
    });

    it('nessuna regola di gittata senza classificazione (una regola nuova → classificarla in rangeRules.known.ts)', () => {
        expect(result.unclassified.map(f => `${f.key}  [${f.rules} regola/e: ${f.sample}]`)).toEqual([]);
    });

    it('nessuna riga di KNOWN che non copre piu\' nessuna regola', () => {
        expect(result.stale.map(e => `${e.family} / ${String(e.source)}`)).toEqual([]);
    });

    it('nessuna riga di KNOWN che non vince mai (doppia o oscurata da una riga che la precede)', () => {
        expect(result.shadowed.map(e => `${e.family} / ${String(e.source)}`)).toEqual([]);
    });

    it('ogni stato e\' scritto in uno dei tre modi (gestita da <file> / eccezione: <motivo> / in coda (sf2-gittata-seguiti): <voci>)', () => {
        expect(result.invalid.map(e => `${e.family} / ${String(e.source)}: ${e.status}`)).toEqual([]);
    });

    it('«gestita da <file>»: il file esiste e contiene i token dichiarati NEL CODICE (non in un commento); le prove aggiuntive (altri file, test) pure', () => {
        const bad: string[] = [];
        for (const e of KNOWN_RANGE_RULES) {
            if (statusKind(e.status) !== 'handled') continue;
            const rel = handledFile(e.status)!;
            const code = codeOf(rel);
            if (code === undefined) { bad.push(`${String(e.source)}: ${rel} non esiste`); continue; }
            if (!e.evidence || e.evidence.length === 0) { bad.push(`${String(e.source)}: nessun token di prova per ${rel}`); continue; }
            for (const t of e.evidence) if (!code.includes(t.toLowerCase())) bad.push(`${String(e.source)}: ${rel} non contiene «${t}» nel codice (commenti esclusi)`);
            for (const p of e.proofs ?? []) {
                const proof = codeOf(p.file);
                if (proof === undefined) { bad.push(`${String(e.source)}: prova ${p.file} non esiste`); continue; }
                // un test: il token e' il titolo di un `it(...)`/`describe(...)` (una stringa, che stripComments conserva): si cerca nel codice senza commenti
                for (const t of p.tokens) if (!proof.includes(t.toLowerCase())) bad.push(`${String(e.source)}: la prova ${p.file} non contiene «${t}»`);
            }
        }
        expect(bad).toEqual([]);
    });

    it('«non e\' nella libreria degli effetti»: la libreria (per percorso e per _id) non contiene quelle sorgenti, ne\' gli effetti che citano; il giorno che qualcuno li aggiunge la riga va riclassificata', () => {
        const library = readLibrary();
        const inLibrary: string[] = [];
        for (const e of KNOWN_RANGE_RULES.filter(x => x.notInLibrary)) {
            const covered = findings.filter(x => entryMatches(e, x));
            expect(covered.length, `la riga «non nella libreria» ${String(e.source)} non copre nessuna regola`).toBeGreaterThan(0);
            for (const f of covered) {
                if (inEffectLibrary(library, f.file, f.id)) inLibrary.push(`${f.dir}:${f.name} (${f.file})`);
            }
            if (Array.isArray(e.notInLibrary)) {
                // gli effetti che una sorgente non-effetto cita: per percorso E per _id del loro JSON
                for (const p of e.notInLibrary) {
                    const file = path.join(DATA_ROOT, p);
                    expect(fs.existsSync(file), `${p} non esiste nei dati`).toBe(true);
                    const id = (JSON.parse(fs.readFileSync(file, 'utf8')) as { _id?: string })._id;
                    if (inEffectLibrary(library, p, id)) inLibrary.push(p);
                }
            }
        }
        expect(inLibrary).toEqual([]);
    });

    it('ogni regola e\' contata in uno dei tre stati (nessuna sfugge al conteggio)', () => {
        expect(result.byStatus.handled + result.byStatus.exception + result.byStatus.queued).toBe(findings.length);
    });

    // Prove di sensibilita' sui dati veri: l'audit non e' verde perche' non guarda
    it('senza la riga di Far Shot la sua regola resta non classificata (= audit rosso)', () => {
        const without = KNOWN_RANGE_RULES.filter(e => e.source !== 'feats:Far Shot');
        expect(classifyRangeFindings(findings, without).unclassified.map(f => f.key)).toEqual(['AdjustStrike:range-increment|feats:Far Shot']);
    });

    it('una regola finta di gittata aggiunta ai dati veri resta non classificata (= audit rosso)', () => {
        const fake: RangeRuleSource = { dir: 'feats', name: 'Talento Finto', rules: [{ key: 'AdjustStrike', property: 'range-increment', mode: 'add', value: 10 }] };
        const withFake = collectRangeFindings([...sources, fake]);
        expect(classifyRangeFindings(withFake, KNOWN_RANGE_RULES).unclassified.map(f => f.key)).toEqual(['AdjustStrike:range-increment|feats:Talento Finto']);
    });

    it('una forma da battaglia finta con la gittata di un Colpo, e un ActiveEffectLike finto con value.range, restano non classificati (= audit rosso)', () => {
        const fakes: RangeRuleSource[] = [
            { dir: 'spell-effects', name: 'Spell Effect: Forma Finta', rules: [{ key: 'BattleForm', overrides: { strikes: { spit: { damage: {}, range: { increment: 30 } } } } }] },
            { dir: 'feat-effects', name: 'Effect: Infusione Finta', rules: [{ key: 'ActiveEffectLike', path: 'flags.x', value: { range: { increment: 50 } } }] },
        ];
        const r = classifyRangeFindings(collectRangeFindings([...sources, ...fakes]), KNOWN_RANGE_RULES);
        expect(r.unclassified.map(f => f.key)).toEqual(['ActiveEffectLike:range|feat-effects:Effect: Infusione Finta', 'BattleForm:strike-range|spell-effects:Spell Effect: Forma Finta']);
    });

    it('i token nei COMMENTI non contano sul codice vero: Shootist\'s Edge e Bomb Launcher stanno nel codice di weaponRange.ts, non solo nei commenti', () => {
        const code = stripComments(fs.readFileSync(path.join(SRC_ROOT, 'utils/weaponRange.ts'), 'utf8')).toLowerCase();
        expect(code).toContain('hasClassFeatureOf(character, \'Gunslinger\') && character.level >= 17'.toLowerCase());
        expect(code).toContain('isFiredFromLauncher(character, weapon) ? 60'.toLowerCase());
    });
});
