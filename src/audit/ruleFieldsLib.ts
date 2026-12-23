/**
 * Scanner dell'audit «campi delle regole che nessuno legge» (P1 dell'inventario; bug B739 e B740). K16 guarda il TIPO di una regola
 * Foundry; qui si guardano i suoi CAMPI: `force`, `phase`, `priority`, `requiresEquipped`, `value` di partenza...
 * Puro: riceve occorrenze, sorgenti e classificazione (così le prove possono passargliene di alterate).
 */
import ts from 'typescript';
import type { RuleClassification, RuleOccurrence } from './ruleCoverage';

export interface SourceFile { file: string; text: string }

/** `letto` = un lettore del tipo nomina il campo su un oggetto che è una regola; `non dimostrabile` = nome troppo comune perché il testo provi qualcosa */
export type FieldStatus = 'letto' | 'non dimostrabile' | 'non letto';
/** `letta` = il campo compare in una categoria che i lettori generici leggono (è nel cricchetto); le altre si contano e basta */
export type FieldScope = 'letta' | 'solo lettore dedicato' | 'tipo non gestito' | 'categoria non letta';

/** La riga di un lettore che prova la lettura di un campo per un tipo */
export interface ReadEvidence {
    file: string; line: number; text: string; how: 'vicino al tipo' | 'chiamata della funzione' | 'prova dichiarata';
    /** fra quanti tipi è condiviso il contesto che prova: più sono, più la riga va riletta */
    shared: number;
}

/** Prova scritta a mano, per le letture che il testo non lega al tipo (il filtro è lontano o in un altro file): vale finché `code` sta in `file` */
export interface ReadProof { file: string; code: string; why: string }

export interface FieldPair {
    type: string;
    field: string;
    count: number;
    categories: Record<string, number>;
    scope: FieldScope;
    status: FieldStatus;
    /** i file che provano la lettura (per «non dimostrabile»: quelli in cui il nome compare) */
    readers: string[];
    /** quanti file lettori ha il tipo */
    typeReaders: number;
    /** per le coppie «letto»: la prima riga di ogni file che prova */
    evidence: ReadEvidence[];
}

/** Nomi che il codice usa ovunque (anche su oggetti che non sono regole): trovarli non prova niente. `type` non c'è: per lui vale la forma stretta */
export const GENERIC_NAMES: ReadonlySet<string> = new Set(['value', 'label', 'slug', 'selector']);

/** File che trasformano i dati: nominano i campi per correggerli, non per applicarli */
export const NOT_A_READER = /(?:^|\/)errataSystem\.ts$/;

// ---------------------------------------------------------------------------
// Letture di campi in un sorgente (albero sintattico di TypeScript)
// ---------------------------------------------------------------------------

/** I nomi di variabile o proprietà sotto cui il codice tiene una regola */
const RULE_NAME = /^(?:rule|r|re|raw|el|element|\w*[Rr]ule\w*)$/;

/** `rule`, `ar.rule`, `rules[i]`, anche fra parentesi, con `!`, `as` o `satisfies`. Il risultato di una chiamata (`foo(bar)`) no */
function isRuleLike(e: ts.Expression): boolean {
    if (ts.isParenthesizedExpression(e) || ts.isNonNullExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)) return isRuleLike(e.expression);
    if (ts.isIdentifier(e)) return RULE_NAME.test(e.text);
    if (ts.isPropertyAccessExpression(e)) return RULE_NAME.test(e.name.text);
    return ts.isElementAccessExpression(e) && ts.isIdentifier(e.expression) && e.expression.text === 'rules';
}

/** Chiamare un metodo, assegnare e cancellare non sono letture del campo */
function isCallOrWrite(node: ts.Node): boolean {
    const p = node.parent;
    return (ts.isCallExpression(p) && p.expression === node) || ts.isDeleteExpression(p)
        || (ts.isBinaryExpression(p) && p.left === node && p.operatorToken.kind === ts.SyntaxKind.EqualsToken);
}

/** `strict` = letto su un oggetto che è una regola */
interface Access { field: string; node: ts.Node; strict: boolean }

const parse = (file: string, text: string) => ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

function accessesOf(root: ts.SourceFile): Access[] {
    const out: Access[] = [];
    const visit = (n: ts.Node) => {
        if (ts.isPropertyAccessExpression(n)) {
            if (!isCallOrWrite(n)) out.push({ field: n.name.text, node: n, strict: isRuleLike(n.expression) });
        } else if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)) {
            if (!isCallOrWrite(n) && isRuleLike(n.expression)) out.push({ field: n.argumentExpression.text, node: n, strict: true });
        } else if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.InKeyword && ts.isStringLiteralLike(n.left)) {
            if (isRuleLike(n.right)) out.push({ field: n.left.text, node: n, strict: true });
        } else if (ts.isVariableDeclaration(n) && ts.isObjectBindingPattern(n.name) && n.initializer && isRuleLike(n.initializer)) {
            for (const el of n.name.elements) out.push({ field: (el.propertyName ?? el.name).getText(root), node: el, strict: true });
        }
        ts.forEachChild(n, visit);
    };
    visit(root);
    return out;
}

/** Le letture di un campo in un testo, nelle forme che contano (`rule.campo`, `(rule as X).campo`, `'campo' in rule`, destrutturazione) */
export function readsField(text: string, field: string): boolean {
    return accessesOf(parse('x.tsx', text)).some(a => a.strict && a.field === field);
}

/** Le funzioni dell'app che prendono i nomi dei tipi da filtrare per `key` */
const KEY_FILTERS = /^(?:get(?:Applied)?(?:Active|ClassFeature)Rules|activeItemRules)$/;

const isWrapper = (n: ts.Node) => ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n) || ts.isNonNullExpression(n);
/** Il nodo più esterno che è ancora la stessa espressione (parentesi, `as`, `!`) */
const outermost = (n: ts.Node): ts.Node => (n.parent && isWrapper(n.parent) ? outermost(n.parent) : n);

/** `nome` è dichiarato prendendo la `key` di qualcosa: `const key = rule.key`, `const { key } = rule`, `({ key }) => …` */
function isKeyAlias(name: ts.Identifier): boolean {
    const fromPattern = (pattern: ts.BindingName) => ts.isObjectBindingPattern(pattern)
        && pattern.elements.some(el => ts.isIdentifier(el.name) && el.name.text === name.text && (el.propertyName ?? el.name).getText() === 'key');
    for (let n: ts.Node | undefined = name.parent; n; n = n.parent) {
        if (ts.isFunctionLike(n) && n.parameters.some(p => fromPattern(p.name))) return true;
        if (!ts.isBlock(n) && !ts.isSourceFile(n)) continue;
        for (const s of n.statements) {
            if (!ts.isVariableStatement(s)) continue;
            for (const d of s.declarationList.declarations) {
                if (fromPattern(d.name)) return true;
                if (ts.isIdentifier(d.name) && d.name.text === name.text) return !!d.initializer && !ts.isIdentifier(d.initializer) && isKeyExpression(d.initializer);
            }
        }
    }
    return false;
}

/** L'espressione è la `key` di qualcosa (anche dentro `String(…)`, `?? ''`, o in una variabile presa da `.key`) */
function isKeyExpression(e: ts.Expression): boolean {
    if (isWrapper(e)) return isKeyExpression((e as ts.ParenthesizedExpression).expression);
    if (ts.isPropertyAccessExpression(e)) return e.name.text === 'key';
    if (ts.isElementAccessExpression(e)) return ts.isStringLiteralLike(e.argumentExpression) && e.argumentExpression.text === 'key';
    if (ts.isCallExpression(e)) return ts.isIdentifier(e.expression) && e.expression.text === 'String' && !!e.arguments[0] && isKeyExpression(e.arguments[0]);
    if (ts.isBinaryExpression(e)) return (e.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken || e.operatorToken.kind === ts.SyntaxKind.BarBarToken) && isKeyExpression(e.left);
    return ts.isIdentifier(e) && isKeyAlias(e);
}

const calleeName = (call: ts.CallExpression): string => ts.isIdentifier(call.expression) ? call.expression.text : ts.isPropertyAccessExpression(call.expression) ? call.expression.name.text : '';
const isKeyFilterArgument = (n: ts.Node): boolean => ts.isCallExpression(n.parent) && n.parent.arguments.includes(n as ts.Expression) && KEY_FILTERS.test(calleeName(n.parent));
/** `n` è l'elenco di `elenco.includes(x.key)` o di `insieme.has(x.key)` */
function membershipOnKey(n: ts.Node): boolean {
    const access = n.parent;
    if (!ts.isPropertyAccessExpression(access) || access.expression !== n || !['includes', 'has'].includes(access.name.text)) return false;
    const call = access.parent;
    return ts.isCallExpression(call) && call.expression === access && !!call.arguments[0] && isKeyExpression(call.arguments[0]);
}

/**
 * Le stringhe di un file che DICONO di che tipo è una regola: solo quelle confrontate con una `key` (`x.key === 'T'`, `case 'T'` di uno
 * switch su `.key`, `['T'].includes(x.key)`, `getActiveRules(c, ['T'])` e simili, anche con l'elenco in una costante usata così). `name:
 * 'Strike'`, `kind === 'Note'` o `{ key: 'T' }` di una regola costruita dall'app non decidono niente. I nomi di una costante valgono dove
 * sta la sua dichiarazione: se è di modulo, non arrivano al punto d'uso (la lettura vera va in READ_PROOFS).
 */
function decidingLiterals(root: ts.SourceFile, known: ReadonlySet<string>): Set<ts.Node> {
    const identifiers = new Map<string, ts.Identifier[]>();
    const literals: ts.StringLiteralLike[] = [];
    const visit = (n: ts.Node) => {
        if (ts.isIdentifier(n)) identifiers.set(n.text, [...(identifiers.get(n.text) ?? []), n]);
        if (ts.isStringLiteralLike(n) && known.has(n.text)) literals.push(n);
        ts.forEachChild(n, visit);
    };
    visit(root);

    const listDecides = (list: ts.Node): boolean => {
        let c = outermost(list);
        if (ts.isNewExpression(c.parent) && c.parent.expression.getText(root) === 'Set') c = outermost(c.parent);
        if (isKeyFilterArgument(c) || membershipOnKey(c)) return true;
        const d = c.parent;
        if (!ts.isVariableDeclaration(d) || d.initializer !== c || !ts.isIdentifier(d.name)) return false;
        const declared = d.name;
        return (identifiers.get(declared.text) ?? []).some(use => use !== declared && (isKeyFilterArgument(outermost(use)) || membershipOnKey(outermost(use))));
    };
    const decides = (literal: ts.StringLiteralLike): boolean => {
        const n = outermost(literal);
        const p = n.parent;
        if (ts.isBinaryExpression(p)) {
            const equality = [ts.SyntaxKind.EqualsEqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsEqualsToken, ts.SyntaxKind.EqualsEqualsToken, ts.SyntaxKind.ExclamationEqualsToken];
            return equality.includes(p.operatorToken.kind) && isKeyExpression(p.left === n ? p.right : p.left);
        }
        if (ts.isCaseClause(p) && p.expression === n) return isKeyExpression(p.parent.parent.expression);
        if (ts.isArrayLiteralExpression(p)) return listDecides(p);
        return isKeyFilterArgument(n);
    };
    return new Set(literals.filter(decides));
}

function typeLiteralsIn(node: ts.Node, deciding: ReadonlySet<ts.Node>, cache: Map<ts.Node, ReadonlySet<string>>): ReadonlySet<string> {
    const hit = cache.get(node);
    if (hit) return hit;
    const out = new Set<string>();
    if (ts.isStringLiteralLike(node) && deciding.has(node)) out.add(node.text);
    ts.forEachChild(node, child => { for (const t of typeLiteralsIn(child, deciding, cache)) out.add(t); });
    cache.set(node, out);
    return out;
}

/** I tipi di una condizione che è SOLO `x.key === 'A'` (o più d'una in `||`): quando è vera il tipo è quello. Altrimenti nessuno */
function keyEquals(condition: ts.Expression): string[] {
    if (ts.isParenthesizedExpression(condition)) return keyEquals(condition.expression);
    if (!ts.isBinaryExpression(condition)) return [];
    if (condition.operatorToken.kind === ts.SyntaxKind.BarBarToken) {
        const [left, right] = [keyEquals(condition.left), keyEquals(condition.right)];
        return left.length && right.length ? [...left, ...right] : [];
    }
    return condition.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken && isKeyExpression(condition.left)
        && ts.isStringLiteralLike(condition.right) ? [condition.right.text] : [];
}

/** Il ramo esce sempre dal giro o dalla funzione */
function alwaysExits(statement: ts.Statement): boolean {
    if (ts.isBlock(statement)) return statement.statements.length > 0 && alwaysExits(statement.statements[statement.statements.length - 1]);
    return ts.isContinueStatement(statement) || ts.isReturnStatement(statement) || ts.isThrowStatement(statement);
}

/** I tipi usciti prima di arrivare a `node`: `if (rule.key === 'A') { …; continue; }` nelle istruzioni che lo precedono */
function exitedBefore(node: ts.Node, statements: ts.NodeArray<ts.Statement>): string[] {
    const out: string[] = [];
    for (const s of statements) {
        if (s === node) break;
        if (ts.isIfStatement(s) && !s.elseStatement && alwaysExits(s.thenStatement)) out.push(...keyEquals(s.expression));
    }
    return out;
}

/**
 * I tipi di regola a cui appartiene una lettura: quelli del contesto più vicino che ne nomina almeno uno, risalendo dall'espressione.
 * Di un `if` contano condizione e ramo in cui si è; di un `case`, la sua etichetta (con quelle che ci cadono dentro). Sono ESCLUSI: nell'`else`
 * i tipi della condizione, nel `default` quelli dei `case`, e i tipi già usciti con `if (rule.key === 'A') continue / return`. Se il contesto è
 * una funzione intera che nomina più tipi, o nomina solo tipi esclusi, la lettura è ambigua (`[]`): il testo non dice per quale. `null` =
 * nessun nome fino al livello del file.
 */
function contextTypes(node: ts.Node, deciding: ReadonlySet<ts.Node>, cache: Map<ts.Node, ReadonlySet<string>>): string[] | null {
    let cur = node;
    const excluded = new Set<string>();
    const lits = (n: ts.Node) => typeLiteralsIn(n, deciding, cache);
    while (cur.parent && !ts.isSourceFile(cur.parent)) {
        const p: ts.Node = cur.parent;
        const g: ts.Node | undefined = p.parent;
        if (ts.isBlock(p) || ts.isCaseClause(p) || ts.isDefaultClause(p)) for (const t of exitedBefore(cur, p.statements)) excluded.add(t);
        let found: Set<string>;
        if (ts.isIfStatement(p) && (cur === p.thenStatement || cur === p.elseStatement)) {
            found = new Set(lits(cur));
            for (const t of lits(p.expression)) (cur === p.thenStatement ? found : excluded).add(t);
        } else if (ts.isCaseBlock(p) && ts.isDefaultClause(cur)) {
            for (const clause of p.clauses) if (ts.isCaseClause(clause)) for (const t of lits(clause.expression)) excluded.add(t);
            // si salta lo `switch`: i suoi nomi sono quelli degli altri casi
            cur = p.parent;
            continue;
        } else if (ts.isCaseClause(p)) {
            found = new Set(lits(p));
            const clauses = p.parent.clauses;
            for (let i = clauses.indexOf(p) - 1; i >= 0; i--) {
                const before = clauses[i];
                if (before.statements.length > 0 || !ts.isCaseClause(before)) break;
                for (const t of lits(before.expression)) found.add(t);
            }
        } else {
            found = new Set(lits(p));
        }
        // il blocco di un ramo `then` che nomina altro vale insieme alla sua condizione
        if (g && ts.isIfStatement(g) && p === g.thenStatement && found.size > 0) for (const t of lits(g.expression)) found.add(t);
        if (found.size > 0) {
            const types = [...found].filter(t => !excluded.has(t));
            const wholeFunction = ts.isFunctionLike(p) || (ts.isBlock(p) && !!p.parent && ts.isFunctionLike(p.parent));
            return wholeFunction && types.length > 1 ? [] : types;
        }
        cur = p;
    }
    return null;
}

/** Il nome della funzione che contiene il nodo (dichiarazione, o `const nome = (…) => …`) */
function enclosingFunctionName(node: ts.Node): ts.Identifier | undefined {
    for (let n: ts.Node | undefined = node.parent; n; n = n.parent) {
        if (ts.isFunctionDeclaration(n) && n.name) return n.name;
        if ((ts.isArrowFunction(n) || ts.isFunctionExpression(n)) && ts.isVariableDeclaration(n.parent) && ts.isIdentifier(n.parent.name)) return n.parent.name;
    }
    return undefined;
}

/** Le letture strette di un file: campo -> per ognuna i tipi a cui è attribuita e la riga */
interface FileReads {
    strict: Map<string, Array<{ types: string[]; line: number; text: string; how: ReadEvidence['how'] }>>;
    named: Set<string>;
}

function readsOfFile(source: SourceFile, known: ReadonlySet<string>): FileReads {
    const root = parse(source.file, source.text);
    const lines = source.text.split('\n');
    const cache = new Map<ts.Node, ReadonlySet<string>>();
    const deciding = decidingLiterals(root, known);
    const identifiers = new Map<string, ts.Identifier[]>();
    const collect = (n: ts.Node) => {
        if (ts.isIdentifier(n)) identifiers.set(n.text, [...(identifiers.get(n.text) ?? []), n]);
        ts.forEachChild(n, collect);
    };
    collect(root);
    const out: FileReads = { strict: new Map(), named: new Set() };
    for (const a of accessesOf(root)) {
        if (ts.isPropertyAccessExpression(a.node)) out.named.add(a.field);
        if (!a.strict) continue;
        let types = contextTypes(a.node, deciding, cache);
        let how: ReadEvidence['how'] = 'vicino al tipo';
        if (types === null) {
            // un aiutante che non nomina tipi: valgono i contesti dei punti dello stesso file che lo usano
            const name = enclosingFunctionName(a.node);
            const uses = name ? (identifiers.get(name.text) ?? []).filter(i => i !== name) : [];
            types = [...new Set(uses.flatMap(u => contextTypes(u, deciding, cache) ?? []))];
            how = 'chiamata della funzione';
        }
        const line = root.getLineAndCharacterOfPosition(a.node.getStart(root)).line;
        out.strict.set(a.field, [...(out.strict.get(a.field) ?? []), { types, line: line + 1, text: (lines[line] ?? '').trim().slice(0, 200), how }]);
    }
    return out;
}

const readsCache = new WeakMap<SourceFile, Map<string, FileReads>>();

function cachedReads(source: SourceFile, known: ReadonlySet<string>): FileReads {
    const byKnown = readsCache.get(source) ?? new Map<string, FileReads>();
    readsCache.set(source, byKnown);
    const key = [...known].sort().join();
    let hit = byKnown.get(key);
    if (!hit) { hit = readsOfFile(source, known); byKnown.set(key, hit); }
    return hit;
}

/** I percorsi scritti in `types[tipo].where` di ruleCoverage.json (le voci hanno note fra parentesi, e a volte due file) */
export function whereFiles(where: readonly string[]): string[] {
    return [...new Set(where.flatMap(entry => entry.match(/[\w/.-]+\.tsx?\b/g) ?? []).map(f => `src/${f}`))];
}

/** I lettori di un tipo: i file di `types[tipo].where`, dove c'è; altrimenti i file che scrivono il nome del tipo fra virgolette */
export function readersOfType(type: string, sources: readonly SourceFile[], classification?: RuleClassification): SourceFile[] {
    const where = (classification?.types[type] as { where?: string[] } | undefined)?.where;
    if (where?.length) {
        const wanted = new Set(whereFiles(where));
        return sources.filter(s => wanted.has(s.file) && !NOT_A_READER.test(s.file));
    }
    const named = new RegExp(`['"\`]${type}['"\`]`);
    return sources.filter(s => !NOT_A_READER.test(s.file) && named.test(s.text));
}

/** Come `checkRuleCoverage` di K16 decide se una categoria è letta per quel tipo di regola */
function readerOfOccurrence(o: RuleOccurrence, classification: RuleClassification, partiallyRead: (o: RuleOccurrence) => boolean): 'read' | 'dedicated' | 'not-read' {
    const reader = classification.sources[o.category] ?? 'read';
    if (reader === 'partial-defensive') return partiallyRead(o) ? 'read' : 'not-read';
    return reader;
}

export function scanRuleFields(occurrences: readonly RuleOccurrence[], sources: readonly SourceFile[], classification: RuleClassification,
    partiallyRead: (o: RuleOccurrence) => boolean, proofs: Readonly<Record<string, readonly ReadProof[]>> = {},
    partialReaders: Readonly<Record<string, ReadProof>> = {}): FieldPair[] {
    const known = new Set([...Object.keys(classification.types), ...occurrences.map(o => o.key)]);
    const pairs = new Map<string, { type: string; field: string; count: number; categories: Record<string, number>; readIn: Set<string> }>();
    for (const o of occurrences) {
        for (const field of Object.keys(o.rule)) {
            if (field === 'key') continue;
            const key = `${o.key}.${field}`;
            const p = pairs.get(key) ?? { type: o.key, field, count: 0, categories: {}, readIn: new Set<string>() };
            p.count++;
            p.categories[o.category] = (p.categories[o.category] ?? 0) + 1;
            p.readIn.add(readerOfOccurrence(o, classification, partiallyRead));
            pairs.set(key, p);
        }
    }
    const readersCache = new Map<string, SourceFile[]>();
    return [...pairs.values()].map(({ readIn, ...p }): FieldPair => {
        let readers = readersCache.get(p.type);
        if (!readers) { readers = readersOfType(p.type, sources, classification); readersCache.set(p.type, readers); }
        const generic = GENERIC_NAMES.has(p.field);
        let proving: string[];
        const evidence: ReadEvidence[] = [];
        if (generic) {
            proving = readers.filter(s => cachedReads(s, known).named.has(p.field)).map(s => s.file);
        } else {
            // il lettore dichiarato PARZIALE (copre un uso solo) non prova la coppia: resta fra i non letti, così un caso nuovo è rosso.
            // Se la legge anche un altro file la coppia torna «letto» e la riga di UNREAD_FIELDS diventa vecchia
            const onlyPartly = partialReaders[`${p.type}.${p.field}`]?.file;
            for (const s of readers.filter(r => r.file !== onlyPartly)) {
                // fra le righe che provano si tiene quella col contesto più stretto
                const hit = cachedReads(s, known).strict.get(p.field)?.filter(r => r.types.includes(p.type)).sort((a, b) => a.types.length - b.types.length)[0];
                if (hit) evidence.push({ file: s.file, line: hit.line, text: hit.text, how: hit.how, shared: hit.types.length });
            }
            for (const proof of proofs[`${p.type}.${p.field}`] ?? []) {
                if (!proofHolds(proof, sources)) continue;
                const text = sources.find(s => s.file === proof.file)!.text;
                evidence.push({ file: proof.file, line: text.slice(0, text.indexOf(proof.code)).split('\n').length, text: proof.code, how: 'prova dichiarata', shared: 1 });
            }
            proving = [...new Set(evidence.map(e => e.file))];
        }
        const typeStatus = classification.types[p.type]?.status;
        const scope: FieldScope = typeStatus === 'ignored' || typeStatus === 'unhandled' ? 'tipo non gestito'
            : readIn.has('read') ? 'letta' : readIn.has('dedicated') ? 'solo lettore dedicato' : 'categoria non letta';
        const status: FieldStatus = proving.length === 0 ? 'non letto' : generic ? 'non dimostrabile' : 'letto';
        return { ...p, scope, status, readers: proving, typeReaders: readers.length, evidence };
    }).sort((a, b) => (`${a.type}.${a.field}` < `${b.type}.${b.field}` ? -1 : 1));
}

/** Dove un campo è letto su una regola in tutti i sorgenti, e a quale tipo la lettura è attribuita: serve a rileggere a mano le coppie «non letto» */
export function readCandidates(field: string, sources: readonly SourceFile[], types: ReadonlySet<string>): string[] {
    return sources.filter(s => !NOT_A_READER.test(s.file) && s.text.includes(field))
        .flatMap(s => (cachedReads(s, types).strict.get(field) ?? []).map(r => `${s.file}:${r.line} [${r.types.join(' ') || '—'}] ${r.text}`));
}

/** Il codice di una prova sta ancora nel suo file */
export function proofHolds(proof: ReadProof, sources: readonly SourceFile[]): boolean {
    return sources.some(s => s.file === proof.file && s.text.includes(proof.code));
}

/** Le chiavi del cricchetto: campi non letti di regole che i lettori generici leggono, esclusi quelli di sola presentazione */
export function unreadKeys(pairs: readonly FieldPair[], presentation: Readonly<Record<string, string>>): string[] {
    return pairs.filter(p => p.scope === 'letta' && p.status === 'non letto' && !(p.field in presentation)).map(p => `${p.type}.${p.field}`);
}

/** Le coppie del cricchetto che il testo non può dimostrare (campi dal nome comune) */
export function unprovableKeys(pairs: readonly FieldPair[]): string[] {
    return pairs.filter(p => p.scope === 'letta' && p.status === 'non dimostrabile').map(p => `${p.type}.${p.field}`);
}

/**
 * Quanti casi ha ogni riga che può essere nota, con le chiavi degli elenchi di ruleFields.known.ts: `<Tipo>.<campo>` non letto (numero di regole),
 * `<campo>` di sola presentazione (regole di tutti i tipi in cui non è letto: un tipo.campo nuovo con quel nome cambia il numero),
 * `<categoria>/<nome>` con Velocità forzate, `<categoria>/<nome>|<opzione>` accesa di partenza nei dati e spenta nell'app.
 */
export function countCases(pairs: readonly FieldPair[], presentation: Readonly<Record<string, string>>, occurrences: readonly RuleOccurrence[], notApplied: readonly string[]): Record<string, number> {
    const out: Record<string, number> = {};
    const add = (key: string, n: number) => { out[key] = (out[key] ?? 0) + n; };
    for (const p of pairs) if (p.scope === 'letta' && p.status === 'non letto') add(p.field in presentation ? p.field : `${p.type}.${p.field}`, p.count);
    for (const o of occurrences) if (o.key === 'BaseSpeed' && o.rule.force === true) add(where(o), 1);
    const off = new Set(notApplied);
    for (const o of occurrences) {
        const source = `${where(o)}|${String(o.rule.option)}`;
        if (o.key === 'RollOption' && o.rule.value === true && off.has(source)) add(source, 1);
    }
    return out;
}

/** Le righe il cui numero di casi non è quello registrato (`!==`): di più = caso nuovo sotto una riga nota, di meno = da aggiornare */
export function changedCases(found: Readonly<Record<string, number>>, known: Readonly<Record<string, number>>): string[] {
    return [...new Set([...Object.keys(found), ...Object.keys(known)])].sort()
        .filter(key => found[key] !== known[key])
        .map(key => `${key}: ${found[key] ?? 0} casi, in KNOWN_CASES ${known[key] ?? 'nessun numero'}`);
}

export function ratchet(found: readonly string[], known: Readonly<Record<string, string>>): { unregistered: string[]; stale: string[] } {
    const now = new Set(found);
    return { unregistered: found.filter(k => !(k in known)).sort(), stale: Object.keys(known).filter(k => !now.has(k)).sort() };
}

// ---------------------------------------------------------------------------
// Livello 2: le occorrenze dei campi che cambiano il SIGNIFICATO della regola
// ---------------------------------------------------------------------------

const where = (o: RuleOccurrence) => `${o.category}/${o.item}`;

/** Le fonti con una `BaseSpeed` `force` (la Velocità SOSTITUISCE quella del personaggio): ognuna va dichiarata dopo aver letto la sua description */
export function forcedSpeedSources(occurrences: readonly RuleOccurrence[]): string[] {
    return [...new Set(occurrences.filter(o => o.key === 'BaseSpeed' && o.rule.force === true).map(where))].sort();
}

export interface DefaultOnToggle { source: string; category: string; item: string; option: string }

/** Le spunte che i dati vogliono accese di partenza: `RollOption` `toggleable` con `value: true` */
export function defaultOnToggleOccurrences(occurrences: readonly RuleOccurrence[]): DefaultOnToggle[] {
    const out = new Map<string, DefaultOnToggle>();
    for (const o of occurrences) {
        if (o.key !== 'RollOption' || o.rule.toggleable === undefined || o.rule.toggleable === false || o.rule.value !== true || typeof o.rule.option !== 'string') continue;
        const source = `${where(o)}|${o.rule.option}`;
        out.set(source, { source, category: o.category, item: o.item, option: o.rule.option });
    }
    return [...out.values()].sort((a, b) => (a.source < b.source ? -1 : 1));
}

/** Quelle che l'app NON accende, secondo la funzione passata (per gli oggetti: la scheda che li indossa) */
export function defaultOnNotApplied(toggles: readonly DefaultOnToggle[], isOnByDefault: (t: DefaultOnToggle) => boolean): string[] {
    return toggles.filter(t => !isOnByDefault(t)).map(t => t.source);
}
