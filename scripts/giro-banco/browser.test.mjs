import test from 'node:test';
import assert from 'node:assert/strict';
import { scegli } from './browser.mjs';

function pagina() {
    const scelte = [];
    let premuto = false, selezione;
    const menu = {
        first() { return this; }, nth() { return this; }, locator() { return this; }, filter() { return this; },
        getByRole() { return this; }, getByTestId(id) { return id === 'tab-pets' ? { click() {} } : this; }, or() { return this; },
        waitFor() {}, isVisible() { return false; },
        getAttribute() { return String(premuto); }, click() { premuto = !premuto; },
        selectOption(id) { selezione = id; scelte.push(id); }, inputValue() { return selezione; },
    };
    return { menu, scelte };
}

test('il ramo e le quattro risposte di Maestria passano dai menu', async () => {
    const { menu, scelte } = pagina();
    await scegli(menu, { a: 'ramo', valore: 'ramo' });
    await scegli(menu, { a: 'maestria', magie: ['a', 'b', 'c', 'd'] });
    assert.deepEqual(scelte, ['ramo', 'a', 'b', 'c', 'd']);
    await assert.rejects(scegli(menu, { a: 'maestria', magie: ['a'] }));
    menu.inputValue = () => 'altra';
    await assert.rejects(scegli(menu, { a: 'ramo', valore: 'ramo' }));
});

test('la specialità deve cambiare stato, una spunta già attiva è un errore', async () => {
    const { menu } = pagina();
    const c = { a: 'specialità', nome: 'Tracker' };
    await scegli(menu, c);
    await assert.rejects(scegli(menu, c));
});
