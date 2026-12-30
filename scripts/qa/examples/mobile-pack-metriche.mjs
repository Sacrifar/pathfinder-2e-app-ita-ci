import { launch, ready, openPack, tab, newBtn, shot, done } from '../lib.mjs';
import { voce } from '../testi-app.mjs';
const { ctx, page, logs } = await launch({ profile: 'p1', mobile: true });
await ready(page);
const metrics = (label) => page.evaluate(l => {
  const de = document.documentElement; const m = document.querySelector('.custom-pack-modal');
  const r = m?.getBoundingClientRect();
  const foot = [...(m?.querySelectorAll('button') ?? [])].filter(b => /Esporta pack|Importa pack|Rimuovi pack|^Salva$|^Annulla$/.test(b.innerText.trim()));
  const vis = foot.map(b => { const bb = b.getBoundingClientRect(); return b.innerText.trim() + ':' + (bb.bottom <= innerHeight + 1 && bb.top >= 0 && bb.right <= innerWidth + 1 ? 'vis' : 'FUORI(' + Math.round(bb.top) + '-' + Math.round(bb.bottom) + ',r' + Math.round(bb.right) + ')'); });
  // elementi che sforano a destra
  const wide = [...(m?.querySelectorAll('*') ?? [])].filter(e => e.getBoundingClientRect().right > innerWidth + 2 && getComputedStyle(e).position !== 'fixed').slice(0, 3).map(e => e.tagName + '.' + String(e.className).slice(0, 30));
  return `${l}: docW=${de.scrollWidth}/${innerWidth} modal=${r ? Math.round(r.width) + 'x' + Math.round(r.height) : 'none'} btns=${vis.join(',')} wide=${wide.join(',')}`;
}, label);
await openPack(page); console.log(await metrics('pack'));
await shot(page, 'c-pack-mobile');
for (const t of [/Talenti/, voce('customPackUi.tab.heritages'), /Speciali/, voce('customPackUi.tab.backgrounds'), /Incantesimi/, /^(Pet|Compagni)/, /Stirpi/, /Classi/, /Materiali/]) {
  await tab(page, t); console.log(await metrics('lista ' + t));
  await newBtn(page); await page.waitForTimeout(400); console.log(await metrics('  editor ' + t));
  await shot(page, 'c-ed-' + String(t).replace(/[^a-zA-Z]/g, ''));
  await page.getByRole('button', { name: /^Annulla$/ }).first().click().catch(() => {}); await page.waitForTimeout(300);
}
await done(ctx, logs, 'mobile-pack-metriche');
