// Harness QA layout GM (L16-analisi): Chromium + finto GM e finta sessione in memoria (nessun file del repo toccato).
// Le route riscrivono al volo i moduli serviti da Vite: firebaseSync (auth finta), gmSession (sessione in memoria),
// gmMonstersCloud / gmEncounterLibrary (sincronizzazioni a vuoto).
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

export const PORT = process.env.QA_PORT || '5188';
export const BASE = `http://localhost:${PORT}`;
export const OUT = process.env.QA_OUT || path.resolve('out');
fs.mkdirSync(OUT, { recursive: true });
const EXE = path.join(process.env.LOCALAPPDATA, 'ms-playwright', 'chromium-1248', 'chrome-win64', 'chrome.exe');

const SESSION_JS = String.raw`
const __mock = (globalThis.__mock ||= { sl: new Set(), ml: new Set(), session: { gmUid: 'gm1', showRolls: true, hiddenPlayers: [], currentTurn: '', round: 1, monsters: [], showMonsterHealth: false }, members: [] });
__mock.emit = () => { __mock.sl.forEach(f => f()); };
__mock.emitMembers = () => { __mock.ml.forEach(f => f()); };
const __ok = () => Promise.resolve();
export function activeSession() { return { code: 'ABCD1234', uid: 'gm1', gm: true }; }
export function watchSession(code, next) { const f = () => next({ ...__mock.session, monsters: [...__mock.session.monsters] }); __mock.sl.add(f); f(); return () => __mock.sl.delete(f); }
export function watchMembers(code, next) { const f = () => next([...__mock.members]); __mock.ml.add(f); f(); return () => __mock.ml.delete(f); }
export function watchRolls(code, secret, next) { next([]); return () => {}; }
export function watchManualOrder(code, next) { next([]); return () => {}; }
export function watchMonsterStatsLocalOnly(code, next) { next(false); return () => {}; }
export function changeSession(code, fields) { Object.assign(__mock.session, fields); __mock.emit(); return __ok(); }
export function updateSessionMonsterStats(code, id, op, defaults) { const m = __mock.session.monsters.find(x => x.id === id); if (m) { const n = applyStatsOp(m, op, defaults); if (n) Object.assign(m, n); __mock.emit(); } return __ok(); }
export function updateSessionMonsterConditions(code, id, op) { const m = __mock.session.monsters.find(x => x.id === id); if (m) { m.conditions = applyConditionOp(m.conditions, op); __mock.emit(); } return __ok(); }
export function addSessionMonsterCopies(code, monster, count) { __mock.session.monsters = addMonsterCopies(__mock.session.monsters, monster, count, () => crypto.randomUUID(), Date.now()); __mock.emit(); return __ok(); }
export function addSessionMonster(code, name, total) { __mock.session.monsters = appendCombatant(__mock.session.monsters, { id: crypto.randomUUID(), name, total, isMonster: true, dex: 0, order: Date.now() }); __mock.emit(); return __ok(); }
export function updateSessionMonsterInitiative(code, monster, total) { const ms = __mock.session.monsters; const m = ms.find(x => x.id === monster.id); if (m) m.total = total; else __mock.session.monsters = appendCombatant(ms, { id: monster.id, name: monster.name, total, isMonster: true, dex: monster.dex, order: Date.now() }); __mock.emit(); return __ok(); }
export function renameSessionMonster(code, id, name) { const m = __mock.session.monsters.find(x => x.id === id); if (m) m.name = name; __mock.emit(); return __ok(); }
export function removeSessionMonster(code, id) { __mock.session.monsters = __mock.session.monsters.filter(x => x.id !== id); __mock.emit(); return __ok(); }
export function updateSessionPlayerInitiative(code, uid, total) { __mock.session.manualPlayerInitiatives = { ...(__mock.session.manualPlayerInitiatives || {}), [uid]: total }; __mock.emit(); return __ok(); }
export function seedStatblockHealthBands() { return __ok(); }
export function setSessionMonsterHealthVisibility(code, on) { __mock.session.showMonsterHealth = on; __mock.emit(); return __ok(); }
export function setSessionCombatantHealthHidden() { return __ok(); }
export function saveManualOrder() { return __ok(); }
export function clearSessionInitiative() { __mock.session.monsters = __mock.session.monsters.map(m => ({ ...m, total: 0 })); __mock.emit(); return __ok(); }
export function clearSessionRolls() { return __ok(); }
export function leaveSession() { return __ok(); }
`;
const NAMES = ['activeSession','watchSession','watchMembers','watchRolls','watchManualOrder','watchMonsterStatsLocalOnly','changeSession','updateSessionMonsterStats','updateSessionMonsterConditions','addSessionMonsterCopies','addSessionMonster','updateSessionMonsterInitiative','renameSessionMonster','removeSessionMonster','updateSessionPlayerInitiative','seedStatblockHealthBands','setSessionMonsterHealthVisibility','setSessionCombatantHealthHidden','saveManualOrder','clearSessionInitiative','clearSessionRolls','leaveSession'];

async function rewrite(route, fn) {
  const resp = await route.fetch();
  const body = fn(await resp.text());
  await route.fulfill({ response: resp, body });
}

export async function launch({ width, height, mobile = false }) {
  const browser = await chromium.launch({ executablePath: EXE, headless: true });
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile });
  await ctx.addInitScript(() => { try { localStorage.setItem('pf2e-language', 'it'); } catch {} });
  const page = await ctx.newPage();
  const logs = [];
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) logs.push(m.type() + ': ' + m.text().slice(0, 200)); });
  page.on('pageerror', e => logs.push('pageerror: ' + e.message.slice(0, 200)));
  await page.route(/\/src\/services\/firebaseSync\.ts(\?.*)?$/, r => rewrite(r, s => {
    s = s.replace(/export function subscribeToAuth\(/, 'function __o_subscribeToAuth(')
         .replace(/export function getCurrentFirebaseUser\(/, 'function __o_getCurrentFirebaseUser(')
         .replace(/export function syncCharactersThrottled\(/, 'function __o_syncCharactersThrottled(');
    return s + `
const __FAKE = { uid: 'gm1', displayName: 'Master Prova', email: 'gm@test.invalid', photoURL: null };
export function subscribeToAuth(cb) { setTimeout(() => cb(__FAKE), 0); return () => {}; }
export function getCurrentFirebaseUser() { return __FAKE; }
export function syncCharactersThrottled() { return Promise.resolve({ merged: [], uploaded: 0, downloaded: 0, removed: 0 }); }
`;
  }));
  await page.route(/\/src\/services\/gmMonstersCloud\.ts(\?.*)?$/, r => rewrite(r, s => s.replace(/export const syncGMMonstersThrottled = [^;]+;/, 'export const syncGMMonstersThrottled = () => Promise.resolve();')));
  await page.route(/\/src\/services\/gmEncounterLibrary\.ts(\?.*)?$/, r => rewrite(r, s => s.replace(/export const syncGMEncountersThrottled = [^;]+;/, 'export const syncGMEncountersThrottled = () => Promise.resolve();')));
  await page.route(/\/src\/services\/gmSession\.ts(\?.*)?$/, r => rewrite(r, s => {
    for (const n of NAMES) s = s.replace(new RegExp('export (async )?function ' + n + '\\('), (m, a) => (a || '') + 'function __o_' + n + '(');
    return s + SESSION_JS;
  }));
  return { browser, ctx, page, logs };
}

export const shot = (page, name, opts = {}) => page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
export async function gotoGM(page, tab = 'combat') {
  await page.goto(`${BASE}/gm/monsters?tab=${tab}`);
  await page.waitForFunction(() => document.body.innerText.trim().length > 40, null, { timeout: 180000 });
}
