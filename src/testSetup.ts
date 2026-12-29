// Setup comune dei test (vitest.config.ts, setupFiles): eseguito prima di OGNI file, anche con isolate:false
// (il runner di vitest toglie dalla cache il modulo di setup a ogni file: vedi VitestTestRunner.importFile).
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, vi } from 'vitest';
import { loadContentTranslations } from './data/i18n';
// 0. Dati di gioco (fase 8): impostati in modo sincrono, vedi src/gameDataTestSetup.ts
import './gameDataTestSetup';
import { primaDelFile } from './testSetupSpie';
import { _resetActionNoticeForTests } from './utils/actionNotice';
import { setActiveLanguage } from './utils/defaultLanguage';
import { refreshSessionSlotsFromStorage } from './utils/sessionMemberStorage';

// Avviso di azione (utils/actionNotice.ts): e' stato di modulo e le utils restano in cache tra i file (isolate:false), quindi
// un file che lascia un avviso (es. un clic su +/- in un DOM test) lo farebbe trovare al file dopo, nello stesso worker.
_resetActionNoticeForTests();

// `window` parziale lasciato da un file precedente dello stesso worker (isolate:false): assegnato direttamente (g.window = ... di un harness non smontato)
// o stub non ripristinato. In ambiente node un `window` senza `document` e' sempre una perdita (jsdom li definisce insieme): gmSession.ts a livello di modulo
// chiama onAuthStateChanged(auth, ...) se `typeof window !== 'undefined'` (con un `auth` finto: "onAuthStateChanged is not a function") e PrintSheet legge
// `document` se `window` esiste. Anche `vi.unstubAllGlobals()` lo ripristinerebbe come "originale": va tolto qui, prima del file.
{
    const gw = globalThis as { window?: unknown; document?: unknown };
    if ('window' in gw && typeof gw.document === 'undefined') delete gw.window;
}

// Lingua registrata dal LanguageProvider (utils/defaultLanguage.ts): anche questa e' stato di modulo. Il provider la registra
// nell'inizializzatore di useState (serve ai figli che la leggono al primo render, prima degli effetti), ma nei render server
// (renderToStaticMarkup) gli effetti e la pulizia non girano: la lingua resterebbe impostata per i file dopo, nello stesso worker
// (isolate:false), e `getStoredLanguage` (sourceNameLabel.ts) la leggerebbe per prima. Si azzera prima di ogni file.
setActiveLanguage(null);

// Copie in memoria degli slot di sessione (utils/sessionMemberStorage.ts): un `write` con localStorage pieno o assente le lascia in memoria e
// `read()` le restituisce al posto dello storage. Gli slot sono singleton di un modulo foglia che resta in cache tra i file (isolate:false), quindi
// la copia lasciata da un file (useSessionCharacterRole.test.ts scrive con quota piena) la troverebbe il file dopo nello stesso worker:
// sessione attiva / membro locale «fantasma» (gmSessionOffers, sessionCharacter, SituationalEffectsPanel.* rossi a rotazione). Si azzerano prima di
// ogni file; `refreshSessionSlotsFromStorage` non crea slot (la loro finestra di nascita resta quella scelta dai test).
refreshSessionSlotsFromStorage(null);

// 1. Traduzioni italiane dei contenuti.
//
// Perche': con isolate:false i loader di gioco (getFeats/getSpells/getGear/getActions...) costruiscono le loro cache una volta
// per worker e "cuociono" nameIt/descriptionIt al momento della prima chiamata (vedi src/data/i18n/index.ts). Un file che li
// chiama senza aver caricato le traduzioni (es. prereqSpellWeapon.test.ts) lasciava nel worker una cache solo inglese e i
// test dei file successivi che si aspettano i nomi italiani (SummonCard, printActions, printInventory, printLevels)
// fallivano o no a seconda di quale file toccava il worker per primo. `loadContentTranslations` e' idempotente: costa una
// sola volta per istanza del modulo.
await loadContentTranslations();

// 2. Reset SELETTIVO dei moduli dell'interfaccia (M5-2).
//
// Perche': con isolate:false un modulo importato da un file resta nella cache del worker per i file successivi. Un test con
// import statico + vi.mock('…/useLanguage') (21 file) o vi.mock('…/gmSession') (16 file) riceve il mock solo se il componente
// non e' gia' in cache: se un altro file l'ha caricato col modulo vero, il mock non arriva ("useLanguage must be used within a
// LanguageProvider") e l'esito dipende dall'ordine dei file nel worker. Viceversa un file SENZA mock che importa un componente
// rimasto in cache legato al mock del file precedente si trova il mock dentro. Il registro dei mock e' gia' per file
// (VitestMocker.registries): serve solo che componenti/hook/servizi vengano rivalutati, cosi' import e vi.mock del file
// corrente si applicano. Chi non importa niente di tutto questo resta in cache: i JSON del gioco (con vi.resetModules() si ricaricherebbero
// anche quelli: 3-5 s per file e ~900 MB, che e' proprio cio' che isolate:false evita) e la parte delle utils e di src/data che non arriva la'.
//
// Quando: solo se il file che sta per partire O il file precedente del worker contiene vi.mock/vi.doMock (58 file su ~765: il
// reset a ogni file costava una richiesta `fetch`/`resolveId` al processo principale per ogni modulo rivalutato e, con 6 worker,
// faceva scattare i timeout RPC di 60 s su file diversi a ogni corsa). Il precedente serve a ripulire dopo un file con mock.
// Cosa: le radici (cartelle sotto) e, con invalidateDepTree, chi le importa (una util che importa un servizio non resta legata
// alla vecchia copia). Fra questi ci sono anche moduli di src/data (pf2e-loader compreso, che cosi' rifa' le sue cache), per una strada sola:
// utils/customPack.ts importa services/firestoreArrays.ts. Un'altra strada la segnala utils/testResetModulesScan.test.ts.
// PF2E_TEST_RESET_DEBUG=1 stampa quanti moduli si invalidano e quanti stanno in src/data.
const UI_MODULE = /\/src\/(components|hooks|contexts|pages|layouts|services)\//;
const USES_MOCK = /\bvi\.(?:do)?[Mm]ock\(|\bvi\.hoisted\(/;
const PREV_KEY = '__pf2eSetupPrevFileMocks';

type CacheMap = Map<string, unknown> & { invalidateDepTree: (ids: Iterable<string>) => Set<string> };
const g = globalThis as { __vitest_worker__?: { moduleCache?: CacheMap; filepath?: string } } & Record<string, unknown>;
// useBackToClose (hooks/useBackToClose.ts): pila e contatore dei popstate da ignorare sono di modulo (isolate:false), e quando un
// test smonta un modale il rilascio della sua voce e' differito (setTimeout 0 -> history.back() con popstate asincrono). Se il file
// finisce prima, il rilascio scatta dentro il file dopo e gli chiude da solo un modale (modalFocus.dom.test, ordine shuffle). A fine
// di ogni file: se resta una voce in sospeso si lasciano scorrere i timer, poi si azzera lo stato. L'import e' dinamico (la copia
// giusta del modulo, quella che il file ha usato dopo l'eventuale reset dei moduli UI qui sotto) e senza costo per i file senza modali.
// `vi.importActual`: i file che fanno vi.mock('…/useBackToClose') non esportano `backToCloseCore` nel mock (il modulo vero e' quello da ripulire).
// Stub globali (vi.stubGlobal) a fine file: `unstubGlobals: true` (vitest.config.ts) li toglie solo PRIMA di ogni test, quindi lo stub fatto
// dall'ultimo test di un file (es. `window`) resta nel worker e il file dopo lo trova: gmSession.ts a livello di modulo chiama
// onAuthStateChanged(auth, ...) se `typeof window !== 'undefined'`, e con un `auth` finto lancia "onAuthStateChanged is not a function"
// (authLoadingState, gmSessionEffectGifts, GMSessionManager.memberActions rossi a rotazione; unstubGlobalsRule.test.ts: "typeof window" non undefined).
// Sessione salvata e coda dei tiri lasciate da un test: con `sessionLazy` (avvio leggero) il primo componente che legge la sessione avvia in
// background il caricamento di `gmSession` (e di Firebase), con timeout che finirebbero attribuiti ad altri file dello stesso worker.
// Si tolgono dopo ogni test; chiavi scritte per esteso (stesse di sessionMemberStorage.ts / gmSession.ts: il setup non importa quei moduli,
// per non falsare i vi.mock dei file). `localStorage` assente (ambiente node) o sostituito da un finto senza removeItem: niente da fare.
afterEach(() => {
    const storage = (globalThis as { localStorage?: { removeItem?: (key: string) => void } }).localStorage;
    if (typeof storage?.removeItem !== 'function') return;
    try {
        storage.removeItem('pf2e-active-session');
        storage.removeItem('pf2e-session-roll-outbox');
    } catch { /* storage bloccato dal test: nulla da pulire */ }
    // Tiri in attesa dei dadi 3D (R3a, per scheda: sessionStorage): senza questa un DiceRollerProvider montato dopo li ripubblicherebbe
    const perTab = (globalThis as { sessionStorage?: { removeItem?: (key: string) => void } }).sessionStorage;
    try {
        if (typeof perTab?.removeItem === 'function') perTab.removeItem('pf2e-pending-rolls');
    } catch { /* storage bloccato dal test: nulla da pulire */ }
});
// Spie (vi.spyOn), tempi finti e timer si chiudono insieme agli stub: vedi src/testSetupSpie.ts. Gli afterAll girano al contrario, quindi dopo
// quelli del file.
afterAll(primaDelFile());
// Con isolate:false il worker conserva le promesse dei moduli, ma il canale RPC cambia a ogni file.
// Un import dinamico (es. React.lazy) può chiedere altre dipendenze dopo l'ultimo test: se il canale
// cambia nel frattempo, il file successivo eredita un fetch senza risposta e va in timeout dopo 60 s.
afterAll(() => vi.dynamicImportSettled());
afterAll(async () => {
    try {
        const { backToCloseCore } = await vi.importActual<typeof import('./hooks/useBackToClose')>('./hooks/useBackToClose');
        if (backToCloseCore.depth() > 0) await new Promise(resolve => setTimeout(resolve, 50));
        backToCloseCore.reset();
    } catch { /* la pulizia non deve mai far fallire un file */ }
});

const cache = g.__vitest_worker__?.moduleCache;
const norm = (p: string) => p.replace(/\\/g, '/');
const self = norm(g.__vitest_worker__?.filepath ?? '');
let selfUsesMock = false;
try { selfUsesMock = !!self && USES_MOCK.test(readFileSync(self, 'utf8')); } catch { selfUsesMock = true; }
const prevUsedMock = g[PREV_KEY] === true;
g[PREV_KEY] = selfUsesMock;

// PF2E_TEST_NO_RESET=1 spegne il reset (solo per confrontare tempi ed esiti con la versione senza)
if (cache && typeof cache.invalidateDepTree === 'function' && !process.env.PF2E_TEST_NO_RESET && (selfUsesMock || prevUsedMock)) {
    const roots = [...cache.keys()].filter(id => {
        const p = norm(id);
        return UI_MODULE.test(p) && !p.includes('/node_modules/') && !/\.test\.tsx?$/.test(p) && p !== self;
    });
    if (roots.length > 0) {
        const dropped = cache.invalidateDepTree(roots);
        if (process.env.PF2E_TEST_RESET_DEBUG) {
            const data = [...dropped].filter(id => /\/src\/data\//.test(norm(id)));
            console.error(`[reset] ${self.split('/').slice(-1)[0]}: ${dropped.size} moduli invalidati, di cui src/data: ${data.length}${data.length ? ' ' + data.slice(0, 5).join(', ') : ''}`);
        }
    }
}
