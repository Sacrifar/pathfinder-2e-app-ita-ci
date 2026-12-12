/**
 * Frasi condivise fra le descrizioni delle creature (T22, testi a lotti paralleli).
 *
 * Molte descrizioni di famiglie di creature (dinosauri, cani, pipistrelli, skelm, kami, PNG…) contengono lo stesso paragrafo inglese.
 * Tradotto da sessioni diverse, lo stesso paragrafo usciva in italiano in modi diversi (1a contro d01: 12 coppie su 12; 1a contro 1b: 84 su 84).
 * Regola: la stessa frase inglese ha la stessa resa italiana in tutti i file; vince sempre il file già unito / il lotto più basso (`fileOrder`).
 *
 * Questo modulo è puro (niente accesso ai file): lo usano la guardia `creatureDescriptionsShared.test.ts` e lo strumento
 * `scripts/allinea-creature-lot.mjs` (docs/report/lotti-testi-creature.md, «Frasi condivise»).
 */

export interface DescriptionEntry { id: string; name?: string; en: string; it: string }
export interface DescriptionFile { name: string; entries: DescriptionEntry[] }

/** Frasi sotto questa lunghezza (caratteri) non si confrontano: sono troppo generiche per essere «la stessa frase» di un paragrafo */
export const MIN_SENTENCE_LENGTH = 20;

/** Divide un testo in frasi: dopo . ! ? o una virgoletta di chiusura seguiti da spazio. Inglese e italiano con la stessa regola, così le liste si confrontano per posizione. */
export function splitSentences(text: string): string[] {
    return text.trim().split(/(?<=[.!?»”"])\s+/).map(s => s.trim()).filter(Boolean);
}

/** Lunghezza massima (caratteri) del titolo che la traduzione ha separato con un punto dal resto della prima frase */
export const MAX_TITLE_LENGTH = 60;

/**
 * Una voce è «allineabile» se è tradotta e ha lo stesso numero di frasi in inglese e in italiano.
 * Eccezione (titolo): molte voci iniziano con un titolo senza punto («Variant spider swarm Few everyday vermin…», «Male human bard The bard Grigori…»)
 * e la traduzione lo chiude con un punto («Variante dello sciame di ragni. Pochi parassiti…»): l'italiano ha UNA frase in più, la prima, breve
 * (al più `MAX_TITLE_LENGTH` caratteri e più corta della prima frase inglese). In quel caso la prima frase italiana si unisce alla seconda
 * (titolo + frase) e la voce si confronta frase per frase come le altre; riscrivendola si riscrive anche il titolo.
 */
export function alignedSentences(entry: DescriptionEntry): { en: string[]; it: string[] } | undefined {
    if (!entry.en?.trim() || !entry.it?.trim()) return undefined;
    const en = splitSentences(entry.en);
    const it = splitSentences(entry.it);
    if (en.length === it.length) return { en, it };
    if (it.length === en.length + 1 && it[0].length <= MAX_TITLE_LENGTH && it[0].length < en[0].length) {
        return { en, it: [`${it[0]} ${it[1]}`, ...it.slice(2)] };
    }
    return undefined;
}

/**
 * Ordine di priorità dei file: prima i lotti `dNN` (già nel repo), poi i sotto-lotti `n<lotto><sotto>-NN` per lotto, sotto-lotto e numero.
 * Chi ha l'ordine più basso vince. Un nome sconosciuto va in fondo.
 */
export function fileOrder(name: string): number {
    const d = /^d(\d+)$/.exec(name);
    if (d) return Number(d[1]);
    const n = /^n(\d)([a-z])-(\d+)$/.exec(name);
    if (n) return 1000 + Number(n[1]) * 10000 + (n[2].charCodeAt(0) - 96) * 100 + Number(n[3]);
    return 1e9;
}

export interface Rendition { file: string; id: string; it: string }

/** Frase inglese → rese italiane, in ordine di priorità (la prima è quella che vince) */
export function buildSentenceMap(files: readonly DescriptionFile[]): Map<string, Rendition[]> {
    const map = new Map<string, Rendition[]>();
    for (const file of [...files].sort((a, b) => fileOrder(a.name) - fileOrder(b.name) || a.name.localeCompare(b.name))) {
        for (const entry of file.entries) {
            const aligned = alignedSentences(entry);
            if (!aligned) continue;
            aligned.en.forEach((en, i) => {
                if (en.length < MIN_SENTENCE_LENGTH) return;
                const list = map.get(en) ?? [];
                list.push({ file: file.name, id: entry.id, it: aligned.it[i] });
                map.set(en, list);
            });
        }
    }
    return map;
}

export interface SentenceConflict { en: string; renditions: Rendition[] }

/**
 * Le frasi inglesi che compaiono in almeno due voci diverse con rese italiane diverse.
 * `whitelist`: frasi inglesi esatte con un'eccezione vera (testo diverso per un motivo, es. il nome della creatura nella frase).
 */
export function sharedSentenceConflicts(files: readonly DescriptionFile[], whitelist: ReadonlySet<string> = new Set()): SentenceConflict[] {
    const conflicts: SentenceConflict[] = [];
    for (const [en, renditions] of buildSentenceMap(files)) {
        if (whitelist.has(en)) continue;
        const entries = new Set(renditions.map(r => `${r.file}/${r.id}`));
        if (entries.size < 2) continue;
        if (new Set(renditions.map(r => r.it)).size > 1) conflicts.push({ en, renditions });
    }
    return conflicts;
}

/** Le voci tradotte che non si possono confrontare perché il numero di frasi in inglese e in italiano non coincide */
export function unalignedEntries(files: readonly DescriptionFile[]): Array<{ file: string; id: string }> {
    return files.flatMap(file => file.entries.filter(e => e.it?.trim() && !alignedSentences(e)).map(e => ({ file: file.name, id: e.id })));
}

/** Numero minimo di frasi inglesi in comune con un'altra voce perché una voce non allineabile conti nel tetto (dove il controllo serve davvero) */
export const MIN_SHARED_FOR_CAP = 2;

/**
 * Le voci non allineabili che hanno almeno `minShared` frasi inglesi (di almeno `MIN_SENTENCE_LENGTH` caratteri) in comune con un'altra voce
 * (qualsiasi, anche non tradotta o a sua volta non allineabile): sono quelle dove un paragrafo condiviso potrebbe avere rese diverse
 * senza che la guardia lo veda. Le altre non hanno niente da allineare.
 */
export function unalignedWithSharedSentences(files: readonly DescriptionFile[], minShared = MIN_SHARED_FOR_CAP): Array<{ file: string; id: string; shared: number }> {
    const owners = new Map<string, Set<string>>();
    const sentencesOf = (entry: DescriptionEntry): Set<string> => new Set(splitSentences(entry.en ?? '').filter(s => s.length >= MIN_SENTENCE_LENGTH));
    for (const file of files) {
        for (const entry of file.entries) {
            for (const s of sentencesOf(entry)) {
                const set = owners.get(s) ?? new Set<string>();
                set.add(`${file.name}/${entry.id}`);
                owners.set(s, set);
            }
        }
    }
    const out: Array<{ file: string; id: string; shared: number }> = [];
    for (const u of unalignedEntries(files)) {
        const entry = files.find(f => f.name === u.file)?.entries.find(e => e.id === u.id);
        if (!entry) continue;
        const key = `${u.file}/${u.id}`;
        let shared = 0;
        for (const s of sentencesOf(entry)) if ([...(owners.get(s) ?? [])].some(k => k !== key)) shared++;
        if (shared >= minShared) out.push({ ...u, shared });
    }
    return out;
}

/** Gruppo di un file ai fini del tetto delle voci non allineabili: `d` per tutti i `dNN`, `n3b` per `n3b-01…` */
export function lotOfFile(name: string): string {
    return /^d\d+$/.test(name) ? 'd' : name.replace(/-\d+$/, '');
}

/** Numero di voci non allineabili per gruppo (`d`, `n1a`, `n1b`…): tutte, oppure (`soloCondivise`) solo quelle con almeno 2 frasi inglesi in comune con un'altra voce */
export function unalignedByLot(files: readonly DescriptionFile[], soloCondivise = false): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const u of soloCondivise ? unalignedWithSharedSentences(files) : unalignedEntries(files)) counts[lotOfFile(u.file)] = (counts[lotOfFile(u.file)] ?? 0) + 1;
    return counts;
}

/**
 * Riscrive in `target` le frasi condivise con la resa del file di priorità più alta (l'ordine più basso) che le ha.
 * Restituisce le voci cambiate (id → nuovo italiano). Non tocca le voci non allineabili né le frasi senza altra resa.
 */
export function alignEntries(target: DescriptionFile, others: readonly DescriptionFile[]): { changed: Record<string, string>; sentences: number } {
    const map = buildSentenceMap([...others.filter(f => f.name !== target.name), target]);
    const changed: Record<string, string> = {};
    let sentences = 0;
    for (const entry of target.entries) {
        const aligned = alignedSentences(entry);
        if (!aligned) continue;
        let touched = false;
        const out = aligned.it.map((it, i) => {
            const en = aligned.en[i];
            // la prima resa della lista (file e voce di ordine più basso) vince; se è la voce stessa, resta com'è
            const winner = en.length >= MIN_SENTENCE_LENGTH ? map.get(en)?.[0] : undefined;
            if (winner && !(winner.file === target.name && winner.id === entry.id) && winner.it !== it) { touched = true; sentences++; return winner.it; }
            return it;
        });
        if (touched) changed[entry.id] = out.join(' ');
    }
    return { changed, sentences };
}

/**
 * Pre-riempimento: per ogni voce NON ancora tradotta di `target`, le frasi inglesi già rese in altri file (`its[i]` è null se la frase non ha una resa).
 * `complete` = tutte le frasi hanno una resa: la voce si può scrivere così com'è.
 */
export function prefillEntries(target: DescriptionFile, others: readonly DescriptionFile[]): Array<{ id: string; sentences: Array<{ en: string; it: string | null }>; complete: boolean }> {
    const map = buildSentenceMap(others.filter(f => f.name !== target.name));
    return target.entries.filter(e => !e.it?.trim()).map(entry => {
        const sentences = splitSentences(entry.en).map(en => ({ en, it: en.length >= MIN_SENTENCE_LENGTH ? (map.get(en)?.[0].it ?? null) : null }));
        return { id: entry.id, sentences, complete: sentences.length > 0 && sentences.every(s => s.it !== null) };
    });
}
