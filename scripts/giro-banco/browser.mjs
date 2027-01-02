// Ingresso Chromium del giro CI. Il kit QA gestisce archivio, comandi comuni, isolamento e avanzamento.
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { normalizzaArchivio, perApertura } from '../../src/certificazione/strati/volatiliJson.ts';
import { attendiSalvataggio, avviaProgressoBrowser, esegui, leggiParte, ripeti, ripetiParte } from '../qa/certificazione.mjs';
import { ascoltaSegnali, preparaUscita, REPO, richiediPlaywright, stato } from '../qa/ambiente-qa.mjs';
import { avviaAnteprima } from '../qa/vite-effimero.mjs';

const dedicati = new Set(['ramo', 'maestria', 'specialità']);

export async function scegli(page, c) {
    if (!dedicati.has(c.a)) return esegui(page, c);
    if (c.a === 'specialità') {
        await page.getByTestId('tab-pets').click();
        const carta = page.locator('.pet-card').filter({ has: page.locator('.pet-class-name') });
        const pulsante = carta.getByRole('button', { name: c.nome, exact: true });
        assert.equal(await pulsante.getAttribute('aria-pressed'), 'false');
        await pulsante.click();
        assert.equal(await pulsante.getAttribute('aria-pressed'), 'true');
        return;
    }
    await page.getByTestId('open-class').click();
    const mago = page.locator('.selection-modal').getByRole('button', { name: 'Wizard', exact: true });
    const schede = page.locator('.wizard-tab');
    await mago.or(schede.first()).first().waitFor();
    if (await mago.isVisible()) await mago.click();
    await schede.nth(c.a === 'ramo' ? 1 : 3).click();
    if (c.a === 'ramo') {
        const menu = page.getByTestId('wizard-rooted-branch').locator('select');
        await menu.selectOption(c.valore);
        assert.equal(await menu.inputValue(), c.valore);
    } else {
        assert.equal(c.magie.length, 4);
        for (const id of c.magie) {
            // Si cerca la lista contenente la magia, anche quando il libro salta un rango.
            const menu = page.locator('.mastery-select').filter({ has: page.locator('option[value="' + id + '"]') });
            await menu.selectOption(id);
            assert.equal(await menu.inputValue(), id);
        }
    }
    await page.locator('.modal-actions .btn-primary').click();
    await schede.first().waitFor({ state: 'hidden' });
}

// Lo stesso contratto di ripeti in qa/certificazione.mjs per i copioni con finestre dedicate.
// Confronto a ogni livello, poi doppia riapertura dalla UI. Nessuna iniezione di stato nella pagina.
export async function ripetiGiro(page, base, caso) {
    const { comandi, atteso, slugTalenti } = caso;
    if (!comandi.some(c => dedicati.has(c.a))) return ripeti(page, base, caso);
    page.setDefaultTimeout(15000);
    await page.goto(base + '/characters', { waitUntil: 'domcontentloaded' });
    let salvato;
    for (const c of comandi) {
        try {
            if (c.a === 'salva') salvato = await attendiSalvataggio(page, c.livello, c.atteso, slugTalenti);
            else await scegli(page, c);
        } catch (e) {
            throw new Error('L' + c.livello + ' ' + c.a + ' — ' + e.message, { cause: e });
        }
    }
    await page.locator('.topbar-menu-btn').click();
    await page.locator('.main-menu-sidebar').getByRole('button', { name: 'Back to Home', exact: true }).click();
    await page.getByRole('button', { name: 'Load Character', exact: true }).click();
    await page.waitForURL('**/characters');
    for (const prima of [true, false]) {
        await page.reload({ waitUntil: 'domcontentloaded' });
        if (prima) await page.getByTestId('open-character').click();
        await page.getByTestId('plan-ready-20').waitFor();
    }
    const archivio = await page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') ?? '[]'));
    assert.equal(archivio.length, 1, 'Archivio non isolato');
    const slug = id => slugTalenti[id] ?? id;
    assert.deepEqual(perApertura(salvato, slug), perApertura(archivio[0], slug));
    assert.deepEqual(normalizzaArchivio(archivio[0], x => x), atteso);
}

if (import.meta.main) {
    preparaUscita();
    const pg = leggiParte();
    const segnala = avviaProgressoBrowser(pg.length);
    richiediPlaywright();
    const { chromium, CHROMIUM_EXE } = await import('../qa/pw.mjs');
    let browser;
    try {
        const porta = Number(process.env.QA_PORT ?? 5310);
        assert(Number.isInteger(porta) && porta >= 5310 && porta <= 5390, 'QA_PORT fuori intervallo');
        stato.server = await avviaAnteprima(REPO, resolve(process.env.QA_BUILD), { da: porta, a: porta });
        ascoltaSegnali();
        browser = await chromium.launch({ executablePath: CHROMIUM_EXE, headless: true,
            args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
        stato.contesti.add(browser);
        process.exitCode = await ripetiParte(browser, 'http://localhost:' + stato.server.port, pg, segnala, ripetiGiro);
    } finally {
        await browser?.close();
        await stato.server?.chiudi();
    }
}
