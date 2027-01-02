// Node 24, come Giro banco. CERT_BROWSER, CERT_PARTE e CERT_PARTI come salvataggio.cert.test.ts.
// QA_BUILD indica una build di produzione già pronta. Senza QA_BUILD usa l'ambiente temporaneo del kit QA.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual } from 'node:util';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { normalizzaArchivio, perApertura } from '../../src/certificazione/strati/volatiliJson.ts';
import { progresso } from '../../src/certificazione/progresso.ts';
import { choiceTestId } from '../../src/utils/choiceTestId.ts';
import { ascoltaSegnali, avviaQa, preparaUscita, REPO, richiediPlaywright, stato } from './ambiente-qa.mjs';
import { avviaAnteprima } from './vite-effimero.mjs';

export function leggiParte({ CERT_BROWSER: dir, CERT_PARTE = '0', CERT_PARTI = '1' } = process.env) {
    if (!dir) throw new Error('Impostare CERT_BROWSER sulla cartella prodotta dal test salvataggio');
    const parte = Number(CERT_PARTE), parti = Number(CERT_PARTI);
    assert(Number.isSafeInteger(parte) && Number.isSafeInteger(parti) && parte >= 0 && parte < parti, 'Parte non valida');
    const dati = JSON.parse(readFileSync(join(dir, 'browser-' + parte + '-di-' + parti + '.json'), 'utf8'));
    const punta = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).trim();
    return verificaParte(dati, parte, parti, punta, pianoBrowser);
}

function pianoBrowser(parte, parti) {
    const env = { ...process.env, CERT_PARTE: String(parte), CERT_PARTI: String(parti) };
    delete env.CERT_BROWSER;
    // I venti archivi per PG superano il buffer predefinito di execFileSync.
    const output = execFileSync(process.execPath, [
        'node_modules/vite-node/vite-node.mjs', '--config', 'vitest.cert.config.ts', 'scripts/qa/piano-browser.mjs',
    ], { cwd: REPO, env, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    return JSON.parse(output.trim().split('\n').at(-1));
}

export function verificaParte(dati, parte, parti, punta, rigenera) {
    assert.equal(dati.esito, 'verde', 'Giro non verde');
    assert.equal(dati.punta, punta, 'Punta diversa');
    assert.equal(dati.parte, parte);
    assert.equal(dati.parti, parti);
    const { piano, risultati: attesi } = rigenera(parte, parti);
    assert.deepEqual(dati.piano, piano, 'Piano diverso dalla punta corrente');
    const ids = piano.filter((_, i) => i % parti === parte);
    assert(ids.length && new Set(ids).size === ids.length, 'Parte vuota o con duplicati');
    assert.deepEqual(dati.risultati.map(r => r.id), ids, 'PG assenti o fuori parte');
    for (const [i, { id, comandi, atteso, slugTalenti }] of dati.risultati.entries()) {
        const rigenerato = attesi[i];
        assert.equal(comandi.length, rigenerato.comandi.length, 'Numero di comandi diverso per ' + id);
        for (const [j, comando] of comandi.entries()) {
            assert.deepEqual(comando, rigenerato.comandi[j], 'Comando diverso per ' + id + ' alla posizione ' + (j + 1));
        }
        assert.deepEqual(atteso, rigenerato.atteso, 'Atteso finale diverso per ' + id);
        assert.deepEqual(slugTalenti, rigenerato.slugTalenti, 'Mappa dei talenti diversa per ' + id);
        assert.equal(atteso.name, id);
        assert.equal(atteso.level, 20);
        assert.equal(comandi[0]?.a, 'nuovo');
        assert.equal(comandi[0]?.nome, id);
        const salvataggi = comandi.filter(c => c.a === 'salva');
        assert.deepEqual(salvataggi.map(c => c.livello), Array.from({ length: 20 }, (_, i) => i + 1));
        for (const c of salvataggi) {
            assert.equal(c.atteso.name, id);
            assert.equal(c.atteso.level, c.livello);
        }
    }
    return dati.risultati;
}

// Sessione apre subito il nuovo PG, CharacterSheetPage lo crea senza migrare.
// Solo prima della prima apertura in Chromium mancano questi default di migrateCharacter.
// I campi presenti prevalgono sempre, anche se vuoti o errati.
function completaNuovo(pg) {
    return {
        archetypeDedications: {}, championData: {}, dailyFeatUses: {}, restCooldowns: {}, spellbook: {},
        tactics: { known: [], prepared: [] },
        guardianTaunt: { activeTaunts: [], maxTaunts: 1, shieldBonusActive: false, shieldBonusValue: 0,
            shieldSalvationUsed: false, armorBreakActive: false },
        ...pg,
    };
}

export async function attendiSalvataggio(page, livello, atteso, slugTalenti) {
    const fine = Date.now() + 15000;
    let precedente = null;
    let ultimo;
    while (Date.now() < fine) {
        // Attende solo una nuova scrittura reale. Non forza il flush del debounce.
        const copia = await page.waitForFunction(prima => {
            const json = localStorage.getItem('pf2e-characters');
            return json && json !== prima && json;
        }, precedente, { timeout: Math.max(1, fine - Date.now()) }).catch(e => {
            if (e.name !== 'TimeoutError') throw e;
        });
        if (!copia) break;
        precedente = await copia.jsonValue();
        await copia.dispose();
        const archivio = JSON.parse(precedente);
        if (!archivio.length) continue;
        assert.equal(archivio.length, 1, 'Archivio non isolato');
        const pg = completaNuovo(archivio[0]);
        ultimo = normalizzaArchivio(pg, id => slugTalenti[id] ?? id);
        if (isDeepStrictEqual(ultimo, atteso)) return pg;
    }
    assert.deepStrictEqual(ultimo, atteso);
    throw new Error('Salvataggio assente L' + livello);
}

export async function esegui(page, c) {
    const trova = id => page.getByTestId(id);
    const clic = id => trova(id).click();
    const riga = id => clic('plan-' + id);
    const conferma = async () => {
        const pulsante = page.locator('.modal-footer .modal-btn-primary');
        await pulsante.click();
        await pulsante.waitFor({ state: 'hidden' });
    };
    const scegli = async (id, valore) => {
        const casella = trova('plan-' + id);
        await casella.waitFor();
        const menu = casella.locator('select');
        if (await menu.count()) return menu.selectOption(valore);
        await casella.click();
        // L'abilità del background (riga `choice-…`) ha la finestra delle scelte della scheda, non quella del piano
        const modale = page.locator(id.startsWith('choice-') ? '.selection-modal' : '.plan-choice-modal');
        await modale.waitFor();
        if (await modale.locator('input.choice-select').count()) await modale.locator('input.choice-select').fill(valore);
        else if (await modale.locator('select.choice-select').count()) await modale.locator('select.choice-select').selectOption(valore);
        else await clic('option-' + choiceTestId(valore));
        await conferma();
    };
    const { livello, nome } = c;
    switch (c.a) {
        case 'nuovo':
            await trova('new-character').click({ timeout: 90000 });
            await trova('edit-name').click({ timeout: 90000 });
            await trova('character-name').fill(nome);
            await trova('character-name').press('Enter');
            break;
        case 'stirpe': case 'background': case 'classe': case 'retaggio': {
            const id = { stirpe: 'ancestry', background: 'background', classe: 'class', retaggio: 'heritage' }[c.a];
            await riga(id);
            await clic(id + '-' + c.id);
            await conferma();
            break;
        }
        case 'specializzazione': case 'scelta': case 'sostituzioni':
            await scegli(c.id, c.valore);
            break;
        case 'aumenti iniziali':
            await riga('boosts');
            for (const [fonte, scelte] of Object.entries(c.fonti)) {
                if (fonte === 'background') {
                    for (const [i, stat] of scelte.entries()) await clic('boost-background-' + i + '-' + stat);
                    continue;
                }
                const prefisso = 'boost-' + fonte + '-';
                // AbilityBoostModal popola le fonti in un effetto. evaluateAll non aspetta:
                // alla riapertura un falso elenco vuoto fa spegnere le scelte già attive.
                const opzioni = '[data-testid^="' + prefisso + '"]';
                await page.locator(opzioni).first().waitFor();
                const selezionati = await page.locator(opzioni + '.selected')
                    .evaluateAll(lista => lista.map(x => x.dataset.testid));
                const richiesti = scelte.map(s => prefisso + s);
                for (const id of selezionati) if (!richiesti.includes(id)) await clic(id);
                for (const id of richiesti) if (!selezionati.includes(id)) await clic(id);
            }
            await conferma();
            break;
        case 'aumenti':
            await riga('boosts' + livello);
            for (const stat of c.nomi) await clic('increase-' + stat);
            await conferma();
            break;
        case 'addestramento':
            await riga('skillTraining');
            for (const skill of c.ids) {
                const b = trova('train-' + skill);
                if (!(await b.getAttribute('class')).split(' ').includes('selected')) await b.click();
            }
            await conferma();
            break;
        case 'abilità':
            await riga('skillIncrease' + livello);
            await clic('skill-' + choiceTestId(c.id));
            await conferma();
            break;
        case 'intelligenza':
            await riga('intBonusSkills' + livello);
            await clic('int-lore');
            for (const lore of c.nomi) await clic('lore-' + choiceTestId(lore));
            await conferma();
            break;
        case 'lingue':
            await page.locator('[data-choice-id^="choice-languages-"][data-choice-id$="-' + c.indice + '"]').click();
            await clic('language-' + c.id);
            await conferma();
            break;
        case 'talento': case 'talento retaggio':
            if (c.a === 'talento retaggio') await riga('heritageFeat');
            else await page.locator('[data-choice-id^="' + c.posto + 'Feat' + livello + '-"]').first().click();
            await trova('feat-search').fill(nome);
            // Alcuni nomi compaiono anche nei prerequisiti di un'altra scheda.
            const tabs = page.locator('.feat-kind-tabs [role="tab"]');
            if (await tabs.count()) await tabs.last().click();
            await clic('feat-' + c.id);
            await conferma();
            break;
        case 'concessione':
            // Una concessione avviene da sola. Verifica la copia nella linguetta, senza riprenderla.
            await clic('tab-feats');
            await trova('owned-' + c.id).nth(c.copia).waitFor();
            break;
        case 'racket':
            await clic('open-class');
            await clic('racket');
            await trova(c.id).selectOption(c.valore);
            // Una dedizione con finestra propria fa tornare ClassModalHost alla scelta della classe.
            await page.locator('.class-modal-close').or(
                page.locator('.selection-modal').filter({ has: page.getByRole('heading', { name: 'Class mechanics', exact: true }) })
                    .getByRole('button', { name: 'Close', exact: true })
            ).click();
            break;
        case 'divinità':
            await clic('tab-details');
            await page.locator('.deity-field .select-deity-btn').click();
            await clic('deity-' + nome);
            await page.locator('.deity-browser-modal .select-deity-btn').click();
            break;
        case 'santità':
            await clic('tab-details');
            await page.locator('#sanctification-select').selectOption(c.valore);
            break;
        case 'istinto': {
            await clic('open-class');
            const modale = page.locator('.barbarian-modal-content');
            await modale.locator('.barbarian-tab').nth(1).click();
            const menu = modale.locator('.rage-instinct-field select');
            const [valore, danno] = c.valore.split('/');
            const scelta = c.campo === 'elementalEvolution' ? menu.last() : menu.first();
            await scelta.selectOption(valore);
            if (danno && valore !== 'fire') await menu.nth(1).selectOption(danno);
            await page.locator('.modal-actions .btn-primary:visible').click();
            await modale.waitFor({ state: 'hidden' });
            break;
        }
        case 'abilità extra': {
            // Stylish Tricks: le caselle del 3°, del 7° e del 15° nella linguetta dello stile della finestra di classe
            await clic('open-class');
            const modale = page.locator('.swashbuckler-modal-content');
            await modale.locator('.swashbuckler-tab').nth(1).click();
            const menu = modale.locator('.stylish-tricks select').nth(c.indice);
            await menu.selectOption(c.valore);
            assert.equal(await menu.inputValue(), c.valore);
            await page.locator('.class-modal-close:visible').click();
            await modale.waitFor({ state: 'hidden' });
            break;
        }
        case 'finestra': {
            // L'abilità del Pistolero e le formule delle Scienze Alchemiche: un menu nella seconda linguetta della finestra di classe
            const classe = c.campo === 'pistoleroSkill' ? 'gunslinger' : 'investigator';
            await clic('open-class');
            const modale = page.locator('.' + classe + '-modal-content');
            await modale.locator('.' + classe + '-tab').nth(1).click();
            const menu = modale.locator(classe === 'gunslinger' ? 'select' : 'select[aria-label="formula"]').first();
            await menu.selectOption(c.valore);
            if (classe === 'investigator') await menu.locator('xpath=following-sibling::button').click();
            else assert.equal(await menu.inputValue(), c.valore);
            await page.locator('.class-modal-close:visible').click();
            await modale.waitFor({ state: 'hidden' });
            break;
        }
        case 'scelta classe': {
            await page.locator('[data-testid^="plan-choice-' + c.id + '-"]').click();
            await page.locator('.selection-modal select.choice-select').selectOption(c.valore);
            await conferma();
            break;
        }
        case 'preparato': {
            await clic('tab-spells');
            if (c.rango === 0) {
                const slot = page.locator('.spell-actions-row select:visible:not(.archetype-spellcasting-section *)')
                    .and(page.getByRole('combobox', { name: new RegExp('^(Prepared cantrips|Trucchetti preparati) ' + (c.indice + 1) + '$') }));
                await slot.selectOption(c.id);
                assert.equal(await slot.inputValue(), c.id);
                break;
            }
            const rango = trova('rank-' + c.rango);
            if (await rango.getAttribute('aria-expanded') === 'false') await rango.click();
            // Gli slot si riempiono in ordine: il primo vuoto è quello del copione
            await page.locator('#spell-rank-rows-' + c.rango + ' .spell-row.placeholder:not(.miraculous-slot)').first().click();
            await clic('filter-rank-' + c.rango);
            await trova('spell-search').fill(nome);
            await clic('spell-' + c.id);
            await clic('add-spell');
            break;
        }
        case 'compagno':
            await clic('tab-pets');
            await clic('add-pet');
            await clic('animal-companion');
            await clic('companion-' + c.tipo);
            await trova('pet-name').fill(nome);
            await clic('save-pet');
            break;
        case 'formula':
            await clic('tab-crafting');
            if (c.alchemica) await page.locator('#alchemical-crafting-formula-' + c.indice).click();
            else {
                await clic('add-formula');
                await trova('formula-search').fill(nome);
            }
            await page.locator('[data-formula-id="' + c.id + '"]').click();
            if (c.alchemica) await conferma();
            break;
        case 'repertorio':
            await clic('tab-spells');
            await trova('learn-spell').waitFor();
            break;
        case 'incantesimo':
            await clic('learn-spell');
            await clic('filter-rank-' + c.rango);
            await trova('spell-search').fill(nome);
            await clic('spell-' + c.id);
            await clic('add-spell');
            break;
        case 'firma': {
            await clic('tab-spells');
            const rango = trova('rank-' + c.rango);
            if (await rango.getAttribute('aria-expanded') === 'false') await rango.click();
            await page.locator('#spell-rank-rows-' + c.rango).getByTestId('signature-' + c.id).check();
            break;
        }
        case 'livello': await clic('level-up'); break;
        default: throw new Error('Comando sconosciuto ' + c.a);
    }
    await trova('plan-ready-' + livello).waitFor();
}

export async function ripeti(page, base, { id, comandi, atteso, slugTalenti }) {
    page.setDefaultTimeout(15000);
    await page.goto(base + '/characters', { waitUntil: 'domcontentloaded' });
    let salvato;
    for (const c of comandi) {
        try {
            if (c.a === 'salva') {
                salvato = await attendiSalvataggio(page, c.livello, c.atteso, slugTalenti);
                console.log(id + ' L' + c.livello + ' salvato');
            } else await esegui(page, c);
        } catch (e) {
            throw new Error((c.a === 'salva' ? 'Salva L' + c.livello : JSON.stringify(c)) + ' — ' + e.message);
        }
    }
    // La creazione usa /sheet senza id. Le finestre di classe possono aggiungere
    // voci alla cronologia, quindi torniamo alla lista dai comandi della scheda.
    await page.locator('.topbar-menu-btn').click();
    await page.locator('.main-menu-sidebar').getByRole('button', { name: 'Back to Home', exact: true }).click();
    await page.getByRole('button', { name: 'Load Character', exact: true }).click();
    await page.waitForURL('**/characters');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByTestId('open-character').click();
    await page.getByTestId('plan-ready-20').waitFor();
    // Una seconda navigazione scarica la scrittura silenziosa della prima apertura (beforeunload).
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByTestId('plan-ready-20').waitFor();
    const archivio = await page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') ?? '[]'));
    assert.equal(archivio.length, 1, 'Archivio non isolato');
    const slug = id => slugTalenti[id] ?? id;
    assert.deepStrictEqual(perApertura(salvato, slug), perApertura(archivio[0], slug));
    // Dopo la riapertura richiediamo anche la rappresentazione esatta del test.
    assert.deepStrictEqual(normalizzaArchivio(archivio[0], slug => slug), atteso);
}

export function avviaProgressoBrowser(totali) {
    // Oltre ai nomi distinti, verifica che ingresso e uscita siano cartelle diverse anche tramite alias.
    const { CERT_PROGRESSO, CERT_BROWSER } = process.env;
    if (CERT_PROGRESSO) {
        mkdirSync(CERT_PROGRESSO, { recursive: true });
        const origine = statSync(CERT_BROWSER, { bigint: true });
        const destinazione = statSync(CERT_PROGRESSO, { bigint: true });
        assert(origine.dev !== destinazione.dev || origine.ino !== destinazione.ino,
            'CERT_BROWSER e CERT_PROGRESSO devono indicare cartelle diverse');
    }
    return progresso('browser', totali);
}

export async function ripetiParte(browser, base, pg, segnala, eseguiCaso = ripeti) {
    let rossi = 0;
    for (const caso of pg) {
        const inizio = Date.now();
        const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US',
            reducedMotion: 'reduce', serviceWorkers: 'block' });
        let scarti = 0;
        try {
            const page = await ctx.newPage();
            const errori = [];
            page.on('pageerror', e => errori.push(e.message));
            await eseguiCaso(page, base, caso);
            assert.deepEqual(errori, []);
            console.log('OK ' + caso.id + ' — ' + caso.comandi.length + ' comandi, archivio identico');
        } catch (e) {
            rossi++;
            scarti = 1;
            console.error('KO ' + caso.id + ' — ' + e.message);
        } finally { await ctx.close(); }
        segnala(caso.id, scarti);
        console.log(caso.id + ' Chromium ' + (Date.now() - inizio) + ' ms');
    }
    console.log((pg.length - rossi) + '/' + pg.length + ' PG conformi');
    return rossi ? 1 : 0;
}

if (import.meta.main) {
    preparaUscita();
    console.time('Verifica e rigenerazione dei copioni');
    const pg = leggiParte();
    console.timeEnd('Verifica e rigenerazione dei copioni');
    const segnala = avviaProgressoBrowser(pg.length);
    richiediPlaywright();
    const { chromium, CHROMIUM_EXE } = await import('./pw.mjs');
    let browser;
    let codice;
    try {
        if (process.env.QA_BUILD) {
            const porta = Number(process.env.QA_PORT ?? 5310);
            assert(Number.isInteger(porta) && porta >= 5310 && porta <= 5390, 'QA_PORT fuori intervallo');
            stato.server = await avviaAnteprima(REPO, resolve(process.env.QA_BUILD), { da: porta, a: porta });
            ascoltaSegnali();
        } else await avviaQa({ riusaBuild: true });
        const base = 'http://localhost:' + stato.server.port;
        console.log('Anteprima ' + base + ', ' + pg.length + ' PG');
        browser = await chromium.launch({ executablePath: CHROMIUM_EXE, headless: true,
            args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] });
        stato.contesti.add(browser);
        codice = await ripetiParte(browser, base, pg, segnala);
    } finally {
        await browser?.close();
        await stato.server?.chiudi();
    }
    process.exitCode = codice;
}
