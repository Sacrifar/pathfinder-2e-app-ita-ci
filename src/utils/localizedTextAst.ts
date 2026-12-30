/**
 * Lotto L2: strumenti della guardia dei testi localizzati, basati sull'AST del compilatore TypeScript (niente regex sulle righe:
 * un ternario su più righe, un letterale a capo o un'espressione `{\n x.name \n}` si leggono come quelli su una riga).
 * Usato da `localizedEntityTextScan.test.ts`, `itDictionaryEnglishScan.test.ts` e `jsxEnglishCallsScan.test.ts`. Non è importato dall'app.
 */
import ts from 'typescript';

/** Parole di gioco inglesi che in un testo italiano sono sempre un residuo («Incantesimo Vessel»). «Lore»: in italiano è «Sapienza». */
export const ENGLISH_GAME_WORD = /\b(Vessel|Junction|Blast|Gate|Spellcasting|Feat|Impulse|Lore|Spellstrike|Custom Pack)\b/i;

/** Parole che in una frase italiana non compaiono: se ci sono, la frase è rimasta (in parte) in inglese. */
export const ENGLISH_FUNCTION_WORD = /\b(the|your|you|with|and|this|that|when|which|each|gain|gains|until|have|has|are)\b/;

/** Tipi di bonus e parole di regole che in italiano hanno un'altra forma. «Status» è anche italiano, ma vuole «di» («+1 status» → «+1 di status»). */
const ENGLISH_RULE_WORDS = ['(?<!\\bdi )status', 'circumstance', 'untyped'];

/** Tratti di armi e di regole che il testo italiano deve scrivere con la traduzione di `TRAIT_IT` (agile e versatile restano uguali in italiano). */
const WEAPON_RULE_TRAITS = [
    'deadly', 'fatal', 'reach', 'finesse', 'thrown', 'forceful', 'sweep', 'backswing', 'parry', 'disarm', 'trip', 'shove', 'grapple', 'propulsive', 'volley',
    'twin', 'nonlethal', 'attached', 'razing', 'concussive', 'kickback', 'melee', 'ranged', 'splash', 'backstabber',
];

/**
 * Parole inglesi di regole: i tratti di arma sopra (solo se `TRAIT_IT` li traduce in modo diverso: deadly → Micidiale, concussive → Concussiva,
 * reach → Portata…), i tipi di bonus (status, circumstance, untyped) e «item bonus/penalty».
 */
export function englishRuleWordPattern(traitIt: Record<string, string>, dataSlugs: string[] = []): RegExp {
    // `dataSlugs`: gli slug dei tratti d'arma presenti nei dati; quelli SENZA voce in TRAIT_IT valgono lo stesso (un tratto senza traduzione resta inglese nel testo)
    const candidates = [...new Set([...WEAPON_RULE_TRAITS, ...dataSlugs.filter(slug => /^[a-z]{5,}$/.test(slug))])];
    const words = candidates.filter(slug => !traitIt[slug] || traitIt[slug].toLowerCase() !== slug);
    return new RegExp(`\\b(${[...words, ...ENGLISH_RULE_WORDS, 'item (?:bonus|penalty)'].join('|')})\\b`, 'i');
}

export function parseSource(file: string, source: string): ts.SourceFile {
    const kind = file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    return ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind);
}

export function walkNodes(node: ts.Node, visit: (n: ts.Node) => void): void {
    visit(node);
    ts.forEachChild(node, child => walkNodes(child, visit));
}

/** Toglie parentesi e asserzioni di tipo (`(x as string)`, `x!`) davanti a un'espressione. */
export function unwrap(expr: ts.Expression): ts.Expression {
    let cur = expr;
    while (ts.isParenthesizedExpression(cur) || ts.isAsExpression(cur) || ts.isNonNullExpression(cur) || ts.isSatisfiesExpression(cur)) cur = cur.expression;
    return cur;
}

const LANGUAGE_NAMES = new Set(['language', 'lang', 'currentLanguage']);

function isLanguageRef(expr: ts.Expression): boolean {
    const e = unwrap(expr);
    if (ts.isIdentifier(e)) return LANGUAGE_NAMES.has(e.text);
    if (ts.isPropertyAccessExpression(e)) return LANGUAGE_NAMES.has(e.name.text);
    return false;
}

/**
 * Se `test` confronta la lingua con 'it' o 'en' ritorna quale lingua e' vera quando il test e' vero (`language === 'it'` → 'it',
 * `language !== 'it'` → 'en'); altrimenti null. Solo il confronto nudo: `language === 'it' && x.nameIt` non conta (non e' un ternario nudo).
 */
export function languageOfTest(test: ts.Expression): 'it' | 'en' | null {
    const t = unwrap(test);
    if (!ts.isBinaryExpression(t)) return null;
    const op = t.operatorToken.kind;
    const eq = op === ts.SyntaxKind.EqualsEqualsEqualsToken || op === ts.SyntaxKind.EqualsEqualsToken;
    const ne = op === ts.SyntaxKind.ExclamationEqualsEqualsToken || op === ts.SyntaxKind.ExclamationEqualsToken;
    if (!eq && !ne) return null;
    const [ref, lit] = isLanguageRef(t.left) ? [t.left, t.right] : isLanguageRef(t.right) ? [t.right, t.left] : [null, null];
    if (!ref || !lit || !ts.isStringLiteralLike(unwrap(lit))) return null;
    const value = (unwrap(lit) as ts.StringLiteralLike).text;
    if (value !== 'it' && value !== 'en') return null;
    if (eq) return value;
    return value === 'it' ? 'en' : 'it';
}

export interface LanguageBranches {
    node: ts.ConditionalExpression;
    italian: ts.Expression;
    english: ts.Expression;
}

/** Tutti i ternari `language === 'it' ? A : B` (anche su più righe e con `!==`): il ramo italiano e quello inglese. */
export function findLanguageTernaries(sf: ts.SourceFile): LanguageBranches[] {
    const out: LanguageBranches[] = [];
    walkNodes(sf, node => {
        if (!ts.isConditionalExpression(node)) return;
        const lang = languageOfTest(node.condition);
        if (!lang) return;
        out.push(lang === 'it' ? { node, italian: node.whenTrue, english: node.whenFalse } : { node, italian: node.whenFalse, english: node.whenTrue });
    });
    return out;
}

/** Il testo dei letterali di un'espressione: stringhe, template (solo le parti fisse) e i rami di un ternario annidato. */
export function literalTexts(expr: ts.Expression): string[] {
    const e = unwrap(expr);
    if (ts.isStringLiteralLike(e)) return [e.text];
    if (ts.isTemplateExpression(e)) return [e.head.text, ...e.templateSpans.map(s => s.literal.text)];
    if (ts.isConditionalExpression(e)) return [...literalTexts(e.whenTrue), ...literalTexts(e.whenFalse)];
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.PlusToken) return [...literalTexts(e.left), ...literalTexts(e.right)];
    return [];
}

/** Numero di riga (1-based) di un nodo, per i messaggi. */
export function lineOf(sf: ts.SourceFile, node: ts.Node): number {
    return sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
}

/** Ultimo segmento di un accesso di proprietà (`a.b?.c` → `c`) e la catena senza l'ultimo (`a.b`), oppure null. */
export function splitAccess(expr: ts.Expression): { base: string; last: string } | null {
    const e = unwrap(expr);
    if (!ts.isPropertyAccessExpression(e)) return null;
    return { base: e.expression.getText().replace(/\s+/g, ''), last: e.name.text };
}
