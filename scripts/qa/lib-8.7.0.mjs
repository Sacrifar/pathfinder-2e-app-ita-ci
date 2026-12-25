// Base per helpers-8.7.0.mjs (stile "open(agent)" con profili in <cartella di lavoro>/profiles870/<agent>).
// Profili e screenshot vanno nella cartella di lavoro CORRENTE (process.cwd()), non nel repo.
//   import { open } from './lib-8.7.0.mjs';
//   const { page, errors, shot, close, chars } = await open('agentA');
import path from 'node:path';
import { chromium, BASE, CHROMIUM_EXE } from './pw.mjs';
export const URL = BASE;
export async function open(agent, { lang } = {}) {
  const dir = path.join(process.cwd(), 'profiles870', agent);
  const ctx = await chromium.launchPersistentContext(dir, { ...(CHROMIUM_EXE ? { executablePath: CHROMIUM_EXE } : {}), headless: true, viewport: { width: 1600, height: 1000 } });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
  const shotDir = path.join(process.cwd(), 'shots', agent);
  const shot = async (name) => { const f = path.join(shotDir, name + '.png'); await page.screenshot({ path: f }); return f; };
  // Returns parsed localStorage characters array (key pf2e-characters)
  const chars = async () => page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-characters') || '[]'));
  return { ctx, page, errors, shot, chars, close: () => ctx.close() };
}
