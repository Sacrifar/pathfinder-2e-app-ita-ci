import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { stripComments } from './stripComments.testhelper';

/**
 * Controllo automatico: nessuna scrittura su localStorage/sessionStorage fuori da `safeSetItem` (utils/safeStorage.ts), salvo un
 * elenco chiuso di eccezioni motivate. `safeSetItem` e' il wrapper che gestisce la quota piena e fa comparire l'avviso di errore di
 * salvataggio (StorageErrorNotice): una scrittura diretta lo salta e il dato si perde in silenzio (schema ripetuto nella fase
 * «Seguiti finali»: 5 regressioni di persistenza).
 *
 * Cosa cerca (in sorgenti `.ts`/`.tsx`, test esclusi, commenti ignorati): qualunque `.setItem` (anche su uno storage passato come
 * parametro: `storage.setItem`, `store?.setItem`), l'accesso `['setItem']`, le scritture per indice o per proprieta' su
 * `localStorage`/`sessionStorage` e la destrutturazione di `setItem`.
 *
 * Come si aggiunge una scrittura nuova: se e' un dato che l'utente non vuole perdere, usa `safeSetItem` (nessuna eccezione da
 * scrivere). Se e' davvero una comodita' (tab ricordata, pannello aperto) e il `try/catch` la ignora, aggiungi una eccezione di
 * tipo 'comodita'' con il motivo. Le scritture critiche non ancora corrette stanno qui con tipo 'DA-CORREGGERE' (motivo che inizia con
 * «DA CORREGGERE Bnnn»): chi le corregge toglie la riga e il test continua a passare.
 */

type ExceptionKind = 'wrapper' | 'comodita' | 'gestione-propria' | 'legacy' | 'DA-CORREGGERE';

interface StorageWriteException {
    /** Percorso relativo a `src`, con `/`. */
    file: string;
    /** Testo che la riga trovata deve contenere (distingue piu' scritture dello stesso file). */
    contains: string;
    /** Numero ESATTO di righe attese per questa eccezione: una scrittura in piu' nello stesso file fa fallire il test. */
    count: number;
    kind: ExceptionKind;
    reason: string;
}

const EXCEPTIONS: StorageWriteException[] = [
    // --- Il wrapper stesso
    { file: 'utils/safeStorage.ts', contains: 'localStorage.setItem(key, value)', count: 2, kind: 'wrapper', reason: 'e\' il wrapper: qui la scrittura vera (safeSetItem, con try/catch, store degli errori e avviso) e setItemNoRetry (stessa scrittura senza store, per chi torna allo stato di prima).' },

    // --- Archivio dei personaggi: ha un proprio store degli errori (setSaveError / hasStorageSaveError) e un proprio avviso
    { file: 'utils/characterStorage.ts', contains: 'CHARACTERS_STORAGE_KEY', count: 1, kind: 'gestione-propria', reason: 'writeToStorage: errore quota/non disponibile in setSaveError, cache e flag dirty conservati per il retry, avviso StorageErrorNotice.' },
    { file: 'services/authHint.ts', contains: 'AUTH_HINT_KEY, loggedIn', count: 1, kind: 'comodita', reason: 'promemoria «collegato / non collegato» che decide se scaricare Firebase all\'avvio (avvio leggero): try/catch, se la scrittura fallisce si toglie la chiave e Firebase si scarica a ogni avvio come prima; dato ricostruibile da Firebase Auth.' },
    { file: 'services/authHint.ts', contains: 'AUTH_UID_KEY, uid', count: 1, kind: 'comodita', reason: 'uid dell\'ultimo utente collegato, per sapere se i tiri in coda sono pubblicabili senza scaricare Firebase; stesso try/catch del promemoria, ricostruibile da Firebase Auth.' },
    { file: 'utils/chunkRecovery.ts', contains: 'storage.setItem(CHUNK_RELOAD_KEY, String(now))', count: 1, kind: 'gestione-propria', reason: 'sessionStorage: guardia dell\'unico ricaricamento automatico quando un chunk manca dopo un deploy (lotto H9); in try/catch, se la scrittura fallisce non si ricarica e compare l\'avviso «Ricarica» (niente cicli di ricarica).' },
    { file: 'utils/bootstrapRetry.ts', contains: 'storage.setItem(key, String(now))', count: 1, kind: 'gestione-propria', reason: 'sessionStorage: guardia della ricarica automatica quando manca il chunk di bootstrap dopo un deploy; in try/catch, se la scrittura fallisce non si ricarica e compare il messaggio di errore (niente cicli di ricarica).' },

    // --- Comodita': preferenze di interfaccia in try/catch che ignorano l'errore (la scelta vale per la visita, nessun dato perso)
    { file: 'components/desktop/DesktopCharacterLayout.tsx', contains: 'pf2e-plan-visible', count: 1, kind: 'comodita', reason: 'pannello piano visibile/nascosto; try/catch, si perde solo la preferenza.' },
    { file: 'components/desktop/SheetInitiativePanel.tsx', contains: 'pf2e-sheet-init-min', count: 1, kind: 'comodita', reason: 'pannello iniziativa ridotto/aperto; try/catch, si perde solo la preferenza.' },
    { file: 'components/desktop/SheetInitiativePanel.tsx', contains: 'POSITION_KEY', count: 1, kind: 'comodita', reason: 'posizione del pannello iniziativa; try/catch, dura fino alla ricarica.' },
    { file: 'hooks/useLanguage.tsx', contains: "setItem('pf2e-language'", count: 2, kind: 'comodita', reason: 'lingua scelta: il cambio vale comunque per la sessione (try/catch); il flusso di ricarica scrive di nuovo e aspetta flushAllSaves + errori custom prima di ricaricare.' },
    { file: 'services/creatureSearch.ts', contains: 'CREATURE_BROWSER_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'ultimi filtri/ricerca del bestiario; ritorna false in try/catch, la pagina funziona lo stesso.' },
    { file: 'utils/gmCombatStrip.ts', contains: 'STRIP_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'pannello aperto della striscia combattimento GM; try/catch.' },
    { file: 'utils/gmFollowTurn.ts', contains: 'FOLLOW_TURN_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'interruttore «segui il turno» del GM; try/catch.' },
    { file: 'utils/gmMobileView.ts', contains: 'GM_MOBILE_VIEW_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'tab ricordata nella vista mobile del GM; try/catch.' },
    { file: 'utils/gmRollsLog.ts', contains: 'ROLLS_OPEN_KEY', count: 1, kind: 'comodita', reason: 'registro dei tiri aperto/chiuso; try/catch.' },
    { file: 'utils/gmStatSections.ts', contains: 'STAT_SECTIONS_KEY', count: 1, kind: 'comodita', reason: 'sezioni aperte della scheda mostro; try/catch.' },
    { file: 'utils/gmTrackerColumns.ts', contains: 'TRACKER_COLUMNS_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'colonne nascoste del tracker GM (preferenza del dispositivo); try/catch, ritorna false.' },
    { file: 'utils/sidebarCollapse.ts', contains: 'SIDEBAR_COLLAPSED_KEY', count: 1, kind: 'comodita', reason: 'barra laterale chiusa/aperta; try/catch.' },
    { file: 'utils/monsterConditionRolls.ts', contains: 'IGNORED_STORAGE_KEY', count: 1, kind: 'comodita', reason: 'sessionStorage: scelte del GM per la durata della visita; try/catch.' },
    { file: 'services/gmEncounterLibrary.ts', contains: 'GM_ENCOUNTER_OWNER_KEY', count: 1, kind: 'comodita', reason: 'proprietario (uid) dell\'archivio locale incontri: serve solo a riconoscere un cambio account; try/catch, senza resta la sessione.' },
    { file: 'services/gmSessionCharacterParty.ts', contains: 'KEY, JSON.stringify(party)', count: 1, kind: 'comodita', reason: 'valori del gruppo di personaggi in sessione GM, ricostruiti dalla sessione; try/catch.' },
    { file: 'services/gmSessionCharacterParty.ts', contains: 'hazardsKey(sessionCode)', count: 1, kind: 'comodita', reason: 'pericoli del tracker per sessione, durano quanto la sessione; try/catch.' },

    { file: 'utils/sessionMemberStorage.ts', contains: 'area().setItem(key, value)', count: 1, kind: 'comodita', reason: 'makeSlot (usato da sessionStorageSlot in localStorage e da tabStorageSlot in sessionStorage per i tiri in attesa dei dadi 3D, R3a) (sessione attiva, membro locale, ultimo codice di sessione; B606): try/catch, con la quota piena il valore resta in memoria e la sessione continua; dati ricostruibili (si rientra in sessione), niente avviso. La coda dei tiri passa da safeSetItem.' },

    { file: 'utils/turnEffects.ts', contains: 'storage.setItem(storageKey, mark)', count: 1, kind: 'comodita', reason: 'claimTurnMark (segni anti-duplicato del turno, storage passato come parametro): try/catch, con la quota piena il segno resta in memoria per la visita; nessun dato dell\'utente perso, niente avviso (B608).' },


    // --- DA CORREGGERE: scritture di dati che non passano dal wrapper (le corregge un altro delegato; non toccare qui)
];

/**
 * Cartelle di `src` non scansionate: codice legacy di Foundry escluso da tsconfig (`data/module`, `data/scripts`, `data/util`:
 * non compilato, non entra nell'app; contiene per esempio il macro `xp/dialog.ts` che scrive su localStorage) e dati JSON.
 */
const SKIP_PATHS = new Set(['data/module', 'data/scripts', 'data/util', 'data/pf2e', 'data/custom-items']);

const SRC_DIR = path.resolve(__dirname, '..');

function listSources(dir: string, rel = ''): string[] {
    const out: string[] = [];
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const relPath = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            if (entry.name === 'node_modules' || SKIP_PATHS.has(relPath)) continue;
            out.push(...listSources(path.join(dir, entry.name), relPath));
        } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.test\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
            out.push(relPath);
        }
    }
    return out;
}

const WRITE_PATTERNS: RegExp[] = [
    /\.\s*setItem\b/,
    /\[\s*['"`]setItem['"`]\s*\]/,
    /\b(?:local|session)Storage\s*\[/,
    /\b(?:local|session)Storage\s*\.\s*(?!getItem\b|removeItem\b|clear\b|key\b|length\b)\w+\s*=(?!=)/,
    /\{[^}]*\bsetItem\b[^}]*\}\s*=\s*(?:window\.|globalThis\.)?(?:local|session)Storage/,
];

interface StorageWriteHit { line: number; text: string }

function findStorageWrites(source: string): StorageWriteHit[] {
    const hits: StorageWriteHit[] = [];
    stripComments(source).split('\n').forEach((text, index) => {
        if (WRITE_PATTERNS.some((pattern) => pattern.test(text))) hits.push({ line: index + 1, text: text.trim() });
    });
    return hits;
}

describe('findStorageWrites (il rilevatore)', () => {
    it('trova le scritture dirette, anche con alias o storage passato come parametro', () => {
        expect(findStorageWrites("localStorage.setItem('k', 'v');")).toHaveLength(1);
        expect(findStorageWrites("window.localStorage.setItem('k', 'v');")).toHaveLength(1);
        expect(findStorageWrites("sessionStorage.setItem('k', 'v');")).toHaveLength(1);
        expect(findStorageWrites("store?.setItem('k', 'v');")).toHaveLength(1);
        expect(findStorageWrites("storage.setItem(KEY, value)")).toHaveLength(1);
        expect(findStorageWrites("localStorage['k'] = 'v';")).toHaveLength(1);
        expect(findStorageWrites("localStorage.k = 'v';")).toHaveLength(1);
        expect(findStorageWrites("localStorage['setItem']('k', 'v');")).toHaveLength(1);
        expect(findStorageWrites("const { setItem } = localStorage;")).toHaveLength(1);
    });

    it('ignora commenti, letture, rimozioni e usi del wrapper', () => {
        expect(findStorageWrites("// localStorage.setItem('k', 'v')")).toHaveLength(0);
        expect(findStorageWrites("/** `localStorage.setItem` che non lancia */\nconst a = 1;")).toHaveLength(0);
        expect(findStorageWrites("try { x(); } catch { /* localStorage.setItem non riuscito */ }")).toHaveLength(0);
        expect(findStorageWrites("localStorage.getItem('k'); localStorage.removeItem('k');")).toHaveLength(0);
        expect(findStorageWrites("safeSetItem('k', 'v');")).toHaveLength(0);
        expect(findStorageWrites("type S = Pick<Storage, 'getItem' | 'setItem'>;")).toHaveLength(0);
        expect(findStorageWrites("if (localStorage.length === 0) {}")).toHaveLength(0);
    });

    it('«/*» dentro un commento di riga o una stringa non apre un commento: il codice dopo resta visibile', () => {
        const write = "localStorage.setItem('k', 'v');";
        for (const before of ['// src/data/** resta in cache', 'x(); // vedi src/**/*.ts', "const accept = 'image/*';", 'const glob = "src/**";', 'const g = `src/**`;', "const s = 'l\\'uso /*';"]) {
            expect(findStorageWrites(`${before}\n${write}\n/** fine */`), before).toEqual([{ line: 2, text: write }]);
        }
        // ...e i commenti veri continuano a sparire, anche con dentro apici, «//» o un altro «/*»
        for (const comment of [`/* l'uso\n ${write}\n*/`, `/* // ${write}\n${write} */`, `/* /* ${write} */`, `x(); /* ${write} */`, `{/* ${write} */}`, `// */ ${write}`]) {
            expect(findStorageWrites(comment), comment).toEqual([]);
        }
        expect(findStorageWrites(`/* a */ ${write} /* b */`)).toEqual([{ line: 1, text: write }]);
    });

    it('riporta il numero di riga corretto dopo un commento di blocco su piu\' righe', () => {
        const hits = findStorageWrites("/*\n comment\n*/\nlocalStorage.setItem('k', 'v');");
        expect(hits).toEqual([{ line: 4, text: "localStorage.setItem('k', 'v');" }]);
    });
});

describe('scritture su localStorage/sessionStorage fuori da safeSetItem', () => {
    const found = new Map<string, StorageWriteHit[]>();
    for (const file of listSources(SRC_DIR)) {
        const hits = findStorageWrites(readFileSync(path.join(SRC_DIR, file), 'utf8'));
        if (hits.length > 0) found.set(file, hits);
    }

    it('ogni scrittura trovata e\' coperta da una eccezione motivata, con il numero esatto di righe', () => {
        const problems: string[] = [];
        const covered = new Map<StorageWriteException, number>();
        for (const [file, hits] of found) {
            for (const hit of hits) {
                const match = EXCEPTIONS.find((e) => e.file === file && hit.text.includes(e.contains));
                if (!match) {
                    problems.push(`${file}:${hit.line}  scrittura fuori da safeSetItem e fuori dall'elenco: ${hit.text.slice(0, 120)}`);
                    continue;
                }
                covered.set(match, (covered.get(match) ?? 0) + 1);
            }
        }
        for (const exception of EXCEPTIONS) {
            const n = covered.get(exception) ?? 0;
            if (n !== exception.count) {
                problems.push(`${exception.file}  eccezione «${exception.contains}»: attese ${exception.count} righe, trovate ${n} (eccezione obsoleta o scrittura in piu')`);
            }
        }
        expect(problems, [
            'Scritture dirette sullo storage: usa safeSetItem (utils/safeStorage.ts) oppure, solo per una comodita\' in try/catch, aggiungi una eccezione motivata in questo test.',
            ...problems,
        ].join('\n')).toEqual([]);
    });

    it('le eccezioni sono motivate: il tipo DA-CORREGGERE porta «DA CORREGGERE Bnnn», le altre una ragione scritta', () => {
        for (const exception of EXCEPTIONS) {
            expect(exception.reason.length, `${exception.file} «${exception.contains}»`).toBeGreaterThan(20);
            if (exception.kind === 'DA-CORREGGERE') expect(exception.reason.startsWith('DA CORREGGERE B')).toBe(true);
            else expect(exception.reason.includes('DA CORREGGERE')).toBe(false);
        }
    });

    it('nessuna eccezione punta a un file che non esiste piu\' o non contiene piu\' scritture', () => {
        const missing = EXCEPTIONS.filter((e) => !found.has(e.file)).map((e) => e.file);
        expect(missing).toEqual([]);
    });
});

// B608 correttivo: le code cloud in sospeso (cancellazioni e salvataggi da ritentare) sono deltas fusi con lo storage del momento
// (characterStorage.ts): un lettore o scrittore diretto vedrebbe lo storage senza i deltas non ancora scritti, o li sovrascriverebbe.
const PENDING_QUEUE_KEY_LITERALS = /['"`]pf2e-pending-(?:deletes|saves)['"`]/;
const PENDING_QUEUE_KEY_NAMES = /\b(?:PENDING_DELETES_KEY|PENDING_SAVES_KEY)\b/;

// Eccezione stretta: storageFailureText.ts usa le costanti solo come chiave della mappa chiave→categoria dell'avviso «modifiche non
// salvate» (nessun accesso allo storage). Per quel file sono ammesse solo la riga di import e le chiavi computate `[COSTANTE]: 'categoria'`;
// qualunque altro uso (getItem, letterale, ...) resta un errore.
const PENDING_QUEUE_MAP_ONLY_FILES = new Set(['utils/storageFailureText.ts']);
const PENDING_QUEUE_MAP_ONLY_LINE = /^\s*(?:import\s*\{[^}]*\}\s*from\s*'\.\/characterStorage';|\[(?:PENDING_DELETES_KEY|PENDING_SAVES_KEY)\]:\s*'\w+',?)\s*$/;

describe('code cloud in sospeso solo da characterStorage (B608)', () => {
    it('l\'eccezione per la mappa dell\'avviso ammette solo import e chiave computata, non un accesso allo storage', () => {
        expect(PENDING_QUEUE_MAP_ONLY_LINE.test("import { PENDING_DELETES_KEY, PENDING_SAVES_KEY } from './characterStorage';")).toBe(true);
        expect(PENDING_QUEUE_MAP_ONLY_LINE.test("    [PENDING_SAVES_KEY]: 'characterSaves',")).toBe(true);
        expect(PENDING_QUEUE_MAP_ONLY_LINE.test('    localStorage.getItem(PENDING_SAVES_KEY);')).toBe(false);
        expect(PENDING_QUEUE_MAP_ONLY_LINE.test("    localStorage.getItem('pf2e-pending-saves');")).toBe(false);
    });

    it('il rilevatore riconosce chiave letterale e costante, e ignora i commenti', () => {
        expect(PENDING_QUEUE_KEY_LITERALS.test("localStorage.getItem('pf2e-pending-deletes')")).toBe(true);
        expect(PENDING_QUEUE_KEY_NAMES.test('localStorage.getItem(PENDING_SAVES_KEY)')).toBe(true);
        expect(stripComments("// localStorage.getItem('pf2e-pending-saves')")).not.toMatch(PENDING_QUEUE_KEY_LITERALS);
    });

    it('nessun file di produzione usa le chiavi delle code fuori da characterStorage.ts', () => {
        const hits: string[] = [];
        for (const file of listSources(SRC_DIR)) {
            if (file === 'utils/characterStorage.ts') continue;
            const lines = stripComments(readFileSync(path.join(SRC_DIR, file), 'utf8')).split('\n');
            lines.forEach((line, index) => {
                if (!PENDING_QUEUE_KEY_LITERALS.test(line) && !PENDING_QUEUE_KEY_NAMES.test(line)) return;
                if (PENDING_QUEUE_MAP_ONLY_FILES.has(file) && PENDING_QUEUE_MAP_ONLY_LINE.test(line)) return;
                hits.push(`${file}:${index + 1}`);
            });
        }
        expect(hits, 'Usa getPendingDeletes/addPendingDelete/... di characterStorage.ts: niente accesso diretto alle chiavi delle code.').toEqual([]);
    });
});

// B606 correttivo: le chiavi di sessione hanno una copia in memoria (sessionStorageSlot) che vale piu' dello storage quando la quota e' piena:
// un lettore diretto di localStorage vedrebbe il valore vecchio (es. il personaggio di un ingresso precedente). Si legge solo dallo slot.
//
// Il rilevatore non guarda solo la riga: una costante locale (o importata, anche con alias) che vale una chiave di sessione e' una chiave
// di sessione (`const K = 'pf2e-session-member'; localStorage.getItem(K)`). Si raccolgono gli identificatori che valgono le chiavi (dichiarati
// nel file, o esportati da un altro file del repo e quindi importabili) e si segnala ogni `…getItem|removeItem|setItem(<chiave o identificatore>`,
// su qualunque ricevitore (storage passato come parametro, alias di localStorage, wrapper come safeSetItem). Nessun file e' escluso per intero:
// lo slot (`sessionMemberStorage.ts`) passa la chiave come parametro `key`, che non vale una chiave, e `sessionCharacter.ts` non legge lo storage.
const SESSION_KEY_VALUE = String.raw`['"\`]pf2e-(?:active-session|session-member|last-session-code)['"\`]`;
const SESSION_KEY_LITERAL = new RegExp(SESSION_KEY_VALUE);
/** `[export] const|let|var NOME [: tipo] = <chiave tra apici | altro identificatore> [as const]` */
const KEY_DECLARATION = new RegExp(String.raw`(\bexport\s+)?\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*(?::[^=;]+)?=\s*(${SESSION_KEY_VALUE}|[A-Za-z_$][\w$]*)\s*(?:as\s+const\s*)?(?=[;,\n])`, 'g');
const IMPORT_SPECIFIERS = /\bimport\s*(?:type\s*)?\{([^}]*)\}\s*from/g;
const STORAGE_CALL = /\b\w*(?:get|remove|set)Item\w*\s*(?:\?\.)?\s*(?:<[^>]*>)?\(\s*([^,)]*)/gi;
/** Qualunque chiamata `nome(argomenti)` senza parentesi annidate negli argomenti (la piu' interna di una catena). Anche `nome?.(…)`. */
const ANY_CALL = /(?<![\w$.])((?:[A-Za-z_$][\w$]*\s*(?:\?\.|\.)\s*)*[A-Za-z_$][\w$]*)\s*(?:\?\.)?\s*(?:<[^<>()]*>)?\(([^()]*)\)/g;
const NOT_CALLS = new Set(['if', 'while', 'for', 'switch', 'catch', 'function', 'return', 'typeof', 'void', 'await']);
/** Ri-esportazioni `export { A as B } [from '…']`. */
const EXPORT_SPECIFIERS = /\bexport\s*(?:type\s*)?\{([^}]*)\}/g;

interface KeyDeclaration { name: string; value: string; exported: boolean }

function collectKeyDeclarations(source: string): KeyDeclaration[] {
    return [...stripComments(source).matchAll(KEY_DECLARATION)].map((m) => ({ exported: Boolean(m[1]), name: m[2], value: m[3] }));
}

/** Estende `names` con le dichiarazioni il cui valore e' una chiave o un nome gia' noto (punto fisso: gli alias di alias). */
function growKeyNames(names: Set<string>, declarations: KeyDeclaration[]): void {
    let changed = true;
    while (changed) {
        changed = false;
        for (const d of declarations) {
            if (names.has(d.name)) continue;
            if (SESSION_KEY_LITERAL.test(d.value) || names.has(d.value)) { names.add(d.name); changed = true; }
        }
    }
}

/** Nomi esportati da un file del repo che valgono una chiave di sessione (anche per alias di alias), sull'insieme dei sorgenti. */
function collectExportedKeyNames(sources: string[]): Set<string> {
    const exported = new Set<string>();
    const declarations = sources.flatMap((source) => collectKeyDeclarations(source).filter((d) => d.exported));
    growKeyNames(exported, declarations);
    // `export { K as X } [from '…']`: l'alias esportato vale la chiave (punto fisso, anche tra file)
    const aliases = sources.flatMap((source) => [...stripComments(source).matchAll(EXPORT_SPECIFIERS)].flatMap((m) => m[1].split(',')))
        .map((specifier) => specifier.replace(/^\s*type\s+/, '').split(/\s+as\s+/).map((part) => part.trim()))
        .filter((parts) => parts.length === 2 && parts[0] && parts[1]);
    let changed = true;
    while (changed) {
        changed = false;
        for (const [original, alias] of aliases) {
            if (exported.has(original) && !exported.has(alias)) { exported.add(alias); changed = true; }
        }
    }
    return exported;
}

/** I nomi che valgono una chiave di sessione dentro un file: quelli esportati dal repo, gli import con alias, le costanti locali. */
function keyNamesInFile(source: string, exportedKeyNames: ReadonlySet<string>): Set<string> {
    const code = stripComments(source);
    const names = new Set(exportedKeyNames);
    for (const m of code.matchAll(IMPORT_SPECIFIERS)) {
        for (const specifier of m[1].split(',')) {
            const [imported, local] = specifier.replace(/^\s*type\s+/, '').split(/\s+as\s+/).map((part) => part.trim());
            if (local && names.has(imported)) names.add(local); // `import { SESSION_MEMBER_KEY as K }`
        }
    }
    growKeyNames(names, collectKeyDeclarations(source));
    return names;
}

function isSessionKeyArgument(argument: string, names: ReadonlySet<string>): boolean {
    return SESSION_KEY_LITERAL.test(argument) || (argument.match(/[A-Za-z_$][\w$]*/g) ?? []).some((token) => names.has(token));
}

/**
 * Ogni chiamata (qualunque funzione, non solo get/set/removeItem) che riceve come argomento una chiave di sessione: `readJson(SESSION_MEMBER_KEY)`,
 * `sessionStorageSlot(K)`. Le chiamate di controllo (`if (…)`) non contano. `callee` e' il nome come scritto (`store.readJson`).
 */
function findSessionKeyCalls(source: string, exportedKeyNames: ReadonlySet<string>): { line: number; callee: string; argument: string }[] {
    const code = stripComments(source);
    const names = keyNamesInFile(source, exportedKeyNames);
    const calls: { line: number; callee: string; argument: string }[] = [];
    for (const m of code.matchAll(ANY_CALL)) {
        const callee = m[1].replace(/\s+/g, '');
        if (NOT_CALLS.has(callee) || !isSessionKeyArgument(m[2], names)) continue;
        calls.push({ line: code.slice(0, m.index).split('\n').length, callee, argument: m[2].trim() });
    }
    return calls;
}

/** Creazioni di uno slot per una chiave di sessione (`sessionStorageSlot(<chiave>)`): invariante «un solo slot per chiave», solo in sessionMemberStorage.ts. */
function findSessionSlotCreations(source: string, exportedKeyNames: ReadonlySet<string>): { line: number; argument: string }[] {
    return findSessionKeyCalls(source, exportedKeyNames)
        .filter((call) => /(?:^|\.)sessionStorageSlot$/.test(call.callee))
        .map(({ line, argument }) => ({ line, argument }));
}

/**
 * Chiamate con una chiave di sessione permesse fuori dallo slot: (file, funzione) con la ragione. Con `argument` vale solo per quella chiave,
 * una volta sola, ed e' l'unica forma che permette anche un accesso allo storage.
 */
interface SessionKeyCallException { file: string; callee: string; argument?: string; reason: string }
const SESSION_KEY_CALL_EXCEPTIONS: SessionKeyCallException[] = [
    { file: 'utils/sessionMemberStorage.ts', callee: 'sessionStorageSlot', reason: 'e\' il file che crea gli slot: un solo slot per chiave (controllato a parte)' },
    { file: 'testSetup.ts', callee: 'storage.removeItem', argument: "'pf2e-active-session'", reason: 'preparazione delle prove, non entra nell\'app: dopo ogni prova toglie la sessione salvata senza importare lo slot, che falserebbe i vi.mock dei file' },
];

/** Righe degli accessi allo storage permessi in un file: solo eccezioni con `argument`, trovate una volta sola (due volte = nessuna permessa). */
function allowedAccessLines(file: string, source: string, exportedKeyNames: ReadonlySet<string>, exceptions = SESSION_KEY_CALL_EXCEPTIONS): number[] {
    const calls = findSessionKeyCalls(source, exportedKeyNames);
    return exceptions.filter((e) => e.file === file && e.argument).flatMap((e) => {
        const lines = calls.filter((c) => c.callee === e.callee && c.argument === e.argument).map((c) => c.line);
        return lines.length === 1 ? lines : [];
    });
}

/** Righe (1-based) con una lettura/rimozione/scrittura dello storage che usa una chiave di sessione, direttamente o per identificatore. */
function findSessionKeyAccesses(source: string, exportedKeyNames: ReadonlySet<string>): number[] {
    const code = stripComments(source);
    const names = keyNamesInFile(source, exportedKeyNames);
    const lines: number[] = [];
    for (const m of code.matchAll(STORAGE_CALL)) {
        if (isSessionKeyArgument(m[1], names)) lines.push(code.slice(0, m.index).split('\n').length);
    }
    return lines;
}

describe('findSessionKeyAccesses (il rilevatore delle chiavi di sessione)', () => {
    const known = new Set(['ACTIVE_SESSION_KEY', 'SESSION_MEMBER_KEY', 'LAST_SESSION_CODE_KEY']);

    it('segnala la stringa della chiave, il nome noto e una costante locale che vale la chiave', () => {
        expect(findSessionKeyAccesses("localStorage.getItem('pf2e-session-member');", known)).toEqual([1]);
        expect(findSessionKeyAccesses('localStorage.removeItem(ACTIVE_SESSION_KEY);', known)).toEqual([1]);
        expect(findSessionKeyAccesses("const K = 'pf2e-session-member'; localStorage.getItem(K);", known)).toEqual([1]);
        expect(findSessionKeyAccesses("const K='pf2e-session-member';\nlocalStorage.getItem(K)", new Set())).toEqual([2]);
        expect(findSessionKeyAccesses("export const KEY: string = \"pf2e-active-session\" as const;\nsessionStorage.setItem(KEY, 'x');", new Set())).toEqual([2]);
    });

    it('segnala alias di alias, import con alias e chiamata su piu\' righe', () => {
        expect(findSessionKeyAccesses("const A = 'pf2e-last-session-code';\nconst B = A;\nlocalStorage.getItem(B);", new Set())).toEqual([3]);
        expect(findSessionKeyAccesses("import { SESSION_MEMBER_KEY as K } from './sessionCharacter';\nlocalStorage.getItem(K);", known)).toEqual([2]);
        expect(findSessionKeyAccesses("import { SESSION_MEMBER_KEY as K } from './sessionCharacter';\nconst storage = localStorage;\nstorage.getItem(\n    K\n);", known)).toEqual([3]);
        expect(findSessionKeyAccesses('localStorage.getItem(`${ACTIVE_SESSION_KEY}`);', known)).toEqual([1]);
    });

    it('segnala anche i wrapper e uno storage passato come parametro', () => {
        expect(findSessionKeyAccesses("safeSetItem('pf2e-active-session', value);", known)).toEqual([1]);
        expect(findSessionKeyAccesses('store?.setItem(SESSION_MEMBER_KEY, value);', known)).toEqual([1]);
    });

    it('non segnala altre chiavi, lo slot, commenti e import di nomi che non sono chiavi', () => {
        expect(findSessionKeyAccesses("localStorage.getItem('pf2e-characters');", known)).toEqual([]);
        expect(findSessionKeyAccesses("const K = 'pf2e-characters'; localStorage.getItem(K);", known)).toEqual([]);
        expect(findSessionKeyAccesses('const slot = sessionStorageSlot(SESSION_MEMBER_KEY);', known)).toEqual([]);
        expect(findSessionKeyAccesses('try { return localStorage.getItem(key); } catch { return null; }', known)).toEqual([]);
        expect(findSessionKeyAccesses("// localStorage.getItem('pf2e-session-member')\n/* localStorage.getItem(ACTIVE_SESSION_KEY) */", known)).toEqual([]);
        expect(findSessionKeyAccesses("import { FOO as K } from './x';\nlocalStorage.getItem(K);", known)).toEqual([]);
    });
});

describe('findSessionKeyAccesses: forme rare', () => {
    const known = new Set(['ACTIVE_SESSION_KEY', 'SESSION_MEMBER_KEY', 'LAST_SESSION_CODE_KEY']);

    it('segnala la chiamata opzionale `getItem?.(K)`', () => {
        expect(findSessionKeyAccesses('store.getItem?.(SESSION_MEMBER_KEY);', known)).toEqual([1]);
        expect(findSessionKeyAccesses("store?.getItem?.('pf2e-active-session');", known)).toEqual([1]);
    });

    it('un « // » dentro una stringa non e\' un commento: la chiamata dopo resta visibile', () => {
        expect(findSessionKeyAccesses("const url = 'a // b'; localStorage.getItem(ACTIVE_SESSION_KEY);", known)).toEqual([1]);
        expect(findSessionKeyAccesses("log(\"x // y\"); localStorage.getItem('pf2e-session-member');", known)).toEqual([1]);
        // ...e un vero commento di riga continua a essere tolto
        expect(findSessionKeyAccesses("const a = 1; // localStorage.getItem(ACTIVE_SESSION_KEY)", known)).toEqual([]);
    });

    it('le ri-esportazioni con alias estendono i nomi che valgono una chiave (anche a catena tra file)', () => {
        const origin = "export const SESSION_MEMBER_KEY = 'pf2e-session-member';";
        const reexport = "export { SESSION_MEMBER_KEY as MEMBER_KEY } from './origin';";
        const chain = "export { MEMBER_KEY as MK } from './reexport';";
        const names = collectExportedKeyNames([origin, reexport, chain]);
        expect([...names].sort()).toEqual(['MEMBER_KEY', 'MK', 'SESSION_MEMBER_KEY']);
        expect(findSessionKeyAccesses('localStorage.getItem(MK);', names)).toEqual([1]);
        expect(collectExportedKeyNames(["export const OTHER = 'x';", "export { OTHER as O2 };"]).size).toBe(0);
    });
});

describe('findSessionKeyCalls / findSessionSlotCreations (qualunque chiamata con una chiave di sessione)', () => {
    const known = new Set(['ACTIVE_SESSION_KEY', 'SESSION_MEMBER_KEY', 'LAST_SESSION_CODE_KEY']);

    it('segnala un secondo slot per la stessa chiave in un file qualunque', () => {
        const fake = "import { SESSION_MEMBER_KEY } from './sessionCharacter';\nconst mine = sessionStorageSlot(SESSION_MEMBER_KEY);";
        expect(findSessionSlotCreations(fake, known)).toEqual([{ line: 2, argument: 'SESSION_MEMBER_KEY' }]);
        expect(findSessionSlotCreations("const s = sessionStorageSlot('pf2e-active-session');", known)).toHaveLength(1);
        expect(findSessionSlotCreations("const K = 'pf2e-last-session-code'; const s = slots.sessionStorageSlot(K);", known)).toHaveLength(1);
    });

    it('non segnala slot di altre chiavi, ne\' il parametro `key` dello slot', () => {
        expect(findSessionSlotCreations("const s = sessionStorageSlot('pf2e-characters');", known)).toEqual([]);
        expect(findSessionSlotCreations('export function sessionStorageSlot(key: string) { return key; }', known)).toEqual([]);
    });

    it('segnala una funzione qualunque che riceve la chiave (non solo get/set/removeItem)', () => {
        expect(findSessionKeyCalls('const m = readJson(SESSION_MEMBER_KEY);', known)).toEqual([{ line: 1, callee: 'readJson', argument: 'SESSION_MEMBER_KEY' }]);
        expect(findSessionKeyCalls("store.readJson<Member>('pf2e-session-member', null);", known).map((c) => c.callee)).toEqual(['store.readJson']);
        expect(findSessionKeyCalls("const K = 'pf2e-active-session';\nwrite?.(K, 1);", known).map((c) => c.line)).toEqual([2]);
    });

    it('non segnala confronti, controlli e chiamate senza chiavi di sessione', () => {
        expect(findSessionKeyCalls('if (key === ACTIVE_SESSION_KEY) { return true; }', known)).toEqual([]);
        expect(findSessionKeyCalls("readJson('pf2e-characters');", known)).toEqual([]);
        expect(findSessionKeyCalls('claimTurnMark(sessionCode, turn);', known)).toEqual([]);
    });
});

describe('letture delle chiavi di sessione solo dallo slot (B606)', () => {
    const sources = new Map(listSources(SRC_DIR).map((file) => [file, readFileSync(path.join(SRC_DIR, file), 'utf8')] as const));
    const exportedKeyNames = collectExportedKeyNames([...sources.values()]);

    it('i nomi esportati che valgono le chiavi di sessione sono quelli attesi (la raccolta funziona sul repo reale)', () => {
        expect([...exportedKeyNames].sort()).toEqual(['ACTIVE_SESSION_KEY', 'LAST_SESSION_CODE_KEY', 'SESSION_MEMBER_KEY']);
    });

    it('nessun file di produzione legge, scrive o rimuove le chiavi di sessione dallo storage fuori dallo slot', () => {
        const hits: string[] = [];
        for (const [file, source] of sources) {
            const accesses = findSessionKeyAccesses(source, exportedKeyNames);
            for (const allowed of allowedAccessLines(file, source, exportedKeyNames)) {
                const at = accesses.indexOf(allowed);
                if (at >= 0) accesses.splice(at, 1); // un accesso solo: un secondo sulla stessa riga resta
            }
            for (const line of accesses) hits.push(`${file}:${line}`);
        }
        expect(hits).toEqual([]);
    });

    it('un\'eccezione con la chiave vale per quel file, quella funzione, quella chiave e una volta sola; se non serve piu\' va tolta', () => {
        const exception = SESSION_KEY_CALL_EXCEPTIONS.filter((e) => e.argument);
        const remove = "storage.removeItem('pf2e-active-session');";
        const allowed = (file: string, source: string) => allowedAccessLines(file, source, exportedKeyNames, exception);
        expect(allowed('testSetup.ts', remove)).toEqual([1]);
        expect(allowed('utils/altro.ts', remove)).toEqual([]);
        expect(allowed('testSetup.ts', "storage.removeItem('pf2e-session-member');")).toEqual([]);
        expect(allowed('testSetup.ts', "storage.getItem('pf2e-active-session');")).toEqual([]);
        expect(allowed('testSetup.ts', `${remove}\n${remove}`)).toEqual([]);
        for (const e of exception) expect(allowedAccessLines(e.file, sources.get(e.file) ?? '', exportedKeyNames, [e]), e.file).toHaveLength(1);
    });

    it('nessun file passa una chiave di sessione a una funzione qualunque, salvo le eccezioni elencate e motivate', () => {
        const hits: string[] = [];
        for (const [file, source] of sources) {
            for (const call of findSessionKeyCalls(source, exportedKeyNames)) {
                const allowed = SESSION_KEY_CALL_EXCEPTIONS.some((e) => e.file === file && e.callee === call.callee && (!e.argument || e.argument === call.argument));
                if (!allowed) hits.push(`${file}:${call.line} ${call.callee}(${call.argument})`);
            }
        }
        expect(hits).toEqual([]);
        for (const exception of SESSION_KEY_CALL_EXCEPTIONS) expect(exception.reason.length).toBeGreaterThan(20);
    });

    it('un solo slot per chiave: sessionStorageSlot con una chiave di sessione solo in sessionMemberStorage.ts, una volta per chiave', () => {
        const outside: string[] = [];
        let inside: string[] = [];
        for (const [file, source] of sources) {
            const creations = findSessionSlotCreations(source, exportedKeyNames);
            if (file === 'utils/sessionMemberStorage.ts') inside = creations.map((c) => c.argument).sort();
            else outside.push(...creations.map((c) => `${file}:${c.line}`));
        }
        expect(outside).toEqual([]);
        expect(inside).toEqual(['ACTIVE_SESSION_KEY', 'LAST_SESSION_CODE_KEY', 'SESSION_MEMBER_KEY']);
    });
});
