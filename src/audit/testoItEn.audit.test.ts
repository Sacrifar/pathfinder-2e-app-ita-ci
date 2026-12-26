// @vitest-environment happy-dom
/**
 * Il giro del testo A SCHERMO con l'interfaccia in INGLESE (confronto audit↔bug, gruppo G9: C1 «persistent, fire», C2 i tratti come slug in
 * Sfoglia). Riusa montaggi ed esplorazione di testoIt.audit.test.ts, ma applica solo `scanTextEn`: valori grezzi, slug e il «persistent,
 * <tipo>» dei testi dei danni. Per quest'ultimo non basta ciò che l'esplorazione apre: tutte le descrizioni inglesi dei dati passano dal
 * parser dell'app.
 *
 * Normale: pagine (con Sfoglia), modali di classe e d'archetipo, componenti da soli, parte delle righe del pannello, stampe e due schede.
 * Completo (`AUDIT_FULL=1`): in più la scheda esplorata in profondità, tutte le specializzazioni e tutte le righe del pannello.
 *
 * Elenco noto in testoItEn.known.ts: una riga per causa, con il numero esatto di casi (`!==`) per il modo normale e per il completo.
 * Grezzo in audit-out/testoItEn.json (cause, con l'elenco dei casi).
 */
import fs from 'node:fs';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Casi, Fase, Raccolta, Scenario } from './testoItHarness';
import { KNOWN_EN } from './testoItEn.known';

vi.mock('../utils/pwaUpdates', () => ({ pwaUpdates: { getSnapshot: () => true, subscribe: () => () => undefined, start: () => undefined, reload: () => Promise.resolve() } }));
vi.mock('@3d-dice/dice-box', () => ({ default: class { init() { return Promise.reject(new Error('3D assente nei test')); } clear() { /* niente */ } roll() { /* niente */ } } }));

// Stesso preambolo di testoIt.audit.test.ts: le traduzioni caricate non cambiano l'interfaccia inglese, ma il lessico dell'harness le chiede
vi.resetModules();
await import('../gameDataTestSetup');
const { loadContentTranslations } = await import('../data/i18n');
await loadContentTranslations();
const lib = await import('./testoItLib');
const harness = await import('./testoItHarness');
const scenari = await import('./testoItScenari');
const componenti = await import('./testoItComponenti');
const loader = await import('../data/pf2e-loader');
const { cleanAndParseDescription } = await import('../utils/pf2eAnnotationParser');
const { setActiveLanguage } = await import('../utils/defaultLanguage');
const { en: enDict } = await import('../i18n/en');
const { it: itDict } = await import('../i18n/it');

const COMPLETO = process.env.AUDIT_FULL === '1';

interface Limiti { perGruppo: number; profondita: number; maxClick: number }
interface Gruppo { nome: string; elenco: Scenario[]; limiti: Limiti }

const classi = scenari.scenariClassi();
const daSoli = await componenti.scenariComponenti();
const eRiga = (s: Scenario) => /^componente SituationalEffectsPanel \((talenti|oggetti|effetti) /.test(s.nome);
const eRigaDelCampione = (s: Scenario) => eRiga(s) && !/\(oggetti ([3-9]|\d\d)\)$/.test(s.nome);

const CAMPIONE: Gruppo[] = [
    { nome: 'pagine', elenco: scenari.scenariPagine(), limiti: { perGruppo: 2, profondita: 2, maxClick: 8 } },
    { nome: 'modali di classe', elenco: classi.completi, limiti: { perGruppo: 2, profondita: 2, maxClick: 12 } },
    { nome: 'modali d\'archetipo', elenco: scenari.scenariArchetipi(), limiti: { perGruppo: 2, profondita: 2, maxClick: 12 } },
    { nome: 'componenti da soli', elenco: daSoli.filter(s => !s.limitiPropri && !eRiga(s)), limiti: { perGruppo: 2, profondita: 3, maxClick: 16 } },
    { nome: 'righe situazionali', elenco: daSoli.filter(eRigaDelCampione), limiti: { perGruppo: 0, profondita: 1, maxClick: 0 } },
    { nome: 'stampa', elenco: scenari.FIXTURE_STAMPA.slice(0, 4).map(p => scenari.scenarioStampa(p)), limiti: { perGruppo: 1, profondita: 1, maxClick: 2 } },
    { nome: 'schede', elenco: [scenari.scenarioScheda('Q21a-'), scenari.scenarioScheda('Q01-')], limiti: { perGruppo: 0, profondita: 1, maxClick: 0 } },
];
const IN_PIU: Gruppo[] = [
    { nome: 'scheda desktop', elenco: scenari.FIXTURE_SCHEDA.map(p => scenari.scenarioScheda(p)), limiti: { perGruppo: 3, profondita: 3, maxClick: 80 } },
    { nome: 'scheda telefono', elenco: scenari.FIXTURE_TELEFONO.map(p => scenari.scenarioScheda(p, 'classica')), limiti: { perGruppo: 3, profondita: 2, maxClick: 70 } },
    { nome: 'scheda telefono nuova', elenco: scenari.FIXTURE_TELEFONO.map(p => scenari.scenarioScheda(p, 'nuova')), limiti: { perGruppo: 3, profondita: 2, maxClick: 70 } },
    { nome: 'modali di classe, altre specializzazioni', elenco: classi.specializzazioni, limiti: { perGruppo: 1, profondita: 1, maxClick: 8 } },
    { nome: 'componenti e pannelli da soli', elenco: daSoli, limiti: { perGruppo: 3, profondita: 3, maxClick: 30 } },
];

let raccolta: Raccolta;
let delCampione: Fase;

/** Tutti i testi letti: da qui la prova che l'interfaccia era davvero in inglese. */
const letti = new Set<string>();

/** Slug col trattino che sotto le maiuscole del CSS si leggono come l'etichetta dell'app: non sono difetti, qui si possono contare. */
const colTrattinoComeLEtichetta = new Set<string>();

/** Le regole inglesi su un testo a schermo; un tratto scritto come nei dati dentro un elenco di tratti ha una regola sua (C2). */
const analisi = (testo: string, unita: { element: Element }) => {
    letti.add(testo);
    if (testo.includes('-') && lib.eTrattoLeggibile(testo, unita.element)) colTrattinoComeLEtichetta.add(testo.trim());
    return lib.scanSchermoEn(testo, unita.element);
};

/**
 * La causa di un caso: i tratti come slug si contano per componente, il «persistent, <tipo>» a schermo è una causa sola, gli altri rilievi
 * hanno una causa per testo.
 */
function perCausa(casi: Casi): Map<string, Set<string>> {
    const cause = new Map<string, Set<string>>();
    for (const [chiave, insieme] of casi) {
        const regola = chiave.split('|')[0];
        for (const caso of insieme) {
            const causa = regola === 'tratto-slug' ? `tratto-slug|${caso.split('|')[0]}` : regola === 'persistente-virgola' ? 'persistente-virgola|schermo' : chiave;
            (cause.get(causa) ?? cause.set(causa, new Set()).get(causa)!).add(caso);
        }
    }
    return cause;
}

/** Tutte le descrizioni inglesi dei dati, rese come le rende l'app: `persistente-virgola|dati: <categoria>` → nomi delle voci colpite. */
function virgoleNeiDati(): Map<string, Set<string>> {
    const categorie: Array<[string, () => ReadonlyArray<{ name: string; description?: string }>]> = [
        ['talenti', loader.getFeats], ['incantesimi', loader.getSpells], ['azioni', loader.getActions], ['condizioni', loader.getConditions],
        ['armi', loader.getWeapons], ['armature', loader.getArmor], ['scudi', loader.getShields], ['equipaggiamento', loader.getGear],
        ['stirpi', loader.getAncestries], ['eredità', loader.getHeritages], ['background', loader.getBackgrounds], ['classi', loader.getClasses],
    ];
    const cause = new Map<string, Set<string>>();
    let lette = 0;
    for (const [categoria, elenco] of categorie) {
        for (const voce of elenco()) {
            if (!voce.description || !voce.description.includes('persistent')) continue;
            lette++;
            const reso = cleanAndParseDescription(voce.description, 'en').replace(/<[^>]+>/g, ' ');
            if (!new RegExp(lib.PERSISTENTE_VIRGOLA.source, 'iu').test(reso)) continue;
            const causa = `persistente-virgola|dati: ${categoria}`;
            (cause.get(causa) ?? cause.set(causa, new Set()).get(causa)!).add(voce.name);
        }
    }
    descrizioniConPersistente = lette;
    return cause;
}

let descrizioniConPersistente = 0;
let dalCampione = new Map<string, Set<string>>();
let tutte = new Map<string, Set<string>>();
let dati = new Map<string, Set<string>>();

async function esegui({ elenco, limiti }: Gruppo): Promise<void> {
    const stato = { viste: new Set<string>(), gruppi: new Map<string, number>(), ...limiti };
    for (const scenario of elenco) {
        try {
            await harness.esplora(scenario, raccolta, stato);
        } catch (errore) {
            raccolta.errori.push(`${scenario.nome}: ${String(errore).slice(0, 300)}`);
        }
    }
}

beforeAll(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    vi.stubGlobal('Math', Object.assign(Object.create(Math), { random: harness.casuale }));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    harness.preparaAmbiente((nome, valore) => vi.stubGlobal(nome, valore));
    harness.impostaLingua('en');
    raccolta = new harness.Raccolta(lib.costruisciLessico(), analisi);
    delCampione = raccolta.iniziaFase();
    for (const gruppo of CAMPIONE) await esegui(gruppo);
    raccolta.fineFase();
    if (COMPLETO) for (const gruppo of IN_PIU) await esegui(gruppo);
    dati = virgoleNeiDati();
    dalCampione = new Map([...perCausa(delCampione.casi), ...dati]);
    tutte = new Map([...perCausa(raccolta.casi), ...dati]);

    const out = path.resolve(__dirname, '../../audit-out');
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'testoItEn.json'), JSON.stringify({
        modo: COMPLETO ? 'completo' : 'campione', testiDiversi: raccolta.testiLetti, click: raccolta.click, montaggi: raccolta.montaggi,
        tagliati: raccolta.tagliati, errori: raccolta.errori, descrizioniConPersistente,
        colTrattinoComeLEtichetta: [...colTrattinoComeLEtichetta].sort(),
        cause: [...tutte].map(([causa, casi]) => ({ causa, casi: casi.size, casiCampione: dalCampione.get(causa)?.size ?? 0, elenco: [...casi].sort() })).sort((a, b) => a.causa.localeCompare(b.causa)),
    }, null, 1));
}, 1_800_000);

afterAll(() => {
    harness.impostaLingua('it');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    setActiveLanguage(null);
});

/** Righe il cui numero di casi non è quello atteso, con i casi visti per chi deve guardare. */
function cambiate(viste: Map<string, Set<string>>, atteso: (r: typeof KNOWN_EN[number]) => number, elenco: typeof KNOWN_EN = KNOWN_EN): string[] {
    return elenco.flatMap(r => {
        const n = viste.get(r.chiave)?.size ?? 0;
        return n === atteso(r) ? [] : [`${r.chiave}: ${n} casi, in elenco ${atteso(r)}\n  ${[...(viste.get(r.chiave) ?? [])].sort().slice(0, 60).join('\n  ')}`];
    });
}

describe('audit testo a schermo in inglese', () => {
    it('ogni scenario si monta senza errori', () => {
        expect(raccolta.errori).toEqual([]);
    });

    it('si è letto davvero qualcosa: molti testi, e le descrizioni con danni persistenti', () => {
        expect(raccolta.testiLetti).toBeGreaterThan(3000);
        expect(descrizioniConPersistente).toBeGreaterThan(200);
    });

    // «molti testi» passerebbe anche in italiano: si chiedono etichette che esistono solo nel dizionario inglese
    it('l\'interfaccia montata era davvero quella inglese', () => {
        for (const chiave of ['nav.characters', 'tabs.defense', 'actions.close'] as const) {
            const [inglese, italiano] = [enDict[chiave], itDict[chiave]];
            expect(inglese, chiave).toBeTruthy();
            expect(inglese, chiave).not.toBe(italiano);
            expect(letti.has(inglese), `«${inglese}» non è tra i testi letti`).toBe(true);
            expect(letti.has(italiano), `«${italiano}» è tra i testi letti: qualche schermata era in italiano`).toBe(false);
        }
    });

    it('nessuna causa nuova', () => {
        const note = new Set(KNOWN_EN.map(r => r.chiave));
        expect([...tutte].filter(([causa]) => !note.has(causa)).map(([causa, casi]) => `${causa} (${casi.size}) → ${[...casi].sort()[0]}`).sort()).toEqual([]);
    });

    it('KNOWN_CASES del campione: ogni riga ha esattamente i casi che dichiara', () => {
        expect(cambiate(dalCampione, r => r.casiCampione)).toEqual([]);
    });

    it.runIf(COMPLETO)('KNOWN_CASES del giro completo', () => {
        expect(cambiate(tutte, r => r.casi)).toEqual([]);
    });

    // il rosso a elenco vuoto prova solo «nessuna causa nuova»: qui si prova il conteggio, in più e in meno
    it('un caso in più o in meno sotto una causa nota è rosso', () => {
        // la riga è finta: l'elenco vero può non averne nessuna con più di un caso nel campione
        const veri = ['Prova||primo', 'Prova||secondo'];
        const nota: typeof KNOWN_EN[number] = { chiave: 'prova|riga finta', gravita: 'bassa', nota: 'riga finta per provare il conteggio', casi: 2, casiCampione: 2 };
        expect(cambiate(new Map([[nota.chiave, new Set(veri)]]), r => r.casiCampione, [nota])).toEqual([]);
        for (const alterati of [[...veri, 'Prova||un caso in più'], veri.slice(1)]) {
            const viste = new Map([[nota.chiave, new Set(alterati)]]);
            const righe = cambiate(viste, r => r.casiCampione, [nota]);
            expect(righe).toHaveLength(1);
            expect(righe[0]).toContain(`${nota.chiave}: ${alterati.length} casi, in elenco ${nota.casiCampione}`);
        }
    });

    it('righe uniche, gravità valide, note scritte', () => {
        expect(new Set(KNOWN_EN.map(r => r.chiave)).size).toBe(KNOWN_EN.length);
        for (const r of KNOWN_EN) {
            expect(['alta', 'media', 'bassa'], r.chiave).toContain(r.gravita);
            expect(r.nota.length, r.chiave).toBeGreaterThan(20);
            expect(r.casi, r.chiave).toBeGreaterThanOrEqual(r.casiCampione);
        }
    });
});
