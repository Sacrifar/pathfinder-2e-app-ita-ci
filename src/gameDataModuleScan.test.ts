/**
 * Guardia della fase 8 (lotto 2): nessun modulo della chiusura STATICA dell'avvio (`bootstrap`, home, 404) deve leggere i dati di
 * gioco mentre viene valutato. I dati si caricano dopo l'avvio (`loadGameData()`, dietro `GameDataGate`), quindi un getter del loader
 * chiamato a livello di modulo (`export const X = getFeats()...`, `getClassIdByName('X')` in una costante, ...) lancia
 * `GameDataNotReadyError` all'avvio dell'app.
 *
 * Come: con lo store dei dati VUOTO importa uno a uno, in ordine di dipendenza (le foglie per prime), tutti i moduli raggiungibili
 * dagli import statici delle radici (niente `import()` dinamici: le rotte lazy e con i dati si valutano dopo il gate); elenca tutti i
 * moduli che lanciano e il punto di chiamata. Isolato (`npm run test:isolated`): serve un registro di moduli fresco e cache vuote.
 *
 * NON vede letture "silenziose" (un array costruito a livello di modulo da un array vivo ancora vuoto, es. `new Map(classes.map(...))`):
 * per quelle vale la regola del lotto 2 (array vivi riempiti da `onGameDataSet`, mappe derivate costruite alla prima lettura).
 */
import { readFileSync, existsSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';
import { describe, expect, it, afterAll, beforeAll } from 'vitest';
import { clearGameData, getGameData, setGameData, type GameData } from './data/gameDataStore';
import { checkModalInsideGate, dynamicImportSpecifiers } from './gameDataModuleScan.helpers';

const SRC = resolve(__dirname);
const ROOTS = ['bootstrap.tsx', 'pages/HomePage.tsx', 'pages/NotFoundPage.tsx'].map(f => resolve(SRC, f));
const loaders = import.meta.glob('./**/*.{ts,tsx}') as Record<string, () => Promise<unknown>>;

const IMPORT_RE = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/g;

function resolveModule(from: string, spec: string): string | null {
    const base = resolve(dirname(from), spec);
    for (const cand of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
        if (/\.(ts|tsx)$/.test(cand) && existsSync(cand) && !/\.d\.ts$/.test(cand)) return cand;
    }
    return null;
}

/** Post-ordine delle dipendenze statiche (le foglie per prime) */
function staticClosure(roots: string[]): string[] {
    const seen = new Set<string>();
    const order: string[] = [];
    const visit = (file: string) => {
        if (seen.has(file)) return;
        seen.add(file);
        const text = readFileSync(file, 'utf8');
        for (const m of text.matchAll(IMPORT_RE)) {
            const dep = resolveModule(file, m[1]);
            if (dep && !/\.test\.tsx?$/.test(dep)) visit(dep);
        }
        order.push(file);
    };
    roots.forEach(visit);
    return order;
}

/** L'ultimo frame dello stack in `src/` (fuori dal test): il livello alto del modulo che ha chiamato il getter, con in testa il primo frame fuori dall'infrastruttura dei getter */
function callSite(err: unknown): string {
    const stack = String((err as Error)?.stack ?? err).replace(/\\/g, '/');
    const frames = stack.split('\n').map(line => /src\/([^\s:)]+):(\d+):\d+/.exec(line)).filter((m): m is RegExpExecArray => !!m && !m[1].includes('gameDataModuleScan'));
    const infra = /^data\/(gameDataStore|pf2e-loader|classMetadata)\.ts/;
    const inner = frames.find(m => !infra.test(m[1]));
    const outer = frames[frames.length - 1];
    if (!outer) return stack.split('\n')[0];
    return inner && inner !== outer ? `${outer[1]}:${outer[2]} (via ${inner[1]}:${inner[2]})` : `${outer[1]}:${outer[2]}`;
}

/** Import dinamici (`import('./x')`, quindi anche `lazy(() => import(...))`) dei moduli della chiusura statica: coppie `importatore -> modulo` (percorsi relativi a src/) */
function dynamicImports(files: string[]): { from: string; to: string }[] {
    const out: { from: string; to: string }[] = [];
    for (const file of files) {
        const text = readFileSync(file, 'utf8');
        // Solo i veri import dinamici: i tipi `import('./x').Tipo` e `typeof import('./x')` non contano (B572)
        for (const spec of dynamicImportSpecifiers(text)) {
            const dep = resolveModule(file, spec);
            if (dep && !/\.test\.tsx?$/.test(dep)) out.push({ from: relative(SRC, file).replace(/\\/g, '/'), to: relative(SRC, dep).replace(/\\/g, '/') });
        }
    }
    return out;
}

/**
 * Import dinamici raggiungibili dalle radici NON protette dal gate. Ognuno apre un modulo che puo' usare i getter dei dati nel render:
 * deve avere una ragione scritta qui. Un import dinamico nuovo (es. un altro modale lazy aperto dalla home) fa fallire il test finche'
 * non lo si mette dietro `GameDataGate` (e lo si elenca in GATED) o non si spiega perche' i dati ci sono gia' (e lo si elenca in SAFE).
 */
const GATED: Record<string, string> = {
    // il modale chiama getAncestries()/getSpells() nel render (editor retaggi, effetti): la home e' fuori dal gate, il gate sta nella home
    'pages/HomePage.tsx -> components/desktop/CustomPackModal.tsx': 'pages/HomePage.tsx',
};
const SAFE: Record<string, string> = {
    'App.tsx -> pages/GMSessionPage.tsx': 'rotta dentro GameDataRoutes (provato da App.gameDataGate.test.tsx)',
    'App.tsx -> pages/CharacterListPage.tsx': 'rotta dentro GameDataRoutes',
    'App.tsx -> pages/GMMonstersPage.tsx': 'rotta dentro GameDataRoutes',
    'App.tsx -> pages/BrowsePage.tsx': 'rotta dentro GameDataRoutes',
    'App.tsx -> pages/CharacterSheetPage.tsx': 'rotta dentro GameDataRoutes',
    'App.tsx -> components/print/PrintSheet.tsx': 'rotta dentro GameDataRoutes',
    'App.tsx -> pages/HomePage.tsx': 'la home non legge i dati (provato da App.gameDataGate.test.tsx); i suoi modali sono in GATED',
    'App.tsx -> pages/NotFoundPage.tsx': 'la 404 non legge i dati (provato da App.gameDataGate.test.tsx)',
    'components/common/ShareLinkImport.tsx -> services/shareCloud.ts': 'caricato dopo loadGameData() (vedi ShareLinkImport)',
    'components/common/ShareLinkImport.tsx -> data/index.ts': 'caricato dopo loadGameData() (vedi ShareLinkImport)',
    // Avvio leggero (passo 2): Firebase e dizionari UI su richiesta. Nessuno legge i dati di gioco a livello di modulo; SessionQueue e
    // gmSession restano quelli di prima (SessionQueue aspetta i dati da se': `dataReady`), ora solo caricati piu' tardi.
    'i18n/dictionaries.ts -> i18n/it.ts': 'dizionario UI: solo stringhe, nessun dato di gioco',
    'i18n/dictionaries.ts -> i18n/en.ts': 'dizionario UI: solo stringhe, nessun dato di gioco',
    'contexts/AuthContext.tsx -> services/firebaseSync.ts': 'Firebase su richiesta: l\'accesso e la sincronizzazione non leggono i dati di gioco all\'avvio',
    'contexts/AuthContext.tsx -> services/gmItemLibraryCloud.ts': 'caricato solo all\'uscita dall\'account (pulizia delle librerie locali del GM)',
    'contexts/AuthContext.tsx -> services/gmMonstersCloud.ts': 'caricato solo all\'uscita dall\'account (pulizia delle librerie locali del GM)',
    'contexts/AuthContext.tsx -> services/gmEncounterLibrary.ts': 'caricato solo all\'uscita dall\'account (pulizia delle librerie locali del GM)',
    'services/sessionLazy.ts -> services/gmSession.ts': 'sessione remota su richiesta, solo con una sessione salvata',
    'services/sessionLazy.ts -> services/firebase.ts': 'attesa dell\'auth dopo il caricamento di gmSession',
    'components/desktop/SessionQueueGate.tsx -> components/desktop/SessionQueue.tsx': 'caricato solo con una sessione salvata; SessionQueue aspetta i dati di gioco da se\' (dataReady)',
    'components/common/CriticalDeckGate.tsx -> components/common/CriticalDeckSection.tsx': 'caricato solo quando una scheda aperta presta il mazzo dei critici: la scheda sta dentro GameDataRoutes, i dati ci sono; carte lette solo dentro funzioni',
    'bootstrap.tsx -> data/devValidation.ts': 'solo in DEV, dopo loadGameData()',
    'bootstrap.tsx -> data/translationChecker.ts': 'solo in DEV, dopo loadGameData()',
    'utils/characterExport.ts -> utils/statBlock.ts': 'caricato solo da «Copia blocco statistiche», nel menu della scheda (CharacterSheetPage, rotta dentro GameDataRoutes); nessun getter a livello di modulo',
    'data/i18n/index.ts -> utils/summonTexts.ts': 'carica solo i JSON dei nomi delle capacità delle creature (solo italiano, dentro loadContentTranslations); nessun getter dei dati di gioco',
    'bootstrap.tsx -> utils/summonTexts.ts': 'a riposo dopo l\'avvio in italiano, porta in memoria solo i JSON dei testi delle creature (preloadCreatureTextsAtIdle); nessun getter dei dati di gioco',
};

let saved: GameData;
beforeAll(() => { saved = getGameData('test'); clearGameData(); });
afterAll(() => { setGameData(saved); });

describe('import dinamici delle radici non protette', () => {
    it('ogni import dinamico e\' dietro GameDataGate o ha una ragione scritta', () => {
        const dyn = dynamicImports(staticClosure(ROOTS.concat(resolve(SRC, 'App.tsx'))));
        expect(dyn.length).toBeGreaterThan(5); // ~16: se e' 0 il parser e' rotto
        const unknown = dyn.map(d => `${d.from} -> ${d.to}`).filter(k => !(k in GATED) && !(k in SAFE));
        expect(unknown).toEqual([]);
        // Una voce senza piu' un import dinamico corrispondente e' obsoleta (la sua ragione descriverebbe codice che non esiste)
        const found = new Set(dyn.map(d => `${d.from} -> ${d.to}`));
        expect([...Object.keys(GATED), ...Object.keys(SAFE)].filter(k => !found.has(k))).toEqual([]);
        // Il gate deve avvolgere proprio il componente lazy (B573): non basta che `<GameDataGate` compaia da qualche parte nel file
        for (const [key, importer] of Object.entries(GATED)) {
            const modal = key.split(' -> ')[1].split('/').pop()!.replace(/\.tsx?$/, '');
            expect(checkModalInsideGate(readFileSync(resolve(SRC, importer), 'utf8'), modal), key).toEqual([]);
        }
    });
});

describe('chiusura statica dell\'avvio senza dati di gioco', () => {
    it('nessun modulo legge i dati di gioco a livello di modulo', async () => {
        const files = staticClosure(ROOTS);
        expect(files.length).toBeGreaterThan(300); // ~430 al lotto 2 (solo .ts/.tsx statici): se scende molto il parser e' rotto
        const offenders = new Map<string, string[]>();
        for (const file of files) {
            const key = './' + relative(SRC, file).replace(/\\/g, '/');
            const load = loaders[key];
            if (!load) continue;
            try {
                await load();
            } catch (err) {
                // Solo i getter chiamati troppo presto: altri errori (es. `virtual:pwa-register`, che esiste solo nel build di Vite) non c'entrano
                if ((err as Error)?.name !== 'GameDataNotReadyError') continue;
                const site = callSite(err);
                const list = offenders.get(site) ?? [];
                list.push(key);
                offenders.set(site, list);
            }
        }
        // Un modulo che dipende da uno fallito fallisce a sua volta con lo stesso punto di chiamata: qui il punto e' la chiave
        const report = [...offenders.entries()].map(([site, mods]) => `${site}  (${mods.length} moduli, es. ${mods[0]})`);
        expect(report).toEqual([]);
    }, 300_000);
});
