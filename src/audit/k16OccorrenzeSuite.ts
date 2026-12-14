/**
 * K16 PER OCCORRENZA (P2 dell'inventario della copertura): per ogni regola dei privilegi di classe, dei privilegi di stirpe e delle forme di battaglia,
 * un personaggio che ha la fonte al livello giusto, il ricalcolo, e la regola deve cambiare qualcosa che il giocatore vede (un numero, una riga del
 * pannello, un Colpo) oppure stare in un gruppo con il motivo. K16 (ruleCoverage) guarda il TIPO di regola; qui si guarda ogni regola.
 *
 * Come: si spegne in memoria la sola regola e si confronta lo scatto della scheda (k16OccorrenzeLib); dove la regola chiede un valore preciso
 * (gradi, talenti e azioni concesse, difese senza condizioni) si controlla anche che il valore ci sia (k16OccorrenzeAtteso), perche' puo' applicarlo
 * codice che la regola non la legge. Gruppi in k16OccorrenzeGruppi, conteggi in k16Occorrenze.known (cricchetto), esiti di base in
 * k16Occorrenze.baseline.json.
 *
 * Diviso in PART_COUNT file che girano in parallelo (k16OccorrenzeParti): ognuno prova le regole dei suoi possessori e confronta gli esiti con la
 * base. I controlli sul TOTALE (inventario e impronta, chiavi delle forme, controprova dei valori attesi, KNOWN_CASES, KNOWN_SPLIT, gruppi per forma,
 * la divisione stessa) stanno una volta sola, nella prima parte: per le regole che non prova lei usa la base, che le altre parti confermano.
 *
 * Lo scatto guarda solo cio' che si legge (visibleSheet.ts), prima con le spunte del pannello come stanno e poi, se non cambia niente, con tutte
 * accese. Il giro normale controlla: l'inventario intero, tutte le forme, tutte le ancestry-features, dei privilegi di classe TUTTE le occorrenze con
 * un effetto o un valore atteso (un effetto perso e' sempre rosso) e di quelle senza effetto un campione DETERMINISTICO (un centesimo, per impronta).
 *  - giro completo:  AUDIT_FULL=1
 *  - rifare la base: AUDIT_UPDATE_BASELINE=1 (la prima parte prova tutto da sola e riscrive il JSON, le altre si saltano; i conteggi vanno poi
 *                    riportati in k16Occorrenze.known.ts)
 * Lancio di tutte le parti: `npx vitest --run --config vitest.audit.config.ts k16Occorrenze` (il filtro prende anche k16OccorrenzeStabile).
 * Rapporti in audit-out/: k16-occorrenze.json (totali, prima parte) e k16-occorrenze-parte-N.json (che cosa ha provato ogni parte, e i tempi).
 */
import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { loadClassFeatures } from '../data/classFeatures';
import { getAncestryFeatures } from '../data/pf2e-loader';
import { getBattleForms } from '../data/battleForms';
import { buildReference } from '../utils/__reference__/buildReference';
import { KNOWN_CASES, KNOWN_SPLIT } from './k16Occorrenze.known';
import { createFormRunner, FORM_PARSER, formOccurrences, formsInEffectLibrary, keysNamedByFormReaders, NAMED_FOR_EFFECTS, PARSED_KEYS, type FormOccurrence } from './k16OccorrenzeForme';
import { itemAlterationDamageType } from '../utils/strikePropertyRules';
import { GROUPS, groupOf, isVerified, unverifiedKind, type Row } from './k16OccorrenzeGruppi';
import { snapshotFailures } from './k16OccorrenzeLib';
import { OTHER_PARTS, PART_COUNT, partFile, partOfUnit, unitOf } from './k16OccorrenzeParti';
import { createCounterProof, createRunner, occurrenceId, ruleForm, type OccurrenceResult, type Outcome } from './k16OccorrenzeRun';
import { ancestryOccurrences, classOccurrences, referenceSpecs, type Occurrence } from './k16OccorrenzeSources';

const UPDATE = process.env.AUDIT_UPDATE_BASELINE === '1';
const FULL = UPDATE || process.env.AUDIT_FULL === '1';
const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const BASELINE_FILE = path.resolve(__dirname, 'k16Occorrenze.baseline.json');

const LISTED = ['effetto', 'atteso', 'atteso-assente', 'senza-possessore'] as const;
/** Gli esiti di base: per elenco quelli diversi da 'niente', che e' il caso di tutte le altre occorrenze. `conSpunte`: gli effetti visti solo a spunte accese */
type Baseline = { inventario: { totale: number; impronta: string }; conSpunte: string[] } & Record<typeof LISTED[number], string[]>;

/** Due regole che di sicuro si leggono: le controlla la parte che le prova. Se l'ablazione non le vede, non vede niente */
const CONTROLS: ReadonlyArray<{ pattern: RegExp; why: string }> = [
    { pattern: /^ancestry-features:poppet\/Flammable[^#]*#\d+:Weakness$/, why: 'la debolezza del Poppet si vede' },
    { pattern: /^battleForms:.*:BattleForm$/, why: 'la regola BattleForm si vede' },
];

function hash(text: string): number {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619) >>> 0;
    return h;
}

interface Item { row: Omit<Row, 'outcome'>; classRule?: Occurrence; formRule?: FormOccurrence }

function inventory(): Item[] {
    const sheetRules = [...ancestryOccurrences(), ...classOccurrences()]
        .map(o => ({ row: { id: occurrenceId(o), category: o.category, form: ruleForm(o.rule), predicate: o.rule.predicate !== undefined }, classRule: o }));
    const forms = formOccurrences(ruleForm).map(o => ({ row: { id: o.id, category: 'battleForms', form: o.form, predicate: o.rule.predicate !== undefined }, formRule: o }));
    return [...sheetRules, ...forms];
}

/** Tutte le regole delle tre categorie com'erano: l'ablazione le cambia in memoria e deve rimetterle a posto (vitest gira con isolate: false) */
const dataPrint = () => hash(JSON.stringify([
    getAncestryFeatures().map(f => f.rules), [...loadClassFeatures().values()].map(f => f.rules),
    getBattleForms().map(d => [d.rules, d.damageDice, d.resistanceRules, d.choices, d.rollOptions, d.flatModifiers, d.speedRules, d.ownStrikeRules, d.sizeRules, d.strikePropertyRules]),
]));

function sample(items: Item[], base: (id: string) => Outcome): Set<string> {
    const chosen = new Set<string>();
    for (const { row, classRule } of items) {
        // Forme e ancestry-features sempre tutte; dei privilegi di classe ogni effetto e ogni valore atteso, e un centesimo del resto
        if (!classRule || classRule.category === 'ancestry-features') { chosen.add(row.id); continue; }
        const outcome = base(row.id);
        if (outcome === 'effetto' || outcome === 'atteso' || outcome === 'atteso-assente' || hash(row.id) % 100 === 0) chosen.add(row.id);
    }
    return chosen;
}

/** La parte `part` (0 = la prima, che ha anche i controlli sul totale) */
export function defineK16Occorrenze(part: number): void {
    const totals = part === 0;
    // Rifare la base vuole tutti gli esiti nello stesso processo: li prova la prima parte
    describe.skipIf(UPDATE && !totals)(`K16 per occorrenza, parte ${part + 1} di ${PART_COUNT}: ogni regola cambia qualcosa o sta in un gruppo col motivo`, () => {
        let items: Item[] = [];
        let baseline: Baseline;
        let baseOutcome: (id: string) => Outcome;
        const ran = new Map<string, OccurrenceResult>();
        let before = 0;
        let fixedSeconds = 0;

        beforeAll(async () => {
            const start = Date.now();
            await loadContentTranslations();
            items = inventory();
            baseline = fs.existsSync(BASELINE_FILE)
                ? JSON.parse(fs.readFileSync(BASELINE_FILE, 'utf8')) as Baseline
                : { inventario: { totale: 0, impronta: '' }, conSpunte: [], effetto: [], atteso: [], 'atteso-assente': [], 'senza-possessore': [] };
            const byId = new Map<string, Outcome>(LISTED.flatMap(outcome => baseline[outcome].map(id => [id, outcome] as const)));
            baseOutcome = id => byId.get(id) ?? 'niente';
            fixedSeconds = Math.round((Date.now() - start) / 1000);
        }, 300_000);

        const print = () => ({ totale: items.length, impronta: hash(items.map(i => i.row.id).sort().join('\n')).toString(16) });
        const outcomeOf = (id: string) => ran.get(id)?.outcome ?? baseOutcome(id);
        const mine = (item: Item) => UPDATE || partOfUnit(unitOf(item)) === part;
        const writeJson = (name: string, value: unknown) => {
            fs.mkdirSync(OUT, { recursive: true });
            fs.writeFileSync(path.join(OUT, name), JSON.stringify(value, null, 1));
        };

        it('esito di ogni regola provata uguale alla base (tutte con AUDIT_FULL=1, altrimenti il campione)', () => {
            before = dataPrint();
            const wanted = FULL ? new Set(items.map(i => i.row.id)) : sample(items, baseOutcome);
            const run = createRunner();
            let runForm: ReturnType<typeof createFormRunner> | undefined;
            const start = Date.now();
            // Per possessore: gli scatti di partenza si riusano
            const todo = items.filter(i => wanted.has(i.row.id) && mine(i)).sort((a, b) => (a.classRule?.owner?.path ?? '').localeCompare(b.classRule?.owner?.path ?? ''));
            expect(todo.length, 'una parte senza regole da provare').toBeGreaterThan(0);
            const toggled = new Set(baseline.conSpunte);
            const milliseconds: Record<string, number> = {};
            for (const item of todo) {
                const from = Date.now();
                ran.set(item.row.id, item.formRule
                    ? (runForm ??= createFormRunner(buildReference(referenceSpecs().get('Fighter')!, 20)))(item.formRule)
                    : run(item.classRule!, toggled.has(item.row.id) ? 'accese' : 'spente'));
                const unit = unitOf(item);
                milliseconds[unit] = (milliseconds[unit] ?? 0) + Date.now() - from;
            }
            const seconds = Math.round((Date.now() - start) / 1000);
            process.stdout.write(`[k16-occorrenze parte ${part + 1}] provate ${todo.length}/${items.length} in ${seconds} s\n`);
            // Dal giro: gli effetti visti solo da «scheda» (con i campi) e le regole che scrivono solo in campi che nessuno legge
            writeJson(`k16-occorrenze-parte-${part + 1}.json`, {
                completo: FULL, provate: ran.size, secondiFissi: fixedSeconds, secondi: seconds,
                secondiPerUnita: Object.fromEntries(Object.entries(milliseconds).sort((a, b) => b[1] - a[1]).map(([unit, ms]) => [unit, Math.round(ms / 1000)])),
                soloScheda: [...ran].filter(([, r]) => r.where?.length === 1 && r.where[0] === 'scheda').map(([id, r]) => ({ id, spunte: r.state, campi: r.visiblePaths })),
                soloNonVisibile: [...ran].filter(([, r]) => (r.hiddenPaths?.length ?? 0) > 0).map(([id, r]) => ({ id, esito: r.outcome, campi: r.hiddenPaths })),
            });
            expect(snapshotFailures(), 'parti dello scatto che non si calcolano').toEqual([]);

            if (!UPDATE) {
                const changed = [...ran].filter(([id, result]) => result.outcome !== baseOutcome(id))
                    .map(([id, result]) => `${id}: base ${baseOutcome(id)}, ora ${result.outcome}${result.detail ? ` (${result.detail})` : ''}`);
                expect(changed, 'esiti cambiati: un effetto perso e\' una regressione; un effetto nuovo va registrato (AUDIT_UPDATE_BASELINE=1)').toEqual([]);
            }
            // Controlli positivi (se l'ablazione non vede niente, anche la base non va riscritta)
            for (const { pattern, why } of CONTROLS) {
                if (!todo.some(i => pattern.test(i.row.id))) continue;
                expect([...ran].some(([id, r]) => pattern.test(id) && r.outcome === 'effetto'), why).toBe(true);
            }

            if (UPDATE) {
                const next: Baseline = { inventario: print(), conSpunte: [], effetto: [], atteso: [], 'atteso-assente': [], 'senza-possessore': [] };
                for (const [id, result] of ran) {
                    if (result.outcome !== 'niente') next[result.outcome].push(id);
                    if (result.state === 'accese') next.conSpunte.push(id);
                }
                for (const outcome of LISTED) next[outcome].sort();
                next.conSpunte.sort();
                fs.writeFileSync(BASELINE_FILE, `${JSON.stringify(next, null, 1)}\n`);
            }
        }, 3_500_000);

        it('dopo l\'ablazione le regole in memoria sono quelle di prima', () => {
            expect(dataPrint()).toBe(before);
        });

        if (!totals) return;

        /** I valori attesi che ci sono anche senza la scelta (createCounterProof) */
        const vacuous = new Set<string>();
        const rows = (): Row[] => items.map(i => ({ ...i.row, outcome: outcomeOf(i.row.id), vacuous: vacuous.has(i.row.id) }));
        const silent = () => rows().filter(r => !isVerified(r));

        it('inventario: le regole sono quelle della base (una regola nuova o sparita si classifica col giro completo)', () => {
            expect(items.length).toBeGreaterThan(2400);
            expect(new Set(items.map(i => i.row.id)).size, 'id delle occorrenze tutti diversi').toBe(items.length);
            if (!UPDATE) expect(print()).toEqual(baseline.inventario);
        });

        it('la divisione in parti: ogni parte ha il suo file, ogni unita\' sta in una parte sola e nessuna e\' vuota', () => {
            for (let n = 0; n < PART_COUNT; n++) {
                const file = path.resolve(__dirname, partFile(n));
                expect(fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes(`defineK16Occorrenze(${n});`), `${partFile(n)} con la parte ${n}`).toBe(true);
            }
            const listed = OTHER_PARTS.flat();
            expect(listed.filter((unit, i) => listed.indexOf(unit) !== i), 'unita\' elencate due volte').toEqual([]);
            const units = new Set(items.map(unitOf));
            for (let n = 0; n < PART_COUNT; n++) expect([...units].some(unit => partOfUnit(unit) === n), `la parte ${n + 1} ha almeno un possessore`).toBe(true);
            expect(listed.filter(unit => !units.has(unit)), 'unita\' elencate che l\'inventario non ha piu\'').toEqual([]);
            for (const { pattern, why } of CONTROLS) expect(items.some(i => pattern.test(i.row.id)), `la regola del controllo positivo esiste: ${why}`).toBe(true);
        });

        it('i lettori delle forme nominano solo le chiavi che l\'audit toglie dalla definizione (una chiave nuova letta va aggiunta a PARSED)', () => {
            const occurrences = formOccurrences(ruleForm);
            const keys = [...new Set(occurrences.map(o => String(o.rule.key)))];
            expect(keysNamedByFormReaders(keys).sort()).toEqual([...PARSED_KEYS, ...NAMED_FOR_EFFECTS].sort());
            // l'eccezione vale finche' quelle chiavi leggono solo effetti: la definizione non le analizza, nessuna forma e' un effetto della libreria e
            // nessuna regola di una forma e' di quelle che il lettore degli effetti saprebbe applicare
            expect(keysNamedByFormReaders(NAMED_FOR_EFFECTS, [FORM_PARSER])).toEqual([]);
            expect(formsInEffectLibrary()).toEqual([]);
            expect(occurrences.filter(o => itemAlterationDamageType(o.rule)).map(o => o.id)).toEqual([]);
        });

        it('cricchetto: ogni regola senza effetto sta in un gruppo, con il numero di casi di KNOWN_CASES', () => {
            const proof = createCounterProof();
            for (const item of items) if (item.classRule && outcomeOf(item.row.id) === 'atteso' && proof(item.classRule)) vacuous.add(item.row.id);
            expect(snapshotFailures(), 'parti dello scatto che non si calcolano').toEqual([]);
            const counts: Record<string, number> = {};
            for (const row of silent()) {
                const group = groupOf(row);
                counts[group.id] = (counts[group.id] ?? 0) + 1;
            }
            const sums = { regole: items.length, effettoVerificato: rows().length - silent().length, difetto: 0, eccezione: 0, 'non-verificato': 0 };
            for (const group of GROUPS) sums[group.kind] += counts[group.id] ?? 0;
            const split = { 'non-osservabile': 0, 'niente-da-classificare': 0 };
            const splitByCategory: Record<string, Record<string, number>> = {};
            const toClassify: string[] = [];
            for (const row of silent().filter(r => groupOf(r).kind === 'non-verificato')) {
                const kind = unverifiedKind(row);
                split[kind]++;
                const category = (splitByCategory[row.category] ??= {});
                category[kind] = (category[kind] ?? 0) + 1;
                if (kind === 'niente-da-classificare') toClassify.push(row.id);
            }
            const byCategory: Record<string, Record<string, number>> = {};
            for (const row of rows()) {
                const kind = isVerified(row) ? 'effettoVerificato' : groupOf(row).kind;
                const category = (byCategory[row.category] ??= {});
                category[kind] = (category[kind] ?? 0) + 1;
            }
            writeJson('k16-occorrenze.json', {
                totals: sums, split, splitByCategory, byCategory, counts, completo: FULL, daClassificare: toClassify, ancheSenzaLaScelta: [...vacuous].sort(),
                gruppi: GROUPS.filter(g => counts[g.id]).map(g => ({ id: g.id, tipo: g.kind, gravita: g.severity, casi: counts[g.id], motivo: g.reason,
                    esempi: silent().filter(r => groupOf(r).id === g.id).slice(0, 5).map(r => r.id) })),
            });
            const wrong = [...new Set([...Object.keys(counts), ...Object.keys(KNOWN_CASES)])]
                .filter(id => counts[id] !== KNOWN_CASES[id]).map(id => `${id}: ${counts[id] ?? 0} casi, in KNOWN_CASES ${KNOWN_CASES[id] ?? 'nessuno'}`);
            expect(wrong, 'casi cambiati: di piu\' = difetto o buco nuovo; di meno = corretto, aggiorna KNOWN_CASES').toEqual([]);
            expect(split, 'i due secchi delle non verificate (KNOWN_SPLIT)').toEqual(KNOWN_SPLIT);
        }, 3_500_000);

        it('un gruppo-eccezione per forma non contiene una forma di regola che altrove ha un effetto', () => {
            const byForm = ['testo-aggiunto-alla-descrizione', 'etichette-interne', 'solo-tavolo-virtuale', 'dati-interni-di-foundry', 'forma:aure-e-azioni-come-testo'];
            const withEffect = new Set(rows().filter(r => r.outcome === 'effetto').map(r => `${r.category}|${r.form}`));
            const tooWide = silent().filter(r => byForm.includes(groupOf(r).id) && withEffect.has(`${r.category}|${r.form}`)).map(r => `${groupOf(r).id}: ${r.id}`);
            expect(tooWide).toEqual([]);
        });
    });
}
