// @vitest-environment happy-dom
/**
 * Audit K10: modificatori × tipi di tiro. La tabella di verita' e' in k10Matrix.ts, i percorsi veri in k10Lib.ts, i difetti in
 * k10Matrix.known.ts. Normale: guerriero, mago, chierico, cineticista; AUDIT_FULL=1 aggiunge ladro (Destrezza) e stregone (Carisma).
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { loadContentTranslations } from '../data/i18n';
import { COLUMNS, ROWS, SUBJECTS, UNMEASURABLE, UNPROVEN, parseGrid, type SubjectId } from './k10Matrix';
import { KNOWN_BUGS, KNOWN_CASES } from './k10Matrix.known';
import { AUDIT_FULL, INJECTORS, buildHealer, buildSubject, mountStage, type Reading, type Readings } from './k10Lib';

vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.resolve(); } roll() { return Promise.resolve([]); } clear() { /* niente */ } hide() { /* niente */ } show() { /* niente */ } } }));

interface Cell { row: string; column: string; expected: number; observed: number; diceChanged?: string; offered?: Reading['offered'] }

const grid = parseGrid();
const mode = AUDIT_FULL ? 'completa' : 'normale';
const subjects = (Object.keys(SUBJECTS) as SubjectId[]).filter(s => AUDIT_FULL || !SUBJECTS[s].full);
const rowsOf = (subject: SubjectId) => ROWS.filter(r => r.subject === subject);
const activeRows = ROWS.filter(r => subjects.includes(r.subject));
const cells: Cell[] = [];
const key = (c: { row: string; column: string }) => `${c.row}|${c.column}`;
const wrong = (c: Cell) => c.observed !== c.expected || !!c.diceChanged;

async function measure(subject: SubjectId): Promise<Cell[]> {
    const base = buildSubject(subject);
    const stage = await mountStage(subject, base);
    const out: Cell[] = [];
    try {
        const baseline = await stage.read({ armed: false, second: false });
        for (const column of COLUMNS) {
            const injector = INJECTORS[column.id];
            const expected = rowsOf(subject).map(r => ({ row: r.id, value: grid.get(r.id)!.get(column.id)! }));
            const wanted = expected.filter((e): e is { row: string; value: number } => typeof e.value === 'number');
            if (!wanted.length) continue;
            const injected = injector.apply(base);
            if (!injector.present(injected)) throw new Error(`K10: ${subject}: la fonte «${column.id}» non e' sulla scheda dopo il ricalcolo`);
            if (!injector.secondAttack && injector.present(base)) throw new Error(`K10: ${subject}: la fonte «${column.id}» e' gia' sulla scheda di partenza`);
            await stage.show(injected);
            const readings: Readings = await stage.read({ armed: !!injector.tick, second: !!injector.secondAttack });
            for (const { row, value } of wanted) {
                const before = baseline.get(row);
                const after = readings.get(row);
                if (!before || !after) throw new Error(`K10: ${row} × ${column.id}: lettura mancante`);
                out.push({
                    row, column: column.id, expected: value, observed: after.value - before.value, offered: after.offered,
                    ...(before.dice !== after.dice ? { diceChanged: `${before.dice} → ${after.dice}` } : {}),
                });
            }
        }
        // la scheda tornata pulita si rilegge uguale: nessuna fonte e nessuna spunta resta da una cella all'altra
        await stage.show(base);
        const again = await stage.read({ armed: false, second: false });
        for (const [row, reading] of baseline) expect({ row, ...again.get(row) }, `${row}: stesso stato misurato due volte`).toEqual({ row, ...reading });
    } finally {
        await stage.unmount();
    }
    return out;
}

describe(`audit K10: modificatori × tipi di tiro (${mode})`, () => {
    beforeAll(async () => {
        await loadContentTranslations();
        // il dado esce sempre 1: contano i modificatori della formula
        vi.spyOn(Math, 'random').mockReturnValue(0);
        window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener() { /* niente */ }, removeEventListener() { /* niente */ }, addListener() { /* niente */ }, removeListener() { /* niente */ }, onchange: null, dispatchEvent: () => false })) as typeof window.matchMedia;
        Element.prototype.scrollIntoView ??= function scrollIntoView() { /* niente */ };
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    });
    afterAll(() => {
        mkdirSync('audit-out', { recursive: true });
        writeFileSync(`audit-out/k10-matrix-${mode}.json`, JSON.stringify({ mode, cells }, null, 1));
        vi.restoreAllMocks();
    });

    it('la griglia e le celle non misurabili sono coerenti', () => {
        for (const column of COLUMNS) expect(INJECTORS[column.id], `iniettore di ${column.id}`).toBeDefined();
        const marked = ROWS.flatMap(r => COLUMNS.filter(c => grid.get(r.id)!.get(c.id) === 'x').map(c => `${r.id}|${c.id}`));
        expect(marked.sort()).toEqual(UNMEASURABLE.map(u => `${u.row}|${u.column}`).sort());
    });

    for (const subject of subjects) {
        it(`misura: ${SUBJECTS[subject].label}`, async () => {
            const found = await measure(subject);
            const declared = rowsOf(subject).flatMap(r => COLUMNS.filter(c => typeof grid.get(r.id)!.get(c.id) === 'number'));
            expect(found.length).toBe(declared.length);
            cells.push(...found);
        }, 240_000);
    }

    // La riga della cura non si muove con nessuna colonna (nessuna fonte della tabella la deve toccare, e il modulo dei buff non ha un selettore
    // della cura): qui si prova che il suo lettore legge davvero dadi e numeri, con due ranghi e due versioni di Guarigione.
    // Testo dell'incantesimo: 1d8 punti ferita; a 2 azioni +8; per ogni rango in piu' +1d8 e +8 alla versione a 2 azioni.
    it('il lettore della cura legge le formule di Guarigione al rango 1 e 3, a 1 e 2 azioni', async () => {
        const got: Record<string, { value: number; dice?: string }> = {};
        for (const rank of [1, 3] as const) {
            const stage = await mountStage('chierico', buildHealer(rank));
            try {
                for (const actions of [1, 2] as const) {
                    const { value, dice } = await stage.healWith(actions);
                    got[`rango ${rank}, ${actions} azioni`] = { value, dice };
                }
            } finally {
                await stage.unmount();
            }
        }
        expect(got).toEqual({
            'rango 1, 1 azioni': { value: 0, dice: '1d8' },
            'rango 1, 2 azioni': { value: 8, dice: '1d8' },
            'rango 3, 1 azioni': { value: 0, dice: '3d8' },
            'rango 3, 2 azioni': { value: 24, dice: '3d8' },
        });
    }, 60_000);

    it('ogni cella torna con la tabella, salvo i difetti noti', () => {
        const known = new Map(KNOWN_BUGS.flatMap(b => Object.entries(b.cells).map(([k, observed]) => [k, { id: b.id, observed }] as const)));
        const fresh = cells.filter(c => wrong(c) && known.get(key(c))?.observed !== c.observed)
            .map(c => `${key(c)}: attesa ${c.expected}, osservata ${c.observed}${c.diceChanged ? `, dadi ${c.diceChanged}` : ''}${c.offered ? ` (spunta: ${c.offered})` : ''}`);
        expect(fresh, 'celle che non tornano e non sono fra i difetti noti').toEqual([]);
    });

    it('i difetti noti ci sono ancora (quelli corretti si tolgono dalla lista)', () => {
        const measured = new Map(cells.map(c => [key(c), c]));
        const stale = KNOWN_BUGS.flatMap(b => Object.entries(b.cells)
            .filter(([k, observed]) => { const c = measured.get(k); return !!c && (!wrong(c) || c.observed !== observed); })
            .map(([k]) => `${b.id} ${k}: aggiornare k10Matrix.known.ts`));
        expect(stale).toEqual([]);
    });

    it('il numero di celle note e\' quello dichiarato (con !==)', () => {
        const all = KNOWN_BUGS.flatMap(b => Object.keys(b.cells));
        expect(new Set(all).size, 'una cella sta in un solo difetto').toBe(all.length);
        const nowhere = all.filter(k => { const [row, column] = k.split('|'); return typeof grid.get(row)?.get(column) !== 'number'; });
        expect(nowhere, 'celle note che nella tabella non esistono o non si misurano').toEqual([]);
        const measuredRows = new Set(activeRows.map(r => r.id));
        const inMode = all.filter(k => measuredRows.has(k.split('|')[0]));
        expect(inMode.length, 'celle in k10Matrix.known.ts').toBe(KNOWN_CASES[mode]);
        expect(cells.filter(wrong).length, 'celle che non tornano davvero').toBe(KNOWN_CASES[mode]);
    });

    it('un «non applicabile» e\' provato solo se la stessa fonte, sullo stesso soggetto, cambia almeno un altro tiro', () => {
        const subjectOf = new Map(ROWS.map(r => [r.id, r.subject]));
        const pair = (c: Cell) => `${subjectOf.get(c.row)}|${c.column}`;
        const moved = new Set(cells.filter(c => c.observed !== 0).map(pair));
        const zeros = cells.filter(c => c.expected === 0);
        const unprovenCells = zeros.filter(c => !moved.has(pair(c)));
        const unproven = unprovenCells.map(key).sort();
        const applied = cells.filter(c => c.expected !== 0);
        // «non si somma» e' vuota dove la spunta non arriva proprio: li' la cella torna solo perche' c'e' il buff permanente
        const lostTick = new Set(cells.filter(c => c.column === 'spuntaCircostanza' && c.expected !== 0 && c.observed === 0).map(c => c.row));
        const vacuous = cells.filter(c => c.column === 'spuntaStatoConBuff' && c.expected !== 0 && lostTick.has(c.row)).map(key).sort();
        console.log(`K10 ${mode}: celle ${cells.length}; applicate ${applied.length}, di cui vuote ${vacuous.length}; non applicabili ${zeros.length}, di cui provate ${zeros.length - unproven.length} e non provate ${unproven.length}; non misurabili ${UNMEASURABLE.filter(u => activeRows.some(r => r.id === u.row)).length}; celle che non tornano ${cells.filter(wrong).length}`);
        console.log(`K10 vuote: ${vacuous.join(' ')}`);
        console.log(`K10 non provate: ${unproven.join(' ')}`);
        // l'elenco e' fissato: un «non applicabile» che smette di essere provato (o lo diventa) si vede
        expect([...new Set(unprovenCells.map(pair))].sort(), 'coppie soggetto|fonte senza prova (UNPROVEN in k10Matrix.ts)').toEqual([...UNPROVEN[mode]].sort());
        // le spunte che tornano devono essere state davvero spuntate da qualche parte: una casella introvabile non puo' passare per «applicata»
        const unticked = cells.filter(c => c.offered === 'nessuno' && c.expected !== 0 && !wrong(c)).map(key);
        expect(unticked, 'celle «applicate» senza nessuna casella spuntata').toEqual(vacuous.filter(k => unticked.includes(k)));
        // ogni fonte deve muovere almeno un tiro in tutta la tabella (se no l'iniettore non fa niente)
        const dead = COLUMNS.filter(column => !cells.some(c => c.column === column.id && c.observed !== 0)).map(c => c.id);
        expect(dead, 'fonti che non cambiano nessun tiro').toEqual([]);
        // e ogni tiro deve muoversi con almeno una fonte (se no il lettore legge il numero sbagliato); la cura non ha fonti che la tocchino: il suo lettore ha una prova a parte
        const still = activeRows.filter(r => r.id !== 'h.cura' && !cells.some(c => c.row === r.id && c.observed !== 0)).map(r => r.id);
        expect(still, 'tiri che non cambiano con nessuna fonte').toEqual([]);
    });
});
