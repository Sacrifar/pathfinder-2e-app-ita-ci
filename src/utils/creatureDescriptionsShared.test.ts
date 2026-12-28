// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { MIN_SHARED_FOR_CAP, alignEntries, alignedSentences, fileOrder, lotOfFile, prefillEntries, sharedSentenceConflicts, splitSentences, unalignedByLot, unalignedEntries, unalignedWithSharedSentences, type DescriptionFile } from './creatureSentences';

/** Tetto, per sotto-lotto, delle voci non allineabili che condividono frasi con altre voci (le altre non hanno niente da allineare) */
const MAX_UNALIGNED_PER_LOT = 25;

/* T22: la stessa frase inglese ha la stessa resa italiana in tutte le descrizioni delle creature (file `dNN` e `n<lotto><sotto>-NN`).
 * Sessioni parallele traducevano gli stessi paragrafi di famiglia (cani, serpenti, skelm, kami, PNG…) in modi diversi: 1a contro d01 12 coppie su 12, 1a contro 1b 84 su 84.
 * Se questa guardia diventa rossa: `npx vite-node scripts/allinea-creature-lot.mjs -- --lotto <NX>` riscrive le frasi del tuo sotto-lotto con la resa del file di ordine
 * più basso (vince il file già unito / il lotto più basso); poi `-- --verifica`. Dettagli: docs/report/lotti-testi-creature.md, «Frasi condivise». */
const DIR = path.resolve(__dirname, '..', 'data', 'i18n', 'creatures-descriptions');

function loadFiles(): DescriptionFile[] {
    return readdirSync(DIR).filter(f => /^(?:d\d{2}|n[1-6][abc]-\d{2})\.it\.json$/.test(f)).map(f => ({
        name: f.slice(0, -'.it.json'.length),
        entries: (JSON.parse(readFileSync(path.join(DIR, f), 'utf8')) as { entries: DescriptionFile['entries'] }).entries,
    }));
}

/** Eccezioni vere: frasi inglesi esatte che DEVONO avere rese diverse (con il motivo). Vuota: nessuna eccezione finora. */
const WHITELIST: Record<string, string> = {};

describe('frasi condivise fra descrizioni (T22)', () => {
    it('nessuna frase inglese presente in due voci ha rese italiane diverse', () => {
        const conflicts = sharedSentenceConflicts(loadFiles(), new Set(Object.keys(WHITELIST)));
        const text = conflicts.slice(0, 5).map(c => `${c.en.slice(0, 80)} → ${[...new Set(c.renditions.map(r => `${r.file}/${r.id}`))].join(', ')}`).join('\n');
        expect(conflicts.length, `${conflicts.length} frasi in conflitto (npx vite-node scripts/allinea-creature-lot.mjs -- --verifica):\n${text}`).toBe(0);
    });

    it('la whitelist non ha voci morte: ogni frase eccezione esiste ancora nei file', () => {
        const all = new Set(loadFiles().flatMap(f => f.entries.flatMap(e => splitSentences(e.en))));
        for (const en of Object.keys(WHITELIST)) expect(all.has(en), en).toBe(true);
    });

    it(`le voci non allineabili con frasi condivise (numero di frasi diverso fra inglese e italiano, e almeno ${MIN_SHARED_FOR_CAP} frasi inglesi in comune con un'altra voce) sono al più ${MAX_UNALIGNED_PER_LOT} per sotto-lotto (i dNN contano come un gruppo)`, () => {
        // Contano solo le voci dove il controllo serve davvero: una voce non allineabile che non condivide frasi con altre non ha niente da allineare.
        // Il tetto è per sotto-lotto (i lotti nascono in parallelo; un tetto totale salterebbe subito); i totali sono solo informativi.
        // Chi traduce tenga una frase italiana per ogni frase inglese: una voce con frasi accorpate o divise e un paragrafo condiviso conta qui.
        const files = loadFiles();
        const byLot = unalignedByLot(files, true);
        const over = Object.entries(byLot).filter(([, n]) => n > MAX_UNALIGNED_PER_LOT).map(([lot, n]) => `${lot}: ${n}`);
        expect(over, `Voci non allineabili con frasi condivise oltre ${MAX_UNALIGNED_PER_LOT} per sotto-lotto (totale con frasi condivise ${unalignedWithSharedSentences(files).length}, totale non allineabili ${unalignedEntries(files).length}; ritraduci tenendo una frase italiana per ogni frase inglese; elenco: npx vite-node scripts/allinea-creature-lot.mjs -- --verifica)`).toEqual([]);
    });

    it('nelle descrizioni lunghe non c’è un paragrafo in più né uno mancante (lunghezza italiana fra 0,75 e 1,4 volte l’inglese)', () => {
        // Le voci non allineabili non si confrontano frase per frase: questa è la rete per un paragrafo copiato da un'altra creatura o saltato.
        const off = loadFiles().flatMap(f => f.entries
            .filter(e => e.it && e.en.length >= 400 && (e.it.length > e.en.length * 1.4 || e.it.length < e.en.length * 0.75))
            .map(e => `${f.name}/${e.id}: ${(e.it.length / e.en.length).toFixed(2)}`));
        expect(off).toEqual([]);
    });
});

describe('creatureSentences', () => {
    const file = (name: string, ...entries: Array<[string, string, string]>): DescriptionFile => ({ name, entries: entries.map(([id, en, it]) => ({ id, en, it })) });
    const A = 'Dogs are trusted and loyal companions.';
    const B = 'There are hundreds of breeds of dogs.';

    it('splitSentences divide dopo . ! ? e virgolette di chiusura', () => {
        expect(splitSentences('Una frase. Un’altra! «Citata?» Fine.')).toEqual(['Una frase.', 'Un’altra!', '«Citata?»', 'Fine.']);
    });

    it('alignedSentences richiede lo stesso numero di frasi', () => {
        expect(alignedSentences({ id: 'x', en: `${A} ${B}`, it: 'Uno. Due.' })).toBeDefined();
        expect(alignedSentences({ id: 'x', en: `${A} ${B}`, it: 'Solo una frase.' })).toBeUndefined();
        expect(alignedSentences({ id: 'x', en: A, it: '' })).toBeUndefined();
    });

    it('alignedSentences: una frase italiana in più, la prima e breve, è il titolo e si unisce alla seconda', () => {
        const en = `Variant spider swarm ${A} ${B}`; // il titolo non ha il punto: in inglese la prima frase è «Variant spider swarm Dogs are…»
        const titled = alignedSentences({ id: 'x', en, it: `Variante dello sciame di ragni. Cani fidati. Centinaia di razze.` });
        expect(titled?.it).toEqual(['Variante dello sciame di ragni. Cani fidati.', 'Centinaia di razze.']);
        expect(titled?.en).toHaveLength(2);
        // una frase divisa a metà testo (la prima è lunga) NON è un titolo: la voce resta non allineabile
        const longFirst = 'Questa prima frase italiana è molto più lunga di un titolo e non lo è affatto. Seconda. Terza.';
        expect(alignedSentences({ id: 'y', en: `${A} ${B}`, it: longFirst })).toBeUndefined();
        // con due frasi in più, o una in meno, non si tollera nulla
        expect(alignedSentences({ id: 'z', en: A, it: 'Titolo. Uno. Due.' })).toBeUndefined();
        expect(alignedSentences({ id: 'w', en: `${A} ${B}`, it: 'Una sola.' })).toBeUndefined();
    });

    it('alignEntries riscrive anche una voce con titolo, senza perderlo', () => {
        const d01 = file('d01', ['guard-dog', `${A} ${B}`, 'Cani fidati. Centinaia di razze.']);
        const n5a = file('n5a-01', ['riding-dog', `Variant dog ${A} ${B}`, 'Variante del cane. Cani leali. Centinaia di razze.']);
        const { changed } = alignEntries(n5a, [d01, n5a]);
        // la prima frase inglese contiene il titolo: non coincide con A, quindi non si tocca; la seconda coincide con B ed è già uguale
        expect(changed).toEqual({});
        const n5b = file('n5a-02', ['riding-dog-2', `Variant dog ${A} ${B}`,'Variante del cane. Cani leali. Centinaia di razze, tante.']);
        expect(alignEntries(n5b, [d01, n5b]).changed).toEqual({ 'riding-dog-2': 'Variante del cane. Cani leali. Centinaia di razze.' });
    });

    it('fileOrder: i dNN prima, poi i sotto-lotti per lotto, lettera e numero', () => {
        const names = ['n2a-01', 'd02', 'n1b-01', 'n1a-02', 'd01', 'n1a-01'];
        expect([...names].sort((a, b) => fileOrder(a) - fileOrder(b))).toEqual(['d01', 'd02', 'n1a-01', 'n1a-02', 'n1b-01', 'n2a-01']);
    });

    it('lotOfFile e unalignedByLot raggruppano per sotto-lotto', () => {
        expect(['d01', 'd12', 'n3b-02', 'n1a-01'].map(lotOfFile)).toEqual(['d', 'd', 'n3b', 'n1a']);
        const files = [file('d01', ['a', `${A} ${B}`, 'Una sola frase.']), file('d02', ['b', `${A} ${B}`, 'Solo una.']), file('n3b-01', ['c', `${A} ${B}`, 'Uno. Due.'], ['d', A, 'Una. Due. Tre.'])];
        expect(unalignedByLot(files)).toEqual({ d: 2, n3b: 1 });
    });

    it('unalignedWithSharedSentences conta solo le voci non allineabili con almeno 2 frasi inglesi in comune con un\'altra voce', () => {
        const C = 'Cats are agile and curious animals.';
        const files = [
            file('d01', ['x', `${A} ${B}`, 'Una sola.']), // non allineabile, condivide A e B con n1a-01/y → conta
            file('n1a-01', ['y', `${A} ${B}`, 'Uno. Due.'], ['solo', `${C} Nothing else is shared here at all.`, 'Una sola.'], ['uno', `${A} Something entirely different and long enough.`, 'Una sola.']),
        ];
        // «solo»: non allineabile ma non condivide nulla; «uno»: condivide una sola frase (A) → sotto la soglia
        expect(unalignedWithSharedSentences(files).map(u => `${u.file}/${u.id}:${u.shared}`)).toEqual(['d01/x:2']);
        expect(unalignedWithSharedSentences(files, 1).map(u => u.id).sort()).toEqual(['uno', 'x']);
        expect(unalignedByLot(files, true)).toEqual({ d: 1 });
        expect(unalignedByLot(files)).toEqual({ d: 1, n1a: 2 });
    });

    it('sharedSentenceConflicts trova rese diverse e rispetta la whitelist', () => {
        const files = [file('d01', ['guard-dog', `${A} ${B}`, 'Cani fidati. Centinaia di razze.']), file('n1a-02', ['riding-dog', `${A} ${B}`, 'Cani leali. Centinaia di razze.'])];
        const conflicts = sharedSentenceConflicts(files);
        expect(conflicts.map(c => c.en)).toEqual([A]);
        expect(sharedSentenceConflicts(files, new Set([A]))).toEqual([]);
    });

    it('alignEntries riscrive con la resa del file più basso e lascia stare il resto', () => {
        const d01 = file('d01', ['guard-dog', `${A} ${B}`, 'Cani fidati. Centinaia di razze.']);
        const n1a = file('n1a-02', ['riding-dog', `${A} ${B} Cavalcatura dedicata alle corse.`, 'Cani leali. Centinaia di razze. Corse.']);
        const { changed, sentences } = alignEntries(n1a, [d01, n1a]);
        expect(changed).toEqual({ 'riding-dog': 'Cani fidati. Centinaia di razze. Corse.' });
        expect(sentences).toBe(1);
        // il file più basso non cambia mai
        expect(alignEntries(d01, [d01, n1a]).changed).toEqual({});
    });

    it('prefillEntries propone le rese già esistenti per le voci vuote', () => {
        const d01 = file('d01', ['guard-dog', `${A} ${B}`, 'Cani fidati. Centinaia di razze.']);
        const n1b = file('n1b-01', ['x', `${A} ${B}`, ''], ['y', `${A} Una frase nuova e tutta da tradurre.`, '']);
        const out = prefillEntries(n1b, [d01, n1b]);
        expect(out[0]).toMatchObject({ id: 'x', complete: true });
        expect(out[0].sentences.map(s => s.it)).toEqual(['Cani fidati.', 'Centinaia di razze.']);
        expect(out[1]).toMatchObject({ id: 'y', complete: false });
        expect(out[1].sentences.map(s => s.it)).toEqual(['Cani fidati.', null]);
    });
});
