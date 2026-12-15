/**
 * Audit: letture GREZZE di `character.feats` fuori dai lettori che devono vedere tutto.
 *
 * Perche': con Archetipo Gratuito spento i talenti in slot 'archetype' sono inattivi (e anche i figli concessi solo da loro).
 * Chi decide il POSSESSO di un talento (rilevatori `has…`, effetti, azioni, modali di classe) deve passare da
 * `getActiveFeats(character)` (featSlotUsage.ts) o `characterHasFeatId` (featIdMatch.ts), mai da `character.feats` grezzo:
 * una lettura grezza vede il talento inattivo come posseduto (bug gia' visto: strikeMap/hasAgileGrace, ImpulsePanel).
 * La migrazione dei lettori e' a lotti (docs/report/sf2-talenti-attivi.md); questo test impedisce di aggiungerne di nuovi.
 *
 * Cosa cerca: in src/**\/*.ts(x), esclusi i test e i dati grezzi (src/data/pf2e, module, scripts, util), le righe (commenti tolti) con
 *   - `.feats.some|find|filter|includes|every|findIndex|indexOf|map|forEach|reduce|flatMap|flat|slice|sort|at|[i]` (anche `?.`),
 *   - `.feats || []` / `.feats ?? []`,
 *   - `for (… of x.feats)`, alias/spread/argomento (`= x.feats;`, `[...x.feats]`, `f(x.feats)`),
 *   - destructuring `const { feats } = character`.
 * Il confronto e' per FILE: un file con almeno una lettura grezza deve stare in ALLOWED o in PENDING.
 *
 * - ALLOWED: file che per natura devono vedere TUTTE le voci (motore di ricalcolo, pannello talenti che mostra anche gli
 *   inattivi barrati, migrazioni, gestione degli slot…). Ogni riga ha il motivo.
 * - PENDING: file non ancora migrati, con «da migrare (lotto X)». Quando un lotto si unisce e il file non ha piu' letture
 *   grezze, la riga va TOLTA: una riga di PENDING (o di ALLOWED) senza piu' letture grezze rende rosso il test (l'elenco
 *   non invecchia).
 * - Una singola riga di un file migrato che deve restare grezza si segna con il commento `// feats-grezzo: <motivo>` sulla
 *   stessa riga o su quella prima: la riga non conta come lettura (usare con parsimonia; di solito il file va in ALLOWED).
 *   Il marcatore e' accettato solo con un motivo non vuoto.
 *
 * Nota sui falsi positivi: il test non conosce il tipo del ricevente (un `summary.feats` o `plan.feats` di altro tipo viene
 * contato come lettura grezza). In quel caso il file va in ALLOWED con motivo «non e' character.feats: …», oppure la riga
 * si segna con il marcatore.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC_ROOT = join(process.cwd(), 'src');

/** Cartelle di src fuori dallo scan (dati Foundry grezzi e codice legacy escluso da tsconfig; scaffolding degli audit). */
const SKIP_DIRS = new Set([
    join('data', 'pf2e'),
    join('data', 'module'),
    join('data', 'scripts'),
    join('data', 'util'),
    'audit',
    // Helper di test (withArchetypeFeats, le fixture QA): costruiscono personaggi di prova e scrivono `feats` per forza, come i `*.test.ts`, che lo scan salta gia'.
    // Non sono codice dell'app: non vanno elencati in ALLOWED uno per uno (tutta la cartella, ovunque stia sotto src).
    join('utils', '__fixtures__'),
    // Banco di certificazione: costruisce personaggi di prova e confronta i salvataggi così come sono scritti, quindi legge
    // `feats` grezzo di proposito (anche gli aiuti che non si chiamano `*.test.ts`). Non è codice dell'app.
    'certificazione',
]);

// ---------- Elenchi ----------

/**
 * File che DEVONO leggere `character.feats` grezzo. Chiave = percorso relativo a src con `/`.
 */
const ALLOWED: Record<string, string> = {
    // I lettori dei talenti attivi/inattivi: sono loro a fare il filtro.
    'utils/featSlotUsage.ts': 'deve vedere tutto: definisce getActiveFeats / isInactiveArchetypeFeat e il conteggio degli slot',
    'utils/featIdMatch.ts': 'deve vedere tutto: characterHasFeatId applica il filtro dei talenti inattivi',
    'utils/featSlotRows.ts': 'deve vedere tutto: costruisce le righe degli slot (mostra anche gli inattivi barrati)',
    // Motore di ricalcolo e selezioni: ricostruiscono lo stato da zero e gestiscono ogni voce.
    'utils/characterRecalculator.ts': 'deve vedere tutto: ricalcolo da zero, riconcilia e filtra le voci',
    'utils/characterSelections.ts': 'deve vedere tutto: applica le scelte e modifica l\'elenco dei talenti',
    // Pannelli che mostrano anche gli inattivi (barrati).
    'components/desktop/levelSections.ts': 'deve vedere tutto: sezioni di livello, mostra anche gli inattivi barrati',
    'components/desktop/FeatsPanel.tsx': 'deve vedere tutto: pannello talenti, mostra anche gli inattivi barrati',
    'utils/printLevels.ts': 'deve vedere tutto: stampa per livello, mostra anche i talenti pianificati e gli inattivi',
    // Migrazioni e riparazioni dei salvataggi.
    'utils/archetypeDedication.ts': 'deve vedere tutto: migrateFeatIds e gestione delle Dedizioni (riscrive le voci)',
    'utils/featChoiceMigration.ts': 'deve vedere tutto: migrazione delle scelte salvate',
    'utils/designatedItems.ts': 'deve vedere tutto: migrateDesignatedWeaponPicks, migra la scelta salvata di Signature Weapon anche sopra il livello',
    'utils/kineticistPlanMigration.ts': 'deve vedere tutto: migrazione dei piani salvati',
    'utils/featSelection.ts': 'deve vedere tutto: applica/rimuove la selezione di un talento (modifica l\'elenco)',
    'types/character.ts': 'deve vedere tutto: migrateCharacter, ripara le voci dei salvataggi',
    'utils/classChange.ts': 'deve vedere tutto: al cambio classe toglie le voci concesse dalla vecchia classe',
    'utils/customSlotRemoval.ts': 'deve vedere tutto: gestione propria dello slot, rimuove una voce per indice',
    'utils/clearFeatSlotConfirm.ts': 'deve vedere tutto: riepilogo di cio\' che sparisce svuotando uno slot',
    'utils/mobileSheetUpdates.ts': 'deve vedere tutto: aggiorna una voce di talento per indice',
    'components/mobile/MobileCharacterSheet.tsx': 'deve vedere tutto: legge la voce per indice (featEntryIndex) del piano',
    'pages/CharacterSheetPage.tsx': 'deve vedere tutto: aggiunge/sostituisce/rimuove voci negli slot (modifica l\'elenco)',
    // Le letture di scelta e rimozione passate dalla pagina: voce aperta per indice, indici del posto, riga cliccata, voce concessa
    'utils/featActions.ts': 'deve vedere tutto: aggiunge/sostituisce/rimuove voci negli slot (modifica l\'elenco)',
    // Piani e scelte per indice: gli indici puntano a character.feats completo, non all\'elenco filtrato.
    'utils/featPlanChoices.ts': 'deve vedere tutto: scelte del piano indicizzate sulle voci di character.feats',
    'utils/featurePlanChoices.ts': 'deve vedere tutto: scelte del piano indicizzate sulle voci di character.feats',
    'utils/featPlanChoicePreview.ts': 'deve vedere tutto: anteprima delle scelte del piano sul personaggio completo',
    'utils/kineticistPlanChoices.ts': 'deve vedere tutto: scelte del piano del cinetista, indicizzate sulle voci',
    'utils/kineticistJunctionSelection.ts': 'deve vedere tutto: riscrive le voci della giunzione',
    'utils/planRecalc.ts': 'deve vedere tutto: vista del personaggio a un livello di piano (toglie le voci oltre il livello)',
    'utils/characterAtLevel.ts': 'deve vedere tutto: vista del personaggio a un livello (toglie le voci oltre il livello e gli slot esclusi)',
    'utils/animistApparitionCasting.ts': 'deve vedere tutto: vista del personaggio a un livello per il lancio degli spiriti',
    'components/desktop/PlanChoiceSummary.tsx': 'deve vedere tutto: legge la voce del piano per indice (parentId feat-N)',
    // Falsi positivi: non e\' character.feats.
    'components/desktop/PsychicArchetypeModal.tsx': 'non e\' character.feats: `summary.feats` del riepilogo dell\'archetipo',
    'components/desktop/SwashbucklerArchetypeModal.tsx': 'non e\' character.feats: `summary.feats` del riepilogo dell\'archetipo',
    'components/desktop/ThaumaturgeArchetypeModal.tsx': 'non e\' character.feats: `summary.feats` del riepilogo dell\'archetipo',
    'components/desktop/WerecreatureArchetypeModal.tsx': 'non e\' character.feats: `summary.feats` del riepilogo dell\'archetipo',
    // Letture lasciate sul grezzo di proposito dai lotti uniti (report docs/report/sf2-attivi-*.md).
    'utils/clericDomainSystem.ts': 'deve vedere tutto: ensureCloisteredDomainInitiate/ensureWarpriestFeats riscrivono la lista, getDomainInitiateSlots/setDomainInitiateChoice lavorano per indice (sf2-attivi-sistemi)',
    'utils/druidGaps.ts': 'deve vedere tutto: ensureDruidFeatGrants rigenera le voci concesse sulla lista completa, chiave = indice (sf2-attivi-sistemi)',
    'utils/exemplarImmanence.ts': 'deve vedere tutto: ensureExemplarShieldBlock/ensureExemplarLeapFeats passano a ensureGrantedFeats, che riscrive la lista (sf2-attivi-sistemi-b)',
    'utils/customPack.ts': 'deve vedere tutto: collectCustomDefinitionsUsed esporta anche i talenti inattivi; le altre `.feats` sono del pacchetto, non del personaggio (sf2-attivi-sistemi-b)',
    'utils/archetypeDomainFeats.ts': 'deve vedere tutto: resetGodlingOverchargeOnRest azzera una scelta salvata anche sulle copie inattive (sf2-attivi-motore)',
    'utils/alchemicalCraftingFormulas.ts': 'deve vedere tutto: indice nella lista completa (la conferma riscrive per indice); getAlchemicalCraftingFeatIndex salta gia\' gli inattivi (sf2-attivi-mobile)',
    'utils/commanderSimpleFeats.ts': 'deve vedere tutto: ripiego dichiarato in grantLevel e riscrittura della lista concessa (sf2-attivi-integrato)',
    'components/desktop/FeatBrowser.tsx': 'deve vedere tutto: ownedFeatIds e controlli di origine: un talento inattivo resta posseduto per il builder (sf2-attivi-componenti)',
    'hooks/useLevelChangeNotice.ts': 'deve vedere tutto: il cambio di livello conserva tutti i talenti, invariante del builder (sf2-attivi-componenti)',
    'utils/heritageFeatChoices.ts': 'deve vedere tutto: sostituisce/rimuove il talento scelto col retaggio e le voci che concede (riscrive la lista; il talento del retaggio non sta in uno slot archetipo) (sf2-attivi-effetti)',
    'utils/backgroundSkillFeat.ts': 'deve vedere tutto: ensureBackgroundSkillFeat riscrive le voci concesse dal background sulla lista completa (sf2-attivi-motore-2)',
    'utils/classArchetypeDedication.ts': 'deve vedere tutto: ensureClassArchetypeDedication riscrive le Dedizioni concesse dall\'archetipo di classe sulla lista completa (sf2-attivi-motore-2)',
    'utils/rogueGrantedFeats.ts': 'deve vedere tutto: ensureRogueGrantedFeats passa a ensureGrantedFeats, che riscrive la lista; la voce sorgente (Predictive Purchase) e\' un talento di classe (sf2-attivi-motore-2)',
    'utils/runesmithGrantedFeats.ts': 'deve vedere tutto: ensureRunesmithGrantedFeats passa a ensureGrantedFeats, che riscrive la lista (sf2-attivi-motore-2)',
    'utils/specializationGrantedFeats.ts': 'deve vedere tutto: ensureSpecializationGrantedFeats aggiunge le voci concesse alla lista completa (sf2-attivi-motore-2)',
    'utils/secondaryClassGrantedFeats.ts': 'deve vedere tutto: ensureSecondaryClassGrantedFeats riconcilia le voci concesse dalla seconda classe (Classe Doppia) sulla lista completa, come ensureSpecializationGrantedFeats; con la variante spenta le voci restano e sono inattive',
    'utils/__reference__/specs/monk.ts': 'deve vedere tutto: costruisce un personaggio di prova per le specifiche di riferimento (non e\' un test per nome)',
};

/**
 * File con letture grezze ancora da migrare a getActiveFeats / characterHasFeatId. Chiave = percorso relativo a src.
 * Valore = «da migrare (lotto X)» (lotti: docs/report/sf2-talenti-attivi.md).
 */
const PENDING_BY_BATCH: Record<string, string[]> = {
    // lotto 1 (effetti e situazionali): migrato (sf2-attivi-effetti); le letture rimaste grezze sono segnate `// feats-grezzo:` o in ALLOWED
    // lotto 2: finito (sf2-attivi-motore-2: i 27 file del residuo sono migrati, marcati o in ALLOWED)
    // lotti 3, 4a, 4b: chiusi (residui migrati in sf2-attivi-residui: necromancerSimpleFeats, clericReminders/Syncretism/Weapon,
    // druidWildShape, alchemicalFamiliar, alchemistBombs, barbarianFeatEffects, barbarianFuryFeat, exemplarIkons)
    // lotto 4c: altri sistemi di classe e archetipi, fuori dai SimpleFeats e non ancora assegnati a una sessione
    '4c': [
    ],
};

const PENDING: Record<string, string> = {};
for (const [batch, files] of Object.entries(PENDING_BY_BATCH)) {
    for (const rel of files) {
        if (rel in PENDING) throw new Error(`${rel} e' in due lotti di PENDING_BY_BATCH`);
        PENDING[rel] = `da migrare (lotto ${batch})`;
    }
}

// ---------- Scansione ----------

/** Toglie i commenti (// e /* *\/) mantenendo il numero di righe; non tocca `://`. */
export function stripComments(source: string): string {
    return source
        .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))
        .replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
}

const ARRAY_METHODS = 'some|find|filter|includes|every|findIndex|indexOf|map|forEach|reduce|flatMap|flat|slice|sort|at|entries|keys|values';
const READ_PATTERNS: RegExp[] = [
    new RegExp(`\\.feats\\s*\\??\\.(${ARRAY_METHODS})\\b`),
    /\.feats\s*(\?\?|\|\|)\s*\[\s*\]/,
    /\.feats\s*\??\.?\[/,
    /\bof\s+[\w.?()]*\.feats\b/,
    // alias, spread o argomento: `= x.feats;`, `[...x.feats]`, `f(x.feats)`, ma non la chiave di un oggetto (`feats: x.feats,`) ne' lo spread di una
    // variabile locale (`...feats`): serve un carattere di parola PRIMA di `.feats` (`x.feats`, `x?.feats`), non solo punti.
    /(?<!\bfeats\s*:\s*[\w.?]*)(?:=\s*|\.\.\.|\(\s*|,\s*)[\w?.]*\w\??\.feats\s*[;,)\]]/,
    /\{[^}]*\bfeats\b[^}]*\}\s*=\s*\w*(?:character|char)\b/,
];
const MARKER = /feats-grezzo:\s*\S/;

export interface RawRead { line: number; text: string }

/** Le letture grezze di un sorgente (righe 1-based). Una riga marcata `// feats-grezzo: motivo` (o la precedente) non conta. */
export function findRawFeatsReads(source: string): RawRead[] {
    const original = source.split('\n');
    const stripped = stripComments(source).split('\n');
    const reads: RawRead[] = [];
    stripped.forEach((line, i) => {
        if (!line.includes('feats')) return;
        if (!READ_PATTERNS.some(p => p.test(line))) return;
        if (MARKER.test(original[i]) || (i > 0 && MARKER.test(original[i - 1]) && /^\s*\/\//.test(original[i - 1]))) return;
        reads.push({ line: i + 1, text: line.trim() });
    });
    return reads;
}

function walk(dir: string, out: string[]): void {
    for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const rel = relative(SRC_ROOT, full);
        if (statSync(full).isDirectory()) {
            if (SKIP_DIRS.has(rel)) continue;
            walk(full, out);
        } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && !/\.d\.ts$/.test(name)) {
            out.push(rel.split(sep).join('/'));
        }
    }
}

function scanRepo(): Map<string, RawRead[]> {
    const files: string[] = [];
    walk(SRC_ROOT, files);
    const result = new Map<string, RawRead[]>();
    for (const rel of files) {
        const reads = findRawFeatsReads(readFileSync(join(SRC_ROOT, rel), 'utf8'));
        if (reads.length > 0) result.set(rel, reads);
    }
    return result;
}

/** I file con letture grezze che non sono in nessun elenco (= lettura nuova). */
export function unlistedFiles(readFiles: Iterable<string>, allowed: Record<string, string>, pending: Record<string, string>): string[] {
    return [...readFiles].filter(rel => !(rel in allowed) && !(rel in pending)).sort();
}

/** Le righe degli elenchi senza piu' letture grezze (file migrato o sparito): da togliere. */
export function staleEntries(readFiles: ReadonlySet<string>, allowed: Record<string, string>, pending: Record<string, string>): string[] {
    return [...Object.keys(pending), ...Object.keys(allowed)].filter(rel => !readFiles.has(rel)).sort();
}

const repoReads = scanRepo();
const fmt = (rel: string) => `${rel} (${repoReads.get(rel)?.length ?? 0} letture, es. riga ${repoReads.get(rel)?.[0]?.line}: ${repoReads.get(rel)?.[0]?.text.slice(0, 90)})`;

describe('letture grezze di character.feats', () => {
    it('ogni file con una lettura grezza e\' in ALLOWED o in PENDING (lettura nuova = rosso: usa getActiveFeats / characterHasFeatId)', () => {
        const unknown = unlistedFiles(repoReads.keys(), ALLOWED, PENDING);
        expect(
            unknown.map(fmt),
            'Letture grezze di `character.feats` in file non elencati. Per decidere il possesso di un talento usa getActiveFeats(character) '
            + '(utils/featSlotUsage.ts) o characterHasFeatId (utils/featIdMatch.ts): con Archetipo Gratuito spento i talenti in slot archetype sono inattivi. '
            + 'Se il file deve davvero vedere tutto, aggiungilo ad ALLOWED con il motivo; una riga singola si segna con `// feats-grezzo: motivo`.',
        ).toEqual([]);
    });

    it('PENDING e ALLOWED non hanno righe vecchie: un file senza piu\' letture grezze (o sparito) va tolto dall\'elenco', () => {
        const stale = staleEntries(new Set(repoReads.keys()), ALLOWED, PENDING);
        expect(stale, `Righe non piu' vere (nessuna lettura grezza: tolte dall'elenco):\n${stale.join('\n')}`).toEqual([]);
    });

    it('un file non sta in tutti e due gli elenchi', () => {
        const both = Object.keys(PENDING).filter(rel => rel in ALLOWED);
        expect(both).toEqual([]);
    });

    it('ogni riga ha un motivo nel formato richiesto (PENDING «da migrare (lotto X)», ALLOWED «deve vedere tutto: …» o «non e\' character.feats: …»)', () => {
        const badPending = Object.entries(PENDING).filter(([, r]) => !/^da migrare \(lotto [^)]+\)/.test(r)).map(([k]) => k);
        const badAllowed = Object.entries(ALLOWED).filter(([, r]) => !/^(deve vedere tutto|non e' character\.feats): .+/.test(r)).map(([k]) => k);
        expect([...badPending, ...badAllowed]).toEqual([]);
    });
});

describe('scanner (sorgenti finti, nessun file reale toccato)', () => {
    const reads = (src: string) => findRawFeatsReads(src).map(r => r.line);

    it('trova le forme di lettura grezza', () => {
        expect(reads('const x = character.feats.some(f => f.featId === "a");')).toEqual([1]);
        expect(reads('const x = character.feats?.find(f => f.featId === "a");')).toEqual([1]);
        expect(reads('const x = (character.feats || []).filter(f => f.level <= 3);')).toEqual([1]);
        expect(reads('const x = (c.feats ?? []).length;')).toEqual([1]);
        expect(reads('for (const f of character.feats) { use(f); }')).toEqual([1]);
        expect(reads('const feats = character.feats;')).toEqual([1]);
        expect(reads('const all = [...character.feats, extra];')).toEqual([1]);
        expect(reads('return helper(character.feats);')).toEqual([1]);
        expect(reads('const first = character.feats[0];')).toEqual([1]);
        expect(reads('const { feats } = character;')).toEqual([1]);
    });

    it('un sorgente senza letture, o con la lettura filtrata, e\' pulito', () => {
        expect(reads('const x = getActiveFeats(character).some(f => f.featId === "a");')).toEqual([]);
        expect(reads('const x = characterHasFeatId(character, "a");')).toEqual([]);
        expect(reads('return { ...character, feats: next };')).toEqual([]);
        expect(reads('return { ...c, feats: c.feats, level };')).toEqual([]);
        expect(reads('character.feats = next;')).toEqual([]);
    });

    it('lo spread di una variabile locale chiamata `feats` non e\' una lettura grezza, `character.feats` si\' (falso positivo di hasEffectiveFeat(character, ...feats))', () => {
        expect(reads('return hasEffectiveFeat(character, ...feats);')).toEqual([]);
        expect(reads('const all = [...feats, extra];')).toEqual([]);
        expect(reads('f(a, ...feats);')).toEqual([]);
        expect(reads('const next = [...feats];')).toEqual([]);
        // la stessa forma con il ricevente davanti resta una lettura
        expect(reads('return hasEffectiveFeat(character, ...character.feats);')).toEqual([1]);
        expect(reads('const all = [...c.feats, extra];')).toEqual([1]);
        expect(reads('const all = [...c?.feats, extra];')).toEqual([1]);
        expect(reads('f(a, ...character.feats);')).toEqual([1]);
    });

    it('commenti e riga marcata non contano; il marcatore vuoto si', () => {
        expect(reads('// character.feats.some(x)')).toEqual([]);
        expect(reads('/* character.feats.some(x)\n character.feats.find(x) */')).toEqual([]);
        expect(reads('const x = character.feats.some(f => f.slot === "archetype"); // feats-grezzo: conta gli slot')).toEqual([]);
        expect(reads('// feats-grezzo: conta gli slot\nconst x = character.feats.some(f => f.slot === "archetype");')).toEqual([]);
        expect(reads('const x = character.feats.some(f => f.slot === "archetype"); // feats-grezzo:')).toEqual([1]);
    });

    it('una lettura grezza aggiunta in un file non elencato rende rosso il controllo (simulazione su sorgente finto)', () => {
        const fakeRepo = new Map<string, RawRead[]>([
            ['utils/nuovoRilevatore.ts', findRawFeatsReads('export const hasX = (c) => c.feats.some(f => f.featId === "x");')],
            ['utils/featSlotUsage.ts', findRawFeatsReads('const n = character.feats.filter(f => f.slot === "archetype");')],
            ['utils/pulito.ts', findRawFeatsReads('export const hasX = (c) => characterHasFeatId(c, "x");')],
        ]);
        for (const [k, v] of [...fakeRepo]) if (v.length === 0) fakeRepo.delete(k);
        expect(unlistedFiles(fakeRepo.keys(), ALLOWED, PENDING)).toEqual(['utils/nuovoRilevatore.ts']);
    });

    it('una riga di PENDING o ALLOWED senza piu\' letture risulta vecchia (simulazione: file migrato, riga da togliere)', () => {
        const fakePending: Record<string, string> = { 'utils/gia-migrato.ts': 'da migrare (lotto 3)', 'utils/ancora-grezzo.ts': 'da migrare (lotto 3)' };
        const fakeAllowed: Record<string, string> = { 'utils/vecchio-allowed.ts': 'deve vedere tutto: prova' };
        const fakeRepo = new Set<string>(['utils/ancora-grezzo.ts']);
        expect(staleEntries(fakeRepo, fakeAllowed, fakePending)).toEqual(['utils/gia-migrato.ts', 'utils/vecchio-allowed.ts']);
    });

    it('un file migrato (nessuna lettura grezza dopo la migrazione) non e\' elencato come lettura nuova ma la sua riga e\' vecchia', () => {
        const before = findRawFeatsReads('export const hasX = (c) => c.feats.some(f => f.featId === "x");');
        const after = findRawFeatsReads('export const hasX = (c) => characterHasFeatId(c, "x");');
        expect(before.length).toBe(1);
        expect(after.length).toBe(0);
        const pending = { 'utils/migrando.ts': 'da migrare (lotto 3)' };
        expect(unlistedFiles(['utils/migrando.ts'], {}, pending)).toEqual([]);
        expect(staleEntries(new Set<string>(), {}, pending)).toEqual(['utils/migrando.ts']);
    });
});
