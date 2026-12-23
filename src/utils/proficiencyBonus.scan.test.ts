import { globSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { expect, it } from 'vitest';

it('ogni chiamata a getProficiencyBonusForRank passa la variante salvo le esclusioni motivate', () => {
    const omissions: string[] = [];
    const files = globSync('**/*.{ts,tsx}', {
        cwd: 'src',
        exclude: ['**/*.test.*', '**/__fixtures__/**', 'utils/__reference__/**', 'audit/**', 'certificazione/**', 'data/{pf2e,generated,module,scripts,util}/**'],
    });
    for (const file of files) {
        const source = readFileSync(`src/${file}`, 'utf8');
        if (!source.includes('getProficiencyBonusForRank')) continue;
        const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest);
        function visit(node: ts.Node) {
            if (ts.isCallExpression(node) && node.expression.getText(tree).split('.').pop() === 'getProficiencyBonusForRank'
                && node.arguments.length < 3) omissions.push(file.replace(/\\/g, '/'));
            ts.forEachChild(node, visit);
        }
        visit(tree);
    }
    expect(omissions).toEqual([
        'utils/proficiencyTicks.ts', // con la variante il chiamante scarta la spunta prima del calcolo
    ]);
});
