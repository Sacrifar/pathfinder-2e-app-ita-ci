import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { diceBoxLifecycle } from '../../vite-plugins/dice-box-lifecycle';

const dist = 'node_modules/@3d-dice/dice-box/dist/';
const files = ['dice-box.es.js', 'world.onscreen.js'];

it('ignora il resize già in coda dopo la chiusura del mondo', () => {
    const path = dist + files[1];
    const code = diceBoxLifecycle().transform(readFileSync(path, 'utf8'), path)!.code;
    const method = code.slice(code.lastIndexOf('  resize(e) {')).split('\n  }')[0];
    const resize = new Function(`return ({${method}}}).resize`)();
    expect(() => resize.call({ disposed: true }, { width: 800, height: 600 })).not.toThrow();
});

it.each(files)('rejects a build with renamed %s', renamed => {
    const hooks = diceBoxLifecycle();
    for (const name of files) {
        const path = dist + name;
        hooks.transform(readFileSync(path, 'utf8'), name === renamed ? path.replace('.js', '.min.js') : path);
    }
    expect(() => hooks.generateBundle()).toThrow(renamed);
});

it('allows unrelated dev transforms and accepts both installed DiceBox modules in a build', () => {
    const hooks = diceBoxLifecycle();
    expect(hooks.transform('', '/src/App.tsx')).toBeUndefined();
    for (const name of files) {
        const path = dist + name;
        expect(hooks.transform(readFileSync(path, 'utf8'), path + '?v=1')?.code).toContain('  dispose() {');
    }
    expect(() => hooks.generateBundle()).not.toThrow();
});

it('detects changed private engine bindings before the first close', () => {
    const path = dist + files[1];
    const changed = readFileSync(path, 'utf8').replace(/C\(this, oe\)/g, 'C(this, renamed)');
    expect(() => diceBoxLifecycle().transform(changed, path)).toThrow(files[1]);
});
