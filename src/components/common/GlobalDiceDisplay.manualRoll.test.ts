import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { manualRollLabel } from '../../utils/rollLabel';

// B486: il Tiro rapido (d4, d6...) deve titolarsi con `manualRollLabel` (titolo + parti bilingui del registro di sessione).
// GlobalDiceDisplay monta il dado 3D e non si renderizza nei test: lo leggiamo come ALBERO (AST), non come testo. Il controllo guarda
// i collegamenti che contano (lingua di useLanguage -> manualRollLabel -> rollDice con le parti) e non dipende da spazi, a capo, ordine
// delle istruzioni o nomi delle variabili locali.
const file = join(__dirname, 'GlobalDiceDisplay.tsx');
const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

function walk(node: ts.Node, visit: (n: ts.Node) => void) {
    visit(node);
    ts.forEachChild(node, child => walk(child, visit));
}
function find<T extends ts.Node>(root: ts.Node, guard: (n: ts.Node) => n is T): T[] {
    const out: T[] = [];
    walk(root, n => { if (guard(n)) out.push(n); });
    return out;
}
const calleeName = (call: ts.CallExpression) => (ts.isIdentifier(call.expression) ? call.expression.text : '');
const identifierText = (node: ts.Node | undefined) => (node && ts.isIdentifier(node) ? node.text : undefined);

/** Nome locale con cui una destrutturazione `const { key: local } = ...` (o `{ key }`) espone `key` */
function boundNames(pattern: ts.BindingName): Record<string, string> {
    const names: Record<string, string> = {};
    if (!ts.isObjectBindingPattern(pattern)) return names;
    for (const element of pattern.elements) {
        const local = identifierText(element.name);
        const key = element.propertyName ? identifierText(element.propertyName) : local;
        if (local && key) names[key] = local;
    }
    return names;
}
/** Valore di una proprieta' di un object literal (shorthand o `chiave: valore`) come identificatore */
function propertyIdentifier(literal: ts.ObjectLiteralExpression, key: string): string | undefined {
    for (const prop of literal.properties) {
        if (ts.isShorthandPropertyAssignment(prop) && prop.name.text === key) return prop.name.text;
        if (ts.isPropertyAssignment(prop) && identifierText(prop.name) === key) return identifierText(prop.initializer);
    }
    return undefined;
}

// `const { t, language } = useLanguage()` del componente: i nomi locali di t e language
const useLanguageDeclaration = find(source, (n): n is ts.VariableDeclaration =>
    ts.isVariableDeclaration(n) && !!n.initializer && ts.isCallExpression(n.initializer) && calleeName(n.initializer) === 'useLanguage')[0];
const lang = useLanguageDeclaration ? boundNames(useLanguageDeclaration.name) : {};

const handlerDeclaration = find(source, (n): n is ts.VariableDeclaration =>
    ts.isVariableDeclaration(n) && identifierText(n.name) === 'handleManualRoll')[0];
const handler = handlerDeclaration?.initializer && (ts.isArrowFunction(handlerDeclaration.initializer) || ts.isFunctionExpression(handlerDeclaration.initializer))
    ? handlerDeclaration.initializer : undefined;

describe('handleManualRoll usa manualRollLabel (lettura ad albero del componente)', () => {
    it('il gestore e useLanguage esistono (altrimenti gli altri controlli non dicono nulla)', () => {
        expect(useLanguageDeclaration, 'useLanguage() destrutturato nel componente').toBeDefined();
        expect(lang.t).toBeTruthy();
        expect(lang.language).toBeTruthy();
        expect(handler, 'const handleManualRoll = (...) => ...').toBeDefined();
    });

    it('titolo e parti vengono da manualRollLabel(sides, t, language) con la lingua CORRENTE di useLanguage', () => {
        const sidesParam = handler!.parameters[0] && identifierText(handler!.parameters[0].name);
        const calls = find(handler!, (n): n is ts.CallExpression => ts.isCallExpression(n) && calleeName(n) === 'manualRollLabel');
        expect(calls).toHaveLength(1);
        const [sides, translate, language] = calls[0].arguments;
        expect(identifierText(sides)).toBe(sidesParam);
        expect(identifierText(translate)).toBe(lang.t);
        // la lingua e' proprio quella del contesto: niente lingua fissa, invertita o ricalcolata
        expect(identifierText(language)).toBe(lang.language);
    });

    it('titolo e parti prodotti da manualRollLabel arrivano a rollDice (le parti localizzano il registro di sessione)', () => {
        const label = find(handler!, (n): n is ts.VariableDeclaration => ts.isVariableDeclaration(n) && !!n.initializer
            && ts.isCallExpression(n.initializer) && calleeName(n.initializer) === 'manualRollLabel')[0];
        const produced = boundNames(label.name);
        expect(produced.label).toBeTruthy();
        expect(produced.labelParts).toBeTruthy();
        const rolls = find(handler!, (n): n is ts.CallExpression => ts.isCallExpression(n) && calleeName(n) === 'rollDice');
        expect(rolls).toHaveLength(1);
        const [formula, title, options] = rolls[0].arguments;
        expect(formula).toBeDefined();
        expect(identifierText(title)).toBe(produced.label);
        expect(options && ts.isObjectLiteralExpression(options)).toBe(true);
        expect(propertyIdentifier(options as ts.ObjectLiteralExpression, 'labelParts')).toBe(produced.labelParts);
    });

    it('nessuna etichetta composta a mano nel gestore (stringhe o chiavi del titolo)', () => {
        const texts: string[] = [];
        walk(handler!, n => { if (ts.isStringLiteralLike(n)) texts.push(n.text); if (ts.isTemplateExpression(n)) texts.push(n.head.text, ...n.templateSpans.map(s => s.literal.text)); });
        expect(texts.filter(text => /manual|manuale/i.test(text))).toEqual([]);
    });

    it('il pulsante del pannello chiama handleManualRoll con le facce del dado', () => {
        const outside = find(source, (n): n is ts.CallExpression => ts.isCallExpression(n) && calleeName(n) === 'handleManualRoll')
            .filter(call => !(handler && call.pos >= handler.pos && call.end <= handler.end));
        expect(outside.length).toBeGreaterThan(0);
        // e dentro un onClick
        const wired = outside.some(call => {
            let node: ts.Node | undefined = call;
            while (node && !ts.isJsxAttribute(node)) node = node.parent;
            return !!node && ts.isJsxAttribute(node) && node.name.getText(source) === 'onClick';
        });
        expect(wired).toBe(true);
    });
});

describe('le chiavi di etichetta del tiro esistono in entrambe le lingue', () => {
    const dicts: Array<[string, Record<string, string>]> = [['en', en], ['it', itDict]];

    it('ui.manualRoll: testo non vuoto in en.ts e in it.ts, e diverso fra le due (la lingua conta)', () => {
        for (const [name, dict] of dicts) {
            expect(typeof dict['ui.manualRoll'], `ui.manualRoll in ${name}.ts`).toBe('string');
            expect(dict['ui.manualRoll'].trim().length, `ui.manualRoll vuota in ${name}.ts`).toBeGreaterThan(0);
        }
        expect(itDict['ui.manualRoll']).not.toBe(en['ui.manualRoll']);
    });

    it('le parti del tiro rapido portano il testo di en.ts e di it.ts, ciascuno nella sua lingua (mai invertite)', () => {
        const { labelParts } = manualRollLabel(8, key => key, 'en');
        const bilingual = labelParts.find((p): p is { en: string; it: string } => 'en' in p && 'it' in p);
        expect(bilingual).toEqual({ en: en['ui.manualRoll'], it: itDict['ui.manualRoll'] });
    });

    it('ogni chiave `k` scritta nelle parti di GlobalDiceDisplay (anche via variabile) esiste in en.ts e in it.ts', () => {
        const keys = new Set<string>();
        // Valori di `k` che il test non sa risolvere in stringhe letterali (template con ${...}, chiamate, accessi, variabili senza
        // inizializzatore leggibile): non vanno saltati in silenzio, altrimenti una chiave sbagliata o dinamica passerebbe senza controllo.
        const unresolved: string[] = [];
        const lineOf = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;

        /** Tutte le stringhe letterali che l'espressione puo' valere, o null se non e' risolvibile staticamente */
        const resolveLiterals = (expr: ts.Expression, seen: Set<string> = new Set()): string[] | null => {
            if (ts.isStringLiteralLike(expr)) return [expr.text]; // anche il template senza sostituzioni
            if (ts.isParenthesizedExpression(expr) || ts.isAsExpression(expr) || ts.isNonNullExpression(expr)) return resolveLiterals(expr.expression, seen);
            if (ts.isConditionalExpression(expr)) {
                const a = resolveLiterals(expr.whenTrue, seen);
                const b = resolveLiterals(expr.whenFalse, seen);
                return a && b ? [...a, ...b] : null;
            }
            if (ts.isIdentifier(expr)) {
                // `{ k: attackKey }`: l'inizializzatore di `const attackKey = ...` (una sola dichiarazione, senza cicli)
                if (seen.has(expr.text)) return null;
                const declarations = find(source, (n): n is ts.VariableDeclaration => ts.isVariableDeclaration(n) && identifierText(n.name) === expr.text);
                if (declarations.length !== 1 || !declarations[0].initializer) return null;
                return resolveLiterals(declarations[0].initializer, new Set(seen).add(expr.text));
            }
            return null;
        };

        /**
         * Nome di una proprieta' come stringhe letterali: `k`, `'k'`, `"k"`, `` `k` `` e `['k']` (anche calcolato da una costante o da una
         * ternaria). `null` se il nome e' calcolato e non risolvibile (`[nome]: ...`): potrebbe valere `k`, quindi va contato come non risolto.
         */
        const propertyNames = (name: ts.PropertyName): string[] | null => {
            if (ts.isComputedPropertyName(name)) return resolveLiterals(name.expression);
            if (ts.isIdentifier(name) || ts.isStringLiteralLike(name) || ts.isNumericLiteral(name) || ts.isPrivateIdentifier(name)) return [name.text];
            return null;
        };
        for (const prop of find(source, (n): n is ts.PropertyAssignment => ts.isPropertyAssignment(n))) {
            const names = propertyNames(prop.name);
            if (names === null) {
                unresolved.push(`riga ${lineOf(prop)}: ${prop.getText(source)} (nome della proprieta' calcolato e non risolvibile: potrebbe essere \`k\`)`);
                continue;
            }
            if (!names.includes('k')) continue;
            const literals = resolveLiterals(prop.initializer);
            if (literals) literals.forEach(key => keys.add(key));
            else unresolved.push(`riga ${lineOf(prop)}: ${prop.getText(source)}`);
        }
        // `k` scritto in forma abbreviata (`{ k }`): anche questa non e' una stringa letterale
        for (const prop of find(source, (n): n is ts.ShorthandPropertyAssignment => ts.isShorthandPropertyAssignment(n) && n.name.text === 'k')) {
            unresolved.push(`riga ${lineOf(prop)}: ${prop.getText(source)} (forma abbreviata)`);
        }
        expect(unresolved, `valori di \`k\` non risolvibili in stringhe letterali (il controllo non puo' verificarli):\n${unresolved.join('\n')}`).toEqual([]);
        expect(keys.size).toBeGreaterThan(0);
        for (const key of keys) for (const [name, dict] of dicts) {
            expect(typeof dict[key], `chiave di etichetta «${key}» mancante in ${name}.ts`).toBe('string');
        }
    });
});
