// Guardia di layout: gli avvisi fissi in basso non coprono comandi. È il passo «avvisi» di `npm run qa:lingua-layout` (da sola:
// `npm run qa:lingua-layout -- --solo avvisi`): la build di QA mette in window.__qaAvvisi le funzioni che alzano gli avvisi
// (ambiente-qa.mjs). I casi coperti diventano voci `avviso-copre` confrontate con l'elenco noto del comando.
// Criterio: con una finestra aperta nessun avviso sta sopra un comando; sulla scheda e sulle pagine si può sempre scorrere via ogni
// comando da un avviso fisso; l'avviso di 3 secondi lascia passare il tocco.
import path from 'node:path';
import { launch, openFixture, ready, done, BASE, altroTelefono, pagineTelefono } from './lib.mjs';
import { preparaTelefono } from './layout-schermate.mjs';
import { inParallelo } from './parallelo.mjs';
import { blocchiAvvisi } from './avvisi-matrice.mjs';
import { voce } from './testi-app.mjs';

const NOTICES = '.action-notice, .storage-error-notice, .pwa-update-notice';

/** Comandi in primo piano sotto il riquadro di un avviso, e pulsanti di un avviso nascosti da un altro */
const covered = page => page.evaluate((sel) => {
    const notices = [...document.querySelectorAll(sel)].filter(n => n.textContent.trim() && getComputedStyle(n).opacity !== '0');
    const out = [];
    for (const notice of notices) {
        // un avviso accorciato scorre dentro di sé: il pulsante conta nascosto solo se non lo si raggiunge nemmeno così
        for (const button of notice.querySelectorAll('button')) {
            button.scrollIntoView({ block: 'nearest' });
            const r = button.getBoundingClientRect();
            if (!button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2))) out.push(`pulsante dell'avviso «${button.innerText}» nascosto`);
        }
        notice.scrollTop = 0;
    }
    const rects = notices.map(n => ({ name: n.className.split(' ')[0], r: n.getBoundingClientRect() }));
    const hidden = [...document.querySelectorAll(sel)];
    const before = hidden.map(e => e.style.visibility);
    hidden.forEach(e => { e.style.visibility = 'hidden'; });
    const clickable = 'button, a[href], input, select, textarea, [role=button], [role=tab], summary, .choice-content, .browser-item';
    for (const el of document.querySelectorAll(clickable)) {
        if (hidden.some(h => h.contains(el))) continue;
        const r = el.getBoundingClientRect();
        for (const { name, r: n } of rects) {
            const w = Math.min(r.right, n.right) - Math.max(r.left, n.left);
            const h = Math.min(r.bottom, n.bottom) - Math.max(r.top, n.top);
            if (w <= 1 || h <= 1) continue;
            if (!el.contains(document.elementFromPoint(Math.max(r.left, n.left) + w / 2, Math.max(r.top, n.top) + h / 2))) continue;
            out.push(`${name} su «${(el.innerText || el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.className).toString().trim().replace(/\s+/g, ' ').slice(0, 30)}»`);
        }
    }
    hidden.forEach((e, i) => { e.style.visibility = before[i]; });
    return [...new Set(out)];
}, NOTICES);

const scrollToEnd = page => page.evaluate(() => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    for (const el of document.querySelectorAll('*')) {
        if (el.scrollHeight > el.clientHeight + 2 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight;
    }
});

const raise = {
    action: page => page.evaluate(() => {
        const lang = localStorage.getItem('pf2e-language');
        window.__qaAvvisi.showActionNotice(lang === 'it' ? 'Tocca di nuovo «Accedi con Google» per aprire la finestra di accesso.' : 'Tap “Sign in with Google” again to open the sign-in window.');
    }),
    content: page => page.evaluate(() => { window.__qaAvvisi.chunkRecovery.report({ chunk: false }); }),
    storage: page => page.evaluate(() => {
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
            if (k === 'pf2e-characters') throw new DOMException('quota', 'QuotaExceededError');
            return set.call(this, k, v);
        };
        window.__qaAvvisi.saveCharacters(JSON.parse(localStorage.getItem('pf2e-characters') || '[]'), { immediate: true });
    }),
};

/** Le combinazioni di avvisi fissi da provare */
const PERSISTENT = {
    'errore di salvataggio': async page => { await raise.storage(page); await page.locator('.storage-error-notice').waitFor(); },
    'errore ridotto': async page => { await raise.storage(page); await page.locator('.storage-error-notice__collapse').click(); },
    'contenuti non caricati': async page => { await raise.content(page); await page.locator('.pwa-update-notice').waitFor(); },
    'errore e contenuti': async page => { await raise.storage(page); await raise.content(page); await page.locator('.pwa-update-notice').waitFor(); },
};

const sheetTab = (page, re) => page.locator('.mobile-sheet-tabs [role=tab]').filter({ hasText: re }).first().click();
const buildTab = async (page, mobile, nuova) => {
    if (nuova) {
        await altroTelefono(page);
        await page.locator('.phone-links').getByRole('button', { name: /Creazione e livelli|Creation and levels/i }).click();
    } else if (mobile) await sheetTab(page, /Creazione|Build/i);
};
const choice = (page, mobile, re) => page.locator(mobile ? 'button.mobile-build-choice' : '.choice-content', { hasText: re }).first().click();
const DIALOGS = {
    // posto vuoto: Annulla, Svuota, Seleziona
    'selettore talenti': async (page, mobile, nuova) => { await buildTab(page, mobile, nuova); await choice(page, mobile, voce('builder.skillFeat')); },
    // posto pieno: si aggiunge «Rimuovi»
    'selettore con Rimuovi': async (page, mobile, nuova) => {
        await buildTab(page, mobile, nuova);
        await choice(page, mobile, voce('builder.generalFeat'));
        await page.waitForTimeout(500);
        const edit = page.locator('.modal-overlay button', { hasText: /^(Modifica|Change|Edit)$/ }).first();
        if (await edit.count()) await edit.click();
    },
    // Nella classica entrambi i pulsanti stanno in Difesa. Nella nuova sono in Altro e Stato.
    'riposo': async (page, mobile, nuova) => {
        if (nuova) await altroTelefono(page);
        else if (mobile) await sheetTab(page, /Difesa|Defense/i);
        await page.getByRole('button', { name: mobile && !nuova ? /Riposo e recupero|Rest and recover/ : /^(Riposo|Rest)$/ }).first().click();
    },
    'condizioni': async (page, mobile, nuova) => {
        if (nuova) await page.locator('.phone-dock').getByRole('button', { name: /^(Stato|Status)$/ }).click();
        else if (mobile) await sheetTab(page, /Difesa|Defense/i);
        await page.getByRole('button', { name: mobile ? /Aggiungi Condizione|Add Condition/i : /\+ ?Cond/ }).first().click();
    },
};

const PAGINE = ['/', '/characters', '/browse/feats', '/gm/monsters'];
const mutate = c => { c.feats = c.feats.filter(f => f.slotType !== 'skill'); };

/** La finestra resta usabile: × e pulsanti del piede si toccano davvero (un piede tagliato o sotto un avviso non risulta «coperto» sopra) */
const finestra = page => page.evaluate(() => {
    const panel = [...document.querySelectorAll('.modal-overlay > *, .hp-modal-overlay > *')].pop();
    if (!panel) return null;
    const unreachable = [...panel.querySelectorAll('.modal-close, [class*=footer] button')].filter(button => {
        if (getComputedStyle(button).pointerEvents === 'none') return false;
        const r = button.getBoundingClientRect();
        return r.width > 0 && !button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }).map(button => (button.innerText || '×').trim().slice(0, 30));
    return { h: Math.round(panel.getBoundingClientRect().height), unreachable };
});

/**
 * Prova tutti i casi sulle larghezze chieste. Ritorna `{ trovate, nonAperte, errori, motivi, casi }` nella forma di qa:lingua-layout:
 * `trovate` = blocco (`avvisi-<lingua>-h<altezza>@<larghezza>`) -> Map(chiave -> { n, g, es }).
 */
export async function provaAvvisi({ larghezze, paralleli, opzioni, alContesto, cartellaScatti, log = console.log }) {
    const trovate = new Map();
    const nonAperte = [];
    const errori = [];
    const motivi = {};
    let casi = 0;

    await inParallelo(blocchiAvvisi(larghezze), paralleli, async ({ lang, w, h, mobile: telefono, nome, nuova }, log) => {
        const mobile = !!telefono;
        const voci = new Map();
        trovate.set(nome, voci);
        /** Un caso provato: ogni problema è una voce. `dettaglio` (misure che cambiano) sta nell'esempio, non nella chiave */
        const report = async (page, dove, problemi, dettaglio = '') => {
            casi++;
            for (const problema of problemi) voci.set(`avviso-copre|${dove}: ${problema}`, { n: 1, g: 'alta', es: `${problema} ${dettaglio}`.trim().slice(0, 160) });
            if (problemi.length) await page.screenshot({ path: path.join(cartellaScatti, `${nome.split('@')[0]}-${dove.replace(/[^a-z0-9]+/gi, '-')}@${w}.png`) });
        };
        const primaDi = Date.now();
        const aperti = []; // da chiudere anche se il blocco si interrompe: gli altri vanno avanti, e il profilo si elimina alla chiusura
        try {
            const { page, ctx, logs, id } = await openFixture('Q19b-investigatore-L9', { mobile, lang, width: w, height: h, relevel: false, mutate, profile: nome, fresh: true, opzioni });
            aperti.push(ctx);
            alContesto?.(ctx);
            await page.setViewportSize({ width: w, height: h });
            if (mobile) await preparaTelefono(page, nuova);
            const pronta = nuova ? '.phone-dock' : mobile ? '.mobile-sheet-tabs' : '.choice-content';
            // un secondo tentativo: in una corsa lunga capita che un caricamento della scheda resti appeso
            const load = async () => { await page.goto(`${BASE}/sheet/${id}`); await page.locator(pronta).first().waitFor({ timeout: 60000 }); };
            const reload = async () => { await load().catch(() => load()); await page.waitForTimeout(600); };

            for (const [dialog, open] of Object.entries(DIALOGS)) {
                for (const [notice, up] of [['avviso di azione', null], ...Object.entries(PERSISTENT)]) {
                    const dove = `${dialog} + ${notice}`;
                    await reload();
                    try {
                        if (up) await up(page);
                        await open(page, mobile, nuova);
                        await page.locator('.modal-overlay, .hp-modal-overlay').last().waitFor({ timeout: 5000 });
                    } catch (error) {
                        nonAperte.push(`${nome} ${dove}`);
                        motivi[`${nome} ${dove}`] = String(error.message).split('\n')[0].slice(0, 120);
                        continue;
                    }
                    await page.waitForTimeout(500);
                    if (!up) { await raise.action(page); await page.waitForTimeout(150); }
                    const problemi = await covered(page);
                    const room = await finestra(page);
                    if (room?.unreachable.length) problemi.push(`non raggiungibili: ${room.unreachable.join(', ')}`);
                    // sul telefono la finestra è a tutta altezza: sotto 340px non ci stanno intestazione, ricerca, piede e qualche riga
                    if (mobile && room && room.h < 340) problemi.push('finestra troppo bassa');
                    await report(page, dove, problemi, room ? `(finestra ${room.h}px)` : '');
                }
            }

            // sulla scheda: in fondo allo scorrimento di ogni linguetta nessun comando resta sotto un avviso fisso
            for (const [notice, up] of Object.entries(PERSISTENT)) {
                await reload();
                await up(page);
                const misura = async () => {
                    await page.waitForTimeout(250);
                    await scrollToEnd(page);
                    await page.waitForTimeout(150);
                    return covered(page);
                };
                if (nuova) {
                    for await (const label of pagineTelefono(page)) {
                        await page.locator('.mobile-sheet-content > [role=status]').waitFor({ state: 'hidden' });
                        await report(page, `${label} in fondo + ${notice}`, await misura());
                    }
                    continue;
                }
                const tabs = page.locator('.mobile-sheet-tabs [role=tab]');
                const count = mobile ? await tabs.count() : 1;
                const problemi = [];
                for (let i = 0; i < count; i++) {
                    if (mobile) await tabs.nth(i).click();
                    problemi.push(...await misura());
                }
                await report(page, `scheda in fondo + ${notice}`, [...new Set(problemi)]);
            }
            await done(ctx, logs, nome);
            if (nuova) {
                // Q22 has a long spell list. Restore Slots is outside it and must stay tappable after scrolling.
                const wizard = await openFixture('Q22-stregone-bastone-del-fuoco-L5', {
                    mobile, lang, width: w, height: h, relevel: false, profile: nome + '-slot', fresh: true, opzioni,
                });
                aperti.push(wizard.ctx);
                alContesto?.(wizard.ctx);
                const magic = wizard.page;
                await magic.setViewportSize({ width: w, height: h });
                await preparaTelefono(magic, true);
                for (const [notice, up] of Object.entries(PERSISTENT)) {
                    await magic.goto(`${BASE}/sheet/${wizard.id}`);
                    await magic.locator('.phone-dock').getByRole('button', { name: /^(Magia|Magic)$/ }).click();
                    const restore = magic.locator('.mobile-tab-spells > button.mobile-wide-button');
                    await restore.waitFor();
                    await up(magic);
                    await magic.waitForTimeout(500);
                    await scrollToEnd(magic);
                    await magic.waitForTimeout(200);
                    const problems = await covered(magic);
                    if (!await restore.evaluate(button => {
                        const r = button.getBoundingClientRect();
                        return button.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
                    })) problems.push('ripristino slot non raggiungibile');
                    const viewport = magic.viewportSize();
                    if (viewport?.width !== w || viewport.height !== h) {
                        throw new Error(`Q22, viewport atteso ${w}×${h}, trovato ${viewport?.width}×${viewport?.height}`);
                    }
                    await report(magic, `ripristino slot + ${notice}`, problems);
                }
                await done(wizard.ctx, wizard.logs, nome + '-slot');
                return;
            }

            // le altre pagine, in fondo allo scorrimento (con la barra in basso sul telefono)
            const other = await launch({ mobile, lang, width: w, height: h, profile: `avvisi-pagine-${lang}-${w}x${h}`, fresh: true, opzioni });
            aperti.push(other.ctx);
            alContesto?.(other.ctx);
            await ready(other.page);
            await other.page.setViewportSize({ width: w, height: h });
            for (const pagina of PAGINE) {
                for (const [notice, up] of Object.entries(PERSISTENT)) {
                    await other.page.goto(`${BASE}${pagina}`);
                    await other.page.waitForTimeout(2500);
                    await up(other.page);
                    // lo spazio in fondo cresce dopo la misura dell'avviso: si scorre a pagina ferma, due volte
                    await other.page.waitForTimeout(800);
                    await scrollToEnd(other.page);
                    await other.page.waitForTimeout(400);
                    await scrollToEnd(other.page);
                    await other.page.waitForTimeout(200);
                    await report(other.page, `${pagina} in fondo + ${notice}`, await covered(other.page));
                }
            }
            await done(other.ctx, other.logs, `${nome}-pagine`);
            log(`${nome.padEnd(40)} ok ${Math.round((Date.now() - primaDi) / 1000)}s | ${voci.size} voci`);
        } catch (error) {
            // un blocco interrotto è un errore del giro (rosso); gli altri blocchi vanno avanti
            errori.push(nome);
            motivi[nome] = String(error.message).split('\n')[0].slice(0, 160);
            trovate.delete(nome);
            log(`${nome.padEnd(40)} ERRORE ${motivi[nome]}`);
        } finally {
            await Promise.all(aperti.map(ctx => ctx.close().catch(() => {})));
        }
    }, log);

    return { trovate, nonAperte, errori, motivi, casi };
}
