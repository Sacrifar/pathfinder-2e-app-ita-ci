// Sessione remota finta per il QA (GM e giocatore): niente login e niente cloud. Nasce dall'harness di
// docs/gm-dashboard/layout/harness, ma invece di rinominare le funzioni con espressioni regolari serve al posto di ogni modulo un
// "involucro": `export * from '<modulo>?originale'` più le sole funzioni che toccano il cloud, ridefinite (in un modulo ES una
// esportazione locale vince su quella di `export *`, quindi non possono nascere dichiarazioni doppie). Ogni nome ridefinito deve
// esistere nell'originale: se l'app lo rinomina, il giro fallisce con il nome (`mancanti`) invece di provare il modulo vero.
//
// Lo scenario (utente finto, sessione, giocatori, tiri, note) si legge dalla pagina in localStorage['qa-sessione'] (vedi
// `scenaGM` / `scenaGiocatore`): così ogni schermata parte da uno stato identico, senza passi da rieseguire.
import fs from 'node:fs';
import path from 'node:path';

export const CHIAVE_SCENA = 'qa-sessione';

const SCENA_JS = `
const __scena = () => { try { return JSON.parse(localStorage.getItem('${CHIAVE_SCENA}') || 'null'); } catch { return null; } };
const __ok = () => Promise.resolve();
const __emetti = (next, valore) => { const t = setTimeout(() => next(valore), 0); return () => clearTimeout(t); };
`;

// modulo -> { nome esportato: corpo JS dell'involucro }
const scrivi = (...nomi) => Object.fromEntries(nomi.map((n) => [n, `export function ${n}() { return __ok(); }`]));

// Sessione SCRIVIBILE, solo per `qa:flussi` (scenario con `mutabile: true`; senza, ogni scrittura resta a vuoto come sopra e le
// schermate di `qa:lingua-layout` non cambiano). Le scritture elencate in `SCRIVIBILI` modificano lo scenario in localStorage e
// riemettono a chi osserva; i calcoli sono le funzioni pure dell'app (`INTESTAZIONI`), non copie. NON si provano così la coda dei
// tiri, la scrittura su Firestore, i documenti riservati al GM e le regole di sicurezza.
const INTESTAZIONI = {
  'src/services/gmSession.ts': [
    ['src/services/gmSessionLogic.ts', 'sessionRollPayload, resolveRollVisibility, addMonsterCopies, appendCombatant, setCombatantConditions'],
    ['src/services/gmCombatantStats.ts', 'applyStatsOp'],
    ['src/services/gmCombatantConditions.ts', 'applyConditionOp, applyPlayerConditionOp, sanitizePlayerConditions'],
  ],
};

const REGISTRO_JS = `
const __ascoltatori = new Set();
const __ascolta = (next, leggi) => {
  const voce = { next, leggi };
  __ascoltatori.add(voce);
  const ferma = __emetti(next, leggi(__scena()));
  return () => { ferma(); __ascoltatori.delete(voce); };
};
const __cambia = (modifica) => {
  const s = __scena();
  const esito = modifica(s);
  localStorage.setItem('${CHIAVE_SCENA}', JSON.stringify(s));
  for (const voce of [...__ascoltatori]) setTimeout(() => { if (__ascoltatori.has(voce)) voce.next(voce.leggi(__scena())); }, 0);
  return Promise.resolve(esito);
};
const __scrivibile = () => __scena()?.mutabile === true;
const __righe = (s) => s.sessione.monsters || [];
`;

// nome -> [parametri, corpo che lavora sullo scenario `s` (letto da __cambia)]
const SCRIVIBILI = {
  changeSession: ['code, fields', 'Object.assign(s.sessione, fields);'],
  addSessionMonsterCopies: ['code, monster, count', 's.sessione.monsters = addMonsterCopies(__righe(s), monster, count, () => crypto.randomUUID(), Date.now());'],
  updateSessionMonsterInitiative: ['code, monster, total', `const prima = __righe(s).find((x) => x.id === monster.id);
    const riga = { ...prima, id: monster.id, name: prima?.name ?? monster.name, isMonster: true, dex: monster.dex, total, order: prima?.order ?? Date.now() };
    const altre = __righe(s).filter((x) => x.id !== monster.id);
    s.sessione.monsters = prima ? [...altre, riga] : appendCombatant(altre, riga);`],
  updateSessionPlayerInitiative: ['code, uid, total', 's.sessione.manualPlayerInitiatives = { ...s.sessione.manualPlayerInitiatives, [uid]: total };'],
  removeSessionMonster: ['code, id', 's.sessione.monsters = __righe(s).filter((x) => x.id !== id);'],
  updateSessionMonsterConditions: ['code, id, op', `const riga = __righe(s).find((x) => x.id === id);
    if (!riga) return false;
    s.sessione.monsters = setCombatantConditions(__righe(s), id, applyConditionOp(riga.conditions, op));
    return true;`],
  updateSessionPlayerConditions: ['code, uid, op', `const presenti = (s.membri || []).map((m) => m.uid);
    if (!presenti.includes(uid)) return false;
    s.sessione.playerConditions = sanitizePlayerConditions(applyPlayerConditionOp(s.sessione.playerConditions, uid, op), presenti);
    return true;`],
  // la vista del GM ha PF, CA, nota e ricariche sulla riga stessa (come dopo `mergeMonsterStats`)
  updateSessionMonsterStats: ['code, id, op, defaults', `const riga = __righe(s).find((x) => x.id === id);
    if (!riga) return;
    const proprie = Object.fromEntries(['hp', 'ac', 'note', 'cooldowns'].filter((k) => riga[k] !== undefined).map((k) => [k, riga[k]]));
    const dopo = applyStatsOp(proprie, op, defaults);
    if (dopo) Object.assign(riga, dopo);`],
};

const scrivibili = Object.fromEntries(Object.entries(SCRIVIBILI).map(([n, [parametri, corpo]]) =>
  [n, `export function ${n}(${parametri}) { if (!__scrivibile()) return __ok(); return __cambia((s) => { ${corpo} }); }`]));

// Il tiro nel registro: stessa visibilità e stesso contenuto dell'app. Per `id`: l'app condivide lo stesso tiro due volte quando
// l'esito contro la CD arriva dopo, e il documento si riscrive.
const tiroCondiviso = `export function shareSessionRoll(roll, visibilityOverride) {
  if (!__scrivibile()) return __ok();
  const scena = __scena(), s = scena.attiva;
  if (!s || (roll.monsterId && !s.gm)) return __ok();
  const membro = (scena.membri || []).find((m) => m.uid === s.uid);
  const visibility = resolveRollVisibility({ isGm: s.gm, requested: roll.visibility, override: visibilityOverride });
  const nome = scena.utente.displayName;
  const tiro = sessionRollPayload(roll, { uid: s.uid, rollerName: nome, characterName: s.gm ? (roll.monsterName || nome) : (membro?.characterName || nome), perception: membro?.perception ?? 0, visibility });
  return __cambia((sc) => {
    const i = sc.tiri.findIndex((t) => t.id === tiro.id);
    if (i < 0) sc.tiri.push(tiro); else sc.tiri[i] = tiro;
  });
}`;

export const MODULI = {
  'src/services/firebaseSync.ts': {
    subscribeToAuth: 'export function subscribeToAuth(cb) { return __emetti(cb, __scena()?.utente ?? null); }',
    getCurrentFirebaseUser: 'export function getCurrentFirebaseUser() { return __scena()?.utente ?? null; }',
    loginWithGoogle: "export function loginWithGoogle() { return Promise.reject(new Error('QA: niente login')); }",
    syncCharactersThrottled: 'export function syncCharactersThrottled() { return Promise.resolve({ merged: [], uploaded: 0, downloaded: 0, removed: 0 }); }',
    syncCharactersWithCloud: 'export function syncCharactersWithCloud() { return Promise.resolve({ merged: [], uploaded: 0, downloaded: 0, removed: 0 }); }',
    syncCharactersOnReconnect: 'export function syncCharactersOnReconnect() { return null; }',
    loadCharactersFromCloud: 'export function loadCharactersFromCloud() { return Promise.resolve({ alive: [], deleted: [] }); }',
    ...scrivi('logoutFirebase', 'logoutAndClearLocal', 'saveCharacterToCloud', 'deleteCharacterFromCloud'),
  },
  'src/services/gmSession.ts': {
    activeSession: 'export function activeSession() { return __scena()?.attiva ?? null; }',
    watchSession: 'export function watchSession(code, next) { return __scena()?.sessione ? __ascolta(next, (s) => s.sessione) : () => {}; }',
    watchSessionClosed: 'export function watchSessionClosed(code, next) { return __emetti(next, false); }',
    watchMembers: 'export function watchMembers(code, next) { return __emetti(next, __scena()?.membri ?? []); }',
    watchRolls: "export function watchRolls(code, secret, next) { return __ascolta(next, (s) => (s?.tiri ?? []).filter((r) => (r.visibility === 'gm') === !!secret)); }",
    watchManualOrder: 'export function watchManualOrder(code, next) { return __emetti(next, []); }',
    watchMonsterStatsLocalOnly: 'export function watchMonsterStatsLocalOnly(code, next) { return __emetti(next, false); }',
    watchSessionGifts: 'export function watchSessionGifts(code, uid, next) { return __emetti(next, []); }',
    isRemovalFailure: 'export function isRemovalFailure() { return Promise.resolve(false); }',
    createSession: "export function createSession() { return Promise.resolve('ABCD1234'); }",
    updateSessionMonsterConditions: 'export function updateSessionMonsterConditions() { return Promise.resolve(true); }',
    updateSessionPlayerConditions: 'export function updateSessionPlayerConditions() { return Promise.resolve(true); }',
    ...scrivi('joinSessionAsGM', 'reopenSession', 'closeSession', 'joinSession', 'saveManualOrder', 'sendSessionGift', 'sendSessionEffectGift',
      'sendSessionCoinGifts', 'sendSessionCoinGiftsWithIds', 'deleteSessionGift', 'changeSession', 'updateSessionMonsterInitiative', 'addSessionMonster',
      'addSessionMonsterCopies', 'addSessionMonsterBatch', 'renameSessionMonster', 'seedStatblockHealthBands', 'showSessionMonsterRoll',
      'updateSessionMonsterStats', 'tickCooldownsOnTurn', 'setSessionMonsterHealthVisibility', 'setSessionCombatantHealthHidden', 'removeSessionMonster',
      'updateSessionPlayerInitiative', 'clearSessionInitiative', 'clearSessionRolls', 'leaveSession', 'removeSessionMember', 'flushSessionRolls',
      'shareSessionRoll', 'rollSessionMonster', 'heartbeatSession', 'publishSessionCharacter', 'sendTacticSignal'),
    ...scrivibili,
    shareSessionRoll: tiroCondiviso,
  },
  'src/services/gmSessionNotesCloud.ts': {
    watchSessionNotes: "export function watchSessionNotes(code, next) { return __emetti(next, __scena()?.note ?? ''); }",
    ...scrivi('saveSessionNotes'),
  },
  'src/services/gmMonstersCloud.ts': {
    syncGMMonstersThrottled: 'export const syncGMMonstersThrottled = () => Promise.resolve(null);',
    notifyGMMonstersChanged: 'export function notifyGMMonstersChanged() {}',
    flushGMMonstersCloud: 'export function flushGMMonstersCloud() { return __ok(); }',
  },
  'src/services/gmEncounterLibrary.ts': {
    syncGMEncountersThrottled: 'export const syncGMEncountersThrottled = () => Promise.resolve(null);',
    notifyGMEncountersChanged: 'export function notifyGMEncountersChanged() {}',
    flushGMEncountersCloud: 'export function flushGMEncountersCloud() { return __ok(); }',
  },
  'src/services/gmItemLibraryCloud.ts': {
    syncGMItemLibraryThrottled: 'export function syncGMItemLibraryThrottled() { return null; }',
    notifyGMItemLibraryChanged: 'export function notifyGMItemLibraryChanged() {}',
    flushGMItemLibraryCloud: 'export function flushGMItemLibraryCloud() { return __ok(); }',
  },
};

const dichiarato = (sorgente, nome) => new RegExp(`export\\s+(async\\s+)?(function|const)\\s+${nome}\\b`).test(sorgente);

/** Nomi ridefiniti che l'originale non esporta più (lista vuota = involucri allineati). */
export function nomiMancanti(repo) {
  const out = [];
  for (const [file, funzioni] of Object.entries(MODULI)) {
    const sorgente = fs.readFileSync(path.join(repo, file), 'utf8');
    for (const nome of Object.keys(funzioni)) if (!dichiarato(sorgente, nome)) out.push(`${file}: ${nome}`);
  }
  return out;
}

const ORIGINALE = '?qa-originale';
const PREFISSO = '\0qa-finto:';
const barre = (p) => p.replace(/\\/g, '/');

/**
 * Plugin Vite della build di QA: ogni import di un modulo di `MODULI` riceve l'involucro. `sostituiti` (Set facoltativo) raccoglie
 * i moduli davvero rimpiazzati: chi lancia la build deve controllare che ci siano TUTTI, altrimenti il bundle ha il modulo vero.
 */
export function pluginSessioneFinta(repo, sostituiti) {
  const bersagli = new Map(Object.keys(MODULI).map((f) => [barre(path.resolve(repo, f)).toLowerCase(), f]));
  return {
    name: 'qa-sessione-finta',
    enforce: 'pre',
    buildStart() {
      const mancanti = nomiMancanti(repo);
      if (mancanti.length) this.error('sessione finta non allineata ai servizi (aggiorna scripts/qa/sessione-finta.mjs): ' + mancanti.join(', '));
    },
    async resolveId(source, importer, options) {
      if (source.endsWith(ORIGINALE)) return source;
      if (!source.includes('/')) return null;
      const risolto = await this.resolve(source, importer, { ...options, skipSelf: true });
      const file = risolto && bersagli.get(barre(risolto.id).split('?')[0].toLowerCase());
      if (!file) return null;
      sostituiti?.add(file);
      return PREFISSO + file;
    },
    load(id) {
      if (!id.startsWith(PREFISSO)) return null;
      const file = id.slice(PREFISSO.length);
      const importa = (INTESTAZIONI[file] || []).map(([modulo, nomi]) => `import { ${nomi} } from ${JSON.stringify(barre(path.resolve(repo, modulo)))};`).join('\n');
      const registro = file === 'src/services/gmSession.ts' ? REGISTRO_JS : '';
      return `${importa}\nexport * from ${JSON.stringify(barre(path.resolve(repo, file)) + ORIGINALE)};\n${SCENA_JS}${registro}\n${Object.values(MODULI[file]).join('\n')}\n`;
    },
  };
}

// ---- Scenari (dati fissi: nessun orario corrente, così due giri vedono la stessa pagina) ----
export const QUANDO = Date.UTC(2026, 0, 15, 20, 0, 0);

const MEMBRI = [
  { uid: 'p1', rollerName: 'Anna', characterName: 'Seelah della Fiamma Eterna', characterId: 'c1', connected: true, lastSeen: QUANDO, level: 5, dex: 2, perception: 11, ac: 24, classDC: [], fortitudeDC: 23, reflexDC: 20, willDC: 21 },
  { uid: 'p2', rollerName: 'Bruno', characterName: 'Merisiel', characterId: 'c2', connected: true, lastSeen: QUANDO, level: 5, dex: 4, perception: 12, ac: 22, classDC: [], fortitudeDC: 19, reflexDC: 24, willDC: 20 },
  { uid: 'p3', rollerName: 'Chiara', characterName: 'Kyra', characterId: 'c3', connected: false, lastSeen: 0, level: 5, dex: 0, perception: 13, ac: 21, classDC: [], fortitudeDC: 21, reflexDC: 18, willDC: 23 },
];

const tiro = (id, uid, rollerName, characterName, label, total, extra = {}) => ({ id, uid, rollerName, characterName, kind: 'roll', visibility: 'public', perception: 11, label, formula: '1d20+11', total, modifier: 11, rolls: [{ type: 'd20', results: [total - 11] }], timestamp: QUANDO, ...extra });

/** Righe del tracker: due copie del primo mostro del bestiario e una di ciascun altro. */
function combattenti(bestiario) {
  const totali = [18, 16, 14, 9, 7, 5];
  const righe = [];
  bestiario.forEach((m, i) => {
    const copie = i === 0 ? 2 : 1;
    for (let k = 1; k <= copie; k++) {
      const n = righe.length;
      const nome = m.nameIt || m.name;
      righe.push({ id: 'e' + n, name: copie > 1 ? `${nome} ${k}` : nome, total: totali[n % totali.length], isMonster: true, dex: m.dex || 0, order: n, monsterId: m.id });
    }
  });
  return righe;
}

export function scenaGM(bestiario) {
  const righe = combattenti(bestiario);
  return {
    utente: { uid: 'gm1', displayName: 'Master Prova', email: 'gm@test.invalid', photoURL: null },
    attiva: { code: 'ABCD1234', uid: 'gm1', gm: true },
    sessione: { gmUid: 'gm1', showRolls: true, hiddenPlayers: [], currentTurn: righe[0]?.id ?? '', round: 2, monsters: righe, showMonsterHealth: false, manualPlayerInitiatives: { p1: 20, p2: 12, p3: 3 } },
    membri: MEMBRI,
    tiri: [
      tiro('r1', 'p1', 'Anna', 'Seelah della Fiamma Eterna', 'Tiro per colpire: Spada d\'arme', 27),
      tiro('r2', 'p2', 'Bruno', 'Merisiel', 'Furtività', 19),
      tiro('r3', 'gm1', 'Master Prova', 'Goblin', 'Percezione', 15, { visibility: 'gm' }),
    ],
    note: 'Il ponte crolla al terzo round.',
  };
}

export function scenaGiocatore(bestiario, characterId) {
  const gm = scenaGM(bestiario);
  return {
    ...gm,
    utente: { uid: 'p1', displayName: 'Giocatrice Prova', email: 'pg@test.invalid', photoURL: null },
    attiva: { code: 'ABCD1234', uid: 'p1', gm: false },
    membri: gm.membri.map((m) => (m.uid === 'p1' && characterId ? { ...m, characterId } : m)),
    tiri: gm.tiri.filter((r) => r.visibility === 'public'),
  };
}

/** Chiavi di localStorage da seminare perché l'app si creda collegata con quello scenario. */
export function memoriaSessione(scena) {
  return {
    [CHIAVE_SCENA]: JSON.stringify(scena),
    'pf2e-auth-hint': '1',
    'pf2e-auth-uid': scena.utente.uid,
    ...(scena.attiva ? { 'pf2e-active-session': JSON.stringify(scena.attiva), 'pf2e-last-session-code': scena.attiva.code } : {}),
  };
}
