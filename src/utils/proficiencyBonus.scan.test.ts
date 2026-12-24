import { globSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

// TypeScript checks arity. Also reject an explicit opt-out, including renamed imports.
const variantIndex = new Map([
    ['getProficiencyBonusForRank', 2], ['calculateProficiencyBonusWithVariant', 2],
    ['mythicProficiencyBonus', 1], ['proficiencyLevel', 1],
]);

it('nessuna variante disabilitata a mano salvo le esclusioni motivate', () => {
    const omissions: string[] = [];
    const files = globSync('**/*.{ts,tsx}', {
        cwd: 'src',
        exclude: ['**/*.test.*', '**/__fixtures__/**', 'utils/__reference__/**', 'audit/**', 'certificazione/**', 'data/{pf2e,generated,module,scripts,util}/**'],
    });
    for (const file of files) {
        const source = readFileSync(`src/${file}`, 'utf8');
        if (![...variantIndex.keys()].some(name => source.includes(name))) continue;
        const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
        const names = new Map(variantIndex);
        for (const statement of tree.statements) {
            if (!ts.isImportDeclaration(statement)) continue;
            const bindings = statement.importClause?.namedBindings;
            if (!bindings || !ts.isNamedImports(bindings)) continue;
            for (const spec of bindings.elements) {
                const index = spec.propertyName && variantIndex.get(spec.propertyName.text);
                if (index !== undefined) names.set(spec.name.text, index);
            }
        }
        function visit(node: ts.Node) {
            if (ts.isCallExpression(node)) {
                const name = node.expression.getText(tree).split('.').pop()!;
                const index = names.get(name);
                let arg = index === undefined ? undefined : node.arguments[index];
                while (arg && (ts.isParenthesizedExpression(arg) || ts.isAsExpression(arg) || ts.isNonNullExpression(arg))) arg = arg.expression;
                if (arg && (arg.kind === ts.SyntaxKind.FalseKeyword || ts.isIdentifier(arg) && arg.text === 'undefined')) {
                    omissions.push(`${file.replace(/\\/g, '/')}: ${name}`);
                }
            }
            ts.forEachChild(node, visit);
        }
        visit(tree);
    }
    expect(omissions).toEqual([]); // nessun lettore del PG deve forzare le regole normali
});
