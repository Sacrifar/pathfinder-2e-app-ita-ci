// Percorso 1: crea un personaggio, sali fino al 5° scegliendo i talenti, scendi al 1° e risali. Attese: invariante del builder
// (AGENTS.md: talenti e scelte non si cancellano mai per il livello; sopra il livello sono solo ignorati e tornano risalendo),
// B694 (dopo il «+» del piano la barra mostra il livello nuovo; il contatore «N scelte da fare» porta alla prima scelta
// mancante, che prende il focus) e B704 (salendo un avviso dice quante scelte restano, con lo stesso numero del contatore).
import { voce } from '../testi-app.mjs';
import { T } from './motore.mjs';

const LIVELLO = 5;
const SLOT = voce(['builder.classFeat', 'builder.ancestryFeat', 'builder.skillFeat', 'builder.generalFeat']);
const talenti = (pg) => pg.feats.map((f) => `${f.featId}@${f.level}:${f.slotType || ''}`).sort();
const VOLATILI = new Set(['updatedAt', 'lastModified']);
function differenze(a, b, percorso = '', out = []) {
  const vuoto = (x) => x === undefined || (x && typeof x === 'object' && Object.keys(x).length === 0);
  if (vuoto(a) && vuoto(b)) return out;
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!(percorso === '' && VOLATILI.has(k))) differenze(a[k], b[k], percorso ? `${percorso}.${k}` : k, out);
  } else if (a !== b) out.push(`${percorso}: ${JSON.stringify(a)?.slice(0, 40)} → ${JSON.stringify(b)?.slice(0, 40)}`);
  return out;
}

export default {
  nome: 'livelli',
  titolo: 'Crea un PG, sali al 5° scegliendo i talenti, scendi e risali: niente perso, avvisi e focus',
  vps: ['desktop'], // il piano a lato (contatore, scorrimento, focus) è la vista desktop
  async esegui(t) {
    const { page } = t;
    const piano = '.level-selector-header-new .level-btn';
    const livelloPiano = async () => Number(await page.locator('.level-number-new').first().innerText());
    const contatore = async () => (await page.locator('.level-pending-badge').count()) ? Number((await page.locator('.level-pending-badge').first().innerText()).match(/\d+/)?.[0] ?? 0) : 0;
    const finestra = () => page.locator('.modal-overlay').last();

    const scegliDallaFinestra = async (nome) => {
      const m = finestra();
      const cerca = m.getByPlaceholder(/Cerca/);
      if (await cerca.count()) { await cerca.first().fill(nome); await t.aspetta(500); }
      await m.getByText(nome, { exact: true }).first().click(T);
      await t.aspetta(400);
      await m.getByRole('button', { name: /^(Seleziona|Accetta)$/ }).first().click(T);
      await t.aspetta(1100);
    };

    /** Riempie gli slot talento vuoti del livello `l` col primo talento che si può confermare. Ritorna quanti ne ha scelti. */
    const scegliTalenti = async (l) => {
      let scelti = 0;
      for (let giro = 0; giro < 6; giro++) {
        const vuota = page.locator(`[data-level-section="${l}"] .choice-card`).filter({ hasText: SLOT }).filter({ hasText: /Non selezionato/i }).first();
        if (!(await vuota.count())) break;
        await vuota.click(T);
        await finestra().locator('.browser-item').first().waitFor(T);
        await t.aspetta(500);
        const righe = finestra().locator('.browser-item:not(.disabled)');
        let confermato = false;
        for (let i = 0; i < Math.min(await righe.count(), 12) && !confermato; i++) {
          await righe.nth(i).click(T);
          await t.aspetta(350);
          const ok = finestra().locator('button.modal-btn-primary').filter({ hasText: /Seleziona/ });
          if (await ok.count() && await ok.first().isEnabled()) { await ok.first().click(T); confermato = true; }
        }
        if (!confermato) throw new Error(`livello ${l}: nessun talento confermabile fra i primi 12`);
        await t.aspetta(1100);
        scelti++;
      }
      return scelti;
    };

    await t.passo('crea il personaggio', async () => {
      await t.memoria([]);
      await page.goto(`${t.BASE}/characters`);
      await page.getByText(/Nuovo personaggio/).first().click(T);
      await page.locator('.choice-card').first().waitFor({ timeout: 60000 });
      await t.aspetta(1500);
      t.vero('un personaggio nuovo mostra il contatore delle scelte da fare (B694)', (await contatore()) > 0, 'nessun contatore');
      for (const [riga, nome] of [[/^\s*Stirpe/i, 'Umano'], [/^\s*Background/i, 'Accolito'], [/^\s*Classe/i, 'Guerriero']]) {
        await page.locator('.choice-card').filter({ hasText: riga }).first().click(T);
        await t.aspetta(700);
        await scegliDallaFinestra(nome);
      }
      const pg = await t.pg();
      t.vero('stirpe, background e classe sono salvati', !!(pg.ancestryId && pg.backgroundId && pg.classId), 'manca una delle tre scelte');
    });

    let sceltiInTutto = 0;
    await t.passo('talenti del 1° livello', async () => { sceltiInTutto += await scegliTalenti(1); });

    for (let l = 2; l <= LIVELLO; l++) {
      await t.passo(`salire al ${l}° e scegliere i talenti`, async () => {
        await page.locator(piano).nth(1).click(T);
        const avviso = page.locator('.action-notice span');
        await avviso.filter({ hasText: new RegExp(`Livello ${l}`) }).waitFor({ timeout: 5000 }).catch(() => {});
        const testoAvviso = (await avviso.allInnerTexts()).join(' ');
        await t.aspetta(900);
        t.uguale('il livello sale di uno', await livelloPiano(), l);
        const n = await contatore();
        t.vero(`l'avviso dice «Livello ${l}» con le scelte da fare (B704)`, new RegExp(`Livello ${l}: \\d+ scelt`).test(testoAvviso), `avviso: «${testoAvviso}»`);
        t.uguale('avviso e contatore dicono lo stesso numero', Number(testoAvviso.match(/:\s*(\d+)/)?.[1] ?? -1), n);
        const inVista = await page.locator(`[data-level-section="${l}"]`).first().evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0 ? '' : `da ${Math.round(r.top)} a ${Math.round(r.bottom)} px`; });
        t.vero('il piano scorre fino al livello nuovo (B694)', !inVista, `la sezione resta fuori dallo schermo: ${inVista}`);
        sceltiInTutto += await scegliTalenti(l);
      });
    }

    await t.passo('il contatore porta alla prima scelta mancante (B694)', async () => {
      await page.locator('.level-pending-badge').first().click(T);
      await t.aspetta(700);
      const dove = await page.evaluate(() => {
        const prima = document.querySelector('.level-sections-container [data-pending="true"], [data-pending="true"]');
        const f = document.activeElement;
        return { esiste: !!prima, dentro: !!(prima && f && (prima === f || prima.contains(f))), focus: `${f?.tagName} ${String(f?.className).slice(0, 40)}` };
      });
      t.vero('c\'è una scelta ancora da fare', dove.esiste, 'nessuna scelta segnata come mancante');
      t.vero('la prima scelta mancante prende il focus', dove.dentro, `il focus è su ${dove.focus}`);
    });

    let al5;
    await t.passo('scendere al 1°: niente si cancella', async () => {
      al5 = await t.pg();
      t.vero('fino al 5° sono stati scelti almeno 6 talenti', sceltiInTutto >= 6, `scelti ${sceltiInTutto}`);
      for (let l = LIVELLO - 1; l >= 1; l--) { await page.locator(piano).nth(0).click(T); await t.aspetta(500); }
      await t.aspetta(900);
      const giu = await t.pg();
      t.uguale('il livello salvato è 1', giu.level, 1);
      t.attesa('tutti i talenti restano nella scheda', talenti(al5).filter((x) => !talenti(giu).includes(x)));
      t.attesa('aumenti e abilità scelti restano', differenze({ b: al5.abilityBoosts, s: al5.skillIncreases }, { b: giu.abilityBoosts, s: giu.skillIncreases }));
      t.vero('i PF massimi sono quelli del 1°', giu.hitPoints.max < al5.hitPoints.max, `${giu.hitPoints.max} contro ${al5.hitPoints.max} al 5°`);
    });

    await t.passo('risalire al 5°: la scheda è quella di prima', async () => {
      for (let l = 2; l <= LIVELLO; l++) { await page.locator(piano).nth(1).click(T); await t.aspetta(500); }
      await t.aspetta(1200);
      const su = await t.pg();
      t.uguale('il livello salvato è 5', su.level, LIVELLO);
      t.uguale('i talenti sono gli stessi', talenti(su), talenti(al5));
      t.uguale('i PF massimi sono gli stessi', su.hitPoints.max, al5.hitPoints.max);
      t.attesa('il resto della scheda è identico', differenze(al5, su).filter((x) => !/^hitPoints\.current/.test(x)));
    });
  },
};
