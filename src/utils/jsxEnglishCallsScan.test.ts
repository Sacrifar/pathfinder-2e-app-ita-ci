/**
 * Guardia (lotto L2): chiamate dal JSX a funzioni che restituiscono testo inglese senza ricevere la lingua.
 * Il difetto è quello di `junctionDescription` (I5): la funzione vive in utils/data, restituisce una frase inglese e non ha un parametro lingua,
 * quindi il componente la mostra uguale in italiano e la guardia sui ternari (`localizedEntityTextScan`) non la vede.
 * La scansione (AST del compilatore, risoluzione degli import relativi):
 *   1. indicizza le funzioni di `src` (esclusi test, dati pf2e, dizionari, codice legacy) che hanno nel `return` (o nel corpo a espressione) un testo
 *      inglese (parole funzionali inglesi, oppure una parola di gioco inglese della lista) e che NON ricevono né leggono la lingua
 *      (nessun parametro `language`/`lang`/`t`/`isItalian`, nessuna lettura di `language`/`getLanguage`/`useLanguage`/`t(` nel corpo);
 *   2. segnala le chiamate a quelle funzioni come figlio diretto del JSX (`{fn(x)}`), in `__html: fn(x)` o in un attributo di testo
 *      (`title={fn(x)}`, `aria-label`, `placeholder`), nei componenti e nelle pagine, quando l'import risolve proprio al file indicizzato
 *      e nessun argomento passa la lingua o `t`.
 * Una voce in `KNOWN` («file:funzione») ha il MOTIVO (testo che in italiano non esiste, già localizzato a valle, solo inglese di proposito).
 * Lista completa con `SCAN_IT_REPORT=1`.
 */
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import { ENGLISH_GAME_WORD, findLanguageTernaries, languageOfTest, parseSource, unwrap, walkNodes } from './localizedTextAst';

const SRC = resolve(__dirname, '..');

/** Parole che in una frase italiana non compaiono: bastano due, o una con una frase di almeno tre parole. */
const ENGLISH_WORD = /\b(the|your|you|with|and|this|that|when|which|each|gain|gains|until|have|has|are|for|from|of|to|can|is|if|on|at|per turn|per round|bonus to|a creature)\b/i;
const LANGUAGE_PARAM = /^(language|lang|locale|isItalian|isIt|isItalianLanguage|t|translate)$/;
/** Il corpo legge la lingua, chiama un traduttore, oppure restituisce già la coppia inglese/italiano (`{ name, nameIt }`, `{ en, it }`): la scelta della lingua è del chiamante. */
const LANGUAGE_READ = /\b(language|getLanguage|useLanguage|currentLanguage|isItalian|lang)\b|\bt\(|\blocalize|\bNameIt\(|\bDescriptionIt\(|NameIt\b|DescriptionIt\b|\bln\(|\b[a-z]\w*It\s*:|\bit\s*:/;

const SKIP_DIRS = new Set(['pf2e', 'module', 'generated', 'node_modules', 'scripts', 'util', '__reference__']);

function walk(dir: string, out: string[] = []): string[] {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) walk(full, out);
        } else if (/\.(ts|tsx)$/.test(entry.name) && !/\.(test|spec)\.|\.d\.ts$/.test(entry.name)) out.push(full);
    }
    return out;
}

const rel = (file: string): string => file.slice(SRC.length + 1).replace(/\\/g, '/');

interface IndexedFunction {
    file: string;
    name: string;
    text: string;
}

/** Il testo inglese di una stringa: almeno due parole funzionali inglesi, o una parola di gioco inglese dentro una frase di tre parole o più. */
export function looksEnglish(text: string): boolean {
    const clean = text.replace(/\$\{[^}]*\}/g, ' ').replace(/<[^>]*>/g, ' ');
    const words = clean.split(/\s+/).filter(w => /\p{L}/u.test(w));
    if (words.length < 3) return false;
    const hits = clean.match(new RegExp(ENGLISH_WORD.source, 'gi')) ?? [];
    return hits.length >= 2 || (hits.length >= 1 && ENGLISH_GAME_WORD.test(clean)) || (words.length >= 3 && ENGLISH_GAME_WORD.test(clean) && /\b(the|of|your|you|with)\b/i.test(clean));
}

/** Le espressioni che una funzione restituisce (return e corpo a espressione), senza entrare nelle funzioni annidate. */
function returnedExpressions(fn: ts.FunctionLikeDeclaration): ts.Expression[] {
    if (!fn.body) return [];
    if (!ts.isBlock(fn.body)) return [fn.body];
    const out: ts.Expression[] = [];
    const visit = (node: ts.Node): void => {
        if (ts.isFunctionLike(node) && node !== fn) return;
        if (ts.isReturnStatement(node) && node.expression) out.push(node.expression);
        ts.forEachChild(node, visit);
    };
    ts.forEachChild(fn.body, visit);
    return out;
}

/** I testi letterali che una espressione restituisce direttamente (rami di ternario, `+`, template: le parti fisse). */
function returnedTexts(expr: ts.Expression): string[] {
    const e = unwrap(expr);
    if (ts.isStringLiteralLike(e)) return [e.text];
    if (ts.isTemplateExpression(e)) return [`${e.head.text}${e.templateSpans.map(s => ` \${} ${s.literal.text}`).join('')}`];
    if (ts.isConditionalExpression(e)) return [...returnedTexts(e.whenTrue), ...returnedTexts(e.whenFalse)];
    if (ts.isBinaryExpression(e)) {
        const op = e.operatorToken.kind;
        if (op === ts.SyntaxKind.PlusToken) return [returnedTexts(e.left).concat(returnedTexts(e.right)).join(' ')].filter(Boolean);
        if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.AmpersandAmpersandToken) return [...returnedTexts(e.left), ...returnedTexts(e.right)];
    }
    return [];
}

/** Tutti i letterali dentro un'espressione restituita (anche in oggetti, array, chiamate), senza entrare nelle funzioni annidate: `return { description: 'You gain…' }`. */
function deepTexts(expr: ts.Expression): string[] {
    const out: string[] = [];
    const visit = (node: ts.Node): void => {
        if (ts.isFunctionLike(node)) return;
        if (ts.isStringLiteralLike(node)) out.push(node.text);
        else if (ts.isTemplateExpression(node)) out.push(returnedTexts(node)[0]);
        ts.forEachChild(node, visit);
    };
    visit(expr);
    return out;
}

function indexFunctions(file: string, sf: ts.SourceFile): IndexedFunction[] {
    const out: IndexedFunction[] = [];
    const consider = (name: string, fn: ts.FunctionLikeDeclaration): void => {
        if (fn.parameters.some(p => LANGUAGE_PARAM.test(p.name.getText(sf)))) return;
        if (fn.body && LANGUAGE_READ.test(fn.body.getText(sf))) return;
        const texts = returnedExpressions(fn).flatMap(deepTexts).filter(looksEnglish);
        if (texts.length > 0) out.push({ file, name, text: texts[0] });
    };
    walkNodes(sf, node => {
        if (ts.isFunctionDeclaration(node) && node.name) consider(node.name.text, node);
        if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
            const init = unwrap(node.initializer);
            if (ts.isArrowFunction(init) || ts.isFunctionExpression(init)) consider(node.name.text, init);
        }
    });
    return out;
}

/** Percorso del file a cui risolve un import relativo (o `@/`), oppure null. */
function resolveImport(fromFile: string, spec: string): string | null {
    const base = spec.startsWith('@/') ? join(SRC, spec.slice(2)) : spec.startsWith('.') ? resolve(dirname(fromFile), spec) : null;
    if (!base) return null;
    for (const candidate of [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts'), join(base, 'index.tsx'), base]) {
        if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
    }
    return null;
}

const TEXT_ATTRIBUTES = new Set(['title', 'aria-label', 'placeholder', 'alt', 'label']);

function isInEnglishBranch(node: ts.Node): boolean {
    for (let cur: ts.Node = node; cur.parent; cur = cur.parent) {
        const parent = cur.parent;
        if (ts.isConditionalExpression(parent) && cur !== parent.condition) {
            const lang = languageOfTest(parent.condition);
            if (lang && ((lang === 'it' && cur === parent.whenFalse) || (lang === 'en' && cur === parent.whenTrue))) return true;
        }
    }
    return false;
}

/** Le chiamate a funzioni indicizzate in posizione di testo visibile; `index` = funzioni per file assoluto. */
export function scanComponent(file: string, source: string, index: Map<string, Map<string, IndexedFunction>>, mode: 'jsx' | 'any' = 'jsx'): string[] {
    const sf = parseSource(file, source);
    // nome locale → funzione indicizzata (import relativo che risolve al file indicizzato, o funzione dello stesso file)
    const locals = new Map<string, IndexedFunction>();
    const own = index.get(file);
    own?.forEach((fn, name) => locals.set(name, fn));
    for (const stmt of sf.statements) {
        if (!ts.isImportDeclaration(stmt) || !ts.isStringLiteral(stmt.moduleSpecifier) || !stmt.importClause?.namedBindings || !ts.isNamedImports(stmt.importClause.namedBindings)) continue;
        const target = resolveImport(file, stmt.moduleSpecifier.text);
        const exported = target ? index.get(target) : undefined;
        if (!exported) continue;
        for (const el of stmt.importClause.namedBindings.elements) {
            const fn = exported.get((el.propertyName ?? el.name).text);
            if (fn) locals.set(el.name.text, fn);
        }
    }
    if (locals.size === 0) return [];
    const found: string[] = [];
    const check = (expr: ts.Expression): void => {
        const call = unwrap(expr);
        if (!ts.isCallExpression(call) || !ts.isIdentifier(call.expression)) return;
        const fn = locals.get(call.expression.text);
        if (!fn) return;
        if (call.arguments.some(a => /\b(language|lang|currentLanguage)\b|^t$/.test(a.getText(sf)))) return;
        if (isInEnglishBranch(call)) return;
        found.push(`${rel(file)}:${fn.name} (da ${rel(fn.file)}, testo inglese senza lingua: «${fn.text.slice(0, 60).replace(/\s+/g, ' ')}»)`);
    };
    walkNodes(sf, node => {
        if (ts.isJsxExpression(node) && node.expression) {
            const parent = node.parent;
            if (ts.isJsxAttribute(parent)) {
                if (TEXT_ATTRIBUTES.has(parent.name.getText(sf))) check(node.expression);
            } else check(node.expression);
        }
        if (ts.isPropertyAssignment(node) && node.name.getText(sf) === '__html') check(node.initializer);
        // ogni altra chiamata nel componente (il risultato finisce in una variabile e poi nel JSX: `const info = getXInfo(c); … {info.description}`)
        if (mode === 'any' && ts.isCallExpression(node) && !ts.isJsxExpression(node.parent)) check(node);
    });
    return [...new Set(found)];
}

function buildIndex(): Map<string, Map<string, IndexedFunction>> {
    const index = new Map<string, Map<string, IndexedFunction>>();
    for (const file of walk(SRC)) {
        const source = readFileSync(file, 'utf8');
        if (!/return|=>/.test(source)) continue;
        const fns = indexFunctions(file, parseSource(file, source));
        if (fns.length > 0) index.set(file, new Map(fns.map(f => [f.name, f])));
    }
    return index;
}

/** `file:funzione` → motivo. Vuota se la scansione non trova nulla di reale. */
const KNOWN: Record<string, string> = {};

describe('Guardia: il JSX non mostra testo inglese prodotto da funzioni senza lingua (lotto L2)', () => {
    it('il rilevatore vede la chiamata a una funzione inglese senza lingua e non una che localizza', () => {
        const file = join(SRC, 'components', 'X.tsx');
        const helper = join(SRC, 'utils', 'localizedTextAst.ts'); // un file che esiste davvero: l'import deve risolvere
        const index = new Map([[helper, new Map([['describeGate', { file: helper, name: 'describeGate', text: 'You gain the bonus' }]])]]);
        const bad = `import { describeGate } from '../utils/localizedTextAst';\nexport const X = () => <p>{describeGate(rank)}</p>;`;
        expect(scanComponent(file, bad, index)).toEqual(['components/X.tsx:describeGate (da utils/localizedTextAst.ts, testo inglese senza lingua: «You gain the bonus»)']);
        // con la lingua tra gli argomenti, o nel ramo inglese di un ternario, o fuori dal testo visibile: pulito
        expect(scanComponent(file, bad.replace('(rank)', '(rank, language)'), index)).toEqual([]);
        expect(scanComponent(file, bad.replace('{describeGate(rank)}', `{language === 'it' ? 'Bonus' : describeGate(rank)}`), index)).toEqual([]);
        expect(scanComponent(file, bad.replace('{describeGate(rank)}', '{describeGate(rank).length}'), index)).toEqual([]);
        // attributo di testo e __html
        expect(scanComponent(file, bad.replace('<p>{describeGate(rank)}</p>', '<p title={describeGate(rank)} />'), index)).toHaveLength(1);
        expect(scanComponent(file, bad.replace('<p>{describeGate(rank)}</p>', '<p dangerouslySetInnerHTML={{ __html: describeGate(rank) }} />'), index)).toHaveLength(1);
    });

    it('l\'indice prende le funzioni inglesi senza lingua e salta quelle che localizzano', () => {
        const file = join(SRC, 'utils', 'x.ts');
        const sf = (src: string) => indexFunctions(file, parseSource(file, src)).map(f => f.name);
        expect(sf(`export function a(n: number) { return \`You gain \${n} bonus to the roll\`; }`)).toEqual(['a']);
        expect(sf(`export const b = (n: number) => n > 1 ? 'You gain the bonus' : 'Nothing to do with it';`)).toEqual(['b']);
        expect(sf(`export function c(n: number, language: string) { return language === 'it' ? 'Ottieni il bonus' : 'You gain the bonus'; }`)).toEqual([]);
        expect(sf(`export function d(t: (k: string) => string) { return t('x') + ' you gain the bonus'; }`)).toEqual([]);
        expect(sf(`export function e() { return 'Strike'; }`)).toEqual([]);
        expect(sf(`export function f() { return 'Ottieni il bonus di +2 alla prova'; }`)).toEqual([]);
    });

    it('nessuna chiamata nuova fuori dalla whitelist, e la whitelist non ha voci morte', () => {
        const index = buildIndex();
        const found = new Set<string>();
        for (const root of ['components', 'pages', 'hooks']) {
            for (const file of walk(join(SRC, root))) {
                scanComponent(file, readFileSync(file, 'utf8'), index, 'any').forEach(entry => found.add(entry));
            }
        }
        const key = (entry: string): string => `${entry.split(':')[0]}:${/^[^:]+:(\w+)/.exec(entry)?.[1]}`;
        const all = [...found].sort();
        const indexed = [...index.values()].flatMap(m => [...m.values()]);
        if (process.env.SCAN_IT_REPORT) {
            console.info(`[jsx inglese] funzioni indicizzate: ${indexed.length}, chiamate segnalate: ${all.length}\n${all.join('\n')}`);
            console.info(`[jsx inglese] indice\n${indexed.map(f => `${rel(f.file)}:${f.name}\t${f.text.slice(0, 70)}`).join('\n')}`);
        }
        const unknown = all.filter(entry => !(key(entry) in KNOWN));
        const dead = Object.keys(KNOWN).filter(k => !all.some(entry => key(entry) === k));
        expect(unknown, `Chiamate dal JSX a funzioni con testo inglese e senza lingua (passa la lingua alla funzione o aggiungi a KNOWN con il motivo):\n${unknown.join('\n')}`).toEqual([]);
        expect(dead, `Voci in KNOWN che la scansione non trova più (toglile):\n${dead.join('\n')}`).toEqual([]);
    });
});
