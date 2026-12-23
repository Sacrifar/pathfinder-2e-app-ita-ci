import { gotoGM } from './h.mjs';

const QUERIES = ['goblin warrior', 'ogre warrior', 'skeleton guard', 'wolf'];

export async function seedBestiary(page) {
  await gotoGM(page, 'archive');
  for (const q of QUERIES) {
    const box = page.locator('input[type=search]');
    await box.fill(q);
    await page.waitForTimeout(1200);
    await page.locator('.gm-creature-row').first().click();
    await page.waitForTimeout(500);
    const copy = page.getByRole('button', { name: /Copia nel mio bestiario/i }).first();
    await copy.click();
    await page.waitForTimeout(400);
  }
  return page.evaluate(() => JSON.parse(localStorage.getItem('pf2e-gm-monsters') || '[]').map(m => m.name));
}

export async function seedSession(page) {
  return page.evaluate(() => {
    const ms = JSON.parse(localStorage.getItem('pf2e-gm-monsters') || '[]');
    const mk = (name, total, monsterId, dex, i) => ({ id: 'e' + i, name, total, isMonster: true, dex, order: i, monsterId });
    const entries = [];
    let i = 0;
    const totals = [18, 16, 14, 9, 7, 5];
    for (const m of ms) { const n = m.name.toLowerCase().includes('goblin') ? 2 : 1; for (let k = 1; k <= n; k++) { entries.push(mk(n > 1 ? `${m.name} ${k}` : m.name, totals[i % totals.length], m.id, m.dex || 0, i)); i++; } }
    const mock = globalThis.__mock;
    mock.members = [
      { uid: 'p1', rollerName: 'Anna', characterName: 'Seelah', characterId: 'c1', connected: true, lastSeen: Date.now(), level: 5, dex: 2, perception: 11, ac: 24, classDC: [], fortitudeDC: 23, reflexDC: 20, willDC: 21 },
      { uid: 'p2', rollerName: 'Bruno', characterName: 'Merisiel', characterId: 'c2', connected: true, lastSeen: Date.now(), level: 5, dex: 4, perception: 12, ac: 22, classDC: [], fortitudeDC: 19, reflexDC: 24, willDC: 20 },
      { uid: 'p3', rollerName: 'Chiara', characterName: 'Kyra', characterId: 'c3', connected: false, lastSeen: 0, level: 5, dex: 0, perception: 13, ac: 21, classDC: [], fortitudeDC: 21, reflexDC: 18, willDC: 23 },
    ];
    mock.session = { ...mock.session, monsters: entries, currentTurn: entries[0].id, round: 2, manualPlayerInitiatives: { p1: 20, p2: 12, p3: 3 }, showRolls: true, hiddenPlayers: [], showMonsterHealth: false };
    mock.emitMembers(); mock.emit();
    return entries.map(e => e.name);
  });
}
