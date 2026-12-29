// @vitest-environment happy-dom
/**
 * Audit «testo italiano a schermo»: monta con la lingua `it` pagine, scheda (desktop e telefono), stampa, modali di classe e d'archetipo
 * e i componenti che chiedono uno stato particolare, clicca ciò che apre qualcosa e legge il testo mostrato (con title, aria-label,
 * placeholder, alt e le voci dei menu). Segnala: inglese rimasto, slug e chiavi grezze, distanze in piedi, punto decimale, termini vietati
 * del glossario, parole doppie o incollate, segnaposto non risolti e, sulle etichette brevi del pannello situazionale e dei pulsanti,
 * le parole che non stanno in nessun testo italiano. Le regole sono in testoItLib.ts, i casi voluti in testoIt.eccezioni.ts.
 * Il giro con l'interfaccia in inglese è in testoItEn.audit.test.ts.
 *
 * DUE MODI.
 *  - Normale (sotto i 3 minuti): il CAMPIONE. Le parti economiche (modali di classe e d'archetipo, componenti da soli, parte delle
 *    righe del pannello situazionale, pagine, stampa) più i percorsi di clic di testoIt.percorsi.ts, scelti perché insieme disegnano
 *    OGNI componente che il giro completo monta. Il campione è deterministico.
 *  - Completo, `AUDIT_FULL=1` (10-20 minuti): dopo il campione, che gira sempre per primo, la scheda desktop e telefono esplorata in
 *    profondità, tutte le specializzazioni, tutte le righe del pannello e i pannelli sulle fixture mirate.
 *
 * Cricchetto: un difetto che non è in KNOWN_BUGS (testoIt.known.ts) rende rosso l'audit; una riga di KNOWN_BUGS che non si vede più
 * anche (si toglie quando il difetto è corretto); e ogni riga ha il suo numero di casi (KNOWN_CASES, confrontato con !==), così un caso
 * nuovo con la stessa forma di una riga nota fa rosso. Nel modo normale righe corrette e casi si controllano solo per ciò che il
 * campione vede (il numero di casi nel campione); il completo controlla tutto, con i due numeri.
 * Lo stesso cricchetto vale per l'inventario dei componenti non montati, in tutti e due i modi.
 *
 * Rigenerare elenco e percorsi (conserva le gravità già scritte):
 *   AUDIT_FULL=1 TESTO_IT_WRITE=1 npx vitest run --config vitest.audit.config.ts src/audit/testoIt.audit.test.ts
 * poi leggere il diff riga per riga (una riga in più è un difetto nuovo, non un permesso) e rilanciare senza TESTO_IT_WRITE.
 * Se il campione non raggiunge più un componente (è cambiato un pulsante), si rigenera allo stesso modo.
 * Grezzo in audit-out/testoIt.json (difetti con il testo intero, la superficie e lo scenario; inventario dei componenti).
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Casi, Fase, Percorso, Raccolta, Scenario } from './testoItHarness';
import { CASI } from './testoIt.eccezioni';
import { KNOWN_BUGS, KNOWN_CASES, type Gravita } from './testoIt.known';
import { PERCORSI } from './testoIt.percorsi';
import { rigeneraKnown, rigeneraPercorsi } from './testoItKnownWriter';

// il modulo virtuale del plugin PWA esiste solo nel build di Vite; qui lo stato dice «c'è un aggiornamento», così l'avviso si legge
vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => true, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() { /* niente */ } roll() { /* niente */ } } }));

// Con isolate:false un altro audit dello stesso worker può aver riempito le cache dei loader PRIMA delle traduzioni: nomi in inglese che
// l'app non mostra. Si riparte da un registro dei moduli pulito, dati e traduzioni prima di qualsiasi componente (come src/testSetup.ts).
vi.resetModules();
await import('../gameDataTestSetup');
const { loadContentTranslations } = await import('../data/i18n');
await loadContentTranslations();
// I testi delle creature non sono nel gate di avvio (si caricano a richiesta): l'audit li vuole subito, per leggere le schede in italiano
const { loadSummonTexts } = await import('../utils/summonTexts');
await loadSummonTexts();
const { costruisciLessico } = await import('./testoItLib');
const harness = await import('./testoItHarness');
const scenari = await import('./testoItScenari');
const componenti = await import('./testoItComponenti');
const { setActiveLanguage } = await import('../utils/defaultLanguage');

const SRC = path.resolve(__dirname, '..');
const KNOWN_FILE = path.resolve(__dirname, 'testoIt.known.ts');
const PERCORSI_FILE = path.resolve(__dirname, 'testoIt.percorsi.ts');

const SCRIVI = process.env.TESTO_IT_WRITE === '1';
const COMPLETO = process.env.AUDIT_FULL === '1' || SCRIVI;
/**
 * Mentre si corregge si possono lanciare solo alcuni gruppi: TESTO_IT_GRUPPI="modali di classe,pagine" (i nomi sono quelli passati a
 * `esegui`). Con il filtro restano il controllo «nessun difetto nuovo» e quello sugli errori di montaggio; i controlli sull'insieme
 * vengono saltati e non si riscrive nulla.
 */
const SOLO = (process.env.TESTO_IT_GRUPPI ?? '').split(',').map(s => s.trim()).filter(Boolean);
const suTutto = it.skipIf(SOLO.length > 0);
const soloCompleto = it.skipIf(SOLO.length > 0 || !COMPLETO);

let raccolta: Raccolta;
let delCampione: Fase;
const percorsiRotti: string[] = [];
const perGruppo: Array<{ gruppo: string; scenari: number; secondi: number; difettiNuovi: number }> = [];

interface Limiti { perGruppo: number; profondita: number; maxClick: number }
interface Gruppo { nome: string; elenco: Scenario[]; limiti: Limiti }

async function esegui({ nome, elenco, limiti }: Gruppo): Promise<void> {
    // «modali d'archetipo» sceglie anche il gruppo del campione con lo stesso nome
    if (SOLO.length > 0 && !SOLO.includes(nome.replace(/^campione: /, ''))) return;
    const stato = { viste: new Set<string>(), gruppi: new Map<string, number>(), ...limiti };
    const inizio = Date.now();
    const prima = raccolta.difetti.size;
    for (const scenario of elenco) {
        try {
            await harness.esplora(scenario, raccolta, stato);
        } catch (errore) {
            raccolta.errori.push(`${scenario.nome}: ${String(errore).slice(0, 300)}`);
        }
    }
    perGruppo.push({ gruppo: nome, scenari: elenco.length, secondi: Math.round((Date.now() - inizio) / 1000), difettiNuovi: raccolta.difetti.size - prima });
}

const classi = scenari.scenariClassi();
const daSoli = await componenti.scenariComponenti();
const { createElement } = await import('react');
const { GMDamagedCopies } = await import('../components/desktop/GMDamagedCopies');
const { damagedKey } = await import('../utils/gmArchiveRecovery');
const { GM_MONSTERS_KEY } = await import('../utils/gmMonsterStorage');
daSoli.push({
    nome: 'componente GMDamagedCopies (bestiario illeggibile)',
    prepara: () => { localStorage.setItem(damagedKey(null, GM_MONSTERS_KEY), '{bad'); },
    nodo: () => createElement(GMDamagedCopies, { uid: null }),
    dopo: () => {
        const pannello = document.querySelector('.gm-damaged-copy')?.closest('details');
        if (!pannello) throw new Error('Copia illeggibile del bestiario assente');
        pannello.open = true;
    },
});
const eRiga = (s: Scenario) => /^componente SituationalEffectsPanel \((talenti|oggetti|effetti) /.test(s.nome);
/** Nel campione, di quelle righe: tutti i talenti e gli effetti (pochi secondi) e i primi due blocchi di oggetti, che sono i lenti. */
const eRigaDelCampione = (s: Scenario) => eRiga(s) && !/\(oggetti ([3-9]|\d\d)\)$/.test(s.nome);
const ePannello = (s: Scenario) => !!s.limitiPropri;

/** Il giro completo: l'ordine conta, perché dentro un gruppo i tetti dei clic sono condivisi. */
const GIRO_COMPLETO: Gruppo[] = [
    { nome: 'scheda desktop', elenco: scenari.FIXTURE_SCHEDA.map(p => scenari.scenarioScheda(p)), limiti: { perGruppo: 3, profondita: 3, maxClick: 80 } },
    { nome: 'scheda telefono', elenco: scenari.FIXTURE_TELEFONO.map(p => scenari.scenarioScheda(p, 'classica')), limiti: { perGruppo: 3, profondita: 2, maxClick: 70 } },
    { nome: 'scheda telefono nuova', elenco: scenari.FIXTURE_TELEFONO.map(p => scenari.scenarioScheda(p, 'nuova')), limiti: { perGruppo: 3, profondita: 2, maxClick: 70 } },
    { nome: 'pagine', elenco: scenari.scenariPagine(), limiti: { perGruppo: 3, profondita: 2, maxClick: 30 } },
    { nome: 'stampa', elenco: scenari.FIXTURE_STAMPA.map(p => scenari.scenarioStampa(p)), limiti: { perGruppo: 1, profondita: 1, maxClick: 6 } },
    { nome: 'modali di classe', elenco: classi.completi, limiti: { perGruppo: 3, profondita: 2, maxClick: 30 } },
    { nome: 'modali di classe, altre specializzazioni', elenco: classi.specializzazioni, limiti: { perGruppo: 1, profondita: 1, maxClick: 8 } },
    { nome: 'modali d\'archetipo', elenco: scenari.scenariArchetipi(), limiti: { perGruppo: 3, profondita: 2, maxClick: 30 } },
    { nome: 'componenti e pannelli da soli', elenco: daSoli, limiti: { perGruppo: 3, profondita: 3, maxClick: 30 } },
];

/** Le parti economiche del campione; il resto viene dai percorsi registrati (testoIt.percorsi.ts). */
const CAMPIONE: Gruppo[] = [
    { nome: 'campione: modali di classe', elenco: classi.completi, limiti: { perGruppo: 2, profondita: 2, maxClick: 12 } },
    { nome: 'campione: modali d\'archetipo', elenco: scenari.scenariArchetipi(), limiti: { perGruppo: 2, profondita: 2, maxClick: 12 } },
    { nome: 'campione: componenti da soli', elenco: daSoli.filter(s => !ePannello(s) && !eRiga(s)), limiti: { perGruppo: 2, profondita: 3, maxClick: 16 } },
    { nome: 'campione: righe situazionali', elenco: daSoli.filter(eRigaDelCampione), limiti: { perGruppo: 0, profondita: 1, maxClick: 0 } },
    { nome: 'campione: pagine', elenco: scenari.scenariPagine(), limiti: { perGruppo: 2, profondita: 2, maxClick: 8 } },
    { nome: 'campione: stampa', elenco: scenari.FIXTURE_STAMPA.slice(0, 4).map(p => scenari.scenarioStampa(p)), limiti: { perGruppo: 1, profondita: 1, maxClick: 2 } },
    // il Comandante per la riga delle tattiche nel piano (B662): si legge la scheda come si apre
    { nome: 'campione: scheda del Comandante', elenco: [scenari.scenarioScheda('Q21a-')], limiti: { perGruppo: 0, profondita: 1, maxClick: 0 } },
];

const PER_NOME = new Map([...GIRO_COMPLETO, ...CAMPIONE].flatMap(g => g.elenco).map(s => [s.nome, s] as const));

/**
 * Le superfici dei bug storici di traduzione (docs/BUG-REGISTRO.md): il campione le deve disegnare. Le stringhe dei bug le prova
 * testoItLib.audit.test.ts; qui si prova che il campione arriva dove stavano.
 */
const SUPERFICI_STORICHE: Array<[bug: string, componente: string]> = [
    // B439 («solo se: Courageous Anthem») sta nelle righe del pannello e nelle spunte sul tiro; B718 nel dettaglio di un incantesimo
    ['B439', 'SituationalEffectsPanel|OptionalModifierTicks'], ['B444', 'MonkModal'], ['B445', 'WerecreatureArchetypeModal'], ['B453', 'GMMonsterStatBlock'],
    ['B526', 'KineticistModal'], ['B531', 'SituationalEffectsPanel'], ['B532', 'SituationalEffectsPanel'], ['B628', 'ExemplarModal'],
    ['B662', 'LevelSidebar'], ['B708', 'BackgroundBrowser'], ['B718', 'DetailModal'], ['B721', 'GunslingerArchetypeModal'], ['B733', 'CurrencyEditor'],
];

/** Dai percorsi del giro completo, i pochi che insieme disegnano tutto ciò che le parti economiche non disegnano. */
function scegliPercorsi(mancanti: Set<string>, candidati: Percorso[]): Array<readonly [string, string[]]> {
    const scelti: Array<readonly [string, string[]]> = [];
    const ordinati = [...candidati].sort((a, b) => a.percorso.length - b.percorso.length || a.scenario.localeCompare(b.scenario) || a.percorso.join('>').localeCompare(b.percorso.join('>')));
    while (mancanti.size > 0) {
        let meglio: Percorso | undefined;
        let quanti = 0;
        for (const c of ordinati) {
            const n = [...c.componenti].filter(f => mancanti.has(f)).length;
            // a parità vince il primo nell'ordine, cioè il percorso più corto
            if (n > quanti) { meglio = c; quanti = n; }
        }
        if (!meglio) break;
        for (const f of meglio.componenti) mancanti.delete(f);
        scelti.push([meglio.scenario, meglio.percorso] as const);
    }
    return scelti.sort((a, b) => a[0].localeCompare(b[0]) || a[1].join('>').localeCompare(b[1].join('>')));
}

/** I percorsi da scrivere: quelli di oggi se bastano ancora, altrimenti una scelta nuova (e allora si rilancia la scrittura). */
let percorsiDaScrivere: ReadonlyArray<readonly [string, readonly string[]]> = PERCORSI;

beforeAll(async () => {
    harness.preparaAmbiente((nome, valore) => vi.stubGlobal(nome, valore));
    vi.spyOn(Math, 'random').mockImplementation(harness.casuale);
    const mute = (['log', 'info', 'warn', 'error', 'debug'] as const).map(metodo => vi.spyOn(console, metodo).mockImplementation(() => undefined));
    raccolta = new harness.Raccolta(costruisciLessico());

    // Il campione gira sempre per PRIMO, anche nel completo: lo stato dei moduli (cache, scelte ricordate) cambia ciò che si vede,
    // e il campione deve vedere le stesse cose, e contare gli stessi casi, nei due modi.
    delCampione = raccolta.iniziaFase();
    for (const gruppo of CAMPIONE) await esegui(gruppo);
    const dalleParti = new Set(delCampione.montati);
    if (SOLO.length === 0) {
        const inizio = Date.now();
        const prima = raccolta.difetti.size;
        for (const [nome, percorso] of PERCORSI) {
            const scenario = PER_NOME.get(nome);
            if (!scenario || !(await harness.ripercorri(scenario, percorso, raccolta))) percorsiRotti.push(`${nome} > ${percorso.join(' > ')}`);
        }
        perGruppo.push({ gruppo: 'campione: percorsi registrati', scenari: PERCORSI.length, secondi: Math.round((Date.now() - inizio) / 1000), difettiNuovi: raccolta.difetti.size - prima });
    }
    raccolta.fineFase();

    const primaDelCompleto = new Set(raccolta.percorsi.keys());
    if (COMPLETO) for (const gruppo of GIRO_COMPLETO) await esegui(gruppo);
    if (SCRIVI && SOLO.length === 0) {
        const scoperti = [...raccolta.montati.keys()].filter(f => !delCampione.montati.has(f));
        if (scoperti.length > 0 || percorsiRotti.length > 0) {
            const candidati = [...raccolta.percorsi].filter(([chiave]) => !primaDelCompleto.has(chiave)).map(([, p]) => p);
            percorsiDaScrivere = scegliPercorsi(new Set([...raccolta.montati.keys()].filter(f => !dalleParti.has(f))), candidati);
        }
    }

    for (const spia of mute) spia.mockRestore();
    scrivi();
}, 1_800_000);

// con isolate:false il worker passa ad altri file: rete e numeri casuali tornano veri (la config audit non lo fa da sé)
afterAll(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    setActiveLanguage(null);
});

/** Le righe note viste con un numero di casi diverso (quelle non viste per niente le dice il controllo delle righe corrette). */
function casiCambiati(visti: Casi, giro: 'campione' | 'completo'): string[] {
    return KNOWN_BUGS.flatMap(([chiave]) => {
        const trovati = visti.get(chiave);
        const attesi = KNOWN_CASES[chiave][giro];
        const quanti = trovati?.size ?? 0;
        if (quanti === attesi || (quanti === 0 && raccolta.difetti.has(chiave) === false)) return [];
        return [`${chiave}: ${quanti} casi (${giro}), in testoIt.known.ts ${attesi}\n    ${[...(trovati ?? [])].slice(0, 4).join('\n    ')}`];
    });
}

const nonMontati = (): string[] => [...harness.FILE_COMPONENTI].filter(f => !raccolta.montati.has(f)).sort();

function scrivi(): void {
    const dir = process.env.AUDIT_OUT ?? 'audit-out';
    fs.mkdirSync(dir, { recursive: true });
    const difetti = [...raccolta.difetti.values()].sort((a, b) => a.chiave.localeCompare(b.chiave));
    const conta = (chiave: (d: (typeof difetti)[number]) => string) => difetti.reduce<Record<string, number>>((n, d) => ({ ...n, [chiave(d)]: (n[chiave(d)] ?? 0) + 1 }), {});
    fs.writeFileSync(path.join(dir, 'testoIt.json'), JSON.stringify({
        modo: COMPLETO ? 'completo' : 'campione', scenari: perGruppo, montaggi: raccolta.montaggi, click: raccolta.click, scansioni: raccolta.scansioni,
        testiDiversi: raccolta.testiLetti, tagliati: raccolta.tagliati, errori: raccolta.errori, casiUsati: [...raccolta.casiUsati],
        perRegola: conta(d => d.regola), perComponente: conta(d => d.componente), vistiDalCampione: delCampione.casi.size, percorsi: PERCORSI.length, percorsiRotti,
        percorsiCambiati: percorsiDaScrivere !== PERCORSI, montatiDalCampione: [...delCampione.montati].sort(),
        casi: Object.fromEntries([...raccolta.casi].map(([k, v]) => [k, [...v].sort()])),
        casiCampione: Object.fromEntries([...delCampione.casi].map(([k, v]) => [k, [...v].sort()])),
        inventario: { componenti: harness.FILE_COMPONENTI.size, montati: Object.fromEntries([...raccolta.montati].sort().map(([f, s]) => [f, [...s]])), nonMontati: nonMontati() },
        difetti,
    }, null, 1));
    if (SCRIVI && SOLO.length === 0) {
        fs.writeFileSync(KNOWN_FILE, rigeneraKnown(difetti, KNOWN_BUGS, raccolta.casi, delCampione.casi));
        if (percorsiDaScrivere !== PERCORSI) fs.writeFileSync(PERCORSI_FILE, rigeneraPercorsi(percorsiDaScrivere));
    }
}

describe('audit testo italiano a schermo', () => {
    it.runIf(SCRIVI)('scrittura: i percorsi del campione non sono cambiati (se sì, rilancia la scrittura: i casi contati sono dei vecchi)', () => {
        expect(percorsiDaScrivere).toBe(PERCORSI);
    });

    it('ogni scenario si monta senza errori', () => {
        expect(raccolta.errori).toEqual([]);
    });

    suTutto('la scansione vede davvero le schermate (soglie minime)', () => {
        expect(raccolta.testiLetti).toBeGreaterThan(COMPLETO ? 23_000 : 8_000);
        expect(raccolta.click).toBeGreaterThan(COMPLETO ? 2_500 : 300);
        expect(raccolta.montati.size).toBeGreaterThan(215);
    });

    it('nessun difetto nuovo (se è voluto va in testoIt.eccezioni.ts con il motivo, se è un difetto in testoIt.known.ts)', () => {
        const noti = new Set(KNOWN_BUGS.map(r => r[0]));
        const nuovi = [...raccolta.difetti.values()].filter(d => !noti.has(d.chiave))
            .map(d => `${d.chiave}  ← ${d.componente}${d.attributo ? ` @${d.attributo}` : ''} (${d.scenario}) [${d.dettaglio}]`);
        expect(nuovi.sort()).toEqual([]);
    });

    suTutto('nessuna riga di KNOWN_BUGS già corretta (toglila dall\'elenco); nel modo normale solo le righe che il campione vede', () => {
        const controllabili = KNOWN_BUGS.filter(r => COMPLETO || KNOWN_CASES[r[0]].campione > 0);
        // soglia contro un elenco svuotato per sbaglio: scende quando si correggono i difetti (lotto 2G: da 300, il campione ne vede 281;
        // lotto 2H+2J: da 150, ne vede 75; lotto 2K: da 60, le righe viste vanno da 75 a 55, tutte e 20 corrette: T14 6, T15 2, T17 8, T18 4;
        // lotto 2L: da 55 a 42, tutte e 13 corrette: T03 6, T16 1, T19 1, T20 5; lotto 3E: da 42 a 19, 23 righe di T21: 21 corrette e 2 volute;
        // creature L0a: da 19 a 16, 3 righe di T22 corrette: Dagger, Thrown Bottle, Fist; creature N1: da 16 a 6, 10 righe di T22 corrette: nomi, tratti e nota Climb or Swim; creature D1: da 6 a 2, 4 righe viste corrette: descrizioni e testi;
        // fuori lista T5-T15 (fcf3a869d): da 2 a 1, «Cheat sheet» corretto)
        expect(controllabili.length).toBeGreaterThan(0);
        expect(controllabili.map(r => r[0]).filter(chiave => !raccolta.difetti.has(chiave))).toEqual([]);
    });

    // Un caso nuovo con la forma di una riga nota (altre cifre, stesso inizio, stesso testo in un altro punto) non è una chiave nuova:
    // si vede solo contando. Di più = difetto nuovo sotto una riga nota; di meno = corretto in parte, si aggiorna il numero.
    suTutto('casi: nel campione ogni riga nota ne ha esattamente quanti ne dichiara', () => {
        expect(casiCambiati(delCampione.casi, 'campione')).toEqual([]);
    });

    soloCompleto('casi: nel giro completo ogni riga nota ne ha esattamente quanti ne dichiara', () => {
        expect(casiCambiati(raccolta.casi, 'completo')).toEqual([]);
    });

    it('KNOWN_BUGS: chiavi uniche, gravità ammesse', () => {
        const chiavi = KNOWN_BUGS.map(r => r[0]);
        expect(new Set(chiavi).size).toBe(chiavi.length);
        const gravita: Gravita[] = ['alta', 'media', 'bassa'];
        expect(KNOWN_BUGS.filter(r => !gravita.includes(r[1]))).toEqual([]);
    });

    suTutto('i percorsi del campione si ripetono ancora (altrimenti rigenera con AUDIT_FULL=1 TESTO_IT_WRITE=1)', () => {
        expect(percorsiRotti).toEqual([]);
    });

    suTutto('inventario: ogni componente è montato (anche dal solo campione) oppure è in NON_MONTATI con il motivo', () => {
        const senzaMotivo = nonMontati().filter(f => !(f in componenti.NON_MONTATI));
        expect(senzaMotivo, 'componenti nuovi o non più raggiunti: montali (testoItComponenti.tsx) o scrivi perché no').toEqual([]);
        expect([...raccolta.montati.keys()].filter(f => !delCampione.montati.has(f)).sort(), 'montati dal giro completo ma non dal campione: rigenera i percorsi').toEqual([]);
        const superate = Object.keys(componenti.NON_MONTATI).filter(f => !nonMontati().includes(f));
        expect(superate, 'voci di NON_MONTATI superate (il componente ora si monta o non esiste più)').toEqual([]);
        for (const motivo of Object.values(componenti.NON_MONTATI)) expect(motivo.length).toBeGreaterThan(20);
    });

    suTutto('il campione disegna le superfici dei bug storici di traduzione', () => {
        const disegnati = [...delCampione.montati].map(f => f.replace(/^.*\//, '').replace('.tsx', ''));
        expect(SUPERFICI_STORICHE.filter(([, componente]) => !componente.split('|').some(c => disegnati.includes(c)))).toEqual([]);
    });

    it('i componenti dichiarati «codice morto» non li disegna nessun sorgente', () => {
        const sorgenti: Array<[string, string]> = [];
        const cammina = (dir: string) => {
            for (const voce of fs.readdirSync(dir, { withFileTypes: true })) {
                const p = path.join(dir, voce.name);
                if (voce.isDirectory()) { if (!['audit', 'data', 'node_modules'].includes(voce.name)) cammina(p); } else if (/\.tsx$/.test(voce.name) && !/\.test\.tsx$/.test(voce.name)) sorgenti.push([p.replace(/\\/g, '/'), fs.readFileSync(p, 'utf8')]);
            }
        };
        cammina(SRC);
        const morti = componenti.nomiMorti();
        const vivi = morti.flatMap(nome => sorgenti
            // Un componente morto può disegnarne un altro morto: non conta
            .filter(([file, testo]) => !file.endsWith(`/${nome}.tsx`) && !morti.some(altro => file.endsWith(`/${altro}.tsx`)) && new RegExp(`(<|Lazy\\.)${nome}\\b(?!Props)`).test(testo))
            .map(([file]) => `${nome} in ${file}`));
        expect(vivi).toEqual([]);
    });

    soloCompleto('ogni caso voluto legato a un elemento serve ancora', () => {
        expect(CASI.map(c => c.id).filter(id => !raccolta.casiUsati.has(id))).toEqual([]);
        for (const caso of CASI) expect(caso.motivo.length, caso.id).toBeGreaterThan(20);
    });
});
